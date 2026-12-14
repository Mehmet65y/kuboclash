# KuboClash Economy Balance & Fair-Play Specification

> **Status:** Work Package 2A Audit & Balance Baseline  
> **Scope:** Adventure Progression, League/MMR Economy, Daily Loops, Kubo Pass, Trophy Faucets vs. Sinks, 7-Day F2P Progression Model, and Fair Piece Generation (`generateTray`) Audit  
> **Canonical Sources:** `src/systems/levels.ts`, `src/engine/scoring.ts`, `src/systems/vsModes.ts`, `src/systems/dailyQuests.ts`, `src/systems/kuboPass.ts`, `src/systems/themes.ts`, `src/systems/economy.ts`, `src/systems/storeBundles.ts`, `src/systems/luckyWheel.ts`, `src/systems/dailyTournament.ts`, `src/systems/clubSystem.ts`, `src/systems/liveEvents.ts`, `src/systems/achievements.ts`, `src/systems/rewardedAds.ts`, `src/systems/piggyBank.ts`, `src/engine/pieces.ts`, `src/ui/App.tsx`

---

## 1. Currency & Progression Resource Overview

| Resource | Starting Value | Primary Faucets | Primary Sinks | Reset / Cap Rules |
|---|---:|---|---|---|
| **Trophies (🏆)** | `30` (`createDefaultProfile`) | Classic, Adventure + Star Chests, 1v1 VS, Daily Quests + Chest, 7-Day Streak, Kubo Pass, Achievements, Daily Table, Club Chest, Live Events, Free Wheel, Rewarded Ads, IAP Bundles | Themes (`750–5,500`), Block Skins (`650–7,200`), Abilities (`35–100`), Kubo Pass Gold (`250`), Paid Wheel Spin (`90`) | No hard cap; permanent accumulation |
| **Kubo Pass XP** | `0` | Any Classic, Adventure, or VS match (`calculatePassXpGain`) | Unlocks Tiers `1–20` (`120` XP/tier) | `15–240` XP/match; capped at `2,520` XP; resets monthly (`vsSeasonId`) |
| **VS Rating (MMR)** | `150` | Ranked 1v1 VS wins & draws | Ranked 1v1 VS losses (with streak & league-floor cushions) | Unlocks VS brackets (`300`, `700`); monthly soft reset (`calculateSeasonSoftResetMmr`) |
| **Adventure Stars (★)** | `0` | Completing Adventure levels `1–20` (`1–3`★ per level) | Unlocks 4 Star Chests (`12`, `25`, `40`, `55`★) | Max `60`★ (`20 × 3`★) |
| **Abilities** | `2` Rotate, `1` Reroll, `1` Bomb (`0` Hold) | Daily Quests, 7-Day Streak, Star Chests, Kubo Pass, Club Chest, Daily Table, Live Events, Wheel/Ads, Shop (`35/70/100`🏆) | Tactical use in Classic & Adventure (`handleConsumeAbility`) | Consumable; disabled in 1v1 VS |
| **Piggy Bank** | `120` stored | `+10/+18` (Classic), `+20` (Adventure), `+10/+25` (VS) | Breaking bank (`₺29,99` IAP when `>= 250`🏆) | Capacity `600`🏆 |

---

## 2. Adventure Mode (20 Levels & 4 Star Chests)

### 2.1 Star Threshold & Payout Rules
- **Victory condition** (`PlayArena.tsx`): `score >= targetScore`, `lines >= targetLines`, and (`targetIceBreak === 0` OR `iceBroken >= targetIceBreak` OR `remainingIce === 0`).
- **Star formula** (`calculateAdventureStars` in `src/systems/levels.ts`):
  - `moveBonus3 = maxMoves ? movesUsed <= Math.max(1, maxMoves - 5) : false`
  - `moveBonus2 = maxMoves ? movesUsed <= Math.max(1, maxMoves - 2) : false`
  - **3★**: `score >= threeStarScore` OR (`score >= twoStarScore && moveBonus3`)
  - **2★**: `score >= twoStarScore` OR `moveBonus2`
  - **1★**: Clear meets minimum level objectives
- **First-clear Trophy payout** (`handleAdventureWin` in `src/ui/App.tsx`):
  - `1★`: `rewardTrophies + 0`
  - `2★`: `rewardTrophies + 4`
  - `3★`: `rewardTrophies + 10`
- **Replay payout** (when `completedLevels.includes(levelId)`): `Math.max(2, improvedStars * 5)` (where `improvedStars = max(0, newStars - prevStars)`), multiplied by any active Trophy Potion (`1.0× / 1.2× / 1.5×`). Also adds `+20`🏆 to Piggy Bank on every win.

### 2.2 Complete 20 Adventure Levels Table

