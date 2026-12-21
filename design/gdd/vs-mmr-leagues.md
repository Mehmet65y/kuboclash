# System GDD: 1v1 VS, Matchmaking & Leagues/MMR

- **Document ID:** `GDD-VS-005`
- **Status:** Phase 2 Systems Design (`PROP-03` Proposed for User Approval)
- **System Layer:** Gameplay (`P0`)
- **Primary Code Truth Sources:**
  - `src/systems/vsModes.ts` (`VS_ARENA_TIERS`, `MMR_RANGE_OPTIONS`, `VS_EMOTES`, `getOnlineCountForTier`)
  - `src/systems/vsBot.ts` (`VsBotRunner`, `matchOpponentForRating`, `VS_RESCUE_SCORE_PENALTY`, `OPPONENT_NAMES`)
  - `src/engine/scoring.ts` (`LEAGUE_TIERS`, `getLeagueForRating`, `calculateVsReward`, `calculateSeasonSoftResetMmr`)
  - `src/systems/economy.ts` (`settleVsSeason`, `getVsSeasonId`, `getVsSeasonEndDate`)
  - `src/ui/PlayArena.tsx`, `src/ui/VsLobbyScreen.tsx`, `src/ui/RankRoadmapModal.tsx`, `src/ui/PlayArenaEndModal.tsx`
  - `server/matchmaker.ts` (WebSocket matchmaking, rooms, anti-cheat validation, disconnect grace, presence)
  - `tools/sim/vsMmrSim.ts` (`task-4544` Monte Carlo & bot pace benchmarks)

---

## Summary

The **1v1 VS, Matchmaking & Leagues/MMR** system governs real-time competitive head-to-head puzzle sprints on mirrored `8×8` boards. Players compete across **4 Arena Tiers** (`1,000`–`4,000` target points), **3 Room Modes** (`ranked`, `public_room`, `private_room`), and **8 Monthly Leagues** (`0`–`4,200+` MMR). Matches enforce `strictSeeded: true` deterministic piece parity, disable active abilities and `score_surge_25` score potions, allow a single `-100`-point Emergency Rescue per match, and settle Trophies (`🏆`) and MMR (`mmrDelta`) via speed-scaled win multipliers, anti-AFK thresholds (`scoreRatio < 0.25`), effort/streak loss cushions, and continuous seasonal soft resets.

This Phase 2 specification documents the verified current codebase as baseline truth and defines **`PROP-03` (`[PROPOSED FOR USER APPROVAL]`)** to resolve four verified P0/P1 integrity and balance gaps: (1) an explicit `1s` `"Canlı Rakip Bulunamadı — Bot Antrenmanı"` notice with Cancel option after the `3.5s` queue timeout, (2) real server `livePresence.onlineByTier` lobby counts replacing fake sine waves, (3) separating Bot Practice from Ranked MMR above the Silver floor (`300–450` MMR cap) alongside a Ranked loss-floor rebalance to eliminate the `+147` MMR upward drift observed at `45%` winrate, and (4) fixing the `higher_challenge` symmetric matchmaking deadlock (`server/matchmaker.ts:876-884`) and `RankRoadmapModal` copy (`+10..+39 MMR`), with Phase 3 security handoff for `/ws` session authentication (`SEC-P0-01`) and seed-based move verification (`SEC-P0-02`).

---

## Overview

In KuboClash's nested gameplay loop architecture:
- **Micro-Loop (30s):** Players read a shared `strictSeeded` 3-piece tray, execute rapid line/cross-clears to race toward the arena `targetScore` before the rival, and monitor the opponent's live mini-board, score progress bar, and danger/combo radar alerts.
- **Meso-Loop (5–15 min):** Players select an unlocked Arena Tier and Matchmaking Filter (`same_league`, `any`, `higher_challenge`), complete 1–4 duels (plus optional `90s` rematches or custom rooms), earn Trophies (`🏆`) scaled by finish speed, and climb or defend their MMR within the 8-tier League Roadmap.
- **Macro-Loop (Monthly Season):** Players pursue monthly peak League placement (unlocking `PastSeasonRankBadge` archives and end-of-season League Trophy payouts from `20🏆` to `600🏆`), feed daily/pass/piggy meta systems, and re-enter a compressed MMR bracket via the continuous seasonal soft reset (`calculateSeasonSoftResetMmr`).

### Systems Dynamics (Reinforcing & Balancing Loops)
- **Reinforcing Growth Loop (`R1 — Mastery & Arena Escalation`):** Higher skill -> faster clears -> higher `speedMult` (`1.0x`–`3.0x`) + higher `mmrDelta` -> climbs into `master_2500` (`300+` MMR) and `legend_4000` (`700+` MMR) arenas -> higher `baseWinTrophies` (`18🏆`/`30🏆`) and `mmrWinBase` (`22`/`28`) -> faster trophy & badge accumulation.
- **Balancing Stability Loops (`B1–B3`):**
  - `B1 (League Climb Compression):` `leagueClimbScale` tapers win MMR from `1.00` (`<700`) down to `0.68` (`>=3300`), preventing runaway top-end inflation.
  - `B2 (Anti-Tilt Retention vs Demotion):` Consecutive loss scaling (`1.0 -> 0.8 -> 0.65`), `>=75%` effort reduction (`0.8x`), and a 1-match league floor pin cushion acute frustration while still allowing demotion on a subsequent loss at the floor.
  - `B3 (Monthly Soft Reset):` Compresses end-of-season ratings (`>= 5180 -> 1900`) so top competitors start ahead of novices without permanently locking out monthly podium contention.

---

## Player Fantasy

