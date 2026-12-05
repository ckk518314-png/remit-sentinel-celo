import test from 'node:test';
import assert from 'node:assert/strict';
import {
  CHAIN_ID, RPC_URL, TOKENS, CORRIDORS, TEXTILE_REACTOR, ERC8004_IDENTITY,
  DEFAULT_LIMITS, TEXTILE_MIN_USD, tokenInfo, toBaseUnits, fromBaseUnits,
} from '../config.js';

const ADDRESS = /^0x[0-9a-fA-F]{40}$/;

test('chain id is Celo mainnet (42220)', () => {
  assert.equal(CHAIN_ID, 42220);
});

test('every token address is a well-formed 0x address', () => {
  for (const [symbol, token] of Object.entries(TOKENS)) {
    assert.match(token.address, ADDRESS, `${symbol} address malformed`);
    assert.ok(Number.isInteger(token.decimals) && token.decimals >= 0, `${symbol} decimals`);
    assert.ok(typeof token.symbol === 'string' && token.symbol.length > 0, `${symbol} symbol`);
  }
});

test('every corridor is a known token, and cNGN + IDRX are listed', () => {
  assert.ok(CORRIDORS.includes('cNGN'));
  assert.ok(CORRIDORS.includes('IDRX'));
  for (const corridor of CORRIDORS) {
    assert.ok(TOKENS[corridor], `corridor ${corridor} has no token entry`);
  }
});

test('toBaseUnits: 1 USDT = 1,000,000 base units', () => {
  assert.equal(toBaseUnits(1, 'USDT'), 1_000_000n);
});

test('toBaseUnits: 1446.07 cNGN = 1,446,070,000 base units', () => {
  assert.equal(toBaseUnits(1446.07, 'cNGN'), 1_446_070_000n);
});

test('fromBaseUnits round-trips human amounts (USDT, IDRX)', () => {
  assert.equal(fromBaseUnits(toBaseUnits(2.5, 'USDT'), 'USDT'), 2.5);
  assert.equal(fromBaseUnits(toBaseUnits(18386.79, 'IDRX'), 'IDRX'), 18386.79);
  assert.equal(fromBaseUnits(1_000_000n, 'USDT'), 1);
});

test('tokenInfo throws on unknown symbols', () => {
  assert.throws(() => tokenInfo('NOPE'), /unknown token NOPE/);
  assert.throws(() => toBaseUnits(1, 'NOPE'), /unknown token/);
});

test('DEFAULT_LIMITS match the documented hard rules', () => {
  assert.deepEqual(DEFAULT_LIMITS, {
    maxPerPayeeUsd: 5,
    maxDailyUsd: 10,
    maxSlippageBps: 100,
    minQuoteTtlMs: 10_000,
  });
});

test('TEXTILE_MIN_USD is 1 (the live mainnet floor)', () => {
  assert.equal(TEXTILE_MIN_USD, 1);
});

test('Textile reactor + ERC-8004 identity addresses are well-formed', () => {
  assert.match(TEXTILE_REACTOR, ADDRESS);
  assert.match(ERC8004_IDENTITY, ADDRESS);
});

test('RPC_URL is an https URL', () => {
  assert.ok(RPC_URL.startsWith('https://'), `RPC_URL=${RPC_URL}`);
});