| Lv | World | Title | Target Score | 2★ Score | 3★ Score | Target Lines | Ice Break | Max Moves | Specials | Base 🏆 (1★) | 2★ 🏆 (+4) | 3★ 🏆 (+10) |
|---:|---|---|---:|---:|---:|---:|---:|---:|:---:|---:|---:|---:|
| 1 | Buzul Zirvesi (1–7) | İlk Kıvılcım | 400 | 560 | 760 | 3 | 0 | — | No | 8 | 12 | 18 |
| 2 | Buzul Zirvesi (1–7) | Buz Kırıcı | 600 | 820 | 1,080 | 4 | 4 | — | Yes | 10 | 14 | 20 |
| 3 | Buzul Zirvesi (1–7) | Çapraz Ateş | 850 | 1,120 | 1,450 | 6 | 4 | — | Yes | 12 | 16 | 22 |
| 4 | Buzul Zirvesi (1–7) | Bomba Zamanı | 1,100 | 1,450 | 1,850 | 7 | 5 | — | Yes | 15 | 19 | 25 |
| 5 | Buzul Zirvesi (1–7) | Kuzey Duvarı | 1,250 | 1,600 | 2,050 | 8 | 6 | 22 | Yes | 18 | 22 | 28 |
| 6 | Buzul Zirvesi (1–7) | Kristal Kale | 1,650 | 2,100 | 2,600 | 10 | 8 | — | Yes | 20 | 24 | 30 |
| 7 | Buzul Zirvesi (1–7) | Buzul Muhafızı | 2,000 | 2,550 | 3,150 | 11 | 8 | — | Yes | 25 | 29 | 35 |
| 8 | Volkan Çekirdeği (8–14) | Kor Geçidi | 1,500 | 1,950 | 2,450 | 8 | 4 | 20 | Yes | 24 | 28 | 34 |
| 9 | Volkan Çekirdeği (8–14) | Magma Halkası | 1,900 | 2,400 | 3,000 | 10 | 6 | — | Yes | 26 | 30 | 36 |
| 10 | Volkan Çekirdeği (8–14) | Sıcak Zincir | 1,850 | 2,350 | 2,950 | 9 | 6 | 22 | Yes | 28 | 32 | 38 |
| 11 | Volkan Çekirdeği (8–14) | İkiz Krater | 2,250 | 2,850 | 3,500 | 12 | 8 | — | Yes | 30 | 34 | 40 |
| 12 | Volkan Çekirdeği (8–14) | Kızgın Köprü | 2,500 | 3,150 | 3,850 | 13 | 8 | — | Yes | 32 | 36 | 42 |
| 13 | Volkan Çekirdeği (8–14) | Kül Fırtınası | 2,300 | 2,950 | 3,650 | 11 | 6 | 24 | Yes | 34 | 38 | 44 |
| 14 | Volkan Çekirdeği (8–14) | Volkan Lordu | 2,900 | 3,650 | 4,400 | 15 | 10 | — | Yes | 40 | 44 | 50 |
| 15 | Zümrüt Saray (15–20) | Zümrüt Avlu | 2,400 | 3,050 | 3,800 | 10 | 6 | 22 | Yes | 36 | 40 | 46 |
| 16 | Zümrüt Saray (15–20) | Kraliyet Labirenti | 3,100 | 3,850 | 4,650 | 15 | 8 | — | Yes | 38 | 42 | 48 |
| 17 | Zümrüt Saray (15–20) | Prizma Tacı | 3,400 | 4,200 | 5,100 | 16 | 8 | — | Yes | 42 | 46 | 52 |
| 18 | Zümrüt Saray (15–20) | Kusursuz Hamle | 3,000 | 3,750 | 4,600 | 13 | 8 | 25 | Yes | 45 | 49 | 55 |
| 19 | Zümrüt Saray (15–20) | Muhafızların Sınavı | 3,800 | 4,700 | 5,700 | 18 | 10 | — | Yes | 50 | 54 | 60 |
| 20 | Zümrüt Saray (15–20) | Zümrüt İmparator | 4,200 | 5,200 | 6,400 | 18 | 12 | 28 | Yes | 75 | 79 | 85 |
| **Total** | **3 Worlds** | **20 Levels** | — | — | — | — | — | — | — | **608** | **688** | **808** |

### 2.3 Adventure Star Chests (`ADVENTURE_STAR_CHESTS`)

| Stars Required | Chest Name | Trophy Payout | Ability Payout | Ability Store Value | Total Trophy-Equiv Value |
|---:|---|---:|---|---:|---:|
| 12★ | Buzul Yıldız Sandığı | +40 🏆 | +1 Döndür (`rotate`) | 35 🏆 | 75 🏆 |
| 25★ | Kor Yıldız Sandığı | +75 🏆 | +1 Bomba (`bomb`) | 100 🏆 | 175 🏆 |
| 40★ | Zümrüt Yıldız Sandığı | +120 🏆 | +2 Yenile (`reroll`) | 140 🏆 | 260 🏆 |
| 55★ | İmparator Yıldız Kasası | +220 🏆 | +2 Bomba (`bomb`) | 200 🏆 | 420 🏆 |
| **Total (60★ max)** | **4 Chests** | **+455 🏆** | **1 Rotate, 2 Reroll, 3 Bomb** | **475 🏆** | **930 🏆** |

**Total Adventure Campaign Payout (20 Levels @ 3★ + 4 Chests):** `808 + 455 = 1,263` 🏆 + 6 abilities (`475`🏆 equiv).

---

## 3. League Tiers, MMR Reset & Scoring Curves

### 3.1 8 League Tiers (`LEAGUE_TIERS` in `src/engine/scoring.ts`)

> **Important Cross-System Note:** Despite the field name `weeklyRewardTrophies` in `LEAGUE_TIERS`, `loadProfile()` and `settleVsSeason()` pay this league reward at **monthly VS Season rollover** (`vsSeasonId`), while **weekly Classic settlement** (`settleWeeklyPeriod` in `economy.ts`) uses `weeklyBestScore` thresholds (`800` → `45`🏆, `2,500` → `110`🏆, `4,850` → `180`🏆, `>6,840` → `300`🏆 + `golden-empire` theme).