Designed backward via the **MDA Framework**:
- **Primary Aesthetics:**
  - **Challenge & Competition:** Tense sub-2-minute sprint against a real-time rival sharing the exact same piece sequence (`strictSeeded: true`), where every multi-line clear shifts momentum and speed bonuses reward decisive play (`Yıldırım Zafer`).
  - **Fellowship & Social Identity:** Friendly `public_room` / `private_room` code duels (`KC-XXXX`), quick rematch loops, 4-emote banter (`applause`, `fire`, `sweat`, `gg`), and visible League Shields + Crowns.
  - **Submission / Fairness Trust (Competence & Relatedness — SDT):** Players must trust that opponents are honestly labeled (`BOT RAKİP` vs live rival), that lobby player counts are real, and that Ranked prestige (`Elmas` through `İmparator`) reflects genuine PvP mastery rather than offline bot farming.
- **Core SDT Alignment:**
  - **Autonomy:** Meaningful choice across 4 risk/duration Arena Tiers (`60s`–`150s`), 3 Matchmaking Filters (including risk/reward `+25%` Trophy / `+15%` MMR `higher_challenge`), and Ranked vs Social Room play.
  - **Competence:** Clear 0.5s micro-feedback (live mini-board diff, radar alerts, speed-tier victory labels) and transparent League Roadmap rules (`RankRoadmapModal`).
  - **Relatedness:** Friend invites, room codes, post-match emotes, and seasonal rival climb.

---

## Detailed Rules

### 1. Arena Tiers (`VS_ARENA_TIERS` — `src/systems/vsModes.ts`)

| Tier ID | Display Name | Target Score | Duration (`durationSeconds`) | Unlock Gate (`minMmrRequired`) | Base Win Trophies | Max Speed Mult (`maxSpeedMultiplier`) | Max Consolation Trophies | Win MMR Base (`mmrWinBase`) | Loss MMR Base (`mmrLoss`) | Legacy `onlineBase` (Mock) |
|---|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| `blitz_1000` | `Hızlı Düello` | `1,000` | `60s` | `0` | `6🏆` | `1.8×` | `2🏆` | `+14` | `-12` | `46` |
| `standard_1500` | `Standart Arena` | `1,500` | `90s` | `0` | `10🏆` | `2.2×` | `4🏆` | `+18` | `-15` | `23` |
| `master_2500` | `Usta Müsabaka` | `2,500` | `120s` | `300` (`Gümüş+`) | `18🏆` | `2.6×` | `6🏆` | `+22` | `-19` | `14` |
| `legend_4000` | `Efsane Finali` | `4,000` | `150s` | `700` (`Altın+`) | `30🏆` | `3.0×` | `10🏆` | `+28` | `-24` | `7` |

- Server enforces `ensureTierMmrEligible` (`server/matchmaker.ts:843-852`) on both `vs:queue_join` and `vs:room_create`, rejecting ineligible requests with `vs:error`. Unrecognized `tierId` defaults to `standard_1500`.

### 2. League Tiers (`LEAGUE_TIERS` — `src/engine/scoring.ts`)

| League ID | Display Name | Min MMR (`minRating`) | Badge | Accent Color | Season End Reward (`weeklyRewardTrophies`) | `leagueClimbScale` |
|---|---|---:|---|---|---:|---:|
| `bronze` | `Bronz Ligi` | `0` | `🥉` | `#cd7f32` | `20🏆` | `1.00` |
| `silver` | `Gümüş Ligi` | `300` | `🥈` | `#cbd5e1` | `45🏆` | `1.00` |
| `gold` | `Altın Ligi` | `700` | `🥇` | `#facc15` | `90🏆` | `0.92` |
| `diamond` | `Elmas Ligi` | `1,200` | `💎` | `#38bdf8` | `160🏆` | `0.86` |
| `master` | `Usta Ligi` | `1,800` | `⚜️` | `#34d399` | `240🏆` | `0.80` |
| `grandmaster` | `Büyük Usta` | `2,500` | `🔥` | `#fb7185` | `330🏆` | `0.74` |
| `legend` | `Efsane Ligi` | `3,300` | `⚔️` | `#f59e0b` | `440🏆` | `0.68` |
| `emperor` | `İmparator Ligi` | `4,200` | `👑` | `#fef08a` | `600🏆` | `0.68` |

- **Season Cadence:** Monthly in Turkey Time (`UTC+3`, `getVsSeasonId` / `getVsSeasonEndDate` in `src/systems/economy.ts:237-252`). On rollover (`loadProfile` -> `settleVsSeason`), the ending season archives a `SeasonRankBadge` (up to `24` retained), grants `weeklyRewardTrophies`, resets `vsWins`/`vsLosses`/`vsWinStreak`/`vsLossStreak` to `0`, and applies `calculateSeasonSoftResetMmr(finalMmr)`.
- **Copy Bug Fix (`RankRoadmapModal.tsx:267`):** Current UI text states `"+14 ile +40 MMR kazan"`. Exact formula bounds across all tiers and leagues are **`+10` to `+39` MMR** (`+14 * 0.68 = 9.52 -> 10` minimum on slow `blitz_1000` Legend/Emperor win; `(28 + 9) * 1.15 * 0.92 = 39.15 -> 39` maximum on Gold `legend_4000` `Yıldırım Zafer` with `higher_challenge`, since `legend_4000` requires `700` MMR where `leagueClimbScale = 0.92`). Copy MUST be updated to `"+10 ile +39 MMR kazan"`.

### 3. Room Modes & Competitive Scope (`VsRoomMode`)

