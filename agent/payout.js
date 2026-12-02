// Payroll-run orchestration: quote -> risk-check -> swap -> pay out.
//
// One run = one batch file (payroll.json):
//   { "payees": [ { "address": "0x...", "name": "...", "job": "...",
//                   "corridor": "cNGN", "amountUsd": 1 } ] }
// The agent wallet must hold >= the batch total in USD₮ plus CELO for
// gas. Every on-chain transaction carries the attribution suffix.
//
// Safety order matters and is deliberate:
//   1. static risk check (allowlist, caps, budget) — before any quote
//   2. firm RFQ quote — the deal is now locked to this taker
//   3. quote risk check (expiry, slippage vs preview) — before any tx
//   4. approve takerPays, WAIT for the receipt (reactor pulls in swap)
//   5. re-check expiresAt, send the tagged swap, WAIT for receipt
//   6. report the hash to Textile, then transfer the bought local
//      stablecoin to the payee (tagged transfer)
//   7. write a receipt; only then record the spend against the budget

import { Contract, JsonRpcProvider, Wallet, formatUnits, parseUnits, ZeroAddress } from 'ethers';
import {
  CHAIN_ID, RPC_URL, TOKENS, CORRIDORS, TEXTILE_REACTOR,
  tokenInfo, toBaseUnits, fromBaseUnits,
} from './config.js';
import { preview, requestFirmQuote, submitTxHash, tagCalldata, attributionSuffix } from './textile.js';
export { attributionSuffix };
import { createRiskEngine, quoteRate } from './risk.js';

export const ERC20_ABI = [
  'function balanceOf(address) view returns (uint256)',
  'function allowance(address owner, address spender) view returns (uint256)',
  'function approve(address spender, uint256 amount) returns (bool)',
  'function transfer(address to, uint256 amount) returns (bool)',
  'function decimals() view returns (uint8)',
];

export function loadEnv() {
  const key = process.env.AGENT_PRIVATE_KEY;
  if (!key) throw new Error('AGENT_PRIVATE_KEY is not set (see .env.example)');
  const provider = new JsonRpcProvider(RPC_URL);
  const wallet = new Wallet(key, provider);
  return { provider, wallet };
}

export function tag(data) {
  return tagCalldata(data, attributionSuffix());
}

export async function tokenBalance(provider, symbol, address) {
  const t = tokenInfo(symbol);
  const c = new Contract(t.address, ERC20_ABI, provider);
  return fromBaseUnits(await c.balanceOf(address), symbol);
}

// Run one payee end to end. Returns a receipt object (also written
// to receipts/ by the caller). Throws on any failed check — the run
// aborts for this payee, never half-sends.
export async function payOne({ wallet, payee, limits, spentTodayUsd, previewRate = null, dryRun = false }) {
  const corridor = payee.corridor;
  if (!CORRIDORS.includes(corridor)) throw new Error(`corridor ${corridor} is not a listed Track 1 corridor`);
  const sell = TOKENS.USDT;
  const buy = tokenInfo(corridor);
  const sellAmount = toBaseUnits(payee.amountUsd, 'USDT');

  const risk = createRiskEngine({ allowlist: [payee.address], limits, spentTodayUsd });
  const pre = risk.checkPayout({ payee, amountUsd: payee.amountUsd });
  if (!pre.ok) throw new Error(`risk check failed: ${pre.reasons.join(', ')}`);

  // 1. Indicative price first (free, no auth) — the operator's reference.
  const ind = await preview({ chainId: CHAIN_ID, sellToken: sell.address, buyToken: buy.address, sellAmount: sellAmount.toString() });
  if (ind.status !== 'preview') throw new Error(`no indicative price: ${ind.status} ${ind.reason || ''}`);
  const refRate = quoteRate(ind, sell.decimals, buy.decimals);

  // 2. Firm quote, bound to this taker.
  const rfq = await requestFirmQuote({ wallet, chainId: CHAIN_ID, sellToken: sell.address, buyToken: buy.address, sellAmount: sellAmount.toString() });
  if (rfq.status !== 'quoted') throw new Error(`no firm quote: ${rfq.status} ${rfq.reason || ''}`);
  const { quote, transactions, rfqId, claimToken } = rfq;
  const firmRate = quoteRate(quote, sell.decimals, buy.decimals);
  const quoteCheck = risk.checkQuote({ quote: { ...quote, status: 'quoted', rate: firmRate, previewRate: previewRate ?? refRate } });
  if (!quoteCheck.ok) throw new Error(`quote check failed: ${quoteCheck.reasons.join(', ')}`);

  const receipt = {
    payee: payee.name, address: payee.address, job: payee.job,
    corridor, amountUsd: payee.amountUsd, rfqId,
    indicativeRate: refRate, firmRate, takerPays: quote.takerPays,
    expectedBuy: quote.buyAmount, feeAmount: quote.feeAmount,
    dryRun, txs: {},
  };
  if (dryRun) return receipt;

  const usdt = new Contract(sell.address, ERC20_ABI, wallet);
  const buyToken = new Contract(buy.address, ERC20_ABI, wallet);
  const reactor = quote.reactor || TEXTILE_REACTOR;
  const takerPays = BigInt(quote.takerPays);

  // 3. Approve takerPays (USDT needs reset-to-zero first if nonzero).
  const allowance = await usdt.allowance(wallet.address, reactor);
  if (allowance < takerPays) {
    if (allowance > 0n) {
      const reset = await wallet.sendTransaction({ to: sell.address, data: tag(usdt.interface.encodeFunctionData('approve', [reactor, 0n])) });
      await reset.wait();
    }
    // The RFQ response usually carries the approval tx; build it
    // ourselves if it doesn't (e.g. allowance was already partial).
    const approvalTx = transactions.approval ?? {
      to: sell.address,
      data: usdt.interface.encodeFunctionData('approve', [reactor, takerPays]),
      value: '0',
    };
    const approval = await wallet.sendTransaction({ to: approvalTx.to, data: tag(approvalTx.data), value: BigInt(approvalTx.value || 0) });
    const approvalReceipt = await approval.wait();
    receipt.txs.approval = approval.hash;
    if (approvalReceipt.status !== 1) throw new Error('approval tx reverted');
  }

  // 4. Re-check the clock, then send the tagged swap.
  if (Date.now() >= Date.parse(quote.expiresAt)) throw new Error('quote expired during approval — request a new one');
  const swap = await wallet.sendTransaction({
    to: transactions.swap.to,
    data: tag(transactions.swap.data),
    value: BigInt(transactions.swap.value || 0),
  });
  const swapReceipt = await swap.wait();
  receipt.txs.swap = swap.hash;
  if (swapReceipt.status !== 1) throw new Error('swap tx reverted');
  try { await submitTxHash(rfqId, claimToken, swap.hash); } catch (e) { receipt.submitWarning = String(e); }

  // 5. Pay the bought local stablecoin out to the payee.
  const bought = await buyToken.balanceOf(wallet.address);
  const expected = BigInt(quote.buyAmount);
  if (bought < expected) throw new Error(`bought ${bought} < quoted ${expected}; holding funds, not paying out`);
  const payTx = await wallet.sendTransaction({
    to: buy.address,
    data: tag(buyToken.interface.encodeFunctionData('transfer', [payee.address, expected])),
  });
  const payReceipt = await payTx.wait();
  receipt.txs.payout = payTx.hash;
  if (payReceipt.status !== 1) throw new Error('payout tx reverted');
  receipt.paidAmount = fromBaseUnits(expected, corridor);
  receipt.paidSymbol = corridor;
  return receipt;
}

export { ZeroAddress };
