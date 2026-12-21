# System GDD: Scoring, Streak, Special Blocks & Powerups

- **System ID:** Systems #3 (`Scoring & Streak`) & #4 (`Special Blocks & Powerups`)
- **Layer:** Core / Gameplay (`P0`)
- **Status:** `Designed` *(Phase 2 Systems Design — pending Phase 2 Gate & user sign-off on `[PROPOSED FOR USER APPROVAL]` items `PROP-01` and `PROP-08`)*
- **Package ID:** `com.kuboclash.game`
- **Last Updated:** 2026-12-17
- **Primary Code Truth Sources:**
  - `src/engine/scoring.ts` (`COMBO_GRACE_MOVES`, `getStreakMultiplier`, `calculateMoveScore`, `calculateClassicTrophies`)
  - `src/engine/board.ts` (`placePieceAndResolve`, `applyAbilityBomb`, `countRemainingIce`, `applyRoyalShockRevive`)
  - `src/engine/pieces.ts` (`generateTray`, `rotatePiece90`, `TrayOptions`)
  - `src/engine/types.ts` (`SpecialType`, `AbilityType`, `MoveScoreBreakdown`, `ResolveResult`)
  - `src/systems/economy.ts` (`ABILITY_CATALOG`, `PlayerProfile`)
  - `src/systems/potions.ts` (`POTION_CATALOG`, `getPotionRemainingMs`, `getActiveTrophyMultiplier`, `getActiveScoreMultiplier`, `activatePotion`)
  - `src/systems/liveEvents.ts` (`LIVE_EVENTS`, `bomb_rain`, `sprint_60`)
  - `src/systems/rewardedAds.ts` (`REWARDED_AD_OFFERS.classic_revive`, `DAILY_REWARDED_AD_LIMIT`)
  - `src/ui/PlayArena.tsx`, `src/ui/App.tsx`, `tools/sim/puzzleSim.ts`

---

## Summary

The **Scoring, Streak, Special Blocks & Powerups** system governs how every spatial placement on KuboClash's `8×8` board converts into score, escalating combo streaks, special tile cascades, tactical rescues, and **Trophy (`🏆`)** rewards across Classic, Adventure, and 1v1 VS modes. Its core mathematical spine balances explosive **Fever** satisfaction against runaway inflation: a `COMBO_GRACE_MOVES = 2` buffer protects multi-turn cross-clear setups, a quadratic-capped `12.00×` streak ceiling (`s >= 15`) replaces legacy `30×` inflation, Classic base trophies clamp cleanly at `25🏆` (`score >= 10,000`), and Phase 2 proposals lock `gold_cup` runs (`PROP-01`: `<= 60🏆/run`, total `<= 85🏆` pre-potion) while resolving Ice HP parity, retiring dead `'hold'`, wiring `classic_revive` behind a delayed dismissible loss preview, and re-theming `lucky_charm` (`PROP-08`).

---

## Overview

### Scope & Responsibilities
This specification defines the complete mathematical, logical, and economic rule set for two tightly coupled systems:
1. **Scoring & Streak Engine (`src/engine/scoring.ts`)**:
   - Base cell placement points, quadratic multi-line clear scaling (`100 * L^2`), simultaneous row+column cross-clear bonus (`+120`), special-trigger bonuses (`bomb` / `prism`), and `All-Clear` full-board wipe rewards.
   - `COMBO_GRACE_MOVES = 2` streak preservation, non-clearing **Fever Placement Bonus** (`streak >= 6`), `+1` vs `+2` streak advancement, and the `12.00×` progressive multiplier cap (`s >= 15`).
   - Classic run base Trophy conversion (`calculateClassicTrophies`).
2. **Special Blocks, Active Abilities & Potions (`board.ts`, `pieces.ts`, `economy.ts`, `potions.ts`)**:
   - **In-Board Special Blocks (`SpecialType`)**: `bomb` (`3×3` non-chaining AoE), `prism` (`2`-cell matching-color chain), `ice` (`2`-HP freeze/thaw obstacle), and `gold_cup` (Gold Fever Trophy cube).
   - **Active Tactical Abilities (`ABILITY_CATALOG`)**: `rotate` (`35🏆`), `reroll` (`70🏆`), and `bomb` (`100🏆`), plus retirement of dead `'hold'` (`PROP-08b`) and wiring of `applyRoyalShockRevive` (`PROP-08c`).
   - **Meta Potions (`POTION_CATALOG`)**: Non-stacking (`max`) duration buffs (`trophy_boost_20`, `trophy_boost_50`, `score_surge_25`) and instant arsenal refill (`lucky_charm`), protected by monotonic remaining-duration clamping against device clock tampering.

### Mode Ruleset Matrix

| Mechanic / Feature | Classic (Standard) | Classic (`liveEvents`: Bomb Rain / 60s Sprint) | Adventure (20 Levels) | 1v1 VS (`ranked` / Rooms) |
|---|---|---|---|---|
| **Scoring & `12.00×` Streak Curve** | Active | Active | Active | Active |
| **`COMBO_GRACE_MOVES = 2` & Fever Placement** | Active | Active | Active | Active |
| **Tray Specials (`bomb` / `prism`)** | `specialChance = 0.12`, `bombBias = 0.55` (`score >= 600`) | `bomb_rain`: `0.48` / `0.88`; `sprint_60`: `0.28` / `0.65` | `specialChance = 0.18`, `bombBias = 0.55` (per level `allowSpecials`) | **Disabled** (`allowSpecials = false`, `strictSeeded = true`) |
| **`ice` (`2`-HP) Obstacles** | None | None | Level-seeded (`targetIceBreak` goals) | None |
| **Gold Fever & `gold_cup` (`+2🏆`/cube)** | Active (`streak >= 4` on clear -> 3 trays; `PROP-01`: `<= 35🏆/run` target, `<= 60🏆` ceiling) | Active (`PROP-01`: `<= 35🏆/run`) | Active (`PROP-01`: `<= 15🏆/run`, off on replays) | **Disabled** |
| **Active Abilities (`rotate`, `reroll`, `bomb`)** | Enabled | Enabled | Enabled | **Disabled** (Symmetric skill integrity) |
| **Trophy Potions (`1.2×` / `1.5×`)** | Applies to base trophies | Applies to base trophies | Applies to stage payout | Applies to match trophy payout |
| **`score_surge_25` (`1.25×` Score Potion)** | Separate `personalBoostedClassicBest` display only (`PROP-10c` — never writes into ranked `bestClassicScore` / Weekly / Global LB) | Excluded from LB | Personal score tally *(non-ranked)* | **Banned** (Zero VS score/MMR effect) |
| **Revive Mechanic** | `classic_revive` (`applyRoyalShockRevive`, `1/run`, `PROP-08c`; **freezes Weekly/Global LB submission at pre-revive score** per Pillar 3) | Disabled in timed `sprint_60`; allowed in `bomb_rain` (`1/run`, non-ranked) | None (`maxMoves` / deadlock ends attempt) | Automatic `1×` full-board rescue (`-100` pts) |

