# Core Systems GDD (Reverse-Documented)

**Status**: Designed
**Owner**: Systems Designer
**Source**: `src/engine/` (`types.ts`, `board.ts`, `pieces.ts`, `scoring.ts`, `rng.ts`), `src/systems/` (`levels.ts`, `vsModes.ts`, `vsBot.ts`, `economy.ts`, `kuboPass.ts`, `luckyWheel.ts`, `piggyBank.ts`, `potions.ts`, `rewardedAds.ts`), `server/matchmaker.ts`, `src/ui/` (`PlayArena.tsx`, `App.tsx`)
**Baseline Rule**: Reverse-documented strictly from verified current implementation ("code is truth").

---

## Overview

KuboClash is an `8x8` block-placement puzzle game built around deterministic tray generation (`S_3` 3-piece wave solvability), escalating combo streaks protected by a 2-move grace window (`COMBO_GRACE_MOVES = 2`), special utility blocks (`bomb`, `prism`, `ice`, `gold_cup`), tactical abilities (`rotate`, `reroll`, `bomb`), and three playable modes (**Classic**, **Adventure 20 Levels**, **VS Arena**) connected to a shared **Trophy** (`🏆`) meta-economy.

Core systems documented in this specification:
- **Core Puzzle (`src/engine/board.ts`, `types.ts`)**: `8x8` grid rules, line clearing, special block resolution, ice HP mechanics, and board serialization.
- **Piece Generator (`src/engine/pieces.ts`, `rng.ts`)**: Mulberry32 deterministic PRNG, 29-shape weighted catalog (`198` total weight), opener/large-piece pacing filters, Gold Fever overrides, and `S_3` solvability guard.
- **Scoring & Streak (`src/engine/scoring.ts`)**: Quadratic line clear rewards, cross-clear bonuses, `12x` capped streak curve, grace-window Fever placement bonuses, All-Clear rewards, and Classic trophy conversion.
- **Special Blocks & Powerups (`board.ts`, `economy.ts`, `potions.ts`)**: In-board special blocks, active abilities, and non-stacking duration potions.
- **VS & MMR/Leagues (`vsModes.ts`, `vsBot.ts`, `scoring.ts`, `server/matchmaker.ts`, `PlayArena.tsx`)**: 4 Arena tiers, 8 Leagues (`0..4200` MMR), WebSocket queue + `3.5s` bot fallback, speed/effort MMR formulas, seasonal soft reset, and server anti-cheat caps.
- **Adventure 20 Levels (`levels.ts`, `App.tsx`)**: 3-world 20-level campaign, `maxMoves` tactical constraints, star thresholds, 4 Star Chests, and anti-farm replay payouts.

---

## Player Fantasy

Players experience rhythmic spatial mastery: setting up multi-line cross-clears on an `8x8` board to ignite a glowing Fever streak, rescuing cramped boards through clever piece sequencing (`S_3`-fair waves and earned tactical abilities), and racing rivals in sub-minute VS sprints or structured Adventure puzzles where every clean wave translates into trophies, league climb, and collection prestige.

---

## Detailed Design

### Core Rules

#### 1. Core Puzzle (`src/engine/board.ts`, `src/engine/types.ts`)
- **Board Geometry**: Fixed `8x8` matrix (`GRID_SIZE = 8`, 64 cells). Each cell tracks `{ filled, color, special, iceHp }`.
- **Placement Legality**: A piece (`cells` coordinate offsets) can be placed at `(r, c)` iff every offset cell lies within `[0, 7] x [0, 7]` and targets a cell with `filled === false`.
- **Line Resolution (`placePieceAndResolve`)**:
  1. Write piece cells onto grid (`filled: true`, piece `color` & `special`, or `iceHp: 2` when appropriate).
  2. Identify all complete rows (8/8 `filled`) and complete columns (8/8 `filled`). Cross-clear occurs when at least 1 row AND at least 1 column complete simultaneously (`isCrossClear`).
  3. Build `toStrike` set from all cells in cleared rows/columns.
  4. **Special Trigger Expansion**:
     - Every `bomb` cell inside `toStrike` expands `toStrike` to include all cells in its `3x3` neighborhood (`dr in [-1..1], dc in [-1..1]`). Bombs inside another bomb's blast do **not** chain-detonate.
     - Every `prism` cell inside `toStrike` strikes up to `2` additional `filled` cells matching its color outside the current `toStrike` set (chosen via `rng.nextInt(candidates.length)`, or deterministic index `0` when `rng` is omitted).
  5. **Cell Damage / Clear Resolution**:
     - If a struck cell is `special === 'ice'` with `iceHp > 1` (`2` HP): it **thaws** to `{ filled: true, special: 'none', iceHp: 1 }` and remains filled (`iceBroken += 1`).
     - Otherwise, the cell clears to `{ filled: false, special: 'none', iceHp: 0 }`.
  6. **All-Clear Check**: `allClear = true` iff lines cleared `>= 1` and zero cells on the post-resolution `8x8` board remain `filled`.
- **Ability Bomb (`applyAbilityBomb`)**: Targets a `3x3` zone directly; destroys struck cells (`filled: false`) including `ice` in **1 hit** (`iceBroken += 1`).
- **Royal Shock Revive (`applyRoyalShockRevive`)**: Defined in `src/engine/board.ts` to clear the central `4x4` subgrid (`r = 2..5, c = 2..5`); mapped conceptually to `classic_revive` in `rewardedAds.ts`, currently **unwired** in `PlayArena.tsx`.
- **Board Wire Serialization**: `encodeMiniBoard` / `decodeMiniBoard` compactly serialize board state for VS opponent preview rendering.

