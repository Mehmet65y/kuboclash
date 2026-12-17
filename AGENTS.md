# KuboClash — Game Studio Agent Architecture

Indie mobile puzzle + 1v1 VS game managed through GameStudio's coordinated agent hierarchy.
User communications are concise Turkish (`Türkçe`); player-facing copy is localized across 11 languages.

## Harness Compatibility

- Treat `AGENTS.md` as the common repository instruction entrypoint.
- Treat `.agents/docs/` as the governance & template source (`coordination-rules.md`, `director-gates.md`, `workflow-catalog.yaml`, `templates/`).
- Treat `.agents/skills/` (workspace) plus enabled Antigravity global plugins (`claude-game-studios`, `aso-skills`, `ua-skills`, `game-creator`, `agentic-gamedev-curated`) as the active skill & subagent set.
- **Blender & Blender MCP are permanently disabled** for this repository. All visuals use HTML5 Canvas 2D, custom inline SVG, CSS, `.webp` scenes, or verified 2D artwork (never with baked text).

## Locked Technology Stack (Option B — Confirmed Phase 0 Gate)

- **Engine / UI Runtime**: React `19.1.0` + TypeScript `5.8.3` + HTML5 Canvas 2D (`BoardCanvas.tsx`, `drawBlock.ts`, `vfx.ts`) + Vite `6.3.5`
- **Mobile Shell**: Capacitor `8.6.3` (Android SDK 36, `minSdk 24`, Billing `8.0.0`, AdMob `8.5.1` + UMP)
- **Backend**: Node.js + WebSocket (`ws@8.23.1`) + Upstash KV (`server/`)
- **Testing & Sim**: Vitest `3.1.4` (`pnpm test`, `23` files / `139` tests) + deterministic balance simulator (`pnpm run sim`)
- **Version Control**: Git (`overhaul/v2` baseline tag `v2-2d-baseline` @ `e30b8b4`; phased feature branches `studio/phase-*`)
- **Asset Pipeline**: 2D Canvas procedural offscreen sprites (`<= 1.5x` DPR), custom vector SVG (`GameIcons.tsx`), 1x/2x transparent `.webp`/`.png` with `docs/PROVENANCE.md` commercial-license tracking, zero baked text

## Engine Version Reference

@docs/engine-reference/capacitor-canvas/VERSION.md

## Technical Preferences

@.agents/docs/technical-preferences.md

## Coordination Rules

@.agents/docs/coordination-rules.md

## Non-Negotiable Repository Rules

1. **Secrets Hygiene**: Never read, print, log, or commit `*.jks`, `*.keystore`, `keystore.properties`, `.env*`, `google-services.json`, or API keys.
2. **Play Console / Live Infra / Real Prices**: Always ask the user before uploading to Play Console, deploying servers, enabling paid services, or changing `priceTRY`.
3. **Zero Baked Text in Art**: Visual assets contain zero text, numbers, or player names; all text renders dynamically with localized tabular fonts.
4. **Honest Monetization & Fair Play**: No fake countdowns/discounts, no dark patterns, wheel odds disclosed pre-spin, honest bot disclosure in VS.
5. **Save Compatibility**: Preserve `kuboclash_profile_v1` schema compatibility with versioned migrations and tests.
6. **File Ownership & Gates**: Single writer per file (`App.tsx`, `PlayArena.tsx`, `styles/*.css` locked sequentially); `/gate-check` at every phase end; wait for user approval before advancing phases.
7. **Evidence Required**: Every task ships with observed tests (`pnpm test`, `pnpm run build`), measurements, or screenshots.

## Coding Standards

@.agents/docs/coding-standards.md

## Context Management

@.agents/docs/context-management.md
