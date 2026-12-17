# Game Concept: KuboClash

**Created**: 2026-12-17
**Status**: Designed
**Owner**: Game Designer (Phase 1 `/brainstorm`)
**Package ID**: `com.kuboclash.game`
**Target Stack**: React 19 + TypeScript 5.8 + HTML5 Canvas 2D (60 FPS) + Capacitor 8 (Android) + Node.js HTTP/WebSocket
**Primary References**: [core-systems-reverse.md](file:///C:/Users/Furka/.gemini/antigravity/scratch/kuboclash-repo/design/gdd/core-systems-reverse.md), [PHASE0_BALANCE_AUDIT.md](file:///C:/Users/Furka/.gemini/antigravity/scratch/kuboclash-repo/docs/PHASE0_BALANCE_AUDIT.md), [ART_BIBLE.md](file:///C:/Users/Furka/.gemini/antigravity/scratch/kuboclash-repo/docs/ART_BIBLE.md)

---

## One-Sentence Promise & Elevator Pitch

### One-Sentence Promise
Place polyominoes onto an `8×8` board protected by provably fair 3-piece wave solvability (`S_3`) and chase `12×` Fever combos—either solo in endless/20-stage Adventure runs or head-to-head on identical shared piece streams in 90-second 1v1 VS sprints.

### Elevator Pitch ("Why KuboClash?")
> **KuboClash** is a competitive portrait `8×8` block-placement puzzle where players sculpt multi-line cross-clears under a 2-move combo grace window (`COMBO_GRACE_MOVES = 2`), then prove their speed and pattern sight in mirrored-seed 1v1 VS duels and 20 handcrafted Adventure stages.

**Why KuboClash over pure solo *Block Blast!* and match-3 meta giants?**
- **Versus Pure Solo *Block Blast!***: Pure solo block games nail instant 30-second satisfaction, yet frequently frustrate skilled players with unannounced "brick" trays on crowded boards and offer zero head-to-head competitive stakes or structured progression beyond a single high score. KuboClash protects Classic and Adventure runs with deterministic `S_3` 3-piece wave solvability (`canTrayWaveBeSolved`) and adds real-time **1v1 VS mirrored-seed sprints**, **20 Ice-and-Move-Budget Adventure stages**, and an **8-League MMR climb**.
- **Versus Match-3 Meta Games (*Royal Match*, etc.)**: Match-3 meta hits deliver plush ceramic craft, yet rely on gravity cascades, random refills, pay-to-continue blockers, and heavy narrative/renovation walls between puzzles. KuboClash keeps **100% deterministic zero-gravity spatial clarity** on an `8×8` grid, eliminates energy gates and predatory timers, and channels all progression into **Trophies (`🏆`)**, fair solo tactical abilities (`rotate`, `reroll`, `bomb`), and pure cosmetic craftsmanship.

*(10-Second Test: Drag 3 blocks onto an `8×8` grid to clear rows and columns, hold your combo alive across setup moves to ignite Fever, and race a rival getting the exact same pieces in 90 seconds.)*

---

## Core Identity

| Aspect | Detail |
| :--- | :--- |
| **Genre** | Competitive Spatial Puzzle (`8×8` Polyomino Block Placement + 1v1 Synchronous Sprint) |
| **Platform** | Android Mobile (`com.kuboclash.game`, Capacitor 8, Portrait `9:16` / `max-width: 440px`) & Web Browser |
| **Target Audience** | Casual-to-competitive mobile puzzle players (ages 18–42, 2–5 min sessions, one-handed play) |
| **Player Count** | Solo (Classic Endless, 20-Level Adventure) + 1v1 Online/Bot VS + Asynchronous Leaderboards & Clubs |
| **Session Length** | Core run: **2–5 minutes** (90s VS sprint / single Adventure stage / Classic Fever run); Full session: **10–25 minutes** |
| **Monetization** | Ethical F2P: Trophy (`🏆`) meta-economy, optional `3/day` Rewarded Ads, Kubo Pass (`450🏆` / `₺69.99`), Piggy Bank (`₺29.99`), Cosmetic Bundles (`₺24.99`–`₺199.99`). **Zero pay-to-win in 1v1 VS.** |
| **Estimated Scope** | Live-Playable Core + Phase 1–2 Polish & Re-Architecture (3–6 weeks focused studio milestone on existing codebase) |
| **Comparable Titles** | *Block Blast!* (core `8×8` polyomino placement), *Royal Match* (tactile polish & feedback discipline), *Tetris 99 / Tetr.io* (head-to-head sprint & MMR ladder) |

---

## Core Fantasy & Unique Hook

### Core Fantasy
You are a composed spatial tactician under rising tempo: reading three incoming polyominoes at a glance, intentionally setting up multi-line cross-clears across an `8×8` carved board to ignite a golden **Fever** streak (`Seri` / `Alev`), and outpacing rivals on an identical piece stream where every win feels earned by pattern sight and composure rather than rigged luck.

### Unique Hook ("And Also" Competitive Hook)
> **"It's like *Block Blast!*'s instantly readable `8×8` spatial puzzle, AND ALSO locks both players onto the exact same Mulberry32 piece stream (`strictSeeded: true`) in 90-second 1v1 VS duels—with active abilities disabled, live mini-board radar alerts, and honest bot disclosure."**

How the **"And Also"** hook changes actual gameplay (not just surface dressing):
1. **Dual-Ruleset Integrity**: Solo modes (Classic & Adventure) prioritize **Flow & Recovery** via `S_3` wave solvability, `2`-move grace Fever combos, and paid/earned solo abilities (`rotate`, `reroll`, `bomb`). Competitive 1v1 VS switches to **Pure Symmetric Skill** (`strictSeeded: true`, abilities disabled, `VS_RESCUE_SCORE_PENALTY = 100` on board lock, and speed-bonus multipliers up to `r_time >= 0.60`).
2. **Active Tempo Pressure**: Instead of passively waiting out an endless solo board, VS players read their opponent's live mini-board radar (`KOMBO!`, `SON DÜZLÜK!`, `KURTARMA!`) to decide whether to clear safely or hold for a `+2` streak cross-clear spike.
3. **Shared Trophy Ladder**: Every mode—Classic (`0..25🏆` capped), Adventure (`12/25/40/55★` chests + anti-farm replay `max(2, Δ★ * 5)`), and VS (`ranked` `1.0x`, `public_room` `0.5x`, `private_room` `0.4x`)—feeds one transparent Trophy wallet and seasonal Kubo Pass.

---

## Player Experience Analysis (MDA Framework)

Design flows backward from KuboClash's ranked target emotional experiences to emergent dynamics and concrete rules.

### Ranked Target Aesthetics (What the Player FEELS)

| Rank | MDA Aesthetic | Priority Role | How KuboClash Delivers It |
| :---: | :--- | :--- | :--- |
| **1** | **Challenge** *(Skill Mastery & Competition)* | **Primary** | `8×8` spatial packing without rotation by default; `S_3` wave solvability so losses reflect real misplays; `COMBO_GRACE_MOVES = 2` tactical setup tension; `maxMoves` puzzle budgets in Adventure (`5, 8, 10, 13, 15, 18, 20`); `12×` capped Fever ceiling (`s >= 15`); mirrored-seed 90s 1v1 VS sprints across 8 Leagues (`0..4200+` MMR). |
| **2** | **Sensation** *(Tactile & Audio-Visual Juice)* | **Co-Primary** | `62px` thumb-lift drag responsiveness; crisp `45%` ghost previews + golden pre-clear line indicators; `180ms` placement squash-and-stretch; sequential `19ms`-stepped clear wave (`90ms` `cellFlash` → `220ms` `lineBreak` + particles); pentatonic Web Audio combo escalation; subtle haptics and `tabular-nums` score roll-ups. |
| **3** | **Fellowship** *(Rivalry, Clubs & Honest Social Play)* | **Secondary** | Live 1v1 VS emotes (`İyi!`, `Alev!`, `Eyvah!`, `GG` with mute toggle), instant `vs:rematch_request` loops, public/private rooms, clickable Leaderboard profiles & Friend tags (`✓ Arkadaş`), Weekly Club shared clear targets, and explicit `BOT RAKİP` honesty when live queues fall back after `3.5s`. |
| **4** | **Submission** *(Rhythmic Flow & Low-Friction Unwind)* | **Supporting** | Zero turn timers in Classic Endless; generous 2-move grace window enabling relaxed rhythmic placement; curated painted arena scenery calmed behind the board; quick `2–5` minute sessions with frictionless instant restart and zero forced interstitial ad breaks. |
| 5 | **Expression** | Supporting | 11 curated painted Showcase Themes + 3 seasonal reserves (`curated` vitrine), 16 Block Skins, equippable League Crowns/Tags, and shareable `720×900` PNG Score/Rank Cards. |
| 6 | **Discovery** | Supporting | 3 Adventure worlds (*Buzul Zirvesi*, *Volkan Çekirdeği*, *Zümrüt Saray*) introducing `2`-HP `ice`, `3×3` `bomb`, `2`-cell `prism`, and Gold Fever `gold_cup` mechanics. |
| N/A | **Fantasy / Narrative** | Minimal / Flavor Only | Light playful framing via Kubo mascot and themed arenas; no cutscenes, heavy lore text, or narrative dialogue gates blocking puzzle entry. |

### Key Dynamics (Emergent Player Behaviors)
- **Grace-Window Banking**: Players deliberately leave a nearly-full row or column open for 1–2 placements inside `COMBO_GRACE_MOVES = 2` so the 3rd piece triggers a multi-line or `isCrossClear` burst (`+2` streak jump instead of `+1`), pushing toward `streak >= 6` Fever placement bonuses (`+30%..+150%`).
- **Special-Block Anchoring**: Players route line clears through `bomb` (`140` base, `3×3` AoE, non-chaining) and `prism` (`110` base, up to `2` matching-color bonus clears) tiles at cramped moments to reopen the center `4×4` quadrant rather than firing them immediately on empty boards.
- **Radar Tempo Pivoting (1v1 VS)**: Seeing a rival flash `KOMBO!` or `SON DÜZLÜK!` on the live radar nudges cautious players into high-velocity clear chains (`r_time >= 0.60` lightning win bonus) or calculated `VS_RESCUE_SCORE_PENALTY = 100` resets when trapped.

### Core Mechanics (Systems Generating These Dynamics)
1. **Fixed `8×8` Board & Special Cell Resolution (`board.ts`)**: Row/column clearing, `2`-HP `ice`, `3×3` non-chaining `bomb`, `2`-cell `prism`, All-Clear check (`600 * max(1, 0.7 * M_s)`), and wire mini-board encoding.
2. **Deterministic `S_3` / `strictSeeded` Piece Stream (`pieces.ts`, `rng.ts`)**: Mulberry32 PRNG across 29 polyominoes (`198` total weight, `41.41%` compact `<=3`-cell pool); solo `S_3` solvability checks vs VS mirrored parity.
3. **Grace-Window Scoring & `12×` Streak Curve (`scoring.ts`)**: Quadratic multi-line scaling, cross-clear `+120` bonus, `COMBO_GRACE_MOVES = 2`, Fever placement reward (`streak >= 6`), and bounded `12.00×` cap (`s >= 15`).
4. **Tri-Mode Progression (`levels.ts`, `vsModes.ts`, `server/matchmaker.ts`)**: Classic (`0..25🏆`), 20-level Adventure (`targetScore` `400..3400` + `maxMoves` dips), and 4-tier 1v1 VS (`ranked` / `public_room` / `private_room`) across 8 Leagues (`0..4200` MMR).
5. **Unified Trophy Meta-Economy (`economy.ts`, `kuboPass.ts`, `piggyBank.ts`, `luckyWheel.ts`, `themes.ts`)**: `73,100🏆` cosmetic catalog, 20-tier Kubo Pass, Piggy Bank (`600🏆` cap), Lucky Wheel (`90🏆`, pre-spin odds display), and `3/day` capped Rewarded Ads.

---

## Target Player Audience & Motivation Profile

### Target Player Profile

| Attribute | Detail |
| :--- | :--- |
| **Core Demographic** | Ages 18–42; mobile-first Android users (Turkey & global puzzle markets) who play during commutes, coffee breaks, and evening wind-downs. |
| **Gaming Experience** | Casual-to-mid-core puzzle players familiar with block/match puzzles and competitive mobile ladders. |
| **Session Cadence** | **2–5 minutes per match/run**, 2–4 sessions per day (`~10–25` min daily total). |
| **Platform & Ergonomics** | Portrait mobile (`9:16`, `max-width: 440px`), strictly one-handed thumb drag ergonomics (`>=44–48dp` targets, safe-area compliant). |
| **Unmet Need Served** | A *Block Blast!* board that feels mathematically fair (`S_3`) **plus** instant 90-second skill-parity 1v1 duels with honest matchmaking. |
| **Dealbreakers (What Turns Them Away)** | Feeling cheated by impossible trays designed to sell revives; getting matched against disguised bots claiming to be humans; forced mid-run video ads; cluttered UI dashboards; frame stutter on mid-range Android devices. |

### Self-Determination Theory (SDT) & Bartle Alignment
- **Autonomy (Core)**: Players pick their emotional tempo on demand (chill Classic, puzzle-solving Adventure, intense 1v1 VS), choose piece order across 3 tray slots, and invest Trophies into cosmetics or solo abilities with zero forced spend.
- **Competence (Core)**: `S_3` fairness removes RNG excuses; `tabular-nums` score/MMR feedback, `1–3★` Adventure targets, and 8 League Shields (*Bronz* → *İmparator*) chart unmistakable skill growth.
- **Relatedness (Supporting)**: Kubo mascot warmth, 1v1 VS emotes & rematch loop, Friend badges, Weekly Club clear milestones, and honest human vs `BOT RAKİP` labeling build trust-based social identity.
- **Primary Bartle / Quantic Foundry Fit**: **Achievers + Competitors** (high mastery/completion drive via `12×` Fever combos, `60★` campaign, 8 Leagues) with **Submission/Action** secondary appeal. **Explicitly NOT for**: deep narrative RPG explorers, twitch reflex shooters, or P2W gacha spenders.

### Flow State Design
- **Onboarding (First 2 Minutes)**: Immediate playable Classic entry with a non-blocking 2-step drag/clear hint (`PlayArena.tsx`)—teaching through play rather than multi-page text tutorials.
- **Sawtooth Difficulty Scaling**: Adventure alternates rising `targetScore` endurance boards with tactical `maxMoves` squeeze levels (`5, 8, 10, 13, 15, 18, 20`) and `ice` obstacles; VS scales rival skill via MMR bands (`VsBotRunner` `2600ms -> 1000ms` or live human MMR tiers).
- **Feedback Clarity (<0.5s)**: Every valid hover highlights target cells + lines to break (`<16ms`), drop seats in `180ms`, and clears cascade in `19ms` waves with pitched audio.
- **Proportional Failure Recovery**: Classic ends cleanly in `<1s` modal with Trophy summary and 1-tap retry; VS losses grant proportional consolation trophies above `25%` score ratio, `0.8×` effort MMR cushion at `>=75%`, losing-streak decay (`1.0 / 0.8 / 0.65`), and a 1-match league demotion floor.

---

## Core Loop (Nested Loop Model)

```mermaid
flowchart LR
    Micro["30s Micro-Loop: Inspect 3 pieces -> Drag w/ 62px lift -> Snap (180ms) -> Wave Clear & Streak/Grace"] --> Meso["2-5m Meso-Loop: Finish 90s VS Sprint / Adventure Level / Classic Run -> Earn Trophies, XP & Stars"]
    Meso --> Macro["10-25m Session Loop: Claim Daily Quest / Star Chest / Lucky Wheel / Kubo Pass Tier -> Customize Arena"]
    Macro --> Long["Multi-Week Retention: Climb 8 VS Leagues, Weekly Reset Ladder, 20 Adventure Levels & Curated Skins"]
```

- **Moment-to-Moment (30 seconds)**: Read 3 tray shapes → Drag with ghost & pre-clear line glow → Drop with `180ms` squash → Sequential clear wave + pentatonic audio pitch + Fever grace/streak tick.
- **Short-Term (2–5 minutes)**: Race to `targetScore` in a 90s VS match (`strictSeeded` parity), crack `ice` under `maxMoves` in Adventure, or push a Classic board past `10,000` points (`25🏆` cap).
- **Session-Level (10–25 minutes)**: Clear 3 Daily Quests for the daily big chest, spin the 1/day transparent-odds Lucky Wheel, open a Star Chest (`12/25/40/55★`) or Kubo Pass tier, and preview/equip a curated painted theme before a clean stopping point.
- **Long-Term (Days/Weeks)**: Climb from *Bronz* (`0`) to *İmparator* (`4200+` MMR), compete in Sunday `23:59 (UTC+3)` Weekly Leaderboard cycles, finish all 3 Adventure Worlds, and collect the curated Theme & Skin gallery.

---

## Visual Identity Anchor

> [!IMPORTANT]
> **Hard Pipeline Rules (Non-Negotiable)**:
> 1. **No Blender / No 3D Clay Bloat**: Zero Blender renders, zero heavy 3D mesh sheets, zero runtime 3D scene overhead. The game renders exclusively via **HTML5 Canvas 2D** (procedural bevels, gradients, particle/shader-like glow passes, LRU tile caching), **custom 2D SVG vector icons** (`GameIcons.tsx`), and **2D painted `.webp`/`.jpg` arenas**.
> 2. **Zero Baked Text in Art Assets**: Backgrounds, Kubo mascot illustrations, league emblems, chests, and bundle visuals must contain **zero baked-in text**. All copy (`TR`/`EN` + 9 languages), numbers (`tabular-nums`), `BOT RAKİP` tags, and callouts (`SERİ`, `ALEV`, `HARİKA`, `EFSANE`) render live in DOM/Canvas using **`Baloo 2` + `Nunito`** (`public/fonts/`).

### Locked Art Direction: Alternative 1 — `Mat Seramik & Kraliyet Taşı` (*Royal Craft*)
Approved by User on 2026-12-17 ([concept-a-royal-craft.jpg](file:///C:/Users/Furka/.gemini/antigravity/scratch/kuboclash-repo/docs/art-direction/concept-a-royal-craft.jpg)), rendered via the **Hybrid 2D Pipeline** (HTML5 Canvas 2D + custom SVG vectors + 2D `image-generator` art for Kubo mascot & key screen backdrops, zero Blender):

| Visual Criterion | Locked Direction: **Mat Seramik & Kraliyet Taşı** (*Royal Craft*) |
| :--- | :--- |
| **Block Surface Material** | Matte toy-crafted satin-glazed ceramic & royal stone (`4`-facet `135°` bevel, controlled satin highlight, `2.5–4%` procedural micro-grain, `1.35px` deep navy outline `#0c183e`) |
| **Board & UI Framing** | Engraved deep-navy board recess; matte slate-stone UI cards (`#dce6f7 -> #c7d6ee`) with `3D lip` tactile buttons and forged gold accents on Royal Sapphire evening arena (`#0b163b -> #1c3582`) |
| **Fever Energy (`Seri 2–5`)** | Warm Royal Gold → Amber → Sunburst Gold (`FEVER_PHASE_TOKENS`), maintaining warm tactile clarity without neon blur |
| **Store & Theme Unification** | All 11–13 curated arenas + UI icons must share this single crafted 2D standard (retiring primitive `.svg` themes, legacy mismatched PNGs, and `lucide-react` stock outline leaks) |

### Supporting Visual Principles (Apply Under Either Choice)
1. **Single `135°` Top-Left Key Light**: Every Canvas block bevel, UI `3D lip` button, board frame highlight, and Kubo mascot highlight shares the same `(-0.707, -0.707)` light source so UI and board belong to one physical world.
2. **Instant Spatial Readability & Accessibility**: Distinct 7-color value separation plus deterministic center micro-emblems (`bs >= 10` colorblind shapes), zero pure `#000000` muddy shadows (use deep navy `#09102a`-derived shadows), zero `backdrop-filter: blur`, and `>=44–48dp` thumb targets in `max-width: 440px` portrait.
3. **Color & Asset Hygiene**: Menu backdrops remain serene Royal Blue; painted `.jpg`/`.webp` arena backgrounds activate behind the recessed board with center scrim calm; retire/upgrade legacy primitive `.svg` themes so every store card meets one studio standard.

### Kubo Mascot Anchor
- **Kubo** is the game's expressive, friendly cubic companion (evolving from the geometric crest in `GameIcons.tsx`), rendered in clean 2D vector/illustration with **zero baked text**.
- **Gameplay & UX Role**: Guides first-run onboarding (`PlayArena.tsx` 2-step hint), celebrates Fever streaks and Star Chest / Kubo Pass tier unlocks, and anchors friendly non-toxic VS emote expression without ever crowding the `8×8` board during placement.

### 3 Key Screens (§4.4 Art Bible & UX Spec Anchors)

1. **Key Screen 1 — Royal Craft Loading / Entry Screen & Home Focus (`LoadingEntry` + `HomeScreen`)**:
   - **Dedicated Royal Craft Loading Screen (User-Requested):** Seamless transition from inline HTML splash into a layered 2D *Royal Craft* scene featuring Kubo mascot (warm greeting wave over the Royal Sapphire arched backdrop), live `Baloo 2` title lockup (zero baked text), and a **real milestone-driven progress bar** tracking React hydration, `Baloo 2`/`Nunito` font load, active theme `.webp` decode, and local/session init (`<= 1.2s` target, zero fake wait timers, 100% offline-capable). First-time boot flows frictionlessly into Guest Play (with UMP/privacy & optional Play Games linking).
   - **Home Focus (`HomeScreen`):** Presents Kubo & arena pedestal over a breathable Royal Blue canvas (`>=20%` open space), enforcing a strict **3-tier visual hierarchy** (`HEMEN OYNA` dominant CTA `>=48dp`, clean `1v1 VS` and `Macera`, compact top status bar) while fixing `"Kraliyet Are..."` text truncation at `360x640` / `390x844`.
2. **Key Screen 2 — Matchmaking VS Radar with Honest Bot Disclosure (`VsLobby` / Searching Overlay)**:
   - Displays real server pool telemetry (`livePresence.onlineByTier`—never fabricated sine-wave online numbers) alongside the 4 VS Arena tiers and symmetric MMR filters.
   - During search (`TARANIYOR / Canlı Havuz`), if no live human pairs within **`3500ms`** (`850ms` offline), the screen **explicitly discloses the handover** (*"Canlı rakip bulunamadı — Bot Rakip ile eşleşildi / Pratik Maçı"* + visible `BOT RAKİP` badge and transparent MMR/trophy rule notice) before match action begins—never silently swapping a bot under human pretenses.
3. **Key Screen 3 — Match End (`PlayArenaEndModal` & Share Card)**:
   - Uses a crisp matte slate-stone modal (zero `backdrop-filter: blur`) summarizing score, earned Trophies (`🏆`), accurate MMR delta (`+10..+39` matching `scoring.ts` instead of stale `+14..+40` copy), League Shield progress, and unmistakable **`BOT RAKİP` vs verified human rival** tags.
   - Anchors instant **`Rövanş / Tekrar Oyna`** and **`Skor Kartı Paylaş`** (`720×900` PNG export) in the thumb zone.

---

## What KuboClash Is NOT (Anti-Pillars)

1. **NOT Hidden Rigged Piece Distribution**: We will **never** bias tray RNG against a player's board state to force revives, ability purchases, or artificial losing streaks. Classic and Adventure enforce `S_3` wave solvability (`canTrayWaveBeSolved`) and VS enforces mirrored `strictSeeded` streams.
2. **NOT Silent Bot Impersonation**: We will **never** pretend an AI opponent is a real person—no silent `3.5s` cutovers without notice, no fake sine-wave `onlineCount` tier numbers, no ambiguous `'Sıralama Oyuncusu'` labels masking `isSeedBot` accounts, and no unannounced full Ranked MMR inflation from silent bot farming.
3. **NOT Fake Countdowns, Discounts, or Hidden Odds**: We will **never** deploy predatory dark patterns—no fabricated urgency clocks, no fake discount slashes, no hidden gacha tables (Lucky Wheel always displays exact `"Ödül Oranları"` percentages before spin), and zero pay-to-win powerups or stat potions inside 1v1 VS.
4. **NOT Blender 3D Clay Bloat or AI-Template Glassmorphism**: We will **never** inject heavy Blender 3D asset pipelines, `backdrop-filter: blur` frosted glass, pure `#000000` shadows, baked-in asset text, or mismatched thin-line stock icons alongside studio 2D vector art.

---

## Phase 0 Reality Check, Risks & Next Steps

### Verified Technical & Balance Risks to Resolve Downstream
- **Design/Balance Fixes Surfaced by Phase 0 Audit** (`PHASE0_BALANCE_AUDIT.md`):
  1. **VS Honesty & Matchmaker Fixes (P0)**: Add explicit `3.5s` bot fallback disclosure UI, wire real `livePresence.onlineByTier`, decide Bot vs Human MMR policy, fix mutual `higher_challenge` matchmaking deadlock (`server/matchmaker.ts:876-884`), and correct `RankRoadmapModal.tsx:267` copy (`+10..+39` MMR).
  2. **Economy & Ad Parity Fixes (P0–P1)**: Separate Lucky Wheel's `'wheel_spin'` ad offer from `'daily_trophies'` (`App.tsx:1283`), unify `free_ability` outcome handling (`App.tsx:1940-1956`), resolve Season 2+ Kubo Pass `+54🏆` infinite trophy loop, add bundle duplicate cosmetic rebates (`useBillingFlow.ts`), and fix `economySim.ts` accounting drift.
  3. **Core Puzzle Parity Fixes (P1)**: Implement or strip the missing `occupancy >= 0.45` crowded-board guard in `pieces.ts`, evaluate `canTrayWaveBeSolved` `maxStates` (`250` -> `800–1200`), decide explicit parity for `applyAbilityBomb` (`1`-hit ice) vs line-clear (`2`-hit ice), and wire or remove dead `'hold'` & `applyRoyalShockRevive` (`classic_revive`).
  4. **CI Baseline**: Run `pnpm test` and `pnpm run sim` (`tools/sim/runAll.ts`) to lock raw baseline metrics before tuning.

### Immediate Studio Next Steps
1. Lock **4 Game Pillars** in [game-pillars.md](file:///C:/Users/Furka/.gemini/antigravity/scratch/kuboclash-repo/design/gdd/game-pillars.md) alongside the locked **Royal Craft** Art Bible (`design/art/art-bible.md`), Asset Inventory/Manifest (`design/assets/`), and **Loading / Entry UX Spec** (`design/ux/loading-entry-ux-spec.md`).
2. Pass Phase 1 `/gate-check` (`Concept → Systems Design`).
3. Run `/map-systems` and per-system GDD specs (`/design-system`) in Phase 2 to close Phase 0 balance/economy findings before Phase 3 architecture & sprints.