#### 2. Piece Generator (`src/engine/pieces.ts`, `src/engine/rng.ts`)
- **Deterministic PRNG**: Uses Mulberry32 (`createRng(seed)` and `hashStringToSeed`) for reproducible trays across seeded Adventure levels, Daily Quests/Tournaments, and mirrored VS rounds.
- **Shape Catalog (`SHAPE_CATALOG`)**: 29 polyominoes totaling weight **`198`**:
  - **1-cell** (`weight = 6`, `3.03%`): `dot` (6).
  - **2-cell** (`weight = 20`, `10.10%`): `h2` (10), `v2` (10).
  - **3-cell** (`weight = 56`, `28.28%`): `h3` (12), `v3` (12), `c3_tl` (8), `c3_tr` (8), `c3_bl` (8), `c3_br` (8).
  - **4-cell** (`weight = 88`, `44.44%`): `h4` (8), `v4` (8), `sq2` (12), `l4_a/b/c/d` (6 each = 24), `t_down` (7), `t_up` (7), `t_right` (6), `t_left` (6), `s_h` (5), `z_h` (5).
  - **5+ cell ("large")** (`weight = 28`, `14.14%`): `h5` (4), `v5` (4), `rect2x3` (5), `rect3x2` (5), `sq3` (9 cells, 4), `big_l1` (3), `big_l2` (3).
  - **Compact Pool (`cells <= 3`)**: Total weight `82 / 198` (`41.41%`).
- **Wave Generation Guards (`generateTray`)**: Deals 3 pieces (`tray[0..2]`):
  - **`strictSeeded: true` (VS / Live Events)**: Bypasses opener, large-piece, and `S_3` guards to enforce identical piece parity from a shared seed.
  - **Standard Mode (`strictSeeded: false`, Classic / Adventure)**:
    1. *Opener Rule*: When board `occupancy < 0.32` and at least 4 medium (`3..5`-cell) openers fit, Slot 0 is forced from `3..5`-cell shapes. (Note: a stale code comment mentions a `>= 0.45` crowded-board slot-1/2 small-piece guarantee not implemented in current Slot 1–2 logic.)
    2. *Large-Piece Throttle*: Once `largeCount >= 1` (`5+`-cell piece drawn), remaining slots in the wave are restricted to `<= 4` cells.
    3. *`S_3` Wave Solvability Guard*: Calls `canTrayWaveBeSolved(grid, tray, 250)` (DFS across all permutations/placements of the 3 pieces up to `maxStates = 250` visited states). If unsolvable, retries **`tray[2]` only** against up to `3` random `<= 3`-cell shapes followed by `dot` (`SHAPE_CATALOG[0]`), keeping the first candidate passing `canTrayWaveBeSolved`.
- **Special Attachments**: When `allowSpecials === true`, pieces with `>= 2` cells roll `specialChance = 0.14` (`bombBias = 0.55` -> `7.7%` Bomb, `6.3%` Prism). During Gold Fever, `rng.nextInt(3)` forces one tray slot to carry `gold_cup`.

#### 3. Scoring, Streak & Classic Trophy Rules (`src/engine/scoring.ts`)
- **Grace Window**: `COMBO_GRACE_MOVES = 2`. Up to 2 consecutive non-clearing placements preserve `currentStreak`; a **3rd** consecutive non-clearing placement (`graceUsed + 1 >= 3`) resets `newStreak = 0` (`streakBroken = currentStreak >= 2`).
- **Streak Gain**: Clearing `1` line (or `2` parallel lines) increments streak by `+1`; clearing `>= 3` lines OR `>= 2` lines with `isCrossClear` increments streak by `+2`.
- **Streak Multiplier**: Scales non-linearly from `1.00x` (`s <= 1`) up to a hard cap of **`12.00x`** reached at `s >= 15`.
- **Fever Placement Bonus**: Inside the grace window (`L = 0`, `graceUsed < 3`), players with `currentStreak >= 6` earn bonus placement points (`+30%` at streak 6 up to `+150%` at streak 14+).
- **Classic Trophy Cap**: Classic runs award `0` trophies below `500` points, then `floor(score / 400)` capped at **`25` trophies** (`10,000+` points), before active trophy potions or Piggy Bank side-accrual.

#### 4. Special Blocks, Active Abilities & Potions
- **Active Abilities (`ABILITY_CATALOG`)**:
  - `rotate` (`35🏆`): Rotates a tray piece clockwise by 90° (`rotatePiece90`).
  - `reroll` (`70🏆`): Regenerates unused tray slots.
  - `bomb` (`100🏆`): Activates `applyAbilityBomb` `3x3` board clear (1-hit ice clear).
  - `hold`: Exists in `AbilityType` (`types.ts`) and `PlayerProfile.abilities` (`economy.ts`), unused in shop catalog and gameplay UI.
- **Potions (`potions.ts`)**: `trophy_boost_20` (+20% trophies), `trophy_boost_50` (+50% trophies), `score_surge_25` (+25% score), `lucky_charm`. Active potions apply **max-not-stacked** multipliers within a duration clamp.

#### 5. VS Mode, Matchmaking, Bots & Leagues (`vsModes.ts`, `vsBot.ts`, `scoring.ts`, `server/matchmaker.ts`, `PlayArena.tsx`)
- **Arena & League Structure**: 4 `VS_ARENA_TIERS` and 8 `LEAGUE_TIERS` (`0..4200` MMR).
- **Room Modes**:
  - `ranked`: Full trophy reward (`1.0x`), full MMR delta (`mmrDelta`), live queue pairing with client bot fallback.
  - `public_room`: `0.5x` trophy scale, `0` MMR change.
  - `private_room`: `0.4x` trophy scale, `0` MMR change.