| Tier | ID | Badge | League Name | Min MMR | Season Payout (🏆) | Win MMR Climb Scale | Monthly Soft Reset Formula (`calculateSeasonSoftResetMmr`) | Soft-Reset Range |
|---:|---|---|---|---:|---:|---:|---|---|
| 1 | `bronze` | 🥉 | Bronz Ligi | 0 | 20 | 1.00× | `min(mmr, 150)` | 0 – 150 |
| 2 | `silver` | 🥈 | Gümüş Ligi | 300 | 45 | 1.00× | `250 + round((mmr - 300) * 0.25)` | 250 – 350 |
| 3 | `gold` | 🥇 | Altın Ligi | 700 | 90 | 0.92× | `450 + round((mmr - 700) * 0.30)` | 450 – 600 |
| 4 | `diamond` | 💎 | Elmas Ligi | 1,200 | 160 | 0.86× | `700 + round((mmr - 1200) * 0.35)` | 700 – 910 |
| 5 | `master` | ⚜️ | Usta Ligi | 1,800 | 240 | 0.80× | `950 + round((mmr - 1800) * 0.25)` | 950 – 1,125 |
| 6 | `grandmaster` | 🔥 | Büyük Usta | 2,500 | 330 | 0.74× | `1125 + round((mmr - 2500) * 0.25)` | 1,125 – 1,325 |
| 7 | `legend` | ⚔️ | Efsane Ligi | 3,300 | 440 | 0.68× | `1325 + min(475, round((mmr - 3300) * 0.22))` | 1,325 – 1,523 |
| 8 | `emperor` | 👑 | İmparator Ligi | 4,200 | 600 | 0.68× | `1325 + min(475, round((mmr - 3300) * 0.22))` | 1,523 – 1,800 (cap) |

### 3.2 1v1 VS Arena Brackets (`VS_ARENA_TIERS` in `src/systems/vsModes.ts`)

| Bracket ID | Name | Target Score | Duration | Min MMR | Base Win 🏆 | Max Speed Mult | Max Win 🏆 (1.0× / 1.25× Challenge) | Max Consolation 🏆 (`>=25%` score) | Base MMR Win / Loss |
|---|---|---:|---:|---:|---:|---:|---:|---:|---:|
| `blitz_1000` | Hızlı Düello | 1,000 | 60s | 0 | 6 | 1.8× | 11 / 14 | 2 | +14 / -12 |
| `standard_1500` | Standart Arena | 1,500 | 90s | 0 | 10 | 2.2× | 22 / 28 | 4 | +18 / -15 |
| `master_2500` | Usta Müsabaka | 2,500 | 120s | 300 | 18 | 2.6× | 47 / 59 | 6 | +22 / -19 |
| `legend_4000` | Efsane Finali | 4,000 | 150s | 700 | 30 | 3.0× | 90 / 113 | 10 | +28 / -24 |

- **VS Modifiers & Anti-Abuse**:
  - **Speed tiers**: Remaining time `>=60%` → `maxSpeedMultiplier` (+9 MMR); `>=40%` → `1 + span*0.6` (+5 MMR); `>=20%` → `1 + span*0.3` (+2 MMR); `<20%` → `1.0×` (+0 MMR).
  - **Room scaling**: `ranked = 1.0×` trophies + full MMR; `public_room = 0.5×` trophies + `0` MMR; `private_room = 0.4×` trophies + `0` MMR (challenge bonus forced to `1.0×` in non-ranked rooms).
  - **Draw**: `max(2, round(baseWin * 0.45 * roomScale))` trophies, `+4` MMR (ranked only).
  - **Anti-AFK & Loss Protection**: Consolation requires `playerScore / targetScore >= 0.25`. Loss MMR is softened by consecutive loss streak (`1.0×`, `0.80×`, `0.65×`), close-match effort (`0.80×` if `>=75%` target), and a 1-match league-floor cushion (stops at `floor`, next loss at `floor` demotes).

### 3.3 Classic Scoring & Trophy Conversion (`src/engine/scoring.ts`)
- **Streak multiplier formula**: $M(s) = \min\!\big(30,\, \text{round}_2(1 + 0.35(s - 1) + 0.04(s - 1)(s - 2))\big)$ for $s \ge 2$, else $1.00$ (`COMBO_GRACE_MOVES = 2` non-clearing setup moves tolerated before reset).
  - Worked values: $s=1 \to 1.00\times$, $s=2 \to 1.35\times$, $s=3 \to 1.78\times$, $s=6 \to 3.55\times$, $s=10 \to 7.03\times$, $s=15 \to 13.18\times$, $s\ge 22 \to 30.00\times$ (cap).
- **Classic Trophy formula**: `calculateClassicTrophies(score) = score < 500 ? 0 : Math.min(25, Math.floor(score / 400))`
  - Worked values: `0–499` → `0`🏆; `500–799` → `1`🏆; `1,200` → `3`🏆; `2,400` → `6`🏆; `4,000` → `10`🏆; `10,000+` → `25`🏆 (hard cap per run).
- **Gold Fever bonus** (`PlayArena.tsx`): Active for 3 trays whenever `streak >= 4` on a line clear (non-VS); clearing a `gold_cup` cell awards `+2`🏆.

---

## 4. Daily Quests & 7-Day Login Streak (`src/systems/dailyQuests.ts`)

### 4.1 7-Day Login Streak (`DAILY_STREAK_REWARDS`)

| Streak Day | Label | Trophy Payout | Ability Payout | Ability Store Equiv | Total Value Equiv |
|---:|---|---:|---|---:|---:|
| Day 1 | 1. Gün | 15 🏆 | — | 0 🏆 | 15 🏆 |
| Day 2 | 2. Gün | 20 🏆 | 1× Döndür (`rotate`) | 35 🏆 | 55 🏆 |
| Day 3 | 3. Gün | 25 🏆 | 1× Yenile (`reroll`) | 70 🏆 | 95 🏆 |
| Day 4 | 4. Gün | 35 🏆 | 1× Yenile (`reroll`) | 70 🏆 | 105 🏆 |
| Day 5 | 5. Gün | 45 🏆 | 1× Bomba (`bomb`) | 100 🏆 | 145 🏆 |
| Day 6 | 6. Gün | 60 🏆 | 2× Döndür (`rotate`) | 70 🏆 | 130 🏆 |
| Day 7 (Grand) | 7. Gün | 120 🏆 | 2× Bomba (`bomb`) | 200 🏆 | 320 🏆 |
| **7-Day Cycle Total** | **Days 1–7** | **320 🏆** | **3 Rotate, 2 Reroll, 3 Bomb** | **545 🏆** | **865 🏆** |

