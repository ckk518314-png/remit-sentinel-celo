import test from 'node:test';
import assert from 'node:assert/strict';
import { createRiskEngine, quoteRate } from '../risk.js';

const LIMITS = { maxPerPayeeUsd: 5, maxDailyUsd: 10, maxSlippageBps: 100, minQuoteTtlMs: 10_000 };
const ALICE = '0x1111111111111111111111111111111111111111';
const BOB = '0x2222222222222222222222222222222222222222';

test('happy path: allowlisted payee, $1, within budget', () => {
  const r = createRiskEngine({ allowlist: [ALICE], limits: LIMITS, spentTodayUsd: 0 });
  assert.deepEqual(r.checkPayout({ payee: { address: ALICE }, amountUsd: 1 }), { ok: true, reasons: [] });
});

test('stranger payee is refused', () => {
  const r = createRiskEngine({ allowlist: [ALICE], limits: LIMITS });
  const c = r.checkPayout({ payee: { address: BOB }, amountUsd: 1 });
  assert.equal(c.ok, false);
  assert.ok(c.reasons.includes('payee-not-allowlisted'));
});

test('below the $1 Textile minimum is refused', () => {
  const r = createRiskEngine({ allowlist: [ALICE], limits: LIMITS });
  const c = r.checkPayout({ payee: { address: ALICE }, amountUsd: 0.5 });
  assert.equal(c.ok, false);
  assert.ok(c.reasons.includes('below-textile-minimum-1-usd'));
});

test('over per-payee cap is refused', () => {
  const r = createRiskEngine({ allowlist: [ALICE], limits: LIMITS });
  const c = r.checkPayout({ payee: { address: ALICE }, amountUsd: 6 });
  assert.equal(c.ok, false);
  assert.ok(c.reasons.includes('over-per-payee-cap'));
});

test('over daily budget is refused, and recordSpend tracks it', () => {
  const r = createRiskEngine({ allowlist: [ALICE], limits: LIMITS, spentTodayUsd: 8 });
  assert.equal(r.checkPayout({ payee: { address: ALICE }, amountUsd: 3 }).ok, false);
  assert.equal(r.checkPayout({ payee: { address: ALICE }, amountUsd: 2 }).ok, true);
  r.recordSpend(2);
  assert.equal(r.spentTodayUsd, 10);
  assert.equal(r.checkPayout({ payee: { address: ALICE }, amountUsd: 1 }).ok, false);
});

test('paused engine refuses everything', () => {
  const r = createRiskEngine({ allowlist: [ALICE], limits: LIMITS, paused: true });
  const c = r.checkPayout({ payee: { address: ALICE }, amountUsd: 1 });
  assert.equal(c.ok, false);
  assert.ok(c.reasons.includes('paused'));
});

test('quote checks: live quote passes, expiring quote fails', () => {
  const r = createRiskEngine({ allowlist: [ALICE], limits: LIMITS });
  const now = Date.now();
  const good = { status: 'quoted', expiresAt: new Date(now + 60_000).toISOString(), rate: 1446, previewRate: 1446 };
  assert.equal(r.checkQuote({ quote: good, nowMs: now }).ok, true);
  const dying = { status: 'quoted', expiresAt: new Date(now + 5_000).toISOString(), rate: 1446, previewRate: 1446 };
  const c = r.checkQuote({ quote: dying, nowMs: now });
  assert.equal(c.ok, false);
  assert.ok(c.reasons.includes('quote-expiring'));
  assert.equal(r.checkQuote({ quote: { status: 'no_quote' }, nowMs: now }).ok, false);
});

test('quote checks: >1% slippage vs preview fails', () => {
  const r = createRiskEngine({ allowlist: [ALICE], limits: LIMITS });
  const now = Date.now();
  const bad = { status: 'quoted', expiresAt: new Date(now + 60_000).toISOString(), rate: 1420, previewRate: 1446 };
  const c = r.checkQuote({ quote: bad, nowMs: now });
  assert.equal(c.ok, false);
  assert.ok(c.reasons.some((x) => x.startsWith('slippage-')));
});

test('quoteRate converts base units with decimals', () => {
  // 1 USDT (6dp) -> 1,446,067,576 cNGN base units (6dp) = 1446.07 cNGN
  const q = { sellAmount: '1000000', buyAmount: '1446067576' };
  assert.ok(Math.abs(quoteRate(q, 6, 6) - 1446.067576) < 1e-6);
  // 1 USDT (6dp) -> 18,386.79 IDRX (2dp) = 1,838,679 base units
  const q2 = { sellAmount: '1000000', buyAmount: '1838679' };
  assert.ok(Math.abs(quoteRate(q2, 6, 2) - 18386.79) < 1e-6);
});
