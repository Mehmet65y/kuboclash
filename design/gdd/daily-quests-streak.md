# System GDD: Daily Quests, Streak, Tournament & Live Events

- **Document ID:** `GDD-DQS-009`
- **System ID:** `daily-quests-streak`
- **Status:** Designed (Phase 2 — Verified Current Code Truth + `[PROPOSED FOR USER APPROVAL]` `PROP-04`)
- **System Layer:** Meta (`P1`)
- **Package ID:** `com.kuboclash.game`
- **Primary Code Truth Sources:**
  - `src/systems/dailyQuests.ts` (`DAILY_STREAK_REWARDS`, `POOL_SCORE`, `POOL_TECHNIQUE`, `POOL_MODES`, `DAILY_ALL_QUESTS_CHEST`, `syncDailyState`, `claimLoginStreakReward`, `recordDailyGameplayEvent`, `claimDailyQuestReward`, `claimDailyAllQuestsChest`)
  - `src/systems/dailyTournament.ts` (`DAILY_TABLE_PRIZES`, `RIVAL_POOL`, `getDailyResetDate`, `getDayProgressRatio`, `buildDailyTournamentTable`, `syncDailyTournamentState`, `recordTournamentScore`, `claimDailyTournamentReward`)
  - `src/systems/liveEvents.ts` (`LIVE_EVENTS`, `getActiveLiveEvent`, `getLiveEventResetDate`, `syncLiveEventState`, `recordLiveEventResult`)
  - `src/systems/economy.ts` (`loadProfile`, `PlayerProfile`)
  - `src/ui/App.tsx` (`handleSessionProgress`, `handleClaimLoginStreak`, `handleClaimDailyQuest`, `handleClaimDailyAllQuestsChest`, `handleClaimDailyTournament`), `src/ui/DailyHubModal.tsx`, `src/ui/PlayArena.tsx`
  - `tools/sim/economySim.ts` (`task-4544` 365-day economy simulation)