- **Average daily login yield (over full 7-day cycle)**: `45.71` 🏆/day + `1.14` abilities/day (`77.86`🏆/day store-equiv).
- **Rollover & Anti-Tamper**: Uses Turkey time (`UTC+3`); missing 1 full day resets `loginStreak` to `0`; Day 7 wraps cleanly to Day 1 on the next day; `maxSeenDateKey`, `lastDailyClaimEpochMs`, and `claimedStreakDates` block backward clock exploits.

### 4.2 Daily Quests & All-Quests Bonus Chest (`getQuestsForDay`)

Each day deterministically selects 1 quest from each of 3 pools via FNV-1a hash of `dayKey`:

| Pool | Quest ID | Title | Metric & Target | Trophy Payout | Ability Payout |
|---|---|---|---|---:|---|
| **Pool 1: Score** | `q_classic_total_1800` | Klasik Puan Avcısı | `classic_points` >= 1,800 | 20 🏆 | — |
| **Pool 1: Score** | `q_classic_single_1200` | Tek Nefes Seri | `classic_single` >= 1,200 | 24 🏆 | — |
| **Pool 2: Technique** | `q_lines_12` | Satır Temizleyici | `lines_cleared` >= 12 | 18 🏆 | +1 Döndür (`rotate`, 35🏆 eq) |
| **Pool 2: Technique** | `q_combo_3` | Alev Ustası | `max_combo` >= 3 | 22 🏆 | +1 Yenile (`reroll`, 70🏆 eq) |
| **Pool 3: Modes** | `q_vs_play_2` | Arena Meydan Okuması | `vs_matches` >= 2 | 25 🏆 | — |
| **Pool 3: Modes** | `q_vs_win_1` | Düello Galibi | `vs_wins` >= 1 | 28 🏆 | +1 Bomba (`bomb`, 100🏆 eq) |
| **Pool 3: Modes** | `q_adv_win_1` | Macera Kaşifi | `adventure_clears` >= 1 | 22 🏆 | +1 Döndür (`rotate`, 35🏆 eq) |
| **Completion Bonus** | `DAILY_ALL_QUESTS_CHEST` | Günlük Büyük Sandık | All 3 daily quests done | **50 🏆** | **+1 Bomba (`bomb`, 100🏆 eq)** |

- **Daily Quest + Chest Output Range**:
  - **Minimum day**: `20 + 18 + 22 + 50 = 110` 🏆 + `1 rotate, 1 bomb` (`135`🏆 ability eq)
  - **Maximum day**: `24 + 22 + 28 + 50 = 124` 🏆 + `1 reroll, 1 bomb` (`170`🏆 ability eq)
  - **Uniform Mean across 12 pool combinations**: `22 + 20 + 25 + 50 = 117` 🏆/day + `2.67` abilities/day (`~197.5`🏆 ability eq/day).

---

## 5. Kubo Pass (`src/systems/kuboPass.ts`)

### 5.1 XP Curve & Progression Math
- **Tier spacing**: Linear `xpRequired(tier) = 120 × tier` (`120` XP per tier, `2,400` XP total for Tier 20; internal XP cap `2,520` XP).
- **Match XP formula**:
  $$\text{XP} = \text{clamp}\!\big(15,\; 240,\; \lfloor \text{linesCleared} \times 12 + \text{score}/85 + (\text{won} ? 40 : 12) \rfloor\big)$$
- **Worked Match XP Examples**:
  - Early loss (`score = 300`, `lines = 1`, `won = false`): `floor(12 + 3.5 + 12) = 27` XP
  - Typical Classic run (`score = 1,800`, `lines = 10`, `won = false`): `floor(120 + 21.1 + 12) = 153` XP (~1.28 tiers)
  - Adventure clear (`score = 1,200`, `lines = 7`, `won = true`): `floor(84 + 14.1 + 40) = 138` XP (~1.15 tiers)
  - Ranked VS win (`score = 1,500`, `lines = 8`, `won = true`): `floor(96 + 17.6 + 40) = 153` XP (~1.28 tiers)
  - **Time to Cap (Tier 20 = 2,400 XP)**: At ~7 matches/day (~750–950 XP/day), an active F2P player hits Tier 20 in **~3 days** out of a ~30-day season.

### 5.2 Complete 20-Tier Reward Table

