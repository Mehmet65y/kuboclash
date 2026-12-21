# ADR-0001: Option B Runtime Performance, Memory Budget, Monolith Split & `maxStates=800` Solver

## Status

Accepted

## Date

2026-12-21

## Last Verified

2026-12-21

## Decision Makers

Technical Director, Engine Programmer, Performance Analyst, Art Director

## Summary

KuboClash locks **Option B** (React `19.1` + HTML5 Canvas 2D + Capacitor `8.6`) rather than a 6–10+ week Unity rewrite, and establishes strict runtime performance, memory, and modularity contracts to close the remaining gap from the `SM-A346E` spike (`8.55%` jank / `341 MB` PSS) to release targets (`< 5%` 16ms jank, `P95 <= 16.67ms`, `< 260 MB` stretch / `<= 300 MB` hard cap, `<= 2ms` P99 `S_3` solver at `maxStates = 800`). This is achieved by moving drag `hoverCoord` off React state onto an imperative Canvas ref, splitting `PlayArena.tsx` (`2,781` lines) and `App.tsx` (`2,248` lines), converting VS `.mini-board` to `<canvas>`, unifying `1.5×` DPR, purging CSS blur/dead rules, and refactoring Web Audio BGM to an `AudioContext.currentTime` lookahead scheduler.

## Engine Compatibility

| Field | Value |
|-------|-------|
| **Engine** | React `19.1.0` + TypeScript `5.8.3` + HTML5 Canvas 2D + Vite `6.3.5` + Capacitor `8.6.3` (Android WebView `androidx.webkit:1.14.0`) |
| **Domain** | Rendering / UI / Audio / Core |
| **Knowledge Risk** | LOW — standard Web Platform Canvas 2D, React 19 refs/memo, Web Audio API, and Capacitor 8 |
| **References Consulted** | `docs/engine-reference/capacitor-canvas/VERSION.md`, `docs/PHASE0_PERF_PROFILE.md`, `docs/PHASE0_UNITY_DECISION_AND_GATE.md` |
| **Post-Cutoff APIs Used** | None |
| **Verification Required** | Physical `SM-A346E` (`low_power=0`) 15-min ADB `gfxinfo`/`meminfo`/`thermalservice` soak + Vitest micro-benchmark for `pieces.ts` `maxStates=800` (`<= 2ms` P99) |

## ADR Dependencies

| Field | Value |
|-------|-------|
| **Depends On** | None (Foundational Option B decision) |
| **Enables** | ADR-0002 (pure `src/engine/` isolation), ADR-0003 (`useProfileStore` debounced persistence), ADR-0004 (`useBillingFlow` functional state updates) |
| **Blocks** | Phase 4/5 `PlayArena` & `App` refactor, Loading Screen, and Visual Overhaul epics |
| **Ordering Note** | `PlayArena.tsx` and `App.tsx` decomposition must precede feature additions (`ClassicReviveCard`, `OppMiniBoardCanvas`, `LoadingEntryScreen`) to respect single-writer file ownership. |

## Context

### Problem Statement

On the reference mid-tier Android phone (`SM-A346E`, `low_power=0`), production `v1.0.5` exhibited `39.54%` legacy 16ms jank (`P50 20ms`, `P95 36ms`), `491.6 MB` combined App+WebView PSS (`221.4 MB` Graphics growth), and `+4.5°C` AP warming in 5 minutes. The targeted `studio/perf-spike` (`f43f944`) proved Option B can cut jank `4.6×` (`8.55%`, `P95 23ms`) and drop PSS by `-150.6 MB` (`341.0 MB`), but three architectural bottlenecks remain:
1. `PlayArena.tsx` (`2,781` lines, `57 useState`) still calls `setHoverCoord` on every grid-cell crossing during drag and renders 64 DOM `<div>` cells for VS `.mini-board` on every opponent tick.
2. `App.tsx` (`2,248` lines, `40 useState`) synchronously writes `JSON.stringify(profile)` to `localStorage` on every state mutation and recreates ~20 callbacks passed to `PlayArena`.
3. `src/styles/**/*.css` (`204.67 KB`) retains dead selectors and animated `box-shadow` (`luxuryWheelLedPulse`), `audio.ts` allocates un-pooled Web Audio nodes on `setInterval(230ms)`, and `pieces.ts` caps `S_3` solvability search at `maxStates = 250` without the `occupancy >= 0.45` guard (`PROP-08`).

### Current State

- `BoardCanvas.tsx` uses `1.5×` DPR while `drawBlock.ts`, `PieceMini.tsx`, and `ThemePreviewBoard.tsx` use `2.0×` DPR on `studio/phase-3` (spike `f43f944` fixes are not yet merged into `studio/phase-3`).
- `PlayArena.tsx` and `App.tsx` are monolithic single-file components.
- `pieces.ts:152` runs `maxStates = 250` (`0.01%` `S_3` unsolvable in `puzzleSim` at `25,000` states).

