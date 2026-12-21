# KuboClash — Technical Architecture (`docs/architecture/architecture.md`)

- **Project:** KuboClash (`com.kuboclash.game`)
- **Last Updated:** 2026-12-21
- **Branch / Stage:** `studio/phase-3` (`Architecture` — Phase 3 Technical Setup & ADRs; application code frozen until Phase 3 Gate approval)
- **Locked Stack:** **Option B** — React `19.1.0` + TypeScript `5.8.3` + HTML5 Canvas 2D + Vite `6.3.5` + Capacitor `8.6.3` (Android SDK `36`, `minSdk 24`, Play Billing `8.0.0`, AdMob `8.5.1` + UMP) + Node.js HTTP/WS (`ws@8.23.1`) + Upstash Redis REST KV
- **Authoritative References:**
  - Engine Version Pin: [VERSION.md](../engine-reference/capacitor-canvas/VERSION.md)
  - Systems DAG (`13` systems -> `11` GDDs): [systems-index.md](../../design/gdd/systems-index.md)
  - Master Economy Ledger (`PROP-01..PROP-10`): [ECONOMY.md](../ECONOMY.md)
  - Security Audit (`4 P0`, `11 P1`, `7 P2`): [PHASE0_SECURITY_AUDIT.md](../PHASE0_SECURITY_AUDIT.md)
  - Real-Device Perf Baseline (`SM-A346E`, `v1.0.5` vs `spike f43f944`): [PHASE0_PERF_PROFILE.md](../PHASE0_PERF_PROFILE.md)
  - Accessibility & UX Baselines: [accessibility-requirements.md](../../design/accessibility-requirements.md), [loading-entry-ux-spec.md](../../design/ux/loading-entry-ux-spec.md)
  - Control Manifest: [control-manifest.md](./control-manifest.md)
  - ADRs: [ADR-01](./ADR-01-option-b-perf-and-module-split.md), [ADR-02](./ADR-02-ws-auth-and-score-verification.md), [ADR-03](./ADR-03-save-quarantine-wallet-and-kv-atomicity.md), [ADR-04](./ADR-04-play-billing-and-android-hardening.md)

---

## 1. Architectural Vision & Guiding Constraints

KuboClash is a competitive 8×8 block puzzle and 90-second 1v1 VS mobile game shipping on Android (`com.kuboclash.game`, currently in Google Play Closed Testing) and Web. Following the real-device `SM-A346E` performance spike (`f43f944`, which cut 16ms legacy jank `4.6×` from `39.54%` to `8.55%` and reduced combined PSS by `-150.6 MB` while keeping a `10.65 MB` AAB), **Option B** is permanently locked.

### Non-Negotiable Architectural Invariants
1. **Strict Layer Acyclicity:** `src/engine/` is 100% pure, deterministic TypeScript with zero React, DOM, `localStorage`, Capacitor, or network imports—enabling shared execution across browser client, Vitest, Monte Carlo simulator (`tools/sim/`), and Node.js server replay (`ADR-02`).
2. **Zero-Jank Hot Loop:** Active gameplay (`BoardCanvas`, `drawBlock`, `vfx`, drag pointer movement, score roll-up, VS opponent mini-board) must never trigger full-tree React reconciliation, moving CSS `filter: drop-shadow`, `backdrop-filter: blur`, or cross-DPR canvas resampling (`ADR-01`).
3. **Zero Trust on Client Claims:** WebSocket `/ws` identity, 1v1 VS match outcomes, Classic leaderboard submissions, IAP receipts, and daily/season UTC+3 time rollovers are server-authenticated and validated (`ADR-02`, `ADR-03`, `ADR-04`).
4. **Offline-First Solo Integrity:** Classic and Adventure modes must boot in `<= 1.2s` and remain 100% playable offline without hanging on `/api/session`, `/ws`, AdMob, or Play Billing, reconciling queued scores/claims cleanly upon reconnect (`loading-entry-ux-spec.md` §6, `ADR-03`).
5. **Non-Destructive Save Evolution:** `kuboclash_profile_v1` schema migrations are strictly forward-compatible and versioned; corrupt payloads are quarantined to `kuboclash_profile_corrupt_backup_v1` rather than silently wiped (`ADR-03`).
6. **Royal Craft Visual & Accessibility Parity:** Zero baked text in assets, unified `<= 1.5×` DPR, Matte Slate-Stone (`#dce6f7 → #c7d6ee`) canonical cards, 7 colorblind micro-emblems across board/tray/VS mini-board, 11 languages + Arabic (`ar`) RTL, and `>= 48dp` touch targets.