---

## Player Fantasy

Players feel like **calm spatial architects who earn explosive Fever momentum**: intentionally floating a nearly full row across 1–2 setup placements inside the `2`-move grace window to detonate a crossing `bomb` or `prism` line clear, watching the board ignite through five warm golden Fever phases up to `12.00×`, and harvesting `gold_cup` trophies or using surgical `rotate` / `reroll` / `bomb` rescues when an `8×8` board tightens—never feeling cheated by uncapped `30×` RNG inflation or pay-to-win VS interference (**Pillars 1, 2, 3, and 4**).

---

## Detailed Rules

### 1. Streak Lifecycle, Grace Window & Fever Phases
- **Grace Counter (`COMBO_GRACE_MOVES = 2`)**:
  - Whenever a placement clears **`L >= 1`** lines (rows + columns), `streakGraceUsed` resets to `0` and `currentStreak` increments.
  - Whenever a placement clears **`L = 0`** lines:
    - If `currentStreak > 0` and `streakGraceUsed < 2` (i.e., the 1st or 2nd consecutive non-clearing move), `newStreak` preserves `currentStreak`, `newGraceUsed = streakGraceUsed + 1`, and `streakBroken = false`.
    - On the **3rd** consecutive non-clearing move (`streakGraceUsed + 1 >= 3`), or when `currentStreak === 0`, `newStreak = 0`, `newGraceUsed = 0`, and `streakBroken` evaluates to `true` iff `currentStreak >= 2`.
- **Streak Increment Rule (`streakGain`)**:
  - Clearing `1` line, or `2` parallel lines (2 rows or 2 columns), increments streak by **`+1`**.
  - Clearing `>= 3` total lines **OR** `>= 2` lines simultaneously across at least 1 row and 1 column (`isCrossClear === true`) increments streak by **`+2`**.
- **Fever Placement Bonus (`L = 0`, `graceUsed < 2`)**:
  - While preserving an active streak of **`currentStreak >= 6`** inside the grace window, non-clearing placements earn bonus placement points scaling from **`+30%`** (at `streak = 6`) up to **`+150%`** (at `streak >= 14`).
- **5 Visual & Audio Fever Tiers (`FEVER_PHASE_TOKENS` — Art Bible v3.0)**:
  - Phase 1 (`streak < 3`): *Kombo Aktif* — Sky Sapphire (`#38bdf8`).
  - Phase 2 (`streak >= 3`): *Alev Modu* — Royal Gold (`#fbbf24`).
  - Phase 3 (`streak >= 6`): *Süper Seri* — Warm Amber (`#f59e0b`), Fever Placement Bonus active.
  - Phase 4 (`streak >= 10`): *Yüksek Ateş* — Torch Orange (`#fb923c`).
  - Phase 5 (`streak >= 15`): *Altın Fırtına* — Sunburst Gold (`#facc15`), **`12.00×` hard multiplier cap reached**. *(Zero purple/pink neon overlays permitted across Fever phases.)*

### 2. Line Clear & Special Block Resolution Order (`placePieceAndResolve`)
When a piece is placed validly at `(r, c)` on the `8×8` grid:
1. **Cell Write**: Write every piece cell onto `nextGrid` (`filled = true`, `colorIndex`, `special = cell.special ?? 'none'`). If `cell.special === 'ice'`, initialize `iceHp = 2`.
2. **Line Detection**: Collect all complete rows (`clearedRows`, all 8 cells `filled`) and complete columns (`clearedCols`, all 8 cells `filled`). Set `isCrossClear = clearedRows.length > 0 && clearedCols.length > 0`.
3. **Initial Strike Set (`toStrike`)**: Insert every `(r, c)` belonging to any row in `clearedRows` or column in `clearedCols`.
4. **Special Trigger Scan (Single-Pass, Non-Chaining)**:
   - Inspect cells inside the initial `toStrike` set:
     - Every `bomb` cell is recorded in `bombExplosions`.
     - Every `prism` cell is recorded in `prismSources` with its `colorIndex`.
5. **Bomb `3×3` Expansion**:
   - For each center in `bombExplosions`, add every `filled` cell within `[r - 1 .. r + 1] × [c - 1 .. c + 1]` (clamped to `[0, 7]`) to `toStrike`.
   - **No Chain Detonation**: Secondary `bomb` or `prism` cells caught inside a bomb's `3×3` radius (but outside cleared lines) are destroyed normally and do **not** trigger recursive explosions or prism chains.
6. **Prism Color-Chain Expansion**:
   - For each source in `prismSources`, collect all `filled` cells on the board whose `colorIndex === src.colorIndex` and which are **not** already in `toStrike`.
   - Select up to **`2`** targets using `rng.nextInt(candidates.length)` (or deterministic index `0` inside `canTrayWaveBeSolved` when `rng` is omitted), add them to `toStrike`, and record `{ from, to }` in `prismChains`.
7. **Cell Damage & Clear Pass**:
   - Iterate over every cell in `toStrike`:
     - If `cell.special === 'gold_cup'`, increment `goldCubesCleared += 1`.
     - If `cell.special === 'ice'` and `(cell.iceHp ?? 2) > 1`: **thaw** the cell in place (`filled: true`, `special: 'none'`, `iceHp: 1`) and increment `iceBroken += 1`. Cell remains on the board and requires a 2nd clear to empty.
     - Otherwise, empty the cell (`filled: false`, `colorIndex: 0`, `special: 'none'`, `iceHp: undefined`).
8. **All-Clear Check**: `allClear = true` iff `(clearedRows.length + clearedCols.length >= 1)` and zero cells across the `8×8` grid remain `filled`.

### 3. Special Block Catalog & Gold Fever Rules

