---
name: kuboclash-block-puzzle
description: Specialized playbook for Block Blast-style 8x8 block puzzle UI, tactile 2.5D jewel blocks, combo/streak VFX, procedural Web Audio SFX, Capacitor Android optimization, and fair 1v1 VS multiplayer in KuboClash. Use when updating menus, themes, block skins, board VFX, sounds, scoring, or VS modes.
---

# KuboClash Block-Puzzle Craft

Use this skill alongside `mobile-game-dev`, `game-feel`, `puzzle-genre`, `sound-effects`, `shaders`, and `3d-ui` whenever modifying visuals, menus, board juice, or audio in KuboClash.

## Core Architecture Map

- **Board & Puzzle Logic (Pure Engine):**
  - `src/engine/board.ts` — 8x8 grid resolution, line/column clearing, bomb/prism/ice specials, `encodeMiniBoard` / `decodeMiniBoard` live VS sync.
  - `src/engine/pieces.ts` — Polyomino shapes (up to 5x1 / 1x5 / 3x3), seeded tray generation (`strictSeeded` for fair VS).
  - `src/engine/scoring.ts` — Combo streaks, multipliers, classic trophies, and VS reward calculation (`ranked`, `public_room` 0 MMR / 50% trophies, `private_room` 0 MMR / 40% trophies).
- **2.5D Canvas Rendering, VFX & Audio:**
  - `src/design/tokens.ts` — 135-degree top-left key light, palette-tinted shadows (no pure `#000000`), streak phase visuals (Phases 1-5), spacing ratios, and 60 FPS particle/shake budgets.
  - `src/render/drawBlock.ts` — Offscreen cached 4-bevel 2.5D jewel tiles, micro-emblems, and special tile art (`ice`, `bomb`, `prism`). Always keep block padding & cast shadow strictly inside cell bounds.
  - `src/render/BoardCanvas.tsx` — 8x8 carved socket board, hover ghost preview, clearing-line glow preview.
  - `src/render/PieceMini.tsx` — Dynamic `fitPieceCellSize` so 5-cell pieces never overflow `.tray-slot` or `.hold-slot`.
  - `src/render/vfx.ts` — Staggered line clears, theme motifs, shockwaves, lightning beams, floating praise popups.
  - `src/render/audio.ts` — Zero-asset Web Audio API synthesizer for skin-aware placement, cascading combo pitch scales, explosions, and victory cues.
- **Menus, Themes & Live 1v1 VS:**
  - `src/ui/HomeScreen.tsx`, `src/ui/VsLobbyScreen.tsx`, `src/ui/ShopScreen.tsx`, `src/ui/PlayArena.tsx`, `src/styles.css`.
  - `server/matchmaker.ts` — Live rooms (`vs:room_create`, `vs:room_join`, `vs:room_start`), ranked queue, and real-time `vs:opponent_progress` relay.

## Block Blast-Style Quality Rules

1. **Tactile Board Readability First:** Keep empty sockets clearly recessed (`#cellEmpty` / `#cellEmptyInner`) and placed blocks inset inside their cell margins (`blockMarginRatio: 0.055`, shadow clamped inside cell).
2. **Dynamic Slot Containment:** Every bottom tray & reserve (`hold`) piece must pass through `fitPieceCellSize` measured against real container bounds so `h5` / `v5` / `sq3` never clip or overflow on portrait mobile screens (`360px-440px`).
3. **Layered Game Feel (Juice):** Tie every clear/combo tier to synchronized visual + audio escalation (squash-and-stretch, staggered clear wave, trauma shake, floating callout, rising pitch SFX) while capping particles per frame (`VFX_BUDGET_TOKENS`) for budget Android WebViews.
4. **Menu Polish Without Clutter:** Keep VS in-game HUD rows compact and single-line (`white-space: nowrap`), keep Royal Cobalt + Matte Ceramic contrast readable, and verify all layout changes at `390x844` mobile viewport.
5. **Verification Gate:** After any change, run `pnpm test` and `pnpm run build`; for UI/VS changes verify live behavior in browser and sync mobile builds with `pnpm run android:sync`.