| Room Mode | Entry Path | Trophy Scale (`roomScale`) | Challenge Bonus Applied? | MMR Delta (`mmrDelta`) | Notes |
|---|---|---:|---|---|---|
| `ranked` | Quick Match Queue | `1.0×` | Yes (`1.25×` Trophies / `1.15×` MMR if `higher_challenge`) | Full (`+10..+39` win, `+4` draw, loss formula) | Subject to `PROP-03` Bot MMR cap below |
| `public_room` | Open Lobby (`KC-XXXX`, `isPrivate: false`) | `0.5×` | No (`1.0×` forced) | `0` | Prevents curated-lobby MMR farming |
| `private_room` | Friend / Private Code (`isPrivate: true`) | `0.4×` | No (`1.0×` forced) | `0` | Prevents win-trading |

- **Room Lifecycle (`server/matchmaker.ts`):**
  - Unique room code format `KC-XXXX` (`1000..9999`), max `2` players (`1/2` -> `2/2`), `15`-minute idle TTL (`roomTtlMs = 15 * 60 * 1000`).
  - Only room host can invoke `vs:room_start`; host cannot join their own room (checked by both `sessionId` and `playerId`).
  - `vs:rematch_request` / `vs:rematch_decline` persists for `90s` (`pruneRecentMatches`) post-match; mutual acceptance launches a fresh seeded match in the same tier/roomMode.

### 4. Matchmaking Filters & Deadlock Resolution (`MMR_RANGE_OPTIONS`)

| Filter ID | UI Label | Trophy Bonus (`bonusMultiplier`) | Bot Offset Range (`ratingOffsetRange`) | Current Server Rule (`isMmrCompatible`) |
|---|---|---:|---|---|
| `same_league` | `Kendi Ligim` | `1.00×` | `[-160, +160]` | `Math.abs(a.vsRating - b.vsRating) <= 260` |
| `any` | `Tüm Oyuncular` | `1.00×` | `[-280, +340]` | Always `true` |
| `higher_challenge` | `Üst Lig Meydan Okuma` | `1.25×` | `[+240, +480]` | `b.vsRating >= a.vsRating + 150` |

- **Verified Code Bug (`server/matchmaker.ts:825, 876-884`):** `tryPairQueue` evaluates `isMmrCompatible(joiner, candidate) && isMmrCompatible(candidate, joiner)`. Because `higher_challenge` requires `b >= a + 150`, two `higher_challenge` players can **never** satisfy both `b >= a + 150` and `a >= b + 150` simultaneously, causing an unresolvable queue deadlock unless an `'any'` or narrow-gap `'same_league'` (`150..260` above) player happens to queue in the exact same tier during the `3.5s` window.
- **`PROP-03` Fix (`[PROPOSED FOR USER APPROVAL]`):**
  1. **Preferred Deadlock Resolution (`PROP-03`):** Auto-expand `higher_challenge` to `same_league` tolerance after `1.8s` wait without inverting the higher-rated player's filter, granting the `1.25×` / `1.15×` bonus strictly when actual `opponentRating >= selfRating + 150`.
  2. **Symmetric MMR Loss Calibration (`PROP-03` Drift Fix — `H-03`):** Align base `mmrLoss` symmetrically with expected speed-scaled win MMR (`mmrLoss ≈ -(mmrWinBase + 4..5)`), remove the 1-match league floor pin above Silver, and re-verify via `vsMmrSim.ts` that `45%` WR yields `<= 0` net drift over 3 seasons while `75%` WR achieves `>= 5%` Legend/Emperor reachability.

### 5. In-Match Competitive Rules (`PlayArena.tsx`, `vsBot.ts`)

1. **Shared Seed & Board Parity (`strictSeeded: true`):** Both participants initialize an empty `8×8` grid and `createRng(seed)`. Every 3-piece tray uses `generateTray(grid, rng, { strictSeeded: true, allowSpecials: false })`, bypassing Classic/Adventure opener and `S_3` repair guards (while retaining the deterministic `largeCount >= 1` single-large-piece throttle) so piece sequences remain 100% identical even when boards diverge.
2. **Powerup & Potion Restrictions:**
   - Active abilities (`rotate`, `reroll`, `bomb`) are disabled/hidden in VS (`restockAbility` and ability tray barred when `mode === 'vs'`).
   - `score_surge_25` (`+25%` score potion) is **disabled in VS** (applies only to Classic and Adventure per `src/systems/potions.ts:53`).
   - `trophy_boost_20` (`1.2×`) and `trophy_boost_50` (`1.5×`) scale post-match Trophy rewards (not MMR).
3. **1× Automatic Emergency Rescue (`VS_RESCUE_SCORE_PENALTY = 100`):**
   - On the **1st** tray deadlock (`!canAnyPieceFit(nextGrid, nextTray)`), if `rescuesLeft > 0`:
     - Consume `rescuesLeft = 0`.
     - Deduct `100` points (`score = max(0, score - 100)`).
     - Reset `streak = 0` and `streakGraceUsed = 0`.
     - Clear grid to empty `8×8` (`createEmptyGrid()`) and deal a fresh `strictSeeded` tray.
     - Broadcast `rescue: true` to server/opponent (`Acil Kurtarma!`).
   - On the **2nd** tray deadlock (`rescuesLeft === 0`): player is marked `eliminated = true` (Knockout).
4. **Match Victory & Termination Conditions:**
   - **Target Score Hit:** First player to reach `score >= tier.targetScore` (with server validation `elapsedSec >= 4`) wins immediately.
   - **Knockout Win:** If player A is eliminated (`eliminated: true`) and player B already has `B.score > A.score`, B wins immediately. If `B.score <= A.score`, B plays on until either B surpasses A's score (B wins), B is also eliminated (higher score wins, or Draw if tied), or the match timer expires.
   - **Timer Expiry (`durationSeconds`):** Higher score wins; exact tie produces a Draw.
   - **Forfeit / Disconnect:** Explicit `vs:forfeit` awards immediate victory to opponent. Socket disconnect starts a **`12,000ms` (`12s`)** grace timer (`beginDisconnectGrace`); reconnecting with the same `playerId` triggers `vs:match_resumed` with preserved score and remaining clock, whereas timeout forfeits to the connected opponent.
