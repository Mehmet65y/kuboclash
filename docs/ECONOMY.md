# KuboClash — Master Economy Ledger (`docs/ECONOMY.md`)

- **Document Role:** Single Authoritative Economy Table (Faucets, Sinks, Cohort Projections, `PROP-01..10` Rebalance Proposals)
- **Last Updated:** 2026-12-17
- **Branch / Stage:** `studio/phase-2` (`Systems Design` — **Code frozen; tuning changes await user approval before Phase 3/5 implementation**)
- **Primary Verified Data Sources:**
  - Monte Carlo Simulation Suite (`pnpm run sim`, `tools/sim/runAll.ts` via `task-4544`, duration `79,239ms`, exit `0`)
  - Code Modules: `src/engine/scoring.ts`, `src/engine/pieces.ts`, `src/systems/economy.ts`, `src/systems/themes.ts`, `src/systems/storeBundles.ts`, `src/systems/kuboPass.ts`, `src/systems/piggyBank.ts`, `src/systems/luckyWheel.ts`, `src/systems/potions.ts`, `src/systems/levels.ts`, `src/systems/dailyQuests.ts`, `src/systems/dailyTournament.ts`, `src/systems/liveEvents.ts`, `src/systems/clubSystem.ts`, `src/systems/leaderboard.ts`, `src/systems/rewardedAds.ts`, `server/billingVerifier.ts`
  - System GDDs: [core-puzzle-and-pieces.md](file:///C:/Users/Furka/.gemini/antigravity/scratch/kuboclash-repo/design/gdd/core-puzzle-and-pieces.md), [scoring-and-specials.md](file:///C:/Users/Furka/.gemini/antigravity/scratch/kuboclash-repo/design/gdd/scoring-and-specials.md), [vs-mmr-leagues.md](file:///C:/Users/Furka/.gemini/antigravity/scratch/kuboclash-repo/design/gdd/vs-mmr-leagues.md), [adventure-20-levels.md](file:///C:/Users/Furka/.gemini/antigravity/scratch/kuboclash-repo/design/gdd/adventure-20-levels.md), [daily-quests-streak.md](file:///C:/Users/Furka/.gemini/antigravity/scratch/kuboclash-repo/design/gdd/daily-quests-streak.md), [kubo-pass.md](file:///C:/Users/Furka/.gemini/antigravity/scratch/kuboclash-repo/design/gdd/kubo-pass.md), [lucky-wheel.md](file:///C:/Users/Furka/.gemini/antigravity/scratch/kuboclash-repo/design/gdd/lucky-wheel.md), [piggy-bank.md](file:///C:/Users/Furka/.gemini/antigravity/scratch/kuboclash-repo/design/gdd/piggy-bank.md), [store-iap.md](file:///C:/Users/Furka/.gemini/antigravity/scratch/kuboclash-repo/design/gdd/store-iap.md), [rewarded-ads.md](file:///C:/Users/Furka/.gemini/antigravity/scratch/kuboclash-repo/design/gdd/rewarded-ads.md), [clubs-leaderboard.md](file:///C:/Users/Furka/.gemini/antigravity/scratch/kuboclash-repo/design/gdd/clubs-leaderboard.md)

---

## 1. Currencies, Resources & Starting Profile

| Resource | Role | Starting Grant (`createDefaultProfile`) | Storage / Persistence (`Phase 2 -> Phase 3 Target`) |
|---|---|---|---|
| **Trophies (`🏆`)** | Soft meta currency for Cosmetics, Abilities, Spin, and Kubo Pass unlock | `30🏆` (`economy.ts`) | `localStorage` (`kuboclash_profile_v1`) -> Phase 3/5 server ledger |
| **Abilities** (`rotate`, `reroll`, `bomb`) | Solo/Adventure tactical tools (**banned in 1v1 VS**) | `2` Rotate, `1` Reroll, `1` Bomb (`'hold'` dead -> Phase 3 retire) | Stored in `PlayerProfile.abilities` |
| **Potions** | `trophy_boost_20` (30m, `1.2×`), `trophy_boost_50` (20m, `1.5×`), `score_surge_25` (30m, `1.25×` solo only), `lucky_charm` (`+1` each ability) | `0` | Non-stacking `max` multiplier, clamped against `durationMs` |
| **Piggy Bank** | Play-funded Trophy vault broken via `₺29.99` IAP (`PIGGY_BANK_CAPACITY = 600🏆`) | `120🏆` initial seed (`min break = 250🏆`) | `PlayerProfile.piggyBank` + server IAP verify |
| **Stars (`★`)** | Adventure 20-level mastery (`0..3★/level`, max `60★`) | `0★` | `PlayerProfile.adventureStars` |
| **Real Money (`₺` / Local Play Currency)** | Google Play Billing v7+ across **`18` `INAPP` SKUs** | N/A | Server RS256 Google Play verify + Upstash token ledger |

---

## 2. Master Faucet & Sink Table (Verified Current Code Truth)

### 2.1 Primary Trophy (`🏆`) & Ability Faucets

| Source System | Cadence / Trigger | Current Payout Formula / Value | Simulated Annual Share (Core F2P `task-4544`) | Audit Health Note |
|---|---|---|---:|---|
| **Classic Base Run** | Per Classic run | `0` (`score < 500`), else `min(25, floor(score / 400))` | `5,573🏆` (`3.24%`) *(w/o gold_cup sim cap)* | Balanced base cap (`25🏆` at `10k+`). |
| **Classic `gold_cup` Specials** | Gold Fever tray spawns | Uncapped per-game accumulation | `puzzleSim` observed **`261.13🏆/g`** (`286.03🏆` total!) | **CRITICAL OUTLIER (`PROP-01`):** Needs `<= 60🏆/run` cap. |
| **Adventure (20 Levels + 4 Chests)** | First clear + stars + `12/25/40/55★` chests | First clears `608🏆 + <= 200🏆` star bonus; 4 Chests `455🏆 + 6 ab`; Replay `max(2, Δ★ * 5)` | `1,022🏆` (`0.59%`) | Clear rates healthy (`44.5–99.5%`), `3★` too easy Lv4–17 (`PROP-02`). |
| **1v1 VS Matches & Season** | Per match + season end | `ranked` `1.0×` / `public_room` `0.5×` / `private_room` `0.4×`; `<25%` score `= 0🏆`; Piggy `+25/+10` | `28,150🏆` matches + `1,015🏆` season (`16.97%`) | Bot MMR parity inflates climb (`PROP-03`). |
| **Daily Streak (7-Day Loop)** | Daily claim (`TR UTC+3`) | `15 / 20+1Rot / 25+1Rer / 35+1Rer / 45+1Bmb / 60+2Rot / 120+2Bmb` = **`320🏆/wk` + `8` abilities** | Shared in `50,211🏆` (`29.22%` combined w/ Quests) | Primary passive inflation driver (`PROP-04`). |
| **Daily Quests + All-Quest Chest** | Daily `3` quests + bonus chest | `18–28🏆` quests + `50🏆 + 1× Bomb` completion chest (`110–124🏆/d`, `117.0🏆/d` mean) | Combined w/ Streak = **`50,211🏆`** | Needs targeted endgame trim + `~50–65%` passive ability trim (`PROP-04`). |
| **Daily Tournament (`Günün Masası`)** | Daily rank settlement | `#1: 90🏆+1Bmb`, `#2: 60🏆+1Rer`, `#3: 40🏆+1Rot`, `#4: 20🏆`, `#5: 15🏆` | **`28,630🏆`** (`16.66%`) | Synthetic rivals unlabelled (`PROP-04` + Bot tag). |
| **Live Events (`bomb_rain` / `sprint_60`)** | Daily milestone | `45🏆 + 1× Bomb` (`1,200`) / `50🏆 + 1× Reroll` (`900`) | **`17,355🏆`** (`10.10%`) | Contributes to passive surplus (`PROP-04`). |
| **Club Weekly Chest** | Weekly (`140` lines target) | `120🏆` + ability (`1×/wk`) | `6,360🏆` (`3.70%`) | Needs solo/no-bot scaling (`80` lines) & Kick/Toggle UI (`PROP-10`). |
| **Weekly Leaderboard** | Weekly top Classic score | `#1: 300🏆` (+`golden-empire`), `#2: 180🏆`, `#3: 110🏆`, `Top 10: 45🏆`, `Top 50: 15🏆` | `5,720🏆` (`3.33%`) | Align UI `Top 50` & offline threshold (`PROP-10`). |
| **Kubo Pass (20 Tiers × 120 XP)** | Seasonal progression | Free: **`+484🏆 + 8 ab`**; Gold (`450🏆` or `₺69.99`): S1 `+264🏆 + 16 ab + 9,950🏆 cosmetics` (`-186🏆` net) | `11,616🏆` (`6.76%`) | **EXPLOIT (`PROP-05`):** Repeat season `+240🏆` dupes = `+504🏆` (**`+54🏆` infinite profit**). |
| **Lucky Wheel** | Daily free spin + `1/day` ad spin + `90🏆` paid spin | Empirical EV over `100,000` spins = **`45.355🏆/spin`** (`+0.239` bombs, `+0.490` potions) | `16,200🏆` (`9.43%`) | Honest odds (`<=0.231%` dev); `'daily_trophies'` ad slot bug & 2.75s commit delay (`PROP-06`). |
| **Piggy Bank** | `₺29.99` IAP break (`250..600🏆`) | Seed `120🏆`; `+18/+10` Classic, `+20` Adv, `+25/+10` VS | `0🏆` (F2P) / `31,200🏆` (52 breaks, Spender) | Remove fake `59.99` / `'2× Değer'` (`PROP-07`). |
| **Rewarded Ads** | Opt-in (`DAILY_REWARDED_AD_LIMIT = 3`) | `daily_trophies`, `free_ability`, `classic_revive` *(unwired)* | Included in Wheel/Shop ad budget | Fix `'wheel_spin'` placement (`PROP-06`), wire `classic_revive` (`PROP-08`). |

### 2.2 Primary Trophy (`🏆`) & Real-Money Sinks (`73,100🏆` Catalog + `18` SKUs)

| Sink Category | Items / Pricing | Total Sink Value (`🏆`) | Notes |
|---|---|---:|---|
| **Showcase Themes (`GAME_THEMES`)** | `11` buyable themes (`750🏆`..`5,500🏆`) + free `classic-arena` + Weekly #1 `golden-empire` | **`29,250🏆`** | `aurora-forge` (`3,800🏆`) included in Pass Gold Tier 20. |
| **Block Skins (`BLOCK_SKINS`)** | `15` buyable skins (`650🏆`..`7,200🏆`) + free `classic` | **`43,850🏆`** | `crystal`, `emerald`, `gold` (`6,150🏆`) included in Pass Gold. |
| **Combined Store Cosmetic Catalog** | **`26` Buyable Cosmetics** (`63,150🏆` excl. Pass Gold) | **`73,100🏆`** | Zero Veteran Prestige Trophy Sinks exist after full unlock (`PROP-04`). |
| **Tactical Abilities (`ABILITY_CATALOG`)** | `rotate`: `35🏆` · `reroll`: `70🏆` · `bomb`: `100🏆` | Unbounded consumable | Core F2P finishes Year 1 with **`+2,165` surplus abilities** (`0🏆` spent on abilities!). |
| **Lucky Wheel Paid Spin** | `LUCKY_WHEEL_TROPHY_COST = 90🏆` (EV `-44.645🏆` net sink) | Unbounded | Primary late-game Trophy sink when catalog saturates. |
| **Kubo Pass Gold Upgrade** | `450🏆` (or `₺69.99` IAP + `50🏆` instant bonus) | `-186🏆` net S1 (`+54🏆` repeat!) | Fix repeat loop to `-26🏆` net sink (`PROP-05`). |
| **`18` Google Play IAP SKUs (`₺24.99`–`₺199.99`)** | `16` `TL_STORE_BUNDLES` (`10` one-time collections `₺39.99–₺169.99`, `2` repeatable ability packs `₺29.99–₺54.99`, `4` Trophy packs `₺24.99–₺199.99`) + `Pass Gold` (`₺69.99`) + `Piggy Bank` (`₺29.99`) | N/A | **Violations (`PROP-07`, `PROP-04`):** Fake `originalPriceTRY` strike-throughs + `0🏆` duplicate cosmetic rebates in `useBillingFlow.ts`. |

---

## 3. Baseline 365-Day Cohort Simulation (`task-4544`, `economySim.ts`)

| Cohort | Active Days | Earned (`🏆`) | Spent (`🏆`) | Ending Unspent (`🏆`) | Daily Avg (`🏆/d`) | Abilities Earned / Used / Surplus | Cosmetics Unlocked | Full Catalog Saturation | Spend (`₺`) |
|---|---:|---:|---:|---:|---:|---|---:|---|---:|
| **Casual F2P** | `209` | `47,199` | `46,200` | `1,029` | `129.31` | `745 / 52 / +693` | `21 / 26` | Projected `Day 569` | `₺0.00` |
| **Core F2P** | `365` | `171,852` | `68,550` | **`103,332`** | `470.83` | `2,438 / 273 / +2,165` | `26 / 26` | **`Day 135`** | `₺0.00` |
| **Ad-Max F2P (1 Wheel Ad/d)** | `365` | `191,559` | `68,550` | **`123,039`** | `524.82` | `2,694 / 273 / +2,421` | `26 / 26` | **`Day 125`** | `₺0.00` |
| **Pass + Piggy Spender** | `365` | `215,706` | `63,150` | **`152,586`** | `590.98` | `2,440 / 273 / +2,167` | `26 / 26` | **`Day 104`** | `₺2,399.36` |

> **Critical Economic Diagnosis:** Core F2P earns **`470.83🏆/day`**—nearly **`3.6×`** the Casual F2P rate—with **`96,196🏆/yr` (`56.0%`)** pouring from passive/daily checklists (`dailyQuestsAndStreak` `50,211` + `dailyTournament` `28,630` + `liveEvents` `17,355`). The entire 26-item store saturates by **Day 104–135**, leaving **`103k–152k🏆`** unspent and **`+2,165` unused abilities** with zero late-game sinks.

---

## 4. `[PROPOSED FOR USER APPROVAL]` — Phase 2 Rebalance & Design Proposals (`PROP-01`..`PROP-10`)

*None of the changes below have been written to `src/` or `server/`. All require explicit user approval at the Phase 2 Gate (`studio/phase-2`), and any Play Console price/SKU edits follow Master Prompt §1.6.*

| Proposal ID | Target System(s) | Current Verified Baseline | Proposed Phase 2 Target | Projected Impact |
|---|---|---|---|---|
| **`PROP-01`** | Core Puzzle & Scoring | Classic `gold_cup` uncapped (`261.13🏆/g` in `puzzleSim` endurance runs) | Hard-cap `gold_cup` at **`<= 35🏆/run`** Classic (`<= 60🏆` upper bound) & **`<= 15🏆/run`** Adventure (off on replays); stop spawning on cap + HUD counter (`H-08`) | Eliminates `~286🏆/game` endurance & Adventure stalling exploits while keeping base `25🏆` skill curve intact |
| **`PROP-02`** | Adventure 20 Levels | Lv `4–17` yield `95%–100%` `3★` rate (`0%` `1★`); `handleClaimStarChest` lacks Map CTA | Keep `1★` pass targets (`44.5–99.5%` clear rate); tighten `2★/3★` toward **`25% 1★ / 45% 2★ / 30% 3★`** + wire Map/Star Chest drawer | Restores Adventure replayability & `55★` Imperial Chest prestige without adding paywalls |
| **`PROP-03`** | 1v1 VS & MMR | Silent `3.5s` bot cut, fake sine-wave `getOnlineCountForTier`, full Bot Ranked MMR, `higher_challenge` mutual deadlock (`server/matchmaker.ts:876-884`), `+14..+40` copy bug, `45%` WR `+147` 3-season drift | Explicit `"Canlı Rakip Bulunamadı — Bot Antrenmanı"` handover + Cancel; real `livePresence`; Bot MMR capped `<= 300–450` (Silver floor) or Practice `0` MMR; auto-expand `higher_challenge` after `1.8s`; fix copy (`+10..+39`); symmetric `mmrLoss ≈ -(mmrWinBase + 4..5)` + drop 1-match floor pin above Silver (`H-03`) verified via `vsMmrSim` | Enforces Pillar 3 radical honesty, fixes matchmaking deadlock, & guarantees `<= 0` drift at `45%` WR |
| **`PROP-04`** | Daily Meta, Store & Sinks | `470.8🏆/d` Core F2P (`Day 135` saturation), `+2,165` unused abilities/yr (`0🏆` ability spend), `0🏆` bundle duplicate rebate, zero launch veteran sinks | Broaden trim across endgame faucets (VS match volume, Daily Tournament `#1–#3`, Live Events, Wheel EV) to `~240–275🏆/d` without starving Casual F2P; cut passive ability drops **`~50–65%`** (`H-02`); add `+25🏆` skin / `+85🏆` theme bundle duplicate rebates; ship **1 launch Prestige Trophy Sink** (`H-01`) | Mathematically reaches **Day `240–280`** Core F2P saturation (re-verified via `economySim.ts`), revives `ABILITY_CATALOG` sinks, and fixes `0🏆` bundle duplicates |
| **`PROP-05`** | Kubo Pass | Repeat-season duplicate rebates (`+240🏆`) create **`+54🏆` infinite profit loop**; `economySim.ts:263` omits `aurora-forge` (`3,800🏆`); no `maxSeenDateKey` or rollover auto-claim | Lower repeat-season rebates (`+25🏆` skin / `+85🏆` theme = `+160🏆` -> **`-26🏆` net sink** vs `450🏆`) OR rotate seasonal cosmetics; add `maxSeenDateKey` + season rollover auto-claim (`H-11`); tag Pass cosmetics `"Kubo Pass'te Mevcut"` in Shop (`H-09`); fix `economySim.ts:263` | Closes deterministic Trophy inflation loop & clock rollover exploit cleanly |
| **`PROP-06`** | Lucky Wheel & Rewarded Ads | Wheel ad consumes `'daily_trophies'` (`App.tsx:1283`); outcome commits after `2.75s` timer; `w_charm` uses `#7c3aed`; `economySim.ts:1029` drifts (`3` vs `1`); missing age/UMP minor rule | Dedicated `'wheel_spin'` placement (`MAX_DAILY_WHEEL_AD_SPINS = 1` hard cap); synchronous spin-start commit (`saveProfile`); Royal Craft `w_charm` accent (`#fb923c`/`#0ea5e9`); `economySim` parity; Play Console age/UMP minor compliance (`H-10`) | Eliminates lost ad trophies, crash-loss exploit, & compliance gaps (`<=0.231%` odd accuracy preserved) |
| **`PROP-07`** | Store & Piggy Honest UI | Strike-through `originalPriceTRY` (`79.99..329.99`, `59.99`, `119.99`), `'%50 İndirim'`, `'2× Değer'` hype; purple gradients; `'sandbox'` web prod label; Piggy `250🏆` premature break (`8.34🏆/₺`) & Pause->Restart 1-move farm (`H-06`, `H-09`) | Strip all unverified strike-through prices & discount hype badges (`storeBundles.ts`, `piggyBank.ts`, `kuboPass`); Royal Craft palettes; honest prod web billing status; raise `PIGGY_BANK_MIN_BREAK` `250 -> 450🏆` (`15.0🏆/₺`); require `score >= 150` or `moves >= 5` on voluntary Pause->Restart + suppress VS AFK Piggy accrual | Full compliance with Master Prompt §1.5 & Pillar 4 (zero fake discounts, zero premature break traps, zero 1-move restart farming) |
| **`PROP-08`** | Special Blocks, Abilities & Revive | `applyAbilityBomb` 1-hit ice unclear rule; dead `'hold'`; unwired `applyRoyalShockRevive`/`classic_revive`; Shop vs PlayArena `free_ability` mismatch; `#a855f7` `lucky_charm`; missing `>=0.45` guard & `maxStates=250` | Confirm `applyAbilityBomb` 1-hit ice pierce + cracked `iceHp: 1` visual; retire `'hold'`; wire `1/run` `applyRoyalShockRevive` via dismissible bottom card after `1100ms` loss reveal (Feedback #38) **while freezing Weekly/Global LB score at pre-revive score (`H-04`)**; unify `free_ability`; implement `occupancy >= 0.45` guard & `maxStates -> 800` eval | Eliminates dead code, resolves Feedback #38, upholds Pillar 3 leaderboard fairness (`H-04`), & enforces `art-bible.md` |
| **`PROP-09`** | Loading & Entry UX | Open Question #1 in `loading-entry-ux-spec.md` & Week-1 cognitive load (`H-05`) | Lock **Auto-Enter at `100%`** (`220ms` cross-fade / `0ms` reduced motion); explicit `PLAY NOW / Continue` only after Language/Consent/Recovery gates; stagger meta unlocks across Runs `0 / 1 / 2 / 3 / 5` (Piggy Bank off Run 0) | Preserves `<= 1.2s` cold-start arrival & clean Run 0 onboarding (`player-journey.md`) |
| **`PROP-10`** *(`PROP-10a–d`)* | Clubs & Leaderboard | Global `49,751` divergence (`App.tsx:1085-1110` `1.25×` `score_surge_25` local-only + unretried submit); `'Sıralama Oyuncusu'` label; custom club bot UX (Feedback #38); preset club `25`-line vs Solo `80`-line imbalance (`H-07`); `Top 50` slice mismatch | Keep `bestClassicScore` unboosted + persistent offline retry queue (`C-01`); label all `isSeedBot` & `BOT-*` rows `'Bot'`; add custom club `'Solo / Bot Takviyeli'` toggle (`80`-line solo target) + rebalance preset clubs (`40–60/140` start); settle Weekly `Top 50` (`15🏆`) & align offline `#2` threshold | Directly resolves Beta Feedback #38, `H-07` club parity, & Pillar 3 bot honesty |
