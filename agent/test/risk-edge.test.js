import test from 'node:test';
import assert from 'node:assert/strict';
import { createRiskEngine, quoteRate } from '../risk.js';

const LIMITS = { maxPerPayeeUsd: 5, maxDailyUsd: 10, maxSlippageBps: 100, minQuoteTtlMs: 10_000 };
const ALICE = '0x1111111111111111111111111111111111111111';

test('zero / negative amounts are refused as amount-not-positive', () => {
  const r = createRiskEngine({ allowlist: [ALICE], limits: LIMITS });
  assert.ok(r.checkPayout({ payee: { address: ALICE }, amountUsd: 0 }).reasons.includes('amount-not-positive'));
  assert.ok(r.checkPayout({ payee: { address: ALICE }, amountUsd: -1 }).reasons.includes('amount-not-positive'));
});

test('isAllowed is case-insensitive (checksummed vs lowercase)', () => {
  const r = createRiskEngine({ allowlist: ['0x658c2904BcA6875183F6Faa5ED5A25eE75331Afd'], limits: LIMITS });
  assert.equal(r.isAllowed('0x658c2904bca6875183f6faa5ed5a25ee75331afd'), true);
  assert.equal(r.isAllowed('0x658C2904BCA6875183F6FAA5ED5A25EE75331AFD'), true);
});

test('quote with unparseable expiry is refused', () => {
  const r = createRiskEngine({ allowlist: [ALICE], limits: LIMITS });
  const c = r.checkQuote({ quote: { status: 'quoted', expiresAt: 'not-a-date', rate: 1446, previewRate: 1446 }, nowMs: Date.now() });
  assert.equal(c.ok, false);
  assert.ok(c.reasons.includes('quote-expiry-unparseable'));
});

test('quoteRate returns null when the sell amount is zero', () => {
  assert.equal(quoteRate({ sellAmount: '0', buyAmount: '1446067576' }, 6, 6), null);
});

test('a quote 0.9% off preview still passes (inside the 1% limit)', () => {
  const r = createRiskEngine({ allowlist: [ALICE], limits: LIMITS });
  const now = Date.now();
  const close = { status: 'quoted', expiresAt: new Date(now + 60_000).toISOString(), rate: 1446 * 1.009, previewRate: 1446 };
  assert.equal(r.checkQuote({ quote: close, nowMs: now }).ok, true);
});