5. **Social & Telemetry Rules:**
   - `VS_EMOTES`: 4 preset emotes (`applause`, `fire`, `sweat`, `gg`), server-throttled to `1400ms` minimum interval per player.
   - `encodeMiniBoard` sends 64-character live grid state on each move for opponent mini-board rendering and combo/danger radar alerts.

### 6. Bot Fallback, Presence & Ladder Integrity (`PROP-03`)

#### Verified Current Code Behavior
- **Queue Timeout:** Offline / preset bot rooms enter match in `850ms`; online Ranked queue searches for **`3500ms` (`3.5s`)**, then silently calls `multiplayer.leaveQueue()` and spawns `VsBotRunner`.
- **Bot AI (`VsBotRunner`):** Deterministic 1-ply greedy heuristic (`heuristic = lines * 140 - filledCount * 1.5 + piece.cells.length * 4`) using the same `seed`, `strictSeeded: true`, and `VS_RESCUE_SCORE_PENALTY = 100`.
- **Bot Pacing (`matchOpponentForRating`):** Selects from 8 `OPPONENT_NAMES` (`YildirimKaan`, `FirtinaEce`, `HizliMert`, `BlitzYaren`, `SoraMatrix`, `KuboTitan`, `NovaClara`, `ArdaVortex`) with `moveIntervalMs` scaled by target rating (`2600ms` at `<300`, `2220ms` at `300+`, `1920ms` at `650+`, `1620ms` at `1100+`, `1320ms` at `1800+`, `1150ms` at `2500+`, `1000ms` at `3300+`).
- **Verified `task-4544` `vsMmrSim` Benchmarks (500 bot games/rating, 3 seasons × 120 matches/season):**
  - `VsBotRunner` reaches `1500` in **`49.7s`** (Bronze `2600ms`), **`36.8s`** (`1920ms`), **`25.3s`** (`1320ms`), down to **`19.1s`** (Legend `1000ms`), with a **`17.8%`** rescue rate across ratings.
  - **MMR Drift Bug in Current Formulas:** Over 3 seasons × 120 matches:
    - `45%` WR drifts **`+147` MMR** (`564 -> 712`, **`52.9%` reach Gold**!).
    - `50%` WR drifts **`+247` MMR** (`770 -> 1017`).
    - `75%` WR reaches **`2633` (`Grandmaster`)**, with **`0%` reaching Legend (`3300`) or Emperor (`4200`)** within 120 matches/season.
- **Verified UX & Integrity Gaps:**
  1. Searching overlay (`PlayArena.tsx:2720-2840`) says `"TARANIYOR / Canlı Havuz"` then cuts silently to bot match at `3500ms`.
  2. `VsLobbyScreen.tsx:116-118, 277` renders fake `getOnlineCountForTier` sine waves (`onlineBase: 46, 23, 14, 7`) instead of server `livePresence.onlineByTier`.
  3. Bot matches currently grant **full Ranked MMR (`1.0×`)**, enabling offline/airplane-mode ladder farming to Grandmaster+.

#### `PROP-03`: VS Integrity, Bot MMR Cap & Drift Rebalance (`[PROPOSED FOR USER APPROVAL]`)
1. **Honest Queue Fallback:** After the `3.5s` live queue timeout, do **not** jump silently into gameplay. Display an explicit **`1.0s` (`1000ms`) interstitial notice**: `"Canlı Rakip Bulunamadı — Bot Antrenmanı"` with an active **İptal (`Cancel`)** button (and keep the existing orange `BOT` / `BOT RAKİP` badge in HUD and End Modal).
2. **Real Presence Telemetry:** Remove `getOnlineCountForTier` sine-wave fabrication on `VsLobbyScreen` tier cards; render `livePresence.onlineByTier[tier.id]` when connected and an honest `"Çevrimdışı / Bot Hazır"` label when disconnected.
3. **Separate Bot Practice vs Ranked MMR:**
   - Grant Ranked MMR (`mmrDelta`) for Bot matches **ONLY up to the Silver floor (`300–450 MMR` cap, at `0.5×` delta)** so new/onboarding players can still progress out of Bronze during low-concurrency hours.
   - Any Bot match played while `playerRating >= BOT_MMR_CAP` (`450` MMR default) is strictly labeled **"Antrenman / Kupa Maçı"** and settles **`0` Ranked MMR** (while still awarding Trophies at `0.75×`–`1.0×` practice rate and counting toward Daily Quests / Kubo Pass XP). Offline bot ladder farming above Silver is eliminated.
4. **Ranked Drift Rebalance (`<= 0` Net Drift for `< 50%` WR):**
   - Curb the asymmetric win/loss floor compression causing `45%` WR players to climb `+147` MMR to Gold:
     - Tighten `streakScale` from `[1.0, 0.8, 0.65]` to **`[1.0, 0.9, 0.8]`** and `effortScale` from `0.8` to **`0.9`**, and raise `mmrLoss` magnitude by `+2`–`+3` per tier (or remove the 1-match floor pin above Silver) so `< 50%` WR cohorts exhibit **`<= 0` net MMR drift** across seasons.
     - Simultaneously calibrate high-league `leagueClimbScale` / win streak bonus so a `75%` WR human PvP player playing 120–160 matches/season can credibly reach `Legend` (`3300`) and `Emperor` (`4200`) rather than stalling at `0%`.
