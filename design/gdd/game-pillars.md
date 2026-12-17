# Game Pillars: KuboClash

## Document Status
- **Version**: 1.0 (Phase 1 `/brainstorm` Baseline)
- **Last Updated**: 2026-12-17
- **Status**: Designed
- **Package ID**: `com.kuboclash.game`
- **Owner**: Game Designer
- **Linked Concept**: [game-concept.md](file:///C:/Users/Furka/.gemini/antigravity/scratch/kuboclash-repo/design/gdd/game-concept.md)
- **Baseline Evidence**: [core-systems-reverse.md](file:///C:/Users/Furka/.gemini/antigravity/scratch/kuboclash-repo/design/gdd/core-systems-reverse.md), [PHASE0_BALANCE_AUDIT.md](file:///C:/Users/Furka/.gemini/antigravity/scratch/kuboclash-repo/docs/PHASE0_BALANCE_AUDIT.md)

---

## Core Fantasy & Target MDA Aesthetics

**Core Fantasy**: You are a calm spatial tactician under rising tempo—sculpting multi-line cross-clears across an `8×8` board to ignite a glowing Fever streak, rescuing tight boards with earned tactical foresight, and outpacing rivals on identical piece streams where every victory belongs to pattern sight and composure.

| Rank | MDA Aesthetic | How the 4 Pillars Deliver It |
| :---: | :--- | :--- |
| **1** | **Challenge** *(Skill Mastery & Competition)* | `S_3`-fair waves, `2`-move Fever planning, `maxMoves` Adventure stages, `12×` streak cap, `strictSeeded` 1v1 VS sprints, and transparent 8-League MMR (`0..4200+`). |
| **2** | **Sensation** *(Tactile Craft & Juice)* | Pure 2D Canvas tactile bevels/facets, `62px` thumb lift, `180ms` placement squash, `19ms`-stepped clear wave choreography, and pitched Web Audio + haptics at 60 FPS. |
| **3** | **Fellowship** *(Honest Rivalry & Community)* | Live 1v1 radar & vector emotes, instant rematches, Clubs & Friend profiles, and strict human-vs-bot transparency (`BOT RAKİP`). |
| **4** | **Submission** *(Accessible 2–5m Flow)* | Timer-free Classic mode, predictable `2`-move combo grace, zero forced interstitials, and fair `2–5` minute mobile portrait sessions. |

---

## The 4 Falsifiable Game Pillars

### Pillar 1: Skill-Earned Rhythm Over Punishing RNG ("Fair Waves, Earned Fever")

- **Statement**: Classic and Adventure losses must stem from the player's own board-packing choices rather than unsolvable tray deals (`S_3` wave fairness), while `12×` Fever combos reward multi-turn foresight across a `2`-move grace window rather than lucky random top-decks.
- **Player Emotion**: **Competence & Tense Mastery** (*Challenge + Submission*) — *"I filled myself into a corner because I got greedy on that cross-clear setup—not because the game dealt impossible garbage to sell me a bomb."*
- **Concrete Design Test**: *"When debating between cheap, unguarded random tray draws (to spike failure rates and sell more Rerolls/Bombs) vs. enforcing `S_3` 3-piece wave solvability (`canTrayWaveBeSolved` + `occupancy >= 0.45` crowded-board protection), this pillar chooses **provable wave fairness and tactical skill expression** even if it lowers emergency consumable spend."*

#### Cross-Department Rules

| Department | Non-Negotiable Rule | Concrete KuboClash Application |
| :--- | :--- | :--- |
| **Design** | Guarantee deterministic fairness in solo waves and bounded combo scaling; never balance around rigged bricks. | Enforce `S_3` wave checks (bump `maxStates` from `250` toward `800–1200` if mobile budget allows, implement or clean up the `occupancy >= 0.45` guard in `pieces.ts`), keep `COMBO_GRACE_MOVES = 2` and `12.00×` streak cap (`s >= 15`), and resolve `applyAbilityBomb` (`1`-hit) vs line-clear (`2`-hit) `ice` HP intentionally. |
| **Art** | Spatial reading must be instantaneous and unambiguous before piece release. | Render `45%` ghost previews, glowing golden pre-clear line indicators, coral-red invalid warnings, and `bs >= 10` deterministic colorblind micro-emblems on every skin and mini tray piece. |
| **Audio** | Communicate rhythm, streak escalation, and grace risk cleanly without visual clutter. | Escalate clear-wave pitch across a pentatonic scale with streak depth; trigger a distinct low-pulse warning tone when `graceUsed === 2` (last move before streak break). |
| **Tech / Monetization** | RNG and progression systems must never inspect wallet balance, win/loss streak, or ad state to skew piece generation. | Lock `Mulberry32` seeding (`rng.ts`) free of monetization hooks; restrict active abilities (`rotate`, `reroll`, `bomb`) to solo optional tactical tools; evaluate `canTrayWaveBeSolved` within a strict frame budget (`<= 2ms`). |

- **Violating This Pillar**: Dealing double `3×3` + `big_l` bricks on a `60%`-full Classic board to trigger a `classic_revive` ad prompt; uncapping streak multipliers back to `30×` where one lucky tray trivializes ladder scores.

---

### Pillar 2: Tactile 2D Craft Over Generic Slop ("Pure 2D Weight, Zero Bloat")

- **Statement**: Every block, board slot, button, and clear cascade must feel like a cohesive `135°`-lit physical 2D object running smoothly at 60 FPS—strictly forbidding Blender 3D clay bloat, baked-in text on art assets, blur-filter glassmorphism, and pure `#000000` shadows.
- **Player Emotion**: **Visceral Sensory Delight** (*Sensation*) — *"Picking up a piece, snapping it into a carved recess, and watching rows shatter feels tangibly crafted rather than like a generic web template."*
- **Concrete Design Test**: *"When debating between importing heavy Blender-rendered 3D sprites / CSS `backdrop-filter: blur` overlays / pre-rendered text banners vs. pure HTML5 Canvas 2D shaders, procedural micro-textures, custom 2D SVG icons, and live `Baloo 2`/`Nunito` typography, this pillar chooses **lightweight 60 FPS 2D Canvas + SVG craft with zero baked text** even if every badge and icon requires custom 2D authoring."*

#### Cross-Department Rules

| Department | Non-Negotiable Rule | Concrete KuboClash Application |
| :--- | :--- | :--- |
| **Design** | Protect board readability and single-focus clarity at every moment of play. | Keep the `8×8` board centered in `max-width: 440px` portrait; cap simultaneous callout popups at `4` (`HARİKA / MÜKEMMEL / EFSANE` short-lived badges never obscuring piece slots); enforce a 3-tier Home hierarchy with `>=20%` breathable Royal Blue space. |
| **Art** | Locked pure 2D **Royal Craft (*Mat Seramik & Kraliyet Taşı*)** visual language (`concept-a-royal-craft.jpg`); keep zero baked text in assets. | Use `135°` single light direction, navy-tinted shadows (zero `#000000`), Matte Slate-Stone / Warm Cream cards (zero `#FFFFFF` fills), unified `GameIcons.tsx` 2D vector icons (zero `lucide-react` or OS emojis), painted `.webp` arenas only (retire raw `.svg` themes & `3d-*.png`), `[a-z0-9_]` asset naming, and text-free **Kubo mascot** art. |
| **Audio** | Match physical contact weight and sequential wave motion with responsive Web Audio. | Layer tactile wood/ceramic/crystal seat thud at `180ms` `placeSquash`, cascade crisp harmonic chimes across `19ms` `lineBreak` steps, and clamp output through `DynamicsCompressorNode` for distortion-free phone speakers. |
| **Tech / Monetization** | Maintain 60 FPS on mid-range Android WebViews (`devicePixelRatio <= 1.5`); cosmetics sell on pure craft, never clutter. | Enforce `VFX_BUDGET_TOKENS` (`maxParticles: 48`, zero `shadowBlur`), `96`-entry LRU tile sprite cache (`drawBlock.ts`), GPU `translate3d` drag layer, and live DOM/Canvas localized copy (`TR`/`EN`) using `tabular-nums` (`Baloo 2` + `Nunito`). |

- **Violating This Pillar**: Adding Blender-baked 3D character meshes or clay asset sheets; baking `"1v1 VS"` or `"FIRSAT!"` directly into `.png`/`.jpg` banners; shipping neon purple-pink Fever overlays or `36px` cramped buttons.

---

### Pillar 3: Symmetric, Honest Competition ("Equal Seeds, Disclosed Rivals, Earned Ranks")

- **Statement**: Competitive 1v1 VS and Leaderboards must test genuine spatial speed and decision-making under equal piece parity (`strictSeeded: true`), zero pay-to-win interventions, and radical transparency whenever a match or ranking includes AI bots rather than live human players.
- **Player Emotion**: **High-Stakes Pride & Trustworthy Fellowship** (*Challenge + Fellowship*) — *"My opponent got the exact same pieces I did, my rank reflects real wins, and the game never tricks me with fake humans."*
- **Concrete Design Test**: *"When debating between masking a `3.5s` queue timeout with fake 'online' counters and unannounced bots (to create an illusion of bustling PvP) vs. visibly disclosing bot fallback (`BOT RAKİP`), showing real server `livePresence`, and separating or capping bot MMR rewards, this pillar chooses **radical honesty and true competitive integrity** even if off-peak queues reveal fewer human opponents."*

#### Cross-Department Rules

| Department | Non-Negotiable Rule | Concrete KuboClash Application |
| :--- | :--- | :--- |
| **Design** | Guarantee equal board inputs and authentic skill sorting in all competitive modes. | Enforce `strictSeeded: true` and disable abilities/score potions in 1v1 VS; fix `higher_challenge` mutual filter deadlock (`server/matchmaker.ts`); clarify Bot vs Human Ranked MMR policy (separate practice or capped bot rating); fix `RankRoadmapModal` copy (`+10..+39` MMR); preserve anti-AFK (`<25%` -> `0🏆`) and effort cushion (`>=75%` -> `0.8×` loss). |
| **Art** | Make rival identity, live pressure, and League prestige readable at a peripheral glance. | Design **Key Screen 2 (VS Radar)** with unambiguous `"Canlı Rakip Bulunamadı — Bot Antrenmanı"` handover notice + `BOT RAKİP` badge; show live mini-board radar states (`KOMBO!`, `SON DÜZLÜK!`, `KURTARMA!`) and distinct `LeagueShieldArt` crests (*Bronz* → *İmparator*) on **Key Screen 3 (Match End)**. |
| **Audio** | Differentiate live PvP tension from friendly bot practice and respect player focus. | Trigger distinct rival-threat stingers for human `KOMBO!` spikes and final-15-second `SON DÜZLÜK!` sprints; keep VS emotes audible yet one-tap mutable. |
| **Tech / Monetization** | Enforce server authority against cheating and strictly ban paid advantages from VS & Leaderboards. | Validate updates on `server/matchmaker.ts` (`elapsedSec >= 4`, `scoreDelta <= 1800`, `140t + 220` pace ceiling); replace fake `getOnlineCountForTier` sine waves with real `livePresence.onlineByTier`; rename `isSeedBot` leaderboard tags to `Bot`; zero paid MMR boosters, extra time, or VS abilities. |

- **Violating This Pillar**: Letting `PlayArena.tsx` silently swap `VsBotRunner` at `3500ms` under `"Canlı Havuz"` copy; awarding full top-league MMR for farming offline bots; selling `+25% Score` potions that apply inside Ranked VS.

---

### Pillar 4: 2-Minute Respect & Honest Economy ("Fast Sessions, Transparent Odds, Zero Dark Patterns")

- **Statement**: KuboClash respects players' daily time and financial trust by delivering complete, rewarding puzzle loops inside 2–5 minute portrait sessions while keeping every Trophy faucet, sink, Lucky Wheel odd, and store offer 100% transparent and free of coercive urgency traps.
- **Player Emotion**: **Safe Investment & Low-Friction Returnability** (*Submission + Challenge*) — *"I can finish a meaningful game while waiting for coffee, see exact wheel odds and progress rewards upfront, and never get ambushed by energy bars or fake timers."*
- **Concrete Design Test**: *"When debating between adding energy cooldowns, fake 'limited-time!' discount banners, or obscured reward rates (to squeeze urgent monetization) vs. unlimited core play, visible pre-spin `'Ödül Oranları'` tables, `3/day` capped opt-in ads, and fair duplicate cosmetic rebates, this pillar chooses **long-term player trust and clean 2–5 minute pacing** even if it forfeits short-term impulse pressure."*

#### Cross-Department Rules

| Department | Non-Negotiable Rule | Concrete KuboClash Application |
| :--- | :--- | :--- |
| **Design** | Every mode completes cleanly in 2–5 minutes with predictable progression and leak-proof Trophy math. | Keep Classic & Adventure free of energy gates; calibrate Classic trophy cap (`25🏆`), Adventure `4` Star Chests (`12/25/40/55★`) & anti-farm replay (`max(2, Δ★*5)`), repeat-season Kubo Pass rebates (resolve accidental `+54🏆` infinite profit loop), and unified duplicate rebates on Store Bundles (`useBillingFlow.ts`). |
| **Art** | Portrait one-handed accessibility first; zero visual spam or deceptive urgency UI. | Guarantee `>=44–48dp` thumb targets on all buttons (fix `36–38px` `.pin-btn` & `.modal-inline-close`); present pre-spin Lucky Wheel `"Ödül Oranları"` cleanly; prohibit fake red-dot nagging, flashing `"SON 10 DAKİKA!"` scams, or misleading price anchors. |
| **Audio** | Reward completion milestones crisply without aggressive casino sensory hooks. | Keep chest unlocks, Daily Hub streaks, and Trophy ticks (`scoreTick`) warm and celebratory rather than shrill slot-machine sirens; keep SFX/Music toggles immediately accessible. |
| **Tech / Monetization** | Enforce hard daily ad limits, accurate ad reward routing, and receipt security. | Enforce `DAILY_REWARDED_AD_LIMIT = 3` cleanly; separate Lucky Wheel's `'wheel_spin'` ad offer from `'daily_trophies'` (`App.tsx:1283` fix) and align `PlayArena` vs `ShopScreen` `free_ability` outcome logic; keep monotonic `maxSeenDateKey` anti-clock tampering and server Google Play Billing v7 verification (`server/billingVerifier.ts`). |

- **Violating This Pillar**: Adding a 5-heart energy limit blocking Adventure retries; wiring a `3.5s` forced interstitial ad after Classic deaths; hiding Lucky Wheel wedge percentages; charging users full bundle prices with `0🏆` compensation for already-owned cosmetics.

---

## Anti-Pillars (What KuboClash Is NOT)

- **NOT Hidden Rigged Piece Distribution**: Never manipulate tray RNG against the player's board to manufacture artificial losses or sell emergency revives/abilities (protects **Pillar 1**).
- **NOT Silent Bot Impersonation**: Never disguise AI opponents (`VsBotRunner`, `isSeedBot`, preset clubs) as live human players, fake tier online counts, or conceal bot queue fallbacks (protects **Pillar 3**).
- **NOT Fake Countdowns, Discounts, or Predatory Dark Patterns**: Never use fabricated urgency timers, hidden gacha odds, forced interstitial ad interruptions, or pay-to-win VS combat advantages (protects **Pillars 3 & 4**).
- **NOT Blender 3D / Clay Bloat or AI-Template Glassmorphism**: Never introduce Blender 3D render pipelines, baked-in asset text, `backdrop-filter: blur` cards, `#000000` shadows, or thin-line stock icon mismatches (protects **Pillar 2**).

---

## Pillar Conflict Resolution

When two valid goals collide during production, resolve in strict priority order:

| Priority | Pillar | Rationale |
| :---: | :--- | :--- |
| **1** | **Pillar 3 — Symmetric, Honest Competition** | Player trust in fair seeds and honest human-vs-bot truth is irrecoverable once broken; competitive integrity overrides speed shortcuts or superficial social illusion. |
| **2** | **Pillar 1 — Skill-Earned Rhythm Over Punishing RNG** | The `8×8` puzzle loop is the core product; fairness (`S_3`) and readable skill progression always beat short-term consumable squeeze. |
| **3** | **Pillar 2 — Tactile 2D Craft Over Generic Slop** | Studio quality (`60 FPS` pure 2D craft, zero baked text, clean readability) differentiates KuboClash from clone web wrappers and supports Pillars 1 & 3. |
| **4** | **Pillar 4 — 2-Minute Respect & Honest Economy** | Monetization and retention loops must adapt around clean gameplay, fair competition, and performance budgets—never the reverse. |

*Example Tie-Break*: If showing an honest `"Canlı rakip bulunamadı — Bot Antrenmanı"` modal on Screen 2 adds `1.5s` to VS entry compared to silently launching `VsBotRunner` at `3.5s`, **Pillar 3 outranks Pillar 4's speed convenience**: keep the handover quick (`~1s` toast/badge or explicit opt-in toggle), but **never** hide the bot switch.

---

## Player Motivation Alignment (SDT) & Session Emotional Arc

| SDT Need | Primary Driving Pillars | How It Satisfies the Need |
| :--- | :--- | :--- |
| **Autonomy** | **Pillars 1 & 4** | Free choice across Classic/Adventure/VS, piece ordering across 3 tray slots, intentional 2-move Fever setup vs safe clear, zero energy lockouts. |
| **Competence** | **Pillars 1 & 3** | `S_3`-fair boards eliminate unfair blame; `12×` Fever mastery, `1–3★` Adventure targets, and equal-seed 1v1 MMR climb prove real skill growth. |
| **Relatedness** | **Pillars 2 & 3** | Expressive Kubo mascot warmth, honest `CANLI` vs `BOT RAKİP` social framing, non-toxic 1v1 emotes, rematch loops, Clubs, and Friend tags. |

### 2–5 Minute Match / 15-Minute Session Emotional Arc

| Phase | Time | Target Emotion | Driving Pillar(s) | Key Mechanics |
| :--- | :--- | :--- | :--- | :--- |
| **Opening** | `0–30s` | Anticipation & Ease | **Pillars 2 & 4** | Breathable Home CTA -> Opener `3..5`-cell fair shapes -> Instant `180ms` tactile snap. |
| **Rising** | `30–90s` | Focus & Flow | **Pillars 1 & 2** | Setting up `isCrossClear` inside `COMBO_GRACE_MOVES = 2`; watching rival mini-radar in VS. |
| **Climax** | `90s–3m` | Tension & Euphoria | **Pillars 1 & 3** | Hitting `streak >= 6` Fever gold/amber pulse, detonating `bomb`/`prism`, or hitting `targetScore` before opponent (`r_time >= 0.60`). |
| **Resolution** | End of Run | Earned Pride / Fair Lesson | **Pillars 3 & 4** | Clear Match End modal (`BOT` vs Human, exact MMR/Trophy tally, `0.8×` effort cushion on close loss), `720×900` Share Card. |
| **Hook** | Post-Run | Curiosity & Clean Return | **Pillar 4** | 1-tap `Rövanş`, Daily Quest / Star Chest (`12/25/40/55★`) nudge, Kubo Pass tier, or curated painted theme unlock. |

---

## Reference Games Validation

| Reference | What We Take From It | What We Do Differently | Pillar Validated |
| :--- | :--- | :--- | :--- |
| ***Block Blast!*** | Instant `8×8` drag-and-drop clarity, 3-piece tray cadence, rhythmic clear satisfaction | Add `S_3` 3-piece solvability fairness, `2`-move Fever grace depth, 20 Adventure levels, and mirrored 1v1 VS sprints | **Pillar 1** |
| ***Royal Match*** | Tactile ceramic craft, `135°` bevel polish, clean `60 FPS` clear choreography, thumb-zone button feel | Remove match-3 gravity randomness, lives/energy gates, and aggressive pay-to-clear level walls | **Pillars 2 & 4** |
| ***Tetris 99 / Tetr.io*** | Shared-seed parity, high-pressure rival radar awareness, speed/combo MMR ladder | Package competitive puzzle tension into a single-handed `2–5` min mobile portrait block puzzle with explicit bot honesty | **Pillar 3** |