### Constraints

- Must preserve `10.65 MB` AAB footprint (`<= 18 MB` budget) and `<= 1.2s` cold start.
- Zero `backdrop-filter: blur(...)`, zero moving `filter: drop-shadow(...)`, zero `#000000` shadows (`art-bible.md`).
- Must keep `139/139` Vitest tests green and maintain deterministic `src/engine/` parity with `tools/sim/` and `server/`.

### Requirements

- Sustained 5m Classic + 5m VS gameplay on `SM-A346E` (`low_power=0`): **`< 5.0%`** legacy 16ms jank, **`P95 <= 16.67ms`**, **`Thermal Status: NONE/LIGHT`**.
- Combined App + WebView PSS: **`< 260 MB`** stretch target (**`<= 300 MB`** hard cap, **`0 MB`** leak drift `t=5m -> t=15m`).
- `pieces.ts` `S_3` tray generation with `occupancy >= 0.45` guard + `maxStates = 800`: **`<= 2.0ms` P99** per tray generation.
- `PlayArena.tsx <= 600` lines and `App.tsx <= 550` lines post-split.

## Decision

We lock **Option B** and mandate a 5-pillar runtime optimization & modularization architecture for Phase 4/5:

1. **Imperative Drag & Canvas Ref Pipeline (`useArenaDrag.ts` -> `BoardCanvasHandle`):**
   - `BoardCanvas` exposes an imperative handle (`setHoverState(piece, coord)` — `BoardCanvas` computes `clearMask` internally from `(board, piece, coord)` so drag handling stays thin). `useArenaDrag.ts` updates `dragOverlayRef.style.transform = translate3d(...)` per pointer move and calls `boardHandleRef.current.setHoverState(...)` on cell crossing—**zero React `setState` calls during drag**.
   - `AnimatedScoreValue` leaf ref handles score roll-up (`textContent` mutation inside rAF); `OppMiniBoardCanvas` replaces 64 DOM `.mini-cell` nodes with a `<= 1.5×` DPR `<canvas>` rendering all 7 colorblind micro-emblems.
2. **Monolith Split (`PlayArena.tsx` & `App.tsx`):**
   - Extract `useArenaDrag`, `useVsMatchLoop`, `ArenaHud`, `ArenaTray`, `OppMiniBoardCanvas`, `ClassicReviveCard` from `PlayArena.tsx`.
   - Extract `useProfileStore` (debounced `250ms` + `pagehide` flush), `useBootSequence`, `useMultiplayerSync`, `useHardwareBack` from `App.tsx`.
3. **Unified `1.5×` DPR, Sprite Budget & CSS Purge:**
   - Lock `MAX_CANVAS_DPR = 1.5` identically across `BoardCanvas`, `drawBlock`, `PieceMini`, `ThemePreviewBoard`, and `OppMiniBoardCanvas`, with `MAX_TILE_SPRITES = 96` LRU eviction (`width=0; height=0`).
   - Remove `.drag-overlay` `filter: drop-shadow`, `SettingsModal` `backdropFilter: blur(8px)`, global `text-rendering: optimizeLegibility`, animated `box-shadow` in `luxuryWheelLedPulse` (replace with `opacity`/`transform`), dead `.ambient-dot` nodes, and unused CSS selectors (`204.67 KB -> <= 130 KB`), plus convert `public/icons/*.png` (`575.95 KB`) to `.webp` and remove `lucide-react` (3 files).
   - Gate `ftueGhost` animation to low-freq pulse (`12 FPS`) so idle FTUE never locks 60 FPS.
4. **Lookahead Web Audio Scheduler (`src/render/audio.ts`):**
   - Replace `setInterval(230ms)` with `AudioContext.currentTime` lookahead (`25ms` poll / `100ms` horizon), cap `MAX_MUSIC_VOICES = 8` and `MAX_SFX_VOICES = 12`, and throttle `playSnapTick` (`>= 45ms` cooldown).
5. **Bounded `S_3` Piece Solver (`src/engine/pieces.ts`):**
   - Enforce `occupancy >= 0.45` guard and raise `maxStates` from `250` to **`800`** with early-exit on first valid 3-piece sequence; benchmarked to `<= 2.0ms` P99 across 1,000 dense boards.

### Architecture