- **MMR Match Filters**: `any`, `same_league`, `higher_challenge`. Server `isMmrCompatible` requires symmetric match acceptance; two `higher_challenge` players (`b >= a + 150` and `a >= b + 150`) cannot match each other.
- **Client Bot Fallback (`PlayArena.tsx`, `vsBot.ts`)**:
  - Offline or preset bot room transitions in **`850ms`**.
  - Online Ranked WebSocket queue waits **`3500ms` (`3.5s`)**, then leaves queue and spawns `VsBotRunner` (1-ply greedy evaluator, 8 `OPPONENT_NAMES`, `moveIntervalMs` `2600..1000ms`, reactive emote simulation).
  - In-game HUD and `PlayArenaEndModal` display `BOT` / `BOT RAKİP` tags, while awarding full `ranked` MMR and trophies. `VS_RESCUE_SCORE_PENALTY = 100` applies on VS rescue.
- **Server Anti-Cheat (`server/matchmaker.ts`)**: Enforces `elapsedSec >= 4`, `scoreDelta <= 1800`, disconnect grace `12000ms`, and time-paced ceiling `max(250, floor(elapsedSec * 140 + 220))` bounded by `targetScore + 1500`.

#### 6. Adventure 20 Levels (`levels.ts`, `App.tsx`)
- **Campaign Scope**: 3 Worlds, 20 `ADVENTURE_LEVELS` (`targetScore` `400..3400`), seeded layouts with `ice` obstacles and optional `maxMoves` caps on tactical stages (`5, 8, 10, 13, 15, 18, 20`).
- **Stars & Chests**: 0–3 stars per level (`60` max stars) via `calculateAdventureStars`; 4 milestone Star Chests unlock at **`12 / 25 / 40 / 55` stars** yielding **`455🏆` + `6` abilities** combined.
- **Replay Rule**: Repeating an already cleared level awards `max(2, improvedStars * 5)` trophies, preventing stage-1 trophy farming after 3★ mastery.

---

### States and Transitions

```mermaid
stateDiagram-v2
    [*] --> MatchSetup
    MatchSetup --> WaveDealt : generateTray(grid, seed, flags)
    WaveDealt --> Placing : User drags piece to valid (r,c)
    Placing --> Resolving : placePieceAndResolve()
    Resolving --> WaveDealt : Tray has remaining pieces AND >=1 legal move
    Resolving --> WaveDealt : Tray empty -> deal next 3-piece wave
    Resolving --> FeverActive : currentStreak >= 6
    FeverActive --> Resolving : graceUsed < 3 OR line clear
    Resolving --> PostMatch : No remaining tray piece fits (or VS/Move goal hit)
    MatchSetup --> VsSearching : VS Ranked online
    VsSearching --> LiveVsMatch : Server pair found (< 3.5s)
    VsSearching --> BotVsMatch : 3.5s queue timeout -> leaveQueue + VsBotRunner
```

---

### Interactions with Other Systems

| Connected System | Integration Contract |
|------------------|----------------------|
| **Kubo Pass** | Run completions emit XP (`15..240` XP/run clamped, `120` XP/tier × `20` tiers, max `2520` XP) unlocking Free (`+484🏆`, 8 abilities) and Gold (`+264🏆`, 16 abilities, `9,950🏆` cosmetics) tracks (`kuboPass.ts`). |
| **Piggy Bank** | Run results accrue passive bank trophies (`+18`/`+10` Classic, `+20` Adv win, `+25`/`+10` VS win/loss) up to `600🏆` capacity (`piggyBank.ts`). |
| **Lucky Wheel** | Consumes `90🏆` per paid spin or `1/day` shared ad spin; outputs trophies (`45.2🏆` EV), bombs (`0.24`), and potions (`0.53`) (`luckyWheel.ts`). |
| **Daily Quests & Club** | Consumes line clears, cross-clears, combos, and mode completions; `clubSystem.ts` awards `+1` simulated teammate line whenever player clears `>= 2` lines toward `140` weekly target. |
| **Potions & Rewarded Ads** | Potions boost trophies (`+20%`/`+50%`) or score (`+25%`); Ads cap at `DAILY_REWARDED_AD_LIMIT = 3` across offers (`daily_trophies`, `free_ability`, `classic_revive`). |

---

## Formulas

### 1. Streak Multiplier (`getStreakMultiplier` — `src/engine/scoring.ts`)

**Named Expression**:
$$M_{\text{streak}}(s) = \begin{cases} 1 & \text{if } s \le 1 \\ \min\left(12,\; \text{round}_2\left(1 + 0.35(s - 1) + 0.04(s - 1)(s - 2)\right)\right) & \text{if } s > 1 \end{cases}$$

**Variable Table**:

| Symbol | Type | Range | Description |
|--------|------|-------|-------------|
| $s$ | int | $[0, \infty)$ | Updated streak counter (`newStreak`) after current move |
| $\text{round}_2$ | function | $\mathbb{R} \to \mathbb{R}$ | JavaScript `Number(x.toFixed(2))` rounding to 2 decimal places |
| $M_{\text{streak}}(s)$ | float | $[1.00, 12.00]$ | Line, cross-clear, all-clear, and partial special score multiplier |

**Output Range**: Bounded `[1.00, 12.00]`. Clamped below at `1.00` for zero/single clears and capped above at `12.00` starting at `s = 15` (`13.18 -> 12.00`) to prevent runaway late-run inflation compared to uncapped quadratic curves.

**Worked Example**:
- For $s = 6$: $1 + 0.35(5) + 0.04(5)(4) = 1 + 1.75 + 0.80 = \mathbf{3.55}$.
- For $s = 14$: $1 + 0.35(13) + 0.04(13)(12) = 1 + 4.55 + 6.24 = \mathbf{11.79}$.
- For $s = 15$: $1 + 0.35(14) + 0.04(14)(13) = 13.18 \to \min(12, 13.18) = \mathbf{12.00}$.

---

### 2. Move Score, Grace Window & Fever Placement (`calculateMoveScore` — `src/engine/scoring.ts`)

