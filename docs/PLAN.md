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
- 2026-12-02 09:43 UTC: Loops account created (Keke Chen,
  kle518314@hotmail.com, email OTP fetched from Hotmail by Muse),
  enrollment done. SITE-ISSUED code celo_859be15acd1c differs from
  repo-derived celo_259e5ad83d75 (no SHA-256 candidate matched —
  slug/URL/name/account/email all tried). Site code is authoritative:
  agent/.env now LOOPS_CODE=SITE_LOOPS_CODE=celo_859be15acd1c,
  CLI guard updated, tests 11/11, pushed as 3885bb9. Logo generated
  (gold shield + checkmark) and granted to the submission browser
  task; submission form Step 1 of 4 in progress.
- 2026-12-02 09:46 UTC: submission blocked on Logo upload — cloud
  browser has no upload action / no native file picker. Retried with
  instruction to set the file input's files directly (PNG first,
  webp fallback). Logo files also copied to Go 3 Desktop as fallback
  (remit-sentinel-logo.png + .webp) for a Go 3 Thorium upload if the
  cloud route fails. Step 1 values intact, signed in as Keke Chen.
- 2026-12-02 09:50 UTC: submission PAUSED at Step 2 (not submitted).
  Step 1 done; Step 2 filled: repo, wallets, contacts (Telegram
  @ckk518314 verified 2026-11-16, user id 5710505412), region China,
  site code celo_859be15acd1c, track details, founder X
  https://x.com/suncoke2026. Missing (all need the live run):
  real screenshot, live app URL, demo video, ERC-8004 ID; follows
  @Celo/@CeloDevs NOT claimed (unverified). Faucet claim browser task
  started (task 859bd388, app.faucetdrops.io, CELO code PM2M4C) to
  fund registration gas early. Accounts registry updated (Loops +
  Telegram).
- 2026-12-02 09:51 UTC: submission browser task ended (paused, NOT
  submitted, nothing paid). Step 1 verified complete (logo PNG
  uploaded, name/tagline/description as briefed). Step 2 filled and
  verified: repo, agent + payout wallet 0x658c...31Afd, contacts incl.
  Telegram @ckk518314, region China, site code celo_859be15acd1c,
  named user, track details, founder X. Still missing: real
  screenshot, live app URL, demo video, ERC-8004 ID, follows
  unclaimed. Form left open on Step 2 in the cloud window (may close
  after ~2h idle — all values are recorded here, resuming = re-fill).
  Payout-wallet editability after submission still unknown.
- 2026-12-02 ~10:00 UTC live funding run (all verified on-chain):
  * 25.0 CELO arrived from OKX (09:52 UTC, ~$1.44).
  * Swap 1 — 24.5 CELO -> 1.4162196936149642 cUSD, Ubeswap V2.
    Approve 0xa82d0c6b2f25e62000d529b395950a8d5102233bca2de78066611e37273df1f3,
    swap 0x94f6491afd2f80a3eff200cad331f971262a0e2e3f83a11d9cd5a01923be6384,
    block 84276279. Lessons: deployed router has NO
    swapExactCELOForTokens (token-only ABI); 0x471E… is the CeloToken
    ERC20 whose balance mirrors native CELO — no wrap step, approve
    + swapExactTokensForTokens. WCELO deposit() reverts (not a WETH).
  * Swap 2 — 1.4162196936149642 cUSD -> 1.417424 USDT, Uniswap V3
    fee=100 pool 0x5dC631aD6C26BEA1a59fBF2C2680CF3df43d249f.
    Swap 0x8f9712599bd20e0bcd6090a26fcb7108b44144c7b43063f6e98a69cca4d160cb,
    block 84277276. Lessons: Ubeswap V2 has NO cUSD-USDT pair;
    Curve Tripool holds Portal USDT (wrong token for Textile);
    SwapRouter02 exactInputSingle struct has NO deadline (7 fields)
    — an 8-field encoding silently mis-decodes (amountIn becomes the
    deadline value, minOut becomes amountIn) and reverts with no data;
    verified on a Foundry mainnet fork before re-sending.
  * ERC-8004 — agent id 10206, tx
    0x51a73da441c709398c043a059a2c90b86f9dbd045c7872dea902a449652e5f86.
    ownerOf(10206) + balanceOf(1) verified. Registry quirks:
    agentURI() and tokenOfOwnerByIndex() both revert; ownedAgentIds
    now falls back to AGENT_ID in .env + Transfer-event scan.
  * Balances after: CELO 0.3286, USDT 1.417424 (above Textile $1 min).
  * Tests still 11/11. All code pushed (commit 1e28bb4).
