# RemitSentinel build plan — Celo Agents Open for Business, Track 1

## Facts established 2026-12-02 (verified live, not from memory)

- Eligibility: Loops page lists NO country exclusion and NO KYC. Prizes
  are set in USD, paid in CELO to the payout wallet registered at
  sign-up. China is not excluded. Track 1 needs no passport proof
  (Self Agent ID is only "recommended" there).
- Deadline: Mon 2026-12-07 09:00 GMT = 17:00 Beijing. Winners 12-11.
- Track 1 hard requirements: >=1 tagged Textile FX conversion on Celo
  mainnet in a listed corridor, used in the product flow; payments in a
  local stablecoin reach a recipient OUTSIDE the team; ERC-8004 identity;
  no arbitrage / self-trading / maker activity.
- Judging (Track 1): quality of execution 25%, clear value prop 25%,
  initial traction with tagged onchain activity 25%, named user with a
  real job done 25%.
- Textile v2 RFQ, Celo chain 42220, API https://api.textilecredit.com/v2:
  - `POST /rfq/preview` no-auth indicative price.
  - `GET /rfq/levels?chainId=42220` live price ladder. VERIFIED LIVE
    2026-12-02: USDT->cNGN min sell 1,000,000 base units ($1.00),
    buy ~1,446,067,576 base units at that size (rate ~1446 cNGN/USDT).
  - `POST /rfq/request` firm quote, keyless via EIP-712 `TakerControl`
    (domain {name:"Textile Taker Control",version:"1",chainId},
    type TakerControl{taker,chainId,nonce,issuedAt}); grant lasts ~12h.
    Client timeout 75s. Quote TTL 60s.
  - Execute: approve `takerPays` to reactor, wait receipt, send
    `transactions.swap` from taker, then `POST /rfq/{id}/submit`
    with `X-Rfq-Claim: <claimToken>` and `{txHash}`.
  - Mainnet minimum is $1 notional per swap. Faucet USD₮ is only 0.10
    per claim — NOT enough for a live swap. Payroll wallet needs
    >= $1 real USD₮ on Celo mainnet (funding decision owed by kle).
- Celo RPC https://forno.celo.org VERIFIED LIVE (chainId 0xa4ec).
- ERC-8004 Identity Registry on Celo mainnet:
  0x8004A169FB4a3325136EB29fA0ceB6D2e539a432. `register(string agentURI)`
  mints the agent NFT. Gas payable in CELO (faucet 0.25 CELO, code
  PM2M4C) — enough for registration + a few txs.
- Attribution: code is derived from the GitHub repo slug,
  `codeFromRepo("owner/repo")` = "celo_" + first 12 hex of
  SHA-256("owner/repo"). It must match the code Loops assigns at
  registration — assert at startup. Suffix via
  `@celo/attribution-tags` `toDataSuffix(code)`, appended to swap
  calldata AND to every other tx (ERC-8004 register, payout transfer).
  Keyless Textile callers do NOT get Textile's own suffix, so ours is
  the only tag — append exactly once.
- Tokens on Celo mainnet: USD₮ 0x48065fbBE25f71C9282ddf5e1cD6D6A887483D5e,
  cNGN 0xF6829D7393dAe24509eb1E52eE8e572e2E271a4f,
  IDRX 0x18Bc5bcC660cf2B9cE3cd51a404aFe1a0cBD3C22,
  wBRL 0xD76f5Faf6888e24D9F04Bf92a0c8B921FE4390e0,
  wARS 0x0DC4F92879B7670e5f4e4e6e3c801D229129D90D.
  Textile LimitOrderReactor 0xa9AA0a64769cBed4d3B1Ceb4Df01CdE915C235b3.

## Decisions

- Primary corridor for the first live run: USDT -> cNGN (deepest book,
  Nigerian builders are the largest Celo community — easiest real
  recipient to find). Fallback: USDT -> IDRX.
- Named user: a volunteer builder from the Celo hackathon Telegram
  (t.me/celoagenthackathons) paid for a real micro-task (review/test
  the agent) in their local stablecoin. Amount $1-2. NOT self-payment,
  NOT a team wallet. Recruit after the agent works end-to-end on
  preview/dry-run; do not promise anything before the code runs.
- Risk engine is the differentiator (Sentinel lineage, fresh code):
  allowlist, per-payee cap, daily budget, slippage guard, expiry
  check, pause. Agent-side first; on-chain vault only if time
  remains after the live run + video (Dec 5-6 window).
- Repo account: PENDING kle decision (A: ckk518314-png with new gh
  auth; B: KLe518314 now, transfer later). Registration needs the
  public repo URL, so registration waits on this.
- Funding: PENDING kle decision — need >= $1 USD₮ on Celo mainnet in
  the agent wallet. The money is not spent/lost: it becomes local
  stablecoin paid to the volunteer (or held in the agent wallet).
  Options: MEXC withdrawal via Celo network (MEXC registration in
  progress), or bridge from Solana.
- X follows (@Celo, @CeloDevs) must be done from backup @suncoke2026 —
  main X account frozen 2026-11-30.

## Build order