**Named Expression**:
$$B_{\text{place}} = 10 \cdot c_{\text{placed}}$$

If $L = 0$ (non-clearing placement):
$$g_{\text{next}} = g_{\text{cur}} + 1, \qquad s_{\text{next}} = \begin{cases} 0 & \text{if } g_{\text{next}} \ge 3 \\ s_{\text{cur}} & \text{if } g_{\text{next}} < 3 \end{cases}$$
$$S_{\text{move}} = B_{\text{place}} + \begin{cases} \text{round}\left(B_{\text{place}} \cdot \min\left(1.5,\; 0.15(s_{\text{cur}} - 4)\right)\right) & \text{if } g_{\text{next}} < 3 \land s_{\text{cur}} \ge 6 \\ 0 & \text{otherwise} \end{cases}$$

If $L \ge 1$ (clearing move):
$$s_{\text{next}} = s_{\text{cur}} + \begin{cases} 2 & \text{if } L \ge 3 \lor (L \ge 2 \land I_{\text{cross}} = 1) \\ 1 & \text{otherwise} \end{cases}$$
$$M_s = M_{\text{streak}}(s_{\text{next}})$$
$$S_{\text{line}} = \text{round}\left((100 L^2 + 120 I_{\text{cross}}) \cdot M_s\right)$$
$$B_{\text{spec}} = 140 n_{\text{bomb}} + 110 n_{\text{prism}}$$
$$S_{\text{spec}} = \begin{cases} \text{round}\left(B_{\text{spec}} \cdot \left(1 + 0.45(M_s - 1)\right)\right) & \text{if } s_{\text{next}} \ge 2 \\ B_{\text{spec}} & \text{if } s_{\text{next}} < 2 \end{cases}$$
$$S_{\text{allclear}} = I_{\text{all}} \cdot \text{round}\left(600 \cdot \max\left(1,\; 0.7 M_s\right)\right)$$
$$S_{\text{move}} = B_{\text{place}} + S_{\text{line}} + S_{\text{spec}} + S_{\text{allclear}}$$

**Variable Table**:

| Symbol | Type | Range | Description |
|--------|------|-------|-------------|
| $c_{\text{placed}}$ | int | $[1, 9]$ | Number of cells in placed polyomino (`dot`=1, `sq3`=9) |
| $L$ | int | $[0, 10]$ | Total full rows + full columns cleared on this placement |
| $I_{\text{cross}}$ | int | $\{0, 1\}$ | `1` if at least 1 row and 1 column cleared simultaneously |
| $g_{\text{cur}}, g_{\text{next}}$ | int | $[0, \infty)$ | Consecutive non-clearing moves before/after move (`COMBO_GRACE_MOVES = 2`) |
| $s_{\text{cur}}, s_{\text{next}}$ | int | $[0, \infty)$ | Streak counter before and after this move |
| $n_{\text{bomb}}, n_{\text{prism}}$ | int | $[0, 64]$ | Count of bomb and prism specials triggered during resolution |
| $I_{\text{all}}$ | int | $\{0, 1\}$ | `1` if board becomes completely empty (`allClear`), else `0` |
| $S_{\text{move}}$ | int | $[10, \infty)$ | Integer points added to score for this move (before potion `score_surge_25`) |

**Output Range**: Bounded below at `10` (1-cell `dot` non-clear); unbounded above (practical single-move ceiling increases with multi-line clears, specials, and `12x` multiplier).

**Worked Example**:
1. *Clearing Cross + Bomb at streak 4*: $c_{\text{placed}} = 4$, $s_{\text{cur}} = 4$, $L = 2$, $I_{\text{cross}} = 1$, $n_{\text{bomb}} = 1$, $n_{\text{prism}} = 0$, $I_{\text{all}} = 0$:
   - $s_{\text{next}} = 4 + 2 = 6 \implies M_s = 3.55$
   - $B_{\text{place}} = 40$
   - $S_{\text{line}} = \text{round}((100 \cdot 4 + 120) \cdot 3.55) = \text{round}(520 \cdot 3.55) = 1846$
   - $S_{\text{spec}} = \text{round}(140 \cdot (1 + 0.45 \cdot 2.55)) = \text{round}(140 \cdot 2.1475) = 301$
   - $S_{\text{move}} = 40 + 1846 + 301 + 0 = \mathbf{2,187\text{ pts}}$.
2. *Non-clearing Grace Fever*: $c_{\text{placed}} = 3$, $s_{\text{cur}} = 8$, $g_{\text{cur}} = 0$, $L = 0$:
   - $g_{\text{next}} = 1 < 3$ (streak remains $8$)
   - $B_{\text{place}} = 30$, Fever bonus $= \text{round}(30 \cdot \min(1.5, 0.15 \cdot 4)) = \text{round}(18) = 18$
   - $S_{\text{move}} = 30 + 18 = \mathbf{48\text{ pts}}$.

---

### 3. Classic Trophy Award (`calculateClassicTrophies` — `src/engine/scoring.ts`)

**Named Expression**:
$$T_{\text{classic}}(S) = \begin{cases} 0 & \text{if } S < 500 \\ \min\left(25,\; \left\lfloor \frac{S}{400} \right\rfloor\right) & \text{if } S \ge 500 \end{cases}$$

**Variable Table**:

| Symbol | Type | Range | Description |
|--------|------|-------|-------------|
| $S$ | int | $[0, \infty)$ | Final Classic run score |
| $T_{\text{classic}}(S)$ | int | $[0, 25]$ | Base trophies earned prior to potion multipliers or Piggy Bank accrual |

**Output Range**: Clamped `[0, 25]`. Scores `< 500` return `0` to reject instant abandonment; scores `>= 10,000` saturate at `25` trophies to decouple high-skill infinite score scaling from trophy inflation.