| Special Block | `SpecialType` | Spawn Condition | Resolution Effect | Score / Economy Output |
|---|---|---|---|---|
| **3×3 Bomb** | `'bomb'` | `allowSpecials && cells.length >= 2`, prob `specialChance * bombBias` (`6.6%` Classic `0.12`; `9.9%` Adventure `0.18` / `8.8%` opening `0.16`; `42.24%` `bomb_rain`) | Expands `toStrike` by `3×3` around bomb cell on line clear (no chain detonation) | `140` base pts × `1 + 0.45*(M_s - 1)` when `s_next >= 2` |
| **Color Prism** | `'prism'` | `allowSpecials && cells.length >= 2`, prob `specialChance * (1 - bombBias)` (`5.4%` Classic `0.12`; `8.1%` Adventure `0.18` / `7.2%` opening `0.16`) | Clears up to `2` extra matching-color filled cells outside `toStrike` | `110` base pts × `1 + 0.45*(M_s - 1)` per `prismChains` entry when `s_next >= 2` |
| **Glacier Ice** | `'ice'` | Handcrafted / seeded Adventure stage layouts | `iceHp = 2`: first line/board-bomb hit thaws to `iceHp = 1` (`filled: true`); `applyAbilityBomb` breaks in **1 hit** (`PROP-08a`) | Increments `iceBroken`; required for Adventure `targetIceBreak` |
| **Gold Fever Cube** | `'gold_cup'` | **Gold Fever**: clearing `>= 1` line while reaching `newStreak >= 4` sets `goldFeverTurns = 3`; next 3 fresh/rerolled trays force `1` random piece cell to carry `gold_cup` | Cleared by line clear, board bomb, prism chain, or `applyAbilityBomb` | **`+2🏆` per cube**, **`PROP-01` [PROPOSED]: capped at `<= 60🏆/run` (`<= 30` cubes)** |

> **`[PROPOSED FOR USER APPROVAL — PROP-01]` Classic Trophy & Gold Cup Ceiling:**
> Currently `PlayArena.tsx` awards `+2🏆` per cleared `gold_cup` without a per-run cap. Under **`PROP-01`**, `gold_cup` bonus trophies are strictly capped at **`60🏆` per run** (`30` cleared gold cubes), locking the maximum pre-potion Classic run payout at `25🏆 (base) + 60🏆 (gold_cup) = 85🏆`. Once `goldCupTrophiesRun >= 60`, subsequent `gold_cup` clears grant `0🏆` (and Gold Fever stops spawning new `gold_cup` tiles for the remainder of that run) while still functioning as normal scoreable cells.

### 4. Active Tactical Abilities & Revive (`ABILITY_CATALOG`)