---

## 2. System Topology & Layered Architecture

```mermaid
flowchart TD
    subgraph Client["Client Runtime (Capacitor 8 WebView / Browser)"]
        Boot["Boot & Shell\nindex.html (.kc-splash) -> main.tsx -> LoadingEntryScreen"]
        UI["UI Layer (src/ui/)\nAppShell + Lazy Screens + Modals + Arena Subcomponents (OppMiniBoardCanvas)"]
        Render["2D Render & Audio (src/render/)\nBoardCanvas, drawBlock (1.5x LRU), vfx, PieceMini, audio"]
        Systems["Domain Systems (src/systems/)\neconomy, billing, rewardedAds, kuboPass, luckyWheel, piggyBank,\ndailyQuests, dailyTournament, liveEvents, clubSystem, multiplayer, sessionClient, i18n"]
        Engine["Pure Deterministic Engine (src/engine/)\nboard.ts, pieces.ts, scoring.ts, rng.ts, types.ts"]
        Native["Android Native Bridge (android/)\nMainActivity, KuboBillingPlugin (Billing 8.0.0), AdMob 8.5.1 + UMP, Haptics"]
    end

    subgraph Backend["Authoritative Server (server/ — Node.js + WS)"]
        HTTP["HTTP API (server/index.ts)\n/api/session, /api/billing/verify, /api/leaderboard/*, /api/time"]
        WS["Authenticated WS Gateway (/ws)\nX-Kubo-Session + deviceSecret handshake"]
        MM["Matchmaker & Replay Verifier (server/matchmaker.ts)\nSeeded VS Rooms, Move-Replay Engine, Honest Bot Handover"]
        BV["Billing Verifier (server/billingVerifier.ts)\nGoogle Play Publisher v3 RS256 + PurchaseType + AccountId"]
        Stores["Persistence & Auth\nsessionAuth.ts, leaderboardStore.ts"]
    end

    subgraph Cloud["External Services"]
        KV["Upstash Redis REST KV\nAtomic SET NX Locks + Per-Entity Keys"]
        GPlay["Google Play APIs\nAndroid Publisher v3 + Play Billing 8.0.0"]
        AdMob["Google AdMob + UMP Consent"]
    end

    Boot --> UI
    UI --> Render
    UI --> Systems
    Render --> Engine
    Systems --> Engine
    Systems --> Native
    Systems --> HTTP
    Systems --> WS
    Native --> GPlay
    Native --> AdMob

    HTTP --> Stores
    HTTP --> BV
    WS --> MM
    MM --> Engine
    MM --> Stores
    BV --> GPlay
    BV --> KV
    Stores --> KV
```

### Layer Dependency Rules (Strictly Acyclic)
| Layer | Directory | Allowed Imports | Forbidden Imports |
|---|---|---|---|
| **Engine** | `src/engine/` | Own modules (`types`, `rng`, `board`, `pieces`, `scoring`) | React, DOM, `window`, `localStorage`, `src/systems/`, `src/ui/`, `src/render/`, Capacitor |
| **Design Tokens** | `src/design/` | Pure constants/types | React, DOM (except `applyDesignTokensToRoot`), `src/systems/`, `src/ui/` |
| **Systems** | `src/systems/` | `src/engine/`, `src/design/`, Capacitor plugins, `fetch`/`WebSocket` | `src/ui/`, `src/render/` |
| **Render & Audio** | `src/render/` | `src/engine/`, `src/design/`, Canvas 2D / Web Audio APIs | `src/ui/`, `src/systems/billing`, `src/systems/multiplayer` |
| **UI** | `src/ui/` | `src/engine/`, `src/design/`, `src/systems/`, `src/render/` | `server/` |
| **Server** | `server/` | `src/engine/` *(shared pure TS for replay verification)*, Node stdlib, `ws` | `src/ui/`, `src/render/`, browser DOM APIs |
| **Android Native** | `android/` | Capacitor 8, AndroidX, Play Billing `8.0.0`, AdMob `8.5.1` | Direct JS business logic |

