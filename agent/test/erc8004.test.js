import test from 'node:test';
import assert from 'node:assert/strict';
import { agentRegistrationJson, agentUriFor, IDENTITY_ABI } from '../erc8004.js';

const META = {
  name: 'RemitSentinel',
  description: 'Risk-gated payroll agent on Celo',
  repo: 'https://github.com/ckk518314-png/remit-sentinel-celo',
  wallet: '0x658c2904BcA6875183F6Faa5ED5A25eE75331Afd',
};

test('agentRegistrationJson carries name, description, repo + wallet services', () => {
  const json = agentRegistrationJson(META);
  assert.equal(json.name, META.name);
  assert.equal(json.description, META.description);
  assert.equal(json.image, '');
  assert.deepEqual(json.services, [
    { name: 'repo', endpoint: META.repo },
    { name: 'wallet', endpoint: META.wallet },
  ]);
});

test('agentUriFor is a data: URI that decodes back to the same metadata', () => {
  const uri = agentUriFor(agentRegistrationJson(META));
  assert.ok(uri.startsWith('data:application/json;base64,'));
  const decoded = JSON.parse(Buffer.from(uri.slice('data:application/json;base64,'.length), 'base64').toString('utf8'));
  assert.deepEqual(decoded, agentRegistrationJson(META));
});

test('agentRegistrationJson does not mutate its input', () => {
  const input = { ...META };
  agentRegistrationJson(input);
  assert.deepEqual(input, META);
});

test('IDENTITY_ABI exposes register / agentURI / ownerOf / balanceOf', () => {
  const joined = IDENTITY_ABI.join('\n');
  for (const fn of [
    'function register(string agentURI) returns (uint256)',
    'function agentURI(uint256 agentId) view returns (string)',
    'function ownerOf(uint256 agentId) view returns (address)',
    'function balanceOf(address owner) view returns (uint256)',
  ]) {
    assert.ok(joined.includes(fn), `ABI missing ${fn}`);
  }
});
