# System GDD: Clubs & Leaderboards

- **Document ID:** `GDD-CLB-011`
- **System ID:** System #13 (`Clubs & Leaderboard`)
- **Layer:** Social (`P2`)
- **Status:** `Designed` *(Phase 2 Systems Design — baseline truth verified from code; `[PROPOSED FOR USER APPROVAL]` **`PROP-10`** sub-proposals `PROP-10a`–`PROP-10d` [aliased to `PROP-13a`–`PROP-13d` below] pending Phase 2 Gate sign-off; includes `H-07` preset club bot-line rebalance `40–60/140` so Solo `80`-line clubs are not penalized `3.2×`)*
- **Package ID:** `com.kuboclash.game`
- **Last Updated:** 2026-12-17
- **Primary Code Truth Sources:**
  - `src/systems/clubSystem.ts` (`CLUB_WEEKLY_TARGET_LINES`, `CLUB_CHEST_TROPHIES`, `PRESET_CLUBS`, `syncClubState`, `joinPresetClub`, `createCustomClub`, `updateCustomClubSettings`, `kickClubMember`, `recordClubLines`, `claimClubChestReward`)
  - `src/systems/leaderboard.ts` (`LeaderboardTab`, `WEEKLY_PRIZE_TIERS`, `WEEKLY_SEED_PLAYERS`, `GLOBAL_ALLTIME_PLAYERS`, `VS_LEAGUE_PLAYERS`, `getWeeklyRewardForRank`, `buildLeaderboard`, `submitLeaderboardScoreWithSession`)
  - `server/leaderboardStore.ts` (`MAX_CLASSIC_SCORE`, `SEED_WEEKLY`, `SEED_GLOBAL`, `SEED_VS`, `LeaderboardStore`)
  - `server/index.ts` (`GET /api/leaderboard`, `POST /api/leaderboard/submit`, `GET /api/players/profile`)
  - `server/matchmaker.ts` (`hello`, `submitVsRating`, `getPlayerPublicProfile`)
  - `src/systems/economy.ts` (`getWeeklyResetDate`, `getWeeklyPeriodId`, `settleWeeklyPeriod`, `loadProfile`)
  - `src/ui/ClubModal.tsx`, `src/ui/LeaderboardScreen.tsx`, `src/ui/App.tsx`
  - `docs/PHASE0_SECURITY_AUDIT.md` (`SEC-P0-01`, `SEC-P0-02`, `SEC-P1-06`, `SEC-P1-07`, `SEC-P1-08`)

---

## Summary

The **Clubs & Leaderboards** system anchors KuboClash's social competition and weekly collective retention. Competitive rankings span three server-persisted tabs (`weekly` Classic weekly race with `+300🏆` `#1` payout and `golden-empire` unlock, `global` all-time single-game Classic peak up to `MAX_CLASSIC_SCORE = 2_000_000`, and `vs` monthly MMR league ladder) alongside a fourth `clubs` tab and `ClubModal` driving a shared **`140`-line weekly Club Chest** (`+120🏆` + `+1 Bomba`).

