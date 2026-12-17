# KuboClash — Brownfield Adoption & Stage Detection Plan (`/adopt` + `/project-stage-detect`)

> **Generated:** 2026-12-17 (`studio/phase-0` @ `v2-2d-baseline` / `e30b8b4`)  
> **Project:** KuboClash (`com.kuboclash.game`)  
> **Current Stack:** React 19 + TypeScript 5.8 + Vite 6 + HTML5 Canvas 2D + Capacitor 8 (Android) + Node/WebSocket (`server/`)  
> **Installed Unity Target (Optional Decision):** Unity `6000.7.0f1` (no `C:\Projeler\kuboclash-unity` repo created yet; awaiting Phase 0 Decision Gate)

---

## 1. Setup & Environment Verification

### Global Antigravity Plugins (`C:\Users\Furka\.gemini\config\plugins\`)
Verified live via Antigravity `GetAllPlugins` and disk inspection:
- **`claude-game-studios`** (`v2026.06.01`): **182 skills**, **55 agents** (GameStudio framework, upgraded; duplicate `Claude-Code-Game-Studios` archive skipped).
- **`aso-skills`** (`v1.1.1`): **40 skills** (Google Play / App Store ASO).
- **`ua-skills`** (`v1.0.0`): **24 skills** (Paid UA: Google UAC, Meta, TikTok, ASA).
- **`game-creator`** (`v1.3.0`): **31 skills**, **4 agents** (uses `game-qa-runner` / `game-reviewer` / `promo-video` patterns; Phaser/Three/Play.fun excluded for KuboClash).
- **`agentic-gamedev-curated`** (`v1.0.0`): **20 curated skills** (`gamedev-router`, `unity-*`, `game-ui-ux`, `game-feel`, `audio-design`, `particle-system`, `gamedev-performance-optimization`, `mobile-security-coder`, `i18n-localization`, `gdpr-compliance`, `data-privacy-controls`, `privacy-by-design`, `android-ui-journey-testing`, `app-store-optimization`).
- **Blender MCP:** Permanently stopped & removed from gameplay visual pipeline per user rule.

### Workspace (`kuboclash-repo/`) vs GameStudio Layout
- **`.agents/skills/`:** `61` pre-existing web/Capacitor workspace skills (note: 6 names — `android-ui-journey-testing`, `app-store-optimization`, `audio-design`, `game-feel`, `game-ui-ux`, `mobile-security-coder` — overlap with global `agentic-gamedev-curated`; workspace precedence overrides global per `agy-customizations`).
- **`.agents/docs/`:** `MISSING` inside `kuboclash-repo/` (available via installed GameStudio archive/plugin, not yet copied into repo root).
- **`AGENTS.md` / `CLAUDE.md`:** `MISSING` at repo root (pre-existing docs sit at `README.md`, `HANDOFF.md`, `PROJECT_CONTEXT.md`, `docs/*.md`).
- **Android Tooling & Device:** `adb` installed (`C:\Users\Furka\AppData\Local\Android\Sdk\platform-tools\adb.exe`), currently **`0` devices attached** (real-device thermal/gfxinfo profiling pending device connection).
- **Unity Tooling:** Unity Editor **`6000.7.0f1`** installed (`Unity Hub.exe` not detected at default path; `C:\Projeler\kuboclash-unity` does not exist yet).

---

## 2. Project Stage Detection (`/project-stage-detect`)

- **Authoritative `production/stage.txt`:** `MISSING`
- **Heuristic Detection from Codebase:**
  - `src/` contains **93** `.ts`/`.tsx` files + **9** `server/` `.ts` files + **23** Vitest test files (`139` passing tests) + signed-pipeline-ready Android Gradle wrapper (`android/app/build/outputs/bundle/release/app-release.aab`, `10.65 MB`, dated `2026-12-15`).
  - **Inferred Technical State:** Brownfield **Live / Closed-Test Web+Capacitor Build (Post-Phase 1 Security & Phase 2 Balance Hardening)** transitioning into GameStudio governance — **AND** evaluating a fork/migration decision (`Unity 6000.7.0f1` vs `React/Canvas/Capacitor optimization`).

---

## 3. `/adopt` Format & Compliance Audit