**Worked Example**:
- $S = 499 \implies \mathbf{0\text{🏆}}$
- $S = 3,500 \implies \lfloor 3500 / 400 \rfloor = \mathbf{8\text{🏆}}$
- $S = 14,000 \implies \min(25, 35) = \mathbf{25\text{🏆}}$.

---

### 4. VS Trophy Scaling, Speed Tiers & Loss Consolation (`calculateVsReward` — `src/engine/scoring.ts`)

**Named Expression**:
$$R_{\text{mode}}(m) = \begin{cases} 1.0 & m = \text{ranked} \\ 0.5 & m = \text{public\_room} \\ 0.4 & m = \text{private\_room} \end{cases}$$

$$r_{\text{time}} = \frac{t_{\text{rem}}}{t_{\text{total}}}$$

$$(M_{\text{speed}}, \Delta\text{MMR}_{\text{speed}}) = \begin{cases} (M_{\text{max}}, +9) & r_{\text{time}} \ge 0.60 \\ (1 + 0.6(M_{\text{max}} - 1), +5) & 0.40 \le r_{\text{time}} < 0.60 \\ (1 + 0.3(M_{\text{max}} - 1), +2) & 0.20 \le r_{\text{time}} < 0.40 \\ (1.0, 0) & r_{\text{time}} < 0.20 \end{cases}$$

$$k_{\text{climb}}(R_{\text{mmr}}) = \begin{cases} 1.00 & R_{\text{mmr}} < 700 \\ 0.92 & 700 \le R_{\text{mmr}} < 1200 \\ 0.86 & 1200 \le R_{\text{mmr}} < 1800 \\ 0.80 & 1800 \le R_{\text{mmr}} < 2500 \\ 0.74 & 2500 \le R_{\text{mmr}} < 3300 \\ 0.68 & R_{\text{mmr}} \ge 3300 \end{cases}$$

$$T_{\text{loss}} = \begin{cases} 0 & \text{if } \frac{S_{\text{player}}}{S_{\text{target}}} < 0.25 \\ \text{round}\left(\frac{S_{\text{player}}}{S_{\text{target}}} \cdot C_{\max} \cdot R_{\text{mode}}(m)\right) & \text{otherwise} \end{cases}$$

**Variable Table**:

| Symbol | Type | Range | Description |
|--------|------|-------|-------------|
| $m$ | enum | `{'ranked','public_room','private_room'}` | VS room mode; only `'ranked'` applies non-zero MMR changes |
| $t_{\text{rem}}, t_{\text{total}}$ | float | $[0, t_{\text{total}}]$ | Remaining and total seconds on VS match timer |
| $M_{\text{max}}$ | float | $\ge 1.0$ | Arena tier's maximum speed multiplier (`VS_ARENA_TIERS`) |
| $R_{\text{mmr}}$ | int | $[0, 4200+]$ | Player's pre-match VS MMR rating |
| $S_{\text{player}}, S_{\text{target}}$ | int | $S_{\text{player}} \ge 0, S_{\text{target}} > 0$ | Player's final VS score and tier target score |
| $C_{\max}$ | int | $\ge 0$ | Arena tier's maximum consolation trophy pool |
| $T_{\text{loss}}$ | int | $[0, C_{\max}]$ | Consolation trophies awarded on VS defeat |

**Output Range**: `R_mode` discrete `{0.4, 0.5, 1.0}`, `k_climb` discrete `[0.68, 1.00]`, `T_loss` clamped to `0` below `25%` effort (`scoreRatio < 0.25`) to punish AFK farming, and losses additionally apply `streakScale` (`1.0 / 0.8 / 0.65`), `effortScale` (`0.8` if `scoreRatio >= 0.75`), and a 1-match league floor stopping at `currentLeague.minRating`.

**Worked Example**:
A player at $R_{\text{mmr}} = 1500$ (`k_climb = 0.86`) loses a `ranked` (`R_mode = 1.0`) match scoring $S_{\text{player}} = 800$ of $S_{\text{target}} = 1000$ ($0.80 \ge 0.75$) in an arena with $C_{\max} = 10$:
- $T_{\text{loss}} = \text{round}(0.80 \cdot 10 \cdot 1.0) = \mathbf{8\text{🏆}}$
- Effort MMR reduction multiplier $= \mathbf{0.80}$ (`scoreRatio >= 0.75`).
- If instead $S_{\text{player}} = 200$ ($0.20 < 0.25$), anti-AFK triggers and $T_{\text{loss}} = \mathbf{0\text{🏆}}$.

---

### 5. Piece Catalog Compact Weight & Special Block Probability (`src/engine/pieces.ts`)

**Named Expression**:
$$P(\text{compact}_{\le 3}) = \frac{W_{\le 3}}{W_{\text{total}}} = \frac{6 + 20 + 56}{198} = \frac{82}{198}$$

$$P(\text{Bomb} \mid |c| \ge 2) = p_{\text{spec}} \cdot p_{\text{bomb}} = 0.14 \cdot 0.55 = 0.077$$
$$P(\text{Prism} \mid |c| \ge 2) = p_{\text{spec}} \cdot (1 - p_{\text{bomb}}) = 0.14 \cdot 0.45 = 0.063$$

**Variable Table**:

| Symbol | Type | Range | Description |
|--------|------|-------|-------------|
| $W_{\le 3}$ | int | `82` | Sum of weights for 1-, 2-, and 3-cell shapes (`6 + 20 + 56`) |
| $W_{\text{total}}$ | int | `198` | Sum of all 29 weights in `SHAPE_CATALOG` (`82 + 88 + 28`) |
| $|c|$ | int | $[1, 9]$ | Cell count of candidate piece (`dot` has $|c| = 1$) |
| $p_{\text{spec}}$ | float | `0.14` | `specialChance` when `allowSpecials === true` |
| $p_{\text{bomb}}$ | float | `0.55` | `bombBias` split between Bomb (`0.55`) and Prism (`0.45`) |

