// Textile FX RFQ v2 client (keyless path — no API key).
//
// Flow per the Textile docs:
//   preview  -> indicative price, no auth, no taker
//   request  -> firm quote bound to the taker wallet; first call may
//               answer 401 proof_of_control_required, then we sign the
//               EIP-712 TakerControl challenge and retry once
//   approve  -> takerPays of sell token to the reactor (caller does it,
//               waits for the receipt — the reactor pulls inside the swap)
//   swap     -> send transactions.swap from the taker, with the Loops
//               attribution suffix appended to the calldata
//   submit   -> POST /rfq/{id}/submit with X-Rfq-Claim + txHash
//
// Timeouts: the firm request can hold up to ~70s server-side; our
// client timeout is 75s, per the docs. Quote TTL is 60s — the caller
// must re-check expiresAt right before broadcasting.

import { randomBytes } from 'node:crypto';
import { toDataSuffix } from '@celo/attribution-tags';
import { TEXTILE_API } from './config.js';

// Attribution suffix: explicit ATTRIBUTION_SUFFIX wins, otherwise it is
// derived from LOOPS_CODE via the @celo/attribution-tags SDK. Empty
// until registration — the CLI refuses to send txs without a code.
let cachedSuffix = null;
export function attributionSuffix() {
  if (cachedSuffix !== null) return cachedSuffix;
  if (process.env.ATTRIBUTION_SUFFIX) cachedSuffix = process.env.ATTRIBUTION_SUFFIX;
  else if (process.env.LOOPS_CODE) cachedSuffix = toDataSuffix(process.env.LOOPS_CODE);
  else cachedSuffix = '';
  return cachedSuffix;
}

const RFQ_TIMEOUT_MS = 75_000;

async function postJson(path, body, { claimToken = null, timeoutMs = 30_000 } = {}) {
  const headers = { 'Content-Type': 'application/json' };
  if (claimToken) headers['X-Rfq-Claim'] = claimToken;
  const res = await fetch(`${TEXTILE_API}${path}`, {
    method: 'POST',
    headers,
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(timeoutMs),
  });
  const json = await res.json().catch(() => ({}));
  return { status: res.status, json };
}

async function getJson(path, { claimToken = null } = {}) {
  const headers = {};
  if (claimToken) headers['X-Rfq-Claim'] = claimToken;
  const res = await fetch(`${TEXTILE_API}${path}`, {
    headers,
    signal: AbortSignal.timeout(30_000),
  });
  const json = await res.json().catch(() => ({}));
  return { status: res.status, json };
}

export async function preview({ chainId, sellToken, buyToken, sellAmount }) {
  const { status, json } = await postJson('/rfq/preview', { chainId, sellToken, buyToken, sellAmount });
  if (status !== 200) throw new Error(`preview HTTP ${status}: ${JSON.stringify(json).slice(0, 300)}`);
  return json.data;
}

export async function levels(chainId) {
  const { status, json } = await getJson(`/rfq/levels?chainId=${chainId}`);
  if (status !== 200) throw new Error(`levels HTTP ${status}: ${JSON.stringify(json).slice(0, 300)}`);
  return json.data;
}

// EIP-712 TakerControl v1 — domain { name: "Textile Taker Control",
// version: "1", chainId }, message { taker, chainId, nonce, issuedAt }.
export async function signTakerControl(wallet, chainId) {
  const nonce = `0x${randomBytes(32).toString('hex')}`;
  const issuedAt = Date.now();
  const signature = await wallet.signTypedData(
    { name: 'Textile Taker Control', version: '1', chainId },
    {
      TakerControl: [
        { name: 'taker', type: 'address' },
        { name: 'chainId', type: 'uint256' },
        { name: 'nonce', type: 'bytes32' },
        { name: 'issuedAt', type: 'uint256' },
      ],
    },
    { taker: wallet.address, chainId: BigInt(chainId), nonce, issuedAt: BigInt(issuedAt) },
  );
  return { nonce, issuedAt, signature };
}

export async function requestFirmQuote({ wallet, chainId, sellToken, buyToken, sellAmount }) {
  const body = { chainId, sellToken, buyToken, sellAmount, taker: wallet.address };
  let { status, json } = await postJson('/rfq/request', body, { timeoutMs: RFQ_TIMEOUT_MS });
  if (status === 401 && json?.error?.details?.reason === 'proof_of_control_required') {
    const takerProof = await signTakerControl(wallet, chainId);
    ({ status, json } = await postJson('/rfq/request', { ...body, takerProof }, { timeoutMs: RFQ_TIMEOUT_MS }));
  }
  if (status !== 200) throw new Error(`rfq/request HTTP ${status}: ${JSON.stringify(json).slice(0, 400)}`);
  return json.data; // { rfqId, claimToken, status: 'quoted'|'no_quote', quote?, transactions?, ... }
}

export async function submitTxHash(rfqId, claimToken, txHash) {
  const { status, json } = await postJson(`/rfq/${rfqId}/submit`, { txHash }, { claimToken });
  if (status !== 200) throw new Error(`rfq/submit HTTP ${status}: ${JSON.stringify(json).slice(0, 300)}`);
  return json.data;
}

export async function getStatus(rfqId, claimToken) {
  const { status, json } = await getJson(`/rfq/${rfqId}`, { claimToken });
  if (status !== 200) throw new Error(`rfq/status HTTP ${status}: ${JSON.stringify(json).slice(0, 300)}`);
  return json.data;
}

export async function cancelQuote(rfqId, claimToken) {
  const { status, json } = await postJson(`/rfq/${rfqId}/cancel`, {}, { claimToken });
  if (status !== 200) throw new Error(`rfq/cancel HTTP ${status}: ${JSON.stringify(json).slice(0, 300)}`);
  return json.data;
}

// Append an ERC-8021 attribution suffix to swap calldata. The suffix
// is hex (0x...); concatenation is byte-exact — never re-encode.
export function tagCalldata(data, suffixHex) {
  if (!suffixHex) return data;
  if (!suffixHex.startsWith('0x')) throw new Error('attribution suffix must be 0x hex');
  return data + suffixHex.slice(2);
}
