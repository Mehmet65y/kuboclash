# Cross-GDD Consistency & Design Theory Review (`design/reviews/phase-2-gdd-review.md`)

- **Review Date:** 2026-12-21
- **Branch / Stage:** `studio/phase-2` (`Systems Design`)
- **Independent Reviewers:**
  - **Phase 2 Consistency Audit (`2a–2f`):** `qa-lead` (`36c877e9`)
  - **Phase 3 Design Theory Holism (`3a–3g`):** `game-designer` (`13529f3f`)
- **Initial Verdicts:** Consistency **`INCONSISTENT`** (`2 BLOCKING, 8 WARNING, 4 INFO`) · Design Theory **`CONCERNS`** (`4 BLOCKING, 7 WARNING, 1 INFO`)
- **Post-Remediation Verdict:** **`CONSISTENT / READY FOR PHASE 2 GATE`** *(All `6` BLOCKING findings and `15` WARNING/INFO findings resolved across the Phase 2 GDDs, `docs/ECONOMY.md`, `design/player-journey.md`, `design/accessibility-requirements.md`, and `design/art/art-bible.md` prior to Phase 2 Director Panel sign-off.)*

---

## 1. Phase 2 Cross-GDD Consistency Audit (`qa-lead` — `2a–2f`)

- **2a. Dependency Bidirectionality:** **PASS (`0` asymmetries)** — all 11 GDDs match `design/gdd/systems-index.md` reciprocally (`29` directed edges, strictly acyclic DAG).
- **2f. Placeholders & Required Sections:** **PASS (`0` placeholders)** — all 11/11 GDDs contain `## Summary` + all 8 required sections (`Overview`, `Player Fantasy`, `Detailed Rules`, `Formulas`, `Edge Cases`, `Dependencies`, `Tuning Knobs`, `Acceptance Criteria`).

| ID | Severity | Resolution Applied (Verified) |
|---|---|---|
| **C-01** | **BLOCKING** | Updated `scoring-and-specials.md` (`L51, L135, L360`) to align with `PROP-10c`: `score_surge_25` never mutates ranked `bestClassicScore` (separate `personalBoostedClassicBest` display only). |
| **C-02** | **BLOCKING** | Updated `vs-mmr-leagues.md:112` (retained `largeCount >= 1` throttle under `strictSeeded: true`) and `core-puzzle-and-pieces.md:29,97` (moved Live Events under `strictSeeded: false`). |
| **C-03** | WARNING | Aliased `PROP-10` (`PROP-10a–10d`) cleanly in `clubs-leaderboard.md` & `docs/ECONOMY.md`. |
| **C-04** | WARNING | Clarified `0.14` fallback default in `core-puzzle-and-pieces.md:96` and fixed `6.6%/5.4%` (Classic `0.12`) & `9.9%/8.1%` (Adventure `0.18`) in `scoring-and-specials.md:108-109`. |
| **C-05** | WARNING | Unified `PROP-01` post-cap behavior (`stop spawning gold_cup`) and Adventure cap (`<= 15🏆/run`) across `core-puzzle-and-pieces.md`, `scoring-and-specials.md`, and `adventure-20-levels.md`. |
| **C-06** | WARNING | Locked `PROP-08a` (`applyAbilityBomb` 1-hit ice pierce + cracked `iceHp: 1` visual) in `core-puzzle-and-pieces.md:128`. |
| **C-07** | WARNING | Fixed all 5 broken `design/systems-index.md` links -> `design/gdd/systems-index.md` across `adventure-20-levels.md`, `kubo-pass.md`, and `piggy-bank.md`. |
| **C-08** | WARNING | Updated `design/accessibility-requirements.md` §1 to canonical Matte Slate-Stone (`#dce6f7 -> #c7d6ee`) primary card surface (`art-bible.md` §4). |
| **C-09** | WARNING | Tightened `MAX_DAILY_WHEEL_AD_SPINS` safe range to `1 / day (hard cap)` in `lucky-wheel.md:282` (authoritative owner). |
| **C-10** | WARNING | Updated `docs/ECONOMY.md:37` Daily Quests payout to `18–28🏆` (`110–124🏆/d`, `117.0🏆/d` mean). |
| **C-11..14** | INFO | Designated `store-iap.md` as `ABILITY_CATALOG` price owner (`scoring-and-specials.md:384`), aligned `rewarded-ads.md:232` to `524.82`/`470.83🏆/d`, aligned `art-bible.md:219` touch gap to `>= 8px`, removed inline drafting artifact in `vs-mmr-leagues.md:82`, and synced VS AFK Piggy suppression (`piggy-bank.md`). |