```
PointerEvent (touch/mouse)
   │
   ▼
useArenaDrag.ts (NO React setState)
   ├──► dragOverlayRef.style.transform = translate3d(x, y, 0)  [GPU composite only]
   └──► (on cell change) BoardCanvasHandle.setHoverState(piece, coord)
           │
           ▼
     BoardCanvas.tsx (1.5x DPR, Idle-Sleep rAF)
       ├──► boardBaseCanvas (offscreen static grid, 1 drawImage/frame)
       ├──► drawBlock.ts (1.5x DPR LRU cache, MAX_TILE_SPRITES=96)
       └──► vfx.ts (compactInPlace, zero shadowBlur, cached gradients)

Profile Mutations ──► useProfileStore.ts (functional setState + 250ms debounce + pagehide flush)
VS Opponent Ticks ──► useVsMatchLoop.ts ──► OppMiniBoardCanvas.tsx (1.5x DPR <canvas>, 7 emblems)
```

### Key Interfaces

```ts
export interface BoardCanvasHandle {
  setHoverState(piece: Piece | null, coord: Coord | null): void;
  clearHover(): void;
  measureBoardRect(): DOMRect | null;
}

export interface SolverBudgetConfig {
  readonly occupancyGuardThreshold: 0.45;
  readonly maxStates: 800;
  readonly maxSolveBudgetMs: 2.0;
}

export const RENDER_BUDGET = {
  maxDpr: 1.5,
  maxTileSprites: 96,
  snapTickCooldownMs: 45,
  passivePulseIntervalMs: 84,
} as const;
```

### Implementation Guidelines

- Merge and expand the verified `studio/perf-spike` (`f43f944`) commits cleanly into Phase 4 before adding new UI screens.
- Wrap `BoardCanvas`, `PieceMini`, `ArenaHud`, `ArenaTray`, `OppMiniBoardCanvas`, and `PlayArenaEndModal` in `React.memo` with stable callbacks (`useCallback` / ref-backed handlers).
- Zero `createLinearGradient` inside per-frame loops in `vfx.ts`; pre-allocate solid layered strokes or cached offscreen sprites.
- Enforce `SURFACE_TOKENS.slateTop..slateLip` in `src/design/tokens.ts` during the CSS cleanup pass.

## Alternatives Considered

### Alternative 1: Migrate Client to Unity `6000.7.0f1` (Option A)

- **Description**: Rewrite all 73 TS/TSX files, procedural Web Audio, 11-language UI + RTL, `KuboBillingPlugin.java`, AdMob UMP, and 20 client test suites into C# / URP 2D / IL2CPP.
- **Pros**: Eliminates Chromium WebView RAM floor (~100 MB); native 60/120 FPS ceiling.
- **Cons**: 8–12+ weeks rewrite, freezes Play Store closed testing, swells AAB from `10.65 MB` to `~28–45+ MB`, high regression risk on Play Billing and deterministic VS RNG parity.
- **Estimated Effort**: 5×–6× Option B.
- **Rejection Reason**: Real-device `SM-A346E` spike (`f43f944`) already achieved `4.6×` jank reduction and cool thermals (`30.8°C`) in 2 days; Option B delivers launch quality in 2.5–4 weeks.

### Alternative 2: Keep `setHoverCoord` in React State with `React.memo` Only

- **Description**: Memoize child components while keeping `hoverCoord` as `PlayArena` React state.
- **Pros**: Slightly smaller diff than imperative `BoardCanvasHandle`.
- **Cons**: Still triggers `PlayArena` reconciliation + `useMemo` recalculation on every grid-cell crossing (residual `8.55%` jank / `23ms` P95 observed in spike `f43f944`).
- **Estimated Effort**: 0.5× chosen approach.
- **Rejection Reason**: Insufficient to reliably cross `< 5.0%` jank / `P95 <= 16.67ms` on mid-tier Android.

## Consequences

### Positive

- Preserves 100% of `src/engine/`, `src/systems/`, `server/`, `139` Vitest tests, `10.65 MB` AAB, and continuous Play Store closed-test updates.
- Eliminates drag/score React reconciliation storms and 64-node VS DOM churn.
- Makes `PlayArena` and `App` maintainable with clean single-writer ownership boundaries.

### Negative

- Android WebView imposes a structural `~90–115 MB` renderer process RAM floor, making `< 260 MB` combined PSS tight (mitigated by `MAX_TILE_SPRITES = 96`, `.webp` icon conversion, and `<= 300 MB` hard cap with zero leak drift).
- Imperative `BoardCanvasHandle` requires careful cleanup on unmount / mode reset.

### Neutral

- `lucide-react` icons in 3 files are replaced by existing lightweight inline SVGs in `GameIcons.tsx`.

## Risks

| Risk | Probability | Impact | Mitigation |
|------|------------|--------|-----------|
| Combined PSS stays between `260–295 MB` due to Android 16 WebView floor | Medium | Low | Track `t=5m -> t=15m` delta (`0 MB` leak required) and validate no OOM/LMK kill on 4 GB RAM devices |
| `maxStates = 800` spikes > `2ms` on pathological 70%-full boards | Low | Medium | Benchmark 1,000 dense boards in Vitest; add deterministic `maxNodes` / early-exit cap if P99 > `2ms` |
| Monolith split introduces subtle closure/stale-state regressions | Medium | Medium | Extract one hook/subcomponent per commit; run `pnpm test` (`139+` tests) + `pnpm run build` after each step |