**Output Range**: Probabilities bounded in `[0, 1]`. Special chance is `0` when `|c| == 1` (`dot`) or `allowSpecials === false`.

**Worked Example**:
An `h3` (`|c| = 3`) drawn unconditionally from `SHAPE_CATALOG` occurs with probability $12 / 198 \approx \mathbf{6.06\%}$. With `allowSpecials = true`, it becomes a Bomb with probability $\mathbf{7.7\%}$, Prism with $\mathbf{6.3\%}$, or standard block with $\mathbf{86.0\%}$.

---

### 6. Server VS Anti-Cheat Score Ceiling (`server/matchmaker.ts`)

**Named Expression**:
$$S_{\max}(t, S_{\text{target}}) = \min\left(S_{\text{target}} + 1500,\; \max\left(250,\; \lfloor 140 t + 220 \rfloor\right)\right)$$
$$\text{Valid update iff } \Delta S \le 1800 \quad \land \quad \left(\text{win completion} \implies t \ge 4\right)$$

**Variable Table**:

| Symbol | Type | Range | Description |
|--------|------|-------|-------------|
| $t$ | float | $[0, \infty)$ | Elapsed server match seconds (`elapsedSec`) |
| $S_{\text{target}}$ | int | $[1000, 4000+]$ | Arena target score for current match |
| $\Delta S$ | int | $[0, \infty)$ | Single-message score jump from previous accepted score |
| $S_{\max}$ | int | $[250, S_{\text{target}} + 1500]$ | Maximum valid reported score at time $t$ |

**Output Range**: Bounded `[250, S_target + 1500]`; permits rapid multi-line cascades (`+220` head start + `140` pts/sec) while rejecting speedhacks and instant finish packets `< 4s`.

**Worked Example**:
At $t = 15.5\text{s}$ in a tier with $S_{\text{target}} = 2500$:
$$\lfloor 140(15.5) + 220 \rfloor = \lfloor 2390 \rfloor = 2390 \implies S_{\max} = \min(4000, \max(250, 2390)) = \mathbf{2,390\text{ pts}}.$$

---

### 7. Adventure Replay & Economy Core Balances (`App.tsx`, `kuboPass.ts`, `luckyWheel.ts`)

**Named Expressions**:
$$T_{\text{replay}}(\Delta\star) = \max\left(2,\; 5 \cdot \Delta\star\right)$$
$$T_{\text{pass\_net}}(\text{dup}) = T_{\text{gold}} + \text{dup} \cdot (3 V_{\text{skin}} + V_{\text{theme}}) - C_{\text{pass}}$$
$$EV_{\text{wheel\_net}} = EV_{\text{trophy}} - C_{\text{wheel}} = 45.2 - 90 = -44.8\text{🏆}$$

**Variable Table**:

| Symbol | Type | Range | Description |
|--------|------|-------|-------------|
| $\Delta\star$ | int | $[0, 3]$ | New stars earned above previous best (`improvedStars`) |
| $T_{\text{gold}}$ | int | `264` | Direct trophies across Gold Track tiers 1–20 |
| $\text{dup}$ | int | $\{0, 1\}$ | `1` if player already owns the 3 skins + 1 theme, else `0` |
| $V_{\text{skin}}, V_{\text{theme}}$ | int | `40`, `120` | Duplicate conversion trophy rebates in Kubo Pass |
| $C_{\text{pass}}$ | int | `450` | Kubo Pass Gold trophy unlock cost |
| $EV_{\text{trophy}}, C_{\text{wheel}}$ | float | `45.2`, `90` | Lucky Wheel direct trophy expectation vs paid spin price |

**Output Range**: $T_{\text{replay}} \in [2, 15]$; $T_{\text{pass\_net}} \in \{-186, +54\}$ trophies direct (plus `9,950🏆` catalog cosmetics + `1,360🏆` abilities); Lucky Wheel direct trophy EV is `-44.8🏆` net per spin (`-49.8%` trophy sink offset by `0.24` bombs + `0.53` potions).

**Worked Example**:
- Replaying a 3★ Adventure stage ($\Delta\star = 0$): $\max(2, 5 \cdot 0) = \mathbf{2\text{🏆}}$.
- Season 1 Kubo Pass Gold purchase ($\text{dup} = 0$): $264 + 0 - 450 = \mathbf{-186\text{🏆}}$ direct net (while receiving `+484🏆` on the Free track, `1,360🏆` in abilities, and `9,950🏆` in cosmetics); Season 2 repeat ($\text{dup} = 1$): $264 + (3 \cdot 40 + 120) - 450 = 504 - 450 = \mathbf{+54\text{🏆}}$ direct net profit.

---

## Edge Cases