| Tier | Cumulative XP | Free Track Reward | Gold Track Reward (`250`🏆 or `₺69,99`) | Gold Duplicate Fallback |
|---:|---:|---|---|---|
| 1 | 120 | 12 🏆 | 29 🏆 | — |
| 2 | 240 | 14 🏆 | 2× Yenile (`reroll`) | — |
| 3 | 360 | 1× Döndür (`rotate`) | 37 🏆 | — |
| 4 | 480 | 18 🏆 | 2× Bomba (`bomb`) | — |
| 5 | 600 | 1× Bomba (`bomb`) | **Skin: Buz Kristali (`crystal`)** (650🏆 shop) | +40 🏆 |
| 6 | 720 | 1× Döndür (`rotate`) | 2× Yenile (`reroll`) | — |
| 7 | 840 | 24 🏆 | 53 🏆 | — |
| 8 | 960 | 26 🏆 | 2× Bomba (`bomb`) | — |
| 9 | 1,080 | 1× Döndür (`rotate`) | 61 🏆 | — |
| 10 | 1,200 | 1× Bomba (`bomb`) | **Skin: Zümrüt Mücevher (`emerald`)** (1,700🏆 shop) | +40 🏆 |
| 11 | 1,320 | 32 🏆 | 69 🏆 | — |
| 12 | 1,440 | 1× Döndür (`rotate`) | 2× Bomba (`bomb`) | — |
| 13 | 1,560 | 36 🏆 | 77 🏆 | — |
| 14 | 1,680 | 38 🏆 | 2× Yenile (`reroll`) | — |
| 15 | 1,800 | 1× Bomba (`bomb`) | **Skin: Kraliyet Altını (`gold`)** (3,800🏆 shop) | +40 🏆 |
| 16 | 1,920 | 42 🏆 | 2× Bomba (`bomb`) | — |
| 17 | 2,040 | 44 🏆 | 93 🏆 | — |
| 18 | 2,160 | 1× Döndür (`rotate`) | 2× Yenile (`reroll`) | — |
| 19 | 2,280 | 48 🏆 | 101 🏆 | — |
| 20 | 2,400 | 150 🏆 | **Theme: Altın İmparatorluk (`golden-empire`)** | +120 🏆 |
| **Total** | **2,400 XP** | **484 🏆 + 5 Rotate + 3 Bomb** | **520 🏆 + 8 Reroll + 8 Bomb + 3 Skins + 1 Theme** | — |

> **Economy Balance Flag — Gold Pass Trophy Arbitrage & Exclusivity Overlap:**  
> Unlocking Kubo Pass Gold via `250`🏆 yields **`520`🏆** in direct trophies alone (**+270🏆 net trophy profit / 2.08× ROI**), plus **1,360🏆** worth of abilities, **6,150🏆** worth of shop skins (`crystal`, `emerald`, `gold`), and `golden-empire` (described in `themes.ts` as exclusive to `#1` weekly leaderboard winners). For F2P players, buying Gold Pass for 250🏆 on Day 1–2 is strictly dominant over holding trophies or buying shop items directly.

---

## 6. Auxiliary Systems & Probabilistic Reward Tables

### 6.1 Lucky Wheel Drop Table (`WHEEL_WEDGES` in `src/systems/luckyWheel.ts`)

Costs: **1st spin/day = Free**; Ad spin (`<=3`/day ad cap); Paid spin = `90`🏆 (`LUCKY_WHEEL_TROPHY_COST`).

| Wedge Output | ID | Rarity | Weight / 100 | Drop Rate | Expected Value per Spin |
|---|---|---|---:|---:|---|
| +60 Kupa | `w_60` | Common | 20 | 20.0% | 12.00 🏆 |
| +%20 Kupa İksiri (30m) | `w_p20` | Rare | 16 | 16.0% | 0.16 potions |
| +2 Bomba (`bomb`) | `w_bomb` | Rare | 12 | 12.0% | 0.24 bombs (24.00 🏆 eq) |
| +120 Kupa | `w_120` | Rare | 11 | 11.0% | 13.20 🏆 |
| +%25 Skor İksiri (30m) | `w_pscore` | Epic | 13 | 13.0% | 0.13 potions |
| Cephanelik İksiri (+1 each ability) | `w_charm` | Epic | 12 | 12.0% | 0.12 charms (24.60 🏆 eq) |
| +%50 Kupa İksiri (20m) | `w_p50` | Legendary | 8 | 8.0% | 0.08 potions |
| +250 JACKPOT | `w_250` | Legendary | 8 | 8.0% | 20.00 🏆 |
| **Total Distribution** | **8 Wedges** | — | **100** | **100.0%** | **45.20 🏆 + 48.60 🏆 eq (abilities) + 0.37 potions** |

- **Expected Acquisition**: Jackpot (`w_250`) or Legendary Trophy Potion (`w_p50`) each average `1 / 0.08 = 12.5` spins; any Legendary wedge (`16%`) averages `6.25` spins; no pity timer/floor exists.
- **Trophy Sink Analysis**: Paid spins (`90`🏆) burn an average of **`-44.80`🏆 pure trophies** per spin (`45.20 - 90`), making paid spins a net trophy sink for players converting surplus trophies into potions/abilities (`93.80`🏆 combined utility value).

### 6.2 Other Recurring & Milestone Faucets
- **Daily Tournament (`DAILY_TABLE_PRIZES`)**: 10-player bracket scaled to `bestClassicScore`; Rank 1–5 awards `90 (+1 bomb)` / `60 (+1 reroll)` / `40 (+1 rotate)` / `20` / `15` 🏆.
- **Club Chest (`clubSystem.ts`)**: `120`🏆 + `1× bomb` once per week when club reaches `140` lines (`CLUB_WEEKLY_TARGET_LINES`).
- **Live Events (`liveEvents.ts`)**: Alternates daily between `bomb_rain` (`1,200` pts → `45`🏆 + `1× bomb`) and `sprint_60` (`900` pts in 60s → `50`🏆 + `1× reroll`).
- **Achievements (`achievements.ts`)**: 16 one-time milestones totaling **`2,225`🏆** (`1,305`🏆 Classic, `530`🏆 VS, `250`🏆 Collection, `140`🏆 Adventure) + 10 Collection Crowns/Gems + `golden-empire`.
- **Rewarded Ads (`rewardedAds.ts`)**: Hard daily cap `DAILY_REWARDED_AD_LIMIT = 3` (`+10`🏆 = max `30`🏆/day, or random ability, or Classic 4×4 revive).
- **IAP Store (`storeBundles.ts` & `piggyBank.ts`)**: `₺24,99–₺199,99` bundles (`400–5,200`🏆 + cosmetics/abilities); `FIRST_PURCHASE_BONUS` adds `+150`🏆 + `2× bomb`; `KUBO_PIGGY_BANK_BUNDLE` (`₺29,99`) pays `250–600`🏆.