5. **Phase 3 Security Handoff (`SEC-P0-01`, `SEC-P0-02`):**
   - `SEC-P0-01`: Require valid `X-Kubo-Session` token (and bound `deviceSecret` verification) on WebSocket `/ws` upgrade or `hello` handshake before `playerId` binding or `tryResumeMatchOnHello`.
   - `SEC-P0-02`: Replace trust-client `vs:progress` score reporting with server-side move-log replay verification (`{ trayIndex, r, c }`) against the authoritative `match.seed` and `src/engine/board.ts` + `scoring.ts` rules.

---

## Formulas

### 1. Speed Multiplier & Trophy Settlement (`calculateVsReward`)

Let:
- $T_{\text{total}} = \text{tier.durationSeconds} \in \{60, 90, 120, 150\}$
- $T_{\text{rem}} = \max(0, \text{remainingSeconds})$
- $r_{\text{time}} = \begin{cases} T_{\text{rem}} / T_{\text{total}}, & T_{\text{total}} > 0 \\ 0, & T_{\text{total}} \le 0 \end{cases}$
- $\text{roomScale} = \begin{cases} 1.0, & \text{roomMode} = \text{'ranked'} \\ 0.5, & \text{roomMode} = \text{'public\_room'} \\ 0.4, & \text{roomMode} = \text{'private\_room'} \end{cases}$
- $\text{challengeMult} = \begin{cases} 1.25, & \text{roomMode} = \text{'ranked'} \land \text{higher\_challenge (opp} \ge \text{self}+150) \\ 1.0, & \text{otherwise} \end{cases}$

**Win Speed Tier (`speedMult`, `mmrBonus`, `label`):**

$$\text{span} = \max(0, \text{maxSpeedMultiplier} - 1.0)$$

$$(\text{speedMult}, \text{mmrBonus}, \text{label}) = \begin{cases}
(\text{maxSpeedMultiplier}, 9, \text{'Yıldırım Zafer'}), & r_{\text{time}} \ge 0.60 \\
(1.0 + 0.6 \cdot \text{span}, 5, \text{'Hızlı Zafer'}), & 0.40 \le r_{\text{time}} < 0.60 \\
(1.0 + 0.3 \cdot \text{span}, 2, \text{'Seri Zafer'}), & 0.20 \le r_{\text{time}} < 0.40 \\
(1.0, 0, \text{'Zafer'}), & r_{\text{time}} < 0.20
\end{cases}$$

**Trophy Payout (`trophies`):**

$$\text{combinedMult} = \text{round}_2(\text{speedMult} \times \text{challengeMult})$$

$$\text{trophies}_{\text{win}} = \max\big(1, \text{round}(\text{baseWinTrophies} \times \text{combinedMult} \times \text{roomScale})\big)$$

$$\text{trophies}_{\text{draw}} = \max\big(2, \text{round}(\text{baseWinTrophies} \times 0.45 \times \text{roomScale})\big)$$

For a **Loss**, let $r_{\text{score}} = \begin{cases} \text{clamp}(\text{playerScore} / \text{targetScore}, 0, 1), & \text{targetScore} > 0 \\ 0, & \text{targetScore} \le 0 \end{cases}$:

$$\text{trophies}_{\text{loss}} = \begin{cases} 0, & r_{\text{score}} < 0.25 \quad \text{(Anti-AFK)} \\ \text{round}(r_{\text{score}} \times \text{maxConsolationTrophies} \times \text{roomScale}), & r_{\text{score}} \ge 0.25 \end{cases}$$

*Post-Settlement Potion Multiplier:* If `trophy_boost_20` (`1.2×`) or `trophy_boost_50` (`1.5×`) is active, final client trophies multiply by $\max(\text{active trophyMultipliers})$ (non-stacking).

### 2. MMR Win, Draw & Loss Formulas (`calculateVsReward`)

For `public_room` and `private_room`, $\Delta\text{MMR} = 0$. For `ranked`:

**Win MMR Delta:**

$$\text{leagueClimbScale}(R) = \begin{cases}
0.68, & R \ge 3300 \\
0.74, & 2500 \le R < 3300 \\
0.80, & 1800 \le R < 2500 \\
0.86, & 1200 \le R < 1800 \\
0.92, & 700 \le R < 1200 \\
1.00, & R < 700
\end{cases}$$

$$\text{challengeMmrMult} = \begin{cases} 1.15, & \text{challengeMult} > 1.0 \\ 1.00, & \text{otherwise} \end{cases}$$

$$\Delta\text{MMR}_{\text{win}} = \max\Big(8, \text{round}\big((\text{mmrWinBase} + \text{mmrBonus}) \times \text{challengeMmrMult} \times \text{leagueClimbScale}(R)\big)\Big)$$

- **Draw:** $\Delta\text{MMR}_{\text{draw}} = +4$ (live `ranked`).
- **`PROP-03` Bot Cap:** If opponent is `VsBotRunner`, $\Delta\text{MMR}_{\text{bot}} = \begin{cases} \min(\text{BOT\_MMR\_CAP} - R, \text{round}(0.5 \times \Delta\text{MMR}_{\text{win}})), & R < \text{BOT\_MMR\_CAP} \\ 0, & R \ge \text{BOT\_MMR\_CAP} \end{cases}$ (with $\text{BOT\_MMR\_CAP} \in [300, 450]$, default `450`).

**Loss MMR Delta (Current Code Truth vs `PROP-03` Rebalance):**

