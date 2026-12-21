# System GDD: Core Puzzle & Piece Generator

- **Document ID**: `GDD-SYS-01`
- **Phase**: Phase 2 — Systems Design (`studio/phase-2`)
- **Status**: Drafted for Gate Review (`Current Code Truth` + `[PROPOSED FOR USER APPROVAL]` Proposals `PROP-01`, `PROP-08`)
- **Owner**: Systems Designer
- **Authoritative Code Sources**: `src/engine/types.ts`, `src/engine/board.ts`, `src/engine/pieces.ts`, `src/engine/rng.ts`
- **Cross-References**: [game-concept.md](file:///C:/Users/Furka/.gemini/antigravity/scratch/kuboclash-repo/design/gdd/game-concept.md), [game-pillars.md](file:///C:/Users/Furka/.gemini/antigravity/scratch/kuboclash-repo/design/gdd/game-pillars.md), [systems-index.md](file:///C:/Users/Furka/.gemini/antigravity/scratch/kuboclash-repo/design/gdd/systems-index.md), [PHASE0_BALANCE_AUDIT.md](file:///C:/Users/Furka/.gemini/antigravity/scratch/kuboclash-repo/docs/PHASE0_BALANCE_AUDIT.md)

---

## Summary

The Core Puzzle & Piece Generator layer governs KuboClash's deterministic `8×8` polyomino grid (`GRID_SIZE = 8`, 64 cells), line/special resolution (`bomb`, `prism`, `ice`, `gold_cup`), and Mulberry32 3-piece tray dealing across solo (`S_3`-guarded) and mirrored competitive (`strictSeeded: true`) modes. Under **Pillar 1** (*Skill-Earned Rhythm Over Punishing RNG*) and **Pillar 3** (*Symmetric, Honest Competition*), solo trays enforce 3-piece wave solvability (`0.01%` unsolvable in `task-4544` `500`-game Classic simulation) while 1v1 VS locks both opponents onto identical seed streams. Phase 2 proposals **`PROP-01`** (capping Classic `gold_cup` bonus at `<= 60🏆/run`) and **`PROP-08`** (implementing the `occupancy >= 0.45` guard, evaluating `maxStates: 250 -> 800`, and aligning Ice HP parity) are explicitly isolated below for approval.

---

## Overview

Built on **Option B** (React 19 + HTML5 Canvas 2D + TypeScript + Capacitor 8), this foundation system defines the canonical state machine and math contracts shared by every game mode:

1. **Board State & Resolution (`src/engine/types.ts`, `src/engine/board.ts`)**:
   - Fixed `8×8` matrix (`GRID_SIZE = 8`, 64 cells). Each cell stores `{ filled, colorIndex, special, iceHp? }` where `colorIndex ∈ {0..6}` and `special ∈ {'none', 'bomb', 'ice', 'prism', 'gold_cup'}`.
   - Simultaneous row/column completion clears full 8-cell lines, computes `isCrossClear` (for downstream scoring), triggers non-chaining `3×3` `bomb` blasts and 2-target `prism` color chains, thaws `2`-HP `ice`, counts cleared `gold_cup` cells, and checks `allClear`.
   - Exposes active-ability/revive board mutations (`applyAbilityBomb`, `applyRoyalShockRevive`) and `64`-character VS radar serialization (`encodeMiniBoard`, `decodeMiniBoard`).
2. **Deterministic PRNG & Polyomino Dealing (`src/engine/rng.ts`, `src/engine/pieces.ts`)**:
   - Uses a deterministic **Mulberry32** PRNG (`createRng(seed)`) and 32-bit FNV-1a string hashing (`hashStringToSeed(str)`).
   - Draws 3-piece trays (`tray[0..2]`) from `SHAPE_CATALOG` (`29` polyominoes, total weight `198`, `41.41%` compact `<= 3`-cell shapes, `14.14%` large `5+`-cell shapes).
   - Splits into two strict modes: **`strictSeeded: true`** (1v1 VS — pure seed parity, single large-piece cap only) and **`strictSeeded: false`** (Classic / Adventure / Live Events — opener shaping, large-piece throttle, and `S_3` 3-piece wave solvability repair via `canTrayWaveBeSolved`).

---

## Player Fantasy

- **Pillar 1 — Calm Spatial Control (*Classic & Adventure*)**: *"When I lose on a crowded `8×8` board, it is because I over-extended chasing a cross-clear—not because the generator dealt an unsolvable brick tray."* Every solo wave preserves tactical agency across 3 slots, rewarding setup planning over luck.
- **Pillar 3 — Symmetric Competitive Parity (*1v1 VS*)**: *"My rival and I received the exact same 3-piece stream in the exact same order; whoever packs cleaner and clears faster earns the win."*
- **Pillar 2 — Tactile Spatial Clarity**: Instant legal/preview feedback (`canPlacePiece`, `previewClear`) and deterministic special-block chain reactions (`bomb`, `prism`, `ice`) make every drop legible before release.

---

## Detailed Rules

### 1. Current Code Truth — Grid Geometry, Cell State & Placement (`src/engine/types.ts`, `src/engine/board.ts`)

| Rule / Entity | Current Code Behavior | Source Reference |
|---|---|---|
| **Grid Dimensions** | `GRID_SIZE = 8` (`8` rows × `8` columns = `64` cells), zero-indexed `r, c ∈ [0, 7]`. | `types.ts:1`, `board.ts:4-12` |
| **Cell Schema** | `{ filled: boolean, colorIndex: number (0..6), special: SpecialType, iceHp?: number }`. Empty cells initialize to `{ filled: false, colorIndex: 0, special: 'none' }`. | `types.ts:5-10`, `board.ts:6-10` |
| **Placement Legality (`canPlacePiece`)** | Piece `P` with offsets `cells = [(r_i, c_i)]` is legal at `(r, c)` iff for every cell, `0 <= r + r_i < 8`, `0 <= c + c_i < 8`, and `grid[r + r_i][c + c_i].filled === false`. | `board.ts:18-26` |
| **Piece Rotation (`rotatePiece90`)** | Rotates offsets 90° clockwise `(r', c') = (c, height - 1 - r)`, normalizes to `(0, 0)` origin, recomputes `width` & `height`, and preserves per-cell `special`. Used by the `rotate` solo ability (`35🏆`). | `pieces.ts:78-99` |
| **Clear Preview (`previewClear`)** | Given a legal `(r, c)`, simulates filled union `grid ∪ P(r, c)` and returns `clearedRows` and `clearedCols` indices (`8/8` filled) without mutating `grid`. | `board.ts:48-84` |
| **Mini-Board Wire Codec** | `encodeMiniBoard` serializes `8×8` to `64` chars (`'.'` for empty, `String(abs(floor(colorIndex)) % 7)` `'0'..'6'` for filled). `decodeMiniBoard` reconstructs `filled`/`colorIndex` with `special: 'none'`. | `board.ts:317-353` |

### 2. Current Code Truth — `placePieceAndResolve` Execution Order (`src/engine/board.ts:86-242`)

1. **Legality Guard**: If `!canPlacePiece(grid, piece, row, col)`, returns cloned `grid` with `placedCells: 0` and empty result arrays.
2. **Commit Cells**: Clones `grid` and writes each `cell` in `piece.cells` to `(row + cell.r, col + cell.c)` as `{ filled: true, colorIndex: piece.colorIndex, special: cell.special ?? 'none', iceHp: cell.special === 'ice' ? 2 : undefined }`.
3. **Line Detection**: Collects `clearedRows` (rows where all `8` cells have `filled === true`) and `clearedCols` (columns where all `8` cells have `filled === true`).
4. **Initial Strike Set (`toStrike`)**: Adds all coordinates from `clearedRows` and `clearedCols` to a deduplicated `Map<string, Coord>`.
5. **Trigger Scan (Non-Recursive)**: Scans only cells currently in `toStrike` (order: rows top-to-bottom, then cols left-to-right):
   - `special === 'bomb'`: pushes coord to `bombExplosions`.
   - `special === 'prism'`: pushes `{ coord, colorIndex }` to `prismSources`.
6. **Bomb Expansion (Non-Chaining)**: For each `center` in `bombExplosions`, adds all `filled` in-bounds cells in the `3×3` Chebyshev neighborhood (`dr, dc ∈ {-1, 0, 1}`) to `toStrike`. **Bombs inside another bomb's `3×3` blast do NOT chain-detonate.**
7. **Prism Expansion**: For each `src` in `prismSources`, scans the entire `8×8` grid in row-major order (`r = 0..7, c = 0..7`) for candidates where `!toStrike.has(key) && cell.filled && cell.colorIndex === src.colorIndex`. Selects up to `2` candidates without replacement:
   - If `rng` is supplied: `idx = rng.nextInt(candidates.length)`.
   - If `rng` is omitted (e.g., inside `canTrayWaveBeSolved`): `idx = 0` (deterministic top-left-most candidate).
   - Adds chosen cells to `toStrike` and records `{ from: src.coord, to: chosen }` in `prismChains`.
8. **Cell Damage & Ice Thawing**: For every `filled` cell in `toStrike`:
   - If `cell.special === 'gold_cup'`: increments `goldCubesCleared += 1`.
   - If `cell.special === 'ice' && (cell.iceHp ?? 2) > 1`: **thaws** to `{ filled: true, colorIndex: cell.colorIndex, special: 'none', iceHp: 1 }`, increments `iceBroken += 1`, and appends `coord` to `clearedCoords` (cell stays physically occupied!).
   - Otherwise: clears cell to `{ filled: false, colorIndex: 0, special: 'none' }` and appends `coord` to `clearedCoords`.
9. **All-Clear Evaluation**: `allClear = (clearedRows.length > 0 || clearedCols.length > 0) && !hasAnyFilled`.

### 3. Current Code Truth — Special Board Mutations (`src/engine/board.ts:247-311`)

- **`applyAbilityBomb(grid, centerRow, centerCol)`**: Clears every `filled` cell within the `3×3` window (`dr, dc ∈ {-1, 0, 1}`) directly to `{ filled: false, colorIndex: 0, special: 'none' }`. Counts `goldCubesCleared` and `iceBroken` (where `special === 'ice' && (iceHp ?? 2) > 1`). **Current asymmetry**: destroys `2`-HP `ice` in **1 hit** instead of thawing `iceHp: 2 -> 1`, and does not trigger line-clear `bomb`/`prism` expansions.
- **`countRemainingIce(grid)`**: Counts cells where `filled && special === 'ice' && (iceHp ?? 2) > 1`.
- **`applyRoyalShockRevive(grid)`**: Clears the central `4×4` core (`r ∈ [2, 5], c ∈ [2, 5]`) of all `filled` cells (`filled: false, colorIndex: 0, special: 'none'`). Defined in `board.ts` for `classic_revive`; currently unwired in UI gameplay.

### 4. Current Code Truth — `SHAPE_CATALOG` (29 Polyominoes, Weight = `198`) (`src/engine/pieces.ts:11-50`)

| Size Class | Shape IDs (`weight`) | Count | Class Weight | Share of `198` |
|---|---|---:|---:|---:|
| **1-cell** | `dot` (6) | 1 | 6 | 3.03% |
| **2-cell** | `h2` (10), `v2` (10) | 2 | 20 | 10.10% |
| **3-cell** | `h3` (12), `v3` (12), `c3_tl` (8), `c3_tr` (8), `c3_bl` (8), `c3_br` (8) | 6 | 56 | 28.28% |
| **4-cell** | `sq2` (12), `h4` (8), `v4` (8), `t_down` (7), `t_up` (7), `l4_a` (6), `l4_b` (6), `l4_c` (6), `l4_d` (6), `t_right` (6), `t_left` (6), `s_h` (5), `z_h` (5) | 13 | 88 | 44.44% |
| **5+ cell ("Large")** | `rect2x3` (5, 6-cell), `rect3x2` (5, 6-cell), `h5` (4, 5-cell), `v5` (4, 5-cell), `sq3` (4, 9-cell), `big_l1` (3, 5-cell), `big_l2` (3, 5-cell) | 7 | 28 | 14.14% |
| **Totals** | Compact (`<= 3` cells): `82` (`41.41%`) \| `<= 4` cells: `170` (`85.86%`) | **29** | **198** | **100.00%** |

### 5. Current Code Truth — `generateTray` & `S_3` Guard (`src/engine/pieces.ts:158-297`)

- **PRNG (`rng.ts`)**: `createRng(seed)` initializes Mulberry32 (`seed >>> 0`; `0` remaps to `0x6d2b79f5`). Color index is drawn uniformly via `rng.nextInt(7)`.
- **Special Attachment (`maybeAttachSpecial`)**:
  - If `goldFeverActive === true`: `goldSlot = rng.nextInt(3)` forces one slot (`def.cells.length >= 1`) to attach `'gold_cup'` at `rng.nextInt(def.cells.length)`.
  - Otherwise, if `allowSpecials === true` and `def.cells.length >= 2`: rolls `rng.next() < specialChance` (`generateTray` fallback default `0.14`; runtime overrides: Classic `0.12` -> `6.6%` Bomb / `5.4%` Prism, Adventure `0.16` opening / `0.18` refill -> `9.9%` Bomb / `8.1%` Prism, `bomb_rain` `0.48`, `sprint_60` `0.28`) at `rng.nextInt(def.cells.length)`.
- **Mode A — `strictSeeded: true` (1v1 VS)**:
  - Ignores `grid` state completely so identical seeds yield identical 3-piece waves across diverging opponent boards.
  - Enforces only the **Large-Piece Throttle**: once `largeCount >= 1` (`cells.length >= 5`), remaining slots draw from `SHAPE_CATALOG` filtered to `cells.length <= 4`.
- **Mode B — `strictSeeded: false` (Classic, Adventure & Live Events)**:
  1. Computes `occupancy = filled / 64` and `fittingDefs` (all shapes in `SHAPE_CATALOG` with `findFirstPlacement(grid, probe) !== null`).
  2. **Opener Rule (Slot 0)**: If `fittingDefs.length > 0`, Slot 0 draws from `fittingDefs`. When `occupancy < 0.32`, filters `openers = fittingDefs` with `3 <= cells.length <= 5`; uses `openers` if `openers.length >= 4`, else `fittingDefs`.
  3. **Slots 1–2 & Large-Piece Throttle**: If `largeCount >= 1`, draws from `cells.length <= 4`; otherwise draws from full `SHAPE_CATALOG`. *(Note: A stale header comment at `pieces.ts:152` claims `occupancy >= 0.45` protects Slots 1–2 with small pieces; this check is NOT implemented in current Slot 1–2 code.)*
  4. **`S_3` Solvability Guard (`canTrayWaveBeSolved(grid, tray, 250)`)**:
     - Runs only if `fittingDefs.length > 0` and `!canTrayWaveBeSolved(grid, tray, 250)`.
     - Performs DFS over all permutations in `S_3` (`3! = 6` orderings) and legal `(r, c)` placements using `placePieceAndResolve` up to `maxStates = 250` visited states.
     - On failure, generates up to `3` weighted draws from `compactPool` (`cells.length <= 3`, weight `82`) plus `dot` (`SHAPE_CATALOG[0]`, appended if not drawn), preserving any `slot2Special` at `cellIdx: 0`. Replaces **`tray[2]` only** with the first candidate where `canTrayWaveBeSolved(grid, [tray[0], tray[1], candidate], 250)` returns `true`.

### 6. Baseline Simulation Truth (`task-4544` `puzzleSim`, `500` Classic + `500` Bomb Rain, `52,069ms`)

| Mode (`500` games) | Mean Score | Median / P95 / Max | Move Cap Hits | `S_3` Unsolvable Rate | Trophy Breakdown |
|---|---:|---:|---:|---:|---|
| **Classic** | `128,385` | `143,949` / `184,228` / `230,684` | `337 / 500` | **`0.01%`** (`10 / 83,877` trays: `0.00%` @ `0–29%`, `0.02%` @ `30–49%`, `0.04%` @ `50–69%`, `0.00%` @ `70%+`) | `286.03🏆` total (`24.90🏆` base + **`261.13🏆` `gold_cup`**) |
| **Bomb Rain** | `133,363` | — | `445 / 500` | **`0.00%`** | Live Event ruleset |

---

### 7. Phase 2 Proposed Changes (`[PROPOSED FOR USER APPROVAL]`)

> **Important**: The following two proposals modify Current Code Truth and require explicit user approval before engineering implementation.

- **`[PROPOSED FOR USER APPROVAL]` `PROP-01` — Classic Gold Cup Trophy Cap**:
  - **Rationale**: In `task-4544` endurance runs (`337/500` hitting move cap), uncapped `gold_cup` clears generated **`261.13🏆/game`** (`286.03🏆` total), inflating Classic payouts by `> 10×` above the `25🏆` base cap (`calculateClassicTrophies`).
  - **Proposed Rule**: Clamp cumulative `gold_cup` bonus trophies per run at **`<= 35🏆/run`** in Classic/Live Events (`<= 60🏆/run` upper bound ceiling; total Classic base `25🏆` + Gold Cup `<= 60🏆` target) and **`<= 15🏆/run`** in Adventure (disabled on Adventure replays). Aligned with `scoring-and-specials.md`: once the per-run cap is reached, Gold Fever **stops spawning new `gold_cup` tiles** for the remainder of that run and displays a clear HUD cap indicator.
- **`[PROPOSED FOR USER APPROVAL]` `PROP-08` — `S_3` Crowded-Board Guard, Solver Budget & Ice HP Parity**:
  - **Crowded-Board Guard (`pieces.ts:152` alignment)**: Implement the missing `occupancy >= 0.45` guard on Slots 1–2 (`strictSeeded: false`) by restricting or biasing Slot 1–2 draws toward compact shapes (`cells.length <= 3`, weight `82`) when `occupancy >= 0.45`.
  - **Solver State Budget (`250 -> 800`)**: Evaluate increasing `canTrayWaveBeSolved` `maxStates` from `250` to `800` under a strict **`<= 2ms`** per-tray mobile WebView budget. In `task-4544`, all `10 / 83,877` unsolvable trays occurred in the `30–69%` mid-occupancy band where branching factor exceeds `250` states.
  - **Ice HP Parity & Visual Alignment (`PROP-08a` Locked):** Confirm `applyAbilityBomb` piercing `2`-HP `ice` (`filled: false` in **1 hit**) as intentional paid tactical utility, while line clears and board-triggered `bomb`/`prism` thaw `iceHp: 2 -> 1` (`filled: true`) with a mandatory distinct **cracked-ice (`iceHp: 1`) visual state** (aligned with `scoring-and-specials.md` and `accessibility-requirements.md`).

---

## Formulas

### 1. Shape Selection Probability (`pickWeightedShape` — `src/engine/pieces.ts`)

**Named Expression**:
$$P(d \mid \mathcal{A}) = \frac{w_d}{\sum_{x \in \mathcal{A}} w_x}, \quad d \in \mathcal{A} \subseteq \text{SHAPE\_CATALOG}$$

**Variable Table**:

| Symbol | Type | Range | Description |
|---|---|---|---|
| $\mathcal{A}$ | set of `ShapeDef` | $\emptyset \subset \mathcal{A} \subseteq \text{SHAPE\_CATALOG}$ | Active candidate pool after mode/slot/throttle filters |
| $w_d$ | int | $\{3, 4, 5, 6, 7, 8, 10, 12\}$ | Catalog weight of polyomino $d$ |
| $\sum_{x \in \mathcal{A}} w_x$ | int | $[3, 198]$ | Sum of weights in active pool $\mathcal{A}$ (`TOTAL_WEIGHT = 198`) |
| $P(d \mid \mathcal{A})$ | float | $(0, 1]$ | Exact probability of drawing shape $d$ from pool $\mathcal{A}$ |

**Output Range**: Bounded $(0, 1]$ with $\sum_{d \in \mathcal{A}} P(d \mid \mathcal{A}) = 1$.

**Worked Example**:
- Full catalog ($\sum w_x = 198$): $P(\text{sq3}) = \frac{4}{198} \approx 0.0202$ (`2.02%`), compact pool ($\le 3$ cells) $= \frac{82}{198} \approx 0.4141$ (`41.41%`).
- After a large piece is drawn (`largeCount >= 1`), $\mathcal{A}_{\le 4}$ has weight $198 - 28 = 170$: $P(\text{sq2} \mid \mathcal{A}_{\le 4}) = \frac{12}{170} \approx 0.0706$ (`7.06%`).

---

### 2. Board Occupancy & Opener Pool Condition (`generateTray` — `src/engine/pieces.ts`)

**Named Expression**:
$$O(G) = \frac{1}{64} \sum_{r=0}^{7} \sum_{c=0}^{7} \mathbf{1}[G_{r,c}.\text{filled}], \quad \mathcal{A}_0 = \begin{cases} \mathcal{F}_{\text{open}} & \text{if } O(G) < 0.32 \land |\mathcal{F}_{\text{open}}| \ge 4 \\ \mathcal{F} & \text{otherwise} \end{cases}$$
where $\mathcal{F} = \{ d \in \text{SHAPE\_CATALOG} \mid \text{canDefFit}(G, d) \}$ and $\mathcal{F}_{\text{open}} = \{ d \in \mathcal{F} \mid 3 \le |d.\text{cells}| \le 5 \}$.

**Variable Table**:

| Symbol | Type | Range | Description |
|---|---|---|---|
| $G_{r,c}.\text{filled}$ | bool | $\{\text{true}, \text{false}\}$ | Occupancy flag at cell $(r, c)$ |
| $O(G)$ | float | $[0.0, 1.0]$ | Normalized board occupancy fraction (`filled / 64`) |
| $\mathcal{F}$ | set of `ShapeDef` | $0 \le \|\mathcal{F}\| \le 29$ | All catalog shapes with at least 1 legal placement on $G$ |
| $\mathcal{F}_{\text{open}}$ | set of `ShapeDef` | $0 \le \|\mathcal{F}_{\text{open}}\| \le 24$ | Fitting shapes with $3$ to $5$ cells |
| $\mathcal{A}_0$ | set of `ShapeDef` | $\subseteq \text{SHAPE\_CATALOG}$ | Effective Slot 0 draw pool when `strictSeeded = false` and $\|\mathcal{F}\| > 0$ |

**Output Range**: $O(G)$ is bounded $[0.0, 1.0]$ in increments of $\frac{1}{64} = 0.015625$. $\mathcal{A}_0$ is non-empty whenever $|\mathcal{F}| > 0$.

**Worked Example**:
- Suppose `20` cells are filled on $G$: $O(G) = \frac{20}{64} = 0.3125 < 0.32$. If `22` shapes of size `3..5` fit ($|\mathcal{F}_{\text{open}}| = 22 \ge 4$), Slot 0 draws exclusively from $\mathcal{F}_{\text{open}}$. At `21` filled cells, $O(G) = \frac{21}{64} = 0.328125 \ge 0.32$, so Slot 0 draws from $\mathcal{F}$.

---

### 3. Special Block Spawn Probability (`maybeAttachSpecial` — `src/engine/pieces.ts`)

**Named Expression**:
$$P(\text{type} \mid i, \text{goldSlot}, |d|) = \begin{cases} \text{gold\_cup}: 1 & \text{if } i = \text{goldSlot} \land |d| \ge 1 \\ \text{none}: 1 & \text{if } i \ne \text{goldSlot} \land (\neg\text{allowSpecials} \lor |d| < 2) \\ \text{bomb}: p_s \cdot p_b,\; \text{prism}: p_s (1 - p_b),\; \text{none}: 1 - p_s & \text{otherwise} \end{cases}$$

**Variable Table**:

| Symbol | Type | Range | Description |
|---|---|---|---|
| $i$ | int | $\{0, 1, 2\}$ | Tray slot index |
| $\text{goldSlot}$ | int | $\{-1, 0, 1, 2\}$ | `-1` when Gold Fever inactive, else `rng.nextInt(3)` |
| $\|d\|$ | int | $\{1, 2, 3, 4, 5, 6, 9\}$ | Number of cells in drawn shape $d$ |
| $\text{allowSpecials}$ | bool | $\{\text{true}, \text{false}\}$ | Mode flag enabling `bomb`/`prism` spawns (default `false`) |
| $p_s$ | float | $[0.0, 1.0]$ | `specialChance` per eligible piece (default `0.14`) |
| $p_b$ | float | $[0.0, 1.0]$ | `bombBias` conditional probability of Bomb over Prism (default `0.55`) |

**Output Range**: Discrete probability distribution bounded $[0.0, 1.0]$ summing to $1.0$ per slot.

**Worked Example**:
- Standard Classic with `allowSpecials = true`, defaults ($p_s = 0.14, p_b = 0.55$), `goldFeverActive = false`, and $d = \text{h3}$ ($|d| = 3 \ge 2$):
  - $P(\text{bomb}) = 0.14 \times 0.55 = \mathbf{0.077}$ (`7.70%`)
  - $P(\text{prism}) = 0.14 \times 0.45 = \mathbf{0.063}$ (`6.30%`)
  - $P(\text{none}) = 1 - 0.14 = \mathbf{0.860}$ (`86.00%`)
- For $d = \text{dot}$ ($|d| = 1 < 2$), $P(\text{none}) = 1.0$ unless $i = \text{goldSlot}$, in which case $P(\text{gold\_cup}) = 1.0$.

---

### 4. `S_3` Solver Search Bound & Failure Repair (`canTrayWaveBeSolved` — `src/engine/pieces.ts`)

**Named Expression**:
$$S_3(\text{tray}) = \text{Permutations}(\text{tray}_{\ne \text{null}}), \quad \text{Solved}(G, \text{tray}, M) = \mathbf{1}\!\left[\exists\, \pi \in S_3(\text{tray}),\, \exists\, \vec{x}_\pi \text{ valid on } G \text{ visited within } \le M \text{ states}\right]$$

**Variable Table**:

| Symbol | Type | Range | Description |
|---|---|---|---|
| $\text{tray}_{\ne \text{null}}$ | list of `Piece` | length $0..3$ | Non-null pieces remaining in the tray |
| $S_3(\text{tray})$ | set of sequences | $1$ to $6$ permutations | All placement orderings across remaining pieces |
| $\vec{x}_\pi$ | coord tuple | $((r_1,c_1), \dots, (r_k,c_k))$ | Sequential valid placements executing `placePieceAndResolve` |
| $M$ | int | `250` (current); `800` (`PROP-08`) | `maxStates` DFS node visit cutoff |
| $\text{Solved}$ | bool | $\{0, 1\}$ | `1` (`true`) if a valid resolving sequence is found before `visited > M` |

**Output Range**: Boolean $\{0, 1\}$ (monotonic non-decreasing in $M$: raising $M$ cannot reduce true-positive solvability).

**Worked Example**:
- On a `55%`-full board (`35` filled cells), if `tray = [sq3, rect2x3, l4_a]` fails `canTrayWaveBeSolved(G, tray, 250)`, `generateTray` draws `3` compact candidates (`<= 3` cells) plus `dot`, testing `[sq3, rect2x3, cand_j]` in order. If `cand_1 = h2` clears a row after `sq3` opens space, `Solved(G, [sq3, rect2x3, h2], 250) = 1` and `tray[2]` becomes `h2`.

---

### 5. `[PROPOSED FOR USER APPROVAL]` `PROP-01` — Classic Gold Cup Run Cap

**Named Expression**:
$$T_{\text{classic,total}}(S, G_{\text{raw}}) = T_{\text{base}}(S) + \min\!\left(C_{\text{gold}},\; G_{\text{raw}}\right), \quad T_{\text{base}}(S) = \begin{cases} 0 & S < 500 \\ \min(25, \lfloor S / 400 \rfloor) & S \ge 500 \end{cases}$$

**Variable Table**:

| Symbol | Type | Range | Description |
|---|---|---|---|
| $S$ | int | $[0, \infty)$ | Final Classic run score |
| $G_{\text{raw}}$ | int | $[0, \infty)$ | Uncapped cumulative `gold_cup` trophy payout accrued during the Classic run |
| $C_{\text{gold}}$ | int | `60` (`PROP-01`) | Proposed hard ceiling on Classic `gold_cup` bonus trophies per run |
| $T_{\text{base}}(S)$ | int | $[0, 25]$ | Base Classic score-to-trophy conversion (`calculateClassicTrophies`) |
| $T_{\text{classic,total}}$ | int | $[0, 85]$ | Total pre-potion Classic run trophies (`<= 25` base + `<= 60` Gold Cup) |

**Output Range**: Bounded `[0, 85]` 🏆 per Classic run (vs `286.03🏆` total mean observed in `task-4544`).

**Worked Example**:
- Endurance Classic run hits $S = 143{,}949$ (`task-4544` median) with uncapped Gold Cup payout $G_{\text{raw}} = 261\text{🏆}$ (`task-4544` observed mean `261.13🏆/game`):
  - $T_{\text{base}} = \min(25, \lfloor 143949 / 400 \rfloor) = 25\text{🏆}$.
  - Capped Gold Cup bonus $= \min(60, 261) = 60\text{🏆}$.
  - $T_{\text{classic,total}} = 25 + 60 = \mathbf{85\text{🏆}}$ (down from `286🏆`).

---

## Edge Cases

| Edge Case | Deterministic Handling (Current Code Truth) |
|---|---|
| **Full or Near-Full Board (`fittingDefs.length === 0`)** | No catalog shape fits on `grid`. `generateTray` skips Slot 0 guarantees and `S_3` repair (`pieces.ts:211, 234`), draws normally, and gameplay enters Game Over / Revive check (`canAnyPieceFit === false`). |
| **3-Piece Wave Unsolvable Even After `tray[2]` Repair** | If all 3 random `<= 3`-cell draws AND `dot` still fail `canTrayWaveBeSolved(..., 250)`, `tray[2]` keeps its original piece (`pieces.ts:253-257`). Accounted for `0.01%` (`10 / 83,877`) of trays in `task-4544`. |
| **Simultaneous `gold_cup` + `S_3` Slot 2 Swap** | If `goldSlot === 2` and `tray[2]` is replaced by `S_3` repair, `pieces.ts:244, 249` detects `slot2Special` and re-attaches it to `cellIdx: 0` of the compact replacement piece. |
| **Adjacent Bombs Inside `3×3` Blast** | `placePieceAndResolve` collects `bombExplosions` **before** expanding `3×3` radii (`board.ts:153-173`). A second `bomb` inside the first bomb's blast is cleared as a normal cell and does **not** chain-detonate. |
| **Prism Triggered During `S_3` Solver** | `canTrayWaveBeSolved` invokes `placePieceAndResolve(curGrid, piece, r, c)` without `rng` (`pieces.ts:288`). Any `prism` cleared inside the solver deterministically strikes candidate index `0` (top-left-most matching color outside `toStrike`), keeping DFS deterministic. |
| **Prism With `< 2` Matching Cells Outside `toStrike`** | Loop terminates early when `candidates.length === 0` (`board.ts:187`), recording only `0` or `1` `prismChains`. |
| **`ice` Thaw vs `allClear` Interaction** | When a line clear hits a `2`-HP `ice` cell, `ice` thaws to `{ filled: true, special: 'none', iceHp: 1 }` (`board.ts:207-216`), so `hasAnyFilled` remains `true` and `allClear` evaluates to `false` (even if all non-ice blocks cleared). Note: `clearedCoords` still includes the thawed coordinate for visual/audio feedback. |
| **Board `bomb` + `ice` Overlap** | A `3×3` line-triggered `bomb` adds cells to `toStrike`, so `ice` hit by a line-triggered `bomb` thaws `2 -> 1` HP (same as line clear), whereas `applyAbilityBomb` clears `ice` in **1 hit** (`board.ts:268-271`) — addressed in `PROP-08`. |
| **`seed === 0` Passed to `createRng`** | Mulberry32 remaps `state = 0` to `0x6d2b79f5` (`rng.ts:13`) so the PRNG never locks in a zero state. |
| **Duplicate `big_l` / `sq3` in One Wave** | Prevented in **both** `strictSeeded: true` and `false` by `largeCount >= 1` throttling (`pieces.ts:183, 219`). At most one `5+`-cell shape can appear per 3-piece tray. |

---

## Dependencies

- **Depends On:** None (Foundation/Core layer)
- **Depended On By:** `scoring-and-specials.md`, `vs-mmr-leagues.md`, `adventure-20-levels.md`, `daily-quests-streak.md`, `rewarded-ads.md`

---

## Tuning Knobs

| Parameter | Current Value | Safe Tuning Range | Gameplay & Balance Impact |
|---|---:|---:|---|
| `SHAPE_CATALOG` compact share (`<= 3` cells) | `82 / 198` (`41.41%`) | `35% – 50%` | Higher values increase board survivability and streak length; lower values accelerate Classic endgames. |
| `SHAPE_CATALOG` large share (`5+` cells) | `28 / 198` (`14.14%`) | `8% – 18%` | Governs spatial pressure and how often players face `big_l` / `sq3` packing puzzles. |
| `specialChance` (default when `allowSpecials: true`) | `0.14` (`14%`) | `0.08 – 0.25` | Controls frequency of `bomb`/`prism` rescue tools (`Bomb Rain` boosts `bombBias`). |
| `bombBias` (`bomb` vs `prism` split) | `0.55` (`55%` Bomb) | `0.40 – 0.80` | Higher values favor unconditional `3×3` clearing (`bomb`); lower values favor color-matching `prism` clears. |
| Opener occupancy threshold (`Slot 0`) | `< 0.32` (`>= 4` openers) | `0.25 – 0.40` | Shapes early-board momentum (`3..5`-cell pieces) on empty/opening boards. |
| `canTrayWaveBeSolved` `maxStates` | `250` (`PROP-08`: `800`) | `250 – 1,200` | Higher limits prevent false-negative solver cutoffs on mid-occupancy boards (`30–69%`); must stay `<= 2ms` on mid-range Android WebViews. |
| Crowded-board guard threshold (`PROP-08`) | Unimplemented (`0.45` comment) | `0.40 – 0.55` | Restricting/biasing Slots 1–2 to `<= 3`-cell shapes above threshold reduces `S_3` repair reliance and high-occupancy frustration. |
| Classic `gold_cup` cap (`PROP-01`) | Uncapped (`261.13🏆` sim mean) | `<= 60🏆/run` | Prevents endless Classic Gold Fever runs from eclipsing Adventure and VS trophy economies. |

---

## Acceptance Criteria

1. **Grid & Placement Integrity**: `GRID_SIZE === 8`; `canPlacePiece` rejects any out-of-bounds or `filled === true` overlap; `placePieceAndResolve` never mutates the input `grid` reference.
2. **Special Block Determinism**:
   - Line-triggered `bomb` clears `3×3` around center and never chains adjacent `bomb` cells.
   - Line-triggered `prism` selects `<= 2` same-color `filled` cells outside `toStrike`; when `rng` is omitted, choice index is deterministically `0`.
   - Line-clear and board-`bomb` hits thaw `ice` (`iceHp: 2 -> 1`, `filled: true`, `special: 'none'`); `allClear` is `false` whenever any thawed `ice` cell remains on the board.
3. **Catalog & Large-Piece Throttle**: `SHAPE_CATALOG` weights sum to `198`; no generated 3-piece tray (`strictSeeded` true or false) ever contains `>= 2` shapes with `cells.length >= 5`.
4. **VS Seed Parity (`strictSeeded: true`)**: Two independent clients initialized with the same `seed` and `TrayOptions` (`strictSeeded: true`) produce identical `shapeId`, `colorIndex`, and `special` tray sequences regardless of diverging board states.
5. **Solo `S_3` Fairness (`strictSeeded: false`)**: Whenever `fittingDefs.length > 0`, Slot 0 is guaranteed placeable on `grid`, and `S_3` repair limits unsolvable trays to `<= 0.05%` across `500+` simulated Classic runs (`0.01%` baseline verified in `task-4544`).
6. **`PROP-01` & `PROP-08` Gate Criteria (Upon Approval)**:
   - Implementing `PROP-01` bounds Classic `gold_cup` bonus to `<= 60🏆/run` (total pre-potion Classic run `<= 85🏆`).
   - Implementing `PROP-08` enforces the `occupancy >= 0.45` small-piece guard, benchmarks `canTrayWaveBeSolved(..., 800)` at `<= 2ms` p95 frame time on target Android WebView, and unifies or documents `applyAbilityBomb` vs line-clear `ice` HP parity with `scoring-and-specials.md`.
