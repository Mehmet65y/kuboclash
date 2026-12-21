# KuboClash — Control & Input Manifest (`docs/architecture/control-manifest.md`)

- **Project:** KuboClash (`com.kuboclash.game`)
- **Last Updated:** 2026-12-21
- **Branch / Stage:** `studio/phase-3` (`Architecture`)
- **Platforms:** Android Mobile Touch (Primary, Capacitor 8 WebView, Portrait `9:16`) + Desktop/Tablet Mouse & Keyboard (Secondary Web)
- **Authoritative Anchors:** [accessibility-requirements.md](../../design/accessibility-requirements.md), [loading-entry-ux-spec.md](../../design/ux/loading-entry-ux-spec.md), [core-puzzle-and-pieces.md](../../design/gdd/core-puzzle-and-pieces.md), [ADR-01](./ADR-01-option-b-perf-and-module-split.md)

---

## 1. Core Gameplay Touch & Pointer Contract (`PlayArena`)

KuboClash uses a single-finger, zero-latency drag-and-drop input model built on unified W3C `PointerEvent` (`pointerdown`, `pointermove`, `pointerup`, `pointercancel`) with `setPointerCapture` so fast thumb sweeps outside the tray never drop the active piece.

| Action | Primary Touch Gesture | Secondary Mouse / Keyboard | Visual Feedback | Haptic & Audio Feedback | Hot-Path Performance Rule |
|---|---|---|---|---|---|
| **Pick Up Piece** | `pointerdown` on any tray slot (`>= 48dp` hit zone, `touch-action: none`) | Left-click drag on tray slot; Keys `1`, `2`, `3` select tray piece (accessibility/desktop) | Piece scales `1.0 -> 1.08×` with vertical finger-clearance lift offset (`-54px` to `-72px` on touch; `0px` on mouse) so thumb never occludes placement cells | `haptics.lightImpact()` + `sound.playPickUp()` | Uses imperative `dragOverlayRef.style.transform = translate3d(...)`; **zero `filter: drop-shadow`**, **zero React re-render per pixel** |
| **Hover / Snap Over Board** | Continuous `pointermove` across 8×8 `BoardCanvas` | Mouse move / Arrow keys (`↑ ↓ ← →`) step selected piece cell-by-cell | Valid cell: sky tint (`rgba(125,211,252,0.45)`) + crisp rim; Pre-clear line preview: forged-gold highlight (`#fde047`); Invalid: coral tint (`#fb7185`) | `haptics.selectionTick()` + throttled `sound.playSnapTick()` (`>= 45ms` cooldown) only when `(row, col)` changes | Pushes `hoverCoord` via `BoardCanvas` imperative ref (`ADR-01`), **not** `PlayArena` `setHoverCoord` React state |
| **Place Piece** | `pointerup` over valid board cells | Mouse release / `Enter` or `Space` | Ceramic settle squash (`120ms`), line-clear wave + particles (`<= 48` high / `<= 32` med / `<= 20` low), score roll-up via `AnimatedScoreValue` leaf ref | `haptics.mediumImpact()` (placement) / `heavyImpact()` (multi-line clear) + `sound.playPlace()` / `playClear(combo)` | Synchronous board mutation in `src/engine/board.ts`; zero root-arena `setDisplayScore` rAF ticks |
| **Cancel / Return to Tray** | Release outside board or over invalid cells; or `pointercancel` (OS notification / palm reject) | Release outside board / `Esc` | Smooth `140ms` ease-out return (`0ms` reduced motion) to original tray slot | Subtle `sound.playInvalid()` + `haptics.lightReject()` only if dropped onto occupied cells (silent on tray return) | Multi-touch guard: ignore secondary `pointerId` while `activePointerId !== null` |
| **Activate Ability (`Rotate` / `Reroll` / `Bomb`)** | Tap `>= 48dp` ability button in bottom tactical dock (`>= 8px` gap) | Click button / Keys `R` (Rotate), `E` (Reroll), `B` (Bomb) | `Rotate` / `Bomb` enter targeted selection state with clear pulsing border + cancel chip; `Reroll` swaps tray immediately (`'hold'` permanently retired per `PROP-08`) | `haptics.mediumImpact()` + distinct ability SFX | Disabled and hidden in **1v1 VS** mode (`vs-mmr-leagues.md`) |
| **Bomb Target Placement** | Tap any occupied cell on 8×8 board while `Bomb` mode active | Click cell / Arrow keys + `Enter` | 3×3 blast reticle preview (`#fb7185` / `#fde047` ring) showing affected tiles (including 1-hit ice pierce per `PROP-08`) | `haptics.heavyImpact()` + `sound.playBomb()` | Tapping Bomb button again or Hardware Back cancels Bomb targeting without consuming charge |
| **Pause / Resume** | Tap top Pause button (`>= 48dp`) or Android Hardware Back | Click Pause / `Esc` or `P` | Opens Matte Slate-Stone Pause modal (`rgba(8,14,36,0.78)` scrim, **zero `backdrop-filter: blur`**); suspends Classic/Adventure timers (VS live timer continues server-side with warning) | `haptics.selectionTick()` | Voluntary Pause -> Restart requires `score >= 150` or `moves >= 5` to prevent 1-move Piggy Bank farming (`PROP-07`, `H-06`) |

---

## 2. Screen & Modal Navigation Controls

