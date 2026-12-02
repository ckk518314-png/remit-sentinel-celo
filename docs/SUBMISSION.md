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

## Real user, real job (live run 2026-12-02 15:24 CST)

- Payee: Micheal I Sivan Ai, Nigeria (Telegram @ckk518314 DM)
- Job done: reviewed the agent README + tested the dashboard (~15 min)
- Paid: 1,442.23146 cNGN (~$1), payout tx https://celoscan.io/tx/0x63cc05e9d3d524cfe8f68b72ef56559643c467281b3d84b9bce7908218fb664d (block 84295527)
- Conversion: 1 USD₮ → 1,442.23146 cNGN, Textile RFQ rfq_SBfsnlPJRSNBoYiD (firm rate 1442.23146, fee 199), swap tx https://celoscan.io/tx/0xde2a53527aee17c92ed4c8b87d4210d1c93a0878d0c4f0d9792abbcde687f156 (block 84295520, attribution tag celo_859be15acd1c in calldata, verified on-chain)
- ERC-8004 agent id: 10206, registration tx https://celoscan.io/tx/0x51a73da441c709398c043a059a2c90b86f9dbd045c7872dea902a449652e5f86

## Links

- Repo: https://github.com/ckk518314-png/remit-sentinel-celo
- Demo video: https://github.com/ckk518314-png/remit-sentinel-celo/releases/download/celo-demo-20261202/remitsentinel-demo-final.mp4 (64s)
- Demo page: https://ckk518314-png.github.io/remit-sentinel-celo/
- CeloScan (agent wallet): https://celoscan.io/address/0x658c2904BcA6875183F6Faa5ED5A25eE75331Afd

## Submission status

- SUBMITTED 2026-12-02 20:52 CST, Loops submission ID c5ac712c… (truncated as shown). Track 1 Stablecoin Corridors. Winners announced 2026-12-11.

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
