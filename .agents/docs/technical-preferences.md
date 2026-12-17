# Technical Preferences

<!-- Populated for KuboClash Option B (React 19 + HTML5 Canvas 2D + Capacitor 8). -->
<!-- All agents reference this file for project-specific standards and conventions. -->

## Engine & Language

- **Engine**: React `19.1.0` + HTML5 Canvas 2D + Capacitor `8.6.3` (Android) + Node/WebSocket (`server/`)
- **Language**: TypeScript `5.8.3` (strict) + Java (Capacitor native plugins)
- **Rendering**: HTML5 Canvas 2D (`src/render/BoardCanvas.tsx`, `drawBlock.ts`, `vfx.ts`, `<= 1.5x` DPR) + DOM/CSS UI
- **Physics**: Deterministic `8×8` grid simulation (`src/engine/board.ts`, zero continuous physics engine)

## Input & Platform

- **Target Platforms**: Android Mobile (portrait `9:16`, `minSdk 24`–`targetSdk 36`, `com.kuboclash.game`) & Web preview
- **Input Methods**: Touch (primary drag/drop + tap) & Mouse pointer fallback (`PointerEvents`)
- **Primary Input**: Touch single-pointer drag with upward offset & snap-cell preview
- **Gamepad Support**: None
- **Touch Support**: Full (`>= 44px` / `48dp` interactive hit targets, Android safe-area insets)
- **Platform Notes**: Single-portrait mobile layout (`360×640` through tablet `768×1024`); never rely on `backdrop-filter: blur()` or moving `filter: drop-shadow` animations inside Android WebView.

## Naming Conventions

- **Components / Classes**: `PascalCase` (`PlayArena.tsx`, `AnimatedScoreValue.tsx`, `BoardCanvas.tsx`)
- **Functions / Variables**: `camelCase`
- **Signals / Events**: Typed action/event callbacks & WebSocket message unions (`server/matchmaker.ts`)
- **Files**: `camelCase.ts` for logic modules, `PascalCase.tsx` for React UI, strictly lowercase `[a-z0-9_]` `_`-delimited names for new assets (`kubo_<cat>_<name>_<var>.<ext>`)
- **Constants / Tokens**: `UPPER_SNAKE_CASE` (`src/design/tokens.ts`, `VFX_BUDGET_TOKENS`)

## Performance Budgets

- **Target Framerate**: `60 FPS` active play; idle-sleep `0 FPS` when static; `~12 FPS` (`84ms`) passive special-tile pulse
- **Frame Budget**: Legacy 16ms jank target `< 5%` (`P95 <= 16.67 ms` on mid-tier Android `SM-A346E`; spike `f43f944` reduced `39.54% -> 8.55%`)
- **Cold Start & Build Size**: Cold start `<= 2.2s` (observed `~460–521 ms`); Release AAB `<= 18 MB` (observed `10.65 MB`)
- **Memory Ceiling**: Target `< 260 MB` combined PSS (spike reduced `491.6 MB -> 341.0 MB`, continue trimming)
- **Thermal Target**: `Thermal Status: NONE/LIGHT` (`<= +6°C` delta over 15 min)

## Testing

- **Framework**: Vitest `3.1.4` (`pnpm test`) + deterministic simulators (`pnpm run sim`)
- **Minimum Coverage**: `23` test files / `139` passing tests must remain 100% green on every change
- **Required Tests**: Pure engine rules (`board`, `pieces`, `scoring`), billing/restore idempotency, session/WS security, economy & RNG parity, mobile responsive & i18n checks

## Forbidden Patterns

- Blender / Blender MCP 3D asset generation (permanently disallowed)
- Baked text/numbers/labels inside PNG/WebP/SVG art assets
- Calling `setState` at 60 FPS inside root game containers (use isolated leaf refs like `AnimatedScoreValue`)
- Moving CSS `filter: drop-shadow(...)` or `backdrop-filter: blur()` on WebView drag/modal overlays
- Reading, printing, or committing `*.jks`, `keystore.properties`, `.env*`, or `google-services.json`
- Dark-glass neon templates, `#000000` shadows, fake countdowns/discounts, silent bot masquerading

## Allowed Libraries / Addons

- `react@19.1.0`, `react-dom@19.1.0`
- `@capacitor/core@8.6.3`, `@capacitor/android@8.6.3`, `@capacitor/app@8.1.2`, `@capacitor/haptics@8.0.2`, `@capacitor/status-bar@8.0.4`, `@capacitor-community/admob@8.5.1`
- `ws@8.23.1`, `vite@6.3.5`, `vitest@3.1.4`, `typescript@5.8.3`, `tsx@4.23.15`
- *(Note: `lucide-react@0.511.0` is targeted for removal in Phase 4/6 in favor of unified `GameIcons.tsx` SVGs)*

## Architecture Decisions Log

- Phase 3 will produce formal ADRs under `docs/architecture/adr-*.md` anchored on Option B.

## Engine Specialists

### Project Configuration

- **Primary**: `lead-programmer` / `engine-programmer` (HTML5 Canvas 2D + React 19 + Capacitor 8 architecture)
- **Language/Code Specialist**: `gameplay-programmer` (TypeScript engine/systems + Java native plugins)
- **Shader / VFX / Canvas Specialist**: `technical-artist` (`drawBlock.ts`, `vfx.ts`, `BoardCanvas.tsx`)
- **UI Specialist**: `ui-programmer` + `ux-designer` (`src/ui/`, `src/styles/`)
- **Additional Specialists**: `security-engineer` (`server/` + Play Billing + Android), `network-programmer` (`server/matchmaker.ts` + WS), `performance-analyst` (WebView/ADB profiling)
- **Routing Notes**: Unity, Godot, Unreal, Phaser, PixiJS, and Three.js specialists are NOT used on Option B.

### File Extension Routing

| File Extension / Type | Specialist to Spawn |
|---|---|
| `src/engine/*.ts`, `src/systems/*.ts` | `gameplay-programmer` |
| `src/render/*.{ts,tsx}` | `technical-artist` / `engine-programmer` |
| `src/ui/**/*.tsx`, `src/styles/**/*.css` | `ui-programmer` |
| `server/*.ts` | `network-programmer` / `security-engineer` |
| `android/**/*.java`, `AndroidManifest.xml` | `security-engineer` / `devops-engineer` |
| General architecture review | `lead-programmer` |
