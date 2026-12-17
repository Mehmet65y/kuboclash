# KuboClash — Phase 0 Performance Audit, Real-Device Profiling Protocol & Engine Decision Matrix

> **Role:** Phase 0 Performance & Engine Analyst  
> **Repository:** `C:\Users\Furka\.gemini\antigravity\scratch\kuboclash-repo` (branch `studio/phase-0`, `com.kuboclash.game` `v1.0.6` / `versionCode 8`)  
> **Date:** 2026-12-17  
> **Real-Device Android Profiling Status:** **NOT YET EXECUTED** (`adb devices` currently returns **0** attached devices)

> [!IMPORTANT]
> **Measurement Discipline:** Every file size, line count, test count, AAB breakdown, and code hotspot cited below was directly observed in the repository or via local CLI execution on 2026-12-17. **Real-device Android frame pacing (`dumpsys gfxinfo`), thermal throttling (`dumpsys thermalservice`), battery drain, and WebView flamegraphs (`chrome://inspect`) are NOT YET EXECUTED** because `adb devices` shows 0 connected physical phones. Projections for Unity `6000.7.0f1` (`C:\Projeler\kuboclash-unity`, which does not yet exist on disk) are engineering estimates rather than measured project builds.

---

## 1. Executive Summary

- **Codebase Modularity (Section 3 Item #10 Verified):** CSS and secondary screens/modals were partially split (`src/styles.css` into `src/styles/*.css` + `src/styles/mobile/*.css`, plus extracted screen/modal components), **while `src/ui/PlayArena.tsx` (`2,995` physical lines) and `src/ui/App.tsx` (`2,357` physical lines) remain large monoliths** containing 57 and 40 `useState` hooks respectively.
- **Stale Performance Documentation (`docs/PERFORMANCE.md`):** Written on 2026-12-02, `docs/PERFORMANCE.md` no longer matches current code on multiple fronts: compiled CSS grew `+137.6%` (`86.14 kB` → **`204.67 KB`**), test count grew (`29` → **`139` passing tests**), DPR caps diverged (`BoardCanvas.tsx` uses `1.5` while `drawBlock.ts` sprite cache still bakes at `2.0`), `SettingsModal.tsx:497` re-introduced `backdropFilter: 'blur(8px)'`, and `lucide-react` was re-imported in 3 UI files.
- **Top Code-Level Lag & Thermal Candidates:**
  1. **60 FPS Full-Arena React Reconciliation on Score Roll-Up (`PlayArena.tsx:1860-1903`) & Drag Cell Crossings (`PlayArena.tsx:1573-1578`)**, including un-memoized `PieceMini` / `BoardCanvas` and 64-node DOM `oppGrid.flatMap(...)` in VS mode.
  2. **Moving Gaussian Blur on Touch Drag (`src/styles/arena.css:1418-1423`)** (`filter: drop-shadow(0 20px 26px ...)` on `.drag-overlay.lifted`) plus `backdropFilter: 'blur(8px)'` (`SettingsModal.tsx:497`), animated `box-shadow` (`modals.css:1832-1843`), global `text-rendering: optimizeLegibility` (`base.css:45`), and un-suppressed `goldAuraBreath` at streak >= 15 (`arena.css:58`).
  3. **DPR 1.5 vs 2.0 Texture Mismatch (`BoardCanvas.tsx:349` vs `drawBlock.ts:617`)** and per-frame `createLinearGradient` allocations inside `BoardVfxEngine.renderOverlay()` (`vfx.ts:940-1333`), plus constant 60 FPS wake during FTUE Step 1 ghost preview (`BoardCanvas.tsx:302`).
  4. **Uncapped Procedural Web Audio Music Graph Allocation (`audio.ts:660-949`)**: fresh `OscillatorNode` / `GainNode` / `BiquadFilterNode` nodes allocated every `230–234 ms` via main-thread `setInterval` without node pooling or music voice caps.
- **Decision Readiness:** Do **not** lock a 6–10+ week Unity `6000.7.0f1` rewrite solely from static inspection. Run the **15-minute physical mid-tier Android ADB + `chrome://inspect` protocol** (Section 4) first, and optionally test a quick Option B hot-path fix if needed, since KuboClash's current AAB is compact (**`10.65 MB`**) and its core gameplay (`8×8` grid, `<= 48` particles) sits well within Canvas 2D's capabilities once React re-renders and CSS GPU blur/filter bottlenecks are removed.

---

## 2. Section 3 Item #10 Verification & `docs/PERFORMANCE.md` Audit

### 2.1 Exact Line Counts & Codebase Footprint (Observed 2026-12-17)

> Note: Two line-counting conventions appear in prior project docs: **physical lines** (`System.IO.File.ReadAllLines().Length`, matching 1-indexed editor line numbers) and **non-empty lines** (`Get-Content | Measure-Object -Line`). Both are reported below for transparency.

| Target / File Group | Physical Lines | Non-Empty Lines | File Size | Status / Notes |
|---|---:|---:|---:|---|
| `src/ui/PlayArena.tsx` | **2,995** | 2,818 | 114.46 KB | Monolithic arena (`57 useState`, `18 useEffect`, `50 useRef`, `3 useMemo`, `12 useCallback`) |
| `src/ui/App.tsx` | **2,357** | 2,248 | 84.25 KB | Monolithic shell (`40 useState`, `21 useEffect`, `9 useRef`, `1 useMemo`, `1 useCallback`) |
| `src/styles/home.css` | **3,760** | 3,379 | 85.60 KB | Largest stylesheet; imported via `src/styles.css` |
| `src/styles/modals.css` | **2,305** | 2,053 | 53.29 KB | Modal & wheel styles; imported via `src/styles.css` |
| `src/styles/mobile/screens.css` | **2,005** | 1,742 | 39.51 KB | Mobile overrides; imported in `src/main.tsx` |
| `src/styles/arena.css` | **1,458** | 1,296 | 34.93 KB | Arena & drag overlay styles; imported via `src/styles.css` |
| `src/styles/base.css` | **577** | 512 | 16.10 KB | Global reset, tokens, ambient dots; imported via `src/styles.css` |
| `src/styles/mobile/shell.css` | **518** | 455 | 13.91 KB | `@font-face` (`Baloo 2` / `Nunito`) + safe-area shell overrides |
| `src/styles/mobile/arena.css` | **464** | 391 | 9.98 KB | Mobile viewport board sizing & compact HUD overrides |
| `src/styles.css` | **5** | 5 | 0.21 KB | Entry barrel importing the 4 base/domain CSS files |
| **Subtotal (`src/styles.css` + `src/styles/**/*.css`)** | **11,092** | **9,833** | **253.53 KB** | Compiled single CSS chunk in `dist/`: **`204.67 KB`** (`index-C3IfH487.css`) |
| `src/design/stylePreview.css` *(optional dev preview)* | **668** | 588 | 17.34 KB | Only for `?preview=style` (`StylePreviewScene.tsx`) |
| **Total All `src/**/*.css`** | **11,760** | **10,421** | **270.87 KB** | Matches `10,421` non-empty figure cited in `AUDIT_UX.md` & `BACKLOG.md` |

**Verification of Partial Split Claim:**
- **Confirmed:** CSS was split out of a single `src/styles.css` into 4 domain stylesheets (`base.css`, `home.css`, `arena.css`, `modals.css`) plus 3 mobile override sheets (`mobile/shell.css`, `mobile/arena.css`, `mobile/screens.css`). Several UI screens and modals were extracted (`HomeScreen.tsx` 381 lines, `ShopScreen.tsx` 1,120 lines, `LeaderboardScreen.tsx` 1,116 lines, `VsLobbyScreen.tsx` 702 lines, `SettingsModal.tsx` 724 lines, `ProfileModal.tsx` 695 lines, `ClubModal.tsx` 652 lines, `PlayArenaEndModal.tsx` 547 lines, `useBillingFlow.ts` 503 lines).
- **Confirmed:** `src/ui/App.tsx` (**2,357** physical lines) and `src/ui/PlayArena.tsx` (**2,995** physical lines) remain large monoliths.
- **Additional Render Module Sizes:** `src/render/vfx.ts` (1,367 lines), `src/render/audio.ts` (1,289 lines), `src/render/drawBlock.ts` (909 lines), `src/render/BoardCanvas.tsx` (740 lines), `src/render/ThemePreviewBoard.tsx` (93 lines), `src/render/PieceMini.tsx` (79 lines), plus `src/ui/GameIcons.tsx` (2,188 lines).

**Observed Repository, Test, Bundle & AAB Metrics:**
- **`src/` TypeScript/TSX Files:** **93** total (`73` production files, `20` test files; `40,209` physical lines across `ui/` `28` files / `18,306` lines, `systems/` `49` files / `14,384` lines, `render/` `7` files / `4,579` lines, `engine/` `6` files / `1,700` lines, `design/` `2` files / `1,220` lines, `main.tsx` `20` lines). Plus `9` files in `server/` (`3` test files) and `5` files in `tools/`.
- **Test Suite (`pnpm.cmd test` → `vitest run`):** **23 test files / 139 tests passed** (`0` failures, `6.10s` run time).
- **Web Build (`dist/`, 89 files, `2.94 MB` total):**
  - `index-BQEV-QS4.js`: `309.11 KB`
  - `react-vendor-7KdbAj7X.js`: `217.98 KB`
  - `index-C3IfH487.css`: `204.67 KB`
  - `PlayArena-Y9lugZv3.js`: `104.38 KB` (lazy-loaded)
  - `locales-DcflEc7H.js`: `79.65 KB` (manualChunk)
  - `capacitor-vendor-uiMloLJC.js`: `11.92 KB` (manualChunk)
  - Other lazy screens/modals/shared chunks: `LeaderboardScreen` `27.72 KB`, `ShopScreen` `23.39 KB`, `SettingsModal` `18.50 KB`, `ProfileModal` `16.03 KB`, `VsLobbyScreen` `15.83 KB`, `drawBlock` `13.75 KB`, `ClubModal` `13.03 KB`, etc.
- **Public Media Assets (`public/`):** `.webp` (`26` files, `991.07 KB`), `.png` (`4` files in `public/icons/`, `575.95 KB`), `.woff2` (`18` files, `295.71 KB`), `.svg` (`8` files, `22.71 KB`).
- **Release Android App Bundle (`android/app/build/outputs/bundle/release/app-release.aab`, built 2026-12-15):** **`11,165,083` bytes (`10.65 MB`)**:
  - `base/dex` (2 files): `8.215 MB` uncompressed / **`3.353 MB`** compressed
  - `base/lib` (4 files): `5.241 MB` uncompressed / **`2.368 MB`** compressed
  - `BUNDLE-METADATA/com.android.tools.build.obfuscation` (1 file): `19.191 MB` uncompressed / **`2.000 MB`** compressed *(stripped by Play Store before user download)*
  - `base/assets` (118 files): `2.835 MB` uncompressed / **`1.964 MB`** compressed
  - `base/res` (414 files): `0.552 MB` uncompressed / **`0.336 MB`** compressed
  - `base/root` + `resources.pb` + `META-INF` + manifest/metadata: `~0.49 MB` compressed

### 2.2 Verification of `docs/PERFORMANCE.md` Claims vs Current Code

| Claim in `docs/PERFORMANCE.md` (2026-12-02) | Observed Current Code Reality (2026-12-17) | Verdict |
|---|---|---|
| Static board cached into `boardBaseCanvas` offscreen bitmap (`1` `drawImage()`/frame) | Present in `BoardCanvas.tsx:62-162, 390-401` (`cssSize:dpr:themeId` key, bitmap zeroing on invalidate/unmount). | **ACCURATE** |
| Smart Idle-Sleep `rAF` stops loop when no drag/VFX/squash/bomb mode | Present in `BoardCanvas.tsx:297-328, 635-640`. *Caveat:* FTUE Step 1 ghost (`ftueGhost`) sets `hoverPiece`/`hoverCoord`, locking 60 FPS while idle (`BoardCanvas.tsx:302`). | **MOSTLY ACCURATE** |
| Passive pulse throttled to **30 FPS (`32ms`)** including `streak >= 3` edge pulse | `BoardCanvas.tsx:164-182, 330-334` now checks only `galaxy` / `bomb` / `prism` tiles (not `streak >= 3`) and throttles to **`84ms` (`~12 FPS`)**. | **STALE / DIVERGED** |
| Zero-alloc bitmask (`clearRowMask`/`clearColMask`) & fast path skipping `ctx.save/restore` | Bitmask present (`BoardCanvas.tsx:422-431`); fast path present (`drawBlock.ts:681-684`). *Caveat:* Ghost preview (`alpha=0.5`), clear-wave shrinking tiles, and `ice`/`bomb`/`prism`/`galaxy` skip fast path. | **MOSTLY ACCURATE** |
| DPR upper cap **`dpr <= 2`** in `BoardCanvas.tsx`, `drawBlock.ts`, `PieceMini.tsx`, `ThemePreviewBoard.tsx` | `BoardCanvas.tsx:349` uses **`1.5`**, whereas `drawBlock.ts:617`, `PieceMini.tsx:46`, and `ThemePreviewBoard.tsx:31` still use **`2.0`** (cross-DPR mismatch). | **STALE / DIVERGED** |
| LRU sprite cache (`MAX_TILE_SPRITES = 256`) with `width=0; height=0` eviction | Present in `drawBlock.ts:195-204, 614-653`. | **ACCURATE** |
| Zero `shadowBlur` in Canvas VFX + `compactInPlace()` in-place arrays | Zero `shadowBlur` anywhere in `src/`; `compactInPlace()` used in `vfx.ts:236-246`. *Caveat:* `createLinearGradient` and `new Set()` remain inside VFX loops/triggers. | **ACCURATE (WITH CAVEATS)** |
| `VFX_BUDGET_TOKENS` (`maxParticles: 136`, `maxPopupCount: 4`, `particlesPerClearedCell: 5`) | `tokens.ts:368-377` was tightened to **`48` / `2` / `3`**, and `vfx.ts:27-52` dynamically scales down (`medium: 32/2`, `low: 20/1`). | **STALE** |
| Zero `backdrop-filter: blur` & GPU-composited CSS in `src/styles.css` | `SettingsModal.tsx:497` re-added `backdropFilter: 'blur(8px)'`. `.drag-overlay` uses `translate3d` (`PlayArena.tsx:1570`) + `will-change: transform`, **but `arena.css:1418,1423` adds `filter: drop-shadow(0 20px 26px ...)`**. Selectors moved from `src/styles.css` to `src/styles/*.css`. | **PARTIALLY VIOLATED** |
| `index-*.css` `86.14 kB`; `index-*.js` `314.61 kB`; `react-vendor` `223.22 kB`; `capacitor-vendor` `12.33 kB` | CSS grew `+137.6%` to **`204.67 KB`** (`index-C3IfH487.css`). JS chunks now include **`locales-DcflEc7H.js` (`79.65 KB`)** + lazy modals/screens; `index` is `309.11 KB`, `react-vendor` `217.98 KB`, `capacitor-vendor` `11.92 KB`. | **STALE** |
| `vitest run`: **5 test files / 29 tests** | Current suite: **23 test files / 139 tests passed**. | **STALE** |
| Zero `lucide-react` imports (`STATE.md` / `QA_REPORT.md` claim) | Re-introduced in `App.tsx:3`, `PlayArena.tsx:4`, and `SettingsModal.tsx:2-17` (14 icons). | **REGRESSED** |

---

## 3. Root-Cause Candidates for Mobile Lag & Thermal Throttling

All candidates below are derived from static inspection of the current `studio/phase-0` codebase. Runtime confirmation on target Android hardware is pending Section 4.

### 3.1 React State, Re-Render & Serialization Churn (`PlayArena.tsx` & `App.tsx`)

1. **60 FPS Full-Arena Reconciliation on Score Roll-Up (`PlayArena.tsx:1860-1903`):**
   - Every score increase launches a `requestAnimationFrame` loop (`step`, lines 1884-1898) calling `setDisplayScore(nextVal)` on **every frame for 240–320 ms**.
   - Because `displayScore` is state at the top of the 2,995-line `PlayArena` component (line 211), every tick re-renders the entire `PlayArena` tree—including `BoardCanvas` (not `React.memo`), 3 tray `PieceMini` components (not `React.memo`, each passing a new inline `style={{ display: 'block', pointerEvents: 'none' }}` in `PieceMini.tsx:78`), `PlayArenaEndModal` (not `React.memo`), and in VS mode all 64 `<div className="mini-cell">` elements (`oppGrid.flatMap(...)` at `PlayArena.tsx:2249-2261`).
   - This 15–20 frame React reconciliation storm fires **at the exact same instant** that `BoardCanvas` and `BoardVfxEngine` run line-clear flashes, wave contractions, particle bursts, Web Audio 8-voice arpeggios, and Capacitor haptic IPC. *(Notably, `StudioUI.tsx:58-95` already defines an isolated `AnimatedScore` leaf component, yet `PlayArena.tsx` drives `displayScore` from root state instead.)*

2. **Grid-Crossing Drag Re-Renders (`PlayArena.tsx:1573-1578, 1634-1693`):**
   - Drag position itself mutates `dragOverlayRef.current.style.transform` directly (avoiding React updates per pixel), **but** whenever the pointer crosses a grid cell (`hoverCoord` changes), `setHoverCoord(nextCoord)` re-renders all 2,995 lines of `PlayArena`, recomputes `clearPreview` (`useMemo`, line 1086), triggers `BoardCanvas`'s prop `useEffect` (`BoardCanvas.tsx:229`), and invokes `sound.playSnapTick()` + `haptics.selectionTick()` (spawning 2 Web Audio nodes + a native Capacitor bridge call).
   - At drag start (`setDrag` + `setHoverCoord`), `boardCellEstimate` (`PlayArena.tsx:1772-1776`) reads `boardRef.current?.clientWidth` inside `useMemo` during render, risking forced synchronous layout if paired with pending style invalidation.

3. **VS Mode Opponent DOM Churn (`PlayArena.tsx:925-946, 2244-2262`):**
   - Every bot move (`vsOpponent.moveIntervalMs`) or WebSocket `vs:opponent_progress` event updates `oppScore` and `oppGrid`, re-rendering `PlayArena` and diffing 64 DOM `<div>` cells with inline `style` objects in `.mini-board`. `syncVsRemaining` also runs every `500 ms` (`setInterval` at line 775), triggering a full `PlayArena` render once per second as the timer counts down.

4. **Root `App.tsx` State Coupling & Synchronous `localStorage` Writes (`App.tsx:341-669` & `economy.ts:531-537`):**
   - `MainGameApp` holds **40 `useState` hooks**. Any `profile` update (e.g., consuming an ability mid-run, earning a gold cube bonus in `PlayArena.tsx:1259`, completing tutorial, finishing a round) synchronously runs `localStorage.setItem(STORAGE_KEY, JSON.stringify(profile))` via `useEffect([profile])` (`App.tsx:665-669`), re-renders `App.tsx` (2,357 lines), recreates ~20 inline arrow callbacks passed to `PlayArena` (`App.tsx:1909-1980`), and triggers `BoardCanvas` prop churn.
   - On the Home screen, `HomeScreen.tsx:80-85` runs a `1,000 ms` `setInterval` calling `setCountdown(...)`, re-rendering `HomeScreen` (381 lines + 12+ icon trees) every second even when completely idle.

### 3.2 Canvas 2D DPI, Compositing & VFX Allocations (`BoardCanvas.tsx`, `drawBlock.ts`, `vfx.ts`, `PieceMini.tsx`)

1. **DPR 1.5 vs 2.0 Mismatch (`BoardCanvas.tsx:349` vs `drawBlock.ts:617`):**
   - `BoardCanvas.tsx:349` caps the board canvas at `Math.min(window.devicePixelRatio || 1, 1.5)`, while `drawBlock.ts:617` bakes cached tile sprites (`tileSpriteCache`, `MAX_TILE_SPRITES = 256`) at `Math.min(window.devicePixelRatio || 1, 2)` (same `<= 2` in `PieceMini.tsx:46` and `ThemePreviewBoard.tsx:31`).
   - On common Android phones (`dpr >= 2.0`), offscreen tile sprites occupy `1.78×` more pixel area than the `1.5×` board canvas and must be bilinearly downsampled on every `ctx.drawImage(sprite, ...)` call.

2. **Fast-Path Fallbacks During Ghost Preview, Clears & Special Tiles (`drawBlock.ts:681-712`):**
   - Normal settled tiles take the fast `ctx.drawImage` path (`drawBlock.ts:681`). However, the dragged ghost preview (`BoardCanvas.tsx:564`: `alpha = 0.5`), every cell contracting in the clear wave (`vfx.ts:919`: `scale !== 1`), and `iceHp > 1` / `bomb` / `prism` / `galaxy` tiles fall off the fast path into `ctx.save()/ctx.restore()` plus per-frame vector paths/gradients (`frostGrad` `createLinearGradient` on every frozen tile at `drawBlock.ts:735`).

3. **Per-Frame `CanvasGradient` & String Allocations (`vfx.ts` & `BoardCanvas.tsx`):**
   - `BoardVfxEngine.renderOverlay()` allocates new `ctx.createLinearGradient(...)` objects inside per-frame loops: line sweeps (`vfx.ts:940, 957`), starburst flare rays (`vfx.ts:997` — up to `16` gradients per frame per flare!), and floating callouts (`vfx.ts:1329`).
   - Per-frame `rgba(..., ${...toFixed(2)})` string formatting occurs in `BoardCanvas.tsx:521, 613`, `drawBlock.ts:721, 792, 861, 886`, and `vfx.ts:868, 870, 906`.
   - `BoardVfxEngine.trigger()` and `BoardCanvas.tsx:264` still allocate `new Set(event.clearedCoords.map(...))` with `${r},${c}` string keys on each placement.

4. **FTUE Idle 60 FPS Lock (`PlayArena.tsx:1124-1145, 2381` & `BoardCanvas.tsx:302`):**
   - When `ftueHintVisible` becomes `true` (2s into first run), `ftueGhost` passes non-null `hoverPiece` and `hoverCoord` into `BoardCanvas`, forcing `needsHighFreqAnimation()` to return `true` continuously at 60 FPS until the player interacts or skips.

### 3.3 CSS Filters, Shadows, Animations & Bloat (`11,092` CSS Lines / `204.67 KB`)

1. **Moving Gaussian Drop-Shadow on Drag Overlay (`src/styles/arena.css:1411-1424`):**
   - `.drag-overlay` and `.drag-overlay.lifted` combine `will-change: transform` with **`filter: drop-shadow(0 16px 24px rgba(7, 13, 34, 0.56))`** and **`filter: drop-shadow(0 20px 26px rgba(7, 13, 34, 0.62))`**.
   - On tile-based mobile GPUs (Adreno/Mali inside Chromium Skia), a large-radius `drop-shadow` filter on a continuously translating layer forces an offscreen Gaussian blur pass every frame during drag, directly driving frame-time spikes and GPU heat.

2. **Live `backdropFilter: 'blur(8px)'` Regression (`SettingsModal.tsx:497`):**
   - The reset confirmation overlay re-introduces `backdropFilter: 'blur(8px)'` over an already-open gradient modal (`SettingsModal.tsx:130-145`), triggering expensive full-screen framebuffer readback and blur shaders on Android WebView (violating `ART_BIBLE.md` / `PERFORMANCE.md`). *(Only disabled when `[data-graphics="eco"]` sets `backdrop-filter: none !important` on `.modal-backdrop` at `base.css:59-61`.)*

3. **Un-Suppressed Infinite Animations & Animated `box-shadow`:**
   - Despite the `modals.css:2153-2161` thermal-safe block, several `infinite` animations remain active in normal (`high` graphics) mode:
     - `.arena-phase-atmosphere.phase-5` (`arena.css:58`): `goldAuraBreath` continuously scales/fades a full-viewport multi-radial gradient at streak >= 15 (the thermal-safe override at `modals.css:2156` targets `.gold-aura`, missing `.arena-phase-atmosphere.phase-5`).
     - `.btn-shine-sweep::after` (`arena.css:1012`, `home.css:1843`): `btnHeroSweep` runs continuously unless `data-graphics="eco"` is active (`modals.css:2155` only disables `.btn-play-hero::after`).
     - `.luxury-wheel-led` (`modals.css:1825-1843`): animates `box-shadow` inside `@keyframes luxuryWheelLedPulse` (`infinite alternate`), forcing main-thread paint/rasterization on every frame while the Lucky Wheel modal is open.
     - `.tutorial-floating-hand` (`home.css:2123`), `.room-radar-dot::after` (`home.css:3320`), `RewardRevealModal` (`modals.css:1051,1065,1080`), and VS matchmaking radar (`modals.css:1200,1519,1543,1588`).

4. **Heavy Paint / Text-Shaping & Dead CSS Overhead:**
   - Compiled CSS (`204.67 KB`, `11,092` lines across `src/styles*.css`) contains **`323` `box-shadow` rules**, **`46` `text-shadow` rules** (many 5-stop stroke shadows), **`19` CSS `filter:` rules** (plus inline `filter: drop-shadow` on `575.95 KB` of `.png` icons in `GameIcons.tsx:100`), and **`57` `@keyframes`** blocks.
   - `src/styles/base.css:45` sets **`text-rendering: optimizeLegibility`** globally on `html, body, #root`, disabling fast glyph layout in Chromium during 60 FPS score ticks and timer updates.
   - Dead/orphaned CSS: `App.tsx:1548-1563` renders 14 `<span className="ambient-dot">` elements with inline `animationDelay`, yet none of `fallSnow`, `riseEmber`, `riseBubble`, or `floatSparkle` (`base.css:250-274`) are bound to any selector, leaving 14 static DOM nodes composited over the game background; `AUDIT_UX.md` also flagged dead selectors across `home.css`/`modals.css`.

### 3.4 Procedural Web Audio Polyphony & Lifecycle (`src/render/audio.ts` — 1,289 Lines)

- **100% Procedural Graph Churn (`audio.ts:660-949`):** Zero pre-rendered `.ogg`/`.mp3` files exist. Every 8th-note in `tickMusic()` (`230 ms` calm / `234 ms` versus) allocates and destroys fresh `OscillatorNode`, `GainNode`, `BiquadFilterNode`, and `AudioBufferSourceNode` instances (`playMusicPad` allocates **12 nodes** per bar start; `playMusicPluck` 4; `playMusicBass` 3; `playMusicPerc` 2–3).
- **Uncapped Music Polyphony vs SFX Timer Churn:** `MAX_SFX_VOICES = 16` (`audio.ts:266`) caps SFX voices while allocating a `window.setTimeout` fallback timer per voice (`audio.ts:544`), whereas music voices have **no polyphony cap**. During lag/catch-up ticks or rapid clears (`playClear` spawns up to 8 voices + `duckMusic()` + `playSnapTick()` up to 25 Hz during drag), Web Audio thread mixing and JS timer churn spike simultaneously.
- **Main-Thread `setInterval` Jitter:** Scheduling music via `window.setInterval` (`audio.ts:403, 623`) instead of `AudioContext.currentTime` lookahead ties BGM cadence to React main-thread stalls.

### 3.5 Capacitor 8 WebView GPU Rasterization & Startup Overhead

- **Chromium Multi-Process Pipeline:** Capacitor 8 (`androidx.webkit:1.14.0`, `AndroidManifest.xml`) executes JS/React/Canvas 2D in the WebView renderer main thread, serializing `SkCanvas` command buffers to the GPU raster/Skia thread and Android `SurfaceFlinger`. Compared to native OpenGL/Vulkan, this adds higher baseline RAM (~120–220 MB WebView + Chromium runtime) and extra compositor latency whenever full-viewport layers (`phone-shell.in-game` `.webp` background + scrim + `.arena-phase-atmosphere` + `BoardCanvas` + Portal `.drag-overlay` with `drop-shadow`) overlap.
- **Startup & Idle Image Decode:** Cold start loads HTML/JS/CSS (`2.94 MB` in `dist/`), initializes `AudioContext` on first gesture, synchronously parses `localStorage` profile (`economy.ts:417`), runs `initializeAdMobAndConsent()` (`App.tsx:472`), eagerly decodes the active theme `.webp` (`62–94 KB`), and sequentially pre-decodes 8–13 theme thumbnails during idle callbacks (`themes.ts:944-973`).

---

## 4. Real-Device Android ADB Profiling Protocol (Pre-Decision Gate)

> **Execution Status:** **NOT YET EXECUTED** (`C:\Users\Furka\AppData\Local\Android\Sdk\platform-tools\adb.exe devices` returned `0` devices on 2026-12-17). Execute this protocol on a physical mid-tier Android device **before** locking an engine rewrite decision.

### 4.1 Test Rig & Pre-Conditions

- **Target Hardware:** Mid-tier Android 11–14 phone (e.g., Snapdragon 680/732G or MediaTek Helio G85/G99, 4–6 GB RAM, 60 Hz or 90/120 Hz display). Record device model, SoC, Android OS, and WebView provider version:
  ```powershell
  $adb = "$env:LOCALAPPDATA\Android\Sdk\platform-tools\adb.exe"
  & $adb shell getprop ro.product.model
  & $adb shell getprop ro.board.platform
  & $adb shell getprop ro.build.version.release
  & $adb shell dumpsys package com.google.android.webview | Select-String "versionName"
  ```
- **Environment Controls:** Unplug charger after initial setup (or note USB charging heat), screen brightness fixed at 50%, ambient room temperature ~22–25°C, 5-minute cool-down before Run 1.
- **Build Variants:**
  - Use **Release AAB** (converted via `bundletool` to signed universal/device APK) for accurate cold-start, `gfxinfo`, and thermal numbers.
  - Use **Debug/WebView-debuggable build** only for `chrome://inspect` flamegraph capture (never use debug builds for final AAB/startup benchmarks).

### 4.2 Standardized 15-Minute Stress & Soak Scenario

1. **Cold Start (5 trials):** Force-stop app, clear caches if testing first boot, launch `MainActivity` and record `TotalTime`/`WaitTime`.
2. **Home Idle Baseline (2 min):** Leave on `HomeScreen` (measures `setInterval` 1s countdown + WebView idle power).
3. **Classic Gameplay Stress (5 min):** Continuous rapid drag-and-drop across all 64 cells, forcing frequent `hoverCoord` crossings, multi-line clears (`combo >= 3`), `gold` fever / `phase-5`, and `bomb`/`prism` VFX + Web Audio music (`calm` mode).
4. **1v1 VS Mode Stress (5 min):** Play VS match against bot/live player (measures `oppGrid` 64-cell DOM updates + `mini-board` + `versus` BGM + 500ms timer).
5. **Heavy Modal & CSS Stress (3 min):** Scroll `ShopScreen`, spin `LuckyWheelModal` (`luxuryWheelLedPulse`), open `SettingsModal` → Reset Confirmation (`backdropFilter: blur(8px)`).

### 4.3 Exact ADB & Chrome DevTools Capture Commands

#### A. Cold Start & Frame Pacing (`dumpsys gfxinfo`)
```powershell
$adb = "$env:LOCALAPPDATA\Android\Sdk\platform-tools\adb.exe"
$pkg = "com.kuboclash.game"

# 1. Cold start timing (repeat 5x)
& $adb shell am force-stop $pkg
& $adb shell am start -W -n "$pkg/.MainActivity"

# 2. Reset gfxinfo counters before a specific scenario (e.g. 5-min Classic drag/clear)
& $adb shell dumpsys gfxinfo $pkg reset

# 3. After completing scenario, dump frame percentiles & jank breakdown
& $adb shell dumpsys gfxinfo $pkg framestats > gfxinfo_classic.txt
```
**Extract from `gfxinfo_*.txt`:** `Total frames rendered`, `Janky frames (%)`, `50th / 90th / 95th / 99th percentile`, `Number Missed Vsync`, `Number High input latency`, `Number Slow UI thread`, `Number Slow bitmap uploads`, `Number Slow issue draw commands`. *(Note: Android WebView renders inside a Chromium GPU surface, so `gfxinfo` captures top-level Surface/View frame pacing; pair with `chrome://inspect` below to isolate JS vs Canvas vs Skia inside WebView.)*

#### B. CPU, Thermal Throttling & Battery Telemetry
```powershell
# Reset battery stats before 15-min soak
& $adb shell dumpsys batterystats --reset

# Poll thermal state & CPU frequencies before, at 5m, 10m, 15m
& $adb shell dumpsys thermalservice
& $adb shell "cat /sys/class/thermal/thermal_zone*/type"
& $adb shell "cat /sys/class/thermal/thermal_zone*/temp"
& $adb shell "cat /sys/devices/system/cpu/cpu*/cpufreq/scaling_cur_freq"

# Dump battery & wake metrics after 15-min soak
& $adb shell dumpsys batterystats $pkg > batterystats_15m.txt
```

#### C. Memory Footprint & Leak Check (`0m / 5m / 10m / 15m`)
```powershell
# Capture Java/Native/Graphics/WebView PSS across soak checkpoints
& $adb shell dumpsys meminfo $pkg > meminfo_t0.txt
& $adb shell ps -A | Select-String "kuboclash|webview"
# If WebView sandboxed renderer PID differs, also run: & $adb shell dumpsys meminfo <renderer_pid>
```

#### D. Chrome DevTools (`chrome://inspect`) Flamegraph & Layer Audit
1. Enable USB debugging, open `chrome://inspect/#devices` on desktop Chrome, click **Inspect** on `com.kuboclash.game` WebView.
2. Open **Performance** tab → enable **Screenshots** and **Memory** → record 15–20s during:
   - Continuous finger drag over board (check `PointerMove` → `setHoverCoord` → React `Commit` vs `BoardCanvas` `render()` vs `Composite Layers` / `Paint`).
   - 2–4 line clear + score roll-up (verify `step()` `setDisplayScore` frame spikes overlapping `BoardVfxEngine.renderOverlay()`).
   - `SettingsModal` reset confirmation (confirm GPU `BackdropBlur` spike).
3. Open **Rendering** drawer → enable **Paint flashing** & **Layer borders** to verify whether `.drag-overlay` (`filter: drop-shadow`) or `.luxury-wheel-led` (`box-shadow` keyframes) trigger continuous repaint rects.

### 4.4 Proposed Decision Gate Thresholds *(Recommended to Technical Director)*

- **Proceed with Option B (Stay on React + Canvas 2D + Capacitor 8)** if, after real-device profiling (and/or a 1–2 day hot-path spike fixing `setDisplayScore`, `.drag-overlay` `drop-shadow`, `backdropFilter`, and DPR mismatch), the mid-tier phone meets:
  - `Janky frames < 5%` (`P95 <= 16.67 ms`) during sustained drag + multi-line clears
  - Thermal status stays `NONE` or `LIGHT` after 15 minutes (`<= +6°C` battery/skin delta, no sustained big-core throttling)
  - WebView + App total PSS `< 260 MB` with zero upward drift between `t=5m` and `t=15m`
  - Cold start `TotalTime <= 2.2s`
- **Escalate to Option A (Unity `6000.7.0f1`)** only if physical ADB testing proves mid-tier Chromium WebView GPU/compositor overhead still drops frames or causes `MODERATE/SEVERE` thermal throttling even after removing React score-rollup and CSS filter bottlenecks, **or** if product roadmap requires heavy 3D/shader gameplay beyond 2D board puzzles.

### 4.5 Executed Real-Device Telemetry (2026-12-17 — Samsung Galaxy A34 `SM-A346E`)

> **Measured Build:** Play Store closed-test build **`com.kuboclash.game` `v1.0.5` (`versionCode=7`)**, wireless ADB (`192.168.1.46:46077`, no USB charging heat). Note: device ran with **Android Power Saver ON** (`power-save-on`, CPU frequencies `1053 MHz` / `1430 MHz`), and `v1.0.5` predates `overhaul/v2` changes; release build blocks `chrome://inspect` flamegraphs.

| Metric / Probe | T0 Baseline (Idle Post-Launch) | Post-Play (~30 min Screen-On Session) | Section 4.4 Gate Check |
|---|---:|---:|---|
| **Device / SoC / WebView** | `SM-A346E`, `mt6877`, Android `16` (SDK `36`), `1080×2340` @ `450 dpi`, WebView `159.0.8154.58` | Same | Mid-tier reference device |
| **Cold Start (`am start -W`, 3 trials)** | `465 ms`, `535 ms`, `379 ms` (**avg `460 ms`**; `WaitTime` `421–550 ms`) | — | **PASS** (`<= 2.2s`) |
| **Frame Pacing (`dumpsys gfxinfo`)** | Reset at T0 | `12,492` frames: modern jank **`1` (`0.01%`)**, **legacy 16ms jank `3,322` (`26.59%`)**, P50 **`19 ms`**, P90 `25 ms`, P95 **`34 ms`**, P99 `69 ms`; GPU P50 `5 ms`, P95 `10 ms`, P99 `12 ms`; `Missed Vsync: 0`, `Slow UI: 0`, `High input latency: 24,982` | **MIXED / CONCERN** (GPU fast `<= 10 ms` P95, but CPU/WebView 16ms legacy P50=`19 ms` & P95=`34 ms` exceed `< 5%` under `power-save-on`) |
| **Thermal Status (`thermalservice`)** | `Thermal Status: 0` (`NONE`) | **`Thermal Status: 0` (`NONE`)** — zero throttling | **PASS** (`NONE`) |
| **Temperatures (`AP / BAT / SKIN`)** | `AP: 30.5°C` · `BAT: 23.7°C` · `SKIN: 30.7°C` | `AP: 29.7°C` · `BAT: 23.5°C` (`-0.2°C`) · `SKIN: 32.9°C` (`+2.2°C`) | **PASS** (`<= +6°C`, zero overheating) |
| **Battery Drain (`batterystats`)** | `38%` (`AC/USB: false`) | `34%` (`-4%`, **`78.6 mAh`** across `30m 03s` screen-on, `power-save-on`) | **PASS** (`~157 mAh/hr` modest drain) |
| **Memory (`dumpsys meminfo`)** | Main PSS **`227,768 KB` (`222.4 MB`)** (`Graphics: 98.3 MB`) + WebView renderer RSS `165.7 MB` | Main PSS **`272,433 KB` (`266.0 MB`)** (`Graphics: 133.3 MB`, `+35.0 MB`) + WebView renderer (`PID 15207`) PSS **`110,971 KB` (`108.4 MB`)** = **`~374.4 MB` combined PSS** | **FAIL / OVER BUDGET** (`374.4 MB` combined PSS vs `< 260 MB` target; `+35.0 MB` Graphics growth) |

**Engineering Interpretation:**
- While Power Saver (`power-save-on`) masked device heat, **normal-power verification (`low_power=0`) revealed the exact root symptoms reported by beta testers**:

#### Normal-Power Verification (`low_power=0`, CPU `2.0 / 2.6 GHz`, 1-Min Classic Play)
- **`dumpsys gfxinfo` (`7,294` frames):** Modern jank `4` (`0.05%`), **legacy 16ms jank `2,884` (`39.54%`)**, **P50 `20 ms`**, P90 `34 ms`, **P95 `36 ms`**, P99 `40 ms`, `High input latency: 14,577`. Meanwhile **GPU percentiles were `5 / 6 / 7 / 8 ms`** — confirming GPU shader/raster load is light and the bottleneck is CPU/WebView pipeline latency + React/CSS main-thread churn.
- **Memory (`dumpsys meminfo`):** Main `com.kuboclash.game` PSS jumped to **`366,003 KB` (`357.4 MB`)** driven by **`Graphics: 226,759 KB` (`221.4 MB`)** (`98.3 MB -> 133.3 MB -> 221.4 MB` steady growth), plus WebView sandboxed renderer (`PID 15207`) **`137,401 KB` (`134.2 MB`)** = **`~491.6 MB` combined PSS** (nearly 2× the `< 260 MB` gate).
- **Thermal Slope (`~5 min` delta at `low_power=0`):** `Thermal Status: 0`, `BAT: 23.7°C`, **but `AP` climbed `+4.5°C` (`29.7°C -> 34.2°C`)** and **`SKIN` reached `35.7°C` (`+2.8°C`, `+5.0°C` above T0 `30.7°C`)**, CPU/PA reached `33.1°C / 33.6°C`.
- **Gate Verdict Across Both Runs:** `v1.0.5` passes Cold Start (`460 ms`), **fails** Legacy 16ms Frame Pacing (`P50 20 ms / P95 36 ms`, `39.54% >16ms`) and **fails** Memory (`~491.6 MB` combined PSS, `+123 MB` Graphics growth), with rapid short-burst `AP` warming under `low_power=0`.

#### Post-Spike Verification (`studio/perf-spike` @ `f43f944`, `com.kuboclash.game.spike`, `low_power=0`, 1-Min Classic Play)
After isolating `AnimatedScoreValue`, removing `.drag-overlay` Gaussian `drop-shadow` & `SettingsModal` `backdropFilter` & global `optimizeLegibility`, unifying `1.5x` DPR (`MAX_TILE_SPRITES = 96`), memoizing `BoardCanvas`/`PieceMini`, stopping stationary-hover 60 FPS loops, and removing per-frame `vfx.ts` flare gradients:

| Metric (`SM-A346E`, `low_power=0`) | `v1.0.5` Before | `Spike f43f944` After | Delta |
|---|---:|---:|---|
| **Cold Start (3 trials)** | `465 / 535 / 379 ms` (avg `460 ms`) | `748 / 436 / 380 ms` (avg `521 ms`) | Warm repeat `380 ms` (**PASS**) |
| **Legacy 16ms Jank %** | `39.54%` (`2,884 / 7,294`) | **`8.55%`** (`466 / 5,452`) | **`-30.99 pp` (~4.6× improvement)** |
| **Modern Jank / Missed Vsync** | `4` (`0.05%`) / `0` | `5` (`0.09%`) / `0` | Stable (`Slow UI: 0`, `Slow uploads: 0`) |
| **Frame Percentiles (`P50 / P90 / P95 / P99`)** | `20 / 34 / 36 / 40 ms` | **`17 / 22 / 23 / 36 ms`** | **`-3 / -12 / -13 / -4 ms`** (peak histogram `12 ms = 840`) |
| **GPU Percentiles (`P50 / P95`)** | `5 / 7 ms` | `6 / 8 ms` | Fast GPU (`<= 8 ms` P95) |
| **Main Process PSS (`Graphics`)** | `357.4 MB` (`221.4 MB` Graphics) | **`242.0 MB`** (**`117.2 MB`** Graphics) | **`-115.4 MB` total (`-104.2 MB` Graphics)** |
| **WebView Renderer PSS** | `134.2 MB` (`PID 15207`) | **`99.1 MB`** (`PID 29492`) | **`-35.1 MB`** |
| **Combined App + WebView PSS** | `491.6 MB` | **`341.0 MB`** | **`-150.6 MB` (-30.6%)** |
| **Thermal (`AP / SKIN / BAT`)** | `34.2°C / 35.7°C / 23.7°C` | **`30.8°C / 33.7°C / 23.7–23.8°C`** (`Status: 0`) | **`AP -3.4°C`, `SKIN -2.0°C`** (**PASS**) |

**Spike Takeaway:** The targeted fixes eliminated the Graphics memory leak (`-104 MB`) and cut >16ms frame jank by **4.6×** (`39.54% -> 8.55%`) with cool thermals (`AP 30.8°C`), while remaining `P50 17 ms` / `P95 23 ms` and `~341 MB` combined PSS reflect remaining `setHoverCoord` React commits + WebView's structural ~99–117 MB RAM floor.

---

## 5. Technical Performance & Risk Matrix: Option A vs Option B

| Evaluation Criterion | Option A: Migrate to Unity `6000.7.0f1` (`C:\Projeler\kuboclash-unity` — URP 2D + TextMeshPro + IL2CPP) | Option B: Optimize & Refactor Existing Stack (`kuboclash-repo` — React 19 + Canvas 2D + Capacitor 8) |
|---|---|---|
| **Frame Pacing / 60 FPS Ceiling** | **Very High (Est.):** Native C# + IL2CPP + URP 2D GPU sprite batching (`SpriteAtlas`, TMP, `ParticleSystem`). Eliminates DOM reconciliation and Chromium command-buffer IPC; easily locks 60 FPS (and 120 Hz if desired) with ~2–4 ms CPU/GPU frame cost for an 8×8 grid. | **Medium-High (Conditional):** An 8×8 puzzle (`<= 48` particles) requires very little raw Canvas 2D fill-rate. Once `setDisplayScore` DOM storms, `.drag-overlay` Gaussian `drop-shadow`, DPR 2.0→1.5 mismatch, and `backdropFilter` are fixed, 60 FPS is achievable on mid-tier Android—though WebView GC and compositor jitter cap headroom below native IL2CPP. |
| **Thermal Footprint & Battery** | **Good if gated, risky if naive (Est.):** Native rendering avoids HTML/CSS compositing overhead. *However*, Unity's default continuous `Update()` + URP swapchain loop at 60/120 Hz drains battery and heats devices during idle "thinking" time unless explicit `OnDemandRendering` / frame-rate throttling is engineered. | **Good when idle, fixable under load:** `BoardCanvas.tsx` already enters true idle-sleep when nothing animates and caps passive tile glints to ~12 FPS (`84ms`). Main current heat sources (drag `drop-shadow`, 60 FPS `setDisplayScore` React commits, infinite CSS `goldAuraBreath`/`box-shadow` keyframes, un-pooled Web Audio nodes) are directly fixable, though Chromium baseline RAM/power remains ~1.5–2× native. |
| **Cold Startup Time** | **Slower (Est. ~1.8–3.5s on mid-tier Android):** Native `libunity.so` + `libil2cpp.so` load, URP shader variant warmup, and Unity subsystem init run before first interactive frame. | **Fast First Paint (Est. ~0.8–1.8s on mid-tier Android):** Inline `kc-splash` renders immediately in `index.html`, followed by `2.94 MB` local `dist/` assets (`309 KB` main JS, `218 KB` React, `205 KB` CSS). Optimizable further by trimming CSS bloat. |
| **Android AAB Size** | **~28–45+ MB (Est.):** Dual-ABI IL2CPP (`arm64-v8a` + `armeabi-v7a`) + Unity Engine + URP 2D + TextMeshPro + Play Billing + Google Mobile Ads/UMP SDKs (~2.5×–4× current AAB; per-ABI Play download ~18–28 MB). | **`10.65 MB` (Observed `app-release.aab`):** `3.35 MB` DEX + `2.37 MB` native libs + `1.96 MB` web assets + `2.00 MB` ProGuard metadata (stripped by Play) + `0.34 MB` res. Well below `<= 18 MB` budget (`BACKLOG.md:82`). |
| **Migration Effort** | **Very High (Est. 6–10+ weeks):** Rewrite **73 prod TS/TSX files** (~35k+ prod lines) to C# (`engine/`, `systems/`, `render/`, `ui/`); port **1,289 lines** of procedural Web Audio (`audio.ts`) and **2,188 lines** of custom inline SVGs (`GameIcons.tsx`); rebuild 11-language UI + RTL; rewrite/replace `KuboBillingPlugin.java` (454 lines, Play Billing `8.0.0`) and `@capacitor-community/admob` + UMP consent; re-implement WebSocket client with bit-exact VS seed parity against `server/`; replace/port **20 client test files** (`139` total Vitest tests). | **Low-to-Medium (Est. 1–2 weeks):** Preserves 100% of `src/engine/`, `src/systems/`, `server/`, **23 Vitest test files / 139 tests**, hardened `KuboBillingPlugin.java`, and `@capacitor-community/admob` UMP integration. Focuses on splitting `PlayArena.tsx` & `App.tsx`, isolating hot-loop state, fixing CSS/DPR/Audio hotspots, and pruning dead CSS/PNGs. |
| **Regression Risk** | **High:** Full rewrite risks breaking Play Billing pending/consume/restore invariants (hardened in Phase 1), VS deterministic RNG parity vs Node `server/`, UMP GDPR consent, 11-locale text layout, and drops fast `vitest` + browser QA iteration. | **Low-to-Medium:** Incremental refactoring behind existing 139 automated tests + `server/` integration tests; localized UI/render changes are straightforward to A/B profile via ADB `gfxinfo`. |

---

## 6. Prioritized Optimization Recommendations (If Proceeding with Option B or Profiling Spike)

*Per Performance Analyst boundaries, recommendations below are assigned to `engine-programmer` / `technical-artist` for implementation after `technical-director` / user review.*

| Priority | Bottleneck & Location | Recommended Optimization | Est. Frame / Thermal / Size Impact | Cost |
|:-:|:---|:---|---|:---:|
| **P0** | 60 FPS `PlayArena` reconciliation during score roll-up (`PlayArena.tsx:1860-1903`, `211`) | Isolate `displayScore` roll-up into leaf `<AnimatedScore>` (like `StudioUI.tsx:58`) or update score `ref.current.textContent` inside rAF without calling `setDisplayScore` on `PlayArena`. | Eliminates 15–20 full-arena React re-renders per move; prevents jank spikes during line clears. | **S** (~1–2h) |
| **P0** | Moving Gaussian blur on touch drag (`arena.css:1418,1423`) & modal blur (`SettingsModal.tsx:497`) | Replace `filter: drop-shadow(0 20px 26px ...)` on `.drag-overlay` with a baked offscreen shadow or cheap translucent SVG/canvas shadow; remove `backdropFilter: 'blur(8px)'` in `SettingsModal.tsx:497` per `ART_BIBLE.md`. | Removes per-frame GPU Gaussian blur pass on dragged piece & full-screen blur readback in Settings. | **S** (<1h) |
| **P0** | Drag cell-crossing re-renders (`PlayArena.tsx:1573-1578`, `PieceMini.tsx:34`, `BoardCanvas.tsx:184`) | Wrap `PieceMini`, `BoardCanvas`, and `PlayArenaEndModal` in `React.memo`; hoist `PieceMini` inline style; cache `boardCellEstimate` via `ResizeObserver` instead of reading `clientWidth` in `useMemo`; convert VS `oppGrid` from 64 DOM `<div>`s (`PlayArena.tsx:2249`) to a tiny `<canvas>` or memoized grid. | Cuts React render work per cell crossing & per bot move by ~80–90%. | **M** (~3–4h) |
| **P1** | DPR mismatch `1.5` vs `2.0` (`BoardCanvas.tsx:349` vs `drawBlock.ts:617`) & VFX gradient churn (`vfx.ts:940,957,997,1329`) | Unify `drawBlock.ts` sprite cache DPR to match `BoardCanvas` (`1.5`, or pass target `dpr` explicitly); pre-cache/reuse starburst & line-sweep `CanvasGradient` / solid layered strokes; gate `ftueGhost` board hover so idle FTUE doesn't lock 60 FPS (`BoardCanvas.tsx:302`). | Cuts tile sprite VRAM by ~44%, removes per-frame downsampling & ~16+ gradient allocs/frame, stops idle FTUE drain. | **M** (~3–4h) |
| **P1** | Global `text-rendering: optimizeLegibility` (`base.css:45`), un-suppressed `goldAuraBreath` (`arena.css:58`), animated `box-shadow` (`modals.css:1832`), dead `.ambient-dot` nodes (`App.tsx:1550`) | Remove global `optimizeLegibility`; add `.arena-phase-atmosphere.phase-5` & `.btn-shine-sweep::after` to thermal-safe/eco rules; replace `luxuryWheelLedPulse` `box-shadow` keyframes with `opacity`/`transform` pseudo-element; remove dead `.ambient-dot` DOM nodes + `@keyframes`. | Reduces Chromium text shaping & compositor paint cost across all gameplay and menus. | **S** (~1–2h) |
| **P1** | Procedural Web Audio node allocation & `setInterval` BGM (`audio.ts:660-949`) | Schedule BGM via Web Audio lookahead (`AudioContext.currentTime`) or lightweight pre-rendered `.ogg` loops; enforce voice cap on music and pool/throttle `playSnapTick`. | Eliminates per-beat `OscillatorNode`/`GainNode` GC churn & rhythm drift under CPU load. | **M** (~4h) |
| **P2** | Monolithic `App.tsx` (2,357 lines) / `PlayArena.tsx` (2,995 lines), sync `saveProfile` (`App.tsx:668`), `204.67 KB` CSS, `575.95 KB` PNGs, `lucide-react` | Split `App.tsx` & `PlayArena.tsx` into domain hooks/subcomponents; debounce `saveProfile` (`250ms` + `pagehide` flush); purge dead CSS selectors; convert `public/icons/*.png` (`575.95 KB`) to `.webp`; remove `lucide-react` (3 files). | Shrinks CSS (`~205 KB` → `~100–120 KB`), shrinks `base/assets` (~350–450 KB saved), speeds startup & maintainability. | **L** (~1–2d) |

---

## 7. Recommended Immediate Next Steps

1. **Attach a physical mid-tier Android phone** via USB and run the **Section 4 ADB + `chrome://inspect` protocol** to replace static estimates with actual `dumpsys gfxinfo`, `thermalservice`, `meminfo`, and JS/Canvas flamegraphs.
2. **Present the observed baseline + real-device capture to the user / `technical-director`** to resolve the Phase 0 Engine Decision Gate (**Option B** `kuboclash-repo` optimization vs **Option A** `Unity 6000.7.0f1` migration).
3. Update `docs/PERFORMANCE.md` once the Phase 0 decision is locked so budget tracking reflects real current metrics (`139` tests, `204.67 KB` CSS, `10.65 MB` AAB, `VFX_BUDGET_TOKENS` `48/3/2`).