### Existing Artifacts Audited
| Artifact Type | Found in Repo | GameStudio Compliance Status |
|---|---|---|
| **GDDs (`design/gdd/`)** | None existed before Phase 0 (`docs/game_design_and_architecture.md` is legacy narrative/non-template) | Created Phase 0 reverse-GDD baseline: `design/gdd/systems-index.md` + `design/gdd/core-systems-reverse.md` (need expansion per system in Phase 2) |
| **ADRs (`docs/architecture/adr-*.md`)** | `0` formal GameStudio ADRs | Missing `## Status`, `## ADR Dependencies`, `## Engine Compatibility`, `## GDD Requirements Addressed` |
| **Epics / Stories (`production/epics/`)** | `0` formal Epic/Story files (prior tracking used `docs/BACKLOG.md` & `docs/STATE.md`) | Missing (`production/` directory not bootstrapped) |
| **Governance & Infra** | `AGENTS.md`, `.agents/docs/technical-preferences.md`, `tr-registry.yaml`, `control-manifest.md`, `sprint-status.yaml`, `stage.txt`, `review-mode.txt`, `docs/engine-reference/` | All missing inside `kuboclash-repo` |

### Prioritized Gap Classification

#### BLOCKING (Must resolve if running automated GameStudio pipeline skills)
- [ ] **Missing `AGENTS.md` and `.agents/docs/` inside active project repo** — GameStudio coordination rules, director gates, and templates live in the GameStudio package, not inside `kuboclash-repo/` (or new `kuboclash-unity` repo). Fix: copy/adapt after Phase 0 Engine Decision Gate (~15 min).
- [ ] **Unconfigured Engine in `.agents/docs/technical-preferences.md`** — Engine choice (`Unity 6000.7.0f1` vs `React 19 + Canvas 2D + Capacitor 8`) must be locked by User before Phase 1–3 (~15 min post-decision).

#### HIGH (Blocks Phase 2–5 GameStudio skill generation)
- [ ] **Missing `docs/engine-reference/[engine]/VERSION.md`** — Required before Phase 3 ADRs so deprecated APIs are guarded (~30 min post-decision).
- [ ] **Missing formal Architecture Blueprint & ADRs (`docs/architecture/architecture.md`, `adr-*.md`, `tr-registry.yaml`, `control-manifest.md`)** — Will be produced in Phase 3 via `/create-architecture`, `/architecture-decision`, `/architecture-review`, `/create-control-manifest` (~1 session).
- [ ] **System GDD coverage incomplete** — Phase 0 reverse-documented `core-systems-reverse.md`; individual system GDDs (VS/MMR, Adventure, Kubo Pass, Wheel/Piggy Bank, Shop/IAP, Ads, Clubs) required in Phase 2 via `/map-systems` + `/design-system` (~1–2 sessions).
- [ ] **Workspace `.agents/skills/` cleanup (`61` legacy skills)** — `threejs-3d-graphics`, `ai-game-art-generation`, and duplicate `app-store-optimization` / `game-feel` / etc. shadow global plugins and reference rejected 3D/Blender/old patterns. Clean/align after Phase 0 decision (~15 min).

#### MEDIUM (Tracking & quality pipeline gaps)
- [ ] **Missing `production/stage.txt`, `production/review-mode.txt`, `production/sprint-status.yaml`** — Bootstrap in Phase 1/3 once Phase 0 passes (~10 min).
- [ ] **Missing `design/art/art-bible.md` (GameStudio 9-section template) & `design/ux/` specs** — Legacy `docs/ART_BIBLE.md` and `docs/DESIGN_SYSTEM.md` exist outside `design/`, need Phase 1 `/art-bible` and Phase 4 `/ux-design` alignment.
- [ ] **Monolithic UI files in legacy web codebase** — `src/ui/PlayArena.tsx` (`2,995` lines) and `src/ui/App.tsx` (`2,357` lines) violate single-owner modular rules if staying on Web/Capacitor.

#### LOW
- [ ] **Legacy `docs/` archive cleanup (`docs/legacy/` vs active `docs/`)** — Organize older `STATE.md`/`HANDOFF.md`/`AGENT_PLAN.md` snapshots cleanly once Phase 0 decision is locked.

---

## 4. Adoption Execution Sequence (Pending Phase 0 Decision Gate)

1. User resolves **Phase 0 Engine Decision Gate** (`Unity 6000.7.0f1` separate repo `C:\Projeler\kuboclash-unity` vs `React/Canvas/Capacitor` in `kuboclash-repo`, plus optional physical Android ADB thermal measurement).
2. Bootstrap `AGENTS.md`, `.agents/docs/`, `production/stage.txt` (`Concept`), and `production/review-mode.txt` (`lean` or `full`).
3. Execute Phase 1 (`/brainstorm` light + `/art-bible` with visual tool confirmation + `/asset-spec`).
4. Execute Phase 2 (`/map-systems` + per-system `/design-system` + `/review-all-gdds`).
5. Execute Phase 3 (`/setup-engine` + `/create-architecture` + `/architecture-decision` + `/create-control-manifest` + golden test parity).
