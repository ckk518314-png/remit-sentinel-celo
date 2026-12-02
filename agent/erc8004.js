// ERC-8004 agent identity on Celo mainnet.
//
// The agent's identity is an ERC-721 NFT in the Identity Registry.
// register(agentURI) mints it to the caller and binds the agent wallet
// to the sending address. agentURI is a data: URI carrying the
// registration JSON — no hosting needed, nothing to keep alive.
//
// Every registration transaction carries the attribution suffix, like
// every other transaction this agent sends.

import { Contract } from 'ethers';
import { ERC8004_IDENTITY } from './config.js';

export const IDENTITY_ABI = [
  'function register(string agentURI) returns (uint256)',
  'function agentURI(uint256 agentId) view returns (string)',
  'function ownerOf(uint256 agentId) view returns (address)',
  'function balanceOf(address owner) view returns (uint256)',
  'function tokenOfOwnerByIndex(address owner, uint256 index) view returns (uint256)',
];

export function agentRegistrationJson({ name, description, repo, wallet }) {
  return {
    name,
    description,
    image: '',
    services: [
      { name: 'repo', endpoint: repo },
      { name: 'wallet', endpoint: wallet },
    ],
  };
}

export function agentUriFor(metadata) {
  const json = JSON.stringify(metadata);
  return `data:application/json;base64,${Buffer.from(json, 'utf8').toString('base64')}`;
}

export function identityContract(signerOrProvider) {
  return new Contract(ERC8004_IDENTITY, IDENTITY_ABI, signerOrProvider);
}

// Returns the agent IDs already owned by `address` (usually 0 or 1).
// NOTE: this registry's tokenOfOwnerByIndex reverts (no enumerable
// extension), so fall back to the known ID from .env, then to scanning
// Transfer events to the owner over a bounded recent range.
export async function ownedAgentIds(provider, address) {
  const reg = identityContract(provider);
  const bal = await reg.balanceOf(address);
  if (bal === 0n) return [];
  const known = process.env.AGENT_ID ? BigInt(process.env.AGENT_ID) : null;
  if (known !== null) {
    try {
      if ((await reg.ownerOf(known)).toLowerCase() === address.toLowerCase()) return [known];
    } catch { /* fall through */ }
  }
  try {
    const ids = [];
    for (let i = 0n; i < bal; i++) ids.push(await reg.tokenOfOwnerByIndex(address, i));
    return ids;
  } catch {
    const latest = await provider.getBlockNumber();
    const transferSig = '0xddf252ad1be2c89b69c2b068fc378daa952ba7f163c4a11628f55a4df523b3ef';
    const logs = await provider.getLogs({
      address: ERC8004_IDENTITY,
      fromBlock: Math.max(0, latest - 5_000_000),
      toBlock: 'latest',
      topics: [transferSig, null, '0x000000000000000000000000' + address.slice(2).toLowerCase()],
    });
    return logs.map((l) => BigInt(l.topics[3]));
  }
}

// Register once. Returns { agentId, txHash }.
export async function registerAgent(signer, metadata, { tagCalldata = (d) => d } = {}) {
  const reg = identityContract(signer);
  const uri = agentUriFor(metadata);
  const tx = await reg.register.populateTransaction(uri);
  const tagged = { ...tx, data: tagCalldata(tx.data) };
  const sent = await signer.sendTransaction(tagged);
  const receipt = await sent.wait();
  // Token ID is the Transfer event's tokenId (from zero address).
  const transfer = receipt.logs.find((l) => l.topics[0] === '0xddf252ad1be2c89b69c2b068fc378daa952ba7f163c4a11628f55a4df523b3ef');
  const agentId = transfer ? BigInt(transfer.topics[3]) : null;
  return { agentId, txHash: sent.hash, receipt };
}
