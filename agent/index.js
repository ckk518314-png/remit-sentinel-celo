#!/usr/bin/env node
// RemitSentinel CLI.
//   node index.js status                                  — balances + agent id
//   node index.js quote --sell USDT --buy cNGN --amount 1 — indicative price
//   node index.js levels                                  — live price ladder
//   node index.js pay --batch ../payroll.json [--dry-run] — payroll run
//   node index.js register                                — ERC-8004 identity (once)
//   node index.js dashboard                               — read-only web dashboard
//
// Reads .env in this directory (AGENT_PRIVATE_KEY, ATTRIBUTION_SUFFIX,
// LOOPS_CODE, REPO_SLUG). Never commit .env.

import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { config as dotenv } from 'dotenv';
dotenv();

import { JsonRpcProvider, Wallet, formatUnits } from 'ethers';
import { CHAIN_ID, RPC_URL, TOKENS, DEFAULT_LIMITS, tokenInfo, fromBaseUnits } from './config.js';
import { preview, levels } from './textile.js';
import { payOne, loadEnv, tokenBalance, attributionSuffix } from './payout.js';
import { registerAgent, ownedAgentIds, agentRegistrationJson } from './erc8004.js';
import { tagCalldata } from './textile.js';
import { codeFromRepo, checkAttributionCode } from './attribution.js';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');

function arg(flag, def = null) {
  const i = process.argv.indexOf(flag);
  return i >= 0 && process.argv[i + 1] ? process.argv[i + 1] : def;
}
const has = (flag) => process.argv.includes(flag);

// The Loops-assigned code is authoritative: the site issues a
// per-project code at enrollment (SITE_LOOPS_CODE), which wins over
// the repo-derived guess. Fail fast if the registration and the repo
// disagree — a stale code tags txs that credit nobody.
function checkAttribution() {
  return checkAttributionCode(process.env.LOOPS_CODE, process.env.REPO_SLUG, process.env.SITE_LOOPS_CODE);
}

const cmd = process.argv[2];

if (cmd === 'status') {
  const { provider, wallet } = loadEnv();
  checkAttribution();
  console.log(`agent wallet : ${wallet.address}`);
  console.log(`chain        : ${CHAIN_ID} (${RPC_URL})`);
  console.log(`CELO         : ${formatUnits(await provider.getBalance(wallet.address), 18)}`);
  for (const s of ['USDT', 'cNGN', 'IDRX', 'wBRL', 'wARS']) {
    console.log(`${s.padEnd(12)}: ${await tokenBalance(provider, s, wallet.address)}`);
  }
  const ids = await ownedAgentIds(provider, wallet.address);
  console.log(`ERC-8004 ids : ${ids.length ? ids.map(String).join(', ') : '(none yet — run: node index.js register)'}`);
  console.log(`attribution  : ${process.env.LOOPS_CODE || '(not registered yet)'}`);
} else if (cmd === 'quote') {
  const sell = arg('--sell', 'USDT');
  const buy = arg('--buy', 'cNGN');
  const amount = Number(arg('--amount', '1'));
  const s = tokenInfo(sell);
  const b = tokenInfo(buy);
  const sellAmount = (BigInt(Math.round(amount * 10 ** s.decimals))).toString();
  const p = await preview({ chainId: CHAIN_ID, sellToken: s.address, buyToken: b.address, sellAmount });
  console.log(JSON.stringify(p, null, 2));
  if (p.status === 'preview') {
    const rate = (Number(p.buyAmount) / 10 ** b.decimals) / (Number(p.sellAmount) / 10 ** s.decimals);
    console.log(`\n${amount} ${sell} -> ~${Number(p.buyAmount) / 10 ** b.decimals} ${buy} (rate ${rate}, fee ${p.feeAmount})`);
  }
} else if (cmd === 'levels') {
  const l = await levels(CHAIN_ID);
  for (const pair of l.pairs) {
    const sellSym = Object.entries(TOKENS).find(([, t]) => t.address.toLowerCase() === pair.sellToken.toLowerCase())?.[0] ?? pair.sellToken;
    const buySym = Object.entries(TOKENS).find(([, t]) => t.address.toLowerCase() === pair.buyToken.toLowerCase())?.[0] ?? pair.buyToken;
    console.log(`${sellSym} -> ${buySym}: min sell ${pair.minSellAmount} base units, max ${pair.maxSellAmount}`);
  }
} else if (cmd === 'pay') {
  const batchPath = arg('--batch');
  if (!batchPath) throw new Error('usage: node index.js pay --batch ../payroll.json [--dry-run]');
  const batch = JSON.parse(readFileSync(batchPath, 'utf8'));
  checkAttribution();
  const { wallet, provider } = loadEnv();
  const dryRun = has('--dry-run');
  const limits = { ...DEFAULT_LIMITS, ...(batch.limits || {}) };
  let spent = 0;
  const receiptsDir = join(ROOT, 'receipts');
  mkdirSync(receiptsDir, { recursive: true });
  for (const payee of batch.payees) {
    console.log(`\n== ${payee.name} (${payee.address}) — ${payee.amountUsd} USDT -> ${payee.corridor} — ${payee.job}`);
    try {
      const receipt = await payOne({ wallet, payee, limits, spentTodayUsd: spent, dryRun });
      spent += payee.amountUsd;
      console.log(JSON.stringify(receipt, null, 2));
      if (!dryRun) {
        const file = join(receiptsDir, `${Date.now()}-${payee.name.replace(/\W+/g, '-')}.json`);
        writeFileSync(file, JSON.stringify(receipt, null, 2));
        console.log(`receipt: ${file}`);
      }
    } catch (e) {
      console.error(`FAILED: ${e.message}`);
      if (!has('--continue')) process.exitCode = 1;
    }
  }
  console.log(`\nspent this run: $${spent} (daily budget $${limits.maxDailyUsd})`);
} else if (cmd === 'register') {
  checkAttribution();
  const { wallet, provider } = loadEnv();
  const ids = await ownedAgentIds(provider, wallet.address);
  if (ids.length) {
    console.log(`already registered: agent id(s) ${ids.map(String).join(', ')}`);
    process.exit(0);
  }
  const repo = process.env.REPO_SLUG ? `https://github.com/${process.env.REPO_SLUG}` : '';
  const metadata = agentRegistrationJson({
    name: 'RemitSentinel',
    description: 'Risk-gated payroll agent on Celo: pays freelancers in local stablecoins via Textile FX.',
    repo,
    wallet: wallet.address,
  });
  const suffix = attributionSuffix();
  const { agentId, txHash } = await registerAgent(wallet, metadata, { tagCalldata: (d) => tagCalldata(d, suffix) });
  console.log(`registered agent id: ${agentId}`);
  console.log(`tx: ${txHash}`);
  console.log(`https://celoscan.io/tx/${txHash}`);
} else if (cmd === 'dashboard') {
  const { default: start } = await import('./server.js');
  await start();
} else {
  console.log('usage: node index.js <status|quote|levels|pay|register|dashboard>');
  process.exit(1);
}
