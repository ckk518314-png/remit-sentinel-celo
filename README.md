# RemitSentinel — risk-gated payroll agent on Celo

An agent that pays real people in their own local stablecoin. A client
funds it in USD₮; for each approved payee it gets a firm Textile FX quote,
checks the quote against hard risk limits, swaps on Celo mainnet, and pays
the local stablecoin out — every transaction carrying the hackathon
attribution tag and the agent's ERC-8004 identity.

Built for the **Celo Agents Open for Business** hackathon, **Track 1:
Stablecoin Corridors (Textile FX)**. Submissions close 2026-12-07 09:00
GMT; winners announced 2026-12-11.

## Why this is not another swap demo

Most Track 1 entries will show a swap. This one shows a payroll run with
a named user and a real job done, through a risk engine in the Sentinel
lineage (see `agent/risk.js`): an allowlisted payee list, a per-payee cap,
a daily budget, a slippage guard against the firm quote, quote-expiry
checks, and a pause switch. A compromised or buggy agent cannot drain the
payroll wallet or pay a stranger — the run aborts before the swap is ever
sent.

## How a payroll run works

1. `payroll.json` lists payees: address, corridor (e.g. `cNGN`), amount
   in USD₮, and the job done.
2. For each payee the agent asks Textile for a firm RFQ quote
   (keyless: EIP-712 `TakerControl` proof, no API key).
3. `risk.js` checks the quote: payee allowlisted, size within per-payee
   and daily caps, executed rate within slippage of the quote, quote
   still live.
4. The agent approves `takerPays` to the Textile reactor, sends the swap
   with the attribution tag appended, reports the hash to Textile.
5. The received local stablecoin is transferred to the payee (tagged).
6. A receipt is written to `receipts/` with tx hashes, amounts, rate,
   and CeloScan links.

## Quickstart

```bash
cd agent
npm install
cp .env.example .env   # fill AGENT_PRIVATE_KEY, LOOPS_CODE
node index.js status
node index.js quote --sell USDT --buy cNGN --amount 1
node index.js pay --batch ../payroll.json --dry-run
node index.js pay --batch ../payroll.json
node index.js register   # ERC-8004 identity (once)
```

Faucets (open until Dec 7): CELO `PM2M4C`, USD₮ `QXO4ND` at
app.faucetdrops.io. Note the Textile mainnet minimum is **$1** of
notional per swap — the 0.10 USD₮ faucet claim alone is not enough for
a live conversion; the payroll wallet needs at least $1 USD₮.

## Development

```bash
npm run build   # syntax-check every agent source + test file, verify demo page + README + payroll list exist
npm test        # Node's built-in runner: risk engine, attribution tags, config, ERC-8004 (31 tests, 5 files)
```

CI runs the same two commands on every push to `main` (`.github/workflows/ci.yml`, Node 22).

## Layout

- `agent/` — the agent (Node.js + ethers v6, zero framework)
  - `config.js` — chains, tokens, corridors, limits
  - `textile.js` — Textile RFQ v2 client (preview / request / submit)
  - `risk.js` — payout risk engine
  - `erc8004.js` — ERC-8004 identity registry
  - `payout.js` — payroll-run orchestration
  - `index.js` — CLI
  - `server.js` — read-only dashboard
- `contracts/` — (stretch) on-chain vault enforcing the same caps
- `docs/PLAN.md` — build plan, decisions, live-run log

## Links

- Hackathon: https://www.loops.house/agents-open-for-business
- Textile FX docs: https://fx-docs.textilecredit.com
- Attribution tags: https://github.com/celo-org/attribution-tags
- ERC-8004 on Celo: https://docs.celo.org/build/agents/8004