- **Linked Anchors:** [systems-index.md](file:///C:/Users/Furka/.gemini/antigravity/scratch/kuboclash-repo/design/gdd/systems-index.md), [game-pillars.md](file:///C:/Users/Furka/.gemini/antigravity/scratch/kuboclash-repo/design/gdd/game-pillars.md), [PHASE0_BALANCE_AUDIT.md](file:///C:/Users/Furka/.gemini/antigravity/scratch/kuboclash-repo/docs/PHASE0_BALANCE_AUDIT.md), [PHASE0_SECURITY_AUDIT.md](file:///C:/Users/Furka/.gemini/antigravity/scratch/kuboclash-repo/docs/PHASE0_SECURITY_AUDIT.md), [ECONOMY.md](file:///C:/Users/Furka/.gemini/antigravity/scratch/kuboclash-repo/docs/ECONOMY.md)

---

## Summary

The **Daily Quests, Streak, Tournament & Live Events** meta-layer anchors KuboClash's daily return cadence across four synchronized Turkey-time (`UTC+3`, `TR_OFFSET_MS = 10,800,000 ms`) loops:
1. **7-Day Soft Login Streak (`DAILY_STREAK_REWARDS`):** A non-punitive `(loginStreak % 7) + 1` weekly cycle currently paying **`320🏆/week`** plus **`8` tactical abilities** (`3 rotate`, `2 reroll`, `3 bomb`), guarded against backward clock tampering by `maxSeenDateKey`, `lastDailyClaimEpochMs`, and `claimedStreakDates`.
2. **Rotating Daily Quests & Grand Chest (`dailyQuests.ts`):** `3` deterministic daily quests hashed from `POOL_SCORE` (`2` specs), `POOL_TECHNIQUE` (`2` specs), and `POOL_MODES` (`3` specs) plus the **`DAILY_ALL_QUESTS_CHEST`** (`50🏆 + 1× Bomba`), yielding `110🏆–124🏆/day` (`117.0🏆/day` uniform mean) and `1–3` tactical abilities when all 3 quests are cleared.
3. **Daily Tournament (`Günün Masası` — `dailyTournament.ts`):** A 10-slot skill-banded daily Classic ladder (`1` player + `9` deterministic rivals from `RIVAL_POOL` scaled to `bestClassicScore` and `getDayProgressRatio` `0.28..1.00`), paying Top-5 prizes (`#1: 90🏆+1 Bomb` down to `#5: 15🏆`) on next-day rollover.
4. **Alternating Daily Live Events (`LIVE_EVENTS` — `liveEvents.ts`):** A daily rotating Classic modifier between **`bomb_rain`** (`Bomba Yağmuru`, `specialChance: 0.48`, `bombBias: 0.88`, milestone `1,200` -> `45🏆 + 1 Bomb`) and **`sprint_60`** (`Hız Fırtınası`, `60s`, `specialChance: 0.28`, `bombBias: 0.65`, milestone `900` -> `50🏆 + 1 Reroll`), isolated from ranked Classic leaderboards and `dailyTournament`.

Verified `task-4544` 365-day simulation (`tools/sim/economySim.ts`) exposes a severe economy saturation leak: for the **Core F2P** cohort, these daily systems combine to emit **`96,196🏆/yr`** (`dailyQuestsAndStreak`: `50,211🏆/yr` / `137.6🏆/day` + `dailyTournament`: `28,630🏆/yr` / `78.4🏆/day` + `liveEvents`: `17,355🏆/yr` / `47.5🏆/day`)—accounting for **`56.0%`** of all `171,852🏆/yr` earned trophies and driving full `73,100🏆` catalog saturation on **Day `135`** with **`+103,332🏆`** unspent surplus. Additionally, `dailyTournament.ts` omits honest bot disclosure, and both `dailyTournament.ts` and `liveEvents.ts` lack `maxSeenDateKey` and server UTC+3 time anchoring (`SEC-P1-07`). This GDD locks verified code truth and defines **`PROP-04` (`[PROPOSED FOR USER APPROVAL]`)** to rebalance passive/daily trophy faucets by `~35–40%` (toward `~55,000–62,000🏆/yr`, shifting catalog saturation to **Day `240–280`**), label synthetic table rivals transparently as **`Bot / Sanal Tablo Rakipleri`**, and bind daily resets to server `/api/session` UTC+3 timestamps in Phase 3.

---

## Overview

### Cadence & Retention Architecture

| Cadence Tier | Sub-System | Reset Boundary (`UTC+3`) | Scope & Core Loop Link | Current Core F2P Annual Yield (`task-4544`) |
|---|---|---|---|---:|
| **Daily (Session 1)** | **7-Day Login Streak** | `00:00:00 UTC+3` (`getTodayDayKey`) | Immediate home-modal tap reward (`DailyHubModal`) | Combined w/ Quests: **`50,211🏆/yr`** (`137.6🏆/day`) |
| **Daily (Meso Goal)** | **3 Daily Quests + Grand Chest** | `00:00:00 UTC+3` (`syncDailyState`) | Cross-mode nudges across Classic, Adventure, and 1v1 VS | *(Included in `50,211🏆/yr` above)* |
| **Daily (Async Ladder)** | **Daily Tournament (`Günün Masası`)** | `23:59:59.999 UTC+3` (`getDailyResetDate`) | Standard Classic high-score chase (`!activeLiveEvent`) | **`28,630🏆/yr`** (`78.4🏆/day`) |
| **Daily (Mode Twist)** | **Live Events (`bomb_rain` / `sprint_60`)** | `00:00:00 UTC+3` (`dayNum % 2`) | High-chaos special-cube or 60s sprint Classic variant | **`17,355🏆/yr`** (`47.5🏆/day`) |
| **Combined Daily Meta** | **All 4 Sub-Systems** | Synchronized `TR_OFFSET_MS` (`UTC+3`) | Drives D1 -> D7 -> D30 retention & ability supply | **`96,196🏆/yr`** (`56.0%` of `171,852🏆` total F2P!) |

### Retention Funnel Integration
- **First Session (D0):** Players enter `DailyHubModal` immediately after FTUE to claim **Day 1 (`15🏆` baseline / `10🏆` `PROP-04`)** and see 3 concrete mode-directed goals (`actionTarget: 'classic' | 'vs' | 'adventure'`) with deep-link action buttons (`onJumpToAction`).
- **First Week (D1–D7):** Escalating 7-day rewards introduce `rotate` (Day 2), `reroll` (Days 3–4), `bomb` (Day 5), `2× rotate` (Day 6), and the Day 7 Grand Reward (`120🏆 + 2× Bomb` baseline / `75🏆 + 2× Bomb` `PROP-04`), teaching solo abilities organically without paywalls.
- **Ongoing Loop (D7–D90+):** Daily Tournament anchors a low-pressure daily Classic benchmark (`bestDayScore`) without punishing missed days, while alternating `bomb_rain` and `sprint_60` Live Events break Classic monotony inside `2–5` minute sessions (**Pillar 4**).

---

## Player Fantasy

Designed via **MDA** and **Self-Determination Theory (SDT)** aligned to KuboClash's four Pillars:
- **Primary Aesthetics:**
  - **Submission & Routine Comfort (*2-Minute Respect — Pillar 4*):** *"Every time I open KuboClash for a quick break, there is a fresh trio of achievable quests, a clean daily login gift that never shames me permanently for missing a weekend, and a bite-sized special event twist."*
  - **Challenge (*Skill-Driven Variety — Pillar 1*):** *"Today's `Bomba Yağmuru` rewards bold `3×3` board clearing while tomorrow's `60sn Sprint` tests my rapid pattern reflex—and chasing Top 3 on `Günün Masası` gives every Classic run extra meaning."*
  - **Fellowship & Honest Trust (*Transparency — Pillar 3*):** *"When I climb `Günün Masası`, I know whether I am pacing against synthetic skill-banded table bots (`Bot / Sanal Tablo Rakipleri`) rather than being tricked by fake human profiles."*
- **SDT Needs Alignment:**
  - **Autonomy:** Players freely choose quest completion order, jump straight to their preferred mode (`classic`, `vs`, `adventure`), or skip Live Events without losing core progression.
  - **Competence:** Achievable 1–3 session quest targets (`1,800` cumulative Classic pts, `12` lines, `3×` combo), transparent `getDayProgressRatio` rival pacing, and clear milestone score thresholds (`1,200` / `900`).
  - **Relatedness:** Shared `UTC+3` daily seed synchronization (`getQuestsForDay`, `getActiveLiveEvent`) ensures all players experience the same daily quests and event rotation simultaneously.

---

## Detailed Rules

### 1. 7-Day Soft Login Streak (`DAILY_STREAK_REWARDS` — `src/systems/dailyQuests.ts:28-44`)

1. **Reward Schedule (Baseline Code Truth vs `PROP-04`):**

| Streak Day | Label | Baseline Trophies | `PROP-04` Trophies `[PROPOSED]` | Ability Reward (Preserved) | Store-Equiv. Ability Value | `isGrand` |
|---:|---|---:|---:|---|---:|:---:|
| **Day 1** | `1. Gün` | `15🏆` | **`10🏆`** | None | `0🏆` | `false` |
| **Day 2** | `2. Gün` | `20🏆` | **`15🏆`** | `1× Döndür` (`rotate`) | `35🏆` | `false` |
| **Day 3** | `3. Gün` | `25🏆` | **`18🏆`** | `1× Yenile` (`reroll`) | `70🏆` | `false` |
| **Day 4** | `4. Gün` | `35🏆` | **`22🏆`** | `1× Yenile` (`reroll`) | `70🏆` | `false` |
| **Day 5** | `5. Gün` | `45🏆` | **`30🏆`** | `1× Bomba` (`bomb`) | `100🏆` | `false` |
| **Day 6** | `6. Gün` | `60🏆` | **`40🏆`** | `2× Döndür` (`rotate`) | `70🏆` | `false` |
| **Day 7** | `7. Gün` | `120🏆` | **`75🏆`** | `2× Bomba` (`bomb`) | `200🏆` | **`true`** |
| **7-Day Sum** | — | **`320🏆`** (`45.71🏆/d`) | **`210🏆`** (`30.00🏆/d`, `-34.4%`) | **`8` abilities** (`3 rotate, 2 reroll, 3 bomb`) | **`545🏆`** | — |

2. **Non-Punitive Streak Lifecycle (`syncDailyState`, `claimLoginStreakReward`):**
   - State fields (`DailyProgressState`): `dayKey` (`YYYY-MM-DD` in UTC+3), `loginStreak` (`0..7`), `lastStreakClaimDay` (`string | null`), `maxSeenDateKey`, `claimedStreakDates` (capped to last `30` dates via `.slice(-30)`).
   - **Next Claimable Day:** `(synced.loginStreak % 7) + 1`.
   - **Missed-Day Soft Reset:** If `lastStreakClaimDay` exists and `lastStreakClaimDay !== today && lastStreakClaimDay !== yesterday`, `loginStreak` resets cleanly to `0` (next claim = Day `1`), with zero penalty to wallet, quests, or MMR.
   - **Weekly Wrap (`Day 7 -> Day 1`):** When `state.dayKey !== today`, if `lastStreakClaimDay === yesterday && loginStreak >= 7`, `loginStreak` wraps cleanly to `0` so the next claim starts a fresh Day `1` cycle (`dailyQuests.ts:250-252`).
   - **Single-Claim & Clock Guards:** `claimLoginStreakReward` returns `null` if:
     1. `now.getTime() < profile.lastDailyClaimEpochMs` (epoch monotonicity guard), OR
     2. `synced.lastStreakClaimDay === synced.dayKey`, OR
     3. `synced.claimedStreakDates.includes(synced.dayKey)`.
   - On valid claim, updates `lastDailyClaimEpochMs = Math.max(prev ?? 0, now.getTime())`, `maxSeenDateKey`, and appends `synced.dayKey` to `claimedStreakDates`.

### 2. Daily Quests & Grand Chest (`src/systems/dailyQuests.ts:67-191, 350-494`)

1. **Deterministic Daily Selection (`getQuestsForDay`):**
   - Hashes `dayKey` using 32-bit FNV-1a (`hashDayKey`, offset basis `2166136261`, prime `16777619`).
   - Selects **exactly 3 quests** (one per category pool):
     - `q1 = POOL_SCORE[h % 2]`
     - `q2 = POOL_TECHNIQUE[(h >>> 4) % 2]`
     - `q3 = POOL_MODES[(h >>> 8) % 3]`
   - Yields `2 × 2 × 3 = 12` distinct daily quest combinations globally synchronized across all players.

2. **Quest Pool Specifications (Baseline Code Truth vs `PROP-04`):**

| Pool | Quest ID | Turkish Title (`title`) | Metric (`DailyQuestMetric`) | Target | Action Route | Baseline 🏆 | `PROP-04` 🏆 `[PROPOSED]` | Ability Reward (Preserved) |
|---|---|---|---|---:|---|---:|---:|---|
| `POOL_SCORE` | `q_classic_total_1800` | `Klasik Puan Avcısı` | `classic_points` (cumulative) | `1,800` | `classic` | `20🏆` | **`14🏆`** | — |
| `POOL_SCORE` | `q_classic_single_1200` | `Tek Nefes Seri` | `classic_single` (single run max) | `1,200` | `classic` | `24🏆` | **`16🏆`** | — |
| `POOL_TECHNIQUE` | `q_lines_12` | `Satır Temizleyici` | `lines_cleared` (cumulative, any mode) | `12` | `classic` | `18🏆` | **`12🏆`** | `+1 Döndür` (`rotate`) |
| `POOL_TECHNIQUE` | `q_combo_3` | `Alev Ustası` | `max_combo` (single run max, any mode) | `3` | `classic` | `22🏆` | **`14🏆`** | `+1 Yenile` (`reroll`) |
| `POOL_MODES` | `q_vs_play_2` | `Arena Meydan Okuması` | `vs_matches` (count) | `2` | `vs` | `25🏆` | **`16🏆`** | — |
| `POOL_MODES` | `q_vs_win_1` | `Düello Galibi` | `vs_wins` (count, `won === true`) | `1` | `vs` | `28🏆` | **`18🏆`** | `+1 Bomba` (`bomb`) |
| `POOL_MODES` | `q_adv_win_1` | `Macera Kaşifi` | `adventure_clears` (count, `won === true`) | `1` | `adventure` | `22🏆` | **`15🏆`** | `+1 Döndür` (`rotate`) |
| **Grand Chest** | `DAILY_ALL_QUESTS_CHEST` | `Günlük Büyük Sandık` | All `3/3` quests `progress >= target` | `3/3` | — | **`50🏆`** | **`30🏆`** | **`1× Bomba`** (`bomb`) |

3. **Quest Progress & Claim Rules:**
   - `recordDailyGameplayEvent(profile, ev)` executes on session finish (`App.tsx:846`) across `'classic'` (including Live Event Classic runs), `'adventure'`, and `'vs'`.
   - Cumulative metrics (`classic_points`, `lines_cleared`, `vs_matches`, `vs_wins`, `adventure_clears`) increment and clamp to `q.target`.
   - Peak metrics (`classic_single`, `max_combo`) take `Math.max(prevVal, Math.floor(value))` clamped to `q.target`.
   - Individual quest claims (`claimDailyQuestReward`) require `progress >= q.target` and `!claimedQuestIds.includes(questId)`.
   - Grand Chest (`canClaimDailyAllQuestsChest`) unlocks as soon as all 3 daily quests satisfy `progress >= target` (does **not** require individual quest rewards to be claimed first).
   - Daily rollover (`state.dayKey !== today`) resets `questProgress = {}`, `claimedQuestIds = []`, and `dailyChestClaimed = false`.

### 3. Daily Tournament (`Günün Masası` — `src/systems/dailyTournament.ts`)

1. **Qualification & Exclusion Rules (`App.tsx:853`):**
   - Standard Classic runs (`ev.mode === 'classic' && ev.score > 0 && !activeLiveEvent`) invoke `recordTournamentScore(profile, ev.score)`.
   - Live Event runs (`bomb_rain`, `sprint_60`), Adventure levels, and 1v1 VS matches **never** contribute to `bestDayScore`.
   - `bestDayScore` stores `Math.max(synced.bestDayScore, Math.floor(score))`, and `matchesPlayed` increments by `1`.
2. **10-Player Table Generation (`buildDailyTournamentTable`):**
   - Combines `1` player row (`score: bestDayScore`) with **`9` synthetic rivals** drawn from `RIVAL_POOL` (`12` entries: `BoraKüp`, `DenizBlast`, `EkinSpark`, `MertPulse`, `SudeNova`, `KaanZen`, `LinaPixel`, `LeoPrism`, `RenMatrix`, `AtlasPeak`, `DefneGold`, `YigitAce`).
   - Rival selection & scaling is deterministic for a given `(dayKey, profile.id)` pair:
     - `seed = hashStr("${dayKey}:${profile.id}")`.
     - `skillAnchor = clamp(round(profile.bestClassicScore * 0.68 || 1350), 950, 4800)`.
     - Rival `i ∈ [0..8]` uses `RIVAL_POOL[(seed + i * 5) % 12]`, `factor ∈ [0.48, 1.29]` of `skillAnchor`, rounded to nearest `10`, multiplied by `getDayProgressRatio(now)` (`0.28..1.00`), floored at `180` points.
     - Tie-breaker: `isPlayer ? -1 : 1` (player wins exact score ties).
3. **Prizes & Rollover Settlement (`DAILY_TABLE_PRIZES`, `syncDailyTournamentState`):**
   - On day rollover (`current.dayKey !== today`), if `!current.pendingReward && current.bestDayScore > 0`, evaluates final rank at `progressOverride = 1.0` (end-of-day rival ceiling) and stores `pendingReward` for manual claim via `claimDailyTournamentReward`.
   - Note: If a previous day's `pendingReward` was **not yet claimed** when a second day rolls over, `if (!pendingReward && ...)` preserves the unclaimed `pendingReward` without overwriting or stacking.

| Final Rank | Baseline Trophies | `PROP-04` Trophies `[PROPOSED]` | Ability Reward (Preserved) |
|---:|---:|---:|---|
| **`#1`** | `90🏆` | **`55🏆`** | `+1 Bomba` (`bomb`) |
| **`#2`** | `60🏆` | **`38🏆`** | `+1 Yenile` (`reroll`) |
| **`#3`** | `40🏆` | **`25🏆`** | `+1 Döndür` (`rotate`) |
| **`#4`** | `20🏆` | **`12🏆`** | — |
| **`#5`** | `15🏆` | **`8🏆`** | — |
| **`#6–#10`** | `0🏆` | **`0🏆`** | — |

### 4. Live Events (`LIVE_EVENTS` — `src/systems/liveEvents.ts`)

1. **Alternating Daily Schedule (`getActiveLiveEvent`):**
   - Computes `dayNum = Number(dayKey.replace(/-/g, '')) || 0` and selects `LIVE_EVENTS[dayNum % 2]`.
   - Runs inside `PlayArena` with `mode === 'classic'` and `liveEvent` prop active (`PlayArena.tsx:580-584, 1373-1384`).
   - Uses `strictSeeded: false` (`S_3` wave solvability enabled) and activates specials from **turn 1** (`allowSpecials: true`, ignoring Classic's normal `score >= 600` special gate).

2. **Event Specifications (Baseline Code Truth vs `PROP-04`):**

| Event ID | Title (`title`) | Badge (`badgeText`) | `specialChance` | `bombBias` | Duration (`durationSeconds`) | Milestone (`milestoneScore`) | Baseline Reward | `PROP-04` Reward `[PROPOSED]` |
|---|---|---|---:|---:|---:|---:|---|---|
| `bomb_rain` | `Bomba Yağmuru` | `BOMBA MODU` | `0.48` (`42.24%` Bomb / `5.76%` Prism) | `0.88` | `null` (endless until deadlock) | **`1,200`** | `45🏆 + 1× Bomba` | **`30🏆 + 1× Bomba`** |
| `sprint_60` | `Hız Fırtınası` | `60SN SPRİNT` | `0.28` (`18.20%` Bomb / `9.80%` Prism) | `0.65` | **`60s`** | **`900`** | `50🏆 + 1× Yenile` | **`30🏆 + 1× Yenile`** |

3. **Isolation & Milestone Claim Rules (`App.tsx:861-872, 1087-1109`):**
   - Completing a Live Event run checks `!synced.milestoneClaimed && cleanScore >= event.milestoneScore`. Once reached, `rewardTrophies` and `+1 rewardAbility` are granted **once per `dayKey`** (`milestoneClaimed: true`), while `bestScore` continues tracking personal event high score for the day.
   - Live Event runs **never** write to `bestClassicScore`, `weeklyBestScore`, `submitClassicScore`, or `dailyTournament`, but **do** credit `recordDailyGameplayEvent`, `awardKuboPassXp`, and `recordClubLines`.
   - Note: `recordLiveEventResult` grants `event.rewardTrophies` directly without multiplying by `getActiveTrophyMultiplier` (unlike Classic run base trophies in `handleClassicFinish`).

### 5. Phase 2 Proposals (`[PROPOSED FOR USER APPROVAL]` — `PROP-04`)

1. **Passive Daily Faucet Rebalance (`~35–40%` Trim):**
   - **Verified Problem (`task-4544` `economySim.ts`):** Core F2P earns `50,211🏆` (`dailyQuestsAndStreak`) + `28,630🏆` (`dailyTournament`) + `17,355🏆` (`liveEvents`) = **`96,196🏆/yr` (`56.0%` of `171,852🏆/yr`)**, saturating the entire `73,100🏆` cosmetic catalog on **Day `135`** and accumulating **`+103,332🏆`** unspent surplus by Day `365`.
   - **Proposed Targets (`PROP-04`):** Trim combined daily meta faucets by **`~35–40%`** toward **`~55,000–62,000🏆/yr`** (`~32,500🏆` quests/streak + `~17,600🏆` tournament + `~10,950🏆` live events ≈ **`~61,050🏆/yr`**) using the per-item tables above while **preserving 100% of ability grants** (`rotate`, `reroll`, `bomb`), shifting Core F2P catalog saturation from **Day `135` to Day `240–280`**.
2. **Honest Bot Disclosure on `Günün Masası` (Pillar 3):**
   - Add an explicit **`"Bot / Sanal Tablo Rakipleri"`** label and info tooltip on the Daily Tournament leaderboard modal so players know the `9` rivals (`RIVAL_POOL`) are deterministic skill-banded virtual opponents rather than live matched players.
3. **Server-Anchored UTC+3 Time & Missing Tamper Guards (Phase 3 Handoff — `SEC-P1-07`):**
   - Add `maxSeenDateKey` monotonic date clamping to `syncDailyTournamentState` (`dailyTournament.ts`) and `syncLiveEventState` (`liveEvents.ts`) immediately, closing the date-flip farming loop (`SEC-P1-07`).
   - In Phase 3, return authoritative `serverTimeMs` / `serverDayKey` (`UTC+3`) from `POST /api/session` (and `/ws` `hello`), computing daily resets against `Date.now() + serverClockOffsetMs` so offline forward device-clock skipping (`+1 day` per claim) cannot advance streaks, quests, tournaments, or live events.

---

## Formulas

### 1. Turkey Time (`UTC+3`) Day Key & Reset Boundaries (`dailyQuests.ts:154-174`, `dailyTournament.ts:72-85`)

Let $\text{TR\_OFFSET\_MS} = 3 \times 3600 \times 1000 = 10{,}800{,}000\text{ ms}$, and $t_{\text{utc}}$ be current epoch milliseconds (`now.getTime()` in baseline; `Date.now() + serverClockOffsetMs` under `PROP-04`):

$$t_{\text{tr}} = t_{\text{utc}} + \text{TR\_OFFSET\_MS}$$

$$\text{dayKey}(t_{\text{utc}}) = \text{YYYY-MM-DD}\big(\text{UTCDateComponents}(t_{\text{tr}})\big)$$

$$\text{getDailyResetDate}(t_{\text{utc}}) = \text{Date.UTC}(Y_{\text{tr}}, M_{\text{tr}}, D_{\text{tr}}, 23, 59, 59, 999) - \text{TR\_OFFSET\_MS}$$

**Day Progress Ratio (`getDayProgressRatio`):**
Let $m_{\text{today}} = 60 \cdot H_{\text{tr}} + \text{Min}_{\text{tr}} \in [0, 1439]$:

$$p(t_{\text{utc}}) = \text{clamp}\left(0.28 + \frac{m_{\text{today}}}{1440} \times 0.72,\; 0.28,\; 1.00\right)$$

### 2. Monotonic Date Guard & Streak Progression (`syncDailyState`, `dailyQuests.ts:205-289`)

Let $D_{\text{raw}} = \text{dayKey}(t_{\text{utc}})$, and let $D_{\max}$ be the lexicographical maximum over `[state.maxSeenDateKey, state.lastStreakClaimDay, ...claimedStreakDates, (hasActivity ? state.dayKey : null)]`:

$$D_{\text{today}} = \begin{cases} D_{\max}, & D_{\max} \text{ defined} \land D_{\text{raw}} < D_{\max} \\ D_{\text{raw}}, & \text{otherwise} \end{cases}$$

$$D_{\text{yest}} = \text{dayKey}(D_{\text{today}} - 86{,}400{,}000\text{ ms})$$

Let $s = \text{clamp}(\lfloor \text{state.loginStreak} \rfloor, 0, 7)$:

$$s' = \begin{cases}
0, & \text{lastClaim} \notin \{\text{null}, D_{\text{today}}, D_{\text{yest}}\} \\
0, & \text{state.dayKey} \ne D_{\text{today}} \land \text{lastClaim} = D_{\text{yest}} \land s \ge 7 \\
s, & \text{otherwise}
\end{cases}$$

Next claimable streak day number (when `lastClaim !== D_today` and `D_today ∉ claimedStreakDates` and `t_utc >= lastDailyClaimEpochMs`):

$$\text{dayNumber} = (s' \bmod 7) + 1 \in \{1, 2, 3, 4, 5, 6, 7\}$$

### 3. Deterministic Quest & Live Event Selection (`getQuestsForDay`, `getActiveLiveEvent`)

**32-bit FNV-1a Hash (`hashDayKey` / `hashStr`):**

$$H_0 = 2166136261, \qquad H_{k+1} = \big((H_k \oplus \text{charCode}_k) \times 16777619\big) \bmod 2^{32}$$

With $h = H_L$:

$$\text{Quests}(D) = \big[\text{POOL\_SCORE}[h \bmod 2],\; \text{POOL\_TECHNIQUE}[(h \gg 4) \bmod 2],\; \text{POOL\_MODES}[(h \gg 8) \bmod 3]\big]$$

$$\text{ActiveLiveEvent}(D) = \text{LIVE\_EVENTS}\big[\text{int}(\text{stripHyphens}(D)) \bmod 2\big]$$

### 4. Daily Tournament Rival Scaling (`buildDailyTournamentTable`, `dailyTournament.ts:96-145`)

Let $S_{\text{best}} = \text{profile.bestClassicScore}$ and $p = \text{progressOverride} \in \{p(t_{\text{utc}}), 1.0\}$:

$$\text{skillAnchor} = \text{clamp}\big(\text{round}(S_{\text{best}} \times 0.68) \lor 1350,\; 950,\; 4800\big)$$

For rival index $i \in \{0, \dots, 8\}$ with $s_0 = \text{hashStr}(\text{dayKey} + \text{":"} + \text{profile.id})$ and $h_i = \text{hashStr}(s_0 + \text{":rival:"} + i)$:

$$\text{factor}_i = 0.48 + \frac{h_i \bmod 82}{100} \in [0.48, 1.29]$$

$$\text{targetEndScore}_i = 10 \cdot \text{round}\left(\frac{\text{skillAnchor} \times \text{factor}_i}{10}\right)$$

$$\text{liveScore}_i = \max\left(180,\; 10 \cdot \text{round}\left(\frac{\text{targetEndScore}_i \times p}{10}\right)\right)$$

$$\text{rivalMmr}_i = \max\Big(80,\; \text{profile.vsRating} + \big(((h_i \gg 5) \bmod 280) - 140\big)\Big)$$

### 5. Annual Faucet Yield Equations (`Baseline` vs `PROP-04`)

- **Daily Quests + Chest Expected Daily Trophy Yield (assuming 3/3 completion):**
  - Baseline: $\mathbb{E}[\text{Quests}] = \frac{20+24}{2} + \frac{18+22}{2} + \frac{25+28+22}{3} + 50 = 22 + 20 + 25 + 50 = \mathbf{117.0\text{🏆/day}}$ (`110..124🏆` range).
  - `PROP-04`: $\mathbb{E}[\text{Quests}_{\text{P4}}] = \frac{14+16}{2} + \frac{12+14}{2} + \frac{16+18+15}{3} + 30 = 15 + 13 + 16.33 + 30 = \mathbf{74.33\text{🏆/day}}$ (`71..78🏆` range, `-36.5%`).
- **7-Day Streak Average:**
  - Baseline: $320 / 7 = \mathbf{45.71\text{🏆/day}}$ (`16,686🏆/yr` theoretical max at 365d).
  - `PROP-04`: $210 / 7 = \mathbf{30.00\text{🏆/day}}$ (`10,950🏆/yr` theoretical max, `-34.4%`).
- **Combined `task-4544` Core F2P Annual Impact:**
  - Baseline observed (`economySim.ts`): `50,211 + 28,630 + 17,355` = **`96,196🏆/yr`** (`263.6🏆/day`).
  - `PROP-04` projected (`-36.5%` blended): `~32,500 + ~17,600 + ~10,950` = **`~61,050🏆/yr`** (`~167.3🏆/day`, saving **`~35,146🏆/yr`**).

---

## Edge Cases

1. **Odd-Month Boundary Double Live Event (`dayNum % 2`):**
   - `getActiveLiveEvent` hashes `Number(dayKey.replace(/-/g, '')) % 2`. When a `31`-day month ends (`YYYYMM31`, odd) and the next month begins (`YYYYMM01`, odd), `dayNum % 2` evaluates to `1` (`sprint_60`) on **two consecutive days** (same on `Feb 29 -> Mar 01` in leap years).
   - *Design Choice:* Retain deterministic date-based parity or migrate `getActiveLiveEvent` in Phase 3 to `Math.floor(trEpochMs / 86_400_000) % 2` if strict 1-1 alternation across month boundaries is desired; `syncLiveEventState` still resets `milestoneClaimed: false` cleanly because `dayKey !== today`.
2. **Midnight Rollover Mid-Session (`23:59 -> 00:01 UTC+3`):**
   - If a player starts a Classic or Live Event run at `23:58 UTC+3` and finishes at `00:02 UTC+3`, `handleSessionProgress` passes `now = new Date()` (`00:02`), recording the run under the **new** `dayKey` (and settling the prior day's Tournament at `progressOverride = 1.0` with `bestDayScore` before the run).
   - *Guard:* `PlayArena` keeps the launched `liveEvent` prop active for that run (`activeLiveEvent` in React state), while `recordLiveEventResult` evaluates `getActiveLiveEvent(now)` at finish time—if `00:02` flipped the active event, the player could earn the *new* day's milestone via the *previous* day's ruleset. Phase 3 should pass the run's started `eventId` into `recordLiveEventResult` or lock `dayKey` at run start.
3. **Live Event Toast Early-Return Masking (`App.tsx:864-872`):**
   - In `handleSessionProgress`, when `evRes.milestoneReachedNow === true`, the callback returns early at `App.tsx:870` after showing the Live Event reward toast—suppressing simultaneous toasts for `newlyCompletedQuests`, `clubRes.chestJustUnlocked`, or `passRes.leveledUp` (state updates are still persisted accurately on `finalProfile`).
4. **Daily Tournament Unclaimed Reward Rollover (`dailyTournament.ts:165-185`):**
   - If a player wins a prize on Day `T`, ignores it on Day `T+1`, and plays on Day `T+1`, then on Day `T+2` rollover `if (!pendingReward && ...)` skips calculating Day `T+1`'s prize until Day `T`'s `pendingReward` is claimed—preventing overwriting the older reward while capping unclaimed backlog to `1` pending prize.
   - `bestClassicScore === 0` fallback: `profile.bestClassicScore * 0.68 || 1350` prevents a `0` anchor on Day 1, though new players with `bestClassicScore < 1397` all clamp to the `950` `skillAnchor` floor (`950 * 0.48 = 456` to `950 * 1.29 = 1,226` rival scores).
5. **Adventure Completion Cliff in Daily Quests (`q_adv_win_1`):**
   - Once a player finishes all 20 Adventure stages (`completedLevels.length === 20`), `q_adv_win_1` (`1/3` of all days) still requires replaying any Adventure stage (`App.tsx` `onJumpToAction` clamps `nextLvl` to `20`). Replaying Stage 1 yields `2🏆` + satisfies `q_adv_win_1` + unlocks the `DAILY_ALL_QUESTS_CHEST`, which is intentional replay retention—ensure UI messaging makes replaying completed stages obvious.
6. **Clock Tampering & Exploit Audit (`SEC-P1-07`, Sirlin Check):**
   - *Backward Clock Rollback:* Blocked in `dailyQuests.ts` (`maxSeenDateKey` + `lastDailyClaimEpochMs` + `claimedStreakDates`), **currently EXPLOITABLE** in `dailyTournament.ts` and `liveEvents.ts` (no `maxSeenDateKey` guard; toggling between two dates repeatedly farms `+90🏆+1 Bomb` and `+45/50🏆+1 ability`).
   - *Forward Clock Advancement:* Currently **EXPLOITABLE** offline across all 4 sub-systems (`now = new Date()`); closed by `PROP-04` (`maxSeenDateKey` guards in Tournament/LiveEvents + Phase 3 server UTC+3 time anchoring via `/api/session`).
   - *Live Event Double-Dipping:* Already mitigated—`!activeLiveEvent` prevents `bomb_rain` (`specialChance: 0.48`) inflated scores from entering `dailyTournament` or `bestClassicScore`/`weeklyBestScore`.

---

## Dependencies

- **Depends On:** `core-puzzle-and-pieces.md`, `scoring-and-specials.md`, `vs-mmr-leagues.md`, `adventure-20-levels.md`, `store-iap.md`, `rewarded-ads.md`
- **Depended On By:** None (Leaf Meta)

### Integration Contracts

| Direction | Counterpart System | Data / Event Contract |
|---|---|---|
| **Upstream Input** | `core-puzzle-and-pieces.md` | Consumes `generateTray(..., { allowSpecials: true, specialChance, bombBias })` for `bomb_rain` (`0.48 / 0.88`) and `sprint_60` (`0.28 / 0.65`) and `linesCleared` counts for `q_lines_12`. |
| **Upstream Input** | `scoring-and-specials.md` | Consumes `score`, `maxStreak`, and `abilities` (`rotate`, `reroll`, `bomb`) inventory counts; `bestClassicScore` anchors `dailyTournament` `skillAnchor`; `recordDailyGameplayEvent` consumes `classic_points`, `classic_single`, `max_combo`. |
| **Upstream Input** | `vs-mmr-leagues.md` | Consumes `vs` session outcomes (`mode: 'vs'`, `won`) for `q_vs_play_2` and `q_vs_win_1`, and reads `profile.vsRating` to seed `dailyTournament` `rivalMmr`. |
| **Upstream Input** | `adventure-20-levels.md` | Consumes `adventure` win events (`mode: 'adventure'`, `won: true`) for `q_adv_win_1` and routes `actionTarget: 'adventure'` via `onJumpToAction`. |
| **Upstream Input** | `store-iap.md` | Anchors cosmetic catalog size (`73,100🏆` total / `63,150🏆` excl. Pass Gold) and ability store prices (`35 / 70 / 100🏆`) used to calibrate `PROP-04` saturation Day `240–280`. |
| **Upstream Input** | `rewarded-ads.md` | Shares the daily `UTC+3` `maxSeenDateKey` anti-tamper pattern (`TR_OFFSET_MS`) and coordinates daily active ad/free-trophy retention loops without double-counting `daily_trophies`. |

---

## Tuning Knobs

| Knob Name | Category | Current Default | Proposed (`PROP-04`) / Valid Range | Location | Rationale |
|---|---|---|---|---|---|
| `DAILY_STREAK_REWARDS` (weekly 🏆) | **Economy** | `320🏆` (`15..120🏆`) | **`210🏆`** (`10..75🏆`, `-34.4%`) | `src/systems/dailyQuests.ts:28-44` | Cuts passive weekly faucet while keeping Day 7 (`75🏆 + 2 Bomb`) aspirational and all `8` abilities intact. |
| `POOL_*` Quest Trophies | **Economy** | `18..28🏆` (`mean 67🏆/d`) | **`12..18🏆`** (`mean 44.3🏆/d`, `-33.8%`) | `src/systems/dailyQuests.ts:67-145` | Aligns individual quest payouts with `PROP-04` `35–40%` trim while preserving ability grants. |
| `DAILY_ALL_QUESTS_CHEST.trophies` | **Economy** | `50🏆` (`+ 1 Bomb`) | **`30🏆`** (`+ 1 Bomb`, `25–35🏆`) | `src/systems/dailyQuests.ts:147-152` | Retains `3/3` completion hook via `1× Bomba` (`100🏆` store value) while curbing liquid trophy excess. |
| `DAILY_TABLE_PRIZES` (`#1..#5`) | **Economy** | `90 / 60 / 40 / 20 / 15🏆` | **`55 / 38 / 25 / 12 / 8🏆`** (`-38.7%`) | `src/systems/dailyTournament.ts:40-46` | Cuts `28,630🏆/yr` tournament inflation toward `~17,600🏆/yr` while keeping `#1–#3` ability rewards. |
| `skillAnchor` (`bestClassicScore * 0.68`) | **Curve** | `clamp(0.68*best, 950, 4800)` | `0.65–0.75 × best`, `[950, 4800]` | `src/systems/dailyTournament.ts:108` | Ensures Top-5 ranks feel achievable for casuals (`1350` default) and competitive for veterans (`4800`). |
| `getDayProgressRatio` Floor | **Feel** | `0.28` at `00:00` -> `1.00` | `0.20–0.35` floor | `src/systems/dailyTournament.ts:80-85` | Keeps morning tables populated with realistic partial rival scores before evening `1.00` settlement. |
| `LIVE_EVENTS` Rewards (`bomb_rain` / `sprint_60`) | **Economy** | `45🏆` / `50🏆` | **`30🏆` / `30🏆`** (`25–35🏆`) | `src/systems/liveEvents.ts:29-58` | Cuts `17,355🏆/yr` live event inflation toward `~10,950🏆/yr` while preserving `+1 Bomb` / `+1 Reroll`. |
| `LIVE_EVENTS` Milestones | **Gate** | `1,200` (`bomb_rain`) / `900` (`sprint_60`) | `1,000–1,400` / `800–1,100` | `src/systems/liveEvents.ts:38, 52` | Achievable in 1–2 `2–4` min sessions (**Pillar 4**) without trivial instant completion. |
| `bomb_rain` (`specialChance` / `bombBias`) | **Feel** | `0.48` / `0.88` | `0.40–0.55` / `0.80–0.90` | `src/systems/liveEvents.ts:35-36` | Delivers explosive `3×3` board spectacle distinct from `0.12` standard Classic. |
| `sprint_60` `durationSeconds` | **Feel** | `60s` (`0.28` / `0.65`) | `45s–75s` | `src/systems/liveEvents.ts:49-51` | Enforces crisp 1-minute speed-puzzle adrenaline twist. |
| `TR_OFFSET_MS` + `maxSeenDateKey` | **Gate** | Client `Date.now() + 3h` | Server `/api/session` UTC+3 + `maxSeen` on all 4 | `dailyQuests.ts`, `dailyTournament.ts`, `liveEvents.ts` | Closes `SEC-P1-07` offline clock-skipping and date-flip exploits. |

---

## Acceptance Criteria

### Functional Criteria (`TR-DQS-*`)
1. **`TR-DQS-01` (Soft 7-Day Streak & Anti-Rollback):** `claimLoginStreakReward` advances `(loginStreak % 7) + 1`, resets cleanly to Day `1` after missed days (`lastClaim !== today && lastClaim !== yesterday`) or after Day `7` completion (`lastClaim === yesterday && loginStreak >= 7`), and rejects backward clock claims via `maxSeenDateKey`, `lastDailyClaimEpochMs`, and `claimedStreakDates`.
2. **`TR-DQS-02` (Deterministic Daily Quests & Grand Chest):** `getQuestsForDay(dayKey)` returns exactly 3 quests (`1` from `POOL_SCORE`, `1` from `POOL_TECHNIQUE`, `1` from `POOL_MODES`), tracks cumulative vs peak metrics accurately across `classic`, `adventure`, and `vs`, unlocks `DAILY_ALL_QUESTS_CHEST` upon `3/3` completion, and resets progress on `UTC+3` day rollover.
3. **`TR-DQS-03` (Daily Tournament Isolation & Settlement):** `recordTournamentScore` runs exclusively for standard Classic (`!activeLiveEvent`), generates `9` deterministic rivals scaled by `skillAnchor` and `getDayProgressRatio` (`0.28..1.00`), settles `pendingReward` at `progressOverride = 1.0` on rollover, and enforces `maxSeenDateKey` (`PROP-04` / `SEC-P1-07`) to block date-toggle farming.
4. **`TR-DQS-04` (Daily Tournament Bot Disclosure — `PROP-04`):** Daily Tournament UI clearly labels the `9` table opponents as **`"Bot / Sanal Tablo Rakipleri"`** (Pillar 3 compliance).
5. **`TR-DQS-05` (Live Events & Milestone Isolation):** `getActiveLiveEvent` alternates `bomb_rain` (`specialChance: 0.48`, `bombBias: 0.88`, `1,200` milestone) and `sprint_60` (`60s`, `0.28`, `0.65`, `900` milestone), grants the milestone reward at most once per `dayKey` (guarded by `maxSeenDateKey` under `PROP-04`), and never writes scores to `bestClassicScore`, `weeklyBestScore`, or `submitClassicScore`.
6. **`TR-DQS-06` (`PROP-04` 365-Day Economy Target):** Applying `PROP-04` trophy values (`210🏆/wk` streak, `12–18🏆` quests + `30🏆` chest, `55/38/25/12/8🏆` tournament, `30🏆` live events) and executing `tools/sim/economySim.ts` (`pnpm run sim`) yields combined Core F2P daily meta faucets within **`55,000–62,000🏆/yr`** and shifts Core F2P full-catalog saturation from Day `135` to **Day `240–280`**.
7. **`TR-DQS-07` (Server-Anchored Daily Clock — Phase 3):** `TR_OFFSET_MS` day-key calculations consume server-provided `UTC+3` time offset from `/api/session` so offline forward device-clock changes cannot advance streaks, quests, tournaments, or live events (`SEC-P1-07`).

### Experiential Criteria (Playtest Validation)
1. **Low-Friction Daily Return:** `>= 85%` of playtest users claim their Daily Streak and understand all 3 Daily Quest progress bars and deep-link buttons within `15` seconds of opening `DailyHubModal` without confusion.
2. **Honest Competition Perception:** `>= 90%` of playtest users viewing `Günün Masası` immediately recognize that the 9 table rivals are `Bot / Sanal Tablo Rakipleri` while still feeling motivated to beat their projected daily score anchor.
3. **Mode Variety Satisfaction:** Players complete `bomb_rain` and `sprint_60` milestones within `1–2` runs (`<= 5` minutes total), perceiving Live Events as an exciting rhythmic change of pace rather than a forced grind.