| Ability ID | Catalog Price | Starter Grant | Target & Scope | Mechanical Rule & Restrictions |
|---|---:|---|---|---|
| `'rotate'` | `35🏆` | `2` | Tray Piece (`Classic`, `Adventure`) | Rotates selected tray piece `90°` clockwise (`rotatePiece90`) and normalizes origin `(0,0)`. **Symmetry Guard:** If `dot`, `sq2`, `sq3`, or normalized rotated coordinates equal pre-rotation coordinates, rejects rotation with a toast and consumes **0** charges. Checks `canAnyPieceFit` afterward. |
| `'reroll'` | `70🏆` | `1` | Full Active Tray (`Classic`, `Adventure`) | Consumes `1` charge and regenerates the tray via `generateTray(grid, rng, ...)` (consuming `1` `goldFeverTurns` if active). Checks `canAnyPieceFit` afterward. |
| `'bomb'` | `100🏆` | `1` | Board Cell `(r, c)` (`Classic`, `Adventure`) | Executes `applyAbilityBomb(grid, r, c)` clearing all `filled` cells in `3×3` around `(r, c)`. Awards `+2🏆` per `gold_cup` (subject to `PROP-01` `60🏆` cap), increments `iceBroken` for `iceHp > 1` cells, and checks `checkAdventureVictory`. Does **not** award move score or increment streak. |
| `'hold'` *(Legacy Dead)* | — | `0` | *Unused* | **`PROP-08b` [PROPOSED]:** Exists only as a dead key in `AbilityType` and `PlayerProfile.abilities.hold`. **Retire cleanly from the Phase 3 data model** (migrate/strip on `loadProfile`). |
| `classic_revive` *(Revive)* | `1` Ad / run | — | Center `4×4` (`r=2..5, c=2..5`) (`Classic` only, non-timed) | **`PROP-08c` [PROPOSED]:** Wire `applyRoyalShockRevive(grid)` (`max 1 revive/run`, subject to `DAILY_REWARDED_AD_LIMIT = 3`). Clears center `4×4` while preserving `score`, `currentStreak`, and `streakGraceUsed`. Presented via a **delayed loss-board preview with a dismissible bottom card** (`×` close button to inspect the final board state — resolving Beta Feedback #38). |

> **`[PROPOSED FOR USER APPROVAL — PROP-08a]` Ice HP Asymmetry Resolution:**
> Confirm `applyAbilityBomb` piercing `2`-HP `ice` (`ice -> empty` in **1 hit**) as **intentional tactical utility** justifying its `100🏆` price point, while line clears and board-triggered `bomb` specials thaw `ice` from `iceHp: 2` to `iceHp: 1` (`filled: true`). To eliminate player confusion, Phase 3 rendering **must** display a distinct **cracked-ice (`iceHp: 1`) visual state** on thawed tiles (differentiating them clearly from unthawed `iceHp: 2` tiles and normal blocks).

### 5. Meta Potions (`POTION_CATALOG`)

| Potion ID | Rarity | Duration | Trophy Mult | Score Mult | Instant Effect | Theme Colors | Mode Scope & Rules |
|---|---|---:|---:|---:|---|---|---|
| `trophy_boost_20` | `rare` | `30m` (`1,800,000ms`) | `1.20×` | `1.00×` | — | `#38bdf8` / `#0ea5e9` | Classic, Adventure, VS (`max` with other trophy potions; non-stacking) |
| `trophy_boost_50` | `legendary` | `20m` (`1,200,000ms`) | `1.50×` | `1.00×` | — | `#facc15` / `#f59e0b` | Classic, Adventure, VS (`max` overrides `1.20×`, never `1.20 × 1.50`) |
| `score_surge_25` | `epic` | `30m` (`1,800,000ms`) | `1.00×` | `1.25×` | — | `#34d399` / `#10b981` | **Aligned with `PROP-10c`:** Must NEVER write into ranked `bestClassicScore` (stored separately as optional `personalBoostedClassicBest` display); **banned in VS** and **excluded** from Ranked Classic / Weekly / Global / Daily Tournament leaderboards and `calculateClassicTrophies` |
| `lucky_charm` | `epic` | `0m` (Instant) | `1.00×` | `1.00×` | `+1 bomb`, `+1 rotate`, `+1 reroll` | **`PROP-08d` [PROPOSED]:** `#fb923c` / `#38bdf8` *(replacing legacy `#c084fc` / `#a855f7`)* | Inventory consumable (`205🏆` equivalent ability value); aligns with Art Bible Royal Craft zero-purple discipline |

- **Non-Stacking & Clock-Tamper Clamp**:
  - `getActiveTrophyMultiplier` and `getActiveScoreMultiplier` take `max(...)` across active buffs (never multiplicative or additive stacking).
  - Re-activating the same duration potion refreshes `expiresAt = now + durationMs` (does not sum remaining duration).
  - `getPotionRemainingMs` clamps `expiresAt - now` to `[0, potion.durationMs]`, preventing backward device clock manipulation from extending buff lifetimes.

### 6. Special Interaction Matrix

| Trigger / Action | Hits Normal Cell | Hits `bomb` Cell | Hits `prism` Cell | Hits `ice` (`iceHp=2`) | Hits Thawed `ice` (`iceHp=1`) | Hits `gold_cup` Cell |
|---|---|---|---|---|---|---|
| **Line Clear (`row`/`col`)** | Clears (`filled=false`) | Detonates `3×3` AoE (`+140` base) | Chains up to `2` same-color cells (`+110` base) | Thaws to `iceHp=1`, `filled=true`, `iceBroken+1` | Clears (`filled=false`) | Clears + awards `+2🏆` (`PROP-01` cap `<=60`) |
| **Board `bomb` `3×3` Blast** | Clears (`filled=false`) | Clears only (**no** chain detonation) | Clears only (**no** prism chain) | Thaws to `iceHp=1`, `filled=true`, `iceBroken+1` | Clears (`filled=false`) | Clears + awards `+2🏆` (`PROP-01` cap `<=60`) |
| **Board `prism` Color Chain** | Clears (`filled=false`) | Clears only (**no** bomb detonation) | Clears only (**no** recursive chain) | Thaws to `iceHp=1`, `filled=true`, `iceBroken+1` | Clears (`filled=false`) | Clears + awards `+2🏆` (`PROP-01` cap `<=60`) |
| **Active `applyAbilityBomb`** | Clears (`filled=false`) | Clears only (no points/chain) | Clears only (no points/chain) | **1-Hit Pierce (`PROP-08a`):** clears (`filled=false`), `iceBroken+1` | Clears (`filled=false`) | Clears + awards `+2🏆` (`PROP-01` cap `<=60`) |
| **`applyRoyalShockRevive`** *(Center `4×4`)* | Clears (`filled=false`) | Clears only | Clears only | *(Classic only — no `ice` present)* | *(Classic only)* | Clears only (non-scoring board rescue) |

### 7. Feedback Loop Analysis

| Loop | Type | Mechanism | Gameplay Effect | Dampening / Control Lever |
|---|---|---|---|---|
| **Streak -> Gold Fever -> Trophy/Survival Loop** | Positive (Intentional, Bounded) | Reaching `streak >= 4` spawns `gold_cup` for 3 trays (`+2🏆`/clear) while `streak >= 6` triggers Fever placement bonuses (`+30%..+150%`). | Rewards skilled spatial chaining with visceral golden feedback and faster cosmetic progression. | `PROP-01` caps `gold_cup` at `60🏆/run`; `calculateClassicTrophies` caps base run trophies at `25🏆`. |
| **Quadratic Line + Streak Multiplier Escalation** | Positive (Dampened at `12.00×`) | Multi-line clears (`100*L^2`) + `+2` streak jumps compound into `M_streak(s)`. | Drives exhilarating mid-run score acceleration (`1.00× -> 12.00×`). | Hard ceiling at `12.00×` (`s >= 15`, reduced from legacy `30×`) prevents infinite late-game exponential divergence (`puzzleSim` P95 score reduced `-13.0%`). |
| **Board Density -> Line Clear Pressure -> Ability Sink** | Negative (Self-Regulating) | As board occupancy rises, setting up cross-clears becomes riskier, forcing players either to spend `graceUsed` moves safely or spend earned trophies on `rotate`/`reroll`/`bomb`. | Creates natural tension between greed (holding for `+2` cross-clears) and survival, giving trophies meaningful gameplay sink value. | `S_3` 3-piece wave solvability (`core-puzzle-and-pieces.md`) ensures losses stem from packing choices, never rigged trays. |

---

## Formulas

### Formula 1: Streak Gain & Grace Window State Machine (`calculateMoveScore`)

**Named Expression:**
$$g_{\text{next}} = \begin{cases} 0 & \text{if } L \ge 1 \\ g_{\text{cur}} + 1 & \text{if } L = 0 \land s_{\text{cur}} > 0 \land g_{\text{cur}} < G_{\max} \\ 0 & \text{otherwise} \end{cases}$$

$$s_{\text{next}} = \begin{cases} s_{\text{cur}} + 2 & \text{if } L \ge 3 \lor (L \ge 2 \land I_{\text{cross}} = 1) \\ s_{\text{cur}} + 1 & \text{if } L \in \{1, 2\} \land \neg(L = 2 \land I_{\text{cross}} = 1) \\ s_{\text{cur}} & \text{if } L = 0 \land s_{\text{cur}} > 0 \land g_{\text{cur}} < G_{\max} \\ 0 & \text{otherwise} \end{cases}$$

$$I_{\text{broken}} = \mathbb{I}\left(L = 0 \land g_{\text{cur}} \ge G_{\max} \land s_{\text{cur}} \ge 2\right)$$

**Variable Table:**

| Symbol | Type | Range | Description |
|---|---|---|---|
| $G_{\max}$ | int | `2` | `COMBO_GRACE_MOVES` constant (`src/engine/scoring.ts:61`) |
| $L$ | int | $[0, 10]$ | Total full rows + full columns cleared on this placement |
| $I_{\text{cross}}$ | int | $\{0, 1\}$ | `1` if `clearedRows.length > 0 && clearedCols.length > 0`, else `0` |
| $s_{\text{cur}}, s_{\text{next}}$ | int | $[0, \infty)$ | Streak counter before and after resolving the move |
| $g_{\text{cur}}, g_{\text{next}}$ | int | $[0, 2]$ | Consecutive non-clearing moves consumed in current grace window |
| $I_{\text{broken}}$ | int | $\{0, 1\}$ | `streakBroken` flag emitted to HUD/audio on grace exhaustion |

**Output Range:** $g_{\text{next}} \in \{0, 1, 2\}$; $s_{\text{next}} \in [0, \infty)$ (non-negative integer); $I_{\text{broken}} \in \{0, 1\}$. Preserves streak for up to 2 non-clearing moves and resets cleanly on the 3rd.

**Worked Example:**
Given $s_{\text{cur}} = 5$, $g_{\text{cur}} = 1$, and a placement clearing $L = 0$ lines:
- Since $g_{\text{cur}} = 1 < 2$, $g_{\text{next}} = 1 + 1 = \mathbf{2}$, $s_{\text{next}} = \mathbf{5}$, $I_{\text{broken}} = \mathbf{0}$.
- If the *next* move also clears $L = 0$ lines ($g_{\text{cur}} = 2 \not< 2$): $g_{\text{next}} = \mathbf{0}$, $s_{\text{next}} = \mathbf{0}$, and $I_{\text{broken}} = \mathbb{I}(5 \ge 2) = \mathbf{1}$.

---

### Formula 2: Progressive Streak Multiplier Curve (`getStreakMultiplier`)

**Named Expression:**
$$M_{\text{streak}}(s) = \begin{cases} 1.00 & \text{if } s \le 1 \\ \min\left(12.00,\; \text{round}_2\left(1 + 0.35(s - 1) + 0.04(s - 1)(s - 2)\right)\right) & \text{if } s > 1 \end{cases}$$

**Variable Table:**

| Symbol | Type | Range | Description |
|---|---|---|---|
| $s$ | int | $[0, \infty)$ | Clamped integer streak (`Math.max(0, Math.floor(streak))`, evaluated at $s_{\text{next}}$) |
| $\text{round}_2$ | function | $\mathbb{R} \to \mathbb{R}$ | Two-decimal rounding (`Number(raw.toFixed(2))`) |
| $M_{\text{streak}}(s)$ | float | $[1.00, 12.00]$ | Active streak multiplier applied to clear, cross, and all-clear scoring |

**Output Range:** Clamped strictly to $[1.00, 12.00]$. Early streaks (`1..3`) yield `1.00×`, `1.35×`, `1.78×` for tight 1v1 VS pacing; `s = 14` yields `11.79×`; and `s >= 15` (`13.18` raw) saturates at the **`12.00×`** cap (reduced from legacy `30×`). *(Simulation validation `task-4544` `puzzleSim`: `92.80%` of Classic runs reach the `12×` cap with `P95 max streak = 33`; `74.00%` of Bomb Rain runs reach cap.)*

**Worked Example:**
- $s = 3$: $1 + 0.35(2) + 0.04(2)(1) = 1 + 0.70 + 0.08 = \mathbf{1.78}$.
- $s = 14$: $1 + 0.35(13) + 0.04(13)(12) = 1 + 4.55 + 6.24 = \mathbf{11.79}$.
- $s = 15$: $1 + 0.35(14) + 0.04(14)(13) = 13.18 \to \min(12.00, 13.18) = \mathbf{12.00}$.

---

### Formula 3: Move Score Composition (`calculateMoveScore`)

**Named Expression:**
$$B_{\text{place}} = 10 \cdot c_{\text{placed}}$$

If $L = 0$ (non-clearing placement):
$$S_{\text{fever}} = \begin{cases} \text{round}\left(B_{\text{place}} \cdot \min\left(1.5,\; 0.15(s_{\text{cur}} - 4)\right)\right) & \text{if } s_{\text{cur}} \ge 6 \land g_{\text{cur}} < 2 \\ 0 & \text{otherwise} \end{cases}$$
$$S_{\text{move}} = B_{\text{place}} + S_{\text{fever}}$$

If $L \ge 1$ (clearing placement, with $M_s = M_{\text{streak}}(s_{\text{next}})$):
$$S_{\text{base\_clear}} = 100 L^2 + 120 I_{\text{cross}}$$
$$S_{\text{line\_total}} = \text{round}\left(S_{\text{base\_clear}} \cdot M_s\right), \qquad S_{\text{combo}} = S_{\text{line\_total}} - S_{\text{base\_clear}}$$
$$B_{\text{spec}} = 140 n_{\text{bomb}} + 110 n_{\text{prism}}$$
$$S_{\text{spec}} = \begin{cases} \text{round}\left(B_{\text{spec}} \cdot \left(1 + 0.45(M_s - 1)\right)\right) & \text{if } s_{\text{next}} \ge 2 \\ B_{\text{spec}} & \text{if } s_{\text{next}} < 2 \end{cases}$$
$$S_{\text{allclear}} = I_{\text{all}} \cdot \text{round}\left(600 \cdot \max\left(1,\; 0.7 \cdot M_s\right)\right)$$
$$S_{\text{move}} = B_{\text{place}} + S_{\text{base\_clear}} + S_{\text{combo}} + S_{\text{spec}} + S_{\text{allclear}}$$

**Variable Table:**

| Symbol | Type | Range | Description |
|---|---|---|---|
| $c_{\text{placed}}$ | int | $[1, 9]$ | Cell count of placed polyomino (`dot` = 1, `sq3` = 9) |
| $L$ | int | $[0, 10]$ | Number of cleared rows + columns on current move |
| $I_{\text{cross}}$ | int | $\{0, 1\}$ | `1` when at least 1 row and 1 column clear together, else `0` |
| $n_{\text{bomb}}, n_{\text{prism}}$ | int | $[0, 64]$ | Count of `bombExplosions` and `prismChains` triggered on this move |
| $I_{\text{all}}$ | int | $\{0, 1\}$ | `1` if `L >= 1` leaves `0` filled cells on the `8×8` board, else `0` |
| $S_{\text{fever}}$ | int | $[0, 135]$ | Fever placement bonus (`+30%` at $s=6$ up to `+150%` at $s \ge 14$, max `1.5 * 90 = 135`) |
| $S_{\text{move}}$ | int | $[10, \infty)$ | Total integer points awarded for the move (before `score_surge_25` end-of-run display) |

**Output Range:** Bounded below at `10` (1-cell non-clear); unbounded above. Quadratic `100 L^2` rewards multi-line clears (`100 -> 400 -> 900 -> 1600 -> 2500`), while `0.45` special damping keeps `bomb`/`prism` cascades auxiliary rather than eclipsing line geometry.

**Worked Example:**
1. **Cross-Clear + Bomb + All-Clear at $s_{\text{cur}} = 14$:** $c_{\text{placed}} = 5$, $L = 2$, $I_{\text{cross}} = 1$, $n_{\text{bomb}} = 1$, $n_{\text{prism}} = 0$, $I_{\text{all}} = 1$:
   - $s_{\text{next}} = 14 + 2 = 16 \implies M_s = \mathbf{12.00}$
   - $B_{\text{place}} = 10 \cdot 5 = \mathbf{50}$
   - $S_{\text{base\_clear}} = 100(4) + 120 = 520 \implies S_{\text{line\_total}} = \text{round}(520 \cdot 12.00) = \mathbf{6,240}$ ($S_{\text{combo}} = 5,720$)
   - $S_{\text{spec}} = \text{round}(140 \cdot (1 + 0.45 \cdot 11)) = \text{round}(140 \cdot 5.95) = \mathbf{833}$
   - $S_{\text{allclear}} = \text{round}(600 \cdot \max(1, 0.7 \cdot 12.00)) = \text{round}(600 \cdot 8.4) = \mathbf{5,040}$
   - $S_{\text{move}} = 50 + 6,240 + 833 + 5,040 = \mathbf{12,163\text{ pts}}$.
2. **Fever Placement during Grace:** $c_{\text{placed}} = 4$, $L = 0$, $s_{\text{cur}} = 10$, $g_{\text{cur}} = 1$:
   - $B_{\text{place}} = 40$, Fever mult $= \min(1.5, 0.15(10 - 4)) = 0.90$
   - $S_{\text{fever}} = \text{round}(40 \cdot 0.90) = 36 \implies S_{\text{move}} = 40 + 36 = \mathbf{76\text{ pts}}$.

---

### Formula 4: Special Attachment & Gold Fever `gold_cup` Cap (`generateTray`, `PROP-01`)

**Named Expression:**
$$P(\text{gold\_cup on slot } i) = \begin{cases} \frac{1}{3} & \text{if } I_{\text{goldFever}} = 1 \land T_{\text{gold\_run}} < 60 \land |c_i| \ge 1 \\ 0 & \text{otherwise} \end{cases}$$

$$P(\text{bomb} \mid \neg\text{gold\_cup}, |c_i| \ge 2) = I_{\text{spec}} \cdot p_{\text{spec}} \cdot p_{\text{bomb}}$$
$$P(\text{prism} \mid \neg\text{gold\_cup}, |c_i| \ge 2) = I_{\text{spec}} \cdot p_{\text{spec}} \cdot (1 - p_{\text{bomb}})$$

$$T_{\text{gold\_award}}(\Delta n_{\text{gold}}, T_{\text{gold\_run}}) = \min\left(2 \cdot \Delta n_{\text{gold}},\; \max\left(0,\; 60 - T_{\text{gold\_run}}\right)\right) \quad \text{[PROP-01]}$$

**Variable Table:**

| Symbol | Type | Range | Description |
|---|---|---|---|
| $I_{\text{goldFever}}$ | int | $\{0, 1\}$ | `1` if `goldFeverTurns > 0` (activated for 3 trays whenever `newStreak >= 4 && L > 0` in non-VS/non-trial) |
| $T_{\text{gold\_run}}$ | int | $[0, 60]$ | Cumulative `gold_cup` trophies already earned in the current run |
| $\Delta n_{\text{gold}}$ | int | $[0, 3]$ | Count of `gold_cup` cells cleared in the current move or `applyAbilityBomb` |
| $|c_i|$ | int | $[1, 9]$ | Cell count of piece in tray slot $i \in \{0, 1, 2\}$ |
| $I_{\text{spec}}$ | int | $\{0, 1\}$ | `1` if `allowSpecials` is enabled (Classic standard: `score >= 600`; Adventure: `true`; VS: `false`) |
| $p_{\text{spec}}$ | float | $\{0.12, 0.18, 0.28, 0.48\}$ | `specialChance`: `0.12` (Classic), `0.18` (Adventure), `0.28` (`sprint_60`), `0.48` (`bomb_rain`) |
| $p_{\text{bomb}}$ | float | $\{0.55, 0.65, 0.88\}$ | `bombBias`: `0.55` (Standard), `0.65` (`sprint_60`), `0.88` (`bomb_rain`) |

**Output Range:** Spawn probabilities bounded in $[0, 1]$ (exactly 1 tray slot receives `gold_cup` when Gold Fever is active and under cap; `bomb`/`prism` never attach to `1`-cell `dot`). Per-run `gold_cup` payout $T_{\text{gold\_run}} \in [0, 60]$ under `PROP-01`.

**Worked Example:**
In standard Classic (`p_spec = 0.12`, `p_bomb = 0.55`, `score = 1,200`) with `T_gold_run = 58` and Gold Fever active:
- One random tray slot receives `gold_cup` (`33.3%` per slot). Non-gold slots with `|c| >= 2` roll `0.12 * 0.55 = 6.6%` `bomb` and `0.12 * 0.45 = 5.4%` `prism`.
- If the player clears `2` `gold_cup` tiles on one move ($\Delta n_{\text{gold}} = 2$):
  $$T_{\text{gold\_award}} = \min(4,\; \max(0,\; 60 - 58)) = \min(4, 2) = \mathbf{2\text{🏆}}, \quad T_{\text{gold\_run\_next}} = \mathbf{60\text{🏆}}.$$

---

### Formula 5: Classic Trophy Conversion & Potion Buff Evaluation (`calculateClassicTrophies`, `potions.ts`)

**Named Expression:**
$$T_{\text{classic}}(S) = \begin{cases} 0 & \text{if } S < 500 \\ \min\left(25,\; \left\lfloor \frac{S}{400} \right\rfloor\right) & \text{if } S \ge 500 \end{cases}$$

$$M_{\text{potion\_trophy}}(P, t) = \max\left(\{1.0\} \cup \{p.\text{trophyMultiplier} \mid p \in \text{ActiveBuffs}(P, t)\}\right)$$
$$t_{\text{rem}}(e, d, t) = \min\left(d,\; \max\left(0,\; e - t\right)\right)$$
$$T_{\text{classic\_payout}} = \text{round}\left(T_{\text{classic}}(S) \cdot M_{\text{potion\_trophy}}(P, t)\right) + T_{\text{gold\_run}}$$

**Variable Table:**

| Symbol | Type | Range | Description |
|---|---|---|---|
| $S$ | int | $[0, \infty)$ | Final unboosted Classic run score |
| $T_{\text{classic}}(S)$ | int | $[0, 25]$ | Base Classic end-of-run trophies (`25🏆` reached at `S >= 10,000`) |
| $M_{\text{potion\_trophy}}$ | float | $\{1.0, 1.2, 1.5\}$ | Highest active trophy potion multiplier (non-stacking `max`) |
| $e, d, t$ | int (ms) | $d \in \{1.2\text{M}, 1.8\text{M}\}$ | Stored `expiresAt`, catalog `durationMs`, and current epoch timestamp `now` |
| $t_{\text{rem}}$ | int (ms) | $[0, d]$ | Clamped remaining potion buff duration (blocks backward clock extension) |
| $T_{\text{gold\_run}}$ | int | $[0, 60]$ | Run `gold_cup` trophies (`PROP-01` cap `<= 60`; note `onEarnBonusTrophies` pays live without potion multiplier) |

**Output Range:** Base Classic trophies $T_{\text{classic}}(S) \in [0, 25]$. Combined pre-potion Classic run cap under `PROP-01` is $25 + 60 = \mathbf{85\text{🏆}}$; with `trophy_boost_50` (`1.5×`) active on base `25🏆`, maximum Classic payout is $\text{round}(25 \cdot 1.5) + 60 = 38 + 60 = \mathbf{98\text{🏆}}$.

**Worked Example:**
A player finishes Classic with $S = 11,200$, $T_{\text{gold\_run}} = 14\text{🏆}$, and both `trophy_boost_20` (`1.2×`) and `trophy_boost_50` (`1.5×`) active:
- $T_{\text{classic}}(11200) = \min(25, \lfloor 11200 / 400 \rfloor) = \min(25, 28) = \mathbf{25\text{🏆}}$
- $M_{\text{potion\_trophy}} = \max(1.0, 1.2, 1.5) = \mathbf{1.5}$ (non-stacking)
- Total end payout $= \text{round}(25 \cdot 1.5) = \mathbf{38\text{🏆}}$ (plus $14\text{🏆}$ earned live from `gold_cup` = $\mathbf{52\text{🏆}}$ total).

---

### Formula 6: Active Ability Bomb & Royal Shock Revive Footprint (`applyAbilityBomb`, `applyRoyalShockRevive`)

**Named Expression:**
$$\Omega_{\text{bomb}}(r_0, c_0) = \left\{(r, c) \in [0,7]^2 \;\middle|\; |r - r_0| \le 1 \land |c - c_0| \le 1\right\}$$
$$\Omega_{\text{revive}} = \left\{(r, c) \in [0,7]^2 \;\middle|\; 2 \le r \le 5 \land 2 \le c \le 5\right\}$$

**Variable Table:**

| Symbol | Type | Range | Description |
|---|---|---|---|
| $(r_0, c_0)$ | int pair | $[0, 7] \times [0, 7]$ | Player-selected target center cell for `applyAbilityBomb` |
| $\Omega_{\text{bomb}}$ | coord set | $4 \le |\Omega_{\text{bomb}}| \le 9$ | `3×3` blast zone (`4` on corner, `6` on edge, `9` interior) |
| $\Omega_{\text{revive}}$ | coord set | $|\Omega_{\text{revive}}| = 16$ | Fixed central `4×4` subgrid cleared by `applyRoyalShockRevive` |

**Output Range:** `applyAbilityBomb` empties up to `9` cells (`ice` pierced in 1 hit per `PROP-08a`), returning `iceBroken` (`[0, 9]`) and `goldCubesCleared` (`[0, 9]`). `applyRoyalShockRevive` empties up to `16` cells (`[0, 16]`), keeping `score`, `currentStreak`, and `streakGraceUsed` intact (`1/run` max per `PROP-08c`).

**Worked Example:**
Player targets corner `(0, 0)` with `applyAbilityBomb` where `(0, 0)` has `ice` (`iceHp = 2`), `(0, 1)` has `gold_cup`, and `(1, 1)` is normal `filled`:
- $\Omega_{\text{bomb}}(0, 0) = \{(0,0), (0,1), (1,0), (1,1)\}$ (`4` cells).
- All `3` filled cells become `filled = false`, `iceBroken = 1` (1-hit pierce), `goldCubesCleared = 1` (`+2🏆`).

---

## Edge Cases

- **Grace Window Exhaustion on `currentStreak === 1` vs `>= 2`:** A non-clearing placement after `graceUsed = 2` resets `newStreak = 0` in both cases, but `streakBroken` evaluates to `true` **only** when `currentStreak >= 2` (`scoring.ts:125`), preventing false "Combo Lost!" alerts after a single-line clear.
- **Fever Placement Bonus on Grace-Breaking Move:** On the 3rd consecutive non-clearing move (`graceUsed === 2`), `graceUsed < COMBO_GRACE_MOVES` is `false`, so `feverBonus = 0` — only `basePlacement = 10 * placedCells` is awarded.
- **Adjacent Bombs Inside Another Bomb's `3×3` Blast:** Only bombs directly sitting inside `clearedRows` or `clearedCols` detonate (`board.ts:153-173`). A secondary `bomb` inside a detonating bomb's `3×3` radius (outside cleared lines) is destroyed passively without triggering a second `3×3` blast or extra `140` special bonus.
- **Prism With `< 2` Matching-Color Cells Remaining:** If `0` or `1` filled cells matching `src.colorIndex` remain outside `toStrike`, `prismChains` resolves `0` or `1` targets cleanly without error (`board.ts:187`). When `canTrayWaveBeSolved` invokes `placePieceAndResolve` without `rng`, Prism deterministically picks candidate index `0`.
- **Ice Thawed vs Empty on `All-Clear`:** Because a line clear thaws `iceHp: 2 -> 1` while leaving `filled: true` (`board.ts:209-214`), `hasAnyFilled` remains `true` and `allClear` does **not** trigger on a board that still contains thawed `iceHp: 1` blocks.
- **Symmetric Piece Rotation (`rotate`):** Clicking a `dot`, `sq2`, `sq3`, or already-symmetric orientation (`shapeSig` match) aborts without consuming a `rotate` charge (`PlayArena.tsx:1644-1654`). If rotating the remaining tray pieces causes `!canAnyPieceFit(grid, nextTray)`, deadlock game-over triggers immediately.
- **`reroll` During Gold Fever & Post-Reroll Deadlock:** `reroll` regenerates the active tray (`PlayArena.tsx:1702-1718`). If `goldFeverTurns > 0`, it consumes 1 fever turn to attach `gold_cup`. If the new tray has zero valid placements (impossible in `strictSeeded: false` unless `<1` shape fits on the entire board), `handleDeadlockGameOver` fires immediately.
- **`applyAbilityBomb` Targeting Empty `3×3` Area:** Consumes `1` bomb charge even if `0` cells are cleared (`PlayArena.tsx:1731`); UX must disable or warn if `bomb` targets an empty region, or allow tactical confirmation.
- **Royal Shock Revive (`PROP-08c`) Post-Revive Solvability & Timed Mode:**
  - `classic_revive` is disallowed in `sprint_60` (timed live event) and VS mode (`VS` uses automatic `-100` full-board rescue).
  - Before offering the `classic_revive` prompt on Classic deadlock, simulate `applyRoyalShockRevive(grid)` and verify `canAnyPieceFit(revivedGrid, tray) === true` (if the current tray still cannot fit in the cleared `4×4` center due to outer-ring collisions, refresh the tray via `generateTray` on revive or skip offering a futile revive).
  - If the user taps the dismiss `×` button on the delayed bottom revive/loss card (`Feedback #38`), the modal collapses cleanly so the player can inspect the final `8×8` board, with a bottom reopen/finish pill to conclude the run.
- **`score_surge_25` Leaderboard & Trophy Isolation (`PROP-10c` Alignment):** Current code (`App.tsx:1085-1108`) erroneously writes `Math.round(score * 1.25)` into `profile.bestClassicScore` while submitting raw `score` to the server (causing Feedback #38 `49,751` divergence). Under `PROP-10c`, `score_surge_25` must **never** mutate ranked `bestClassicScore`, `calculateClassicTrophies(score)`, `weeklyBestScore`, `multiplayer.submitClassicScore`, `dailyTournament`, or VS scores/MMR (use an optional separate `personalBoostedClassicBest` display field if retained).
- **`classic_revive` Ranked Leaderboard Isolation (`PROP-08c` / Pillar 3):** When a player activates `classic_revive` (`applyRoyalShockRevive`), the score eligible for Weekly/Global/Daily Tournament Leaderboard submission is **frozen at the pre-revive score**; post-revive continuation counts only for personal session play, Daily Quests, and Kubo Pass XP.
- **Clock Tampering on Potions:** If the system clock is moved backward after activating a `20m` or `30m` potion, `getPotionRemainingMs` clamps `expiresAt - now` to `potion.durationMs`, and `syncPotionsState` re-clamps stored `expiresAt <= now + durationMs`.

---

## Dependencies

- **Depends On:** `core-puzzle-and-pieces.md`
- **Depended On By:** `vs-mmr-leagues.md`, `adventure-20-levels.md`, `daily-quests-streak.md`, `kubo-pass.md`, `lucky-wheel.md`, `piggy-bank.md`, `store-iap.md`, `rewarded-ads.md`, `clubs-leaderboard.md`

---

## Tuning Knobs

| Knob / Constant | Source File | Current Value | Safe Range | Gameplay Impact & Failure Mode |
|---|---|---|---|---|
| `COMBO_GRACE_MOVES` | `src/engine/scoring.ts` | `2` | `1 – 3` | `< 2` breaks combo rhythm on large pieces; `>= 3` trivializes permanent `12.00×` Fever |
| Streak Multiplier Cap | `src/engine/scoring.ts` | `12.00` (`s >= 15`) | `8.0 – 16.0` | `< 8` flattens high-skill Classic expression; `> 16` (legacy `30×`) recreates runaway score inflation |
| Streak Curve Slope (`0.35`, `0.04`) | `src/engine/scoring.ts` | `0.35` / `0.04` | `0.25–0.45` / `0.02–0.06` | Controls early 1v1 VS sprint parity (`1.00× -> 1.78×`) vs mid-run Classic surge |
| Fever Placement Cap & Start | `src/engine/scoring.ts` | `s >= 6`, `+30%..+150%` | `s >= 5..8`, `1.0–2.0` | Keeps grace turns rewarding without overtaking line-clear incentives |
| Cross-Clear / All-Clear Base | `src/engine/scoring.ts` | `+120` / `600 * max(1, 0.7*M_s)` | `80–200` / `400–800` | Encourages intersecting row+col setups and risk-taking board wipes |
| Special Base & Scaling (`bomb` / `prism`) | `src/engine/scoring.ts` | `140` / `110`, `0.45` scale | `80–180`, `0.25–0.65` | Prevents special RNG spawns from overshadowing multi-line geometry |
| `calculateClassicTrophies` Divisor / Cap | `src/engine/scoring.ts` | `floor(S / 400)`, cap `25` | `300–500`, cap `20–35` | Reaches `25🏆` at `10,000` pts; caps base Classic trophy velocity |
| `gold_cup` Value & Run Cap (`PROP-01`) | `PlayArena.tsx` | `+2🏆`/cube, **`<= 60🏆/run`** | `+1..+3🏆`, `40–80🏆` | Prevents infinite endless runs from farming unbounded trophies (`<= 85🏆` total pre-potion) |
| `ABILITY_CATALOG` Prices *(Owned by `store-iap.md`)* | `src/systems/economy.ts` | `35` / `70` / `100🏆` | See `store-iap.md` | Cross-referenced from `store-iap.md` (authoritative price owner) |
| Potion Multipliers & Durations | `src/systems/potions.ts` | `1.2×` (`30m`), `1.5×` (`20m`), `1.25×` (`30m`) | `1.15–1.5×`, `15–45m` | High-value Lucky Wheel / Pass rewards; `max`-only rule prevents stacking exploits |

---

## Acceptance Criteria

1. **GIVEN** a player at `currentStreak = 14` clearing `2` crossing lines (`L = 2, isCrossClear = true`) containing `1` `bomb` and leaving `0` filled cells (`allClear = true`), **WHEN** `calculateMoveScore` executes, **THEN** `newStreak` becomes `16`, `getStreakMultiplier(16)` clamps to `12.00`, `specialBonus` equals `round(140 * (1 + 0.45 * 11)) = 833`, and `allClearBonus` equals `round(600 * 0.7 * 12) = 5040`.
2. **GIVEN** a player at `currentStreak = 6` and `streakGraceUsed = 0`, **WHEN** the player makes 2 consecutive non-clearing placements followed by a 3rd non-clearing placement, **THEN** moves 1 and 2 retain `newStreak = 6` with `+30%` Fever placement bonus, and move 3 resets `newStreak = 0` with `streakBroken = true` and `0` Fever bonus.
3. **GIVEN** Classic runs finishing at scores `499`, `3,500`, and `15,000`, **WHEN** `calculateClassicTrophies` runs, **THEN** base trophies evaluate to `0`, `8`, and `25` respectively; under **`PROP-01`**, clearing `35` `gold_cup` tiles in one run awards `60🏆` max (`<= 85🏆` total pre-potion).
4. **GIVEN** an `ice` cell with `iceHp = 2`, **WHEN** struck once by a line clear (`placePieceAndResolve`), **THEN** `iceBroken` increments by `1`, the cell remains `filled: true` with `iceHp = 1` and distinct cracked-ice visuals (`PROP-08a`), whereas `applyAbilityBomb` clears the `ice` cell to `filled: false` in `1` hit.
5. **GIVEN** a player with both `trophy_boost_20` (`1.2×`) and `trophy_boost_50` (`1.5×`) active, **WHEN** `getActiveTrophyMultiplier` is queried or the system clock is rolled backward by `60` minutes, **THEN** the multiplier returns `1.5` (non-stacking `max`) and `getPotionRemainingMs` clamps strictly to `<= 20 * 60_000` ms.
6. **GIVEN** a `score_surge_25` (`1.25×`) potion active during a Classic run, **WHEN** the run finishes, **THEN** `multiplayer.submitClassicScore`, `weeklyBestScore`, and `calculateClassicTrophies` consume the unboosted `score`, and VS matches ignore `score_surge_25` completely.
7. **GIVEN** a Classic deadlock occurs when `classic_revive` has not been used in that run and `watchedToday < 3` (`PROP-08c`), **WHEN** the delayed loss-board preview appears, **THEN** the player can dismiss the bottom card via `×` to inspect the board or watch the rewarded ad to execute `applyRoyalShockRevive` (`r=2..5, c=2..5` cleared, `score` and `currentStreak` preserved).
8. **GIVEN** `lucky_charm` is rendered in UI or Lucky Wheel (`PROP-08d`), **WHEN** `POTION_CATALOG` is inspected, **THEN** `lucky_charm` uses Royal Craft Forge Orange/Cobalt (`#fb923c` / `#38bdf8`) with zero legacy `#a855f7` / `#c084fc` purple, and `'hold'` is absent from Phase 3 `AbilityType` (`PROP-08b`).