---

## 2. Phase 3 Design Theory Holism Audit (`game-designer` — `3a–3g`)

| ID | Severity | Resolution Applied (Verified) |
|---|---|---|
| **H-01** | **BLOCKING** | Broadened `PROP-04` in `docs/ECONOMY.md` across endgame faucets (VS match volume, Daily Tournament, Live Events, Wheel EV -> `~240–275🏆/d`) + 1 launch Prestige Trophy Sink (re-verified via `economySim.ts` before Phase 3/5 implementation) to mathematically achieve Day `240–280` Core F2P saturation without starving Casual F2P. |
| **H-02** | **BLOCKING** | Added `~50–65%` passive ability drop reduction to `PROP-04` (`docs/ECONOMY.md`) so Core F2P ends Year 1 with `+20..+100` abilities instead of `+2,165`, reviving `ABILITY_CATALOG` (`35/70/100🏆`) as a real Trophy sink. |
| **H-03** | **BLOCKING** | Updated `vs-mmr-leagues.md` & `docs/ECONOMY.md` (`PROP-03`): align `mmrLoss ≈ -(mmrWinBase + 4..5)` symmetrically and drop 1-match league floor pin above Silver, requiring `vsMmrSim.ts` verification (`<= 0` drift at `45%` WR, `>= 5%` Legend/Emperor reach at `75%` WR). |
| **H-04** | **BLOCKING** | Updated `scoring-and-specials.md`, `rewarded-ads.md`, & `docs/ECONOMY.md` (`PROP-08c`): activating `classic_revive` freezes Weekly/Global/Daily Tournament Leaderboard submission at the **pre-revive** score (upholding Pillar 3). |
| **H-05** | WARNING | Updated `design/player-journey.md` & `piggy-bank.md`: staggered unlocks across Runs `0 / 1 / 2 / 3 / 5`, explicitly gating Piggy Bank off Run 0 (`totalRuns >= 3`). |
| **H-06** | WARNING | Added voluntary Pause->Restart anti-farm threshold (`score >= 150` or `moves >= 5`) in `piggy-bank.md` & `docs/ECONOMY.md` (`PROP-07`). |
| **H-07** | WARNING | Added Preset Club starting bot-line rebalance (`40–60/140`) in `clubs-leaderboard.md` & `docs/ECONOMY.md` (`PROP-10`) so Solo `80`-line founders are not penalized `3.2×`. |
| **H-08** | WARNING | Tightened `PROP-01` `gold_cup` target cap to `<= 35🏆/run` Classic (`<= 60🏆` ceiling) and `<= 15🏆/run` Adventure (disabled on replays) across `core-puzzle-and-pieces.md`, `scoring-and-specials.md`, `adventure-20-levels.md`, and `docs/ECONOMY.md`. |
| **H-09** | WARNING | Added `PIGGY_BANK_MIN_BREAK` raise proposal (`250 -> 450🏆`), `"Kubo Pass'te Mevcut"` Shop badges, and `kuboPass` `originalPriceTRY` removal under `PROP-07` / `PROP-05`. |
| **H-10** | WARNING | Added Play Console age-rating & UMP `tagForUnderAgeOfConsent` compliance requirement in `rewarded-ads.md` & `docs/ECONOMY.md` (`PROP-06`). |
| **H-11** | WARNING | Locked `higher_challenge` `1.8s` auto-expand (never inverting higher-rated filter) in `vs-mmr-leagues.md`, and added `maxSeenDateKey` + rollover auto-claim to `kubo-pass.md` (`PROP-05`). |
| **H-12** | INFO | Aliased `PROP-10` in `clubs-leaderboard.md` & added `"Sıralama Dışı Etkinlik"` badge in `player-journey.md`. |
