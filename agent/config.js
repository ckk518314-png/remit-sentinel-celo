// RemitSentinel configuration — Celo mainnet, Track 1 (Textile FX).
// All money values are in human units unless noted; on-chain amounts
// are base units (BigInt). Nothing here is secret.

export const CHAIN_ID = 42220;
export const RPC_URL = process.env.CELO_RPC_URL || 'https://forno.celo.org';
export const TEXTILE_API = 'https://api.textilecredit.com/v2';

export const TOKENS = {
  USDT: { address: '0x48065fbBE25f71C9282ddf5e1cD6D6A887483D5e', decimals: 6, symbol: 'USD₮' },
  cNGN: { address: '0xF6829D7393dAe24509eb1E52eE8e572e2E271a4f', decimals: 6, symbol: 'cNGN' },
  IDRX: { address: '0x18Bc5bcC660cf2B9cE3cd51a404aFe1a0cBD3C22', decimals: 2, symbol: 'IDRX' },
  wBRL: { address: '0xD76f5Faf6888e24D9F04Bf92a0c8B921FE4390e0', decimals: 18, symbol: 'wBRL' },
  wARS: { address: '0x0DC4F92879B7670e5f4e4e6e3c801D229129D90D', decimals: 18, symbol: 'wARS' },
  wMXN: { address: '0x337E7456B420bD3481e7FA61fA9850343d610d34', decimals: 18, symbol: 'wMXN' },
  wCOP: { address: '0x8a1D45e102e886510e891d2Ec656a708991e2D76', decimals: 18, symbol: 'wCOP' },
};

// Listed Track 1 corridors on Celo (sell -> buy), per Loops page.
export const CORRIDORS = ['cNGN', 'IDRX', 'wARS', 'wBRL', 'wMXN', 'wCOP'];

export const TEXTILE_REACTOR = '0xa9AA0a64769cBed4d3B1Ceb4Df01CdE915C235b3';
export const ERC8004_IDENTITY = '0x8004A169FB4a3325136EB29fA0ceB6D2e539a432';

// Risk limits — the payroll wallet's hard rules. The owner changes
// these in payroll.json / env, never mid-run.
export const DEFAULT_LIMITS = {
  maxPerPayeeUsd: 5, // largest single payout, USD₮ notional
  maxDailyUsd: 10, // largest total payouts per UTC day
  maxSlippageBps: 100, // executed rate may move at most 1% vs firm quote
  minQuoteTtlMs: 10_000, // refuse a quote expiring within 10s
};

// Textile mainnet floor: $1 of notional per swap (verified live).
export const TEXTILE_MIN_USD = 1;

export function tokenInfo(symbol) {
  const t = TOKENS[symbol];
  if (!t) throw new Error(`unknown token ${symbol}`);
  return t;
}

export function toBaseUnits(amountHuman, symbol) {
  const { decimals } = tokenInfo(symbol);
  return BigInt(Math.round(Number(amountHuman) * 10 ** decimals));
}

export function fromBaseUnits(amountBase, symbol) {
  const { decimals } = tokenInfo(symbol);
  return Number(amountBase) / 10 ** decimals;
}