$$\text{streakScale}(k) = \begin{cases} 0.65, & k \ge 2 \\ 0.80, & k = 1 \\ 1.00, & k = 0 \end{cases} \qquad \text{effortScale}(r_{\text{score}}) = \begin{cases} 0.80, & r_{\text{score}} \ge 0.75 \\ 1.00, & r_{\text{score}} < 0.75 \end{cases}$$

$$\text{rawLoss} = -\max\Big(5, \text{round}\big(|\text{mmrLoss}| \times \text{streakScale}(k) \times \text{effortScale}(r_{\text{score}})\big)\Big)$$

Let $F = \text{getLeagueForRating}(R).\text{minRating}$:

$$\Delta\text{MMR}_{\text{loss}} = \begin{cases} F - R, & F > 0 \land R > F \land R + \text{rawLoss} < F \quad \text{(1-match floor pin)} \\ \max(-R, \text{rawLoss}), & \text{otherwise} \end{cases}$$

*Worked Win/Loss Example:* Gold player ($R = 900$, $F = 700$, `leagueClimbScale = 0.92`) plays `standard_1500` (`mmrWinBase = 18`, `mmrLoss = -15`):
- `Hızlı Zafer` (`45s` left of `90s`, `mmrBonus = 5`) with `same_league`: $\Delta\text{MMR} = \max(8, \text{round}((18 + 5) \times 1.0 \times 0.92)) = \text{round}(21.16) = \mathbf{+21\text{ MMR}}$, $\text{trophies} = \text{round}(10 \times 1.72) = \mathbf{17\text{🏆}}$.
- Loss at `1,200 / 1,500` (`r_score = 0.80 >= 0.75`), 1st loss (`k = 0`): $\text{rawLoss} = -\max(5, \text{round}(15 \times 1.0 \times 0.8)) = \mathbf{-12\text{ MMR}}$, $\text{trophies} = \text{round}(0.8 \times 4) = \mathbf{3\text{🏆}}$.
- *Why Current Code Drifts (`task-4544`):* When $k \ge 2$ and $r_{\text{score}} \ge 0.75$, loss shrinks to $-\text{round}(15 \times 0.65 \times 0.8) = -8$ while wins average $+20..+25$, yielding positive expected value even at `45%` WR (`+147` MMR drift). Under `PROP-03` (`streakScale = [1.0, 0.9, 0.8]`, `effortScale = 0.9`, tightened floor pin), expected value at `45%` WR drops below `0`.

### 3. Continuous Seasonal Soft Reset (`calculateSeasonSoftResetMmr`)

Let $M = \max(0, \lfloor \text{finalMmr} \rfloor)$:

$$\text{Reset}(M) = \begin{cases}
\min(M, 150), & M < 300 \\
150 + \text{round}((M - 300) \times 0.40), & 300 \le M < 700 \\
310 + \text{round}((M - 700) \times 0.45), & 700 \le M < 1200 \\
535 + \text{round}((M - 1200) \times 0.50), & 1200 \le M < 1800 \\
835 + \text{round}((M - 1800) \times 0.45), & 1800 \le M < 2500 \\
1150 + \text{round}((M - 2500) \times 0.35), & 2500 \le M < 3300 \\
1430 + \min\big(470, \text{round}((M - 3300) \times 0.25)\big), & M \ge 3300
\end{cases}$$

**Piecewise Continuity Verification:**
- At $300$: $150 \to 150$ (`+0` jump).
- At $700$: $150 + 160 = 310 \to 310$.
- At $1200$: $310 + 225 = 535 \to 535$.
- At $1800$: $535 + 300 = 835 \to 835$.
- At $2500$: $835 + 315 = 1150 \to 1150$.
- At $3300$: $1150 + 280 = 1430 \to 1430$.
- Plateau cap: $3300 + 470 / 0.25 = \mathbf{5180} \implies \text{Reset}(M \ge 5180) = \mathbf{1900}$ (`Usta Ligi` anchor).

### 4. Server Anti-Cheat Pace Ceiling (`parseValidatedMatchScore`)

Let $t = \max\big(0, (\text{now} - \text{match.startedAt}) / 1000\big)$:

$$\text{maxScoreByTime}(t) = \max\big(250, \lfloor 140 \cdot t + 220 \rfloor\big)$$

$$\text{maxAllowed}(t) = \min\big(\text{tier.targetScore} + 1500,\; \text{maxScoreByTime}(t)\big)$$

Incoming score $S_{\text{in}}$ is **rejected** (`{ ok: false }`) if any of the following hold:
1. `!Number.isFinite(S_in)` or $S_{\text{in}} < 0$
2. $\lfloor S_{\text{in}} \rfloor > \text{maxAllowed}(t)$
3. $\lfloor S_{\text{in}} \rfloor - \text{me.score} > 1800$ (single-packet spike guard)
4. $\lfloor S_{\text{in}} \rfloor \ge \text{tier.targetScore} \land t < 4$ (minimum `4s` match duration)

---

## Edge Cases

1. **Zero-Division & Boundary Values:**
   - `totalSeconds <= 0` -> `r_time = 0` (`speedMult = 1.0`).
   - `targetScore <= 0` -> `r_score = 0` (`consolation = 0`).
   - `mmr` floor clamp: `Math.max(0, currentRating + reward.mmrDelta)` ensures MMR never becomes negative.
   - `hello` unseen player MMR clamp (`server/matchmaker.ts:327-330`): New player IDs cannot claim high starting MMR via client payload (`clamped to [0, 150]`, `vsWins = 0`).