---

## 3. Target Module Decomposition (`PlayArena.tsx` & `App.tsx` Split)

Per `PHASE0_PERF_PROFILE.md` and `ADR-01`, the two remaining UI monoliths (`PlayArena.tsx` `2,781` non-empty lines / `57 useState`; `App.tsx` `2,248` non-empty lines / `40 useState`) will be decomposed in Phase 4/5 without altering external behavior or breaking the `139` passing Vitest tests.

### 3.1 `src/ui/PlayArena.tsx` Decomposition Target (`<= 600` lines shell)
| Target Module | Responsibility | Hot-Path Isolation Guarantee |
|---|---|---|
| `src/ui/PlayArena.tsx` | Thin orchestrator connecting HUD, Board, Tray, and Modals | Holds only coarse run-lifecycle state (`mode`, `phase`, `endReason`, `activeAbility`) |
| `src/ui/arena/useArenaDrag.ts` | Pointer capture, `translate3d` drag overlay ref, `hoverCoordRef`, snap-tick/haptics throttling | **Zero React `setState` on pointermove or cell crossing**; pushes `hoverCoord` directly to `BoardCanvas` imperative handle |
| `src/ui/arena/useVsMatchLoop.ts` | Live WS vs Bot handover (`3.5s` explicit modal), opponent state, 1s timer ref | Isolates opponent ticks from main board & tray re-renders |
| `src/ui/arena/OppMiniBoardCanvas.tsx` | Lightweight `<canvas>` (`<= 1.5×` DPR) replacing 64 DOM `<div>` `.mini-cell` nodes | Eliminates 64-node DOM diffing per bot/WS tick + renders 7 colorblind emblems (`accessibility-requirements.md` §2.2) |
| `src/ui/arena/ArenaHud.tsx` | Top score bar (`AnimatedScoreValue` leaf ref), combo/streak badge, `gold_cup` cap HUD (`PROP-01`), pause/ability bar | Memoized; score ticks mutate `textContent` via `rAF` ref only |
| `src/ui/arena/ArenaTray.tsx` | 3-slot `React.memo(PieceMini)` tray + ability buttons (`rotate`, `reroll`, `bomb`; `'hold'` retired per `PROP-08`) | Re-renders only when tray pieces or ability counts change |
| `src/ui/arena/ClassicReviveCard.tsx` | Dismissible `1/run` `applyRoyalShockRevive` bottom card after `1100ms` loss reveal (`PROP-08`, Feedback #38) | Freezes Weekly/Global LB score at pre-revive value (`H-04`) |
| `src/ui/arena/PlayArenaEndModal.tsx` *(existing)* | End-of-run summary, VS rematch, honest `BOT RAKİP` badge, Piggy accrual | Wrapped in `React.memo` |

### 3.2 `src/ui/App.tsx` Decomposition Target (`<= 550` lines shell)
| Target Module | Responsibility |
|---|---|
| `src/ui/App.tsx` | Root `ErrorBoundary`, `LoadingEntryScreen` boot gate (`M1..M5`), screen router (`Home`, `Arena`, `Shop`, `VsLobby`, `Leaderboard`) |
| `src/ui/app/useProfileStore.ts` | Hydrates `kuboclash_profile_v1` with corruption quarantine (`ADR-03`), debounced `250ms` + `pagehide`/`visibilitychange` save flush, functional updates (`SEC-P1-04` fix) |
| `src/ui/app/useBootSequence.ts` | Deterministic `M1..M5` milestones (`loading-entry-ux-spec.md` §6): fonts (`350ms` cap), profile/resets, active `.webp` decode (`450ms` cap), non-blocking UMP/session/WS bootstrap |
| `src/ui/app/useMultiplayerSync.ts` | Authenticated `/api/session` -> `/ws` lifecycle, offline score retry queue (`PROP-10` `C-01`), server UTC+3 clock offset sync (`ADR-03`) |
| `src/ui/app/useBillingFlow.ts` *(existing, hardened)* | Serialized `billingBusy` lock across checkout + recovery (`SEC-P1-02`), functional `setProfile(prev => ...)`, `ITEM_ALREADY_OWNED` recovery, duplicate cosmetic rebates (`PROP-04`) |
| `src/ui/app/useHardwareBack.ts` | Centralized Android Hardware Back + `Esc` stack across boot gates, modals, and screens (`control-manifest.md` §4) |

---

## 4. Performance, Thermal & Size Budgets (Option B)

All budgets are anchored to the physical mid-tier reference device (`Samsung Galaxy A34 SM-A346E`, `mt6877`, Android `16`, `low_power=0`, `1080×2340`).

| Metric | `v1.0.5` Baseline | `Spike f43f944` Measured | Phase 4/5 Release Budget | Verification Method |
|---|---:|---:|---:|---|
| **Legacy 16ms Jank %** | `39.54%` | `8.55%` | **`< 5.0%`** | `adb shell dumpsys gfxinfo` (5m Classic + 5m VS, `low_power=0`) |
| **Frame P50 / P95** | `20 ms / 36 ms` | `17 ms / 23 ms` | **`<= 14 ms / <= 16.67 ms`** | `dumpsys gfxinfo framestats` |
| **GPU P95** | `7 ms` | `8 ms` | **`<= 10 ms`** | `dumpsys gfxinfo` GPU percentiles |
| **Combined App + WebView PSS** | `491.6 MB` (`221 MB` Graphics) | `341.0 MB` (`117 MB` Graphics) | **`< 260 MB`** *(stretch; hard cap `<= 300 MB` with `0 MB` leak drift between `t=5m` and `t=15m`)* | `dumpsys meminfo` (`t=0m, 5m, 10m, 15m`) |
| **Thermal Status (15m Soak)** | `Status: 0` (`AP +4.5°C` in 5m) | `Status: 0` (`AP 30.8°C`, `SKIN 33.7°C`) | **`NONE` or `LIGHT` (`<= +6°C` delta)** | `dumpsys thermalservice` |
| **Cold Start (`am start -W`)** | `460 ms` avg | `521 ms` avg | **`<= 1,200 ms`** (`<= 900 ms` warm) | `am start -W` (5 trials) + M1..M5 marks |
| **Android Release AAB Size** | `10.65 MB` | `~10.7 MB` | **`<= 18.0 MB`** | `app-release.aab` byte size |
| **Compiled CSS Bundle** | `204.67 KB` | `204.67 KB` | **`<= 130 KB`** *(after dead selector purge)* | `pnpm run build` |
| **`S_3` Piece Solver (`maxStates=800`)** | `maxStates=250` | `maxStates=250` | **`<= 2.0 ms` P99 per tray gen** | Vitest micro-benchmark on 1,000 dense boards (`>= 45%` occ) |

---

## 5. Security & Trust Boundary Architecture (P0 vs Post-Launch Scope)

Per Producer and Technical Director Phase 2 Gate requirements, server work is explicitly bounded into **Launch-Mandatory P0/P1** vs **Post-Launch Scale** so Phase 4/5 stays focused and shippable without scope creep.

### 5.1 Launch-Mandatory Security & Integrity Scope (Phase 4/5 — Release Blockers)
| Scope Area | Audit IDs | Architectural Solution | Governing ADR |
|---|---|---|---|
| **WebSocket `/ws` Authentication** | `SEC-P0-01`, `SEC-P0-04` | Mandatory `X-Kubo-Session` token (issued via `POST /api/session` on boot with required `deviceSecret >= 16` chars) passed in WS handshake/first-frame auth; remove `onlinePlayerIds` enumeration from public `/api/vs/presence` & `/api/health`; document & enforce `ALLOWED_ORIGINS` + `SESSION_SECRET` in `render.yaml`/`docker-compose.yml` | [ADR-02](./ADR-02-ws-auth-and-score-verification.md) |
| **Authoritative Score & VS Replay Verification** | `SEC-P0-02`, `SEC-P1-08` | **1v1 VS:** Clients submit compact move tuples `[pieceIdx, row, col, tsDeltaMs]` against authoritative `match.seed`; server replays deterministically via shared `src/engine/`. **Classic LB:** Clients submit run telemetry digest + milestone checkpoints (move count, line clears, max combo, duration, pre-revive freeze flag `H-04`) verified for plausibility + rate limits; `reconcileLeaderboardEntries` trusts server over local `Math.max` | [ADR-02](./ADR-02-ws-auth-and-score-verification.md) |
| **Save Quarantine, Integrity Envelope & UTC+3 Clock** | `SEC-P0-03`, `SEC-P1-06`, `SEC-P1-07` | Signed/checksummed local profile envelope + schema bounds clamp + non-destructive `kuboclash_profile_corrupt_backup_v1` quarantine; server-signed `GET /api/time` UTC+3 offset + `maxSeenDateKey` in `dailyTournament`, `liveEvents`, `kuboPass`, `clubSystem`; atomic Redis `SET ... NX` per-token keys (retire monolithic snapshot overwrite) + awaited KV writes | [ADR-03](./ADR-03-save-quarantine-wallet-and-kv-atomicity.md) |
| **Play Billing v7/8, Key Hygiene & Android Hardening** | `SEC-P1-01..05`, `SEC-P1-09..11` | `setObfuscatedAccountId(playerId)` + cross-reinstall restore binding via Play `orderId`/signed account token (`SEC-P1-01/03`); foreground `PENDING -> PURCHASED` event emitter + `ITEM_ALREADY_OWNED` auto-consume recovery + `billingBusy` lock (`SEC-P1-02/04`); reject `purchaseType === 0` in prod unless QA flag set (`SEC-P1-05`); upload key rotation (`2026-12-23 16:24`) & zero unencrypted keystore `.zip` archives (`SEC-P1-09`); explicit `usesCleartextTraffic="false"` + `network_security_config.xml` (`SEC-P1-11`); reject placeholder/test AdMob unit IDs in prod (`SEC-P1-10`) | [ADR-04](./ADR-04-play-billing-and-android-hardening.md) |

### 5.2 Explicitly Deferred Post-Launch Scope (Not Blocking Closed/Open Beta Launch)
- **Full Server-Authoritative Soft-Currency Wallet Ledger** (moving every single Classic/Adventure Trophy earn/spend transaction to online-only server RPCs): deferred post-launch to preserve 100% offline solo playability (`Pillar 1/4`). Launch ships with server-verified IAP entitlement ledger + signed local profile envelope + server-verified Classic/VS leaderboards (`ADR-03`).
- **Google Play Integrity API & AdMob SSV Callbacks** (`SEC-P1-10` SSV): deferred to Post-Launch Anti-Cheat v2 once Open Testing scale warrants GCP/AdMob SSV callback infrastructure.
- **Automated GDPR DSAR Self-Service Deletion Endpoint** (`SEC-P2-06`): launch retains verified support workflow (`privacy.html` unified URL) and adds `/api/account/delete` in Post-Launch v1.2.

---

## 6. Art Bible, Localization & UX Architecture Contracts

1. **Token Single Source of Truth (`src/design/tokens.ts`):**
   - Phase 4 adds `SURFACE_TOKENS.slateTop` (`#dce6f7`), `slateBottom` (`#c7d6ee`), `slateBorder` (`#9db4d8`), `slateLip` (`#829cc8`) so Matte Slate-Stone cards are token-driven rather than ad-hoc hex values (Art Director Phase 2 Gate watch-item).
   - Purge remaining purple/violet regressions in `scoring-and-specials` (`lucky_charm` `#a855f7` -> `#0ea5e9`/`#fb923c`), `lucky-wheel` (`w_charm` `#7c3aed` -> Royal Craft amber/sky), and `store-iap` (`bundle_candy_wood` kept matte coral-rose).
2. **Audio Pipeline Refactor (`src/render/audio.ts`):**
   - Replace main-thread `setInterval` BGM scheduling (`230ms`) with `AudioContext.currentTime` lookahead scheduler (`25ms` poll, `100ms` schedule window) and enforce a strict `MAX_MUSIC_VOICES = 8` + `MAX_SFX_VOICES = 12` voice cap (`ADR-01`).
3. **Boot & Entry UX (`design/ux/loading-entry-ux-spec.md`):**
   - Locks `PROP-09` (**Auto-Enter at `100%`** with `220ms` cross-fade / `0ms` reduced motion; explicit `PLAY NOW` only after Language/UMP/Recovery gates) and staggered Run `0/1/2/3/5` meta unlocks (`player-journey.md`).
   - Producer Gate carry-over: formal `/ux-review` on `loading-entry-ux-spec.md` will execute prior to Phase 4 Loading Screen implementation.

---

## 7. Full Traceability Matrix (13 Systems & `PROP-01..10` -> Architecture & ADRs)

| System / Proposal | Authoritative GDD / Source | Target Code Modules | Governing ADRs |
|---|---|---|---|
| **1–2. Core Puzzle & Piece Generator** (`PROP-01`, `PROP-08`) | `design/gdd/core-puzzle-and-pieces.md` | `src/engine/board.ts`, `src/engine/pieces.ts`, `src/render/BoardCanvas.tsx`, `src/ui/arena/useArenaDrag.ts` | `ADR-01`, `ADR-02` |
| **3–4. Scoring, Streak & Specials** (`PROP-01`, `PROP-08`) | `design/gdd/scoring-and-specials.md` | `src/engine/scoring.ts`, `src/render/drawBlock.ts`, `src/ui/arena/ClassicReviveCard.tsx` | `ADR-01`, `ADR-02` |
| **5. 1v1 VS, Matchmaking & MMR** (`PROP-03`) | `design/gdd/vs-mmr-leagues.md` | `server/matchmaker.ts`, `src/systems/multiplayer.ts`, `src/ui/VsLobbyScreen.tsx`, `src/ui/arena/OppMiniBoardCanvas.tsx` | `ADR-01`, `ADR-02` |
| **6. Adventure 20 Levels** (`PROP-02`) | `design/gdd/adventure-20-levels.md` | `src/systems/levels.ts`, `src/ui/HomeScreen.tsx` | `ADR-01`, `ADR-03` |
| **7. Store, Cosmetics & IAP** (`PROP-04`, `PROP-07`) | `design/gdd/store-iap.md` | `src/systems/storeBundles.ts`, `src/systems/billing.ts`, `src/ui/app/useBillingFlow.ts`, `server/billingVerifier.ts`, `KuboBillingPlugin.java` | `ADR-03`, `ADR-04` |
| **8. Rewarded Ads & Consent** (`PROP-06`, `PROP-08`) | `design/gdd/rewarded-ads.md` | `src/systems/rewardedAds.ts`, `src/ui/PlayArena.tsx`, `src/ui/LuckyWheelModal.tsx` | `ADR-03`, `ADR-04` |
| **9. Daily Quests, Streak, Tournament, Live Events** (`PROP-04`) | `design/gdd/daily-quests-streak.md` | `src/systems/dailyQuests.ts`, `dailyTournament.ts`, `liveEvents.ts` | `ADR-03` |
| **10. Kubo Pass** (`PROP-05`, `PROP-07`) | `design/gdd/kubo-pass.md` | `src/systems/kuboPass.ts`, `src/ui/KuboPassModal.tsx` | `ADR-03`, `ADR-04` |
| **11. Lucky Wheel** (`PROP-06`) | `design/gdd/lucky-wheel.md` | `src/systems/luckyWheel.ts`, `src/ui/LuckyWheelModal.tsx` | `ADR-01`, `ADR-03` |
| **12. Piggy Bank** (`PROP-07`) | `design/gdd/piggy-bank.md` | `src/systems/piggyBank.ts`, `src/ui/PiggyBankModal.tsx` | `ADR-03`, `ADR-04` |
| **13. Clubs & Leaderboard** (`PROP-10`) | `design/gdd/clubs-leaderboard.md` | `src/systems/clubSystem.ts`, `src/systems/leaderboard.ts`, `server/leaderboardStore.ts`, `src/ui/LeaderboardScreen.tsx` | `ADR-02`, `ADR-03` |
| **Boot & Entry UX** (`PROP-09`) | `design/ux/loading-entry-ux-spec.md` | `index.html`, `src/ui/app/useBootSequence.ts`, `src/ui/LoadingEntryScreen.tsx` | `ADR-01`, `ADR-03` |
