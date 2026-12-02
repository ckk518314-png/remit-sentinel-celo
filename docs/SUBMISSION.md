# RemitSentinel — submission draft (fill in after Loops registration)

## Project name

RemitSentinel — a risk-gated payroll agent on Celo

## One-liner

A client funds it in USD₮; it converts via Textile FX and pays
freelancers in their own local stablecoin — every payout passing
allowlist, per-payee, daily-budget and slippage gates first.

## Track

Track 1 — Stablecoin Corridors (Textile FX). Primary corridor USDT → cNGN.
(Stretch: second live run USDT → IDRX.)

## What was built

- `agent/` — Node.js + ethers v6, no framework. RFQ v2 client (keyless
  EIP-712 TakerControl proof), risk engine, ERC-8004 registration,
  payroll-run orchestration, receipts, read-only dashboard.
- Risk gates (the differentiator): allowlisted payees only, per-payee
  cap $5, daily budget $10, slippage guard 1% vs the firm quote,
  quote-expiry check, pause switch. A bad quote or a stranger payee
  aborts the run before any transaction is sent.
- Every transaction carries the Loops attribution tag
  (`@celo/attribution-tags`, code derived from the repo slug) and the
  agent's ERC-8004 identity.

## Real user, real job (fill in after the live run)

- Payee: <name / Telegram handle>, <country>
- Job done: <micro-task, e.g. reviewed the agent README + tested the
  dashboard and reported bugs>
- Paid: <amount> <local stablecoin> (<~$X>), tx <CeloScan link>
- Conversion: <amount> USD₮ → <amount> <local>, Textile RFQ <id>,
  swap tx <CeloScan link>
- ERC-8004 agent id: <id>, registration tx <CeloScan link>

## Links (fill in)

- Repo: https://github.com/<owner>/remit-sentinel-celo
- Demo video: <link>
- CeloScan (agent wallet): https://celoscan.io/address/<agent>

## Volunteer recruitment (post in t.me/celoagenthackathons AFTER the
## agent is proven on preview/dry-run — do not promise before it runs)

> Hi, I'm building RemitSentinel for the Celo Agents hackathon
> (Track 1: payroll agent that pays in local stablecoins via Textile
> FX). Looking for one volunteer in Nigeria / Indonesia / Brazil to be
> the first real payee: a ~$1-2 payment in cNGN / IDRX / wBRL for a
> small task (review my README + try the dashboard, ~15 min). You'd
> need a Celo wallet address that can receive the local stablecoin.
> Payment is on Celo mainnet, fully on-chain and verifiable. DM me if
> interested — first come, first served, one person only.

## Notes for the submission form

- Prize payout wallet: <kle's EVM wallet — kle decides; agent wallet
  0x658c2904BcA6875183F6Faa5ED5A25eE75331Afd is the OPERATING wallet,
  not necessarily the payout wallet>
- Follow @Celo and @CeloDevs on X from @suncoke2026 (main account frozen).
