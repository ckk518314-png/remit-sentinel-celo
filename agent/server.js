// Read-only dashboard: balances, budget, payees, receipts.
// No keys, no sending — it only reads the chain and receipts/.

import { createServer } from 'node:http';
import { readdirSync, readFileSync, existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { config as dotenv } from 'dotenv';
dotenv();

import { JsonRpcProvider, formatUnits } from 'ethers';
import { CHAIN_ID, RPC_URL, TOKENS } from './config.js';
import { tokenBalance } from './payout.js';
import { ownedAgentIds } from './erc8004.js';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const PORT = Number(process.env.DASHBOARD_PORT || 3101);

export default async function start() {
  const provider = new JsonRpcProvider(RPC_URL);
  const address = process.env.AGENT_ADDRESS || '';
  const receiptsDir = join(ROOT, 'receipts');
  const receipts = existsSync(receiptsDir)
    ? readdirSync(receiptsDir).filter((f) => f.endsWith('.json')).map((f) => JSON.parse(readFileSync(join(receiptsDir, f), 'utf8')))
    : [];

  const server = createServer(async (req, res) => {
    if (req.url !== '/') { res.writeHead(404); res.end('not found'); return; }
    let balances = {};
    let ids = [];
    if (address) {
      balances.CELO = formatUnits(await provider.getBalance(address), 18);
      for (const s of Object.keys(TOKENS)) balances[s] = await tokenBalance(provider, s, address);
      ids = await ownedAgentIds(provider, address);
    }
    const rows = receipts.map((r) => `<tr><td>${r.payee}</td><td>${r.amountUsd} USDT → ${r.paidAmount ?? '?'} ${r.corridor}</td><td>${r.txs.swap ? `<a href="https://celoscan.io/tx/${r.txs.swap}">swap</a>` : ''} ${r.txs.payout ? `<a href="https://celoscan.io/tx/${r.txs.payout}">payout</a>` : ''}</td><td>${r.job}</td></tr>`).join('');
    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
    res.end(`<!doctype html><html><head><meta charset="utf-8"><title>RemitSentinel</title></head><body>
<h1>RemitSentinel — Celo payroll agent</h1>
<p>wallet: ${address || '(set AGENT_ADDRESS)'} · chain ${CHAIN_ID} · ERC-8004: ${ids.map(String).join(', ') || 'not registered'}</p>
<h2>Balances</h2><pre>${JSON.stringify(balances, null, 2)}</pre>
<h2>Receipts (${receipts.length})</h2>
<table border="1" cellpadding="6"><tr><th>Payee</th><th>Paid</th><th>Txs</th><th>Job</th></tr>${rows || '<tr><td colspan="4">no payouts yet</td></tr>'}</table>
<p>Attribution code: ${process.env.LOOPS_CODE || '(pending registration)'}</p>
</body></html>`);
  });
  server.listen(PORT, () => console.log(`dashboard: http://localhost:${PORT}`));
}