## Performance Implications

| Metric | Before (`v1.0.5` / Spike `f43f944`) | Expected After | Budget |
|--------|--------|---------------|--------|
| CPU (16ms jank / P95) | `39.54%` (`36ms`) / `8.55%` (`23ms`) | `< 4.5%` (`<= 15ms`) | `< 5.0%` (`<= 16.67ms`) |
| Memory (Combined PSS) | `491.6 MB` / `341.0 MB` | `250–285 MB` (`0 MB` drift) | `< 260 MB` stretch / `<= 300 MB` hard cap |
| Load Time (Cold Start) | `460 ms` / `521 ms` | `<= 900 ms` | `<= 1,200 ms` |
| Solver (`S_3`, `maxStates=800`) | `maxStates=250` | `<= 1.2 ms` P99 | `<= 2.0 ms` P99 |

## Migration Plan

1. Merge verified `f43f944` hot-path fixes (DPR `1.5×`, `AnimatedScoreValue`, no `drop-shadow`/`backdropFilter`, `MAX_TILE_SPRITES=96`).
2. Extract `useArenaDrag.ts` (`BoardCanvasHandle`), `OppMiniBoardCanvas.tsx`, `ArenaHud.tsx`, `ArenaTray.tsx`, `useVsMatchLoop.ts`.
3. Extract `useProfileStore.ts`, `useBootSequence.ts`, `useMultiplayerSync.ts`, `useHardwareBack.ts` from `App.tsx`.
4. Refactor `audio.ts` to lookahead scheduling, purge dead CSS/PNGs/`lucide-react`, and raise `pieces.ts` `maxStates -> 800` with `occupancy >= 0.45` guard + Vitest benchmark.
5. Re-run 15-minute `SM-A346E` (`low_power=0`) ADB soak test to confirm budgets.

**Rollback plan**: Each extraction lands on a discrete commit on `studio/phase-4`/`studio/phase-5`; any regression can be reverted cleanly via `git revert` without affecting `src/engine/` or save schemas.

## Validation Criteria

- [ ] `SM-A346E` (`low_power=0`) 5m Classic + 5m VS `dumpsys gfxinfo`: `< 5.0%` legacy 16ms jank, `P95 <= 16.67ms`, `Thermal Status: NONE/LIGHT`.
- [ ] `dumpsys meminfo` (`t=5m` vs `t=15m`): `<= 300 MB` combined PSS (target `< 260 MB`) with `<= 5 MB` variance (no Graphics leak).
- [ ] Vitest `pieces.ts` benchmark (`1,000` boards at `occupancy >= 0.45`, `maxStates = 800`): `P99 <= 2.0ms` and `S_3` unsolvable `<= 0.01%`.
- [ ] `pnpm run build`: compiled CSS `<= 130 KB`, `0` `lucide-react` imports, `0` `backdrop-filter: blur` / moving `.drag-overlay` `drop-shadow`.
- [ ] `PlayArena.tsx <= 600` lines and `App.tsx <= 550` lines; `pnpm test` (`139+` tests) green.

## GDD Requirements Addressed

| GDD Document | System | Requirement | How This ADR Satisfies It |
|-------------|--------|-------------|--------------------------|
| `design/gdd/core-puzzle-and-pieces.md` | Core Puzzle & Piece Generator | `PROP-08` `occupancy >= 0.45` guard & `maxStates -> 800`; smooth 60 FPS drag | Imperative `BoardCanvasHandle` drag + bounded `maxStates=800` (`<= 2ms` P99) |
| `design/gdd/vs-mmr-leagues.md` | 1v1 VS | Smooth opponent board updates without frame drops | `OppMiniBoardCanvas` `<canvas>` replaces 64 DOM `<div>` nodes + renders 7 emblems |
| `design/accessibility-requirements.md` | Accessibility | Colorblind emblems on `.mini-board`, reduced-motion/eco compliance | Canvas mini-board emblems + thermal-safe/eco CSS animation suppression |
| `design/ux/loading-entry-ux-spec.md` | Boot & Entry UX | Cold start `<= 1.2s`, zero blur, zero FOUT | `useBootSequence.ts` + CSS/PNG trimming + zero `backdrop-filter: blur` |

## Related

- [architecture.md](./architecture.md)
- [control-manifest.md](./control-manifest.md)
- [ADR-0002](./ADR-02-ws-auth-and-score-verification.md)
- [PHASE0_PERF_PROFILE.md](../PHASE0_PERF_PROFILE.md)
