# System GDD: Adventure 20-Level Campaign

- **System ID:** `adventure-20-levels`
- **Document Status:** Designed (Phase 2 — Includes Baseline Code Truth + `[PROPOSED FOR USER APPROVAL]` `PROP-02`)
- **Layer / Priority:** Gameplay (`P0`)
- **Package ID:** `com.kuboclash.game`
- **Authoritative Code Sources:** `src/systems/levels.ts`, `src/engine/board.ts`, `src/ui/PlayArena.tsx`, `src/ui/arena/PlayArenaEndModal.tsx`, `src/ui/App.tsx`, `tools/sim/adventureSim.ts`, `src/systems/__tests__/adventure.test.ts`
- **Linked Anchors:** [systems-index.md](file:///C:/Users/Furka/.gemini/antigravity/scratch/kuboclash-repo/design/gdd/systems-index.md), [core-systems-reverse.md](file:///C:/Users/Furka/.gemini/antigravity/scratch/kuboclash-repo/design/gdd/core-systems-reverse.md), [PHASE0_BALANCE_AUDIT.md](file:///C:/Users/Furka/.gemini/antigravity/scratch/kuboclash-repo/docs/PHASE0_BALANCE_AUDIT.md), [ECONOMY.md](file:///C:/Users/Furka/.gemini/antigravity/scratch/kuboclash-repo/docs/ECONOMY.md)

---

## Summary

The **Adventure 20-Level Campaign** is KuboClash's curated solo puzzle progression mode spanning **3 themed worlds** (`world_1` *Buzul Zirvesi* Lv 1–7, `world_2` *Volkan Çekirdeği* Lv 8–14, `world_3` *Zümrüt Saray* Lv 15–20) with **20 handcrafted `8×8` starting boards** (`ADVENTURE_LEVELS`). Each stage combines score thresholds (`targetScore` `400`–`3,400`), line-clear floors (`targetLines` `3`–`16`), `2`-HP frosted `ice` obstacle goals (`targetIceBreak` `0`–`8`), and tactical move budgets (`maxMoves` on 7 puzzle chapters: Levels `5, 8, 10, 13, 15, 18, 20`). Players earn `1★–3★` per stage (`60★` campaign maximum), unlocking **4 Milestone Star Chests** (`12★ / 25★ / 40★ / 55★` totaling **`455🏆` + `6` abilities**) while an anti-farm replay formula (`max(2, improvedStars * 5)`) prevents Stage 1 trophy grinding.

Verified `task-4544` simulation across `8,000` runs (`20 levels × 200 attempts × 2 modes`) confirms **0 levels fall below the `35%` pass threshold** (`0`-ability clear rates span `44.5%` on Level 19 up to `99.5%` on Level 1, with `1`-ability rescue pushing Levels 14/19/20 to `84.0%–86.0%`). However, `task-4544` exposes an overly generous `3★` skew (`PROP-02`): Levels `4, 5, 6, 7, 10, 11, 12, 16, 17` grant **`95%–100%` `3★`** on a win (`0%` `1★`, `0–5%` `2★`), collapsing replay motivation and accelerating trivial access to the `55★` *İmparator Yıldız Kasası*. This GDD locks the verified baseline and defines **`PROP-02` (`[PROPOSED FOR USER APPROVAL]`)** to tighten `2★/3★` thresholds on Levels `3–20` toward a **`25% 1★ / 45% 2★ / 30% 3★`** target spread without raising `1★` pass difficulty.

---

## Overview

- **Campaign Footprint:** `3` Worlds, `20` contiguous levels (`id: 1..20`), `0` energy gates or retry cooldowns (Pillar 4 compliance).
- **Session Pacing:** `2–4` minutes per attempt (`~10–30` moves depending on `targetLines` and `maxMoves`), designed for sawtooth progression alternating endurance score/line levels with move-capped tactical puzzles.
- **Total Campaign Economy Footprint (Baseline Code Truth):**
  - **Base First-Clear Trophies (`rewardTrophies` sum):** `108🏆` (World 1) + `214🏆` (World 2) + `286🏆` (World 3) = **`608🏆`**.
  - **First-Clear Star Bonus (`starBonus`):** `+0🏆` (`1★`), `+4🏆` (`2★`), `+10🏆` (`3★`) per level — up to **`+200🏆`** across 20 levels (`808🏆` total first-clear level payouts at `3★` prior to trophy potions).
  - **4 Star Chests (`ADVENTURE_STAR_CHESTS`):** `40 + 75 + 120 + 220` = **`455🏆` + `6` abilities** (`1 rotate`, `3 bomb`, `2 reroll`, `475🏆` store-equivalent value).
  - **Achievement Milestone (`ach_adventure_15` in `src/systems/achievements.ts`):** Clearing 15 levels awards **`+140🏆`**.
  - **Piggy Bank Side-Accrual (`App.tsx:1139`):** Every Adventure victory adds **`+20🏆`** to Piggy Bank storage (up to `600🏆` capacity).
  - **Grand First-Clear Campaign Yield (excluding potions & Piggy Bank):** **`1,403🏆` + `6` abilities**.

### World Progression Structure (`ADVENTURE_WORLDS`)

| World ID | Turkish Title | Short Label | Level Range | Theme ID (`themeId`) | Accent Hex | Architectural Role |
|---|---|---|---|---|---|---|
| `world_1` | `Buzul Zirvesi` | `Buzul (1-7)` | `Bölüm 1–7` | `glacier-peak` | `#38bdf8` | Onboarding: basic combos (`allowSpecials: false` on Lv 1), `2`-HP `ice` introduction (Lv 2), pre-placed `bomb` (Lv 4), first `maxMoves` wall (Lv 5), first `prism` (Lv 7) |
| `world_2` | `Volkan Çekirdeği` | `Volkan (8-14)` | `Bölüm 8–14` | `volcanic-core` | `#f97316` | Mid-game escalation: dual-bomb / dual-prism routing, `maxMoves` tactical dips (`8, 10, 13`), symmetric `8`-ice clusters, *Volkan Lordu* world boss (`2,200` / `11` lines / `8` ice) |
| `world_3` | `Zümrüt Saray` | `Zümrüt (15-20)` | `Bölüm 15–20` | `emerald-palace` | `#34d399` | Mastery finale: high endurance floors (`3,100–3,400` pts / `15–16` lines on Lv 16–17), tight `maxMoves` efficiency tests (`15, 18, 20`), and *Zümrüt İmparator* (`10` ice blocks on board, `36` moves, `75🏆`) |

---

## Player Fantasy

You are a deliberate royal tactician conquering three elemental sanctuaries—**Buzul Zirvesi**, **Volkan Çekirdeği**, and **Zümrüt Saray**—by reading pre-carved `8×8` ice formations, chaining embedded Bombs and Prisms to shatter multi-row seals, and shifting cleanly between endurance streak building and tight `maxMoves` puzzle precision to earn all `60` stars and claim the *İmparator Yıldız Kasası*.

---

## Detailed Rules

### 1. Board Setup, Piece Stream & Special Rules (`src/ui/PlayArena.tsx`, `src/systems/levels.ts`)

1. **Initial Board (`buildInitialGrid`):** Each stage initializes an `8×8` grid via `makePatternGrid(coords)` (`levels.ts:113-126`). Cells with `ice: true` spawn as `{ filled: true, colorIndex: color % 7, special: 'ice', iceHp: 2 }`. Pre-placed `bomb` and `prism` cells spawn with `iceHp: 1`.
2. **Tray Generation (`generateTray`):**
   - Adventure runs with **`strictSeeded: false`** (standard `S_3` 3-piece wave solvability guard enabled, `maxStates = 250`, opener `3..5`-cell forcing below `0.32` occupancy, large-piece throttle `<= 1` per wave).
   - Run RNG uses a fresh session seed `(Date.now() ^ Math.floor(Math.random() * 0x7fffffff)) >>> 0` (`PlayArena.tsx:576`).
   - `allowSpecials` is `false` on Level `1` (`İlk Kıvılcım`) and `true` on Levels `2–20`, with **`specialChance = 0.16`** on the opening tray (`PlayArena.tsx:582`) and **`0.18`** on subsequent refills (`PlayArena.tsx:1381`, `adventureSim.ts:766`) vs `0.12` in Classic (`bombBias = 0.55`).
   - **Gold Fever (`gold_cup`):** Reaching `newStreak >= 4` on a clearing placement activates `goldFeverTurns = 3` (`PlayArena.tsx:1248-1251`), spawning `1` `gold_cup` block per tray for the next 3 waves (`+2🏆` per cleared cube). Under **`PROP-01` (`[PROPOSED FOR USER APPROVAL]`)**, Adventure `gold_cup` bonus trophies are capped at **`<= 15🏆/run`** (disabled on Adventure replays) to prevent infinite-move stage stalling.
3. **Active Abilities:** All 3 catalog solo abilities (`rotate` `35🏆`, `reroll` `70🏆`, `bomb` `100🏆`) are permitted in Adventure (`mode !== 'vs'`).
   - **2-HP `ice` vs 1-Hit Ability Bomb Asymmetry (`board.ts:207-215` vs `268-271`):**
     - Clearing a line or triggering an in-board `bomb`/`prism` strikes an `ice` cell (`iceHp === 2`), **thawing** it to `{ filled: true, special: 'none', iceHp: 1 }` (`iceBroken += 1`) — a second clear is required to empty the cell.
     - Using the active **`3×3 Bomba`** ability (`applyAbilityBomb`) destroys `ice` cells (`filled: false`) in **1 hit** while still incrementing `iceBroken += 1` (`PlayArena.tsx:1737`), and immediately invokes `checkAdventureVictory` (`PlayArena.tsx:1765`) without consuming a placement move (`movesUsed` unchanged).

### 2. Victory, Failure & Progression Rules (`PlayArena.tsx:1143-1210, 1468-1496`)

1. **Victory Condition (`checkAdventureVictory`):** Checked immediately after every piece placement (`commitPlacement`) and after every active `applyAbilityBomb` (`handleBombCellClick`). A level is won iff **all three** conditions hold simultaneously:
   - `score >= level.targetScore`
   - `linesTotal >= level.targetLines`
   - `iceMet`: `level.targetIceBreak === 0 || iceBrokenTotal >= level.targetIceBreak || countRemainingIce(nextGrid) === 0`
2. **Failure Conditions (`maxMoves` vs `deadlock`):**
   - **Out of Moves (`outOfMoves: true`):** If victory is **not** triggered on the placement and `level.maxMoves` is defined with `movesUsed >= level.maxMoves`, the run ends after a `1,100ms` delay displaying `"Hamle Hakkı Bitti!"` (`PlayArena.tsx:1472-1492`). Note: if the final allowed move (`movesUsed === level.maxMoves`) satisfies all victory targets, **Victory takes priority** because `checkAdventureVictory` executes before the `maxMoves` check (`PlayArena.tsx:1468`).
   - **Deadlock (`!canAnyPieceFit`):** If no remaining piece in `nextTray` can legally fit on `resolved.nextGrid` (after placement or after `rotate`/`reroll`), the run ends after `1,100ms` displaying `"Hamle Kalmadı!"` (`PlayArena.tsx:1174-1210, 1494-1496`).
3. **Level Unlock & Replay Flow (`App.tsx:1121-1143, 1748-1757`):**
   - Completing `levelId` appends `levelId` to `profile.completedLevels` (if absent) and records `adventureStars[levelId] = Math.max(prevStars, stars)`.
   - First-time completion pays `round((rewardTrophies + starBonus) * trophyMult)`.
   - Replaying an already completed level pays `round(max(2, improvedStars * 5) * trophyMult)` (`App.tsx:1129`), capping flat 3★ replay farming at `2🏆` base while rewarding star-rank improvements (`+5🏆` for `1★→2★` or `2★→3★`, `+10🏆` for `1★→3★`).

### 3. Milestone Star Chests (`ADVENTURE_STAR_CHESTS` — `src/systems/levels.ts:52-85`)

| Milestone (`starsRequired`) | Chest Title | Trophy Reward | Ability Reward | Ability Count | Cumulative Stars % of `60★` |
|---:|---|---:|---|---:|---:|
| **`12★`** | `Buzul Yıldız Sandığı` | `40🏆` | `rotate` (`+1 Döndür`) | `1` | `20.0%` |
| **`25★`** | `Kor Yıldız Sandığı` | `75🏆` | `bomb` (`+1 Bomba`) | `1` | `41.7%` |
| **`40★`** | `Zümrüt Yıldız Sandığı` | `120🏆` | `reroll` (`+2 Yenile`) | `2` | `66.7%` |
| **`55★`** | `İmparator Yıldız Kasası` | `220🏆` | `bomb` (`+2 Bomba`) | `2` | `91.7%` |
| **Total (`4` Chests)** | — | **`455🏆`** | `1 rotate + 3 bomb + 2 reroll` | **`6`** (`475🏆` store value) | `55 / 60★` max needed |

### 4. Complete 20-Level Master Specification & `task-4544` Simulation Telemetry

Data below is verbatim from `src/systems/levels.ts` (`ADVENTURE_LEVELS`) combined with the verified `task-4544` `adventureSim.ts` baseline (`20 levels × 200 attempts × 2 modes = 8,000 runs`) and `docs/ECONOMY.md`.

> **Telemetry Coverage Note:** In `task-4544`, **0 levels** triggered `< 35%` pass rate (`flaggedLevelIds0Ab = []`, `flaggedLevelIds1Ab = []`). Exact per-level `0Ab%`/`1Ab%` numbers were archived in `docs/ECONOMY.md` and session telemetry for Level `1` and all Phase 2 recalibrated stages (`8, 10, 13, 14, 15, 18, 19, 20`), while Levels `4, 5, 6, 7, 10, 11, 12, 16, 17` were specifically flagged for `95%–100%` `3★` saturation (`0%` `1★`, `0–5%` `2★`). Remaining unflagged stages passed `>= 35%` in `task-4544` without individual row archival in `docs/ECONOMY.md`.

| ID | World | Turkish Title (`title`) | Subtitle (`subtitle`) | `1★` Score | `2★` Score (`×1★`) | `3★` Score (`×1★`) | `targetLines` | `targetIceBreak` | `maxMoves` | `rewardTrophies` | `allowSpecials` | Initial Board Pattern | `task-4544` `0Ab%` / `1Ab%` | `task-4544` Star / Balance Finding |
|---:|---|---|---|---|---:|---:|---:|---:|---:|---:|---:|:---:|---|---|
| **1** | `world_1` | `İlk Kıvılcım` | `400 puana ulaş ve temel komboları öğren` | `400` | `560` (`1.40×`) | `760` (`1.90×`) | `3` | `0` | `∞` | `8🏆` | `false` | `5` normal (`r=7`) | `99.5%` / `≥35%` | Healthy onboarding anchor |
| **2** | `world_1` | `Buz Kırıcı` | `4 buzlu bloğu çözerek 600 puana ulaş` | `600` | `820` (`1.37×`) | `1,080` (`1.80×`) | `4` | `4` | `∞` | `10🏆` | `true` | `4` ice | `≥35%` / `≥35%` | Unflagged (`2`-HP ice intro) |
| **3** | `world_1` | `Çapraz Ateş` | `Merkezdeki bloğu dağıt, 850 puan topla` | `850` | `1,120` (`1.32×`) | `1,450` (`1.71×`) | `6` | `4` | `∞` | `12🏆` | `true` | `4` ice + `2` normal | `≥35%` / `≥35%` | Unflagged; `PROP-02` target |
| **4** | `world_1` | `Bomba Zamanı` | `Bomba bloklarını tetikleyerek 1.100 puan yap` | `1,100` | `1,450` (`1.32×`) | `1,850` (`1.68×`) | `7` | `5` | `∞` | `15🏆` | `true` | `5` ice + `1` bomb | `≥35%` / `≥35%` | **`95%–100% 3★`** (`0% 1★`, `0–5% 2★`) |
| **5** | `world_1` | `Kuzey Duvarı` | `22 hamlede üst buz hattını kır ve 1.250 puana çık` | `1,250` | `1,600` (`1.28×`) | `2,050` (`1.64×`) | `8` | `6` | **`22`** | `18🏆` | `true` | `6` ice (`r=1`) + `2` normal | `≥35%` / `≥35%` | **`95%–100% 3★`** (`moveBonus3` shortcut) |
| **6** | `world_1` | `Kristal Kale` | `8 buz bloğunu parçala, 1.650 puana ulaş` | `1,650` | `2,100` (`1.27×`) | `2,600` (`1.58×`) | `10` | `8` | `∞` | `20🏆` | `true` | `8` ice | `≥35%` / `≥35%` | **`95%–100% 3★`** (`1.58×` low vs `10` lines) |
| **7** | `world_1` | `Buzul Muhafızı` | `Buzul Zirvesi finali: 2.000 puan ve 11 hat` | `2,000` | `2,550` (`1.28×`) | `3,150` (`1.58×`) | `11` | `8` | `∞` | `25🏆` | `true` | `8` ice + `1` prism | `≥35%` / `≥35%` | **`95%–100% 3★`** (`1.58×` low vs `11` lines) |
| **8** | `world_2` | `Kor Geçidi` | `26 hamlede lav bombasından yararlanıp 1.200 puan yap` | `1,200` | `1,650` (`1.38×`) | `2,200` (`1.83×`) | `6` | `4` | **`26`** | `24🏆` | `true` | `4` ice + `2` bomb | `83.5%` / `94.5%` | Healthy after Phase 2 `maxMoves 20→26` |
| **9** | `world_2` | `Magma Halkası` | `Çemberdeki engelleri kır ve 1.900 puana ulaş` | `1,900` | `2,400` (`1.26×`) | `3,000` (`1.58×`) | `10` | `6` | `∞` | `26🏆` | `true` | `6` ice | `≥35%` / `≥35%` | Unflagged; `PROP-02` target |
| **10** | `world_2` | `Sıcak Zincir` | `28 hamlede prizma zinciriyle 1.400 puan topla` | `1,400` | `1,950` (`1.39×`) | `2,550` (`1.82×`) | `7` | `4` | **`28`** | `28🏆` | `true` | `6` ice + `2` prism | `77.5%` / `98.5%` | **`95%–100% 3★`** (`moveBonus3` @ `≤23` moves) |
| **11** | `world_2` | `İkiz Krater` | `8 kilitli bloğu çöz ve 2.250 puanı geç` | `2,250` | `2,850` (`1.27×`) | `3,500` (`1.56×`) | `12` | `8` | `∞` | `30🏆` | `true` | `8` ice + `2` bomb | `≥35%` / `≥35%` | **`95%–100% 3★`** (`1.56×` low vs `12` lines) |
| **12** | `world_2` | `Kızgın Köprü` | `Orta köprüyü temizle ve 2.500 puana ulaş` | `2,500` | `3,150` (`1.26×`) | `3,850` (`1.54×`) | `13` | `8` | `∞` | `32🏆` | `true` | `8` ice | `≥35%` / `≥35%` | **`95%–100% 3★`** (`1.54×` low vs `13` lines) |
| **13** | `world_2` | `Kül Fırtınası` | `30 hamlede 8 hat sil ve 1.700 puan kazan` | `1,700` | `2,300` (`1.35×`) | `3,000` (`1.76×`) | `8` | `4` | **`30`** | `34🏆` | `true` | `6` ice + `1` bomb | `92.5%` / `100.0%` | High clear rate post `maxMoves 24→30` |
| **14** | `world_2` | `Volkan Lordu` | `Volkan Çekirdeği finali: 8 kilitli blok + 2.200 puan` | `2,200` | `2,900` (`1.32×`) | `3,700` (`1.68×`) | `11` | `8` | `∞` | `40🏆` | `true` | `8` ice + `1` bomb | `49.5%` / `86.0%` | Ideal boss spike (center lock removed) |
| **15** | `world_3` | `Zümrüt Avlu` | `30 hamlede 1.750 puan ve 8 hat temizliği` | `1,750` | `2,350` (`1.34×`) | `3,100` (`1.77×`) | `8` | `4` | **`30`** | `36🏆` | `true` | `6` ice + `2` prism | `76.0%` / `96.5%` | Healthy post `maxMoves 22→30` |
| **16** | `world_3` | `Kraliyet Labirenti` | `Simetrik zümrüt duvarlarını çöz, 3.100 puan topla` | `3,100` | `3,850` (`1.24×`) | `4,650` (`1.50×`) | `15` | `8` | `∞` | `38🏆` | `true` | `8` ice | `≥35%` / `≥35%` | **`95%–100% 3★`** (`1.50×` lowest ratio!) |
| **17** | `world_3` | `Prizma Tacı` | `Çapraz kırılımlarla 3.400 puana yüksel` | `3,400` | `4,200` (`1.24×`) | `5,100` (`1.50×`) | `16` | `8` | `∞` | `42🏆` | `true` | `8` ice + `1` prism + `1` bomb | `≥35%` / `≥35%` | **`95%–100% 3★`** (`1.50×` lowest ratio!) |
| **18** | `world_3` | `Kusursuz Hamle` | `32 hamlede 2.100 puan ve 9 hat barajını geç` | `2,100` | `2,800` (`1.33×`) | `3,600` (`1.71×`) | `9` | `6` | **`32`** | `45🏆` | `true` | `8` ice + `1` bomb | `76.0%` / `96.5%` | Healthy post `maxMoves 25→32` |
| **19** | `world_3` | `Muhafızların Sınavı` | `8 buz mührünü kır ve 2.400 puana ulaş` | `2,400` | `3,200` (`1.33×`) | `4,200` (`1.75×`) | `12` | `8` | `∞` | `50🏆` | `true` | `8` ice + `1` prism | `44.5%` / `84.0%` | Hardest `0Ab` endurance gate (`44.5%`) |
| **20** | `world_3` | `Zümrüt İmparator` | `Büyük Final: 36 hamlede 8 mühür kır ve 2.600 puan yap!` | `2,600` | `3,400` (`1.31×`) | `4,400` (`1.69×`) | `11` | `8` | **`36`** | `75🏆` | `true` | `10` ice + `1` bomb + `1` prism | `56.0%` / `85.5%` | Balanced grand finale (`36` moves) |

---

### 5. `[PROPOSED FOR USER APPROVAL]` — `PROP-02`: `2★/3★` Star Threshold Tightening (Levels `3–20`)

1. **Root Cause of `95%–100%` `3★` Saturation:**
   - **Endurance Score Overshoot (`Lv 4, 6, 7, 11, 12, 16, 17`):** Requiring `10–16` line clears naturally generates multi-line streak multipliers (`1.35×`–`5.0×+`) whose cumulative score exceeds `1.50×–1.58×` `targetScore` before the final line clears. Consequently, clearing the level at all almost automatically clears `threeStarScore`.
   - **Early `moveBonus3` Shortcut (`Lv 5, 10`):** In `calculateAdventureStars`, `score >= twoStarScore && movesUsed <= maxMoves - 5` promotes a `2★` score straight to `3★`. Because Phase 2 expanded `maxMoves` (`Lv 5: 22`, `Lv 10: 28`) while lowering `targetScore` (`Lv 10: 1400`), finishing in `17` or `23` moves trivially triggers `moveBonus3`.
2. **Proposed Calibration Rule (`PROP-02`):**
   - **Preserve `1★` Pass Targets Untouched:** `targetScore`, `targetLines`, `targetIceBreak`, and `maxMoves` remain **100% unchanged** so `0Ab` clear rates stay `44.5%–99.5%` (`0` paywall stages).
   - **Preserve Levels `1–2` Tutorial Curves:** Keep `İlk Kıvılcım` (`560 / 760`) and `Buz Kırıcı` (`820 / 1,080`) unchanged as welcoming early `3★` wins.
   - **Tighten `2★` and `3★` Multipliers on Levels `3–20`:**
     - **Endurance Levels (`3, 4, 6, 7, 9, 11, 12, 14, 16, 17, 19`):** Scale `twoStarScore` to `~1.30×–1.40×` `targetScore` (higher on `12–16`-line levels where streak inflation is highest) and `threeStarScore` to **`~1.65×–1.95×`** `targetScore` (e.g., lifting Level 16 & 17 from `1.50×` toward `1.75×–1.90×` so `3★` requires deliberate `isCrossClear` and high-streak Fever routing rather than passive `1×` line clears).
     - **Move-Capped Levels (`5, 8, 10, 13, 15, 18, 20`):** Scale `twoStarScore` to `~1.30×–1.40×` and `threeStarScore` to `~1.70×–1.95×`, AND tighten `moveBonus2` / `moveBonus3` margins (e.g., requiring `movesUsed <= maxMoves - 4` for `2★` and `movesUsed <= maxMoves - 8` for `3★` alongside `twoStarScore`) so speed-clearing without combo score does not bypass `3★` score skill.
   - **Target Star Distribution:** Achieve **`~25% 1★ / ~45% 2★ / ~30% 3★`** across mid/late levels (`4, 5, 6, 7, 10, 11, 12, 16, 17`), verified by re-running `tools/sim/adventureSim.ts` (`pnpm run sim`) after parameter update.

---

## Formulas

### 1. Adventure Star Evaluation (`calculateAdventureStars` — `src/systems/levels.ts:647-661`)

**Current Baseline Expression (Code Truth):**
$$B_{\text{move2}}(m, M_{\max}) = \begin{cases} m \le \max(1, M_{\max} - 2) & \text{if } M_{\max} \text{ defined} \\ \text{false} & \text{otherwise} \end{cases}$$

$$B_{\text{move3}}(m, M_{\max}) = \begin{cases} m \le \max(1, M_{\max} - 5) & \text{if } M_{\max} \text{ defined} \\ \text{false} & \text{otherwise} \end{cases}$$

$$\text{Stars}(S, m) = \begin{cases} 3 & \text{if } S \ge S_{3\star} \;\lor\; \left(S \ge S_{2\star} \land B_{\text{move3}}(m, M_{\max})\right) \\ 2 & \text{if } S \ge S_{2\star} \;\lor\; B_{\text{move2}}(m, M_{\max}) \\ 1 & \text{otherwise (assuming victory met)} \end{cases}$$

**Proposed `PROP-02` Parameterized Expression (`[PROPOSED FOR USER APPROVAL]`):**
$$B_{\text{move2}}^{\text{P2}}(m, M_{\max}) = \left(M_{\max} \text{ defined}\right) \land \left(m \le \max(1, M_{\max} - \Delta_{2\star})\right), \quad \Delta_{2\star} \in \{3, 4\}$$
$$B_{\text{move3}}^{\text{P2}}(m, M_{\max}) = \left(M_{\max} \text{ defined}\right) \land \left(m \le \max(1, M_{\max} - \Delta_{3\star})\right), \quad \Delta_{3\star} \in \{7, 8\}$$
With $S_{2\star} \approx \text{round}_{50}(k_{2\star} \cdot S_{1\star})$ ($k_{2\star} \in [1.25, 1.40]$) and $S_{3\star} \approx \text{round}_{50}(k_{3\star} \cdot S_{1\star})$ ($k_{3\star} \in [1.60, 1.95]$).

**Variable Table:**

| Symbol | Type | Range | Description |
|---|---|---|---|
| $S$ | int | $[S_{1\star}, \infty)$ | Final score upon satisfying Adventure victory conditions |
| $m$ | int | $[1, M_{\max}]$ | Placement moves used (`movesUsed`; `applyAbilityBomb` does not increment $m$) |
| $M_{\max}$ | int \| undef | $\{22, 26, 28, 30, 32, 36\}$ | Optional `maxMoves` limit on tactical chapters (`5, 8, 10, 13, 15, 18, 20`) |
| $S_{1\star}, S_{2\star}, S_{3\star}$ | int | $400 \le S_{1\star} < S_{2\star} < S_{3\star}$ | Level's `targetScore`, `twoStarScore`, and `threeStarScore` |
| $\Delta_{2\star}, \Delta_{3\star}$ | int | `[2..4]`, `[5..8]` | Remaining-moves margin for speed star promotion (`2`/`5` baseline; `3–4`/`7–8` proposed in `PROP-02`) |

**Output Range:** Integer in `{1, 2, 3}` on victory (`0` prior to completion).

**Worked Example (Level 5 `Kuzey Duvarı`, $M_{\max}=22$, $S_{1\star}=1250$, $S_{2\star}=1600$, $S_{3\star}=2050$):**
- **Baseline:** Player wins with $S = 1620$ in $m = 17$ moves: $17 \le 22 - 5 = 17 \implies B_{\text{move3}} = \text{true}$, and $1620 \ge 1600 \implies \mathbf{3\star}$ despite scoring `430` points below `threeStarScore`.
- **Under `PROP-02` ($\Delta_{3\star} = 8$, $S_{2\star} = 1700$, $S_{3\star} = 2250$):** Same $S = 1620, m = 17$: $1620 < 1700$, and $17 \le 22 - 4 = 18 \implies B_{\text{move2}}^{\text{P2}} = \text{true} \implies \mathbf{2\star}$ (preserving replay incentive to hit $2,250$ or finish in $\le 14$ moves for $3\star$).

---

### 2. First-Clear & Anti-Farm Replay Payout (`handleAdventureWin` — `App.tsx:1121-1143`, `PlayArena.tsx:1153-1161`)

**Named Expression:**
$$\text{Bonus}_{\star}(\star) = \begin{cases} 10 & \text{if } \star = 3 \\ 4 & \text{if } \star = 2 \\ 0 & \text{if } \star = 1 \end{cases}$$

$$\Delta\star = \max(0,\; \star - \star_{\text{prev}})$$

$$T_{\text{adv}} = \text{round}\left(M_{\text{potion}} \cdot \begin{cases} \max(2,\; 5 \cdot \Delta\star) & \text{if } \text{alreadyDone} = \text{true} \\ R_{\text{base}} + \text{Bonus}_{\star}(\star) & \text{if } \text{alreadyDone} = \text{false} \end{cases}\right)$$

**Variable Table:**

| Symbol | Type | Range | Description |
|---|---|---|---|
| $\star, \star_{\text{prev}}$ | int | $\{1,2,3\}$, $\{0,1,2,3\}$ | Current run star rating and previous best stored in `adventureStars[levelId]` |
| $\Delta\star$ | int | $[0, 3]$ | Net star improvement (`improvedStars`) |
| $R_{\text{base}}$ | int | `[8, 75]` | Level's `rewardTrophies` |
| $M_{\text{potion}}$ | float | `{1.0, 1.2, 1.5}` | Active Trophy Boost potion multiplier (`getActiveTrophyMultiplier`) |
| $T_{\text{adv}}$ | int | $[2, 128]$ | Trophies credited to `profile.trophies` (plus `+20🏆` into Piggy Bank) |

**Output Range:** Unboosted first clear `[8, 85]🏆` (`Lv 1 @ 1★ = 8🏆`, `Lv 20 @ 3★ = 85🏆`); unboosted replay `[2, 10]🏆` (`2🏆` when $\Delta\star = 0$, `5🏆` when $\Delta\star = 1$, `10🏆` when $\Delta\star = 2$).

**Worked Example:**
- First-time completion of Level 14 (`rewardTrophies = 40`) at `2★` with no potion ($M_{\text{potion}} = 1.0$): $(40 + 4) \cdot 1.0 = \mathbf{44\text{🏆}}$.
- Replaying Level 14 later and improving `2★ → 3★` ($\Delta\star = 1$): $\max(2, 5 \cdot 1) = \mathbf{5\text{🏆}}$.
- Replaying Level 14 again at `3★` ($\Delta\star = 0$): $\max(2, 5 \cdot 0) = \mathbf{2\text{🏆}}$ (anti-farm floor).

---

### 3. Total Adventure Stars & Chest Eligibility (`getTotalAdventureStars`, `claimAdventureStarChest` — `levels.ts:663-706`)

**Named Expression:**
$$\star_{\text{level}}(l) = \begin{cases} \min(3, \lfloor s_l \rfloor) & \text{if } s_l \text{ is number} \land s_l \ge 1 \\ 1 & \text{if } l \in \text{completedLevels} \\ 0 & \text{otherwise} \end{cases}, \qquad \star_{\text{total}} = \sum_{l=1}^{20} \star_{\text{level}}(l)$$

$$\text{Eligible}(c) \iff \left(\star_{\text{total}} \ge c.\text{starsRequired}\right) \land \left(c.\text{starsRequired} \notin \text{claimedStarChests}\right)$$

**Output Range:** $\star_{\text{total}} \in [0, 60]$ across 20 levels; 4 discrete chest milestones `{12, 25, 40, 55}`.

**Worked Example:**
- A player completes Levels `1–12` at `3★` each ($\star_{\text{total}} = 36★$). They qualify for Chest `12★` (`40🏆 + 1 Rotate`) and Chest `25★` (`75🏆 + 1 Bomb`), remain `4★` short of Chest `40★`, and cannot re-claim either unlocked chest (`claimedStarChests` guard).

---

## Edge Cases

1. **Missing UI Entry for Star Chests & Level Selection (`src/ui/App.tsx:1145, 1748-1757`):**
   - `handleClaimStarChest` (`App.tsx:1145-1156`) and `claimAdventureStarChest` (`levels.ts:679-706`) are fully implemented in logic/tests, **yet `handleClaimStarChest` is currently unwired from any UI modal**, and `HomeScreen`'s `onStartAdventure` button jumps straight to `Math.min(20, Math.max(1, ...completedLevels.map(n => n + 1)))`. Consequently, players currently have no in-game Adventure Map modal to (a) claim the 4 Milestone Star Chests (`455🏆 + 6 abilities`), or (b) revisit Levels `1–19` to upgrade `1★/2★` clears to `3★`. Wiring an Adventure Level Select & Star Chest drawer is required to realize `PROP-02`'s replay loop in production UI.
2. **Simultaneous Final Move Victory vs `maxMoves` Exhaustion (`PlayArena.tsx:1468-1492`):**
   - `checkAdventureVictory` runs *before* the `movesUsed >= level.maxMoves` check. If a player hits all targets on move `22/22` (Level 5) or `36/36` (Level 20), they **win** cleanly rather than failing `outOfMoves`.
3. **Final Move `maxMoves` vs Tray Deadlock Ordering:**
   - The `movesUsed >= level.maxMoves` check (`PlayArena.tsx:1472`) runs *before* `!canAnyPieceFit(resolved.nextGrid, nextTray)` (`PlayArena.tsx:1494`). Thus exhausting `maxMoves` emits `outOfMoves: true` (`"Hamle Hakkı Bitti!"`), never misreporting `"Hamle Kalmadı!"`.
4. **Victory via Active `applyAbilityBomb` (`PlayArena.tsx:1765`):**
   - Triggering the `3×3 Bomba` ability breaks `ice` in **1 hit** (`iceBroken += 1`) and calls `checkAdventureVictory` without incrementing `movesUsed`. If the player already met `targetScore` and `targetLines` and only lacked 1 `ice` break at `maxMoves - 1`, using a Bomb wins the level with `0` additional moves consumed.
5. **Dual-Condition Ice Satisfaction (`iceBrokenTotal >= targetIceBreak || countRemainingIce(nextGrid) === 0`):**
   - On levels where `targetIceBreak` is smaller than actual ice blocks placed on the starting grid (Levels `10, 13, 15`: `6` ice on board vs `targetIceBreak = 4`; Level `18`: `8` ice vs `targetIceBreak = 6`; Level `20`: `10` ice vs `targetIceBreak = 8`), breaking any `targetIceBreak` ice blocks satisfies `iceMet` even if unthawed ice remains elsewhere on the board. Conversely, if a board somehow had fewer remaining ice cells than `targetIceBreak`, clearing all remaining ice (`countRemainingIce === 0`) still satisfies `iceMet`.
6. **Legacy Save Backfill in `getLevelStars` (`levels.ts:663-669`):**
   - Older saves containing `completedLevels` entries without `adventureStars[levelId]` automatically default to `1★` per completed level (`return profile.completedLevels.includes(levelId) ? 1 : 0`), ensuring backward compatibility with Star Chest totals.
7. **Sequential `onNextLevel` Clamping at Level 20 (`PlayArenaEndModal.tsx:467`):**
   - `level.id < ADVENTURE_LEVELS.length` hides `"Sonraki Bölüm"` on Level 20 (`Zümrüt İmparator`) and displays `"Tekrar Oyna"` instead; `HomeScreen` `nextLvl` clamps at `20`.

---

## Dependencies

Per [systems-index.md](file:///C:/Users/Furka/.gemini/antigravity/scratch/kuboclash-repo/design/gdd/systems-index.md):

- **Depends On:** `core-puzzle-and-pieces.md`, `scoring-and-specials.md`
- **Depended On By:** `daily-quests-streak.md`, `kubo-pass.md`, `piggy-bank.md`

### Dependency Contract Summary

| Direction | GDD / System | Concrete Interface & Shared State |
|---|---|---|
| **Upstream (`Depends On`)** | `core-puzzle-and-pieces.md` | Consumes `8×8` `Grid`, `makePatternGrid` cell schema (`ice` with `iceHp: 2`, `bomb`, `prism`), `placePieceAndResolve`, `countRemainingIce`, and `generateTray` (`strictSeeded: false`, `S_3` guard, `goldFeverActive`). |
| **Upstream (`Depends On`)** | `scoring-and-specials.md` | Consumes `calculateMoveScore` (`12×` streak cap, `COMBO_GRACE_MOVES = 2`), `applyAbilityBomb` (`1`-hit ice clear), `gold_cup` (`+2🏆`), and `getActiveTrophyMultiplier` potions (`+20%`/`+50%`). |
| **Downstream (`Depended On By`)** | `daily-quests-streak.md` | `PlayArena.tsx:1165` emits `reportSessionOnce('adventure', score, won)` feeding `q_adv_win_1` (*Macera Kaşifi*, `adventure_clears`), `q_lines_12` (`lines_cleared`), and `q_combo_3` (`max_combo`). |
| **Downstream (`Depended On By`)** | `kubo-pass.md` | Every Adventure win or loss calls `awardKuboPassXp` (`calculatePassXpGain`: `15..240` XP/run, `+40` win vs `+12` loss bonus). |
| **Downstream (`Depended On By`)** | `piggy-bank.md` | `handleAdventureWin` (`App.tsx:1139`) unconditionally invokes `addPiggyBankTrophies(base, 20)` on every Adventure victory (`+20🏆` toward `600🏆` Piggy cap). |

---

## Tuning Knobs

| Knob / Constant | Source File | Current Baseline | Proposed / Safe Range | Gameplay & Economy Impact |
|---|---|---|---|---|
| `twoStarScore` Multiplier (`k_2★`) | `src/systems/levels.ts` | `1.24× – 1.40×` | **`1.25× – 1.40×`** *(PROP-02: raise Lv 6,7,9,11,12,16,17)* | Gates `2★` above baseline `targetScore`; prevents automatic `2★` on minimum-line wins |
| `threeStarScore` Multiplier (`k_3★`) | `src/systems/levels.ts` | `1.50× – 1.90×` (`1.50×` on Lv 16–17) | **`1.60× – 1.95×`** *(PROP-02 on Lv 3–20)* | Primary lever to shift `95%–100% 3★` levels down to **`~30% 3★`** without harming `1★` pass rate |
| `moveBonus2` / `moveBonus3` Margin | `src/systems/levels.ts:652-653` | `maxMoves - 2` / `maxMoves - 5` | **`maxMoves - (3..4)` / `maxMoves - (7..8)`** *(PROP-02)* | Closes the Lv 5 & Lv 10 `3★` speed-clear loophole while still rewarding true move mastery |
| Adventure `specialChance` | `PlayArena.tsx:582, 1381`, `adventureSim.ts:766` | `0.16` initial / `0.18` refills | `0.14 – 0.20` | Above `0.20` trivializes `8`-ice boards via random Bombs; below `0.12` spikes `0Ab` deadlocks on Lv 14/19 |
| `ADVENTURE_STAR_CHESTS` Thresholds | `src/systems/levels.ts:52-85` | `12★ / 25★ / 40★ / 55★` (`455🏆 + 6 ab`) | `12–15★ / 26–30★ / 42–45★ / 55–58★` | Under `PROP-02` (`25/45/30%` spread), first-pass clears yield ~`41★`, requiring targeted replays to reach `55★` |
| Anti-Farm Replay Base Floor | `App.tsx:1129`, `PlayArena.tsx:1160` | `max(2, improvedStars * 5)` | `floor 1–3`, `step 4–8` | Neutralizes Stage 1 `3★` grinding (`2🏆`/run) while rewarding star upgrades (`+5🏆`/`+10🏆`) |
| `goldFeverTurns` Streak Trigger | `PlayArena.tsx:1248` | `newStreak >= 4` (`3` waves) | `3 – 5` | Fuels `+2🏆` Gold Cubes during mid/late endurance stages (`Lv 11–17`) |
| `adventureSim` Flag Threshold | `tools/sim/adventureSim.ts:825` | `< 35%` (`0Ab` / `1Ab`) | `30% – 40%` | Automated CI guardrail ensuring zero paywall/deadlock bottlenecks |

---

## Acceptance Criteria

1. **20-Level Structural Integrity (Existing `adventure.test.ts` + Data Contract):**
   - **GIVEN** `ADVENTURE_LEVELS` and `ADVENTURE_WORLDS` in `src/systems/levels.ts`, **WHEN** validated by unit tests, **THEN** `ADVENTURE_WORLDS` defines exactly `3` worlds (`world_1`, `world_2`, `world_3`), `ADVENTURE_LEVELS` contains `20` contiguous levels (`id: 1..20`), every level satisfies `targetScore < twoStarScore < threeStarScore`, `7` tactical levels define `maxMoves` (`5:22, 8:26, 10:28, 13:30, 15:30, 18:32, 20:36`), and every `buildInitialGrid()` returns a valid `8×8` grid.
2. **Pass-Rate Safety Floor (`adventureSim.ts`):**
   - **GIVEN** a deterministic run of `tools/sim/adventureSim.ts` (`>= 200` attempts per level per mode), **WHEN** evaluating `0`-ability and `1`-ability clear rates across all `20` levels, **THEN** `flaggedLevelIds0Ab` and `flaggedLevelIds1Ab` are both empty (`0` levels `< 35%`), confirming Level 19 (`>= 44.5%` `0Ab`) and Level 14 (`>= 49.5%` `0Ab`) remain fair without paywalls.
3. **`PROP-02` Star Distribution Target (Upon Approval & Implementation):**
   - **GIVEN** `PROP-02` `2★/3★` thresholds applied to Levels `3–20`, **WHEN** `adventureSim.ts` evaluates `star1Pct0Ab`, `star2Pct0Ab`, and `star3Pct0Ab` across Levels `4, 5, 6, 7, 10, 11, 12, 16, 17`, **THEN** `0` mid/late levels exceed `55%` `3★` rate on `0Ab` wins (eliminating `95%–100%` `3★` saturation) and the campaign-wide `3–20` win distribution converges within tolerance of **`25% 1★ / 45% 2★ / 30% 3★`**.
4. **Anti-Farm Replay & Star Chest Idempotency:**
   - **GIVEN** a completed level at `prevStars = 2` (`rewardTrophies = 30`), **WHEN** replayed and cleared at `stars = 2` vs `stars = 3`, **THEN** `stars = 2` (`improvedStars = 0`) awards `2🏆` base (`max(2, 0)`), `stars = 3` (`improvedStars = 1`) awards `5🏆` base (`max(2, 5)`), and `claimAdventureStarChest` grants each milestone (`12, 25, 40, 55`) at most once (`null` on repeat call).
5. **Victory Priority & `applyAbilityBomb` Ice Resolution:**
   - **GIVEN** an Adventure level with `maxMoves` remaining `= 1` where the player needs `1` more `ice` break (`targetScore` and `targetLines` already met), **WHEN** the player either clears the final `ice` on their last move (`movesUsed === maxMoves`) OR uses an active `3×3 Bomba` ability on that `ice` cell, **THEN** `checkAdventureVictory` resolves as **Victory** (`adventure_win`) rather than triggering `outOfMoves`.
6. **Map / Star Chest UI Wiring Gate (Pre-Release Requirement):**
   - **GIVEN** `handleClaimStarChest` (`src/ui/App.tsx:1145`) and `ADVENTURE_STAR_CHESTS`, **WHEN** Adventure UI integration is completed in Phase 3/4, **THEN** players can inspect all `3` worlds (`1–20`), replay any cleared level `< 3★`, and claim unlocked Star Chests (`12★ / 25★ / 40★ / 55★`) directly from the Adventure progression UI.
