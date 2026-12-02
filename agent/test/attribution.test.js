import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { toDataSuffix, fromDataSuffix, codeFromRepo } from '@celo/attribution-tags';
import { tagCalldata } from '../textile.js';
import { codeFromRepo as localCodeFromRepo } from '../attribution.js';

test('codeFromRepo matches the SDK derivation (SHA-256 slug, 12 hex)', () => {
  const slug = 'KLe518314/remit-sentinel-celo';
  const expected = `celo_${createHash('sha256').update(slug.toLowerCase()).digest('hex').slice(0, 12)}`;
  assert.equal(codeFromRepo(slug), expected);
  assert.equal(localCodeFromRepo(slug), expected);
  assert.equal(localCodeFromRepo('https://github.com/KLe518314/remit-sentinel-celo'), expected);
  // The worked example from the BUILDERS.md guide:
  assert.equal(codeFromRepo('gigahierz/trading-bot-updown'), 'celo_7b3c251337be');
});

test('tagCalldata appends the suffix byte-exact and it decodes back', () => {
  const code = 'celo_7b3c251337be';
  const suffix = toDataSuffix(code);
  const callData = '0x095ea7b3000000000000000000000000a9aa0a64769cbed4d3b1ceb4df01cde915c235b300000000000000000000000000000000000000000000000000000000000f4240';
  const tagged = tagCalldata(callData, suffix);
  assert.ok(tagged.startsWith(callData));
  assert.ok(tagged.length > callData.length);
  const decoded = fromDataSuffix(tagged);
  assert.ok(decoded);
  assert.ok(decoded.codes.includes(code));
  // Empty suffix leaves calldata untouched.
  assert.equal(tagCalldata(callData, ''), callData);
  assert.equal(tagCalldata(callData, null), callData);
});
