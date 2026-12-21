# KuboClash Systems Index (Phase 2 — Systems Design)

- **Project:** KuboClash (`com.kuboclash.game`)
- **Last Updated:** 2026-12-17
- **Branch / Stage:** `studio/phase-2` (`Systems Design`)
- **Baseline Truth Sources:**
  - Phase 0 Reverse GDD Archive: [core-systems-reverse.md](file:///C:/Users/Furka/.gemini/antigravity/scratch/kuboclash-repo/design/gdd/core-systems-reverse.md)
  - Phase 0 Balance Audit: [PHASE0_BALANCE_AUDIT.md](file:///C:/Users/Furka/.gemini/antigravity/scratch/kuboclash-repo/docs/PHASE0_BALANCE_AUDIT.md)
  - Phase 0 Security Audit: [PHASE0_SECURITY_AUDIT.md](file:///C:/Users/Furka/.gemini/antigravity/scratch/kuboclash-repo/docs/PHASE0_SECURITY_AUDIT.md)
  - Locked Art Bible (`v3.0`): [art-bible.md](file:///C:/Users/Furka/.gemini/antigravity/scratch/kuboclash-repo/design/art/art-bible.md)

---

## Summary & Progress Tracker

| Metric | Count |
|---|---:|
| Total Indexed Systems | **13** |
| Dedicated Phase 2 GDD Documents | **11** |
| Systems Status (`Designed`) | **13 / 13** *(11 dedicated Phase 2 GDDs complete)* |
| Circular Dependencies | **0** *(Strictly Acyclic DAG)* |

---

## Master Systems Table (13 Systems -> 11 Dedicated GDDs)

| # | System | Layer | Priority | Phase 2 Status | Authoritative Phase 2 GDD | Upstream (`Depends On`) | Downstream (`Depended On By`) |
|---:|---|---|---|---|---|---|---|
| 1 | **Core Puzzle** | Core | P0 | Designed | design/gdd/core-puzzle-and-pieces.md | *None (Foundation)* | `scoring-and-specials.md`, `vs-mmr-leagues.md`, `adventure-20-levels.md`, `daily-quests-streak.md`, `rewarded-ads.md` |
| 2 | **Piece Generator** | Core | P0 | Designed | design/gdd/core-puzzle-and-pieces.md | *None (Foundation)* | `scoring-and-specials.md`, `vs-mmr-leagues.md`, `adventure-20-levels.md`, `daily-quests-streak.md`, `rewarded-ads.md` |
| 3 | **Scoring & Streak** | Core | P0 | Designed | design/gdd/scoring-and-specials.md | `core-puzzle-and-pieces.md` | `vs-mmr-leagues.md`, `adventure-20-levels.md`, `daily-quests-streak.md`, `kubo-pass.md`, `lucky-wheel.md`, `piggy-bank.md`, `store-iap.md`, `rewarded-ads.md`, `clubs-leaderboard.md` |
| 4 | **Special Blocks & Powerups** | Gameplay | P0 | Designed | design/gdd/scoring-and-specials.md | `core-puzzle-and-pieces.md` | `vs-mmr-leagues.md`, `adventure-20-levels.md`, `daily-quests-streak.md`, `kubo-pass.md`, `lucky-wheel.md`, `piggy-bank.md`, `store-iap.md`, `rewarded-ads.md`, `clubs-leaderboard.md` |
| 5 | **VS & MMR/Leagues** | Gameplay | P0 | Designed | design/gdd/vs-mmr-leagues.md | `core-puzzle-and-pieces.md`, `scoring-and-specials.md` | `daily-quests-streak.md`, `kubo-pass.md`, `piggy-bank.md`, `clubs-leaderboard.md` |
| 6 | **Adventure 20 Levels** | Gameplay | P0 | Designed | design/gdd/adventure-20-levels.md | `core-puzzle-and-pieces.md`, `scoring-and-specials.md` | `daily-quests-streak.md`, `kubo-pass.md`, `piggy-bank.md` |
| 7 | **Store & IAP** | Monetization | P1 | Designed | design/gdd/store-iap.md | `scoring-and-specials.md` | `kubo-pass.md`, `lucky-wheel.md`, `piggy-bank.md`, `daily-quests-streak.md`, `rewarded-ads.md` |
| 8 | **Rewarded Ads** | Monetization | P1 | Designed | design/gdd/rewarded-ads.md | `core-puzzle-and-pieces.md`, `scoring-and-specials.md`, `store-iap.md` | `lucky-wheel.md`, `daily-quests-streak.md` |
| 9 | **Daily Quests & Streak** *(incl. Tournament & Live Events)* | Meta | P1 | Designed | design/gdd/daily-quests-streak.md | `core-puzzle-and-pieces.md`, `scoring-and-specials.md`, `vs-mmr-leagues.md`, `adventure-20-levels.md`, `store-iap.md`, `rewarded-ads.md` | *None (Leaf Meta)* |
| 10 | **Kubo Pass** | Meta | P1 | Designed | design/gdd/kubo-pass.md | `scoring-and-specials.md`, `vs-mmr-leagues.md`, `adventure-20-levels.md`, `store-iap.md` | *None (Leaf Meta)* |
| 11 | **Lucky Wheel** | Meta | P1 | Designed | design/gdd/lucky-wheel.md | `scoring-and-specials.md`, `store-iap.md`, `rewarded-ads.md` | *None (Leaf Meta)* |
| 12 | **Piggy Bank** | Monetization | P1 | Designed | design/gdd/piggy-bank.md | `scoring-and-specials.md`, `vs-mmr-leagues.md`, `adventure-20-levels.md`, `store-iap.md` | *None (Leaf Monetization)* |
| 13 | **Clubs & Leaderboard** | Social | P2 | Designed | design/gdd/clubs-leaderboard.md | `scoring-and-specials.md`, `vs-mmr-leagues.md` | *None (Leaf Social)* |

> **Design Note — Boot & UX Anchors:** `design/ux/loading-entry-ux-spec.md`, `design/player-journey.md`, and `design/accessibility-requirements.md` provide cross-cutting onboarding, accessibility, and UMP/save-recovery guardrails consumed alongside all 11 GDDs.

---

## Layer Architecture & Acyclic Dependency Graph

```mermaid
flowchart TD
    CPP["core-puzzle-and-pieces.md"] --> SS["scoring-and-specials.md"]
    CPP --> VS["vs-mmr-leagues.md"]
    CPP --> ADV["adventure-20-levels.md"]
    CPP --> RA["rewarded-ads.md"]
    CPP --> DQS["daily-quests-streak.md"]

    SS --> VS
    SS --> ADV
    SS --> ST["store-iap.md"]
    SS --> RA
    SS --> DQS
    SS --> KP["kubo-pass.md"]
    SS --> LW["lucky-wheel.md"]
    SS --> PIG["piggy-bank.md"]
    SS --> CL["clubs-leaderboard.md"]

    ST --> RA
    ST --> KP
    ST --> LW
    ST --> PIG
    ST --> DQS

    RA --> LW
    RA --> DQS

    VS --> DQS
    VS --> KP
    VS --> PIG
    VS --> CL

    ADV --> DQS
    ADV --> KP
    ADV --> PIG
```

---

## Phase 2 Design Sequence & High-Risk Bottlenecks

1. **Bottleneck Systems (`>= 5` Dependents):** `core-puzzle-and-pieces.md` (grid, `S_3`, `gold_cup`), `scoring-and-specials.md` (`12×` multiplier, trophy conversion, abilities/potions), and `store-iap.md` (cosmetic catalog valuation `73,100🏆`, Play Billing v7, SKU contracts).
2. **Authoring Waves:**
   - **Wave A (Core/Gameplay):** `core-puzzle-and-pieces.md`, `scoring-and-specials.md`, `vs-mmr-leagues.md`, `adventure-20-levels.md`
   - **Wave B (Retention/Meta):** `daily-quests-streak.md`, `kubo-pass.md`, `lucky-wheel.md`, `piggy-bank.md`
   - **Wave C (Monetization/Social):** `store-iap.md`, `rewarded-ads.md`, `clubs-leaderboard.md`
3. **Cross-System Verification Gates:** Master Ledger ([ECONOMY.md](file:///C:/Users/Furka/.gemini/antigravity/scratch/kuboclash-repo/docs/ECONOMY.md)), `/balance-check` (`design/balance/phase2-balance-check.md`), `/review-all-gdds` (`design/reviews/phase-2-gdd-review.md`), and Phase 2 `/gate-check`.