This Phase 2 specification documents the verified codebase baseline and defines four **`[PROPOSED FOR USER APPROVAL]`** remediations: **`PROP-13a` (Honest Bot Disclosure)** replacing `'Sıralama Oyuncusu'` (`LeaderboardScreen.tsx:940`) and unmarked `BOT-*` preset club teammates with explicit `'Bot'` / `'Örnek Sıralama Botu'` badges; **`PROP-13b` (Custom Club Control — Beta Feedback #38)** adding an explicit `"Solo / Gerçek Üyeler"` vs `"Bot Takviyeli"` mode toggle, bulk bot-clear/add controls for `Başkan`, custom motto/emblem sync on the `Kulüp` tab, and the Phase 4/5 server-backed club roster roadmap; **`PROP-13c` (Feedback #38 ~`49,751`/`50,000` Global Sync & Divergence Fix)** resolving the observed `score_surge_25` (`1.25×`) local-vs-server `bestClassicScore` split (`App.tsx:1085-1110`), missing offline submission retry queue, and `reconcileLeaderboardEntries` stale/tamper precedence; and **`PROP-13d` (Security & Integrity Handoff)** addressing `SEC-P0-02` run/seed telemetry validation on `/api/leaderboard/submit`, `SEC-P0-01` `/ws` `hello` impersonation, and `SEC-P1-07` weekly/club rollover clock protection.

---

## Overview

In KuboClash's nested gameplay loop architecture:
- **Micro-Loop (30s):** Every Classic, Adventure, or 1v1 VS line clear immediately increments the player's Club Chest contribution (`+1` progress per cleared row/column), while breaking `previousBestRef` mid-run in Classic triggers live record fanfare (`PlayArena.tsx:1275-1291`).
- **Meso-Loop (5–15 min):** After a Classic run or VS duel, players open `LeaderboardScreen` to check rank movement across `Haftalık`, `Global`, `VS Ligi`, and `Kulüp`, inspect rival profiles, add friends (`KC-*`), or track progress toward the `140`-line Club Chest (`+120🏆` + `+1 Bomba`).
- **Macro-Loop (Weekly Sunday `23:59 UTC+3` & Monthly VS Season):** Weekly resets settle Classic trophy tiers (`#1`–`#50`), award consecutive `#1` champion crowns (`1×`, `2×`, `3×` streak) and `golden-empire`, and reset weekly Club Chest progress (`claimedClubChestPeriods` prevents leave-rejoin double claims). Monthly VS seasons roll over `vs` rankings via `calculateSeasonSoftResetMmr`.

### Systems Dynamics (Reinforcing & Balancing Loops)
- **Reinforcing Growth Loop (`R1 — Prestige & Streak Momentum`):** High Classic mastery -> higher `weeklyBestScore` -> `#1` weekly settlement (`+300🏆` + `golden-empire` + `crown_weekly_champ`) -> consecutive `#1` streaks (`2×` `crown_double_emperor`, `3×` `crown_dynasty_diamond`) -> visible Crown prestige on leaderboard rows and profile showcases -> sustained weekly re-engagement.
- **Reinforcing Cooperative Loop (`R2 — Cross-Mode Line Pooling`):** Playing any core mode (Classic, Adventure, VS) feeds `recordClubLines` -> unlocks the `140`-line weekly chest (`+120🏆` + `1× Bomba` = `220🏆` store-equivalent value) -> Bomb charges help clear tight Adventure/Classic boards -> generates further line clears.
- **Balancing Stability Loops (`B1–B3`):**
  - `B1 (Weekly Period Reset & Anti-Hopping Guard):` `weeklyBestScore` resets to `0` every Sunday `23:59 UTC+3`, and `claimedClubChestPeriods` blocks claiming the `140`-line chest twice in the same `weeklyPeriodId` by leaving and rejoining clubs (`clubSystem.ts:320-321`).
  - `B2 (Single-Game Peak vs Cumulative Grind):` Global & Weekly Classic rank **single-game peak score** rather than cumulative points, preventing raw session-time grinding from displacing high-skill runs.
  - `B3 (Top-50 Server Window & Bot Transparency):` `LeaderboardStore.getLeaderboard` bounds payload size to Top `50` entries (`server/leaderboardStore.ts:368, 381, 392`), while `PROP-13a` prevents synthetic seed/preset bots from masquerading as real players.

---

## Player Fantasy

Designed backward via the **MDA Framework**:
- **Primary Aesthetics:**
  - **Competition & Prestige:** Seeing your name rise onto the Top-3 elevated podium, claiming Sunday `#1` to earn `Altın İmparatorluk` and consecutive weekly Crowns (`Çifte Taç`, `Efsane Hanedan`), and benchmarking all-time single-run Classic mastery on the Global board.
  - **Fellowship & Ownership:** Forming or customizing a Club (`name`, `motto`, `emblemColor`, `minTrophies`, `joinPolicy`) as `Başkan`, contributing lines across every game mode toward a shared weekly vault, and knowing clearly whether teammates are real friends or optional bot helpers.
  - **Trust & Fairness (Pillar 3):** Complete honesty about who is a human player vs a seed/club bot, reliable score syncing so a genuine `49,751+` Global record never feels lost or artificially capped, and confidence that `#1` on the leaderboard wasn't spoofed via raw API calls.
- **Self-Determination Theory (SDT) Alignment:**
  - **Autonomy:** Choose between joining one of 3 preset clubs or founding a customizable club with explicit control over `"Solo / Gerçek Üyeler"` vs `"Bot Takviyeli"` mode (`PROP-13b`), and compete across 3 distinct leaderboard ladders (`weekly`, `global`, `vs`).
  - **Competence:** Clear rank badges, exact weekly prize previews (`+300🏆` down to `+15🏆`), live countdown timers to Sunday `23:59 UTC+3`, and unambiguous `"Tek Oyun Rekoru"` criteria on the Global tab.
  - **Relatedness:** Public player inspection modals, friend-list status badges (`Arkadaş`), club identities (`CLB-XXXX`), and shared cooperative weekly targets.

---

## Detailed Rules

### 1. Leaderboard Architecture & Tab Rules (`src/systems/leaderboard.ts`, `server/leaderboardStore.ts`)

| Tab ID | UI Label | Ranking Metric | Population & Seed Pool | Reset Cadence | Server Slice Cap |
|---|---|---|---|---|---|
| `'weekly'` | `Haftalık` | Highest **single Classic run** score in current `weeklyPeriodId` (unboosted, non-`liveEvent`) | `9` `SEED_WEEKLY` bots (`740..6,840`) + live `POST /api/leaderboard/submit` entries | Sunday `23:59:59.999 UTC+3` (`getWeeklyResetDate`) | Top `50` descending (`server/leaderboardStore.ts:368`) |
| `'global'` | `Global` | All-time highest **single Classic run** score (`MAX_CLASSIC_SCORE = 2_000_000`) | `9` `SEED_GLOBAL` bots (`6,300..42,900`) + persistent server entries | **Never resets** (All-time permanent) | Top `50` descending (`server/leaderboardStore.ts:381`) |
| `'vs'` | `VS Ligi` | Authoritative `vsRating` (MMR) + tie-display `wins` (`vsWins`) | `9` `SEED_VS` bots (`110..4,380` MMR, `3..142` wins) + server `submitVsRating` entries | Monthly (`getVsSeasonId` UTC+3; `calculateSeasonSoftResetMmr`, `wins -> 0`) | Top `50` descending (`server/leaderboardStore.ts:392`) |
| `'clubs'` *(UI-only)* | `Kulüp` | Total `weeklyLines` accumulated by club members in `weeklyPeriodId` | `3` `PRESET_CLUBS` + player's active custom `ClubState` (local only in Phase 2) | Sunday `23:59:59.999 UTC+3` | All `3`–`4` local entries (`LeaderboardScreen.tsx:246-275`) |

- **Unused Legacy Constant Note:** `src/systems/leaderboard.ts:51-61` defines `TR_ALLTIME_PLAYERS` (`9` entries, `2,150..24,850`), which is currently unreferenced by `buildLeaderboard` or `LeaderboardStore`. Retire cleanly or wire only if a dedicated `'tr'` regional filter tab is approved in a future milestone.
- **Submission Eligibility (`src/ui/App.tsx:1095`):**
  - Only standard Classic runs (`!activeLiveEvent` and `!trialThemeId`) submit to `POST /api/leaderboard/submit`.
  - Runs played under `activeLiveEvent` (`bomb_rain` or `sprint_60`) are strictly isolated from `weeklyBestScore`, `bestClassicScore`, and server leaderboards.
  - Note: Classic runs end and trigger `onClassicFinish` on deadlock (`PlayArena.tsx:1203`), Pause -> Restart (`PlayArena.tsx:2606`), or Pause -> Main Menu (`PlayArena.tsx:2620`) when `score > 0` and `!sessionReportedRef.current`.

### 2. Weekly Prize Tiers & Settlement (`WEEKLY_PRIZE_TIERS`, `economy.ts`)

| Weekly Rank | `WEEKLY_PRIZE_TIERS` Label | Trophy Payout | Bonus Unlock / Streak Effect | Current UI & Offline Settlement Discrepancies |
|---|---|---:|---|---|
| **#1** | `1. Sıra 🥇` (`#facc15`) | **`+300 🏆`** | Unlocks `golden-empire` theme; increments `weeklyFirstCount`, `consecutiveWeeklyFirsts` (`2×` -> `crown_double_emperor`, `3×` -> `crown_dynasty_diamond`), `ach_weekly_1` (`crown_weekly_champ`) | Offline `economy.ts:506` checks `weeklyBestScore > 6840` (`SEED_WEEKLY[0].score`). |
| **#2** | `2. Sıra 🥈` (`#cbd5e1`) | **`+180 🏆`** | — | Offline `economy.ts:508` pays `180🏆` at `>= 4850` (matches `#3` seed `MertVortex`, whereas `#2` seed `NeonZeynep` is `5920`). |
| **#3** | `3. Sıra 🥉` (`#fb923c`) | **`+110 🏆`** | — | Offline `economy.ts:509` pays `110🏆` at `>= 2500`. |
| **#4 – #10** | `İlk 10` (`#38bdf8`) | **`+45 🏆`** | — | Offline `economy.ts:510` pays `45🏆` at `>= 800`. |
| **#11 – #50** | `İlk 50` (`#a78bfa`) | **`+15 🏆`** | — | **Omitted** in `LeaderboardScreen.tsx:648` (`WEEKLY_PRIZE_TIERS.slice(0, 4)`) and **omitted** in offline `economy.ts:505-514` (`0🏆` below `800`). |
| **#51+** | — | **`0 🏆`** | — | `getWeeklyRewardForRank(rank)` returns `0`. |

- **Settlement Consistency Fix (Phase 3 Implementation):** Render all `5` tiers (`WEEKLY_PRIZE_TIERS`, adding `İlk 50: +15🏆` in `LeaderboardScreen.tsx:648` with Royal Craft Cobalt/Sky accent instead of `#a78bfa`), align offline fallback thresholds (`#2 >= 5920`, `#3 >= 4850`, `Top 10 >= 740`, `Top 50 >= 100`), and prefer server-confirmed weekly rank settlement when online (`SEC-P1-07`).

### 3. Honest Bot Disclosure (`[PROPOSED FOR USER APPROVAL — PROP-13a]`)

#### Verified Current Gaps
1. **Leaderboard Seed Bots (`LeaderboardScreen.tsx:940`):** `isSeedBot` is correctly detected (`remote?.isSeedBot ?? !entry.id.trim().toUpperCase().startsWith('KC-')`), covering `w1..w9`, `g1..g9`, and `v1..v9`. However, `LeaderboardScreen.tsx:940` displays **`'Sıralama Oyuncusu'`** ("Ranking Player") instead of `'Bot'`, and neither `LeaderboardRowItem` (`L91-132`) nor the Top-3 Podium (`L802-865`) displays any bot badge.
2. **Seed Bots Addable as Friends (`LeaderboardScreen.tsx:1046-1062`, `App.tsx:1431-1445`):** Tapping `Arkadaş Ekle` on a seed bot inserts it into `profile.friends` locally as an offline friend, blurring synthetic NPCs with real social contacts.
3. **Preset Club `BOT-*` Members (`clubSystem.ts:50-86`, `ClubModal.tsx:554-605`):** All `11` preset club teammates (`BOT-ANK1..4`, `BOT-ZMR1..4`, `BOT-YLD1..3`) render with League shields and `Başkan`/`Üye` roles without any `'Bot'` / `'Takım Botu'` tag.

#### Proposed Phase 2 Specification (`PROP-13a`)
1. **Explicit Seed Bot Labeling:**
   - In `LeaderboardScreen.tsx:940`, replace `'Sıralama Oyuncusu'` with **`'Örnek Sıralama Botu (Bot)'`** (or concise `'BOT'` pill + explanatory subtitle `"Sunucu doluluk örneği — gerçek oyuncu değildir"`).
   - Add a compact amber `BOT` pill (matching `PlayArenaEndModal` Royal Craft amber `#f59e0b`/`#fde68a` styling) directly on every `isSeedBot` row in `LeaderboardRowItem` and on Top-3 Podium cards when `!entry.id.toUpperCase().startsWith('KC-')`.
   - Disable `Arkadaş Ekle` on `isSeedBot` entries with a clear disabled note (`"Botlar arkadaş listesine eklenemez"`).
2. **Explicit Club Bot Labeling:**
   - In `ClubModal.tsx` and `LeaderboardScreen.tsx` (`Kulüp` tab), mark every member with `id.startsWith('BOT-')` (or `isBot: true`) with an inline **`BOT`** / **`Takım Botu`** badge, and tag `PRESET_CLUBS` cards in the Club Browser as **`"Örnek Kulüp • Bot Takımı"`**.

### 4. Beta Feedback #38: Global ~`49,751` / `50,000` Cap & Sync Divergence (`[PROPOSED FOR USER APPROVAL — PROP-13c]`)

#### Exact Observed Code Root Cause (Verified — Never Guessed)
Inspection of `server/leaderboardStore.ts`, `src/systems/leaderboard.ts`, `src/ui/LeaderboardScreen.tsx`, `src/ui/App.tsx`, and `src/systems/economy.ts` confirms:
1. **No `50,000` Hard Score Cap Exists:** `MAX_CLASSIC_SCORE = 2_000_000` (`server/leaderboardStore.ts:9`). The server's `.slice(0, 50)` (`server/leaderboardStore.ts:368, 381, 392`) is a **50-row display limit**, not a `50,000`-point cap.
2. **Exact Cause 1 — `score_surge_25` (`1.25×`) Local-vs-Server Split (`App.tsx:1085-1110`):**
   - When `score_surge_25` (`1.25×`) is active during Classic, `handleClassicFinish(score, earnedTrophies)` computes `boostedScore = Math.round(score * 1.25)`.
   - `App.tsx:1096` sends **unboosted** `score` to `multiplayer.submitClassicScore(profile, score)`, and `App.tsx:1109` saves **unboosted** `score` to `weeklyBestScore`.
   - **HOWEVER**, `App.tsx:1102, 1108` writes `personalScore = Math.max(score, boostedScore)` into **`profile.bestClassicScore`**!
   - *Result:* A raw run of `39,801` with `score_surge_25` stores `bestClassicScore = round(39,801 * 1.25) = 49,751` (`~50,000`) locally—shown in `LeaderboardScreen.tsx:700` (`"Senin Tek Oyun Rekorun"`) and `reconcileLeaderboardEntries` (`L168` `Math.max(entry.score, localScore)`)—while the server Global & Weekly leaderboards only ever receive `39,801`. Subsequent unboosted runs up to `49,750` (e.g., `45,000`) raise `weeklyBestScore` and server rank, yet local `bestClassicScore` appears "stuck" at `49,751` and never reflects in server standings.
3. **Exact Cause 2 — Fire-and-Forget Submission with Zero Retry/Backfill & Cache Race (`App.tsx:1096`, `multiplayer.ts:645-677`, `LeaderboardScreen.tsx:281-322`):**
   - `void multiplayer.submitClassicScore(profile, score)` silently swallows network/timeout/offline errors (`multiplayer.ts:674-676`) with no persistent `pendingClassicScore` retry queue. Once `PlayArena` finishes offline or drops a packet, `bestClassicScore` (`49,751`) is saved locally in `localStorage` and **never** retried on reconnect or when opening `LeaderboardScreen`.
   - Additionally, navigating to `LeaderboardScreen` immediately after a run triggers `GET /api/leaderboard` concurrently with unawaited `POST /api/leaderboard/submit`; if `GET` finishes first, `cachedLeaderboardsByTab['global']` (`LeaderboardScreen.tsx:315`) caches the pre-submit server score until `profile.bestClassicScore` changes again.
4. **Exact Cause 3 — Live Event Isolation & Single-Run Expectation (`App.tsx:1095, 1108-1109`):**
   - Runs played in `activeLiveEvent` (`bomb_rain` / `sprint_60`) never update `bestClassicScore` or submit to Global, and Global compares **single-game best** (`bestClassicScore`) rather than cumulative points across runs.

#### Proposed Fix (`PROP-13c`)
1. **Unify Ranked `bestClassicScore` vs Boosted Personal Best:**
   - Stop writing `score_surge_25`-inflated `boostedScore` into ranked `bestClassicScore` (or store boosted display score in a separate `personalBoostedClassicBest` field in `PlayerProfile` while keeping `bestClassicScore` strictly equal to the unboosted ranked Classic high score submitted to `weeklyBestScore` and `/api/leaderboard/submit`).
   - Update `POTION_CATALOG` (`score_surge_25` description) and `LeaderboardScreen` Global sub-copy to state explicitly that `Zümrüt Skor İksiri` boosts personal/Adventure score milestones and **does not** count toward Ranked Global/Weekly leaderboards.
2. **Reliable Sync Queue & Server Authoritative Reconciliation:**
   - Persist `pendingClassicSubmits` (`{ score, runToken/telemetry, createdAt }`) in `localStorage` whenever `submitClassicScore` fails or runs offline; flush automatically on `multiplayer` connect, `online` event, and `LeaderboardScreen` mount, and backfill `profile.bestClassicScore` (for verified unboosted runs) if server `globalBestScore < profile.bestClassicScore`.
   - Await in-flight `submitClassicScore` before fetching `GET /api/leaderboard` in `LeaderboardScreen`, and have `GET /api/leaderboard?tab=...&playerId=...` always include a `selfSummary` (`rank`, `score`) even when the player ranks `#51+`.
   - In `reconcileLeaderboardEntries` (`LeaderboardScreen.tsx:168`), treat the **server score as authoritative** once synced (removing unconditional client-side `Math.max` override that enables `SEC-P1-08` UI spoofing, showing a `"Senkronize Ediliyor"` chip only while `pendingClassicSubmits.length > 0`).

### 5. Clubs System & Custom Club Control (`src/systems/clubSystem.ts`, `src/ui/ClubModal.tsx`)

#### Verified Current Baseline
- **Constants (`clubSystem.ts:47-48`):** `CLUB_WEEKLY_TARGET_LINES = 140`, `CLUB_CHEST_TROPHIES = 120`, bonus reward `+1 Bomba` (`rewardAbility: 'bomb'`, `rewardAbilityCount: 1`).
- **3 Preset Clubs (`PRESET_CLUBS`):**
  - `club_anadolu` (`CLB-ANK1`, *Anadolu Küpleri*): `4` `BOT-ANK1..4` members (`38+34+22+19 = 113` starting weekly lines; `27` lines needed by player).
  - `club_zumrut` (`CLB-ZMR2`, *Zümrüt Muhafızlar*): `4` `BOT-ZMR1..4` members (`42+31+24+18 = 115` starting weekly lines; `25` lines needed).
  - `club_yildirim` (`CLB-YLD3`, *Yıldırım Takımı*): `3` `BOT-YLD1..3` members (`35+29+21 = 85` starting weekly lines; `55` lines needed).
- **Bot Teammate Auto-Contribution (`clubSystem.ts:283-292`):** On `recordClubLines(profile, linesCleared)`, if `linesCleared >= 2` and `members[0]` is **not** the player (`!m.isPlayer`, i.e., preset clubs or custom clubs with a bot in slot 0), `members[0].weeklyLines` increments by `+1`.
- **Existing Custom Club Controls (`clubSystem.ts:158-260`, `ClubModal.tsx:327-493, 580-602`):**
  - `createCustomClub(profile, rawName)` creates a club with **only 1 member** (`profile` as `'Başkan'`, `0` bots) and code `CLB-${profile.id.replace('KC-', '').slice(0, 4)}`.
  - `updateCustomClubSettings` authorizes `role === 'Başkan'` to edit `name` (`3–24` chars), `motto` (`0–60` chars), `emblemColor` (`#2563EB`, `#F59E0B`, `#10B981`, `#E11D48`, `#8B5CF6`), `minTrophies` (`0 / 250 / 500 / 1000`), and `joinPolicy` (`'open' | 'approval'`).
  - `kickClubMember` authorizes `role === 'Başkan'` to remove non-player, non-`Başkan` members (`At` button in `ClubModal.tsx:580-602`).

#### Proposed Phase 2 Enhancements (`[PROPOSED FOR USER APPROVAL — PROP-13b]`, Addressing Beta Feedback #38)
1. **Explicit `"Solo / Gerçek Üyeler"` vs `"Bot Takviyeli"` Custom Club Mode:**
   - Extend `ClubState` with `helperBotsEnabled: boolean` (default `false` — **`"Solo / Gerçek Üyeler"`**) and `clubMode` badge in `ClubModal` header (`"Solo / Gerçek Üyeler"` vs `"Bot Takviyeli"`).
   - Inside the `Kulübü Düzenle` panel (for `Başkan` of a custom club), add an explicit **Yardımcı Botlar** toggle + one-tap **`"Botları Temizle"`** button:
     - When `helperBotsEnabled` is turned **OFF** (or `"Botları Temizle"` is tapped), all `id.startsWith('BOT-')` members are immediately removed via `kickClubMember` / `clearClubBots` and zero synthetic lines are injected.
     - When `helperBotsEnabled` is turned **ON**, up to `3` clearly badged `BOT-*` helper teammates can fill empty slots (capped at `<= 1` bot line per `linesCleared >= 2` clear, strictly tagged `BOT`).
2. **Solo Custom Club Target Fairness & UI Parity:**
   - When a custom club runs in `"Solo / Gerçek Üyeler"` mode with `1` real member (prior to Phase 4/5 multi-player club networking), either keep `CLUB_WEEKLY_TARGET_LINES = 140` (achievable in ~14–20 Classic/Adventure runs/week at ~7–10 lines/run) or apply a documented solo scaling factor (`SOLO_CLUB_TARGET_LINES = 80` when `members.length === 1 && !helperBotsEnabled`) so solo founders who opt out of bots are not penalized relative to preset clubs needing only `25–55` lines! *(Recommended default: `80` lines for `1`-member solo clubs, `140` lines once `>= 2` members or `helperBotsEnabled === true`.)*
   - Fix `LeaderboardScreen.tsx:268, 534` so custom clubs render their saved `activeClub.motto` (instead of hardcoded `'Haftalık Kulüp Sandığı'`) and `activeClub.emblemColor` on the `Kulüp` tab.
3. **Phase 4/5 Server-Backed Club Roster Roadmap:**
   - Currently `ClubState` is persisted purely in `localStorage` (`PlayerProfile.club`), so sharing `CLB-XXXX` codes (`ClubModal.tsx:623`) cannot yet connect real friends across devices.
   - **Phase 4/5 Contract:** Add server endpoints `POST /api/clubs/create`, `POST /api/clubs/join`, `PATCH /api/clubs/:id`, `POST /api/clubs/:id/kick`, `POST /api/clubs/:id/lines`, and `POST /api/clubs/:id/chest/claim` backed by Upstash/DB with `X-Kubo-Session` leader authorization, `20`-member hard cap, atomic weekly chest claim idempotency, and cross-device invite resolution by `CLB-XXXX`. Until shipped, update `ClubModal.tsx:623` copy so it does not falsely promise live cross-device friend joining via code without server backing.

### 6. Security & Anti-Tamper Hardening (`[PROPOSED FOR USER APPROVAL — PROP-13d]`, `PHASE0_SECURITY_AUDIT.md`)

1. **`SEC-P0-02` (`/api/leaderboard/submit` Score Integrity):**
   - Current `/api/leaderboard/submit` checks only `X-Kubo-Session` and `0 <= score <= 2_000_000` (`server/leaderboardStore.ts:237-245`), allowing forged score submissions.
   - **Phase 3 Spec:** Require a run-telemetry envelope `{ runId, seed, durationSec, movesCount, linesCleared, maxStreak, specialTriggers, clientVersion }` (and optionally compact move-log digest) on `/api/leaderboard/submit`. Server enforces:
     - Single-use `runId` idempotency (prevents replay of one high-score packet).
     - Minimum duration & move plausibility (`durationSec >= 10` for `score >= 1,000`, `movesCount >= 5`, upper-bound score-per-move sanity vs `12.00×` streak cap + `100*L^2` + `allClear` bounds, rejecting impossible `2,000,000` instant packets).
     - Flag anomalous submissions (`score > 300_000` or `score/move > theoreticalMax`) for shadow-quarantine or `422` rejection pending full deterministic replay in Phase 4.
2. **`SEC-P0-01` (`/ws` `hello` Leaderboard Overwrite):**
   - Require verified `X-Kubo-Session` token on WebSocket `/ws` upgrade or `hello` handshake before `Matchmaker` binds `playerId` or updates `LeaderboardStore` `username`/`country` (`server/matchmaker.ts:338-344`).
3. **`SEC-P1-06` & `SEC-P1-07` (Server Persistence & Time Authority):**
   - Await `cloudKvSet` (or write queued/per-period shards) in `LeaderboardStore.save()`, add rate limiting to `GET /api/leaderboard` (`60/min` IP), and move weekly `#1` settlement (`economy.ts:505-514`) + `weeklyPeriodId` club chest validation to server UTC+3 time authority with `maxSeenDateKey` monotonicity.

---

## Formulas

### Formula 1: Weekly Classic Rank Reward (`getWeeklyRewardForRank`)

**Named Expression:**
$$R_{\text{weekly}}(r) = \begin{cases}
300, & r = 1 \\
180, & r = 2 \\
110, & r = 3 \\
45, & 4 \le r \le 10 \\
15, & 11 \le r \le 50 \\
0, & r > 50 \lor r \le 0
\end{cases}$$

**Variable Table:**

| Symbol | Type | Range | Description |
|---|---|---|---|
| $r$ | int | $[1, \infty)$ | 1-indexed descending rank in `weekly` leaderboard (`idx + 1`) |
| $R_{\text{weekly}}(r)$ | int | $\{0, 15, 45, 110, 180, 300\}$ | Weekly Trophy (`🏆`) payout previewed per row and settled at Sunday `23:59:59.999 UTC+3` |

**Output Range:** Discrete trophy reward $\in \{0, 15, 45, 110, 180, 300\}$. Rank `1` additionally unlocks `golden-empire` theme and increments `consecutiveWeeklyFirsts`.

**Worked Example:** A player finishing at $r = 7$ receives $R_{\text{weekly}}(7) = \mathbf{45\text{🏆}}$; finishing at $r = 1$ with `consecutiveWeeklyFirsts = 1` increments streak to `2×`, awarding `300🏆` (weekly rank) + `200🏆` (`ach_weekly_2_streak`) + `crown_double_emperor`.

---

### Formula 2: Weekly Reset & Period ID (`getWeeklyResetDate`, `getWeeklyPeriodId`)

**Named Expression:**
$$t_{\text{TR}} = t_{\text{UTC}} + 10{,}800{,}000\text{ ms} \quad (\text{UTC+3})$$
$$d_{\text{wait}} = \begin{cases} 0, & \text{weekday}(t_{\text{TR}}) = 0 \text{ (Sunday)} \\ 7 - \text{weekday}(t_{\text{TR}}), & \text{otherwise} \end{cases}$$
$$t_{\text{reset\_TR}} = \text{UTC\_EndOfDay}(\text{date}(t_{\text{TR}}) + d_{\text{wait}}) \quad (23{:}59{:}59.999\text{ TR})$$
$$\text{periodId} = \text{YYYY-MM-DD}\big(t_{\text{reset\_TR}} - 10{,}800{,}000\big)$$

**Variable Table:**

| Symbol | Type | Range | Description |
|---|---|---|---|
| $t_{\text{UTC}}$ | int (ms) | Epoch ms | Current timestamp (`now.getTime()`; server authoritative in Phase 3) |
| $\text{weekday}(t_{\text{TR}})$ | int | $\{0, \dots, 6\}$ | `0` = Sunday, `1` = Monday, ..., `6` = Saturday in UTC+3 |
| $d_{\text{wait}}$ | int | $[0, 6]$ | Days until upcoming Sunday `23:59:59.999 UTC+3` (rolled `+7` if $t_{\text{reset\_TR}} \le t_{\text{TR}}$) |
| $\text{periodId}$ | string | `YYYY-MM-DD` | Weekly period identifier shared by `weekly` leaderboard, `economy.ts`, and `clubSystem.ts` |

**Output Range:** Strict `7`-day monotonic buckets advancing every Sunday `20:59:59.999 UTC` (`23:59:59.999 UTC+3`).

**Worked Example:** On Wednesday `2026-12-16 14:00 UTC` ($t_{\text{TR}} = 17{:}00$ Wednesday, $\text{weekday} = 3$), $d_{\text{wait}} = 4 \implies t_{\text{reset\_TR}} = \text{2026-12-20 23:59:59.999 TR}$, $t_{\text{reset\_UTC}} = \text{2026-12-20 20:59:59.999 UTC}$, so $\text{periodId} = \mathbf{"2026-12-20"}$.

---

### Formula 3: Classic Leaderboard Submission & Reconciliation (`submitClassicScore`, `PROP-13c`)

**Current Code Truth (`App.tsx:1085-1110`, `LeaderboardStore.submitClassicScore`):**
$$S_{\text{server\_next}} = \begin{cases} \max(S_{\text{server\_cur}},\; S_{\text{raw}}), & S_{\text{raw}} \in \mathbb{Z} \cap [0, 2{,}000{,}000] \land \neg I_{\text{liveEvent}} \\ S_{\text{server\_cur}}, & \text{otherwise} \end{cases}$$
$$S_{\text{local\_best\_BUGGY}} = \max\big(S_{\text{local\_best}},\; \text{round}(S_{\text{raw}} \cdot M_{\text{potion\_score}})\big)$$

**Proposed Phase 2 Reconciliation (`PROP-13c`):**
$$S_{\text{ranked\_best}} = \max\big(S_{\text{ranked\_best}},\; S_{\text{raw}}\big) \quad (\text{strictly unboosted when } \neg I_{\text{liveEvent}})$$
$$S_{\text{UI\_self}} = \begin{cases} S_{\text{server\_entry}}, & \text{synced} \land S_{\text{server\_entry}} \text{ present} \\ S_{\text{ranked\_best}}, & \text{offline or } \text{pendingSubmits} \neq \emptyset \end{cases}$$

**Variable Table:**

| Symbol | Type | Range | Description |
|---|---|---|---|
| $S_{\text{raw}}$ | int | $[0, 2{,}000{,}000]$ | Unboosted Classic run score from `PlayArena` |
| $M_{\text{potion\_score}}$ | float | $\{1.0, 1.25\}$ | `score_surge_25` multiplier (`1.25` when active, excluded from Ranked under `PROP-13c`) |
| $I_{\text{liveEvent}}$ | bool | $\{0, 1\}$ | `true` for `bomb_rain` / `sprint_60` runs (never submitted to Global/Weekly) |
| $S_{\text{server\_cur}}, S_{\text{server\_next}}$ | int | $[0, 2{,}000{,}000]$ | Stored `global` / `weekly` score on server (`takeMax = true`) |
| $S_{\text{ranked\_best}}$ | int | $[0, 2{,}000{,}000]$ | Client's unboosted ranked Classic high score (`PROP-13c`) |

**Output Range:** $S_{\text{ranked\_best}} \equiv S_{\text{server\_next}} \in [0, 2{,}000{,}000]$ after sync queue flush; eliminates `49,751` (`39,801 × 1.25`) client-server divergence.

**Worked Example:** Player completes a Classic run with $S_{\text{raw}} = 39{,}801$ while `score_surge_25` ($1.25\times$) is active:
- *Legacy Bug:* $S_{\text{server\_next}} = 39{,}801$, $S_{\text{weekly}} = 39{,}801$, $S_{\text{local\_best}} = \text{round}(39{,}801 \times 1.25) = \mathbf{49{,}751}$ (frozen mismatch).
- *`PROP-13c`:* $S_{\text{ranked\_best}} = S_{\text{weekly}} = S_{\text{server\_next}} = \mathbf{39{,}801}$ (personal boosted trophy/milestone tally `49,751` tracked separately if desired, never poisoning `bestClassicScore` on Global).

---

### Formula 4: Club Weekly Progress, Target & Rollover (`clubSystem.ts`, `PROP-13b`)

**Named Expression:**
$$L_{\text{club}} = \sum_{m \in \text{members}} m.\text{weeklyLines}$$
$$\Delta L_{\text{bot}}(m, \Delta L_{\text{player}}) = \begin{cases} 1, & \text{index}(m) = 0 \land \neg m.\text{isPlayer} \land \Delta L_{\text{player}} \ge 2 \land I_{\text{botsEnabled}} \\ 0, & \text{otherwise} \end{cases}$$
$$L_{\text{target}}(\text{club}) = \begin{cases} 80, & |\text{members}| = 1 \land \neg I_{\text{botsEnabled}} \quad (\text{PROP-13b solo custom}) \\ 140, & \text{otherwise} \quad (\text{CLUB\_WEEKLY\_TARGET\_LINES}) \end{cases}$$
$$m.\text{weeklyLines}_{\text{rollover}} = \begin{cases} 0, & m.\text{isPlayer} \\ \max\left(8,\; \lfloor 0.4 \cdot m.\text{weeklyLines} \rfloor\right), & \neg m.\text{isPlayer} \land I_{\text{botsEnabled}} \end{cases}$$

**Variable Table:**

| Symbol | Type | Range | Description |
|---|---|---|---|
| $\Delta L_{\text{player}}$ | int | $[0, \infty)$ | Lines (rows + cols) cleared by player in a finished Classic, Adventure, or VS session |
| $L_{\text{club}}$ | int | $[0, \infty)$ | Sum of all member `weeklyLines` in active `weeklyPeriodId` |
| $I_{\text{botsEnabled}}$ | bool | $\{0, 1\}$ | `true` for `PRESET_CLUBS` or custom clubs in `"Bot Takviyeli"` mode (`false` in `"Solo / Gerçek Üyeler"`) |
| $L_{\text{target}}$ | int | $\{80, 140\}$ | Weekly Club Chest threshold unlocking `+120🏆` + `+1 Bomba` (`220🏆` gross value) |

**Output Range:** $L_{\text{club}} \in [0, \infty)$; chest unlocks once per `weeklyPeriodId` when $L_{\text{club}} \ge L_{\text{target}}$ and `weeklyPeriodId` $\notin$ `claimedClubChestPeriods`.

**Worked Example:** A player in `club_anadolu` (`113` starting bot lines across `BOT-ANK1..4`, $L_{\text{target}} = 140$) finishes a Classic run with $\Delta L_{\text{player}} = 26$ lines (`>= 2`):
- Player receives `+26` lines; `BOT-ANK1` (`index 0`, `!isPlayer`) receives `+1` line ($\Delta L_{\text{bot}} = 1$).
- $L_{\text{club\_next}} = 113 + 26 + 1 = \mathbf{140} \ge 140 \implies$ `chestJustUnlocked = true` (`+120🏆` + `+1 Bomba`).

---

## Edge Cases

1. **Top-50 Server Slice When Player Ranks `#51+`:**
   - `LeaderboardStore.getLeaderboard` slices to `50` rows (`server/leaderboardStore.ts:368, 381, 392`). Currently, `reconcileLeaderboardEntries` (`LeaderboardScreen.tsx:174-176`) appends `localSelf` when absent, displaying the player's rank as `#51` regardless of whether their actual server rank is `#51` or `#420`. Under `PROP-13c`, `GET /api/leaderboard` returns an explicit `{ selfRank, selfEntry }` from the full sorted server list so ranks `> 50` render accurately (e.g., `#112`) without inflating Top-50 payload size.
2. **Case-Insensitive Player ID & Concurrent Username Sync:**
   - `normalizePlayerIdKey` (`server/leaderboardStore.ts:206, 248`) normalizes `KC-*` IDs case-insensitively across `weekly`, `global`, `vs`, and `getLeaderboard`. Note `getPlayerLeaderboardSummary` (`L328-331`) uses `.trim().toUpperCase()` without `normalizePlayerIdKey` (safe for `KC-*` IDs, should unify on `normalizePlayerIdKey`).
   - `SEC-P0-01`: Unauthenticated `/ws` `hello` currently overwrites `username`/`country` on the server VS leaderboard (`server/matchmaker.ts:338-344`). Closed by Phase 3 session-authenticated `/ws`.
3. **Leave-and-Rejoin Club Chest Double-Claiming:**
   - Mitigated cleanly in `clubSystem.ts:95, 142, 320-321`: `PlayerProfile.claimedClubChestPeriods` persists every `weeklyPeriodId` for which the player claimed a Club Chest, so leaving a club and joining another (or creating a custom club) during the same week sets `chestClaimed: true` and blocks double payout.
4. **Custom Club Edge Cases (`createCustomClub`, `updateCustomClubSettings`, `kickClubMember`):**
   - Club names trim whitespace, clamp to `24` chars, and reject `< 3` chars (`null`).
   - `motto` clamps to `60` chars; `minTrophies` clamps to `Math.max(0, Math.floor(...))`; `joinPolicy` accepts only `'open' | 'approval'`.
   - Non-`Başkan` callers of `updateCustomClubSettings` or `kickClubMember` return `null`.
   - `kickClubMember` strictly rejects kicking `leaderProfileId`, any `m.isPlayer`, or any `m.role === 'Başkan'` (`clubSystem.ts:252`), preventing accidental self-lockout.
5. **Client Clock Manipulation (`SEC-P1-07`):**
   - Currently, moving the device clock forward `+7` days triggers `loadProfile` weekly rollover (`economy.ts:505-514`) and `syncClubState` period rollover (`clubSystem.ts:102-112`), allowing repeated `+300🏆` (if `weeklyBestScore > 6840`) and `+120🏆 + 1 Bomba` farming.
   - Phase 3 mitigation: enforce `maxSeenWeeklyPeriodId` monotonic guard offline and move weekly/club chest settlement authority to the server clock.
6. **Zero-Division / Invalid Score Guards:**
   - `LeaderboardStore.submitClassicScore` rejects `NaN`, `Infinity`, floats, negatives, and `score > 2_000_000`, and sanitizes control characters/`<>` from `username` (`<= 20` chars, fallback `'Oyuncu'`) and `country` (`[A-Z]`, `<= 6` chars, fallback `'TR'`).
   - `ClubModal` progress percentage guards `Math.min(100, Math.round((totalLines / club.weeklyTargetLines) * 100))` (`weeklyTargetLines` is always `80` or `140` `> 0`).
7. **Degenerate Strategies (Sirlin "Playing to Win" Audit):**
   - *Club Bot-Assist Auto-Carry:* Joining `club_zumrut` starts at `115/140` (`82%`) and gives `+1` bot line per `>= 2`-line clear; acceptable as an onboarding cooperative cushion only when `PRESET_CLUBS` are **honestly labeled** as `"Örnek Kulüp (Bot Takımı)"` (`PROP-13a`), while real PvP social clubs in Phase 4/5 use verified human rosters.
   - *Fake Score Injection (`SEC-P0-02`):* Any valid session token can currently `POST /api/leaderboard/submit` with `score = 2_000_000`. Closed by `PROP-13d` run telemetry & anomaly bounds.
   - *Local Tamper Display Override (`SEC-P1-08`):* `reconcileLeaderboardEntries` taking `Math.max(entry.score, localScore)` lets edited `localStorage` dominate server values locally; reversed by `PROP-13c` server-authoritative reconciliation.

---

## Dependencies

- **Depends On:** `scoring-and-specials.md`, `vs-mmr-leagues.md`
- **Depended On By:** None (Leaf Social)

### Integration Contracts

| Direction | Counterpart System | Data / Event Contract |
|---|---|---|
| **Upstream Input** | `scoring-and-specials.md` | Receives unboosted Classic run `score` (distinct from `score_surge_25` `1.25×` personal boost and `liveEvent` runs) via `onClassicFinish` (`App.tsx:1084`) for `weeklyBestScore`, `bestClassicScore`, and `/api/leaderboard/submit`; consumes `linesCleared` across all modes via `onSessionProgress` (`App.tsx:849`) for `recordClubLines`; references `ABILITY_CATALOG` (`'bomb'` = `100🏆`). |
| **Upstream Input** | `vs-mmr-leagues.md` | Receives server-authoritative `vsRating`, `vsWins`, and `vsSeasonId` via `LeaderboardStore.submitVsRating` (`server/matchmaker.ts:1189`) and `getLeagueForRating` (`src/engine/scoring.ts:24`) for `vs` leaderboard rows, `ClubMember` league shields, and `PublicLeaderboardProfile` cards. |
| **Downstream Output** | *None (Leaf Social)* | Leaf system in `systems-index.md`. Surfaces achievements/crowns (`golden-empire`, `ach_weekly_1`, `crown_weekly_champ`, `crown_double_emperor`, `crown_dynasty_diamond`) through `PlayerProfile` (`economy.ts`) and friend/presence interactions via `MultiplayerClient`. |

---

## Tuning Knobs

| Knob Name | Category | Current Default | Proposed / Valid Range | Location | Rationale |
|---|---|---|---|---|---|
| `MAX_CLASSIC_SCORE` | **Gate** | `2_000_000` | `500_000` – `2_000_000` | `server/leaderboardStore.ts:9` | Upper sanity ceiling well above `12.00×` P95 Classic runs (`~184k` in `puzzleSim`). |
| `LEADERBOARD_SLICE_LIMIT` | **Gate** | `50` rows | `50` – `100` rows (+ `selfRank` metadata) | `server/leaderboardStore.ts:368,381,392` | Caps network payload size on mobile while `PROP-13c` still reports true `#51+` rank. |
| `WEEKLY_PRIZE_TIERS` | **Curve** | `300 / 180 / 110 / 45 / 15 🏆` | `#1: 250–350`, `#2: 150–200`, `#3: 90–120`, `Top10: 35–60`, `Top50: 10–25` | `src/systems/leaderboard.ts:31-37` | Strong aspirational `#1` prize (`300🏆` + theme) with meaningful Top-10 and Top-50 participation payouts. |
| `OFFLINE_WEEKLY_THRESHOLDS` | **Gate** | `>6840 / >=4850 / >=2500 / >=800` | Align to `>6840 / >=5920 / >=4850 / >=740 / >=100` | `src/systems/economy.ts:505-510` | Matches `SEED_WEEKLY` ranks `#1, #2, #3, Top 10, Top 50` cleanly when offline. |
| `CLUB_WEEKLY_TARGET_LINES` | **Gate** | `140` lines (all clubs) | `140` (multi/bot-assisted); **`80` (`60–100`) solo 1-member** (`PROP-13b`) | `src/systems/clubSystem.ts:47` | Prevents solo `"Solo / Gerçek Üyeler"` custom club founders from facing a 2.5×–5.5× harder weekly grind than preset clubs. |
| `CLUB_CHEST_REWARD` | **Curve** | `120🏆` + `1× bomb` (`220🏆` eq.) | `100–150🏆` + `1× bomb` | `src/systems/clubSystem.ts:48, 149-152` | High-motivation weekly cooperative milestone (~`1.5` days of Casual F2P income). |
| `CLUB_BOT_ASSIST_TRIGGER` | **Feel** | `+1` line if `linesCleared >= 2` | `linesCleared >= 2` (only when `helperBotsEnabled === true`) | `src/systems/clubSystem.ts:288` | Gives bot-assisted clubs gentle reactive pacing without carrying AFK players; disabled in solo mode. |
| `CLUB_BOT_ROLLOVER_DECAY` | **Curve** | `max(8, floor(0.4 * lines))` | `0.30` – `0.50`, min `6`–`10` | `src/systems/clubSystem.ts:109` | Keeps preset bot baselines realistic at Monday start without auto-completing the chest. |
| `CLUB_MAX_CAPACITY` | **Gate** | `20` (UI label only) | `20` (`10–30`) enforced in Phase 4/5 server API | `src/ui/ClubModal.tsx:239, 550` | Keeps small-squad social intimacy while leaving room for friend invites once networked. |
| `RATE_LIMIT_LB_SUBMIT` | **Gate** | `30/min` IP, `15/min` player | `20–30/min` IP, `10–15/min` player (+ `GET /api/leaderboard` `60/min` IP) | `server/sessionAuth.ts:467`, `server/index.ts` | Prevents score-submit flood and read scraping (`SEC-P1-06`). |

---

## Acceptance Criteria

### Functional Criteria (`TR-CLB-*`)
1. **`TR-CLB-01` (Honest Bot Disclosure — `PROP-13a`):** All `isSeedBot` rows (`w1..w9`, `g1..g9`, `v1..v9`) display an explicit `BOT` pill on leaderboard rows/podiums and `'Örnek Sıralama Botu (Bot)'` (zero `'Sıralama Oyuncusu'` copy) in the profile inspection modal, cannot be added as real friends, and all `BOT-*` club teammates display explicit `BOT` / `Takım Botu` badges.
2. **`TR-CLB-02` (Global Score Sync & `score_surge_25` Isolation — `PROP-13c`):** Playing Classic with `score_surge_25` (`1.25×`) at raw `39,801` points does **not** write `49,751` into `bestClassicScore` on the Global leaderboard (`bestClassicScore` and server `global` both equal `39,801`); submitting offline queues `pendingClassicSubmits` and automatically syncs to `/api/leaderboard/submit` upon reconnection so client Global and server Global match without stalling near `49,751`/`50,000`; `GET /api/leaderboard` returns accurate `selfRank` even at `#51+`.
3. **`TR-CLB-03` (Custom Club Control — `PROP-13b`):** Creating a custom club starts with `1` member (`Başkan`, `0` bots) in `"Solo / Gerçek Üyeler"` mode; `Başkan` can update `name` (`3–24`), `motto` (`<= 60`), `emblemColor`, `minTrophies`, and `joinPolicy`, toggle `helperBotsEnabled` on/off, and clear or kick `BOT-*` members (`At` / `Botları Temizle`); the `Kulüp` tab displays custom `motto` and `emblemColor`.
4. **`TR-CLB-04` (Weekly Chest & Anti-Double-Claim):** Reaching `140` lines (or `80` in 1-member solo custom mode) unlocks `+120🏆` + `+1 Bomba`; claiming records `weeklyPeriodId` in `claimedClubChestPeriods` so leaving and joining another club in the same week sets `chestClaimed = true` and rejects duplicate claims.
5. **`TR-CLB-05` (Weekly Prize & Offline Alignment):** `WEEKLY_PRIZE_TIERS` renders all 5 prize tiers (`#1: +300🏆`, `#2: +180🏆`, `#3: +110🏆`, `İlk 10: +45🏆`, `İlk 50: +15🏆`), `#1` unlocks `golden-empire` and increments `consecutiveWeeklyFirsts`, and offline fallback thresholds align with `SEED_WEEKLY` bounds (`>6840`, `>=5920`, `>=4850`, `>=740`, `>=100`).
6. **`TR-CLB-06` (Leaderboard Security — `PROP-13d`):** `/api/leaderboard/submit` validates `X-Kubo-Session`, integer `0 <= score <= 2_000_000`, unique `runId`, and run-telemetry plausibility bounds (`SEC-P0-02`); `/ws` `hello` verifies `X-Kubo-Session` before mutating `username`/`country` (`SEC-P0-01`); `LeaderboardStore.save()` awaits Cloud KV persistence (`SEC-P1-06`).

### Experiential Criteria (Playtest Validation)
1. **Bot Transparency & Social Trust:** In playtests, `>= 95%` of players opening a leaderboard profile or preset club immediately recognize seed/preset bots as bots (`BOT` / `Örnek Sıralama Botu`) rather than real humans, and zero players report feeling deceived by fake teammates.
2. **Custom Club Agency (Feedback #38 Verification):** Beta testers creating a custom club report clear understanding of how to customize emblem/motto/policy, toggle or remove helper bots, and track solo vs team chest progress without unexpected auto-assigned bots.
3. **Global Leaderboard Clarity (Feedback #38 Verification):** Players finishing a Classic game with or without `score_surge_25` or transient offline drops verify that their Global rank card, Profile `KLASİK REKOR`, and server Global position match within `1` refresh, and understand `"En Yüksek Tek Oyun Rekoru"` at a glance.