1. [x] Verify eligibility, rules, payout, Textile API, ERC-8004, attribution.
2. [x] Report to main chat (A/B repo decision + funding question).
3. [ ] Agent code + offline tests (risk, tag, quote math).
4. [ ] Live preview/levels check from the agent (no funds needed).
5. [ ] Repo created + pushed (after kle picks A/B).
6. [ ] Loops registration (gets attribution code; assert vs codeFromRepo).
7. [ ] Faucet claims (CELO; USD₮ 0.10 as top-up only).
8. [ ] Fund >= $1 USD₮ (kle's call on the route).
9. [ ] ERC-8004 register on mainnet (tagged tx).
10. [ ] Recruit volunteer recipient (Celo Telegram), agree micro-task.
11. [ ] Live payroll run $1 USDT -> cNGN -> volunteer. Receipts + links.
12. [ ] Demo video (live terminal + CeloScan), README, submission.
13. [ ] (Stretch) vault contract / second corridor (IDRX) run.

## Live-run log

- 2026-12-02 09:11 UTC: levels USDT->cNGN live, min $1.00, rate ~1446.
- 2026-12-02 09:14 UTC: forno.celo.org live, chainId 42220.
- 2026-12-02 09:20 UTC: agent built. Offline tests 11/11 pass (risk 9/9,
  attribution 2/2 incl. SDK round-trip of the tag). Live preview via the
  agent: 1 USDT -> 1,446.07 cNGN, fee 199 base units (~$0.0002).
  Agent wallet (fresh, unfunded): 0x658c2904BcA6875183F6Faa5ED5A25eE75331Afd.
  Private key only in agent/.env (gitignored, never in chat/files).
- 2026-12-02 09:35 UTC: Loops registration inspection (read-only browser
  task): enroll URL is
  https://www.loops.house/agents-open-for-business/enroll, behind a
  Loops sign-in. Sign-in methods: email one-time code, Google, GitHub
  (no password, no wallet). Form fields NOT observable pre-sign-in.
  CAUTION: the browser report also quoted a DIFFERENT Loops event
  ($100,000, AgentFi tracks, Nov 30-Dec 29, "agent token" rules) — that
  is not our event; our event is the $5,000 Celo one verified from the
  Loops page text + beehiiv newsletter. Do not act on the $100k details.
  Plan: sign in with Hotmail email OTP (kle518314@hotmail.com, per
  registration rules) AFTER the repo exists; GitHub sign-in is the
  fallback.
- 2026-12-02 09:36 UTC: $1 funding verification (for kle's decision):
  OKX USDT -> Celo network NOT listed on OKX (Oct 11, 2026 fee
  comparison; OKX's own 16-network USDT list has no Celo). BUT OKX
  CELO-coin withdrawal on Celo IS open (fee 0.0043 CELO, min 1, live
  Dec 1-2 data). Workable OKX route: spot-swap ~$1.30 USDT -> CELO
  (~25 CELO), withdraw to agent wallet on Celo, swap CELO -> USDT
  on-chain (Ubeswap/Mento). MEXC DEAD: KYC country list shows China
  Unavailable, no account ever created (verified 2026-12-01). Solana
  bridge: wallet 7enDUF99... is NOT empty — live check 2026-12-02
  09:36: 0.028985 SOL + 2.4 USDC; bridgeable via Wormhole but spends
  the make.fun reserve and has the most steps. Recommended: OKX CELO
  route. Awaiting kle's pick.
- 2026-12-02 09:38 UTC: kle picked "OKX withdraw $1 USDT to Celo".
  VERIFIED NOT POSSIBLE as stated: OKX's USDT withdrawal list (fresh
  crawl 2026-12-02 01:38 UTC, 16 networks) has NO Celo — confirmed by
  two independent fee trackers (Oct 11 + Dec 2). Binance DOES list
  USDT on CELO (fee 0.05, min 5, contract 0x4806...3d5e) but kle has
  no Binance route. Workable OKX alternatives reported to main chat:
  (A) swap ~$1.50 USDT -> CELO in OKX, withdraw CELO on Celo network
  (fee 0.0043 CELO, min 1) to the agent wallet, swap CELO -> USDT
  on-chain; (B) withdraw 2 USDT via Arbitrum (USDT0, fee 0.0023,
  min 2) then bridge to Celo. Awaiting kle's call on A vs B.
  gh device code B7E6-CD96 still polling, expires ~09:49 CST.
- 2026-12-02 09:39 UTC: gh auth complete — logged in as ckk518314-png.
  Repo created + pushed: https://github.com/ckk518314-png/remit-sentinel-celo
  (public, commit d24bf00, .env verified NOT in repo). LOOPS_CODE
  celo_259e5ad83d75 + REPO_SLUG set in agent/.env; `node index.js
  status` confirms attribution code. Loops registration browser task
  started (task c1ca40c1, cloud Env 1): sign in via Hotmail email OTP,
  enroll with payout wallet = agent wallet 0x658c...31Afd, track
  Stablecoin Corridors. Awaiting its result / OTP request.
- 2026-12-02 09:41 UTC: kle picked route A. Chain watch set: hook
  celo-agent-celo-arrival (polls Forno eth_getBalance every 120s,
  dry-run verified silent at 0 balance, wakes once on arrival then
  disables itself, reports to main chat). Balance checked 09:40: 0.
  On arrival: swap CELO -> USDT on Celo, then live Textile run.
- (append every live tx here with hash + CeloScan link)