---

## 7. Trophy Earn vs. Spend Economy (Faucets, Sinks & Unlock Timelines)

### 7.1 Complete Trophy Sink Catalog (`src/systems/themes.ts`, `src/systems/economy.ts`, `src/systems/kuboPass.ts`, `src/systems/luckyWheel.ts`)

#### A. Active Themes (`CURATED_THEME_IDS` + `RESERVE_PAINTED_THEME_IDS` + `PREMIUM_FX_THEME_IDS`)
*(7 legacy SVG themes in `GAME_THEMES` totaling `27,850`🏆 are retired and mapped via `THEME_MIGRATION_MAP` in `src/design/tokens.ts`.)*

| Theme ID | Name | Tier / Group | Price (🏆) | Notes |
|---|---|---|---:|---|
| `classic-arena` | Kraliyet Arenası | Starter (Curated) | 0 | Unlocked by default |
| `golden-empire` | Altın İmparatorluk | Prestige (Curated) | 0 | Weekly #1 (`>6,840`) OR Kubo Pass Gold T20 |
| `glacier-peak` | Buzul Zirvesi | Normal (Curated) | 750 | Entry showcase theme |
| `crafted-wood` | Ahşap Atölye | Normal (Curated) | 1,100 | Entry showcase theme |
| `desert-mirage` | Altın Vaha | Normal (Reserve) | 1,500 | Seasonal reserve |
| `volcanic-core` | Volkanik Krater | Destansı (Reserve) | 1,800 | Seasonal reserve |
| `ocean-reef` | Derin Mercan | Destansı (Curated) | 2,500 | Mid-tier showcase theme |
| `cyber-tokyo` | Siber Gökdelen | Destansı (Reserve) | 2,600 | Seasonal reserve |
| `candy-kingdom` | Şeker Kalesi | Destansı (Curated) | 2,900 | Mid-tier showcase theme |
| `royal-observatory` | Kraliyet Rasathanesi | 3D FX (Premium) | 3,200 | Custom 3D shatter FX |
| `emerald-palace` | Zümrüt Saray | Zorlu (Curated) | 3,600 | High-tier showcase theme |
| `aurora-forge` | Aurora Demirhanesi | 3D FX (Premium) | 3,800 | Custom 3D shatter FX |
| `sky-citadel` | Gökyüzü Tapınağı | Efsanevi (Curated) | 5,500 | Top shop showcase theme |
| **Total Active Themes** | **13 Active (11 Purchasable)** | — | **29,250 🏆** | Curated-only (6 purchasable) = **16,350 🏆** |

#### B. Block Skins (`BLOCK_SKINS`)

| Skin ID | Name | Tier | Price (🏆) | Alternate F2P Unlock |
|---|---|---|---:|---|
| `classic` | Parlak Küpler | Starter | 0 | Unlocked by default |
| `crystal` | Buz Kristali | Entry | 650 | Kubo Pass Gold T5 (250🏆) |
| `candy` | Jöle Şekerleme | Entry | 750 | — |
| `pixel` | Arcade Piksel | Entry | 950 | — |
| `wood` | Oyma Ceviz | Entry | 1,150 | — |
| `emerald` | Zümrüt Mücevher | Mid-Tier | 1,700 | Kubo Pass Gold T10 (250🏆) |
| `cyber` | Siber Devre | Mid-Tier | 1,850 | — |
| `magma` | Magma Kor | Mid-Tier | 2,400 | — |
| `sakura` | Porselen Çiçek | Mid-Tier | 2,500 | — |
| `pearl` | Deniz İncisi | High-Tier | 3,300 | — |
| `starlight` | Yıldız Safiri | High-Tier (Audio) | 3,400 | — |
| `gold` | Kraliyet Altını | High-Tier | 3,800 | Kubo Pass Gold T15 (250🏆) |
| `titanium` | Fırtına Çeliği | High-Tier (Audio) | 3,900 | — |
| `amber` | Kehribar Reçine | High-Tier | 4,500 | — |
| `galaxy` | Kozmik Nebula | Chase | 5,800 | — |
| `obsidian` | Kara Rün Taşı | Chase | 7,200 | — |
| **Total Skins** | **16 (15 Purchasable)** | — | **43,800 🏆** | **37,650 🏆** excluding Pass Gold skins |

#### C. Total Catalog & Recurring Sinks
- **Total Finite Cosmetic Catalog**: `29,250 + 43,800 = 73,050` 🏆 (`66,900`🏆 if 3 Pass Gold skins unlocked via Kubo Pass).
- **Recurring Sinks**:
  - `rotate` (`35`🏆), `reroll` (`70`🏆), `bomb` (`100`🏆)
  - Paid Lucky Wheel spin (`90`🏆 → `-44.80`🏆 net pure-trophy sink per spin)
  - Monthly Kubo Pass Gold (`250`🏆 cost, but nets `+270`🏆 back when completed — **negative net sink**)

### 7.2 7-Day F2P Player Economy Model