2. **Rescue Penalty Floor & Double-Deadlock Exploit:**
   - Rescue at `< 100` score clamps cleanly to `Math.max(0, nextScore - 100)` (`0` floor, never negative).
   - If the player deadlocks a 2nd time while the bot or opponent is still active and behind, the player does **not** trigger an early win by intentionally filling their board; live server checks `me.eliminated && opp.score > me.score`, otherwise waits for opponent finish/elimination/timeout (`PlayArena.tsx:1456-1464`).
3. **Simultaneous Target Hit / Simultaneous Elimination / Timeout:**
   - First `vs:progress` packet accepted by single-threaded server `Matchmaker` sets `match.ended = true` atomically, preventing double settlement.
   - If both players are eliminated or timer expires, `resolveByScore` compares `p1.score` vs `p2.score`; equal scores trigger `winnerSessionId = null` (`Draw`: `+4` Ranked MMR, `max(2, round(baseWin * 0.45 * roomScale))` Trophies).
4. **Disconnect Grace & Rebind Race (`12,000ms`):**
   - If player disconnects mid-match, opponent receives `vs:opponent_status { connected: false, graceMs: 12000 }`. Reconnecting with the same `playerId` before `12s` cancels the forfeit timer and triggers `vs:match_resumed` with authoritative server scores and `remainingSec`.
   - *Known Risk (`SEC-P0-01`):* Until Phase 3 binds `/ws` `hello` to `X-Kubo-Session`, a malicious client knowing a victim's `playerId` could invoke `tryResumeMatchOnHello` and hijack/forfeit an active match.
5. **Symmetric `higher_challenge` Matchmaking Deadlock:**
   - Two `higher_challenge` players deadlock under `b >= a + 150 && a >= b + 150`. Mitigated by `PROP-03` asymmetric challenger pairing.
6. **Degenerate Strategies (Sirlin "Playing to Win" Audit):**
   - *Private-Room Win-Trading:* Mitigated (`0` MMR, `0.4×` Trophies).
   - *AFK Loss Farming:* Mitigated (`scoreRatio < 0.25 -> 0🏆` consolation; `0` Piggy Bank abuse if AFK).
   - *Offline / Airplane-Mode Bot MMR Farming:* Currently **EXPLOITABLE** (`VsBotRunner` pays full Ranked MMR); resolved by `PROP-03` (`BOT_MMR_CAP = 450` + `"Antrenman / Kupa Maçı"` `0` MMR above Silver).
   - *Client Score Spoofing (`140 pts/sec` pacing):* Mitigated at baseline by `parseValidatedMatchScore` ceiling, fully closed in Phase 3 (`SEC-P0-02`) via server-side move replay verification.
   - *Stale Room / Match Leak:* Server `pruneStaleState` expires rooms after `15` min and stale active matches after `durationSeconds + 120s`.

---

## Dependencies

- **Depends On:** `core-puzzle-and-pieces.md`, `scoring-and-specials.md`
- **Depended On By:** `daily-quests-streak.md`, `kubo-pass.md`, `piggy-bank.md`, `clubs-leaderboard.md`

### Integration Contracts

| Direction | Counterpart System | Data / Event Contract |
|---|---|---|
| **Upstream Input** | `core-puzzle-and-pieces.md` | Consumes `createEmptyGrid`, `canPlacePiece`, `canAnyPieceFit`, `placePieceAndResolve`, `encodeMiniBoard`, and `generateTray(..., { strictSeeded: true, allowSpecials: false })`. |
| **Upstream Input** | `scoring-and-specials.md` | Consumes `calculateMoveScore` (`12×` streak cap, `COMBO_GRACE_MOVES = 2`), disables active abilities (`rotate`/`reroll`/`bomb`) & `score_surge_25`, and applies post-match `trophy_boost_20`/`50`. |
| **Downstream Output** | `daily-quests-streak.md` | Emits `onSessionProgress('vs', score, won)` & `onVsFinish(result, vsMeta)` for daily VS win/match quest counters and tournament/event tracking. |
| **Downstream Output** | `kubo-pass.md` | Grants match XP (`clamp(15..240)`) upon VS match completion (wins grant bonus XP). |
| **Downstream Output** | `piggy-bank.md` | Accrues `+25🏆` on VS win or `+10🏆` on VS loss (subject to AFK/practice guard) up to the `600🏆` Piggy Bank cap. |
| **Downstream Output** | `clubs-leaderboard.md` | Submits authoritative `vsRating` and `vsWins` to `LeaderboardStore` (`server/matchmaker.ts:1189`) and feeds `onSessionProgress` lines cleared to active Club milestone progress. |

---

## Tuning Knobs

