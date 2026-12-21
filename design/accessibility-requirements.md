# Accessibility & Localization Requirements (`design/accessibility-requirements.md`)

- **Last Updated:** 2026-12-17
- **Branch / Stage:** `studio/phase-2` (`Systems Design`)
- **Authoritative Token & Spec Sources:** [src/design/tokens.ts](file:///C:/Users/Furka/.gemini/antigravity/scratch/kuboclash-repo/src/design/tokens.ts), [art-bible.md](file:///C:/Users/Furka/.gemini/antigravity/scratch/kuboclash-repo/design/art/art-bible.md) (§4, §9), [loading-entry-ux-spec.md](file:///C:/Users/Furka/.gemini/antigravity/scratch/kuboclash-repo/design/ux/loading-entry-ux-spec.md) (§11, §14), [asset-manifest.md](file:///C:/Users/Furka/.gemini/antigravity/scratch/kuboclash-repo/design/assets/asset-manifest.md) (§4)

---

## 1. Color Contrast Standards (WCAG 2.1 AA+ Game Standard)

| Surface / Text Pair | Foreground Hex (`tokens.ts`) | Background Hex (`tokens.ts`) | Minimum Ratio | Compliance Rule |
|---|---|---|---|---|
| **Matte Slate-Stone Card Primary Ink** *(Canonical Modal/Row Surface per `art-bible.md` §4)* | `inkDark` (`#111e42` / `#1A2B5C`) | Matte Slate-Stone (`#dce6f7 → #c7d6ee`) | **`>= 9:1`** | Mandatory on all modal cards, quest titles, shop headers (Warm Cream `#FFFDF5 → #F3EAD8` is accent/highlight-only) |
| **Matte Slate-Stone Secondary Ink** | `inkMid` (`#52648E`) | Matte Slate-Stone (`#c7d6ee`) | **`>= 4.5:1`** | Subtitles, tier labels, legal helper copy |
| **Royal Sapphire Backdrop Copy** | `inkOnDark` (`#f8fafc`) / `goldTop` (`#fde047`) | `royalDeep` (`#091436` / `#0b163b`) | **`>= 13:1`** | Boot screen, HUD scores, `.game-stroke` `#0c183e` over scenes |
| **Forged Gold Primary CTA** | Deep Amber (`#451a03`) / `#1A2B5C` | `goldTop → goldBottom` (`#fde047 → #f59e0b`) | **`>= 6.97:1`** | Primary action buttons (`HEMEN OYNA`, `Rövanş`) |
| **Board Blocks vs Empty Recess** | `BLOCK_PALETTE_TOKENS[0..6]` | `cellEmpty` (`#1b2a59`) / `recessBg` (`#111c40`) | **`>= 3.0:1`** | Reinforced by `1.35px` dark-navy cell strokes (`zero #000000`) |

---

## 2. Colorblind Safety (Never Rely on Color Alone)

### 2.1 7 Ceramic Block Micro-Emblems (`BLOCK_PALETTE_TOKENS` & `drawBlock.ts`)
Every playable block color pairs distinct hue/luminance with a deterministic debossed/ivory geometric emblem rendered at `bs >= 10` across all `16` `BLOCK_SKINS` and `PieceMini` tray pieces:

| Index | Token ID | Label | Surface Hex | `MicroEmblemKind` (`tokens.ts:12`) |
|---:|---|---|---|---|
| `0` | `sky` | Gök Safir | `#38bdf8` | `dot` (center disc) |
| `1` | `rose` | Mercan Gül | `#fb7185` | `diamond` (4-point diamond) |
| `2` | `amber` | Kraliyet Altını | `#fbbf24` | `bar` (horizontal capsule) |
| `3` | `emerald` | Zümrüt Yeşili | `#34d399` | `ring` (hollow circle) |
| `4` | `violet` | Ametist Taşı | `#a78bfa` | `cross` (plus stroke) |
| `5` | `orange` | Kehribar Turuncu | `#fb923c` | `chevron` (upward caret) |
| `6` | `teal` | Turkuaz Seramik | `#2dd4bf` | `twin` (dual horizontal dots) |

### 2.2 Mandatory Phase 4 Parities & Special Silhouettes
- **VS Opponent `mini-board` Parity (`asset-manifest.md` §4.2):** `PlayArena.tsx:2206-2218` currently renders 64 flat colored DOM `<div>` cells without emblems. Converting `.mini-board` to a lightweight `<canvas>` both removes `64`-node DOM churn per bot tick and supports colorblind contrast/emblems.
- **Special Blocks (Grayscale Distinct):** `bomb` (sphere + lit fuse), `prism` (8-point star facet), `ice` (`2`-HP solid frost crystal vs **`iceHp === 1` visibly cracked thaw visual** per `PROP-08`), `gold_cup` (chalice crest).
- **Drop Previews:** Valid snap = sky tint (`rgba(125,211,252,0.45)`) + bright rim; pre-clear line = golden glow (`#fde047`); invalid = coral tint (`#fb7185`) + distinct haptic reject.

---

## 3. Touch Targets, Viewports & Typography

- **Minimum Touch Target:** **`>= 48dp × 48dp`** (`SPACING_TOKENS.touchMin`) with **`>= 8px`** inter-control spacing (`SPACING_TOKENS.s8`). Phase 4 must upscale existing compact controls (`36–38px` `.pin-btn`, `.modal-inline-close`) to `>= 44–48dp`.
- **Safe Areas:** Honor `--kc-safe-top`, `--kc-safe-bottom`, `--kc-safe-left`, `--kc-safe-right` (`env(safe-area-inset-*)`), zeroing top overlay padding when `html[data-statusbar-overlay='false']`.
- **Mandatory 5-Viewport Matrix:** `360×640` (compact portrait), `390×844`, `412×915`, `768×1024` (Tablet Portrait), `1024×768` (Tablet Landscape) — zero horizontal overflow, zero unintentional scroll/overlap.
- **Typography (`TYPOGRAPHY_TOKENS`):** Bundled `Baloo 2` (display) + `Nunito` (body, `xs = 12px` minimum body size, `sm = 14px` primary labels, `tabular-nums` for all scores/timers/trophies/`%`). Primary showcase headings (`"Kraliyet Arenası"`) must never clip with ellipsis (`...`).
- **11-Language & Arabic (`ar`) RTL:** All text renders live in DOM/Canvas (zero baked text in assets). Switching to `ar` updates `<html dir="rtl">`, mirrors top utility bars, navigation order, directional arrows, and progress `transform-origin: right`, while isolating `.tabular-nums` scores/timers LTR.

---

## 4. Motion, Audio Redundancy & Screen Readers

- **Reduced Motion & Eco Mode:** Honor `@media (prefers-reduced-motion: reduce)` and `[data-graphics="eco"]`: disable floating motes, idle tray sway, camera shake (`shakeMax: 15 -> 0`), radial flares, and passive `12 FPS` special-tile shimmer while keeping instant clear/placement visual state transitions.
- **Muted / Deaf Playability:** Audio (`src/render/audio.ts`) and Haptics (`@capacitor/haptics`) toggle independently in Settings; every critical gameplay state (`combo`, `graceUsed === 2`, `clear`, `win/loss`, `BOT RAKİP`) has full visual redundancy so sound-off players lose zero tactical cues.
- **Screen Readers (`TalkBack` / `VoiceOver`):** Purely decorative illustrations (`Kubo` poses, ambient crests) carry `aria-hidden="true"`. Loading progress (`role="progressbar"`, `aria-valuenow` stepped at `M1..M5` milestones) and error/recovery cards (`role="alertdialog"`, focus trap) avoid per-frame chatter.