**Simulated Daily F2P Routine** (zero IAP, zero rewarded ads, no club/tournament padding):
- Login Streak claim (Days 1–7)
- `3` Classic runs/day (e.g., scores `1,400`, `1,800`, `2,400` → `3 + 4 + 6 = 13`🏆/day; `~473` Pass XP/day)
- `2` Adventure levels/day (Levels 1–14 across Days 1–7 at 2★–3★ → `32–94`🏆/day + Star Chests at 12★ & 25★)
- `2` Ranked VS matches/day (`1` win + `1` loss in `standard_1500`, transitioning to `master_2500` after reaching `300` MMR → `17–25`🏆/day)
- All `3` Daily Quests + Daily All-Quests Chest (`110–124`🏆/day, avg `117`🏆/day)
- Kubo Pass XP progression (hits Tier 20 `2,400` XP by Day 3; Free Track yields `484`🏆; Gold Track unlock for `250`🏆 nets `+270`🏆 additional)

| Day | Login 🏆 | Classic (3 runs) 🏆 | Adv (2 lvls + Chests) 🏆 | VS (2 matches) 🏆 | Daily Quests + Chest 🏆 | Pass Free 🏆 | Ach 🏆 | Daily Total 🏆 | Cumulative 🏆 (Free Pass) | Cumulative 🏆 (w/ Gold Pass -250 +520) |
|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| **0 (Start)** | — | — | — | — | — | — | — | — | **30** | **30** |
| **Day 1** | 15 | 13 | 32 | 17 | 110–124 | 44 (T1–6) | 15 (`vs_first`) | ~246–260 | **~283** | ~283 (can unlock Gold -250 on D1/D2) |
| **Day 2** | 20 | 13 | 35 | 17 | 110–124 | 118 (T7–13) | 55 (`classic_5k`) | ~368–382 | **~658** | ~772 (Gold T1–13) |
| **Day 3** | 25 | 13 | 46 + 40 (12★) | 17 | 110–124 | 322 (T14–20) | 0 | ~573–587 | **~1,238** | **~1,508** (+3 Skins +1 Theme) |
| **Day 4** | 35 | 13 | 56 | 17 | 110–124 | 0 (capped) | 0 | ~231–245 | **~1,476** | **~1,746** |
| **Day 5** | 45 | 13 | 66 | 17 | 110–124 | 0 (capped) | 50 (`vs_gladiator`) | ~301–315 | **~1,784** | **~2,054** |
| **Day 6** | 60 | 13 | 76 + 75 (25★) | 17 | 110–124 | 0 (capped) | 0 | ~351–365 | **~2,142** | **~2,412** |
| **Day 7** | 120 | 13 | 94 | 25 (`master_2500`) | 110–124 | 0 (capped) | 0 | ~362–376 | **~2,511** | **~2,781** |

> *(Exact deterministic figures in the Vitest simulation depend on `getQuestsForDay(dayKey)` pool rolls `110–124`🏆/day and star performance; in all quest rolls the F2P player comfortably clears `1,200+`🏆 by Day 3 and `2,450+`🏆 by Day 7 without ads, clubs, or daily table prizes.)*

### 7.3 F2P Unlock Timeline (Time & Runs to Afford Key Items)

| Target Unlock | Price (🏆) | Days Needed (F2P Core Loop) | Equivalent Runs / Activity |
|---|---:|---:|---|
| `rotate` / `reroll` / `bomb` ability | 35 / 70 / 100 | **Day 1** (1 session) | Free starter + ~18 abilities/wk from quests, streak & Pass |
| **Kubo Pass Gold** | 250 | **Day 1** | 3 Classic + 2 Adv + 2 VS + Day 1 Quests + Streak |
| **Entry Skin (`crystal` / `candy`)** | 650 / 750 | **Day 2–3** (or Pass T5 on D1–2) | ~12–18 total runs across 2–3 days |
| **Entry Theme (`glacier-peak` / `crafted-wood`)** | 750 / 1,100 | **Day 2–3** | ~14–21 total runs across 2–3 days |
| **Mid-Tier Skin (`emerald` / `cyber` / `magma`)** | 1,700 / 1,850 / 2,400 | **Day 3–7** (`emerald` via Pass T10 on D2–3; `magma` Day 6–7) | ~35–49 total runs over Week 1 |
| **Mid-Tier Theme (`volcanic-core` / `ocean-reef`)** | 1,800 / 2,500 | **Day 5–7** | ~35–49 total runs over Week 1 |
| **3D FX Theme (`royal-observatory` / `aurora-forge`)** | 3,200 / 3,800 | **~Day 10–13** | Week 1 (~2,500🏆) + 3–6 days steady play (~220🏆/day) |
| **Top Chase (`sky-citadel` / `obsidian`)** | 5,500 / 7,200 | **~Day 19–27** | ~1 month steady F2P play (incl. Club/Weekly/Season payouts) |
| **Full Active Catalog (11 Themes + 15 Skins)** | 73,050 (66,900 w/ Pass) | **~8–11 months** | At ~220🏆/day recurring base + ~700🏆/mo seasonal/club bonuses |

### 7.4 Economic Health Metrics & Open Balance Findings

1. **Sustained Steady-State Faucet (Post-Adventure, Post-Pass Cap)**:
   - Active daily F2P income stabilizes at `~45.7` (Streak) + `~117` (Daily Quests/Chest) + `13` (Classic) + `17–25` (VS) = **`~193–201` 🏆/day** (~`1,350–1,400`🏆/week), rising to `~280–340`🏆/day if including Live Events (`+45–50`/day), Daily Tournament (`+15–90`/day), Free Wheel (`+45.2` EV/day), Club Chest (`+120`/wk), Weekly Classic (`+45–300`/wk), and Monthly Season (`+20–600`/mo).
