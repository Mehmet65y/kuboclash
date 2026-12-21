## Balance Check: KuboClash Full Systems (Phase 2 Simulation Audit)

- **Audit Date:** 2026-12-17
- **Branch / Stage:** `studio/phase-2` (`Systems Design`)
- **Methodology:** Executable Monte Carlo verification (`pnpm run sim` -> `tsx tools/sim/runAll.ts`, `task-4544`, `79,239ms`, exit `0`) cross-checked against Phase 2 GDDs and live TypeScript/Server constants.

---

### Data Sources Analyzed
- **Simulation Output (`task-4544`):** `tools/sim/runAll.ts`, `tools/sim/puzzleSim.ts` (`500` Classic + `500` Bomb Rain), `tools/sim/adventureSim.ts` (`20` levels × `200` attempts × `2` modes = `8,000` runs), `tools/sim/vsMmrSim.ts` (`1,000`/winrate × `6` cohorts × `3` seasons + `500` bot runs/rating), `tools/sim/economySim.ts` (`365d` × `4` cohorts + `100,000` wheel spins + Kubo Pass audit).
- **Code Truth:** `src/engine/board.ts`, `src/engine/pieces.ts`, `src/engine/scoring.ts`, `src/systems/economy.ts`, `src/systems/themes.ts`, `src/systems/storeBundles.ts`, `src/systems/kuboPass.ts`, `src/systems/piggyBank.ts`, `src/systems/luckyWheel.ts`, `src/systems/potions.ts`, `src/systems/levels.ts`, `src/systems/dailyQuests.ts`, `src/systems/dailyTournament.ts`, `src/systems/liveEvents.ts`, `src/systems/clubSystem.ts`, `src/systems/leaderboard.ts`, `src/systems/rewardedAds.ts`, `src/ui/App.tsx`, `server/matchmaker.ts`.
- **Design Baseline:** [ECONOMY.md](file:///C:/Users/Furka/.gemini/antigravity/scratch/kuboclash-repo/docs/ECONOMY.md) + all 11 GDDs under `design/gdd/`.

---

### Health Summary: `CONCERNS`

| Domain | Health | Rationale |
|---|---|---|
| **Piece Generator (`S_3`)** | **`HEALTHY`** *(Minor Guard Tighten)* | `0.01%` unsolvable across `83,877` Classic trays (`0.00%` across `94,866` Bomb Rain); only missing `>= 0.45` code guard + low `250` DFS budget need hardening (`PROP-08`). |
| **Streak & Core Scoring (`12×`)** | **`HEALTHY`** *(Minor Endurance Cap)* | `12.00×` clamp (`s >= 15`) curbs legacy `30×` runaway inflation; `gold_cup` endurance farming (`261.13🏆/g`) needs a per-run cap (`PROP-01`). |
| **Adventure 20 Levels** | **`CONCERNS`** | `0` impossible levels (`44.5%–99.5%` clear rate), **but** Levels `4–17` yield `95–100%` `3★`, removing star-chase replayability (`PROP-02`). |
| **VS MMR & Matchmaking** | **`CONCERNS`** | Speed anti-cheat & `1.0/0.8/0.65` cushion work well, **but** `45%` WR drifts `+147` MMR over 3 seasons, `higher_challenge` players deadlock, and Bot wins pay full Ranked MMR (`PROP-03`). |
| **Lucky Wheel Probability** | **`HEALTHY`** *(Wiring Fix Needed)* | `100,000`-spin empirical deviation `<= 0.231%` against pre-spin `"Ödül Oranları"`; `'daily_trophies'` ad slot collision & `2.75s` commit delay need fixes (`PROP-06`). |
| **Macro Trophy Economy & Pass** | **`CRITICAL / CONCERNS`** | Core F2P saturates full `73,100🏆` catalog by **Day `135`** with **`+103,332🏆`** surplus & **`+2,165`** abilities; Repeat Kubo Pass yields **`+54🏆` infinite loop** (`PROP-04`, `PROP-05`). |

---

### Outliers Detected

| Item / Metric | Expected Healthy Range | Actual Observed (`task-4544` / Code) | Issue |
|---|---|---|---|
| **Classic `gold_cup` Trophies / Run** | `0–60🏆` (bounded vs `25🏆` base) | **`261.13🏆/game`** (`286.03🏆` total mean) | Long `500`-move endurance runs farm `~10×` the intended base `25🏆` run cap (`PROP-01`). |
| **Core F2P Catalog Saturation Day** | `Day 220–300` (`1` year aspiration) | **`Day 135`** (Spender **`Day 104`**, Ad-Max **`Day 125`**) | `470.8🏆/d` intake exhausts all `26` items too early, stranding `103k–152k🏆` unspent (`PROP-04`). |
| **Core F2P Ending Ability Surplus** | `+20..+100` (moderate reserve -> occasional spend) | **`+2,165` unused** (`2,438` earned vs `273` used, `0🏆` spent) | Passive ability drops drown `ABILITY_CATALOG` sinks (`rotate 35`, `reroll 70`, `bomb 100`). |
| **Kubo Pass Repeat Season Delta** | `-200..-20🏆` net sink (`>= 0` items/abilities value) | **`+54🏆` net profit** (`504🏆` return on `450🏆` cost) | Duplicate rebates (`+240🏆`) make Season 2+ Pass generate free Trophies (`PROP-05`). |
| **Adventure `3★` Rate (Lv 4,5,6,7,10,11,12,16,17)** | `25%–45%` `3★` on clean 0-ability clear | **`95%–100%` `3★`** (`0%` `1★`, `0%–5%` `2★`) | Star thresholds collapse `2★` & `3★` into the `1★` pass baseline (`PROP-02`). |
| **VS `45%` Winrate 3-Season MMR** | Flat or slight negative drift (`<= 0` over 3 seasons) | **`564 -> 712` (`+147` drift)**, `52.9%` Gold | Loss decay + effort cushion allow sub-50% players to inflate upward purely via volume (`PROP-03`). |
| **`StoreBundles` / `PiggyBank` Anchors** | Exact real price + honest content list | `originalPriceTRY` up to `329.99`, `'%50 İndirim'`, `'2× Değer'` | Violates Master Prompt §1.5 & Pillar 4 anti-fake-discount policy (`PROP-07`). |
| **Global Best vs Server Score (`App.tsx:1085`)** | Local Global Best == Validated Server Global | `1.25×` `score_surge_25` saved locally (`49,751`), raw `39,801` sent unretried | Explains Beta Feedback #38 Global score discrepancy (`PROP-10`). |

---

### Degenerate Strategies Found

1. **Repeat-Season Kubo Pass Infinite Trophy Arbitrage:** Once a player owns `crystal`, `emerald`, `gold` skins and `aurora-forge`, buying Pass Gold for `450🏆` reliably returns `504🏆` (`+54🏆` profit) plus `16` free abilities (`1,360🏆` value). *(Fix: `PROP-05`)*
2. **Classic Endurance `gold_cup` Farming:** Skilled players stalling below `12×` danger can farm `261.13🏆/run` on average during 500-move runs (`337/500` games hit sim move cap), dwarfing VS and Adventure payouts. *(Fix: `PROP-01`)*
3. **Offline / Off-Peak Bot Ranked MMR Climbing:** Waiting `3.5s` in a quiet VS queue pairs `VsBotRunner` while granting full Ranked MMR & Ranked Trophies, enabling low-risk climb without live PvP parity. *(Fix: `PROP-03`)*
4. **Offline Clock Manipulation (`dailyQuests`, `clubSystem`, `dailyTournament`):** Relying on local client `Date.now()` allows offline clock jumps forward (until `maxSeenDateKey` catches future dates) across unsynced surfaces. *(Fix: Phase 3 server UTC+3 sync)*

---

### Progression Analysis

- **Puzzle & Early Flow:** `99.5%` Lv1 clear rate (`8.8` mean moves) guarantees smooth first-60-second onboarding (`player-journey.md`), while `S_3` limits impossible bricks to `0.01%`.
- **Adventure Arc:** World 1 (`1–7`, `63%–99.5%`), World 2 (`8–14`, `49.5%–92.5%`), World 3 (`15–20`, `44.5%–76.0%`, `1Ab` rescue lifts all to `84%–100%`). Clear pacing is well-tuned; only `2★/3★` bands need separation (`PROP-02`).
- **365-Day Economy Curve:** Daily faucets (`470.8🏆/d` Core F2P) outpace the `73,100🏆` catalog by `>2.3×` over a full year, hitting `100%` ownership at `4.5` months (`Day 135`). Trimming passive daily/tournament/event faucets (`PROP-04`) to `~55–62k🏆/yr`, fixing Pass (`PROP-05`), capping `gold_cup` (`PROP-01`), and adding post-Day-240 Veteran Prestige Sinks restores healthy 8–12 month collection aspiration.

---

### Recommendations

| Priority | Issue | Suggested Fix (`PROP` ID) | Projected Impact |
|---|---|---|---|
| **P0** | Bot queue silence, full Ranked MMR vs bots, `higher_challenge` deadlock | `PROP-03` (`vs-mmr-leagues.md`) | Enforces honest Bot Practice vs Ranked PvP & fixes matchmaking deadlock |
| **P0** | Wheel ad slot `'daily_trophies'` bug & `2.75s` delayed save; Global `1.25×` score mismatch | `PROP-06` (`lucky-wheel.md`), `PROP-10` (`clubs-leaderboard.md`) | Eliminates lost ad trophies/wheel drops & Beta Feedback #38 Global score drift |
| **P0** | Unverified strike-through `originalPriceTRY` & `'%50'` / `'2× Değer'` badges; `0🏆` bundle duplicate gap | `PROP-07`, `PROP-04` (`store-iap.md`, `piggy-bank.md`) | Full compliance with honest monetization & fair duplicate compensation |
| **P1** | `470.8🏆/d` F2P inflation (`Day 135` saturation), `gold_cup` `261🏆/g` exploit, Pass `+54🏆` loop | `PROP-01`, `PROP-04`, `PROP-05` (`ECONOMY.md`) | Moves full-catalog saturation to `Day 240–280`; eliminates infinite Pass loop |
| **P1** | Adventure `95–100%` `3★` saturation & missing Map Chest UI; Feedback #38 fast-loss & dead `'hold'`/`revive` | `PROP-02`, `PROP-08` (`adventure-20-levels.md`, `scoring-and-specials.md`) | Restores 3-star mastery challenge & wired `classic_revive` bottom sheet |
| **P2** | `economySim.ts:263` (`aurora-forge` omitted) & `L1029` (`dailyWheelAdSpins: 3` drift) | `PROP-05`, `PROP-06` | Keeps `pnpm run sim` diagnostics `100%` accurate to live constants |

---

### Values That Need Attention *(Awaiting User Confirmation Before Code Edits)*

- `src/engine/pieces.ts`: `occupancy >= 0.45` guard implementation (`L152` comment), `canTrayWaveBeSolved` `maxStates: 250 -> 800`, Classic `gold_cup` run trophy cap `<= 60🏆` (`PROP-01`, `PROP-08`).
- `src/systems/levels.ts`: `twoStarScore` / `threeStarScore` multipliers on Levels `3–20` (`PROP-02`).
- `src/systems/kuboPass.ts`: Repeat-season duplicate rebates `+40/+120🏆 -> +25/+85🏆` (`PROP-05`).
- `src/systems/dailyQuests.ts`, `dailyTournament.ts`, `liveEvents.ts`: `-35–40%` passive Trophy faucet trim (`PROP-04`).
- `src/systems/storeBundles.ts` & `src/systems/piggyBank.ts`: Remove `originalPriceTRY` & hype discount badges, align Royal Craft gradients (`PROP-07`).
- `server/matchmaker.ts` & `src/ui/RankRoadmapModal.tsx`: Fix `higher_challenge` pairing & `+10..+39 MMR` copy (`PROP-03`).
- `src/ui/App.tsx`: Fix `App.tsx:1283` `'wheel_spin'`, `App.tsx:1085-1110` Global `score_surge_25` reconciliation, and `App.tsx:1940-1956` `'free_ability'` parity (`PROP-06`, `PROP-08`, `PROP-10`).