| Screen / Overlay | Primary Interactive Controls (`>= 48dp`, `>= 8px` gap) | Scroll / Gesture Rules | Focus & Accessibility Rules |
|---|---|---|---|
| **Loading & Entry (`LoadingEntryScreen`)** | `BootLanguagePill` (`>= 48dp`), optional `GuestPlayCta` (`52dp`), tap-to-skip gentle `250ms` settle at `100%` | Zero viewport scroll across all 5 viewports (`360×640` to `1024×768`) | `role="progressbar"` stepped at `M1..M5`; `aria-hidden="true"` on decorative Kubo art |
| **Home (`HomeScreen`)** | Hero `PLAY NOW` (`HEMEN OYNA`), Mode selector (`Classic`, `Adventure`, `1v1 VS`), Bottom Nav (`Home`, `Shop`, `Leaderboard`, `Daily/Pass`, `Profile`), Settings gear | Vertical scroll only if needed on `360×640`; zero horizontal overflow | `"Kraliyet Arenası"` and all primary headings must never truncate with `...` |
| **1v1 VS Lobby (`VsLobbyScreen`)** | Tier selector, `FIND MATCH`, Private Room Create/Join code input, explicit `"Bot Antrenmanı"` / `"İptal"` buttons on `3.5s` handover (`PROP-03`) | Standard vertical list scroll (`overscroll-behavior: contain`) | Cancel button remains `>= 48dp` and immediately aborts queue/WS search |
| **Shop & Modals (`ShopScreen`, `LuckyWheelModal`, `PiggyBankModal`, `KuboPassModal`, `SettingsModal`, `ClubModal`)** | Tabs, Buy/Equip buttons, Close (`×`) button upscaled to `>= 48dp`, Wheel Spin (`>= 52dp`), Club `'Solo / Bot Takviyeli'` toggle (`PROP-10`) | Internal modal body scrolls only (`max-height: 84dvh`); header and primary CTA remain pinned | Dialog focus trap + `role="dialog"` / `role="alertdialog"`; `Esc` or scrim tap closes non-critical modals |
| **Classic Revive Card (`ClassicReviveCard`)** | Dismissible bottom card after `1100ms` loss reveal: `Watch Ad & Revive` (`>= 48dp`) + `Finish Run` (`>= 48dp`) | Non-scrolling bottom sheet | Never blocks the board during the `1100ms` loss inspection window (`PROP-08`, Feedback #38) |

---

## 3. Touch Target, Spacing & Safe-Area Invariants

1. **Minimum Hit Area:** Every interactive button, pill, modal close icon (`.modal-inline-close`, `.pin-btn`), and tray slot must have a touch hit area of **`>= 48dp × 48dp`** (`48px × 48px` CSS px) with **`>= 8px`** inter-control gap (`SPACING_TOKENS.s8`). Visual icons may be `24–32px` inside an expanded transparent hit padding box.
2. **Safe-Area Insets:** All edge-anchored controls respect `--kc-safe-top`, `--kc-safe-bottom`, `--kc-safe-left`, `--kc-safe-right` (`env(safe-area-inset-*)`). When `html[data-statusbar-overlay='false']` is set on Capacitor Android, `--kc-safe-top` resolves to `0px` to avoid double padding.
3. **One-Handed Thumb Ergonomics:** Tray pieces, ability dock, primary `HEMEN OYNA` CTA, and `ClassicReviveCard` live inside the lower `35%` thumb zone across `360×640`, `390×844`, and `412×915`.

---

## 4. Android Hardware Back & `Esc` Priority Stack

Handled centrally by `useHardwareBack.ts` (`@capacitor/app` `backButton` listener + `keydown` `Escape` on Web) in strict top-down priority order:

| Priority | Active State | Hardware Back / `Esc` Behavior |
|---:|---|---|
| 1 | Critical Boot (`0%–90%`) or `billingBusy === true` | **No-op** (prevents corrupting boot hydration or abandoning an in-flight Google Play verify/consume flow) |
| 2 | Blocking Alert (`CorruptSaveRecoveryCard`, `PrivacyConsentGateCard`, `ErrorBoundary`) | **No-op** (requires explicit button choice to prevent data loss) |
| 3 | Any Open Modal / Popover (`Settings`, `LanguagePicker`, `Shop Inspector`, `Club`, `Pause`, `ExitConfirm`) | Dismisses the topmost modal cleanly |
| 4 | Active `PlayArena` with `Bomb` or `Rotate` targeting active | Cancels ability targeting without consuming charge |
| 5 | Active `PlayArena` (`Classic` / `Adventure` / `VS`) | Opens `Pause` modal (or Forfeit confirmation in live `1v1 VS`) |
| 6 | Secondary Tab Screen (`Shop`, `VsLobby`, `Leaderboard`, `AdventureMap`) | Navigates back to `HomeScreen` |
| 7 | `HomeScreen` (Root) | Opens `ExitConfirmModal` (`"Oyundan çıkmak istiyor musun?"`); confirming calls `App.exitApp()` on Android |

---

## 5. RTL (`ar`), Reduced Motion & Muted/Accessibility Parity

- **Arabic (`ar`) RTL:** Setting language to `ar` sets `<html dir="rtl">`. Top utility bars, modal close buttons, navigation tab order, back arrows, and `ForgedGoldProgressBar` (`transform-origin: right`) mirror automatically. The 8×8 puzzle board coordinates and `.tabular-nums` numeric counters (score, timer, trophies, MMR) remain LTR-isolated (`dir="ltr"`).
- **Reduced Motion & Eco Graphics:** Under `@media (prefers-reduced-motion: reduce)` or `[data-graphics="eco"]`, piece return transitions snap (`0ms`), screen shake is disabled (`0px`), and drag hover omits pulsing glow while preserving crisp valid/invalid cell tinting.
- **Audio/Haptic Independence:** Sound (`audio.ts`) and Haptics (`@capacitor/haptics`) toggle independently in Settings; every control outcome (valid snap, invalid drop, line clear, combo, bot opponent, low timer, revive availability) has a complete visual cue so muted/deaf players lose zero gameplay information.
