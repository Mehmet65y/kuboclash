# KuboClash Phase 0 Balance & Systems Audit

**Audit Date**: Phase 0 Baseline
**Baseline Standard**: **Code is Truth** — every formula, cap, rate, weight, price, and UI rule below is verified directly against current repository source files (`src/engine/`, `src/systems/`, `server/`, `tools/sim/`, `src/ui/`).
**Scope & Verification Note**:
- No pre-existing audit baseline or "Section 3" document existed inside `docs/` in this repository at Phase 0 start; therefore all Section 3 #8 & #9 verification points named in the audit brief are evaluated directly against the live codebase below.
- Analytical values are exact mathematical derivations from source constants. Because no CLI execution environment is invoked in this documentation-only session, runtime outputs from `tools/sim/runAll.ts` (`pnpm run sim`) and `vitest` (`pnpm test`) are noted as **unexecuted in Phase 0 audit** and recommended for immediate CI verification.

---

## Executive Summary & Section 3 Verification Matrix

| Audit Area (incl. Section 3 #8 & #9) | Reference / Target Expectation | Current Code Reality | Verdict | Primary Source |
|--------------------------------------|------------------------------|----------------------|---------|----------------|
| **Piece Generation (`S_3` vs legacy)** | `S_3` 3-piece wave solvability prevents unfair bricks | Implemented via `canTrayWaveBeSolved(..., 250)` swapping `tray[2]` once; `maxStates=250` vs sim `25,000`; `pieces.ts:152` `>=0.45` guard comment missing in code; VS `strictSeeded` disables guards | **Partially Verified (Needs Tightening)** | `src/engine/pieces.ts:152-258`, `tools/sim/puzzleSim.ts` |
| **Scoring & Streak Cap (`12x` vs legacy `30x`)** | `12x` streak cap reins in runaway `30x` legacy scaling | `getStreakMultiplier` clamps cleanly at `12.00` from `streak >= 15` (`11.79` at `14`, `13.18 -> 12.00` at `15`); `COMBO_GRACE_MOVES = 2`; Fever placement bonus starts `streak >= 6` | **Verified** | `src/engine/scoring.ts` |
| **Special Blocks & Revive** | Bomb 3x3, Prism color chain, Ice 2-HP, All-Clear, Revive | Bomb (no chain), Prism (2 cells), All-Clear (`600 * max(1, 0.7*M_s)`), and Ice 2-HP work; **but `applyAbilityBomb` breaks Ice in 1 hit** vs 2 hits in line clear, `applyRoyalShockRevive` is unwired, and `'hold'` is dead type | **Issues Found** | `src/engine/board.ts:153-311`, `src/engine/types.ts:31`, `src/ui/PlayArena.tsx` |
| **VS Bot Fallback (`~3.5s`) & Honest Disclosure** | `~3.5s` queue fallback; honest bot vs human disclosure | `3500ms` queue timeout (`850ms` offline) starts `VsBotRunner`; **HUD & End Modal show `BOT`/`BOT RAKİP`**, **BUT** searching overlay jumps silently to bot at 3.5s, lobby shows fake sine-wave online counts, bot grants full Ranked MMR, and leaderboard seeds say `'Sıralama Oyuncusu'` | **Mixed / Misleading UX Gaps** | `src/ui/PlayArena.tsx:620-664, 2212-2294, 2720-2840`, `PlayArenaEndModal.tsx:95-180`, `VsLobbyScreen.tsx:116-118, 277`, `LeaderboardScreen.tsx:940` |
| **VS Matchmaking & MMR Copy** | Fair MMR pairing, anti-cheat, accurate roadmap copy | Anti-cheat ceiling (`140t + 220`, `4s` min) solid; **HOWEVER** two `higher_challenge` players deadlock mutually in `server/matchmaker.ts`, and `RankRoadmapModal` claims `+14..+40` vs code `+10..+39` | **Bugs Found** | `server/matchmaker.ts:854-884`, `src/ui/RankRoadmapModal.tsx:267` |
| **Adventure 20-Level Progression** | 3 Worlds, 20 levels, star chests, anti-farm replay | `targetScore` `400..3400` with `maxMoves` dips on levels `5,8,10,13,15,18,20`; 4 Star Chests (`12/25/40/55` = `455🏆 + 6 abilities`); replay `max(2, improvedStars*5)` blocks 3★ farming | **Verified (Run `adventureSim` to check pass rates)** | `src/systems/levels.ts`, `src/ui/App.tsx:1129`, `tools/sim/adventureSim.ts` |
| **Kubo Pass (`450` cost & returns)** | `450🏆` cost vs direct & total value balance | Cost `450🏆` (`₺69.99` + `50🏆`). Free track `+484🏆 + 8 abilities`. Gold track `+264🏆` (`-186🏆` S1 net) + `1,360🏆` abilities + `9,950🏆` cosmetics (`aurora-forge` omitted in `economySim.ts`); **repeat season duplicate conversion yields `+504🏆` (`+54🏆` infinite net profit)** | **Verified (`+54🏆` Loop & Sim Undercount Noted)** | `src/systems/kuboPass.ts`, `tools/sim/economySim.ts:263` |
| **Piggy Bank** | Retention bank pacing & monetization efficiency | Starts `120🏆`, min break `250🏆`, cap `600🏆` (`₺29.99` = `20.0🏆/₺`); fills `+18/+10` Classic, `+20` Adv, `+25/+10` VS | **Verified** | `src/systems/piggyBank.ts` |
| **Lucky Wheel & Odds Transparency** | Exact odds sum `100`, pre-spin disclosure, `1/day` ad spin | 8 wedges sum `100`; `LuckyWheelModal` renders `"Ödül Oranları"` table pre-spin; `90🏆` spin yields `45.2🏆` EV (`-44.8🏆` net) + potions/bombs; **ad bug in `App.tsx:1283`** (`daily_trophies` consumed without awarding 10🏆) | **Verified Odds UI / Ad Bug Found** | `src/systems/luckyWheel.ts`, `src/ui/LuckyWheelModal.tsx:301-368`, `src/ui/App.tsx:1283`, `tools/sim/economySim.ts:1029` |
| **Store Bundles & Rewarded Ad Caps** | Clear catalog sinks, bundle value, `3/day` ad cap | `73,100🏆` total cosmetic catalog; `18` SKUs verified; `3/day` ad limit enforced; **no duplicate bundle cosmetic refund** (`useBillingFlow`), `PlayArena` ability ad ignores random roll, `classic_revive` unwired | **Issues Found** | `src/systems/themes.ts`, `storeBundles.ts`, `rewardedAds.ts`, `useBillingFlow.ts:89-94`, `App.tsx:1940-1956` |

---

## 1. Core Puzzle, `S_3` Piece Generation & Scoring Audit

### 1.1 `SHAPE_CATALOG` Geometry & Draw Weights (`src/engine/pieces.ts`)
- `29` shapes sum cleanly to weight **`198`**:
  - `1`-cell (`dot`): weight `6` (`3.03%`).
  - `2`-cell (`h2`, `v2`): weight `20` (`10.10%`).
  - `3`-cell (`h3`, `v3`, 4 corners): weight `56` (`28.28%`). Total compact pool (`<= 3` cells) = **`82 / 198` (`41.41%`)**.
  - `4`-cell (12 shapes including `sq2`, L4s, T4s, S/Z): weight `88` (`44.44%`). Subtotal `<= 4` cells = **`170 / 198` (`85.86%`)**.
  - `5+`-cell large pool (`h5`, `v5`, `rect2x3`, `rect3x2`, `sq3`, `big_l1`, `big_l2`): weight **`28 / 198` (`14.14%`)**.

### 1.2 `S_3` Solvability Guard vs Legacy & Code Discrepancies
- **Legacy vs Current `S_3`**: Instead of naive unconstrained random trays or 1-piece immediate legality checks, Classic and Adventure deal waves using `generateTray(..., { strictSeeded: false })`:
  1. When `occupancy < 0.32` and `>= 4` opener pieces fit, Slot 0 forces a `3..5`-cell piece to prevent dull early turns.
  2. Once `largeCount >= 1`, subsequent slots cap at `<= 4` cells, avoiding double `sq3`/`big_l` waves.
  3. `S_3` guard (`pieces.ts:234-258`) checks `canTrayWaveBeSolved(grid, nextTray, 250)` — testing all permutations/placements across the 3-piece wave. If false, it attempts up to `3` random `<= 3`-cell replacements + `dot` strictly on **`tray[2]`**.
- **Identified Gaps**:
  - **Missing Crowded-Board Guard (`pieces.ts:152` vs `L211-222`)**: A header comment claims *"Crowded boards (`occupancy >= 0.45`) never lock out small pieces on Slots 1-2"*, but current code only checks `occupancy < 0.32` (opener) and `largeCount >= 1`. High-occupancy boards rely solely on the fallback `tray[2]` swap.
  - **DFS State Budget Disparity (`250` vs `25,000`)**: Runtime `canTrayWaveBeSolved` uses `maxStates = 250`, whereas `tools/sim/puzzleSim.ts` audits exact `S_3` using `MAX_VISITS = 25_000`. On mid-occupancy boards with many valid sub-placements, `250` states can time out early and reject solvable trays (or accept slightly harder ones depending on branch ordering).
  - **Single-Slot Repair Ceiling**: Because only `tray[2]` is replaced (never `tray[0]` or `tray[1]`), waves where Slots `0+1` mutually block every permutation remain unsolvable.
  - **VS `strictSeeded` Parity Trade-off**: VS and Live Events disable opener, large-piece, and `S_3` checks so shared seeds deal identical pieces to both players regardless of board divergence.

### 1.3 Scoring Curve (`12x` Streak Cap vs Legacy `30x`), All-Clear & Special Blocks
- **Multiplier Compression**: `getStreakMultiplier(s)` grows quadratically via `1 + 0.35*(s-1) + 0.04*(s-1)*(s-2)`, hitting `11.79x` at `s = 14`, exceeding the cap (`13.18x`) at `s = 15`, and clamping at **`12.00x`** (down from legacy `30x`).
  - *Balance Effect*: Paired with `COMBO_GRACE_MOVES = 2` (2 setup turns allowed between clears) and `+2` streak jumps on `>= 3`-line or cross-clears, capping at `12x` keeps expert endless runs competitive around realistic scores (validated by `MAX_CLASSIC_SCORE = 2_000_000` in `server/leaderboardStore.ts`) while preserving explosive Fever satisfaction (`+30%..+150%` non-clear placement bonus from `streak >= 6`).
- **Special Blocks & Asymmetries**:
  - `bomb` (`140` base, `3x3` AoE) intentionally does **not** chain-detonate adjacent bombs inside its radius, bounding cascade unpredictability.
  - `prism` (`110` base) clears up to `2` matching-color filled cells outside `toStrike`; inside `canTrayWaveBeSolved`, `rng` is omitted so Prism deterministically selects candidate index `0`.
  - **Ice HP Bug / Asymmetry (`board.ts:207` vs `board.ts:268`)**: Line clears and board `bomb` specials thaw `ice` from `iceHp: 2` to `iceHp: 1` leaving the cell `filled: true`, whereas player-targeted `applyAbilityBomb` wipes `ice` to `filled: false` in **1 hit**. Both increment `iceBroken += 1`. Decide explicitly in Phase 1 whether Ability Bomb piercing ice is intentional power utility or an unintended bug.
  - **Dead / Unwired Mechanics**: `applyRoyalShockRevive` (`board.ts:296`, center `4x4` clear) + `classic_revive` (`rewardedAds.ts:193`), and `'hold'` in `AbilityType` (`types.ts:31`) / `PlayerProfile.abilities` (`economy.ts:301`) have zero active triggers in `PlayArena.tsx`.

---

## 2. VS Matchmaking, `~3.5s` Bot Fallback & Honest Disclosure Audit

### 2.1 Bot Fallback Architecture (`PlayArena.tsx`, `vsBot.ts`)
- **Offline / Bot Room Path**: If `!multiplayer.connected` or entering a preset bot room, match setup waits **`850ms`** before starting against `VsBotRunner`.
- **Online Ranked Queue Path (`PlayArena.tsx:620-664`)**: Starts live WebSocket matchmaking; if no human opponent pairs within **`3500ms` (`3.5s`)**, a `fallbackTimer` calls `multiplayer.leaveQueue()`, selects one of 8 `OPPONENT_NAMES`, and starts `VsBotRunner` (1-ply greedy heuristic, `moveIntervalMs` `2600ms`–`1000ms` tuned to player rating, `VS_RESCUE_SCORE_PENALTY = 100`, reactive emote mimicry at `PlayArena.tsx:936-938, 1016-1027, 1395-1400`).

### 2.2 Honest UI Disclosure vs Player Expectation
Code inspection reveals a **hybrid reality** — active gameplay and end screens DO disclose bots, but lobby, queue transition, MMR consequences, and social rankings obscure the distinction:

1. **Where Disclosure IS Honest**:
   - In-match HUD (`PlayArena.tsx:2212, 2278-2294`) renders an orange `BOT` badge and `BOT RAKİP` tag.
   - End-of-match modal (`PlayArenaEndModal.tsx:95, 156-180`) displays `BOT` pill and `KAZANAN • BOT RAKİP`.
2. **Where Player Expectation Is Misled or Omitted**:
   - **Silent `3.5s` Queue Switch (`PlayArena.tsx:658, 2720-2840`)**: Searching UI frames the wait as `"TARANIYOR / Eşleşiliyor... / Canlı Havuz"`, then cuts straight into match start at `3500ms` with no *"No live player found — matched with Bot"* interstitial or opt-out choice (`oppKnown` text only displays if already known before search).
   - **Simulated Tier Online Counts (`VsLobbyScreen.tsx:116-118, 277`)**: `online-mini` counts per arena tier ALWAYS display `getOnlineCountForTier(tier, presenceTick)` sine-wave numbers (`onlineBase: 46, 23, 14, 7` = ~90 fabricated active players) even when connected to live WebSocket (`livePresence.onlineByTier` is ignored on tier buttons).
   - **Ranked MMR Parity Against Bots**: Defeating/losing to `VsBotRunner` settles **identical Ranked MMR (`mmrDelta`) and Ranked Trophies** as live PvP matches, inflating rating climb when live queues are sparse.
   - **Meta Synthetic Personas**:
     - `LeaderboardScreen.tsx:940` labels `isSeedBot: true` leaderboard accounts `'Sıralama Oyuncusu'` ("Ranking Player") rather than `'Bot'`.
     - `clubSystem.ts` preset clubs populate `BOT-*` teammates that inject `+1` club line whenever the player clears `>= 2` lines.
     - `dailyTournament.ts` builds 9 deterministic rivals anchored to player `bestClassicScore`; offline weekly #1 settlement hardcodes `weeklyBestScore > 6840` (`economy.ts:506`).

### 2.3 Server Matchmaking & MMR Balance Findings (`server/matchmaker.ts`, `scoring.ts`)
- **Pairing Deadlock (`server/matchmaker.ts:876-884`)**: `isMmrCompatible(a, b)` enforces mutual filter satisfaction. When two players both choose `higher_challenge` (`opponent.vsRating >= self.vsRating + 150`), neither can satisfy `b >= a + 150` AND `a >= b + 150`. They can only match `'any'` players or `'same_league'` players within the narrow `[150, 260]` gap.
- **UI Copy Mismatch (`RankRoadmapModal.tsx:267`)**: Copy advertises `"+14 ile +40 MMR kazan"`, whereas `scoring.ts` computes **`+10` to `+39` MMR** across arena tiers and `leagueClimbScale` (`1.00` down to `0.68`).
- **Well-Balanced Anti-Abuse & Retention Protections**:
  - Server anti-cheat pace cap (`elapsedSec * 140 + 220`, `scoreDelta <= 1800`, min win `>= 4s`, disconnect grace `12000ms`) prevents trivial speedhacks without punishing valid `12x` Fever bursts.
  - Anti-AFK (`scoreRatio < 0.25 -> 0🏆` consolation), effort MMR cushion (`>= 0.75 -> 0.8x` loss), losing-streak decay (`1.0 / 0.8 / 0.65`), 1-match league floor pin, and continuous seasonal soft reset (`>= 5180 -> 1900`) protect ranked ladder integrity.

---

## 3. Adventure 20-Level Progression & Star Thresholds

- **Structure (`src/systems/levels.ts`)**: `20` seeded levels split across `3` Worlds, `targetScore` spanning `400..3400` points with `ice` obstacle boards and `maxMoves` tactical constraints on `7` stages (`5, 8, 10, 13, 15, 18, 20`). `targetScore` intentionally drops on `maxMoves` stages (non-monotonic curve) to pivot from endurance clearing to move efficiency.
- **Star & Chest Economy**: Maximum `60` stars (`calculateAdventureStars`); `4` milestone Star Chests at **`12 / 25 / 40 / 55` stars** grant **`455🏆` + `6` abilities** cumulatively — generous mid-campaign progression milestones (1 chest roughly every 4–5 well-played levels).
- **Anti-Farm Replay Guard (`App.tsx:1129`)**: Replaying completed stages yields `max(2, improvedStars * 5)` trophies, neutralizing low-level 3★ farming (`2🏆` floor) while incentivizing 1★/2★ cleanup (`5–10🏆`).
- **Simulation Note**: `tools/sim/adventureSim.ts` programmatically tests all 20 levels under 0-ability vs 1-emergency-ability budgets (flagging pass rates `< 35%`); executing `pnpm run sim` should be gated before any Phase 1 level tuning.

---

## 4. Economy Faucets, Sinks, Kubo Pass, Piggy Bank, Lucky Wheel, Store & Ad Caps

### 4.1 Total Cosmetic Sink Valuation (`src/systems/themes.ts`)
- **Showcase Themes (11 buyable of 13 curated)**: `750 + 1100 + 1800 + 2500 + 3600 + 5500 + 1500 + 2600 + 2900 + 3200 + 3800` = **`29,250🏆`** (`classic-arena` = `0`, `golden-empire` = `0` Weekly #1 exclusive).
- **Block Skins (15 buyable of 16)**: `650 + 950 + 1700 + 2400 + 3800 + 5800 + 750 + 1150 + 1850 + 2500 + 3300 + 4500 + 7200 + 3400 + 3900` = **`43,850🏆`** (`classic` = `0`).
- **Total Store Cosmetic Sink**: **`73,100🏆`** (`63,150🏆` excluding cosmetics bundled inside Kubo Pass Gold).
- **Consumable Anchors**: `rotate` = `35🏆`, `reroll` = `70🏆`, `bomb` = `100🏆`.

### 4.2 Kubo Pass (`450🏆` Cost vs Direct & Repeat-Season Returns) (`src/systems/kuboPass.ts`)
- **Progression**: `20` tiers × `120` XP (`2,400` XP full clear; stored XP capped at `2,520`; run XP clamped `15..240`).
- **Free Track Value**: **`+484🏆` direct** + `3` Bombs (`300🏆`) + `5` Rotates (`175🏆`) = **`959🏆` total value**.
- **Gold Track (`450🏆` OR `₺69.99` IAP + `50🏆` bonus)**:
  - **Season 1 Direct Trophy Return**: **`+264🏆`** against `450🏆` entry cost = **`-186🏆` net trophy sink** (if purchased with earned trophies).
  - **Total Season 1 Value**: `+264🏆` + `8` Bombs (`800🏆`) + `8` Rerolls (`560🏆`) + `3` Skins (`crystal` `650` + `emerald` `1700` + `gold` `3800` = `6,150🏆`) + `1` Theme (`aurora-forge` `3,800🏆`) = **`11,574🏆` gross value** (**`25.7x`** return on `450🏆`).
  - **Repeat-Season Infinite Trophy Loop**: Duplicate protections convert already-owned cosmetics (`+40🏆` × 3 skins + `+120🏆` theme = **`+240🏆`**), boosting Gold direct trophy return to **`504🏆`** (**`+54🏆` net positive trophy profit** every repeat pass cycle!).
  - **Sim Script Bug (`tools/sim/economySim.ts:263`)**: `auditKuboPass()` forgets to include `aurora-forge` (`3,800🏆`) when totaling `goldTrackCosmeticCatalogValue` (`6,150🏆` reported instead of `9,950🏆`).

### 4.3 Piggy Bank (`src/systems/piggyBank.ts`)
- **Metrics**: Initial seed `120🏆`, minimum break threshold `250🏆`, capacity `600🏆`, IAP price `₺29.99` (`20.0🏆/₺` at full cap).
- **Accrual Faucets**: Classic `+18` (standard) / `+10`, Adventure win `+20`, VS `+25` win / `+10` loss — reaches breakable `250🏆` within ~6–8 wins and caps quickly at `600🏆`, making it the highest trophy-per-TL baseline IAP vs direct bundles.

### 4.4 Lucky Wheel (`90🏆` Spin Cost & Odds Transparency) (`src/systems/luckyWheel.ts`, `LuckyWheelModal.tsx`)
- **Probability Integrity**: 8 wedges (`[20, 16, 12, 11, 13, 12, 8, 8]`) sum cleanly to **`100`**, yielding exact stated percentages.
- **UI Odds Transparency**: `LuckyWheelModal.tsx:301-368` explicitly renders the `"Ödül Oranları"` table displaying every wedge reward and exact `%` probability **prior to spin confirmation**. Compliant with transparent loot-odds practices.
- **Expected Value (`90🏆` Paid Spin)**:
  - Direct trophy EV = **`45.2🏆` (`-44.8🏆` net trophy sink / `-49.8%` pure trophy return)**.
  - Non-trophy EV per spin adds `0.24` Bombs (`24🏆` store value) + `0.53` Potions (including `0.12` `lucky_charm` worth `205🏆` = `24.6🏆`), making total imputed item EV roughly break-even against `90🏆` while still removing net liquid trophies from circulation.
- **Code Defects Found**:
  1. **Ad Slot Mismatch (`src/ui/App.tsx:1283`)**: Lucky Wheel's `1/day` free ad spin delegates to `claimRewardedAd('daily_trophies')`, consuming 1 of 3 daily ads while discarding the 10 bonus trophies expected by `'daily_trophies'`.
  2. **Sim Config Mismatch (`tools/sim/economySim.ts:1029`)**: Sim profiles attempt `dailyWheelAdSpins: 3`, silently clamped to `1/day` by `luckyWheel.ts` (`MAX_DAILY_WHEEL_AD_SPINS = 1`).

### 4.5 Store Bundles, IAP & Rewarded Ads (`storeBundles.ts`, `rewardedAds.ts`, `useBillingFlow.ts`, `App.tsx`)
- **Catalog & Verification**: `16` TL Store Bundles (`₺24.99`–`₺199.99`) + Kubo Pass Gold (`₺69.99`) + Piggy Bank (`₺29.99`) = `18` SKUs backed by Google Play Billing v7 (`billing.ts`) and server OAuth2/idempotent receipt ledger (`server/billingVerifier.ts`).
- **First Purchase Bonus**: `+150🏆` + `2` Bombs applies only via `handlePurchaseBundle` (excluded on Kubo Pass Gold and Piggy Bank IAPs).
- **Bundle Duplicate Gap (`useBillingFlow.ts:89-94`)**: Purchasing an IAP bundle containing an already-owned theme or skin grants **zero trophy compensation**, creating an inconsistent penalty compared to Kubo Pass's `+40🏆`/`+120🏆` rebates.
- **Rewarded Ads (`DAILY_REWARDED_AD_LIMIT = 3`)**:
  - Supports `daily_trophies`, `free_ability`, and `classic_revive`.
  - `App.tsx:1940-1956` grants whichever empty ability slot the user clicked in `PlayArena` rather than using `outcome.abilityAwarded` random roll (inconsistent with `ShopScreen.tsx` `free_ability`), and `classic_revive` (`applyRoyalShockRevive`) remains dead/unwired.

---

## 5. Prioritized Recommendations (Phase 1+)

| Priority | System | Action Required | Target File(s) |
|----------|--------|-----------------|----------------|
| **P0** | VS Disclosure & Ladder Integrity | Add explicit *"No live rival found — entering Practice/Bot Match"* notice after `3.5s` timeout; use `livePresence.onlineByTier` instead of fake `getOnlineCountForTier`; decide whether Bot wins grant reduced/capped MMR rather than full Ranked MMR | `PlayArena.tsx`, `VsLobbyScreen.tsx`, `scoring.ts` |
| **P0** | VS Matchmaking Bug | Fix `higher_challenge` mutual filter deadlock in `isMmrCompatible` (`server/matchmaker.ts:876-884`) so challengers can match upward cleanly without symmetric lockouts | `server/matchmaker.ts` |
| **P0** | Lucky Wheel Ad & Ability Ad Parity | Give Lucky Wheel its own `'wheel_spin'` rewarded offer ID in `rewardedAds.ts` instead of piggybacking `'daily_trophies'`; unify `PlayArena` vs `ShopScreen` `free_ability` outcome handling | `App.tsx:1283, 1940-1956`, `rewardedAds.ts` |
| **P1** | Piece Gen (`S_3`) & Ice Parity | Implement the documented `occupancy >= 0.45` small-piece guard or remove stale comment; evaluate bumping `canTrayWaveBeSolved` `maxStates` (`250 -> 800–1200`); unify `applyAbilityBomb` vs `placePieceAndResolve` `ice` 2-HP handling | `src/engine/pieces.ts`, `src/engine/board.ts` |
| **P1** | Kubo Pass & Bundle Duplicates | Decide intent of Repeat-Season `+54🏆` Pass net profit; add duplicate cosmetic trophy conversion in `useBillingFlow.ts`; fix `aurora-forge` omission in `economySim.ts:263` & `dailyWheelAdSpins: 3` drift | `kuboPass.ts`, `useBillingFlow.ts`, `tools/sim/economySim.ts` |
| **P1** | Dead Code & Copy Cleanup | Either wire `applyRoyalShockRevive` (`classic_revive`) & `'hold'` or strip them; update `RankRoadmapModal.tsx:267` copy to `+10..+39 MMR`; clarify `isSeedBot` labeling (`Bot` instead of `Sıralama Oyuncusu`) | `board.ts`, `RankRoadmapModal.tsx`, `LeaderboardScreen.tsx` |
| **P2** | CI Baseline Verification | Execute `pnpm test` and `pnpm run sim` (`tools/sim/runAll.ts`) and commit raw baseline metrics table | `tools/sim/runAll.ts`, `package.json` |