2. **Sink Saturation Risk (Open Sink Question)**:
   - Because all themes/skins are one-time purchases (`73,050`🏆 cap) and Pass Gold is a net `+270`🏆 faucet, high-engagement players who rarely spend trophies on consumables (`2.67` quests + `1.14` streak + Pass give ~`30+` free abilities/week) will accumulate an unbounded trophy surplus after finishing the cosmetic catalog unless new recurring seasonal cosmetic drops or higher-value trophy sinks (e.g., leaderboard entry/prestige frames, Lucky Wheel pity/exclusive cosmetics) are introduced.
3. **Kubo Pass Gold Pricing vs. Rewards**:
   - At `250`🏆 cost returning `520`🏆 + `golden-empire`, Gold Pass undermines both the trophy sink and the weekly leaderboard `#1` exclusivity claim of `golden-empire`. Consider either raising Gold Pass trophy cost (e.g., `600–750`🏆), reducing direct Gold trophy rebates below cost, or replacing `golden-empire` at Tier 20 with a Pass-exclusive variant.
4. **Adventure Level 1 Micro-Farm**:
   - Replaying Lv 1 (`400` pts / `3` lines) grants `2`🏆 per clear (`App.tsx` line 1028: `Math.max(2, improvedStars * 5)`), slightly outperforming Classic (`0`🏆 below 500 pts, `1`🏆 per 400 pts) on a trophy-per-point basis. No infinite loop exists, as every clear requires valid moves, and total rate remains lower than quest/VS progression.
5. **Kubo Pass XP Pacing**:
   - `2,400` XP cap is reached in ~3 days by a 7-match/day player, leaving ~27 days of a monthly season at max tier. Extending Pass to 30–40 tiers or scaling XP/tier (`150–250` XP) would align Pass pacing with a 30-day cadence.

---

## 8. Fair Piece Generation Audit (`src/engine/pieces.ts`)

### 8.1 Current Implementation Audit (`generateTray`)
1. **No hidden `flow`/`tension` rigging or IAP hooks**:
   - `generateTray(grid, rng, options)` accepts only `(Grid, SeededRng, TrayOptions)`. It has zero visibility into `PlayerProfile`, ability inventory (`rotate`/`reroll`/`bomb`), bundle purchase state, loss streaks, or session count.
   - No `flow` or `tension` tracking variables exist in `src/engine/pieces.ts` or `src/ui/PlayArena.tsx`.
2. **VS Mode (`options.strictSeeded === true`)**:
   - Draws all 3 pieces strictly from the shared `SeededRng` independent of `grid`, guaranteeing identical trays for both players on the same match seed.
   - Caps `>=5`-cell pieces to at most 1 per tray (`largeCount >= 1` restricts pool to `cells.length <= 4`).
3. **Classic & Adventure Mode (`options.strictSeeded === false`)**:
   - Computes `fittingDefs` by testing every shape in `SHAPE_CATALOG` against `grid` via `findFirstPlacement`.
   - **Guaranteed Playable Slot Invariant (Slot 0)**: Whenever `fittingDefs.length > 0` (which is true for **every non-full board `< 64` cells**, since `dot` is `1×1`), Slot 0 is sampled exclusively from `fittingDefs` (or `openers` subset of `fittingDefs` when `occupancy < 0.32` and `openers.length >= 4`). Therefore, `canAnyPieceFit(grid, tray)` is guaranteed `true` on every valid non-full board passed into `generateTray`.
4. **Flagged Pacing Bias & Minor Hygiene Issues**:
   - **Mid/Late-Board Small-Piece Suppression (`lines 200–203`)**:
     ```ts
     if (occupancy >= 0.45 && rng.next() < 0.6) {
       const challenging = basePool.filter((d) => d.cells.length >= 4);
       if (challenging.length > 0) basePool = challenging;
     }
     ```
     When `filled >= 29` (`occupancy >= 0.45`), Slots 1 & 2 have a `60%` chance per slot of excluding all `1..3`-cell pieces (`dot`, `h2`, `v2`, `h3`, `v3`, `c3_*`), cutting small-piece draw rate in Slots 1–2 from `41.4%` (`82/198` weight) down to `16.6%` (`0.4 × 41.4%`) and raising `4..9`-cell pieces to `83.4%`. While Slot 0 remains playable on the initial board, suppressing small shapes at high occupancy increases subsequent multi-piece wave deadlocks on crowded boards and conflicts with the fair-bag principle ("so planning & powerups truly matter").
   - **Inconsistent Large-Piece Cap (`line 198` vs `line 159`)**: `strictSeeded` caps `largeCount >= 1` using `s.cells.length <= 4` (at most one `5+`-cell piece per tray), whereas Classic/Adventure uses `s.cells.length <= 5`, permitting two `5`-cell pieces (`h5`/`v5`/`big_l1`/`big_l2`) in one tray.
   - **Side-Effect in Fit Check (`line 181`)**: `buildPiece(def, 0, undefined, 'chk')` increments module-level `pieceCounter` 29 times per `generateTray` call just to test `findFirstPlacement`.

### 8.2 Fairness Invariant Recommendation
To keep the bag strictly fair and transparent across all board states:
1. **Fairness Invariant**: On any board with at least one valid move (`fittingDefs.length > 0`), Slot 0 guarantees at least one piece in the generated 3-piece tray can be placed immediately on `grid` (`canAnyPieceFit(grid, tray) === true`).
2. **Unbiased Bag Draw for Slots 1–2**: Remove the `occupancy >= 0.45` small-piece lockout (lines `200–203`) so Slots 1 & 2 draw fairly from `SHAPE_CATALOG` weights (`<= 4` cells when `largeCount >= 1`, matching VS mode's max-1 large piece rule).
3. **Pure Fit Helper**: Test shape placement directly against `grid` (or compute `width`/`height` without incrementing `pieceCounter`) so `generateTray` has no counter side effects during candidate filtering.