| Knob Name | Category | Current Default | Proposed (`PROP-03`) / Valid Range | Location | Rationale |
|---|---|---:|---|---|---|
| `QUEUE_FALLBACK_TIMEOUT_MS` | **Gate** | `3500` ms (`850` ms offline) | `3500` ms (`2500`–`5000` ms) | `src/ui/PlayArena.tsx:661` | Balances human match discovery speed against sub-5s mobile patience. |
| `BOT_NOTICE_INTERSTITIAL_MS` | **Feel** | `0` ms (silent cut) | **`1000` ms** (`800`–`1500` ms) | `PlayArena.tsx` (`PROP-03`) | Gives players honest disclosure and a Cancel window before bot match start. |
| `VsOpponentProfile.moveIntervalMs` | **Feel** | `2600`..`1000` ms (7 tiers) | `2600`..`950` ms | `src/systems/vsBot.ts:43-50` | Keeps bot pace reachable in Bronze (`49.7s` to `1500`) and tense in Legend (`19.1s`). |
| `VS_RESCUE_SCORE_PENALTY` | **Curve** | `100` pts | `75`–`150` pts | `src/systems/vsBot.ts:68` | Punishes greedy overfilling without making 1st deadlock an automatic forfeit. |
| `BOT_MMR_CAP` | **Gate** | None (Unlimited) | **`450` MMR** (`300`–`450`, `0.5×` delta) | `scoring.ts` / `PlayArena.tsx` (`PROP-03`) | Lets beginners climb through Bronze/Silver edge; blocks high-league offline bot farming. |
| `leagueClimbScale` | **Curve** | `1.00`..`0.68` | `1.00`..`0.72` (plus win-streak tuning) | `src/engine/scoring.ts:244-255` | Controls Legend/Emperor seasonal reachability (`0%` at `120` matches -> target `>= 5%` at `75%` WR). |
| `streakScale` / `effortScale` | **Curve** | `[1.0, 0.8, 0.65]` / `0.8` | **`[1.0, 0.9, 0.8]` / `0.9`** | `src/engine/scoring.ts:282-283` (`PROP-03`) | Eliminates `+147` MMR upward drift for `45%` WR cohorts while preserving anti-tilt softening. |
| `VS_ANTI_AFK_RATIO` | **Gate** | `0.25` | `0.20`–`0.35` | `src/engine/scoring.ts:272` | Denies consolation trophies to idle/AFK losses below `25%` of `targetScore`. |
| `disconnectGraceMs` | **Gate** | `12,000` ms | `8,000`–`15,000` ms | `server/matchmaker.ts:130` | Protects mobile players on brief network handoffs without stalling opponents. |
| `PACE_CEILING_PER_SEC` / `+OFFSET` | **Gate** | `140` / `+220` (`min 4s`) | `140`–`180` / `+220` | `server/matchmaker.ts:859-872` | Rejects impossible speedhacks while permitting legitimate `12×` Fever combos. |
| `MAX_EMOTE_INTERVAL_MS` | **Feel** | `1,400` ms | `1,000`–`2,000` ms | `server/matchmaker.ts:697` | Keeps emote banter responsive while blocking packet spam. |

---

## Acceptance Criteria

### Functional Criteria (`TR-VS-*`)
1. **`TR-VS-01` (Arena & League Gating):** `server/matchmaker.ts` rejects `vs:queue_join` and `vs:room_create` for `master_2500` when `vsRating < 300` and `legend_4000` when `vsRating < 700`; `getLeagueForRating` maps all 8 thresholds (`0, 300, 700, 1200, 1800, 2500, 3300, 4200`) monotonically.
2. **`TR-VS-02` (Deterministic Parity & Restrictions):** Both human-vs-human and human-vs-bot matches initialize from the same `seed` with `strictSeeded: true`, `allowSpecials: false`, disabled active abilities (`rotate`/`reroll`/`bomb`), and disabled `score_surge_25`.
3. **`TR-VS-03` (Rescue & Knockout Rules):** 1st deadlock deducts `100` points (clamped `>= 0`), clears the grid, resets streak/grace, and deals a fresh `strictSeeded` tray; 2nd deadlock sets `eliminated = true` and prevents self-deadlock victory while opponent is alive and trailing.
4. **`TR-VS-04` (Honest Bot Fallback & Presence — `PROP-03`):** Searching overlay displays `"Canlı Rakip Bulunamadı — Bot Antrenmanı"` for `1000ms` with working Cancel button after the `3.5s` queue timeout; `VsLobbyScreen` displays `livePresence.onlineByTier` when connected (zero `getOnlineCountForTier` sine waves).
5. **`TR-VS-05` (Bot MMR Cap & Drift Rebalance — `PROP-03`):** Bot matches grant `0` Ranked MMR when `playerRating >= 450` (and `0.5×` capped below `450`); running `tools/sim/vsMmrSim.ts` over 3 seasons × 120 matches produces `<= 0` net MMR drift for `45%` WR cohorts and `> 0%` Legend reachability for `75%` WR cohorts.
6. **`TR-VS-06` (Matchmaking Filter & Copy Fixes — `PROP-03`):** Two `higher_challenge` players separated by `>= 150` MMR successfully pair instead of deadlocking; `RankRoadmapModal` displays `"+10 ile +39 MMR kazan"`.
7. **`TR-VS-07` (Anti-Cheat, Rooms & Disconnect Grace):** `parseValidatedMatchScore` rejects `elapsedSec < 4` target hits, `scoreDelta > 1800`, and scores exceeding `min(targetScore + 1500, floor(elapsedSec * 140 + 220))`; `public_room` settles `0.5×` trophies / `0` MMR; `private_room` settles `0.4×` trophies / `0` MMR; `12s` disconnect grace resumes via `vs:match_resumed` or forfeits cleanly.
8. **`TR-VS-08` (Soft Reset Continuity):** `calculateSeasonSoftResetMmr` exhibits `0` negative jumps across all 6 league boundaries and clamps `>= 5180` MMR cleanly to `1900`.

### Experiential Criteria (Playtest Validation)
1. **Transparency & Trust:** In blind playtests, `>= 90%` of players encountering the `3.5s` fallback correctly identify whether their opponent was a live human or `BOT RAKİP` before gameplay begins, and zero players mistake practice bot matches above Silver for Ranked PvP climbs.
2. **Flow & Pacing:** Median `standard_1500` match duration remains between `40s` and `75s` (inside the Flow channel without chronic `90s` stalemates), and `Yıldırım Zafer` speed wins feel discernibly rewarding without making `1000ms` Legend bots feel unfair.
3. **Competitive Clarity:** Players accurately explain why they gained or lost MMR (`speedMult`, `>= 75%` effort cushion, `streakScale`, and `higher_challenge` risk/reward) using `RankRoadmapModal` and `PlayArenaEndModal` without external explanation.