- **If `COMBO_GRACE_MOVES` exhausts on the 3rd non-clearing move (`graceUsed + 1 >= 3`)**: `newStreak` resets to `0`, and `streakBroken` fires `true` iff `currentStreak >= 2`; the fever placement bonus does NOT trigger on the breaking move.
- **If `calculateClassicTrophies` receives `score < 500`**: Returns `0` trophies regardless of active trophy boost potions or streaks; scores `>= 10,000` clamp at `25`.
- **If `S_3` guard (`canTrayWaveBeSolved`) fails after swapping `tray[2]` against 3 random compact pieces and `dot`**: `generateTray` falls back to the last valid candidate/drawn tray anyway because `tray[0]` + `tray[1]` cannot be altered inside the current repair loop, and DFS aborts early past `maxStates = 250`.
- **If `placePieceAndResolve` strikes an `ice` cell vs `applyAbilityBomb` strikes an `ice` cell**: Line clears or board `bomb` specials drop `iceHp` from `2` to `1` leaving the cell `filled: true` (requiring a 2nd clear), whereas active Ability Bomb destroys `ice` immediately (`filled: false`) in 1 hit; both emit `iceBroken += 1`.
- **If a `bomb` special cell lies inside another `bomb` special's `3x3` blast**: The secondary bomb is cleared without recursive `3x3` chain expansion (`toStrike` is expanded once per initially cleared line bomb).
- **If a `prism` special triggers with fewer than 2 remaining matching-color cells outside `toStrike`**: Prism clears however many matching cells exist (`0`, `1`, or `2`); when called inside `canTrayWaveBeSolved` (`rng === undefined`), it always picks index `0`.
- **If `strictSeeded: true` is passed to `generateTray` (VS / Live Events)**: Opener medium-piece forcing (`occupancy < 0.32`), `largeCount` cap, and `S_3` swap repair are all skipped so both opponents receive identical deterministic piece streams.
- **If two VS players both select `higher_challenge` MMR filter**: `server/matchmaker.ts` `isMmrCompatible` checks both directions (`b.vsRating >= a.vsRating + 150` AND `a.vsRating >= b.vsRating + 150`), which is mathematically impossible and prevents them from ever pairing unless matched against `'any'` or `'same_league'` (`150..260` gap).
- **If a VS Ranked queue finds no server match within `3500ms`**: `PlayArena` cancels queue (`multiplayer.leaveQueue()`) and seamlessly drops the player into a live-looking `VsBotRunner` match awarding full ranked MMR and trophies.
- **If a VS losing player scores `< 25%` of `targetScore`**: Consolation trophies drop to `0` (anti-AFK rule), while effort MMR reduction (`0.8x`) only triggers at `>= 75%` of `targetScore`.
- **If a player loses on a league demotion boundary**: The 1-match league floor cushion pins post-loss MMR at `currentLeague.minRating` once instead of demoting immediately.
- **If a player reaches `>= 5180` MMR at season rollover**: `calculateSeasonSoftResetMmr` caps post-reset MMR at `1900`.
- **If a player sets the device clock backward to farm `dailyQuests` or `luckyWheel` daily ad spins**: Monotonic `maxSeenDateKey` guard blocks re-claiming past dates.
- **If `awardKuboPassXp` exceeds 20 tiers (`2400` XP)**: Total stored pass XP caps at `2520` XP (`KUBO_PASS_MAX_TIER = 20` × `120` + 1 tier buffer).
- **If a player watches `lucky_wheel` rewarded ad in `App.tsx:1283` or clicks an empty ability slot ad in `PlayArena`**: `App.tsx:1283` consumes a `'daily_trophies'` slot (out of `3/day`) without awarding 10 trophies, and `App.tsx:1940-1956` awards the clicked slot's ability directly rather than `outcome.abilityAwarded` random roll.
- **If `classic_revive` or `'hold'` ability is queried**: `applyRoyalShockRevive` (`board.ts`) and `'hold'` (`types.ts`/`economy.ts`) exist in code but have no active triggers in `PlayArena.tsx`.

---

## Dependencies

| Direction | System / Module | Interface / Shared State |
|-----------|-----------------|--------------------------|
| **Upstream** | `src/engine/rng.ts` | Deterministic Mulberry32 seed generator feeding `pieces.ts`, `board.ts`, `levels.ts` |
| **Upstream** | `src/systems/economy.ts` | `PlayerProfile` balances (`trophies`, `abilities`, `vsRating`, `adventureProgress`, `potions`) |
| **Upstream** | `server/matchmaker.ts` | Authoritative ranked/room pairing, `targetScore`, shared VS seed, score pace validation |
| **Upstream** | `server/billingVerifier.ts` | Google Play receipt verification unlocking Kubo Pass Gold, Piggy Bank, and bundles |
| **Downstream** | `src/systems/kuboPass.ts` | Consumes run completion XP (`15..240`) and emits trophies, abilities, skins, theme |
| **Downstream** | `src/systems/piggyBank.ts` | Receives post-match fills (`+18/+10/+20/+25/+10` up to `600` cap) |
| **Downstream** | `src/systems/dailyQuests.ts` & `clubSystem.ts` | Observe placed blocks, cleared lines (`>=2` triggers simulated club `+1`), combos, mode wins |
| **Downstream** | `src/systems/leaderboard.ts` & `server/leaderboardStore.ts` | Sync Classic (`MAX_CLASSIC_SCORE = 2_000_000`) and VS MMR rankings |

---

## Tuning Knobs