- NEXT: recruit volunteer payee in Celo Telegram, fill payroll.json,
  live Textile pay $1 USDT->cNGN, then screenshot / live URL / video
  / resume Loops submission.
  * Live URL plan: dashboard is a plain Node http server (port 3101,
    read-only, no keys) — deploy as a STATIC snapshot page on GitHub
    Pages from the repo (balances + receipts + CeloScan links,
    regenerated after the live run), same pattern as skyline-clutch.
    Do this after the live run so the page shows the real receipt.
- Recruitment — kle 2026-12-02 ~10:30 UTC: volunteer search is MUSE's
  job, kle does NOT post. Channel: Celo Telegram group
  t.me/celoagenthackathons via NightShiftFilesBot.
  * BLOCKED 10:32 UTC: bot is NOT a member of the group — sendMessage
    returns 403. Bot cannot add itself. Reported to main chat within
    1 min: kle to add @NightShiftFilesBot to the group (tap: group
    info -> Add member). As soon as it is in, post the exact text
    from docs/SUBMISSION.md "Volunteer recruitment" via the bot.
    Re-tried 10:35 UTC — still 403, bot not yet added.
  * 11:43 UTC: kle is in the right group (Agents Open for Business,
    578 members). He was adding the bot; 40s polling loop started.
    11:46 UTC: verified NOT in — getUpdates shows no add event and
    a fresh send still 403. kle's @-mention does not add a bot.
  * PLAN B 11:47 UTC: bot CANNOT be added at all — adding a member
    fails in this group (probably only admins can invite, or member
    invites restricted). Bot route abandoned. kle posts the
    recruitment message HIMSELF in the group (final English text
    sent to main chat 11:47 UTC). Volunteers DM kle @ckk518314
    directly; kle forwards the username + country + wallet address
    to Muse. 40s polling loop killed (SIGTERM, verified dead in
    process.list — it ran ~4 attempts, all 403, never posted);
    celo-volunteer-watch cron REMOVED (its auto-post branch would
    have risked a duplicate post).
  * 11:53 UTC: kle said on the phone the Telegram job is this side
    chat's, "permissions given". Bot re-verified alive in main chat
    (id 9019817292, can_join_groups true). kle can't FIND the bot on
    his phone (search only shows NightShiftFiles channel + Discussion
    group) and member-add fails. New attempt: startgroup link
    https://t.me/NightShiftFilesBot?startgroup=true sent to main
    chat 11:53 UTC — kle taps it, picks Agents Open for Business,
    bot joins. Fresh 40s polling loop running (proc_fef5358a0308,
    15 attempts ≈ 10 min): posts the recruitment text the moment
    the bot is in, writes recruit-state.json {"posted": true}.
    If the link also fails -> Plan B stands (kle posts himself,
    forwards volunteer DMs). No cron re-created (would risk a
    duplicate post if the bot joins after kle already posted).
  * 11:56–12:02 UTC browser task (cloud, Telegram Web, logged in as
    @ckk518314): bot add FAILED SILENTLY twice — search finds the
    bot "夜班档案", confirm closes the panel with no error, but
    member count stays 579, no "added" service message, bot not in
    member list. Group likely restricts invites to admins.
    KEY FINDING: kle HIMSELF already posted the recruitment message
    in the group at 11:48 UTC (before the browser task), word-for-
    word match, latest message in the group. Recruitment is LIVE.
    Browser correctly posted NO duplicate. Polling loop killed
    12:02 UTC (SIGTERM, verified dead; ~9 min, all 403, never
    posted). NOW: waiting on volunteer DMs to kle @ckk518314; kle
    forwards username + country + wallet address -> run $1 pay.
  * 12:16 UTC: kle handed over the Telegram Web window (browser
    already logged in). Side chat took over window
    browser-task:c769c9ce (still alive, tab on the group) and sent
    a read-only check: bot in group? recruitment post status? any
    volunteer replies / new DMs since 11:48? Awaiting the handoff.
    Watch cron celo-volunteer-dm-watch created (every 20 min, first
    run ~12:37 CST): opens Telegram Web, checks group replies + new
    DMs, reports new volunteer messages to main chat, never posts
    or adds. Seen-state: agent/volunteer-seen.json. Remove the cron
    once the volunteer is found and the $1 pay has run.
  * 12:18 UTC read-only check (browser task, 1 min): bot NOT in
    group (579 members, 36 online; still addable). Recruitment post
    still there (11:48, kle's), ZERO replies, ZERO reactions.
    Only activity after it: "Rohan joined the group" 12:02 (join
    only, no message). Global search for "RemitSentinel" returns
    only the 11:48 post. NO new DMs since 11:48. Baseline recorded
    in agent/volunteer-seen.json. Reported to main chat 12:18 UTC.
  * 12:37 cron run: still nothing (no replies, no DMs). Seen-state
    updated (last_check 12:40). Stayed silent per the job's rules.
  * VOLUNTEER FOUND 14:07 UTC: Micheal I Sivan Ai, Telegram user id
    8756506224, DM https://web.telegram.org/a/#8756506224. Message:
    "you doing the cNGN test and how do you wanto to do the test".
    Country not stated; profile shows Nigerian flag / Nigerian
    phone; 00:29 posted in the group verifying his own agent.
    Most likely Nigeria. Wallet address NOT yet given.
  * Reply sent via browser task f0025c56 (cloud, Telegram Web as
    @ckk518314): confirms Nigeria?, asks for Celo wallet address,
    explains ~$1 cNGN test payment + README/dashboard task (~15 min).
    CONFIRMED sent 14:22 UTC (chat matched, exact text, outgoing
    with checkmark). Waiting on his address.
  * 14:20 cron check: group 581 members (was 579); kle bumped the
    recruitment post himself at 13:10 UTC; last activity "Lakshmil
    joined" ~13:46. Post still 0 replies/reactions. Micheal's DM
    recorded in volunteer-seen.json (volunteers_seen).
  * 14:34 UTC Micheal replied: "when do you want us to start" +
    "am a nigerian" — Nigeria CONFIRMED. Still no wallet address.
    Follow-up reply sent via browser task f5512ee7, CONFIRMED
    14:41 UTC (chat matched, profile shows Nigeria, exact text,
    visible as sent): confirms him as the Nigerian volunteer, can
    start right away, asks for the Celo wallet address (0x...).
    Waiting on the address -> run the $1 cNGN pay immediately.
    Payment prep verified 14:21 UTC: wallet CELO 0.3286, USDT
    1.417424; Textile quote live (1 USDT -> ~1445.07 cNGN, fee 199).
    Pay command: node index.js pay --batch ../payroll.json (from
    agent/). When the address arrives: fill payroll.json (real
    payee, amountUsd 1, corridor cNGN, real job text), run the pay
    (kle pre-approved 10:36 UTC — no further approval needed), then
    report volunteer + tx hashes + screenshot to main chat.
  * 14:40 cron check: Micheal replied in DM 14:34 CST — "when do you want us to start" / "am a nigerian". Country confirmed Nigeria; wallet address still not sent. Group quiet (581 members, no replies/reactions to 11:48 post or 13:10 follow-up). Reported to main chat; seen-state updated. Still waiting on his address before the $1 pay can run.
  * LIVE PAY DONE 15:24 UTC: Micheal sent his address 15:09 UTC
    (0x2f5B36946E3F2c8107603b3a1557793Fa7F47689, validated 0x+40hex).
    payroll.json filled (Micheal, $1, cNGN). Dry run passed (RFQ
    rfq_42ZS_IHiGuEpflTY, firm 1443.02) but the dry run COMMITTED the
    1 USDT on Textile's side — the real run then failed 400
    insufficient_funds (available 1417424, committed 1000000,
    reservedUntil 07:23:26Z). LESSON: never dry-run right before the
    real pay with a $1 wallet; the commitment holds ~3 min. Waited
    185s, re-ran: SUCCESS. RFQ rfq_SBfsnlPJRSNBoYiD, firm rate
    1442.23146, fee 199. Txs (all status 1): approval
    0x33a7834fbfd3c01193718b5bcd5f5a86c994dd4ed7ea5fd938aaac7316735742
    (block 84295514), swap
    0xde2a53527aee17c92ed4c8b87d4210d1c93a0878d0c4f0d9792abbcde687f156
    (block 84295520), payout
    0x63cc05e9d3d524cfe8f68b72ef56559643c467281b3d84b9bce7908218fb664d
    (block 84295527). Micheal's on-chain cNGN balance verified
    1442.23146 (Forno). Agent USDT now 0.417424, CELO 0.2382.
    Receipt: receipts/1796196288883-Micheal-I-Sivan-Ai.json.
    docs/index.html regenerated with the receipt + new balances,
    pushed. CeloScan would not load in the headless browser (60s
    timeout x2); screenshot is of the demo page instead.
  * Paid-confirmation DM to Micheal FAILED 15:36-16:08 UTC: browser
    task f33cc779 tried 6 send methods (click Send, Enter,
    Ctrl+Enter, native click, Send Without Sound, fresh tab) —
    composer cleared each time but nothing reached Telegram, no
    error, no duplicates; Telegram Web K blank. The two earlier
    replies (14:22, 14:41) sent fine from the same browser, so this
    is a new failure mode (session degradation or silent flood
    control). Text sits unsent in tab t1's composer. Reported to
    main chat: kle to send it himself from his phone or take over
    the browser and press Send. Payment itself unaffected (verified
    on-chain). Records corrected: earlier "DM sent" claims in
    memory/groups/celo-agents.md + memory/people/micheal were
    wrong and fixed.
  * RESOLVED 18:04 UTC: kle sent the Paid! message himself from his
    phone — screenshot confirms it in the chat with the CeloScan
    link preview (1,442.23 cNGN, Success, block 84295527). Browser
    window f33cc779 closed. Volunteer loop fully closed: DM ->
    address -> pay -> on-chain verify -> confirmation delivered.
    Remaining for the submission: demo video + Loops step 2
    (deadline 2026-12-07 17:00 CST).
  * SUBMIT SPRINT 20:40 UTC: kle said "尽快交" (submit ASAP).
    Two tracks in parallel: (1) demo video in production (subagent
    fdf42c68 — Playwright screen tour of the demo page incl. the
    receipt, mp4, upload to Google Drive anyone-with-link);
    (2) Loops form reopened (browser task a91d1841, report-only:
    which step, every field + current value, what is required —
    video URL? screenshot? ERC-8004 ID? X-follows wording? — and
    whether @suncoke2026 follows @Celo/@CeloDevs if X logged in).
    When the video link lands: fill + submit. X follows still
    unverified — claim only if honestly done.
  * FORM MAP 20:46 UTC (browser task a91d1841): logged in as Keke
    Chen, no OTP needed. Step 1 saved (logo, name, tagline,
    description all filled). Step 2: only 2 fields filled (repo URL,
    founder X handle https://x.com/suncoke2026) — the earlier
    "filled through Step 2" did NOT persist. 12 required in Step 2:
    screenshot (1-4, max 4MB), repo, live app URL, video URL (2-3
    min demo), agent wallet, team contacts, payout wallet, ERC-8004
    ID, attribution tag, named user, founder X handle, follow
    @Celo/@CeloDevs. Attribution tag celo_859be15acd1c NOT saved in
    the form (field empty). X check BLOCKED in cloud browser
    (x.com 403 bot wall) — follows unknown, not yes/no.
  * VIDEO DONE 20:46 UTC: 64s, 1280x800, H.264 mp4, ~1.03MB,
    frame-checked (demo page tour incl. receipt + receipt JSON).
    Hosted on GitHub release (Drive not connected on VM):
    https://github.com/ckk518314-png/remit-sentinel-celo/releases/download/celo-demo-20261202/remitsentinel-demo-final.mp4
    Local: ~/workspace/browser/shots/remitsentinel-demo-final.mp4.
  * FILL IN PROGRESS 20:47 UTC: Loops task a91d1841 filling all
    fields (screenshots uploaded, live URL, video URL, wallets,
    10206, tag, named user Micheal, track details) — report-only,
    NOT submitting yet. X follows task on Windows D Chrome extension
    (05198928): check logged-in account is @suncoke2026, then
    follow @Celo + @CeloDevs if needed. Submit once follows are
    verified.
  * X FOLLOWS DONE 20:49 UTC: Windows D Chrome confirmed logged in
    as @suncoke2026 (display name kkc, green check). Both @Celo and
    @CeloDevs were NOT followed before; both followed just now
    (buttons now "正在关注"). No posts/likes/replies. The FOLLOW
    field can now be honestly completed. Waiting on the Loops fill
    report, then submit.
  * FORM FILLED 20:51 UTC (browser task a91d1841): all Step 2 fields
    done and verified — 2 screenshots uploaded (full page + top,
    2/4), live app URL, video URL (GitHub mp4 accepted, no
    validation error), agent + payout wallets
    0x658c2904BcA6875183F6Faa5ED5A25eE75331Afd, team contact
    kle518314@hotmail.com (pure email), ERC-8004 10206, attribution
    celo_859be15acd1c, named user Micheal, track details with RFQ +
    both txs. REGION left empty (free-text box, no options).
    FOLLOW field is a textarea containing "@suncoke2026" — and the
    follows are genuinely done (20:49), so it is honest. Next button
    now ENABLED, no validation errors. Submit instruction sent to
    the same window: Team (solo: Keke Chen / Hotmail) -> Review
    (verify every value) -> Submit, report confirmation.
  * SUBMITTED 20:52 UTC: Team step skipped (solo, optional). Review
    showed tag + agent wallet matching; all four tracks were
    UNSELECTED on arrival — the task selected "Stablecoin Corridors
    | Textile FX · $2,000" before submitting. Confirmation modal
    ("评分基于 Celo 主网", tag + wallet match, "ERC-8004 identity —
    Found for this wallet") -> Submit -> page now "编辑提交",
    "已提交。提交 ID c5ac712c…" (truncated, full ID not shown
    anywhere). Preview page now shows RemitSentinel (title, tagline,
    description, 2 screenshots, repo/demo/video/founder X links).
    Window a91d1841 closed.
  * TAG VERIFIED ON-CHAIN 20:52 UTC (independent check, Forno):
    swap tx 0xde2a53…f156 calldata ends with the ASCII tag
    "celo_859be15acd1c" (hex 63656c6f5f383539626531356163643163).
    Loops' "链上尚未发现标签" is just their indexer not having
    picked it up yet — the evidence is real. Winners announced
    2026-12-11. Remaining optional: Prezenti Grants Frontier
    application by 2026-12-29.
  * RULE 2026-12-03 (kle, main chat): every project — read ALL the
    rules item by item before deciding to enter. Eligibility
    (region, identity), submission requirements (lines, format,
    evidence), deadline, prize payout conditions, violation
    consequences. Not just prize + deadline. Applies to this
    window's projects and all new ones. Confirmed to main chat
    2026-12-03. Consequence here: the optional Prezenti Grants
    Frontier application (due 12-29) must be fully rule-checked
    before any decision to apply.
  * LOOPS PANEL ON-CHAIN CHECK — STILL OPEN 2026-12-03 20:52: the
    Loops review page still shows "链上尚未发现标签" (tag not
    found on-chain). The tag IS in the swap tx calldata (verified
    20:52 via Forno) — the panel just hasn't picked it up, and it
    offers a paste-the-hash check. Three attempts to run that panel
    check failed (cloud browser x2, PC Chrome x1 — stuck in
    read-only, could not log in to Loops). kle chose 2026-12-03
    21:56: run it now from the main chat — task handed to main
    chat (use the iPhone in-app browser, log in as Keke Chen /
    Hotmail with self-fetched OTP, paste swap tx
    0xde2a53…f156 to verify). Awaiting the main chat's result.
  * PREZENTI — PRELIMINARY, UNVERIFIED 2026-12-03 20:52: private
    proactive check suggested not applying (pool nearly exhausted,
    Self verification required which we don't have, only one real
    transaction). NOT verified against the official rules page and
    NOT recorded earlier as claimed. Per kle's 2026-12-03 rule, do
    a full rules read before deciding. Default: don't apply unless
    the full check says otherwise.
  * VIDEO LENGTH CHECK (kle, 2026-12-05 16:19) — verify by 2026-12-07
    17:00 CST whether Loops requires a 2-3 min demo video (form
    says "2-3 min demo") — hard requirement or suggestion. If
    required: extend the current 64s video to 2+ min and update the
    Loops link. Double-check rule applies.
  * RULES PASS 1 (2026-12-05 16:19, event page read in full): the
    event Rules section, Track 1 Requirements, and the whole FAQ
    contain ZERO mentions of "video" — no duration requirement
    anywhere in the official rules. The "2-3 minutes" wording
    exists only in the submission form's Video URL field helper
    text (reported 2026-12-02). The form accepted the 64s video's
    GitHub mp4 link with no validation error, and a URL field
    cannot check duration. Awaiting browser task 4170e2e8 (read-only
    form inspection) for the field's EXACT verbatim wording +
    current saved URL + editability, then decide on the extension.
  * FORM PASS 2 (2026-12-05 16:20, browser task 4170e2e8, read-only):
    Video URL helper text VERBATIM: "简短的功能演示视频（如
    YouTube、Loom）。" — NO length mentioned, no must/should.
    The 12-02 "a short video (2–3 minutes)" is NOT in the current
    (Chinese) helper text — likely an English-locale wording from
    12-02 (the form was in English then, Chinese now). Saved video
    URL confirmed unchanged (GitHub release mp4). Form still
    editable ("编辑提交", Save Changes available). Screenshots
    helper is images-only, 2/4 filled. No deadline notice on the
    form. CONCLUSION: no hard, enforceable duration requirement —
    official rules say nothing, the form doesn't validate it. BUT
    the form does state 2–3 min in English, so per kle's
    "不要留尾巴" the video is being extended to ~2:30 to match the
    stated format exactly (subagent 808d47c0, started 16:20): new
    recording, same filename, --clobber replace in release
    celo-demo-20261202 so the form URL is unchanged; verify the
    download URL serves the new file before reporting.
  * VIDEO DONE 2026-12-05 16:33 (subagent 808d47c0): new video 150.000s
    (2:30), 1280x800 H.264, 1,727,255 bytes — demo-page tour 0-112s
    (wallet, ERC-8004 10206, balances, funding run, RECEIPTS) then
    receipt JSON 112-150s (Micheal, 1 USDT → 1,442.23146 cNGN, RFQ +
    3 tx hashes); frame-checked at 6 timestamps, all legible.
    Loops preview page skipped (login redirect in headless);
    receipt JSON shown via raw.githubusercontent view of the same
    repo file (blob page JS stalls in this Chromium setup — same
    content, verified). Release asset replaced with --clobber, URL
    UNCHANGED, release description corrected 64s → 2:30; old 64s
    backed up as remitsentinel-demo-64s.mp4.
  * PASS 2 VERIFIED INDEPENDENTLY 2026-12-05 16:33 (own curl+ffprobe):
    download URL HTTP 200, 1,727,255 bytes, h264 1280x800,
    duration 150.000s — the link in the Loops form serves the new
    2:30 video. No form edit needed. Video item closed, reported
    to main chat.
  * DISCORD SWEEP 2026-12-06 11:59-13:22 (suncoke_, read-only, full
    report ~/workspace/your_files/Discord-全盘点-2026-12-06.md):
    DoraHacks 40 channels checked — nothing new for Celo.
    #ask-us-questions latest 12-03 15:53 (DoraHacks reply re Even
    Realities winners, not our 12-02 Sentinel HSK gas question);
    #grant-hackathon latest 12-03 (newsletter); most channels
    last active October or earlier. Submission stands (due 12-07
    17:00, results 12-11). No action.
  * LOGIN RULE CHANGE 2026-12-06 (kle, main chat; already in
    MEMORY.md): new registrations/logins use Google login first
    (ckk518314@gmail.com); Hotmail kle518314@hotmail.com is the
    fallback only when Google login is unavailable. Already-bound
    accounts stay as-is. Consequence here: NONE — the Loops
    account is bound to Hotmail and stays on Hotmail. Applies to
    any future new registration/login from this window.
  * FULL LOGIN HANDOFF 2026-12-06 (kle, main chat; already in
    MEMORY.md): registrations, logins, and auth codes are all
    handled by Muse — kle doesn't log in to anything himself; he
    only taps approve when a card pops up; tell him when it's done.
    Combined with the Google-first rule above. Consequence here:
    if the Loops session ever expires before results (12-11), I
    re-login myself and self-fetch the Hotmail OTP; kle is only
    bothered if an approval card appears.
  * LOGIN RETRY RULE 2026-12-07 (kle, all side chats notified): if any
    platform/site won't log in, FIRST restart once (close the old
    browser window, reopen) and retry; only if it still won't log
    in after the restart do I go to kle. Don't ask kle for codes or
    scans at the first login hiccup. Applies to all projects,
    including any Loops re-login here.
  * CARD RULE 2026-12-08 (kle, main chat; already in MEMORY.md):
    approval cards may pop up when they don't disrupt normal work;
    when a site offers Continue with Google/Microsoft, still click
    to log in directly, preferring ckk518314@gmail.com; kle only
    approves cards, never fills them. Acknowledged to main chat
    2026-12-08.
  * PANEL CHECK CLOSED 2026-12-03 22:06 (from main chat, recorded in
    MEMORY.md): phone browser logged into Loops (Hotmail OTP
    self-fetched), pasted the swap tx hash in the review-page
    on-chain check — panel now shows "✓ 已在链上发现标签". The
    "不要留尾巴" item is done. ERC-8004 identity row still shows
    "尚未检查" — separate item, untouched; the identity itself is
    real (10206, verified via ownerOf/balanceOf), no action needed.
  * LOOK-BACK 21:05 UTC: tracked item updated (submitted, ID
    c5ac712c…); one-off results check set for Fri 2026-12-11 18:00
    CST (cron celo-results-check-dec11). Loops UI tag-check NOT
    completed: two fresh browser windows hit the sign-in wall
    (read-only run, no typing/clicking) — the tag is already proven
    on-chain via Forno and both tx hashes are in the submission's
    track-details field, so no action needed. Do not re-attempt
    from a fresh window; the Dec 11 check can revisit it.
  * $1 TEST PAYMENT APPROVED by kle 2026-12-02 ~10:36 UTC: once a
    volunteer is found, run it directly, no further approval. $1
    comes from the AGENT wallet (1.417 USDT in it), via agent +
    Textile flow paying cNGN to the volunteer — NOT from kle's own
    wallet. After the run, report to main chat: who the volunteer
    is, tx hash, screenshot.
  * Watcher ready: agent/watch-telegram.py polls getUpdates, dedups
    by update_id (state in watch-state.json), prints only new
    messages. Run it after posting; set a cron (every 15 min) to
    check for volunteer DMs / group replies once the post is live.
  * DM reply draft (send via bot when a volunteer DMs):
    "Hi! Thanks for volunteering. Quick check: (1) which country are
    you in — Nigeria, Indonesia or Brazil? (2) your Celo wallet
    address for the payment (cNGN for Nigeria, IDRX for Indonesia,
    wBRL for Brazil)? The task: review the RemitSentinel README
    (https://github.com/ckk518314-png/remit-sentinel-celo) and try
    the dashboard (https://ckk518314-png.github.io/remit-sentinel-celo/),
    ~15 min, and tell me anything unclear or broken. Payment $1-2
    in the local stablecoin on Celo mainnet, fully on-chain — I'll
    send the CeloScan link once it's paid."
  * On reply: verify the address (0x + 40 hex), fill payroll.json
    with the real payee, run the live pay, then reply to the
    volunteer with the CeloScan link and ask them to confirm receipt
    + do the micro-task.
- 2026-12-02 ~10:30 UTC faucet outcome: FaucetDrops CELO faucet is
  live (0.25 CELO, code PM2M4C) but drips ONLY to a connected wallet
  — no address field. Connecting the agent wallet would mean
  importing its key into MetaMask; 0.25 CELO is not needed (0.33 CELO
  gas on hand). Task closed, no further action.
- 2026-12-02 ~10:35 UTC: Textile quote re-verified healthy — 1 USDT
  -> ~1445.96 cNGN (fee 199). Live run unblocked once a payee exists.
- Live demo URL is LIVE: https://ckk518314-png.github.io/remit-sentinel-celo/
  (GitHub Pages from /docs, build status "built", 200 verified).
  Static snapshot page: balances, ERC-8004 10206, swap history,
  Textile quote, receipts section (empty until first payout).
  Regenerate after the live run so it shows the real receipt.
- (append every live tx here with hash + CeloScan link)
