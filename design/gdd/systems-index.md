# KuboClash Systems Index

**Project**: KuboClash
**Document Purpose**: Master systems catalog reverse-mapped from the Phase 0 codebase (`src/engine/`, `src/systems/`, `server/`, `src/ui/`).
**Baseline Rule**: Code is truth; implementation details are reverse-documented in [Core Systems GDD](file:///C:/Users/Furka/.gemini/antigravity/scratch/kuboclash-repo/design/gdd/core-systems-reverse.md) and audited in [Phase 0 Balance Audit](file:///C:/Users/Furka/.gemini/antigravity/scratch/kuboclash-repo/docs/PHASE0_BALANCE_AUDIT.md).

---

## Summary & Progress Tracker

| Metric | Count |
|--------|-------|
| Total Systems | 13 |
| Core & Gameplay Systems (`Designed`) | 6 |
| Meta / Monetization / Social Backlog (`Not Started`) | 7 |
| P0 Critical Systems | 6 |
| P1 Retention & Monetization Systems | 6 |
| P2 Social Systems | 1 |

---

## Master Systems Table

| System | Layer | Priority | Status | GDD Path | Dependencies |
|--------|-------|----------|--------|----------|--------------|
| Core Puzzle | Core | P0 | Designed | design/gdd/core-systems-reverse.md | Piece Generator, Special Blocks & Powerups |
| Piece Generator | Core | P0 | Designed | design/gdd/core-systems-reverse.md | Core Puzzle |
| Scoring & Streak | Core | P0 | Designed | design/gdd/core-systems-reverse.md | Core Puzzle, Special Blocks & Powerups |
| Special Blocks & Powerups | Gameplay | P0 | Designed | design/gdd/core-systems-reverse.md | Core Puzzle, Scoring & Streak, Store & IAP |
| VS & MMR/Leagues | Gameplay | P0 | Designed | design/gdd/core-systems-reverse.md | Core Puzzle, Piece Generator, Scoring & Streak |
| Adventure 20 Levels | Gameplay | P0 | Designed | design/gdd/core-systems-reverse.md | Core Puzzle, Piece Generator, Scoring & Streak, Special Blocks & Powerups |
| Daily Quests & Streak | Meta | P1 | Not Started | design/gdd/daily-quests-streak.md | Core Puzzle, Adventure 20 Levels, VS & MMR/Leagues |
| Kubo Pass | Meta | P1 | Not Started | design/gdd/kubo-pass.md | Scoring & Streak, Store & IAP, Special Blocks & Powerups |
| Lucky Wheel | Meta | P1 | Not Started | design/gdd/lucky-wheel.md | Store & IAP, Rewarded Ads, Special Blocks & Powerups |
| Piggy Bank | Monetization | P1 | Not Started | design/gdd/piggy-bank.md | Core Puzzle, VS & MMR/Leagues, Adventure 20 Levels, Store & IAP |
| Store & IAP | Monetization | P1 | Not Started | design/gdd/store-iap.md | Special Blocks & Powerups, Kubo Pass, Piggy Bank |
| Rewarded Ads | Monetization | P1 | Not Started | design/gdd/rewarded-ads.md | Core Puzzle, Lucky Wheel, Special Blocks & Powerups |
| Clubs & Leaderboard | Social | P2 | Not Started | design/gdd/clubs-leaderboard.md | Scoring & Streak, VS & MMR/Leagues |

---

## Layer Architecture & Dependency Map

```mermaid
flowchart TD
    CP[Core Puzzle] --> PG[Piece Generator]
    CP --> SS[Scoring & Streak]
    CP --> SB[Special Blocks & Powerups]
    PG --> VS[VS & MMR/Leagues]
    SS --> VS
    CP --> ADV[Adventure 20 Levels]
    SB --> ADV
    SS --> DQ[Daily Quests & Streak]
    VS --> DQ
    ADV --> DQ
    SS --> KP[Kubo Pass]
    SB --> ST[Store & IAP]
    KP --> ST
    PIG[Piggy Bank] --> ST
    RA[Rewarded Ads] --> LW[Lucky Wheel]
    ST --> LW
    SS --> CL[Clubs & Leaderboard]
    VS --> CL
```

---

## Implementation Source Mapping (Phase 0 Code Inventory)

| System | Primary Source Modules | Authoritative Tests / Sims | Balance Audit Status |
|--------|------------------------|----------------------------|----------------------|
| Core Puzzle | `src/engine/board.ts`, `src/engine/types.ts`, `src/ui/PlayArena.tsx` | `tools/sim/puzzleSim.ts` | Verified in `docs/PHASE0_BALANCE_AUDIT.md` |
| Piece Generator | `src/engine/pieces.ts`, `src/engine/rng.ts` | `tools/sim/puzzleSim.ts` | `S_3` & legacy discrepancies flagged |
| Scoring & Streak | `src/engine/scoring.ts` | `tools/sim/puzzleSim.ts` | `12x` cap & fever verified |
| Special Blocks & Powerups | `src/engine/board.ts`, `src/systems/economy.ts`, `src/systems/potions.ts` | `tools/sim/adventureSim.ts` | Ice 2-HP asymmetry & dead code flagged |
| VS & MMR/Leagues | `src/systems/vsModes.ts`, `src/systems/vsBot.ts`, `src/engine/scoring.ts`, `server/matchmaker.ts`, `src/systems/multiplayer.ts`, `src/ui/VsLobbyScreen.tsx`, `src/ui/PlayArena.tsx`, `src/ui/arena/PlayArenaEndModal.tsx` | `tools/sim/vsMmrSim.ts` | Bot disclosure & queue deadlock flagged |
| Adventure 20 Levels | `src/systems/levels.ts`, `src/ui/App.tsx` | `tools/sim/adventureSim.ts` | Progression & chest rewards audited |
| Daily Quests & Streak | `src/systems/dailyQuests.ts`, `src/systems/dailyTournament.ts`, `src/systems/liveEvents.ts`, `src/ui/DailyHubModal.tsx` | `tools/sim/economySim.ts` | Clock-tamper & synthetic rivals noted |
| Kubo Pass | `src/systems/kuboPass.ts`, `src/ui/KuboPassModal.tsx` | `tools/sim/economySim.ts` | `450` cost & repeat-season loop audited |
| Lucky Wheel | `src/systems/luckyWheel.ts`, `src/ui/LuckyWheelModal.tsx`, `src/ui/App.tsx` | `tools/sim/economySim.ts` | Pre-spin odds UI & ad slot bug flagged |
| Piggy Bank | `src/systems/piggyBank.ts`, `src/ui/PiggyBankModal.tsx`, `src/ui/App.tsx` | `tools/sim/economySim.ts` | Fill rates & `600` cap verified |
| Store & IAP | `src/systems/storeBundles.ts`, `src/systems/themes.ts`, `src/systems/billing.ts`, `server/billingVerifier.ts`, `src/ui/ShopScreen.tsx`, `src/ui/app/useBillingFlow.ts` | `tools/sim/economySim.ts` | Catalog sink & bundle duplicate gap noted |
| Rewarded Ads | `src/systems/rewardedAds.ts`, `src/ui/App.tsx`, `src/ui/ShopScreen.tsx` | `tools/sim/economySim.ts` | `3/day` cap, `classic_revive` unwired |
| Clubs & Leaderboard | `src/systems/clubSystem.ts`, `src/systems/leaderboard.ts`, `server/leaderboardStore.ts`, `src/ui/ClubModal.tsx`, `src/ui/LeaderboardScreen.tsx` | — | Seed bot labeling & offline thresholds noted |

---

## Recommended Design Sequence (Phase 1+ Authoring Backlog)

1. **Stabilize Core Math & Live Bugs First**: Resolve `PHASE0_BALANCE_AUDIT.md` P0 findings in `core-systems-reverse.md` (VS bot queue disclosure, `higher_challenge` matchmaking pairing, Ice vs Bomb HP parity, `S_3` search budget, unwired `applyRoyalShockRevive`).
2. **Author `Store & IAP` & `Rewarded Ads` GDDs**: Lock trophy valuation (`100`🏆 bomb anchor, bundle duplicate refunds, ad slot contract) before expanding sinks.
3. **Author `Kubo Pass`, `Lucky Wheel`, `Piggy Bank`, `Daily Quests & Streak`**: Formalize live-ops and retention loops using standardized economy faucets from Step 2.
4. **Author `Clubs & Leaderboard`**: Define true server-backed clubs vs synthetic fallback policy.