| Knob / Constant | Source File | Current Value | Safe Range | Gameplay Impact & Extreme Behavior |
|-----------------|-------------|---------------|------------|------------------------------------|
| `GRID_SIZE` | `src/engine/types.ts` | `8` | `8` (fixed) | Defines board density; reducing to 7 spikes deadlocks, 9 trivializes clearing |
| `COMBO_GRACE_MOVES` | `src/engine/scoring.ts` | `2` | `1 – 3` | `0–1` breaks rhythm on bad trays; `>= 3` keeps `12x` Fever permanently active |
| Streak Multiplier Cap | `src/engine/scoring.ts` | `12.0` (`s >= 15`) | `8.0 – 16.0` | Lowering compresses skill ceiling; raising toward legacy `30x` causes runaway score inflation |
| All-Clear Multiplier Scale | `src/engine/scoring.ts` | `600 * max(1, 0.7*M_s)` | `400 – 800` base | Balances full-board wipe risk vs maintaining Fever streak |
| `canTrayWaveBeSolved` `maxStates` | `src/engine/pieces.ts` | `250` | `250 – 2500` | Low `250` creates false-negative swaps on complex 8x8 states; high budgets cost frame spikes on mobile |
| Opener Occupancy Threshold | `src/engine/pieces.ts` | `0.32` | `0.25 – 0.45` | Controls Slot 0 `3..5`-cell enforcement on open boards |
| `specialChance` / `bombBias` | `src/engine/pieces.ts` | `0.14` / `0.55` | `0.08 – 0.20` / `0.40 – 0.70` | Higher rates turn puzzle into AoE clear cascade; lower starves board recovery |
| `calculateClassicTrophies` Divisor & Cap | `src/engine/scoring.ts` | `score / 400`, cap `25` | `200 – 600`, cap `15 – 40` | Paces classic run trophy velocity (`25🏆` reached at `10,000` pts) |
| Ranked Bot Fallback Delay | `src/ui/PlayArena.tsx` | `3500ms` (`850ms` offline) | `3500 – 10000ms` | Too short matches players with bots before live humans pair; too long causes queue churn |
| `VsBotRunner` `moveIntervalMs` | `src/systems/vsBot.ts` | `2600ms – 1000ms` | `3000ms – 900ms` | Controls bot APM scaling across MMR bands |
| `VS_RESCUE_SCORE_PENALTY` | `src/systems/vsBot.ts` | `100` | `50 – 250` | Cost of continuing after a VS board lock |
| Server Pace Cap (`elapsedSec * 140 + 220`) | `server/matchmaker.ts` | `140/s + 220` | `120 – 220/s` | Must exceed legit `12x` cross-clear spikes or skilled players risk false kick |
| `KUBO_PASS_GOLD_COST` / XP per Tier | `src/systems/kuboPass.ts` | `450🏆` / `120` XP | `350 – 650🏆` / `100 – 150` XP | Determines Season 1 `-186🏆` sink vs Season 2 `+54🏆` loop |
| `LUCKY_WHEEL_TROPHY_COST` | `src/systems/luckyWheel.ts` | `90🏆` | `60 – 120🏆` | Controls `-44.8🏆` trophy burn rate vs potion/bomb value |
| `PIGGY_BANK_MIN_BREAK` / `CAPACITY` | `src/systems/piggyBank.ts` | `250` / `600🏆` (`₺29.99`) | `200–350` / `500–800` | Anchors `20.0🏆/₺` conversion efficiency at cap |
| `DAILY_REWARDED_AD_LIMIT` | `src/systems/rewardedAds.ts` | `3` | `3 – 5` | Caps daily ad-derived trophies, abilities, and wheel spins |

---

## Acceptance Criteria

- **GIVEN** an empty `8x8` board and a player with `currentStreak = 14`, **WHEN** the player clears 2 crossing lines (`isCrossClear = true`) containing 1 `bomb` special, **THEN** `newStreak` advances by `+2` to `16`, `getStreakMultiplier(16)` clamps to `12.00`, and `calculateMoveScore` scales `(100 * 2^2 + 120)` by `12.00` without exceeding the `12x` multiplier cap.
- **GIVEN** a player with `currentStreak = 6` and `graceUsed = 0`, **WHEN** the player makes 2 consecutive non-clearing placements followed by a 3rd non-clearing placement, **THEN** moves 1 and 2 preserve `currentStreak = 6` and award the Fever placement bonus (`+30%` base placement score), and move 3 triggers `streakBroken = true` and resets `newStreak = 0` without Fever bonus.
- **GIVEN** a Classic run ending with `score = 499` vs `score = 12,000`, **WHEN** `calculateClassicTrophies` evaluates both runs, **THEN** `499` awards `0` base trophies and `12,000` clamps at `25` base trophies.
- **GIVEN** a standard (`strictSeeded = false`) `generateTray` wave whose random `tray[0..2]` makes `canTrayWaveBeSolved(grid, tray, 250)` return `false`, **WHEN** an available `<= 3`-cell replacement for `tray[2]` makes the 3-piece wave solvable, **THEN** `generateTray` replaces `tray[2]` with the valid candidate before returning the tray.
- **GIVEN** an `ice` cell with `iceHp = 2`, **WHEN** a row clear hits it once via `placePieceAndResolve`, **THEN** `iceBroken` increments by `1` and the cell remains occupied with `iceHp = 1` and `filled = true` until cleared a second time (whereas `applyAbilityBomb` clears it to `filled = false` in 1 hit).
- **GIVEN** a VS Ranked match losing with `playerScore / targetScore < 0.25` vs `>= 0.75`, **WHEN** `calculateVsReward` runs, **THEN** `< 0.25` yields `0` consolation trophies, whereas `>= 0.75` awards proportional consolation trophies and multiplies MMR loss by `effortScale = 0.8`.
- **GIVEN** a player queueing Ranked VS online for `3500ms` without receiving a `match_found` packet, **WHEN** the `fallbackTimer` expires in `PlayArena.tsx`, **THEN** the client invokes `multiplayer.leaveQueue()`, starts `VsBotRunner`, displays the `BOT` badge in gameplay and end modal, and still settles Ranked trophies/MMR upon completion.
- **GIVEN** a previously 3★-cleared Adventure level (`improvedStars = 0`), **WHEN** the player wins the level again, **THEN** replay trophy reward equals `max(2, 0 * 5) = 2` trophies.
- **GIVEN** `server/matchmaker.ts` receiving a score report at `elapsedSec = 10` on a `targetScore = 2500` match, **WHEN** the reported score exceeds `floor(10 * 140 + 220) = 1620` or `scoreDelta > 1800` or win happens before `4s`, **THEN** the server rejects the invalid update.
- **GIVEN** a Season 1 player unlocking Kubo Pass Gold for `450🏆` and reaching Tier 20 (`2,400` XP), **WHEN** all Gold Track milestones are claimed without duplicates, **THEN** the player collects `264🏆` direct trophies (`-186🏆` net vs cost), `8` Bombs, `8` Rerolls, `3` block skins, and `1` theme (`aurora-forge`); repeating in a subsequent season with duplicates yields `+240🏆` conversion trophies (`+54🏆` net).
