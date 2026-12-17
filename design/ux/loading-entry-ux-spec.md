# UX Specification: Royal Craft Loading & Entry Screen (`LoadingEntryScreen`)

> **Status**: Draft (Phase 1 Gate-Ready Specification)
> **Author**: UX Designer
> **Last Updated**: 2026-12-17
> **Screen / Flow Name**: `LoadingEntryScreen` (`kc-splash` → `LoadingEntry` → `HomeScreen`)
> **Platform Target**: Android Mobile (`com.kuboclash.game`, Capacitor 8, Portrait `9:16`) & Web Browser (Desktop / Tablet / Mobile Web)
> **Related GDDs**: [game-concept.md §4.4](file:///C:/Users/Furka/.gemini/antigravity/scratch/kuboclash-repo/design/gdd/game-concept.md), [game-pillars.md](file:///C:/Users/Furka/.gemini/antigravity/scratch/kuboclash-repo/design/gdd/game-pillars.md), [core-systems-reverse.md](file:///C:/Users/Furka/.gemini/antigravity/scratch/kuboclash-repo/design/gdd/core-systems-reverse.md)
> **Related Technical & Visual Anchors**: [index.html](file:///C:/Users/Furka/.gemini/antigravity/scratch/kuboclash-repo/index.html), [src/ui/App.tsx](file:///C:/Users/Furka/.gemini/antigravity/scratch/kuboclash-repo/src/ui/App.tsx), [src/design/tokens.ts](file:///C:/Users/Furka/.gemini/antigravity/scratch/kuboclash-repo/src/design/tokens.ts), [technical-preferences.md](file:///C:/Users/Furka/.gemini/antigravity/scratch/kuboclash-repo/.agents/docs/technical-preferences.md), [concept-a-royal-craft.jpg](file:///C:/Users/Furka/.gemini/antigravity/scratch/kuboclash-repo/docs/art-direction/concept-a-royal-craft.jpg)
> **Related ADRs**: Pending Phase 3 Architecture (`/create-architecture`)
> **Related UX Specs**: `HomeScreen` (pending Phase 2), `SettingsModal` (existing implementation)
> **Accessibility Tier**: Comprehensive (WCAG 2.1 AA contrast, `>= 48dp` interactive targets, `prefers-reduced-motion`, full 11-language + Arabic RTL support, Screen Reader milestone announcements)

> **Scope Boundary**: This specification governs the complete boot and entry experience from the `0ms` inline HTML shell (`#root > .kc-splash` in `index.html`) through the React-mounted **Royal Craft Loading Overlay**, conditional first-run/consent/recovery gates, and clean arrival on `HomeScreen`. It is a discrete boot flow rather than an in-game HUD.

---

## 1. Purpose & Player Need

**What player need does this screen serve?**

Players open KuboClash for quick `2–5` minute puzzle sessions during commutes, coffee breaks, or evening wind-downs. They need immediate confidence from the very first millisecond that the game is responsive, alive, and respecting their time—with zero blank white/black screens, zero jarring font swaps (`Baloo 2`/`Nunito` FOUT), zero late-loading arena backgrounds flashing after Home renders, zero unexpected GDPR/UMP popups slamming over an interactive button mid-tap, and zero forced account login walls blocking guest play. At the same time, if local save data is unreadable or the device is offline, the player needs calm assurance that their Trophy (`🏆`) and League progress are protected rather than silently erased.

**The player goal**:
Arrive from app tap to an interactive, visually settled `HomeScreen` (with their language, equipped theme, and daily reward status intact) in `<= 1.2s` on cold start (`<= 600–900ms` warm) with zero forced account barriers or lost taps.

**The game goal**:
Bridge the `0ms` inline `kc-splash` into the React 19 shell seamlessly while executing and truthfully reporting five deterministic boot milestones (`0% → 100%`)—font readiness, `kuboclash_profile_v1` hydration & daily/weekly/season resets, active `.webp` theme decode, and non-blocking UMP/session bootstrap—before handing focus to `HomeScreen`.

---

## 2. Player Context on Arrival

| Question | Answer |
| :--- | :--- |
| **What was the player just doing?** | Tapped the KuboClash app icon on Android (`com.kuboclash.game`) or opened the web PWA URL from home screen/browser. |
| **What is their emotional state?** | Neutral-to-anticipatory (`Opening` arc: seeking low-friction clarity and warmth); mildly anxious only if returning after a crash, reinstall, or poor cellular connection. |
| **What cognitive load are they carrying?** | Low—they have not yet committed to a mode (`Classic`, `Adventure`, or `1v1 VS`). Any forced reading, login form, or multi-step wizard creates immediate drop-off risk. |
| **What information do they already have?** | Only the app icon/name (`KuboClash`) and, for returning players, memory of their last score, Trophy wallet, or daily login streak. |
| **What are they most likely trying to do?** | Enter the game immediately to tap `PLAY NOW` (`HEMEN OYNA`), claim a daily streak/chest, or jump into a 90s 1v1 VS duel. |
| **What are they likely afraid of?** | Frozen loading bars stuck at 90% when offline, forced account creation before trying the puzzle, losing saved progress after an update/corrupt save, or sudden full-screen ad/consent popups hijacking their thumb. |

**Emotional design target for this screen**:
Warm, tactile anticipation—the player sees Kubo wave from a crafted Royal Sapphire archway while a truthful forged-gold meter sweeps smoothly to `100%`, making a sub-second boot feel intentional, trustworthy, and unmistakably *Royal Craft*.

---

## 3. Navigation Position

**Screen hierarchy**:

```
OS / Browser Launch
  └── index.html inline shell (.kc-splash — 0ms paint)
        └── LoadingEntryScreen (React Mount Overlay — Z-0..Z-5)
              ├── [Gate A: First-Time / UMP Consent Sheet] (conditional EEA/UK native only)
              ├── [Gate B: Language Quick-Picker Popover] (on tap of Language Pill)
              ├── [Gate C: Corrupt Save / Update Recovery Card] (conditional error/update only)
              └── HomeScreen (Auto-entry on 100% or instant 1-tap Guest Play CTA)
```

**Modal / Overlay behavior**:
- **During active critical boot (`0% → 90%`)**: Non-dismissible full-viewport overlay (`100dvh`) masking unstyled layout while `Baloo 2`/`Nunito` fonts and `activeTheme` `.webp` decode. Interactive Language Pill (`>= 48dp`) remains responsive without stalling progress.
- **At `100%` normal completion**: Automatically cross-dissolves (`220ms`, or `0ms` under `prefers-reduced-motion`) to `HomeScreen` after a gentle minimum `250ms` visual reveal (measured from React mount, skipped immediately if the player taps the stage/skip action after milestones hit `100%`).
- **During conditional Gates (A: UMP/First-Time Privacy, B: Language Picker, C: Corrupt Save / Update Fallback)**: Acts as a **focused modal gate** (`rgba(8, 14, 36, 0.78)` scrim, zero `backdrop-filter: blur`); background scroll locked, Android Hardware Back dismisses Gate B (Language Picker) or triggers safe exit confirmation on Gate C / main boot stage.
- **Dev Preview Bypass**: If `isStylePreviewRequested()` (`?preview=style` or `#style-preview` in `App.tsx`) is true, `LoadingEntryScreen` is bypassed immediately so `StylePreviewScene` renders unhindered.

**Reachability — all entry points**:

| Entry Point | Triggered By | Notes |
| :--- | :--- | :--- |
| **Cold App / Web Launch** | OS launcher / browser navigation to `/` | Starts at `index.html` `.kc-splash` (`0ms`) → React mounts `LoadingEntryScreen` at `20%`. |
| **Warm Resume / Page Reload** | Browser refresh, PWA launch, or Android `ErrorBoundary` `"Oyunu Yenile"` reload | Fonts & `.webp` typically cached; sweeps `20% → 100%` in `<= 600–900ms`. |
| **Corrupt Save Recovery** | `loadProfile()` detects invalid JSON or schema corruption in `kuboclash_profile_v1` | Freezes transition at `70%` before Home mounts and opens non-destructive Recovery Card. |
| **Update Available Detection** | App shell / Service Worker or incompatible future `schemaVersion` detected during boot | Displays non-destructive Update Available banner/card (`>= 48dp` Refresh CTA). |

---

## 4. Entry & Exit Points

**Entry table**:

| Trigger | Source Screen / State | Transition Type | Data Passed In | Notes |
| :--- | :--- | :--- | :--- | :--- |
| Browser parses HTML `<div id="root">` | OS / WebView boot | Instant static DOM paint (`0ms`) | `<html lang>` initial hint, preloaded `woff2` hints | Displays `.kc-splash` immediately (`#0b132b` + radial `#1e3a8a`, 4-cube crest, `"KuboClash"`). |
| `ReactDOM.createRoot(...).render()` executes | `src/main.tsx` | Seamless coordinate-locked mount (`0ms` pop) | Token bridge (`applyDesignTokensToRoot`), global error guards | Replaces `.kc-splash` with `LoadingEntryScreen` at `20%` with identical center crest/background tones. |
| Corrupt `kuboclash_profile_v1` detected | `loadProfile()` preflight | In-place card elevation (`260ms` / `0ms` reduced motion) | Quarantined raw payload backup key, error reason code | Never silently deletes `kuboclash_profile_v1` before player chooses recovery action. |
| App update / schema mismatch detected | Version / SW check at `45%–70%` | In-place recovery card or banner | Current `APP_VERSION`, pending version / update handle | Never traps offline players; allows fallback play if local state is compatible. |

**Exit table**:

| Exit Action | Destination | Transition Type | Data Returned / Saved | Notes |
| :--- | :--- | :--- | :--- | :--- |
| All milestones reach `100%` (returning or non-gated first-run) | `HomeScreen` | `220ms` cross-fade (`0ms` reduced motion) | Hydrated `PlayerProfile`, resolved `AppLanguage`, decoded active theme, optional `HomeWhisperBadge` state | Fires `BootCompleted`; `multiplayer.connect()` & `prewarmShowcaseThemesIdle()` continue asynchronously. |
| Player taps `PLAY NOW` / `Continue as Guest` (if first-run CTA shown) or taps screen to skip final `250ms` settle | `HomeScreen` | Immediate fade (`140ms`) | Confirmed `AppLanguage` (`kuboclash_lang_v1`), `PlayerProfile` (`kuboclash_profile_v1`) | Zero forced account creation; Play Games cloud backup remains optional inside Profile/Settings. |
| Player completes EEA/UK UMP Privacy notice (`AdMob.showConsentForm`) | Continues `90% → 100%` → `HomeScreen` | Native/Web consent sheet dismiss → progress finish | Updated UMP consent status cached by AdMob SDK | Shown only when `AdmobConsentStatus.REQUIRED`; skipped offline or non-EEA. |
| Player taps **Retry Load** on Corrupt Save Card | Re-runs `45% → 70%` profile milestone | In-place status pulse | Retries `localStorage` read/parse | Useful for transient storage locks. |
| Player taps **Start Fresh Safely (Keep Backup)** on Corrupt Save Card | `HomeScreen` | `220ms` cross-fade | Raw corrupt JSON preserved at `kuboclash_profile_corrupt_backup_v1`; fresh `createDefaultProfile()` written | Protects backup for support recovery (`settings_player_id` / backup export). |
| Player taps **Update Now** on Update Available Card | Reloads WebView / activates waiting SW | Hard reload back to `kc-splash` | Pending preferences preserved | Only triggers when update bundle is verified ready. |
| Android Hardware Back / `Esc` on root boot | Confirmation or no-op during active `0–90%` load | Exit confirm modal (`App.tsx` `exitConfirmOpen`) if user back-exits on Gate | None | Prevents accidental exits mid-hydration. |

---

## 5. Architecture, Visual Layer Stack & 5-Viewport Layout Spec

### 5.1 Seamless Handoff Contract (`index.html` `kc-splash` → `LoadingEntryScreen`)

To eliminate any `0ms → 200ms` flash of black, white, or unaligned geometry when React hydrates `#root`:

1. **Color Anchor Continuity**: `index.html` paints `#0b132b` (`body` + `theme-color`) and `radial-gradient(circle at 50% 38%, #1e3a8a 0%, #0b132b 72%)`. `LoadingEntryScreen` opens with the exact `#0b163b` / `#0b132b` deep sapphire backdrop and aligned `#1c3582` radial arch glow—zero white (`#FFFFFF`) or `#000000` frames ever appear.
2. **Coordinate-Locked Crest Handoff**: `.kc-splash-cube` (`84px × 84px`) and `.kc-splash-title` (`Baloo 2`) sit near the vertical center at `0ms`, then smoothly yield via opacity/scale (`180ms` ease-out, instant under `prefers-reduced-motion`) as the Royal Sapphire arch layer and Kubo (`loading_wave`) fade up behind/below the live `KUBO CLASH` emblem.
3. **Font Preload Synergy**: `index.html` already preloads `baloo-2-latin-700-normal.woff2`, `baloo-2-latin-ext-700-normal.woff2`, `nunito-latin-700-normal.woff2`, and `nunito-latin-ext-700-normal.woff2`. `LoadingEntryScreen` awaits `document.fonts.ready` during milestone `20% → 45%` before revealing localized captions or entering `HomeScreen`, eliminating FOUT.

### 5.2 Visual Layer Stack (`Z-0` to `Z-5` — Zero Baked Text)

> [!IMPORTANT]
> **Non-Negotiable Royal Craft Rules (`game-pillars.md` Pillar 2 & `technical-preferences.md`)**:
> - **Zero Baked Text**: Background arch art, Kubo mascot (`loading_wave`), decorative shields/gems, and button frames must contain **zero** baked-in letters, numbers, logos, `"LOADING"`, or `"KUBO CLASH"` text. Every wordmark, badge, `%`, and caption renders live in DOM using bundled **`Baloo 2`** + **`Nunito`** with `tabular-nums`.
> - **Zero Forbidden Effects**: Zero `backdrop-filter: blur(...)`, zero moving `filter: drop-shadow(...)`, zero pure `#000000` shadows (all shadows derive from `#09102a` / `#0c183e` deep navy), and zero Blender 3D meshes.
> - **Consistent `135°` Top-Left Key Light**: `LIGHT_SOURCE` (`vectorX: -0.707, vectorY: -0.707`) illuminates Kubo's chamfered ceramic edges, the live emblem crest, the forged-gold progress fill highlight, and all interactive 3D lip buttons.

| Z-Layer | Visual Component | Asset / Implementation | Constraints & Accessibility |
| :--- | :--- | :--- | :--- |
| **`Z-0`** | **Deep Sapphire Root Backdrop** | CSS `linear-gradient(180deg, #1c3582 0%, #0b163b 58%, #091436 100%)` | Instant `0ms` paint; matches `meta[name="theme-color"]` & Capacitor `StatusBar` (`#0b132b`). |
| **`Z-1`** | **Royal Sapphire Arch Scene** | Painted 2D `.webp` (`kubo_env_loading_royal_arch_2x.webp` per `concept-a-royal-craft` direction, pre-bundled/inline-fallback SVG gradient arch) | Subtle sculpted stone columns, warm torch rim light, deep sapphire arch cavity; **zero baked text**; `object-fit: cover; object-position: center 35%`. |
| **`Z-2`** | **Calm Center Scrim & Gold Motes** | CSS scrim (`rgba(11, 20, 50, 0.28)` top → `rgba(9, 15, 38, 0.62)` bottom) + max `6` CSS `translate3d` gold dust motes | Ensures `>= 10:1` text contrast over painted arch; motes disabled under `[data-graphics="eco"]` and `prefers-reduced-motion: reduce`. |
| **`Z-3`** | **Hero Lockup & Kubo Mascot** | Top: Live `KuboCrest` SVG (`62–72px`) + live `<h1>` `KUBO CLASH` (`Baloo 2` 700, `#f8fafc` + `#fde047`, `#0c183e` stroke). Center: Kubo mascot (`loading_wave` 2D illustration `.webp`/SVG, warm greeting wave, `135°` bevels, `#09102a` soft ground shadow). | Zero baked text inside Kubo art; Kubo has `aria-hidden="true"` (alt empty) since status is conveyed by semantic headings and live progressbar. |
| **`Z-4`** | **Forged-Gold Progress & Entry Deck** | Top-end safe bar: Language Pill (`>= 48dp`, native script, no country flags) + optional Returning Whisper pill (`Daily Reward Ready` / `Streak`). Lower deck: Forged-gold recessed progress bar (`#111c40` trough, `#60a5fa` inner bezel, `#fde047 → #f59e0b` fill, `#b45309` lip) + `tabular-nums` `%` readout + 1-line localized status caption + conditional Guest Play CTA. | Progress bar animates smoothly via GPU `transform: scaleX(progress / 100)` (`transform-origin: left`, mirrored to `right` in `dir="rtl"`) with `160ms ease-out`; **no Gaussian blur**. |
| **`Z-5`** | **Gate / Recovery Modal Layer** | Canonical Matte Slate-Stone (`#dce6f7 → #c7d6ee`, `#1A2B5C` ink) or Warm Cream (`#FFFDF5 → #F3EAD8`, `#D6C5A3` border, `#1a2b5c` ink) card — or Dark Royal Sapphire (`#273c75 → #182752` with `#60a5fa` border) alert variant — over `rgba(8, 14, 36, 0.78)` scrim. | Used **only** for EEA/UK UMP privacy prompt, Language Picker, Corrupt Save Recovery, or Update Available fallback. Zero `backdrop-filter: blur`. |

### 5.3 5-Viewport Safe-Area & Spacing Wireframes

All layouts honor `--kc-safe-top`, `--kc-safe-bottom`, `--kc-safe-left`, `--kc-safe-right` (`env(safe-area-inset-*)`, with `html[data-statusbar-overlay='false']` zeroing top inset on Capacitor Android where the native status bar already reserves space) and enforce `>= 48dp` (`48px`) interactive targets with `>= 8px` inter-control spacing.

#### Viewport 1: `360×640` (Compact Android Portrait — Tight Height `<= 700px`)
*Rule: Compact vertical rhythm (`gap: 10px`), smaller crest (`52px`), Kubo mascot scaled to `148×148px` so progress bar + status sit comfortably above bottom safe inset without scrolling.*

```
┌──────────────────────────────────────┐ 360px
│ ↕ safe-top (min 12px)                │
│ [←/🌐] or           [🌐 Türkçe ▾ 48dp]│ ← Top Utility Strip (52px)
│                                      │
│            {KuboCrest 52px}          │ ← Live Emblem Zone
│              KUBO  CLASH             │   (Baloo 2, 32px)
│                                      │
│         ╭──────────────────╮         │
│         │  {Royal Arch BG} │         │ ← Calm Arch Window
│         │   (Kubo Wave)    │         │   Mascot: 148×148px
│         │    148 × 148     │         │
│         ╰──────────────────╯         │
│                                      │
│   ╭──────────────────────────────╮   │ ← Progress Deck (max-w: 312px)
│   │ ████████████░░░░░░░░░░   68% │   │   Bar h: 16px, tabular-nums
│   ╰──────────────────────────────╯   │
│    "Aktif arena hazırlanıyor..."     │ ← 1-line Caption (Nunito 13px)
│   [   HEMEN OYNA (48dp opt.)   ]     │ ← Optional First-Run / Guest CTA
│ ↕ safe-bottom (min 16px)             │
└──────────────────────────────────────┘ 640px
```

#### Viewport 2: `390×844` (Standard Modern Portrait — Reference `9:16` Baseline)
*Rule: Ideal Royal Craft proportion—generous `>= 22%` breathable sapphire sky/arch framing, `64px` crest, `38px` `KUBO CLASH` wordmark, `196×196px` Kubo mascot (`loading_wave`), `48dp` Language Pill & optional whisper badge.*

```
┌─────────────────────────────────────────┐ 390px
│ ↕ safe-top (e.g. 47px notch / 16px min) │
│  [★ Daily Ready]         [🌐 EN ▾ 48dp] │ ← Top Bar (56px, ≥48dp tap)
│                                         │
│             {KuboCrest 64px}            │ ← Live Emblem Zone
│               KUBO   CLASH              │   (Baloo 2, 38px hero)
│                                         │
│        ╭───────────────────────╮        │
│        │   {Royal Sapphire     │        │ ← Painted Arch Backdrop
│        │      Arch Scene}      │        │   (Zero baked text)
│        │                       │        │
│        │     [Kubo Mascot]     │        │ ← Kubo: 196×196px
│        │     (loading_wave)    │        │
│        ╰───────────────────────╯        │
│                                         │
│   ╭─────────────────────────────────╮   │ ← Forged-Gold Progress Bar
│   │ ████████████████████░░░░   82%  │   │   Track h: 20px, max-w: 328px
│   ╰─────────────────────────────────╯   │
│      "Decoding Royal Arena theme..."    │ ← 1-line Status (Nunito 14px)
│                                         │
│    [   Guest Play / Continue 52dp  ]    │ ← First-Run CTA (when gated)
│ ↕ safe-bottom (34px home bar / 20px min)│
└─────────────────────────────────────────┘ 844px
```

#### Viewport 3: `412×915` (Tall Android Portrait — Pixel / Galaxy Modern Aspect)
*Rule: Extra vertical height expands breathable arch headspace above Kubo and anchors the progress deck comfortably inside the natural one-handed thumb zone (`lower 32%` of viewport) without drifting too close to the bottom edge.*

```
┌───────────────────────────────────────────┐ 412px
│ ↕ safe-top (status bar / 16px min)        │
│  [🔥 4-Day Streak]        [🌐 Deutsch ▾]  │ ← Top Utility Strip (≥48dp)
│                                           │
│              {KuboCrest 68px}             │
│                KUBO   CLASH               │ ← Baloo 2 38px + stroke
│                                           │
│        ╭─────────────────────────╮        │
│        │   {Royal Sapphire Arch  │        │ ← Generous Arch Headroom
│        │     with Torch Glow}    │        │
│        │                         │        │
│        │      [Kubo Mascot]      │        │ ← Kubo: 212×212px
│        │     (loading_wave)      │        │
│        │                         │        │
│        ╰─────────────────────────╯        │
│                                           │
│    ╭─────────────────────────────────╮    │ ← Lower-Third Progress Deck
│    │ ████████████████████████   100% │    │   Track h: 20px, max-w: 344px
│    ╰─────────────────────────────────╯    │
│      "Spielfortschritt wird geladen…"     │ ← German 40%-expanded fit!
│                                           │
│    [     GUEST PLAY / PLAY NOW 52dp   ]   │ ← Thumb-zone CTA (52px)
│ ↕ safe-bottom (24px–34px nav pill safe)   │
└───────────────────────────────────────────┘ 915px
```

#### Viewport 4: `768×1024` (Tablet Portrait)
*Rule: Preserves the studio's `max-width: 440px` `.phone-shell` contract (`tokens.ts` `SPACING_TOKENS.viewportMaxWidth: 440`) centered over `.app-backdrop` (`radial-gradient(circle at 50% 0%, #1e3a8a 0%, #091128 70%)`) with subtle sapphire framing borders (`rgba(96, 165, 250, 0.22)`), ensuring zero distorted mascot stretching and familiar mobile touch zones.*

```
┌──────────────────────────────────────────────────────────────────────┐ 768px
│  .app-backdrop (Deep Sapphire Vignette #1e3a8a -> #091128)           │
│              ┌────────────────────────────────────────┐              │
│              │ ↕ safe-top (min 24px)                  │              │
│              │  [★ Streak Ready]       [🌐 EN ▾ 48dp] │              │
│              │                                        │              │
│              │            {KuboCrest 72px}            │              │
│              │              KUBO   CLASH              │              │
│              │                                        │              │
│              │       ╭────────────────────────╮       │              │
│              │       │  {Royal Sapphire Arch} │       │ ← max-width │
│              │       │     [Kubo Mascot]      │       │   440px      │
│              │       │       220 × 220        │       │   centered   │
│              │       ╰────────────────────────╯       │   shell      │
│              │                                        │              │
│              │   ╭────────────────────────────────╮   │              │
│              │   │ █████████████████████░░░  88%  │   │              │
│              │   ╰────────────────────────────────╯   │              │
│              │      "Preparing Royal Arena..."        │              │
│              │   [       PLAY NOW (52dp opt.)     ]   │              │
│              │ ↕ safe-bottom (min 24px)               │              │
│              └────────────────────────────────────────┘              │
└──────────────────────────────────────────────────────────────────────┘ 1024px
```

#### Viewport 5: `1024×768` (Tablet Landscape / Wide Browser)
*Rule: Landscape tablet (`height: 768px`, constrained vertical space relative to `1024px` width) applies a landscape-aware compact scale inside the centered `max-width: 440px` (up to `520px` optional inner arch stage) so crest, Kubo (`176×176px`), progress bar, and recovery modal fit cleanly inside `100dvh` with **zero vertical scrolling** and `>= 48dp` interactive targets.*

```
┌────────────────────────────────────────────────────────────────────────────┐ 1024px
│  .app-backdrop (Deep Royal Sapphire Framing)                               │
│                  ┌──────────────────────────────────────┐                  │
│                  │ ↕ safe-top (16px)                    │                  │
│                  │  [★ Daily Ready]      [🌐 EN ▾ 48dp] │                  │
│                  │          {KuboCrest 56px}            │                  │
│                  │            KUBO   CLASH              │                  │
│                  │      ╭────────────────────────╮      │                  │
│                  │      │  {Royal Sapphire Arch} │      │ ← 440px shell    │
│                  │      │     [Kubo Mascot]      │      │   (zero scroll,  │
│                  │      │       176 × 176        │      │   fits 768px H)  │
│                  │      ╰────────────────────────╯      │                  │
│                  │   ╭──────────────────────────────╮   │                  │
│                  │   │ ██████████████████████  100% │   │                  │
│                  │   ╰──────────────────────────────╯   │                  │
│                  │      "Ready to play!"                │                  │
│                  │   [      PLAY NOW (50dp opt.)    ]   │                  │
│                  │ ↕ safe-bottom (18px)                 │                  │
│                  └──────────────────────────────────────┘                  │
└────────────────────────────────────────────────────────────────────────────┘ 768px
```

### 5.4 Zone Definitions

| Zone Name | Description | Approximate Size | Scrollable? | Overflow Behavior |
| :--- | :--- | :--- | :--- | :--- |
| **Top Utility Bar** | Subtle top-start whisper chip (Returning player daily reward / streak notice, max 1 pill) & top-end Language Pill (`>= 48dp`). | Full width of shell (`<= 440px`), `48–56px` height + `--kc-safe-top` | No | Never wraps onto two rows; whisper chip truncates gracefully (`ellipsis`), Language Pill preserves native name + chevron (`min-width: 112px`). |
| **Live Emblem Header** | `KuboCrest` SVG (`52–72px` by viewport height) + live `Baloo 2` `KUBO CLASH` wordmark. | `~18–22%` height | No | Fixed scale clamp (`clamp(30px, 8.5vw, 38px)`); wordmark stays non-wrapping. |
| **Royal Arch Mascot Stage** | Royal Sapphire arch scene (`Z-1`) + Kubo `loading_wave` illustration (`Z-3`) centered over breathable dark sapphire framing. | `~38–46%` height (`148px–220px` mascot clamp) | No | Flex-shrinks cleanly on `360×640` and `1024×768` so bottom progress deck never clips. |
| **Progress & Entry Deck** | Forged-gold progress bar (`16–20px` track height, `max-width: 344px`), `tabular-nums` `%` readout, 1-line localized status caption, and optional First-Run `PLAY NOW` / Guest CTA (`>= 48dp`). | `~20–24%` height + `--kc-safe-bottom` | No | Status caption allows max 2 lines on ultra-long German/Russian strings at `360px` width rather than clipping mid-word (`overflow-wrap: break-word`). |
| **Gate / Recovery Overlay** | Centered matte Royal Stone or Cream modal card (`max-width: 380px`, `padding: 24px 20px`) for Language Picker, Privacy/UMP notice, Corrupt Save, or Update Available. | Up to `84dvh` | Yes (inside modal body only if >84dvh, e.g., 11-language list) | Vertical scroll inside Language Picker list only; action buttons pinned cleanly (`>= 48dp`). |

### 5.5 Component Inventory

| Component Name | Type | Zone | Purpose | Required? | Reuses Existing Component? |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **`BootLanguagePill`** | Interactive Pill Button (`>= 48dp`) | Top Utility Bar | Displays current native language (`Türkçe`, `English`, `Deutsch`, `العربية`, etc. — no flags); opens Language Picker popover. | Yes | New (reuses `SUPPORTED_LANGUAGES` & `saveLanguage` from `i18n.ts`) |
| **`StreakWhisperBadge`** | Non-modal Status Pill | Top Utility Bar | Appears for returning players when a Daily Login Streak reward, Daily Chest, or Season Rank badge is ready on Home. | Conditional (Returning) | New (reads `countClaimableDailyRewards`, `dailyState`) |
| **`RoyalEmblemLockup`** | Brand Lockup (SVG + DOM) | Emblem Header | Renders `KuboCrest` + live `Baloo 2` `KUBO CLASH` text with `#0c183e` stroke. | Yes | Partial (`KuboCrest` from `GameIcons.tsx` + `.home-wordmark` CSS pattern) |
| **`RoyalArchBackdrop`** | 2D Scene Layer (`Z-1`) | Full Stage | Royal Sapphire archway art (`concept-a-royal-craft` `.webp`) layered over instant CSS radial gradient. | Yes | New (token-aligned with `SURFACE_TOKENS`) |
| **`KuboLoadingMascot`** | 2D Mascot (`Z-3`) | Mascot Stage | Text-free Kubo mascot (`loading_wave`) greeting player. | Yes | New art asset (`kubo_char_kubo_loading_wave_2x.webp` / SVG fallback) |
| **`ForgedGoldProgressBar`** | Progress Indicator (`role="progressbar"`) | Progress Deck | Real milestone-driven progress bar (`0%–100%`) with `scaleX` fill + `tabular-nums` `%`. | Yes | New (uses `SURFACE_TOKENS.goldTop/goldBottom/goldLip` & `BOARD_GRID_TOKENS.recessBg`) |
| **`BootStatusCaption`** | Dynamic Text (`aria-live="polite"`) | Progress Deck | 1-line localized status message synced to active milestone. | Yes | New (backed by `i18n.ts` keys) |
| **`GuestPlayCta`** | Primary 3D Lip Button (`>= 48dp`) | Progress Deck | Optional instant entry / skip-reveal CTA (`PLAY NOW` / `Guest Play`) on first run; zero login gates. | Conditional (First-Time / Hold) | Yes (`GameButton` from `StudioUI.tsx`) |
| **`BootLanguageModal`** | Modal Picker (`Z-5`) | Overlay | 11-language native grid (`>= 48dp` tiles) updating boot UI + `document.documentElement.dir` immediately. | Yes (on Pill tap) | Partial (shares grid logic with `SettingsModal.tsx` Language tab) |
| **`PrivacyConsentGateCard`** | Modal Card (`Z-5`) | Overlay | Explains EEA/UK ad privacy choice before launching native Google UMP dialog (`openAdPrivacyOptions` / `initializeAdMobAndConsent`). | Conditional (EEA/UK Required) | Partial (uses `StudioModalHeader` / `GameButton`) |
| **`CorruptSaveRecoveryCard`** | Modal Alert (`role="alertdialog"`) | Overlay | Non-destructive recovery notice with `Retry Load` (`>= 48dp`) and `Start Fresh Safely` (`>= 48dp`) + backup preservation. | Conditional (Error) | Aligns with `ErrorBoundary.tsx` visual card language |
| **`UpdateAvailableCard`** | Modal Banner / Card | Overlay | Prompts player when a newer build / schema update is ready (`Update Now` `>= 48dp` + `Continue` if non-breaking). | Conditional (Update) | New (uses `StudioUI.tsx` card/button tokens) |

**Primary focus element on open**: During automatic loading (`0% → 99%`), focus sits on the root loading region (`aria-busy="true"`) while `BootLanguagePill` is first in the keyboard `Tab` order; when any interactive gate opens (`PrivacyConsentGateCard`, `CorruptSaveRecoveryCard`, `UpdateAvailableCard`, `BootLanguageModal`), focus moves immediately to the primary safe CTA inside that dialog.

---

## 6. Real Milestone-Driven Progress Logic (Zero Fake Delays)

> [!IMPORTANT]
> **Anti-Slop Integrity Rule**: Every percentage jump corresponds to an actual asynchronous or synchronous initialization step completing. Fake `setInterval` progress ticks, artificial multi-second "connecting..." sleepers, or blocking network waits that freeze offline boots at `90%` are **strictly forbidden**.

### 6.1 Exact Milestone Weight Table (`0% → 100%`)

| Milestone | Progress Range | Weight | Real Task Executed | Target Budget | Failure / Offline / Timeout Fallback |
| :--- | :---: | :---: | :--- | :---: | :--- |
| **M1: Shell & React Mount** | `0% → 20%` | `20%` | `index.html` `.kc-splash` (`0%`) → `installGlobalErrorGuards()` + `applyDesignTokensToRoot()` + React mounts `LoadingEntryScreen` (`20%`). | `80–180ms` | Handled by root `ErrorBoundary` if React tree throws during mount. |
| **M2: Bundled Font Verification** | `20% → 45%` | `25%` | `await Promise.race([document.fonts.ready, timeout(350ms)])` verifying bundled `Baloo 2` (`500–800`) and `Nunito` (`400–900`) `woff2` faces are ready for crisp metrics. | `40–180ms` (`0–20ms` warm) | If `document.fonts` is unavailable or exceeds `350ms`, advances safely using preloaded CSS fallback stack (`sans-serif`) without hanging. |
| **M3: Local Save & Daily/Quest Reset** | `45% → 70%` | `25%` | Reads & validates `localStorage.getItem('kuboclash_profile_v1')` (`loadProfile()`), executes `evaluateAchievements()`, `syncDailyState()`, `syncDailyTournamentState()`, `syncKuboPassState()`, `syncClubState()`, `syncLiveEventState()`, plus `weeklyPeriodId` / `vsSeasonId` settlements. | `10–45ms` | If raw storage JSON is corrupt or throws schema validation, **pauses at `70%`**, copies raw string to `kuboclash_profile_corrupt_backup_v1`, and opens `CorruptSaveRecoveryCard` (no silent data wipe). |
| **M4: Active Theme `.webp` Decode** | `70% → 90%` | `20%` | Resolves `resolveCuratedThemeId(profile.activeTheme)` (migrating retired `.svg` IDs automatically) and runs `await Promise.race([preloadActiveTheme(themeId), timeout(450ms)])` (`img.decode()` off main paint path) + binds `--theme-image` CSS variables. | `60–280ms` (`5–25ms` warm) | `preloadThemeImage` never rejects (`resolve` on `onerror`); if disk/network decode exceeds `450ms`, advances cleanly to `90%` using CSS royal scrim fallback. |
| **M5: Non-Blocking Consent & Session Bootstrap** | `90% → 100%` | `10%` | Fires non-blocking `initializeAdMobAndConsent()` (checks if native EEA/UK UMP prompt is `REQUIRED`) and non-blocking `getOrCreateSessionToken()` (`/api/session`) + `multiplayer.connect(profile)` in background (`<= 120ms` fast-check cap; **never blocks on offline or slow network**). Applies **minimum gentle `250ms` visual reveal** (measured from React mount `t_mount`, skipped immediately if player taps screen or `prefers-reduced-motion: reduce` is enabled) so returning warm boots don't flicker harshly for 1 frame. | `0–250ms` | Offline / unreachable `/api/session` / Play Billing timeout completes M5 immediately (`100%`) while `multiplayer.ts` continues background reconnection on `online` events. |
| **Total Target** | **`0% → 100%`** | **`100%`** | **Cold Start Total**: `<= 1.2s` (`1200ms`) \| **Warm Start Total**: `<= 600–900ms` | — | **Never hangs offline (`100%` guaranteed)** |

### 6.2 Boot Execution Flow & Non-Blocking Concurrency

```mermaid
flowchart TD
    Boot["0ms: index.html .kc-splash (0%)"] --> M1["M1 (20%): React Mount + Design Tokens + Error Guards"]
    M1 --> CheckPreview{"?preview=style?"}
    CheckPreview -- Yes --> StylePreview["Render StylePreviewScene immediately"]
    CheckPreview -- No --> M2["M2 (45%): document.fonts.ready (max 350ms cap)"]
    M2 --> M3["M3 (70%): Read & validate kuboclash_profile_v1 + daily/quest/season sync"]
    M3 --> Corrupt{"Save corrupt or Version update required?"}
    Corrupt -- Corrupt --> SaveBackup["Copy raw payload to kuboclash_profile_corrupt_backup_v1"] --> GateCorrupt["Show CorruptSaveRecoveryCard (>=48dp Retry / Fresh)"]
    Corrupt -- Update --> GateUpdate["Show UpdateAvailableCard (>=48dp Refresh / Continue)"]
    Corrupt -- Valid / New --> M4["M4 (90%): preloadActiveTheme(.webp img.decode, max 450ms cap)"]
    M4 --> M5["M5 (100%): Kick off non-blocking AdMob/UMP + /api/session + WS connect"]
    M5 --> UmpCheck{"Native EEA/UK UMP status === REQUIRED?"}
    UmpCheck -- Yes --> GateUmp["Show PrivacyConsentGateCard -> AdMob.showConsentForm()"]
    UmpCheck -- No / Web / Offline --> RevealCheck{"Elapsed >= 250ms OR user skipped OR reduced-motion?"}
    GateUmp --> RevealCheck
    RevealCheck -- No --> WaitRest["Wait remaining ms to reach 250ms gentle reveal"] --> EnterHome["Cross-fade (220ms) -> HomeScreen"]
    RevealCheck -- Yes --> EnterHome
```

> **Background Idle Prewarm After Exit**: `prewarmShowcaseThemesIdle()` and `prefetchModals()` (lazy chunks for `PlayArena`, `VsLobbyScreen`, `ShopScreen`, etc.) only begin **after** `LoadingEntryScreen` completes M5 (`100%`) so store thumbnails never compete with boot `.webp` decoding or fonts.

---

## 7. All Required Boot & Entry States (§4.4)

| State / Variant | Trigger | What Changes Visually | What Changes Behaviorally | Pillar Alignment & Notes |
| :--- | :--- | :--- | :--- | :--- |
| **1. First-Time Player (`New / FTUE`)** | No `kuboclash_profile_v1` in `localStorage` (`totalRuns === 0 && !ftueCompleted`). | • Top-end `BootLanguagePill` highlighted gently with subtle gold outline (`#fde047`) showing auto-detected native language (`detectDeviceLanguage()`).<br>• Progress bar sweeps `0% → 100%` (`<= 1.2s`).<br>• If EEA/UK native device requires UMP consent (`AdmobConsentStatus.REQUIRED`), `PrivacyConsentGateCard` appears cleanly before Home.<br>• On non-gated first launch, either auto-enters `HomeScreen` cleanly at `100%` OR displays a prominent 1-tap `PLAY NOW` (`Guest Play`) 3D Gold CTA (`52dp`) if the player opens the Language Pill or pauses on privacy disclosure. | • **Zero forced account creation or login screen**.<br>• Creates frictionless local Guest profile (`createDefaultProfile()`, `KC-XXXXXX`) immediately.<br>• Optional Google Play Games cloud backup link lives non-intrusively inside `ProfileModal` / `SettingsModal`.<br>• Auto-entry hands straight to `HomeScreen` (where first tap on `PLAY NOW` launches Classic with `PlayArena`'s non-blocking 2-step FTUE drag hint). | **Pillars 2 & 4**: Respects 2-minute session entry; zero registration walls. |
| **2. Returning Player (`Warm / Veteran`)** | Existing valid `kuboclash_profile_v1` loaded in M3. | • Fast progress sweep (`<= 600–900ms` warm).<br>• Top-start `StreakWhisperBadge` softly appears (`160ms` fade) once M3 finishes if `countClaimableDailyRewards(profile) > 0`, `dailyChestReady`, or `seasonBadgeAwarded` / `weeklyRewardClaimed > 0` (e.g., `"Day 4 Gift Ready"` / `"Günlük Ödül Hazır"`).<br>• Loaded player's active curated `.webp` theme accents subtle border trim if unlocked. | • Auto-advances to `HomeScreen` once M5 hits `100%` and `>= 250ms` total reveal elapses (or instantly on tap).<br>• Whisper badge primes awareness without blocking navigation with multi-popup reward spam at launch; rewards remain 1-tap claimable in Daily Hub / Home. | **Pillar 4**: Fast, respectful return loop; preserves anticipation without nagging. |
| **3. Offline Launch** | `navigator.onLine === false`, WebSocket unreachable, `/api/session` fails/times out, or Play Billing/AdMob unavailable. | • Progress bar sweeps smoothly to `100%` with **zero pause at `90%`**. Status caption shifts seamlessly through M4/M5 (`"Starting offline mode..."` / `"Çevrimdışı hazır"` if offline detected, without alarming red error chrome). | • M5 fires `/api/session` and `multiplayer.connect()` purely asynchronously (fire-and-forget); Play Billing restore/AdMob init never block boot.<br>• Player enters `HomeScreen` normally and can play Classic and Adventure 100% offline.<br>• `multiplayer.ts` auto-connects silently when connectivity returns. | **Pillars 1 & 4**: 100% offline solo integrity; zero fake loading hangs. |
| **4a. Corrupt Save Fallback** | `loadProfile()` catches `JSON.parse` failure, truncated storage string, or critical type mismatch in `kuboclash_profile_v1`. | • Progress pauses at `70%` (gold track switches to warm amber `#fbbf24` pause state + shield-alert icon—never pure `#000000` or harsh flashing).<br>• `CorruptSaveRecoveryCard` renders (`max-width: 380px`, matte Royal Stone `#273c75 → #182752` with `#60a5fa` border).<br>• Shows calm copy: *"Saved Progress Needs Recovery — Your raw data backup has been preserved safely."* | • **Non-destructive quarantine**: Copies corrupt raw value to `kuboclash_profile_corrupt_backup_v1` immediately before touching `kuboclash_profile_v1`.<br>• Two `>= 48dp` actions: **[Retry Load]** (primary gold button, re-runs M3) and **[Start Fresh Safely]** (secondary slate/blue button, writes clean profile while keeping backup key intact).<br>• Optional `Copy Recovery Details` button (`>= 48dp`, `ErrorBoundary.tsx` pattern) for support (`support@kuboclash.com`). | **Pillar 4**: Radical player-trust protection; eliminates silent profile wipes (`economy.ts:526` gap resolved). |
| **4b. Update Available Fallback** | Service Worker reports `waiting` update OR loaded profile `schemaVersion` exceeds client `APP_VERSION` capability. | • If non-breaking optional update: subtle bottom/top notice card with **[Update Now]** (`>= 48dp`) and **[Later]** (`>= 48dp`).<br>• If mandatory incompatible local schema (`schemaVersion > supported`): centered `UpdateAvailableCard` explaining update required to read newer cloud/save format without corrupting it. | • **Non-destructive**: Never downgrades or overwrites newer `kuboclash_profile_v1` data.<br>• Tapping **Update Now** activates waiting SW / reloads page (or links to Play Store update on Android Capacitor); tapping **Later** (when compatible) enters `HomeScreen` cleanly. | **Pillar 4**: Safe forward/backward upgrade path. |
| **5. Reduced Motion & Eco Mode** | `@media (prefers-reduced-motion: reduce)` OR `kuboclash_graphics_quality_v1 === 'eco'` (`[data-graphics="eco"]`). | • Decorative gold motes (`Z-2`), Kubo idle wave bounce, and crest float animations stop completely (static crisp Royal Craft frame).<br>• Progress bar width updates cleanly without spring overshoot. | • Minimum `250ms` visual reveal padding is **bypassed (`0ms`)** under `prefers-reduced-motion: reduce` so boot completes as fast as real milestones allow and switches via `0ms` instant opacity swap to `HomeScreen`. | **Accessibility + Performance**: Prevents vestibular triggers and saves WebView GPU cycles. |

---

## 8. Interaction Map

*Target input model per `technical-preferences.md`: **Touch (primary)** + **Mouse Pointer** + **Keyboard**. **Gamepad Support: None**.*

### 8.1 Navigation Inputs

| Input | Platform | Action | Visual Response | Audio / Haptic Cue | Notes |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **Touch Tap** | Android / Mobile Web | Activates tapped pill/button (`BootLanguagePill`, `GuestPlayCta`, modal buttons) or skips post-100% `250ms` settle if tapped on stage. | 3D lip depression (`translateY(3px)` for `85ms`, `ANIMATION_TOKENS.buttonPress`). | `sound.playClick()` + `haptics.light()` (respects mute/haptics prefs). | Minimum hit target `48px × 48px` (`>= 48dp`). |
| **Mouse Hover / Click** | Desktop Web | Hover highlights pill/button lip; Click activates focused control. | Subtle highlight brighten (`+6%` border tint on hover), `translateY(3px)` on press. | `sound.playClick()` on click only (no hover sound). | Cursor switches to `pointer` on interactive controls only. |
| **`Tab` / `Shift+Tab`** | Keyboard (Web / External KB) | Moves focus sequentially across active interactive elements (Pill → CTA, or trapped inside open gate modal). | High-contrast `3px solid #fde047` outer focus ring (`2px` offset `#0b163b`). | None. | Focus trap enforced whenever `Z-5` modal (`BootLanguageModal`, `CorruptSaveRecoveryCard`, etc.) is open. |
| **`ArrowUp` / `ArrowDown` / `ArrowLeft` / `ArrowRight`** | Keyboard | Navigates inside `BootLanguageModal` 11-language grid. | Focus ring moves across native language options. | None. | Logical directional alignment reverses Left/Right automatically in `dir="rtl"` (`ar`). |
| **`Enter` / `Space`** | Keyboard | Activates focused pill, language row, or recovery CTA. | 3D lip press animation (`85ms`). | `sound.playClick()`. | Prevents Spacebar page scroll. |
| **`Esc` / Android Hardware Back** | Keyboard / Capacitor Android | Closes `BootLanguageModal` (returns focus to `BootLanguagePill`). On root `LoadingEntryScreen` (past load or on fallback card), opens `ExitConfirm` modal. | Modal scales out (`160ms`) or `ExitConfirm` opens. | `sound.playClick()`. | Never dismisses mandatory `PrivacyConsentGateCard` or `CorruptSaveRecoveryCard` without safe choice. |

### 8.2 Action Inputs

| Input | Context | Action | Response | Animation | Audio / Haptic | Notes |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **Tap `BootLanguagePill`** | Top-end Utility Bar (always enabled during boot) | Opens `BootLanguageModal` (`11` native scripts). | Scrim dims (`rgba(8,14,36,0.78)`); 11-language grid appears. | `modalEnter` (`260ms`, `0ms` reduced motion) | `sound.playClick()` + `haptics.selectionTick()` | Changing language updates `document.documentElement.lang` & `dir` live (`applyLanguageDocumentAttrs`) without restarting milestones. |
| **Tap Language Option** | Inside `BootLanguageModal` | Selects `AppLanguage`, persists `kuboclash_lang_v1`, closes modal. | Pill & boot status caption re-render immediately in chosen language/RTL. | Instant label swap + modal close (`160ms`) | `sound.playClick()` | Checks `ar` → flips `dir="rtl"`. |
| **Tap Stage (after `100%`)** | During final `250ms` reveal hold | Skips remaining settle time and enters `HomeScreen`. | Immediately starts `HomeScreen` reveal. | `140ms` cross-fade | None | Only works once M1–M5 have actually hit `100%` (never skips real loads!). |
| **Tap `Retry Load`** | `CorruptSaveRecoveryCard` | Re-attempts `loadProfile()` (`M3`). | Button shows brief busy state; clears card if valid save succeeds. | `buttonPress` (`85ms`) | `sound.playClick()` + `haptics.medium()` | Preserves `kuboclash_profile_corrupt_backup_v1`. |
| **Tap `Start Fresh Safely`** | `CorruptSaveRecoveryCard` | Initializes `createDefaultProfile()`, saves to `kuboclash_profile_v1` (backup untouched), resumes `M4 → M5`. | Transitions smoothly to `HomeScreen` with backup notice toast. | `buttonPress` (`85ms`) | `sound.playUnlock()` | Never deletes `kuboclash_profile_corrupt_backup_v1`. |

### 8.3 State-Specific Input Restrictions

| State | Input Restriction | Reason |
| :--- | :--- | :--- |
| **Active Loading (`0% → 99%`)** | `BootLanguagePill` active; stage-skip disabled; background Home UI not yet mounted. | Prevents race conditions against unhydrated `profile`, unloaded fonts, or partially decoded themes. |
| **`BootLanguageModal` / `CorruptSaveRecoveryCard` / `PrivacyConsentGateCard` Open** | Focus trapped exclusively inside active `Z-5` dialog; background controls `inert` / `aria-hidden="true"`. | Guarantees keyboard/screen-reader isolation and prevents accidental mis-taps. |
| **Native UMP Sheet Visible** | WebView interaction paused natively by Google UMP SDK overlay until player submits/dismisses consent. | Platform SDK modal contract. |

---

## 9. Data Requirements & Events Fired

### 9.1 Data Requirements (Read-Only UI Consumption)

| Data Element | Source System | Update Frequency | Owning System | Format | Null / Missing Handling |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **Font Readiness** | Browser `document.fonts` API | Once during M2 (`20%→45%`) | Browser / CSS (`shell.css`) | `Promise<FontFaceSet>` | `350ms` timeout cap resolves gracefully to fallback stack. |
| **Active Language & Direction** | `i18n.ts` (`loadLanguage()`) | On mount & on `BootLanguageModal` selection | `i18n.ts` (`kuboclash_lang_v1`) | `AppLanguage` (`11` codes) + `isRtlLanguage()` boolean | Falls back to `detectDeviceLanguage()` → `'en'`. |
| **Player Profile & Daily/Quest State** | `economy.ts` (`loadProfile()`) | Once during M3 (`45%→70%`) | `economy.ts` (`kuboclash_profile_v1`) | `{ profile, weeklyRewardClaimed, seasonBadgeAwarded, recoveryStatus }` | Missing → creates Guest default; Corrupt → quarantines raw string & triggers `CorruptSaveRecoveryCard`. |
| **Returning Whisper Summary** | `dailyQuests.ts` + `economy.ts` | Derived post-M3 | `dailyQuests.ts` | `{ claimableCount, loginStreakDay, rewardBadge }` | If `0` claimable & no season badge, hide `StreakWhisperBadge` cleanly. |
| **Active Theme Metadata & Decode** | `themes.ts` (`getThemeById()`, `preloadActiveTheme()`) | Post-M3 (`70%→90%`) | `themes.ts` | `GameTheme` + `Promise<void>` | Retired `.svg` IDs resolve via `resolveCuratedThemeId()` to `.webp`; missing `.webp` falls back to Royal Sapphire CSS gradient. |
| **Graphics & Reduced Motion Prefs** | `preferences.ts` + `window.matchMedia` | On mount | `preferences.ts` | `'high' \| 'eco'` + `boolean` | Defaults to `'high'` and system `prefers-reduced-motion` false. |
| **Consent & Session Connectivity** | `rewardedAds.ts` + `sessionClient.ts` | Background at M5 (`90%→100%`) | `rewardedAds.ts` / `multiplayer.ts` | `AdmobConsentStatus` + `string \| null` token | Offline / `null` never blocks M5 completion. |

> **Architectural Rule**: `LoadingEntryScreen` never mutates `PlayerProfile` directly; recovery, language change, and profile creation emit intents to `economy.ts` / `i18n.ts` which return updated state.

### 9.2 Events Fired

| Trigger / Action | Event Name | Payload | Receiver System | Notes |
| :--- | :--- | :--- | :--- | :--- |
| React mounts `LoadingEntryScreen` | `BootStarted` | `{ coldStart: boolean, language: AppLanguage, graphicsQuality: GraphicsQuality }` | Analytics / Perf Trace | Records `performance.now()` baseline for `<= 1.2s` KPI. |
| Each milestone completes (`M1..M5`) | `BootMilestoneReached` | `{ milestone: 'M1'\|'M2'\|'M3'\|'M4'\|'M5', pct: number, elapsedMs: number }` | Perf Telemetry / UI Progress | Drives `ForgedGoldProgressBar` & throttled screen-reader announcements. |
| Player selects language on boot | `BootLanguageChanged` | `{ fromLang: AppLanguage, toLang: AppLanguage, isRtl: boolean }` | `i18n.ts` + Analytics | Persists `kuboclash_lang_v1` & updates `dir` attribute immediately. |
| Corrupt save detected in M3 | `BootCorruptSaveDetected` | `{ backupKey: string, errorKind: 'json_parse' \| 'schema_invalid' }` | Diagnostics (`LAST_ERROR_STORAGE_KEY`) + Analytics | Triggered before `CorruptSaveRecoveryCard` renders. |
| Player picks recovery choice | `BootRecoveryActionSelected` | `{ action: 'retry' \| 'start_fresh_safe' \| 'copy_summary' }` | `economy.ts` / Clipboard | Fires on recovery CTA press. |
| Boot completes to `HomeScreen` | `BootCompleted` | `{ totalMs: number, offline: boolean, isFirstTime: boolean, skippedReveal: boolean }` | Analytics + `App.tsx` | Triggers `HomeScreen` mount + idle `prewarmShowcaseThemesIdle()`. |

---

## 10. Transitions & Animations

| Transition | Trigger | Type / Property Animated | Duration (ms) | Easing | Interruptible? | `prefers-reduced-motion: reduce` |
| :--- | :--- | :--- | :---: | :--- | :---: | :--- |
| **`kc-splash` → `LoadingEntryScreen`** | React root mounts (`M1`) | Seamless mount; arch backdrop & Kubo fade up (`opacity: 0 → 1`, `translate3d(0, 6px, 0) → 0`) | `180` | `cubic-bezier(0.2, 0.8, 0.3, 1)` | No | Instant (`0ms`), static opacity `1`. |
| **Forged-Gold Progress Sweep** | `M1..M5` milestone updates | GPU-composited `transform: scaleX(pct/100)` (`transform-origin: inline-start`) | `160` | `cubic-bezier(0.22, 1, 0.36, 1)` | Yes (smoothly retargets next milestone) | Instant step jump (`0ms` transition). |
| **Kubo Mascot Idle Wave** | Active loading (`< 100%`) | Gentle subtle `translate3d(0, -4px, 0)` float & wave | `1600` loop | `ease-in-out` | Stops at exit | **Disabled** (`animation: none`, crisp static pose). |
| **Gold Dust Motes (`Z-2`)** | `data-graphics="high"` | Soft `translate3d` upward drift (`opacity: 0.15..0.35`, max 6 nodes) | `3200` | `linear` | Stops at exit | **Disabled** (and hidden in `data-graphics="eco"`). |
| **Gate / Recovery Card Enter** | Gate opens (`Z-5`) | Scrim fade + card `scale(0.94 → 1)` (`ANIMATION_TOKENS.modalEnter`, zero blur) | `260` | `cubic-bezier(0.2, 1.25, 0.35, 1)` | No | Instant (`0ms`) appearance at `scale(1)`. |
| **3D Button Press** | Pointer down / Enter | `translateY(3px)` + bottom lip compression (`ANIMATION_TOKENS.buttonPress`) | `85` | `cubic-bezier(0.2, 0.8, 0.3, 1)` | Yes | Preserved (tactile state shift only, minimal motion). |
| **`LoadingEntryScreen` → `HomeScreen`** | `M5 = 100%` + reveal met (or skipped) | Cross-dissolve (`opacity: 1 → 0`) revealing rendered `HomeScreen` | `220` (`140` if skipped) | `ease-out` | No | Instant cut (`0ms`), zero fade delay. |

> **Performance Guardrail**: Zero `backdrop-filter: blur(...)` and zero animated `filter: drop-shadow(...)` or `box-shadow` spread pulses are permitted on Android WebView (`technical-preferences.md`).

---

## 11. Input Method Completeness Checklist

**Touch (Primary — Android & Mobile Web)**
- [x] All interactive targets (`BootLanguagePill`, `GuestPlayCta`, `BootLanguageModal` tiles, `Retry Load`, `Start Fresh Safely`, `Update Now`, `Privacy` actions) are minimum `48px × 48px` (`>= 48dp`).
- [x] Spacing between adjacent touch targets is `>= 8px` (`10–12px` in modal action rows).
- [x] All boot/recovery actions achievable comfortably with one thumb in portrait (`360×640` through `768×1024`).
- [x] No system edge-swipe conflicts; `--kc-safe-*` respected on all edges.

**Mouse / Pointer (Web Browser)**
- [x] Hover and active (`3D lip`) states defined for every pill, language item, and button.
- [x] Hit targets exceed `32×32px` minimum (`>= 48×48px` everywhere).
- [x] Right-click is benign no-op (zero accidental context disruption on game shell); scroll wheel scrolls inside `BootLanguageModal` list only if clipped on small screens.

**Keyboard (Accessibility / Desktop)**
- [x] All interactive controls reachable via `Tab` / `Shift+Tab` and arrow keys inside language grid.
- [x] Tab order follows visual reading order (Top Bar → Center/Deck CTA, mirrored naturally in RTL).
- [x] Focus indicator (`3px solid #fde047` + `2px` `#0b163b` offset) visible at all times.
- [x] Focus trapped inside open `Z-5` modal dialogs (`BootLanguageModal`, `CorruptSaveRecoveryCard`, `PrivacyConsentGateCard`, `UpdateAvailableCard`).
- [x] `Esc` / Android Back closes `BootLanguageModal` cleanly without quitting app; mandatory error/consent gates require explicit safe selection.

**Gamepad**
- [x] **N/A** — Gamepad support is explicitly `None` per [technical-preferences.md](file:///C:/Users/Furka/.gemini/antigravity/scratch/kuboclash-repo/.agents/docs/technical-preferences.md).

---

## 12. Screen-Level Accessibility Requirements

### 12.1 WCAG 2.1 AA Contrast Matrix (Verified Color Math)

| Text / UI Element | Foreground | Background Context | Required Ratio | Verified Ratio | Pass? |
| :--- | :--- | :--- | :---: | :---: | :---: |
| **`KUBO` Wordmark & Primary Heading** | `#f8fafc` (`inkOnDark`) | `#0b163b` / `#1c3582` (+ `#0c183e` stroke) | `>= 4.5:1` (`3:1` large) | **`16.84:1`** (`10.67:1` on `#1c3582`) | **Pass (AAA)** |
| **`CLASH` Accent & Progress `%`** | `#fde047` (`goldTop`) | `#0b163b` / `#1c3582` | `>= 4.5:1` (`3:1` large) | **`13.37:1`** (`8.47:1` on `#1c3582`) | **Pass (AAA)** |
| **1-Line Localized Status Caption** | `#f8fafc` or `#bfd4f7` (`inkMutedOnDark`) | `#0b163b` / `#1c3582` scrim | `>= 4.5:1` | **`16.84:1`** / **`11.73:1`** (`7.43:1` on `#1c3582`) | **Pass (AAA)** |
| **`BootLanguagePill` Label** | `#f8fafc` | `#182752` (`boardBezelBottom`) w/ `#60a5fa` border | `>= 4.5:1` | **`12.40:1`**+ | **Pass (AAA)** |
| **Royal Gold CTA (`PLAY NOW` / `Retry Load`)** | `#451a03` (deep bronze ink) | `#fde047 → #f59e0b` | `>= 4.5:1` | **`6.97:1`** (worst-case `#f59e0b` bottom) | **Pass (AA+)** |
| **Royal Sapphire Secondary CTA (`Start Fresh Safely`)** | `#f8fafc` | `#2563eb → #1d4ed8` | `>= 4.5:1` | **`4.80:1 – 6.31:1`** | **Pass (AA)** |
| **Warm Cream Recovery Card Body (if Cream variant)** | `#1a2b5c` (`inkDark`) | `#FFFDF5 → #F3EAD8` | `>= 4.5:1` | **`11.37:1`** (worst-case `#F3EAD8`) | **Pass (AAA)** |
| **Forged-Gold Progress Bar Track vs Fill** | `#fde047 / #f59e0b` fill | `#111c40` trough + `#60a5fa` bezel | `>= 3.0:1` non-text UI | **`> 8.0:1`** | **Pass (AAA)** |

> **Design Note on Emerald CTAs**: Bright `#4ade80 → #16a34a` gradients fail `4.5:1` with pure `#f8fafc` text (`~2.9:1` on `#16a34a`). Therefore, primary boot CTAs on `LoadingEntryScreen` use **Royal Gold (`#fde047 → #f59e0b` with `#451a03` ink = `6.97:1`)** or deep **Royal Sapphire (`#2563eb → #1d4ed8` with `#f8fafc` ink = `4.80–6.31:1`)**, preserving WCAG AA compliance across every button.

### 12.2 Colorblind Safety & Non-Color Indicators
- **Progress State**: Communicated simultaneously by bar fill ratio (`scaleX`), live `tabular-nums` numeric percentage (`68%`), and textual status caption—never by color alone.
- **Corrupt Save / Warning vs Normal Boot**: Recovery Card pairs an explicit warning shield SVG icon (`ErrorBoundary.tsx` triangle-shield language), distinct modal elevation (`Z-5`), bold heading, and explicit action text—never amber/red hue alone.
- **Language Selection**: Active language in `BootLanguageModal` uses a visible checkmark SVG icon + thicker `#fde047` border + `"Active"` badge state, not just a background tint change.

### 12.3 Focus Order
1. `BootLanguagePill` (Top-end Utility Bar)
2. `GuestPlayCta` (only if rendered on gated first-run)
3. *(When `Z-5` Modal Open)*: Modal Close / Dismiss (`>= 48dp`, if dismissible) → Modal Primary Action (`Retry Load` / `Accept` / `Update Now` / Active Language Tile) → Modal Secondary Action (`Start Fresh Safely` / `Copy Details` / `Later`) → cycles within modal trap.

### 12.4 Screen Reader Announcements (`TalkBack` / `VoiceOver`)

| State Change | Announcement (`aria-live="polite"` / `"assertive"`) | Timing |
| :--- | :--- | :--- |
| **Screen opens (`M1`)** | `"Loading KuboClash, 20 percent. Loading fonts."` (`role="progressbar"`, `aria-valuemin="0"`, `aria-valuemax="100"`, `aria-valuenow="20"`) | On React mount |
| **Milestone jumps (`M2–M4`)** | Updates `aria-valuenow` (`45`, `70`, `90`) and concise `BootStatusCaption` (`aria-live="polite"`). **Never** announces every `1%` CSS tween tick. | Only at milestone boundaries (`45%`, `70%`, `90%`) |
| **Boot Ready (`100%`)** | `"100 percent. Ready."` | At M5 completion |
| **Corrupt Save Detected** | `role="alertdialog"`: `"Saved progress needs recovery. Your backup is safe. Retry load or start fresh safely."` | Immediately when `CorruptSaveRecoveryCard` opens |
| **Language Switched** | `"Language changed to [Native Name]."` (in newly selected locale) | On `BootLanguageModal` confirm |

### 12.5 Cognitive Load Assessment
- **Maximum concurrent visual streams**: **3** during standard boot (1. Brand crest + `KUBO CLASH`, 2. Kubo mascot wave, 3. Forged-gold bar + 1-line status). Top Language Pill sits passively in the peripheral corner. This sits comfortably below the `7 ± 2` cognitive ceiling and maintains `>= 20%` breathable sapphire arch space.

---

## 13. Localization & RTL Considerations (11 Languages)

Supported locales in `src/systems/locales/types.ts` (`SUPPORTED_LANGUAGES`):
`en` (English), `tr` (Türkçe), `de` (Deutsch), `fr` (Français), `es` (Español), `pt` (Português BR), `ru` (Русский), `ar` (العربية — **RTL**), `ja` (日本語), `ko` (한국어), `zh` (中文).

### 13.1 Typography & Script Hygiene
- **Primary Bundled Fonts**: `Baloo 2` (`500–800`) + `Nunito` (`400–900`) covering `latin` + `latin-ext` (full Turkish `ğ/ü/ş/ı/ö/ç/İ`, German `ä/ö/ü/ß`, French/Spanish/Portuguese diacritics).
- **Non-Latin Script Fallback (from `src/styles/base.css` lines 39 & 48)**: `ar`, `ru`, `ja`, `ko`, `zh` inherit clean system/Noto fallbacks (`'Noto Sans Arabic'`, `'Noto Sans JP'`, `'Noto Sans KR'`, `'Noto Sans SC'`, `'Segoe UI'`, `sans-serif`) after `'Baloo 2', 'Nunito'`—zero tofu boxes (`□`), and **zero** third webfont downloads that would inflate `<= 18 MB` AAB budget.
- **No Country Flags**: Language options in `BootLanguagePill` and `BootLanguageModal` render strictly in their **native script** (`English`, `Türkçe`, `Deutsch`, `Français`, `Español`, `Português (BR)`, `Русский`, `العربية`, `日本語`, `한국어`, `中文`) with a neutral globe SVG icon (`SUPPORTED_LANGUAGES` rule).
- **RTL Isolation (`[dir="rtl"]` for `ar`)**:
  - Top Utility Bar mirrors via CSS flex/logical properties (`inset-inline-end`): `BootLanguagePill` sits at **top-left** in Arabic (`ar`) and **top-right** in LTR languages; `StreakWhisperBadge` sits on the opposite start side.
  - Numeric `%` readout (`82%`) wraps in `.tabular-nums` (`direction: ltr; unicode-bidi: isolate;` per `src/styles/base.css:63-68`) so `%` never flips awkwardly in Arabic.
  - Progress bar fill uses logical `transform-origin: left` (LTR) and `[dir="rtl"]` `transform-origin: right` so visual sweep flows with the reader's eye.

### 13.2 Longest-String Expansion Audit Table

| Text Element / Key | English Baseline (`en`) | Turkish (`tr`) | Longest Stress Check (`de` / `ru` / `ar`) | Max Budget | Overflow / Wrapping Policy | Risk |
| :--- | :--- | :--- | :--- | :---: | :--- | :---: |
| **`boot_status_fonts`** | `"Preparing typography..."` (23 chars) | `"Yazı tipleri hazırlanıyor..."` (28 chars) | `de`: `"Schriftarten werden geladen..."` (30 chars) / `ru`: `"Загрузка шрифтов..."` | `42 chars` (`+82%`) | Single line at `14px` (`13px` on `360px`); wraps gracefully to max 2 centered lines (`line-height: 1.35`) if >32 chars—never ellipsis-clips mid-word. | Low |
| **`boot_status_profile`** | `"Loading player progress..."` (26 chars) | `"Oyuncu ilerlemesi yükleniyor..."` (31 chars) | `de`: `"Spielfortschritt wird geladen..."` (32 chars) / `ar`: `"جارٍ تحميل التقدم..."` | `44 chars` (`+69%`) | Centered container `max-width: 320px`; allows 2-line wrap without shifting progress bar (`min-height: 38px` reserved caption slot prevents layout jump!). | Medium |
| **`boot_status_theme`** | `"Preparing your arena..."` (23 chars) | `"Aktif arena hazırlanıyor..."` (27 chars) | `de`: `"Arena-Szene wird vorbereitet..."` (31 chars) | `44 chars` (`+91%`) | Reserved 2-line caption height (`38px`) absorbs `de`/`ru` expansion cleanly. | Low |
| **`boot_guest_play_cta`** | `"PLAY NOW"` (8 chars) | `"HEMEN OYNA"` (10 chars) | `de`: `"JETZT SPIELEN"` (13 chars) / `ru`: `"ИГРАТЬ СЕЙЧАС"` (13 chars) | `18 chars` (`+125%`) | `min-height: 52px`, horizontal padding `20px`, `clamp(15px, 4.2vw, 18px)` prevents wrap on `360×640`. | Low |
| **`boot_whisper_daily`** | `"Daily Gift Ready"` (16 chars) | `"Günlük Ödül Hazır"` (17 chars) | `de`: `"Tagesbelohnung bereit"` (21 chars) | `24 chars` (`+50%`) | `max-width: calc(100% - 148px)` next to `BootLanguagePill`; truncates with ellipsis only beyond `24 chars` (`11.5px` minimum). | Medium |
| **`boot_corrupt_title`** | `"Progress Needs Recovery"` (23 chars) | `"Kayıt Kurtarma Gerekiyor"` (24 chars) | `de`: `"Spielstand wiederherstellen"` (27 chars) | `36 chars` (`+56%`) | Modal heading (`20–22px` `Baloo 2`) wraps up to 2 lines cleanly inside `max-width: 340px` card body. | Low |
| **`boot_corrupt_retry`** | `"Retry Load"` (10 chars) | `"Tekrar Dene"` (11 chars) | `de`: `"Erneut laden"` (12 chars) / `es`: `"Reintentar carga"` (16 chars) | `22 chars` (`+120%`) | Full-width stacked modal button (`min-height: 48px`) eliminates horizontal squeeze on `360px`. | Low |
| **`boot_corrupt_fresh`** | `"Start Fresh (Keep Backup)"` (25 chars) | `"Temiz Başlat (Yedek Saklı)"` (26 chars) | `de`: `"Neu starten (Backup bleibt)"` (27 chars) | `36 chars` (`+44%`) | Full-width stacked button (`min-height: 48px`, `14px` text wraps cleanly to 2 lines if needed). | Medium |

> **Critical Layout Stability Detail**: Reserving a fixed `min-height: 38px` (`~2` lines at `14px / 1.35`) on `BootStatusCaption` guarantees the progress bar and `GuestPlayCta` never jitter vertically when switching between short (`ja`/`zh`) and long (`de`/`tr`) milestone strings.

---

## 14. Acceptance Criteria

**Performance & Milestone Truthfulness**
- [ ] Cold start from `.kc-splash` initial paint to `HomeScreen` interactive readiness completes in **`<= 1.2s` (`1200ms`)** on reference mid-tier Android (`SM-A346E`) / web baseline without artificial `setTimeout` delays.
- [ ] Warm start (cached `woff2` fonts + `.webp` theme) completes in **`<= 600–900ms`**, including the conditional `250ms` gentle reveal (when not skipped or in reduced motion).
- [ ] Progress bar advances strictly on real milestone completions (`20%` M1 React mount, `45%` M2 fonts, `70%` M3 profile/resets, `90%` M4 `.webp` decode, `100%` M5 non-blocking consent/session), summing to `100%`.
- [ ] Progress bar transitions via GPU-composited `transform: scaleX(...)` with zero `backdrop-filter: blur` and zero animated `filter: drop-shadow`.

**Boot & Entry States (§4.4)**
- [ ] **First-Time Player**: Boots with zero forced account login; displays `BootLanguagePill` with auto-detected language; triggers native UMP consent **only** when `AdmobConsentStatus.REQUIRED`; enters `HomeScreen` ready for immediate Guest Play.
- [ ] **Returning Player**: Fast progress sweep (`<= 600–900ms` warm); displays `StreakWhisperBadge` when daily reward/streak or season payout is claimable without stacking blocking startup modals.
- [ ] **Offline Launch**: Airplane mode / blocked `/api/session` / unreachable Play Billing reaches `100%` and enters `HomeScreen` without stalling at `90%` or showing an error blocker.
- [ ] **Corrupt Save Fallback**: Malformed `kuboclash_profile_v1` JSON pauses at `70%`, preserves raw corrupt payload in `kuboclash_profile_corrupt_backup_v1`, and renders `CorruptSaveRecoveryCard` with `>= 48dp` `Retry Load` and `Start Fresh Safely` buttons.
- [ ] **Update Available Fallback**: Pending app/SW update or unsupported newer `schemaVersion` shows a non-destructive update prompt (`>= 48dp` CTA) without wiping local save data.

**5-Viewport Layout & Visual Hygiene**
- [ ] Renders with zero overlap, zero horizontal overflow, and zero unintended vertical scroll across **`360×640`**, **`390×844`**, **`412×915`**, **`768×1024`** (Tablet Portrait), and **`1024×768`** (Tablet Landscape).
- [ ] Safe-area insets (`--kc-safe-top`, `--kc-safe-bottom`) keep all pills, captions, and CTAs clear of Android notches, status bars, and gesture bars.
- [ ] Zero baked text in Royal Sapphire arch backdrop (`kubo_env_loading_royal_arch_2x.webp`) or Kubo mascot (`kubo_char_kubo_loading_wave_2x.webp`); `KUBO CLASH`, `%` (`tabular-nums`), and captions render in live DOM (`Baloo 2` + `Nunito`).
- [ ] Zero `#000000` shadows, zero `#FFFFFF` card backgrounds, and zero `lucide-react` stock outline leaks (uses `GameIcons.tsx` custom vectors).

**Accessibility & Localization**
- [ ] Every interactive element passes `>= 48px × 48px` (`>= 48dp`) touch target verification with `>= 8px` spacing.
- [ ] All text and non-text progress controls meet WCAG 2.1 AA contrast (`>= 4.5:1` text, `>= 3.0:1` UI; `#f8fafc`/`#fde047` on `#0b163b` verified `> 13:1`; `#451a03` on gold CTA `>= 6.97:1`).
- [ ] `prefers-reduced-motion: reduce` stops idle Kubo wave & motes, sets progress sweep to instant, and skips the `250ms` reveal pad (`0ms` cut to `HomeScreen`).
- [ ] All 11 languages (`en`, `tr`, `de`, `fr`, `es`, `pt`, `ru`, `ar`, `ja`, `ko`, `zh`) render without truncation or overlap; `ar` switches `dir="rtl"`, mirrors top utility bar and progress `transform-origin`, and isolates `.tabular-nums` `%` LTR.
- [ ] Screen reader (`TalkBack` / `VoiceOver`) announces milestone steps (`aria-valuenow`) without per-frame chatter and traps focus inside active recovery/language modals.

---

## 15. Open Questions

| Question | Owner | Deadline | Resolution / UX Recommendation |
| :--- | :--- | :--- | :--- |
| **1. First-Time Auto-Enter vs. Explicit `PLAY NOW` Tap Gate?** | Game Designer + UX Designer | Phase 2 `/design-system` | **Recommendation (Pending User Sign-off)**: Auto-enter `HomeScreen` at `100%` for returning & non-gated first-time players (matching `HomeScreen`'s `PLAY NOW` primary focus and `<= 1.2s` target), showing an explicit `PLAY NOW` / `Continue` CTA button on `LoadingEntryScreen` only when the player opens Language Picker or resolves a consent/recovery gate. |
| **2. Dedicated Boot Art Asset Filenames & Sizes** | Art Director (`art-bible`) | Phase 2 Asset Spec | **Resolved in Manifest (`ASSET-001` & `ASSET-010`)**: `kubo_env_loading_royal_arch_2x.webp` (`<= 85 KB`) and `kubo_char_kubo_loading_wave_2x.webp` (`<= 28 KB` `.webp` or `<= 6 KB` inline SVG) ensure M4 decodes cleanly inside `1.2s`. |
| **3. Missing Upstream UX Reference Docs** | UX Designer + Producer | Phase 2–3 | `design/art/art-bible.md` (`v3.0`) is now created and Art-Director approved. `design/player-journey.md` and `design/accessibility-requirements.md` will be authored alongside Phase 2/3 specs. |
| **4. `loadProfile()` Corrupt Save Quarantine Flag** | Lead / Gameplay Programmer | Phase 3 Architecture | Extend `loadProfile()` in `src/systems/economy.ts` to return a `corruptBackupSaved?: boolean` status instead of silently returning `createDefaultProfile()` inside `catch {}` (`economy.ts:525-528`), and persist raw corrupt string in `kuboclash_profile_corrupt_backup_v1`. |
