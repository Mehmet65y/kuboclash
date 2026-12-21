# Art Bible: KuboClash

## Document Status
- **Version**: 3.0
- **Last Updated**: 2026-12-17
- **Owned By**: art-director
- **Status**: Approved (Pending Phase 1 Gate)
- **Package ID**: `com.kuboclash.game`
- **Target Platform & Stack**: Android Mobile (Portrait `9:16`, `max-width: 440px`, Capacitor `8.6.3`) & Web — React `19.1.0` + TypeScript `5.8.3` + HTML5 Canvas 2D (`<= 1.5x` DPR) + Custom Inline SVG Vectors
- **Locked Visual Direction**: **Alternatif 1 — Mat Seramik & Kraliyet Taşı ("Toy-Crafted Royal Craft")**
- **Visual Anchor**: [concept-a-royal-craft.jpg](file:///C:/Users/Furka/.gemini/antigravity/scratch/kuboclash-repo/docs/art-direction/concept-a-royal-craft.jpg)
- **Linked Specifications**:
  - [game-concept.md](file:///C:/Users/Furka/.gemini/antigravity/scratch/kuboclash-repo/design/gdd/game-concept.md)
  - [game-pillars.md](file:///C:/Users/Furka/.gemini/antigravity/scratch/kuboclash-repo/design/gdd/game-pillars.md)
  - [tokens.ts](file:///C:/Users/Furka/.gemini/antigravity/scratch/kuboclash-repo/src/design/tokens.ts)
  - [PROVENANCE.md](file:///C:/Users/Furka/.gemini/antigravity/scratch/kuboclash-repo/docs/PROVENANCE.md)
  - [ART_BIBLE.md (Phase 0 Historical Reference)](file:///C:/Users/Furka/.gemini/antigravity/scratch/kuboclash-repo/docs/ART_BIBLE.md)

> [!IMPORTANT]
> **Hard Pipeline Rules (Non-Negotiable)**:
> 1. **Hybrid 2D Pipeline Only (Zero Blender)**: Blender and Blender MCP 3D rendering are permanently disallowed. KuboClash renders exclusively via **HTML5 Canvas 2D**, **custom inline 2D SVG vectors (`src/ui/GameIcons.tsx`)**, and **2D painted `.webp` / `image-generator` scenes & mascot artwork**.
> 2. **Zero Baked Text in Art Assets**: Every painted arena backdrop, Kubo mascot state illustration, chest/gem asset, league crest, and store visual must contain **zero baked text, numbers, buttons, badges, or labels**. All localized text (`TR`/`EN` + RTL-safe) and `tabular-nums` counters render live in DOM/Canvas using self-hosted **`Baloo 2` + `Nunito`**.

---

## 1. Visual Identity Statement

### One-Line Visual Rule
> **Every surface in KuboClash is a sunlit, top-left `135°`-lit matte ceramic toy or carved royal slate-stone object resting over a calm Royal Sapphire arena—delivering instantaneous `8×8` spatial readability at 60 FPS with zero Blender bloat, zero `#000000` shadows, zero `backdrop-filter: blur`, and zero baked asset text.**

### Three Pillar-Anchored Design Tests

1. **Instant Board Clarity Over Decorative Noise** *(Anchors Pillar 1: Skill-Earned Rhythm Over Punishing RNG)*
   - **Rule**: Gameplay pieces and board occupancy states always command the highest chroma and edge contrast on screen; background arenas, HUD chrome, and special VFX must never obscure cell borders, ghost placements (`45%`), or `COMBO_GRACE_MOVES = 2` warning states.
   - **Design Test**: *"When debating between atmospheric scenery contrast / glowing particle flourish vs. unmistakable `8×8` socket boundaries, `bs >= 10` colorblind micro-emblems, and golden `#fde047` pre-clear line previews, this principle chooses **instant spatial readability before finger release** even if background art must be dimmed behind a mid-value scrim."*

2. **Unified `135°` Toy-Crafted 2D Tactility** *(Anchors Pillar 2: Tactile 2D Craft Over Generic Slop)*
   - **Rule**: Canvas polyominoes, carved board wells, matte Slate-Stone modals, `3D lip` buttons, `GameIcons.tsx` vector icons, and Kubo mascot illustrations must all obey one physical world: top-left `135°` `(-0.707, -0.707)` key light, deep-navy `#0c183e` outlines/shadows, and crisp 2D craft.
   - **Design Test**: *"When debating between dropping in stock thin-line `lucide-react` icons, legacy `3d-*.png` renders, CSS `backdrop-filter: blur`, or heavy 3D sprite sheets vs. authoring cohesive `135°`-beveled 2D vectors and procedural Canvas ceramic micro-textures under `<= 1.5x` DPR, this principle chooses **pure 60 FPS 2D studio cohesion** even if legacy stock or PNG assets must be retired."*

3. **Calm Royal Focus & Radical Visual Honesty** *(Anchors Pillar 3: Symmetric, Honest Competition & Pillar 4: 2-Minute Respect & Honest Economy)*
   - **Rule**: Menus breathe in serene Royal Sapphire (`>= 20%` open space) with `>= 48dp` thumb-zone CTAs, zero deceptive urgency banners, and unmistakable visual separation between verified live human rivals and disclosed `BOT RAKİP` opponents.
   - **Design Test**: *"When debating between packing extra metric pills, fake red-dot urgency clocks, or stealth bot badges to make screens look busier vs. preserving a **3-tier visual hierarchy, untruncated typography, `>= 48dp` targets, and explicit `BOT RAKİP` visual labeling**, this principle chooses **player trust and one-handed calm**."*

---

## 2. Mood & Atmosphere

Every core game state shifts lighting temperature, contrast focus, and peripheral motion so the player feels the emotional arc without sacrificing board legibility.

| Game State | Primary Emotion Target | Lighting Character (Time, Temp, Contrast) | Atmospheric Descriptors | Energy Level | Visual Element Carrying the Mood |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **1. Loading / Entry** (`index.html` splash → `LoadingEntry`) | Warm welcome, anticipation, studio craft trust | Evening twilight Royal Sapphire (`#0b163b` → `#1e3a8a`) warmed by twin golden torchlight bounce (`#fbbf24`); medium-high hero contrast on Kubo | *Welcoming, Regal, Tactile, Unhurried, Crisp* | **Calm-Anticipatory** *(gentle breathing, `<= 1.2s` real progress)* | Arched Royal Sapphire stone rotunda with Kubo `loading_wave` mascot, live `Baloo 2` lockup, and smooth milestone progress bar |
| **2. Home Hub** (`HomeScreen`) | Composed readiness, inviting clarity, one-tap focus | Clear midday-to-royal cobalt backdrop (`#3B82F6` → `#1D4ED8`) paired with matte Slate-Stone / warm-rimmed `3D lip` action buttons; high CTA contrast | *Breathable, Clean, Tactile, Confident, Inviting* | **Measured & Grounded** *(subtle floating crest cubes only; `prefers-reduced-motion` static)* | Open Royal Blue field framing the untruncated active Arena Showcase, compact League/Trophy header, and dominant `>= 48dp` `HEMEN OYNA` CTA |
| **3. Classic / Adventure Play** (`PlayArena`) | Focused spatial flow (`Classic`) / structured puzzle tension (`Adventure`) | Recessed deep-navy board well (`#111c40`) centered over theme-specific painted scenery calmed by a `32%–56%` mid-value scrim; sharp figure-ground separation | *Focused, Ceramic, Precision-Carved, Grounded, Tactile* | **Rhythmic & Steady** *(idle `0 FPS` sleep; crisp `180ms` placement snap)* | Painted `.webp` arena perimeter framing the carved `8×8` sockets, saturated `135°`-beveled blocks, and Adventure `2`-HP `ice` crystal blocks |
| **4. Fever Phases 1–5** (`FEVER_PHASE_TOKENS`) | Escalating mastery euphoria (`Seri 1` rhythm → `Seri 5` *Altın Fırtına*) | Shifts cleanly from crisp Sky Sapphire (`#38bdf8`) in Phase 1 through Royal Gold (`#fbbf24`), Warm Amber (`#f59e0b`), and Torch Orange (`#fb923c`) to Sunburst Gold (`#facc15`) in Phase 5; warm high-contrast perimeter energy (**zero purple/pink neon**) | *Radiant, Earned, Golden, Warm, Electrifying* | **Ascending Kinetic** *(Board border pulse + `19ms`-stepped clear wave + capped `<= 48` particles)* | `.arena-phase-atmosphere` warm golden-amber perimeter wash, board bezel stroke glow (`3.0px–4.25px`), and `Baloo 2` `#0c183e`-stroked callouts (`HARİKA!` → `EFSANE!`) |
| **5. 1v1 VS Search & Match** (`VsLobbyScreen`, Searching Radar, VS HUD) | Competitive parity, transparent rivalry, clock focus | Crisp Cobalt Arena chrome with tactical emerald (`#22c55e`) live-pool indicators, golden (`#fde047`) `KOMBO!` rival radar flashes, and explicit amber/slate `BOT RAKİP` disclosure tags; urgent coral (`#ef4444`) only on final `15s` timer | *Symmetric, Alert, Transparent, Brisk, Sportive* | **High-Tempo Sprint** *(90s countdown, `1.5s` radar pulse, live mini-board ticks)* | Dual player progress bars, live `8×8` mini-board radar (`combo-flash` / `danger-zone`), and unambiguous `CANLI` vs `BOT RAKİP` nameplate badge |
| **6. Victory & Gentle Defeat** (`PlayArenaEndModal`) | Earned pride (`Victory` / `New Record`) or dignified closure & immediate retry (`Defeat`) | Solid `rgba(8, 14, 36, 0.78)` dark-sapphire scrim (zero blur) grounding a matte Slate-Stone modal (`#dce6f7` → `#c7d6ee`); Victory adds warm gold crest header (`#fde047`/`#f59e0b`); Gentle Defeat uses calm cool cobalt-slate (`#1e3a8a`) with encouraging Kubo pose and zero harsh red-screen punishment | *Celebratory or Dignified, Clear, Fair, Encouraging* | **Resolved & Constructive** *(`260ms` modal spring, `tabular-nums` tally)* | `LeagueShieldArt`, accurate MMR (`+10..+39`) & Trophy summary, `0.8×` effort-cushion callout on close VS losses, and thumb-zone `Rövanş` / `Skor Kartı Paylaş` buttons |

---

## 3. Shape Language

KuboClash's geometry pairs **friendly rounded-chamfer block toys** with **architectural royal stone framing**, ensuring visual unity from a `5px` VS mini-cell up to the `9:16` arena archway.

### Silhouette & Geometry Vocabulary

1. **Kubo Mascot Silhouette (`Kubo`)**:
   - **Primary Mass**: Chunky `1:1` rounded-chamfer cube (`~22%` corner radius matching `SPACING_TOKENS.blockRadiusRatio = 0.22`) with subtle perspective three-quarter tilt or frontal stability so it always reads as a **block** first, mascot second.
   - **Distinctive Secondary Hooks**:
     - Forged-gold **ornate corner filigree brackets** gripping each front corner vertex (creates an unmistakable crowned-corner silhouette even at `48px`).
     - Perched **3-peak forged-gold Royal Crown** with spherical orb tips centered on the top chamfer plane (`22%–26%` of total silhouette height).
     - Stubby, rounded ceramic arms and short wide-stance feet with simple pad indentations—never spindly limbs or realistic fingers.

2. **Chamfered Ceramic Tile Bevels (`src/render/drawBlock.ts`)**:
   - **Outer Radius**: `bs * 0.22` (`SPACING_TOKENS.blockRadiusRatio`), clamped `>= 2.5px` (`pixel` skin exception: `Math.min(2, bs * 0.14)`).
   - **4-Facet Bevel Depth**: `bevel = bs * 0.165` (`SPACING_TOKENS.blockBevelRatio`), clamped `[1.8px, bs * 0.26]`.
   - **Facet Grammar**: Four trapezoidal bevel planes (Bright Top `135°` catch, Mid-Light Left, Mid-Dark Right, Deep Bottom Shadow) surrounding a slightly domed directional central plateau.
   - **Cell Separation & Socket Fit**: Blocks sit inside carved sockets with `getBlockCellPadding` (`0.55px–0.85px`+ margin) and a crisp `1.35px` dark-navy outline (`SHADOW_TOKENS.blockStroke`, `1.0px` on `classic`) so adjacent same-hue tiles never merge into an unreadable blob.

3. **Slate-Stone Card & Carved Board Language (`BOARD_GRID_TOKENS`, `RADIUS_TOKENS`)**:
   - **Board Recess**: Nested architectural tiers—outer chamfered bezel (`22px` radius, `2.0px` highlight border) → recessed dark-navy well (`13px` radius, `#111c40`) → `64` individual concave sockets (`min(4px, 7px)` inner socket radius) with `135°` inner top-left shadow (`rgba(9, 16, 42, 0.48)`) and subtle `8%` `4×4` quadrant divider crosshair (`BOARD_GRID_TOKENS.quadrantDivider`).
   - **Strict Differentiated Corner Radius Hierarchy (`RADIUS_TOKENS`)**: Never give every UI container the same border-radius:
     - `cell`: `7px` | `chip`: `8px` | `button`: `14px` | `card`: `18px` | `board`: `22px` | `panel`: `24px` | `pill`: `999px`.
   - **Tactile `3D lip` Framing**: Interactive buttons and Slate-Stone cards carry a solid bottom extrusion (`3px–6px` solid lip) plus a crisp `1.5px–2px` top inner specular edge (`135°` light catch) so every press compresses physically along the Y-axis (`translateY(3px)`).

4. **Hero vs. Supporting Visual Hierarchy**:
   - **Hero Shapes (High Contrast, Sharp Edges, Full Chroma)**: Active `8×8` placed polyominoes, `62px`-lifted dragged piece (`1.06×` scale), special tiles (`bomb` iron sphere + fuse spark, `prism` 8-point star facets, `ice` frosted crystal bevel, `gold_cup` sculpted chalice), Kubo mascot, and the primary `HEMEN OYNA` CTA.
   - **Supporting Shapes (Muted Contrast, Softer Transitions)**: Painted arena arches and distant colonnades (softened behind mid-value scrims), `8×8` empty socket wells, Slate-Stone info cards, and `10–14px` peripheral icon chips.

---

## 4. Color System

### Architectural & UI Foundation Palette

| Role | Token / Reference | Hex / Value | Usage & Emotional Meaning |
| :--- | :--- | :--- | :--- |
| **Royal Sapphire Evening Backdrop** | Concept Anchor / `classic-arena` | `#0b163b` → `#1c3582` → `#1e3a8a` | Loading screen rotunda, outer viewport stage, recessed architectural depth; communicates royal prestige, calm focus, and contrast safety. |
| **Royal Blue Menu Stage** | `SURFACE_TOKENS.royalTop..Bottom` | `#3B82F6` → `#2563EB` → `#1D4ED8` | Active menu stage (`HomeScreen`, `ShopScreen`, `VsLobbyScreen`, `LeaderboardScreen`); energetic yet serene backdrop keeping `>= 20%` breathable space. |
| **Matte Slate-Stone UI Panel** | Canonical Art Bible Standard | Top `#dce6f7` → Bottom `#c7d6ee` · Inset `#bfd0ec` · Border `#93add8` · Lip `#6c89bd` | Modal bodies, cards, quest rows, and VS tier tiles; low-saturation matte surface so saturated blocks, gold CTAs, and navy inks pop effortlessly (**zero `#FFFFFF` card fills**). |
| **Deep Navy Outline & Shadow** | `SHADOW_TOKENS.popupStroke` / `navyOutline` | `#0c183e` / `rgba(9, 16, 42, 0.78)` | **Mandatory** shadow and outline ink across Canvas blocks, SVG icons, typography strokes, and elevation shadows. **Pure `#000000` / `rgba(0,0,0,...)` is strictly banned.** |
| **Primary UI Inks (on Light / on Dark)** | `SURFACE_TOKENS.inkDark`, `inkMid`, `inkOnDark`, `inkMutedOnDark` | `#111e42` / `#1A2B5C` (primary dark) · `#52648E` (secondary) · `#f8fafc` (on dark) · `#bfd4f7` (muted on dark) | Guarantees crisp contrast (`>= 4.5:1`) on both matte Slate-Stone panels and Royal Sapphire headers. |
| **Carved Board Recess** | `BOARD_GRID_TOKENS` | Bezel `#273c75` → `#182752` (rim `#60a5fa`) · Recess `#111c40` · Socket `#1b2a59` / `#132047` | Deep low-chroma neutral navy cavity engineered so all 7 block hues maintain immediate separation. |

> [!WARNING]
> **Known Token Reconciliation Item (Phase 2/4 Implementation Task)**:
> In the current [tokens.ts](file:///C:/Users/Furka/.gemini/antigravity/scratch/kuboclash-repo/src/design/tokens.ts#L140-L150) file, `SURFACE_TOKENS.slateTop..slateLip` were temporarily aliased to warm ivory (`#FFFDF5`, `#F3EAD8`, `#E8DEC8`, `#D6C5A3`, `#B09B76`). Under this locked Phase 1 **Royal Craft** Art Bible, `slateTop..slateLip` **must resolve to Matte Slate-Stone (`#dce6f7` → `#c7d6ee`, inset `#bfd0ec`, border `#93add8`, lip `#6c89bd`)** while warm ivory (`creamTop..creamLip`) is reserved strictly for special parchment/scroll accents if needed, never replacing Slate-Stone card discipline.

### Action & Semantic Color Vocabulary

| Semantic Meaning | Palette Tokens | Hex Range | Backup Signal (Never Color Alone) |
| :--- | :--- | :--- | :--- |
| **Reward / Play / Trophy / Fever** | `SURFACE_TOKENS.goldTop..Lip` | `#fde047` → `#f59e0b` (lip `#b45309`, ink `#451a03`) | Crown / Trophy SVG, golden pre-clear line stroke (`#fde047`), pentatonic chime |
| **Confirm / Equipped / Go / Adventure** | `SURFACE_TOKENS.emeraldTop..Lip` | `#4ade80` → `#16a34a` (lip `#14532D`) | Checkmark `CheckTickIcon`, `"AKTİF"` badge, positive rising scale tone |
| **Primary Navigation / Mode / Valid Ghost** | `SURFACE_TOKENS.blueTop..Lip` | `#38bdf8` → `#2563eb` (lip `#1d4ed8`) | `45%` cell fill (`rgba(125,211,252,0.45)`) + crisp `#e0f2fe` ghost border |
| **Competitive Battle / Alert / Invalid Placement** | `SURFACE_TOKENS.coralTop..Lip` & `BOARD_GRID_TOKENS.invalidStroke` | `#fb923c` → `#e11d48` (lip `#9f1239`), invalid `#fb7185` | Crossed `SwordsArt`, red `28%` invalid cell tint + warning shake / low thud |
| **Honest Bot Disclosure** | Slate-Amber Pill | Amber `#fef08a` / `#b45309` or Cool Slate `#334155` border `#93c5fd` | Explicit uppercase `BOT RAKİP` / `BOT ANTRENMANI` text badge (never disguised) |

### The 7 `BLOCK_PALETTE_TOKENS` & Colorblind Micro-Emblems

All 7 gameplay tile colors share a balanced luminance and saturation envelope so no single piece visually disappears on `#111c40` or blinds the player during `12×` Fever runs. Every tile with cell size `bs >= 10` renders a deterministic centered (or corner-offset on line-art skins) **debossed micro-emblem** (`14%–16%` plateau opacity standard; `24%–28%` on compact `bs < 15` and high-contrast skins):

| Index | Token ID | Turkish Name | `surface` | `topHighlight` | `bottomShadow` | `clearGlow` | `MicroEmblemKind` | Colorblind Pair Protection |
| :---: | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `0` | `sky` | Gök Safir | `#38bdf8` | `#bae6fd` | `#0369a1` | `#7dd3fc` | **`dot`** (solid circle) | Distinct from `teal` (`twin`) & `violet` (`cross`) via central dot |
| `1` | `rose` | Mercan Gül | `#fb7185` | `#fecdd3` | `#be123c` | `#fda4af` | **`diamond`** (hollow diamond) | Distinct from `emerald` (`ring`) & `orange` (`chevron`) under deuteranopia/protanopia |
| `2` | `amber` | Kraliyet Altını | `#fbbf24` | `#fef08a` | `#b45309` | `#fde047` | **`bar`** (rounded horizontal bar) | Distinct from `orange` (`chevron`) & `emerald` (`ring`) |
| `3` | `emerald` | Zümrüt Yeşili | `#34d399` | `#a7f3d0` | `#047857` | `#6ee7b7` | **`ring`** (hollow circle) | Distinct from `rose` (`diamond`) & `amber` (`bar`) under red-green deficiency |
| `4` | `violet` | Ametist Taşı | `#a78bfa` | `#ddd6fe` | `#6d28d9` | `#c4b5fd` | **`cross`** (plus cross) | Distinct from `sky` (`dot`) & `rose` (`diamond`) under tritanopia/deuteranopia |
| `5` | `orange` | Kehribar Turuncu | `#fb923c` | `#fed7aa` | `#c2410c` | `#fdba74` | **`chevron`** (upward chevron) | Distinct from `amber` (`bar`) & `rose` (`diamond`) |
| `6` | `teal` | Turkuaz Seramik | `#2dd4bf` | `#99f6e4` | `#0f766e` | `#5eead4` | **`twin`** (dual horizontal dots) | Distinct from `sky` (`dot`) & `emerald` (`ring`) |

### Fever Color Discipline (`FEVER_PHASE_TOKENS` — Zero Purple/Pink Neon)

Fever escalation uses **Warm Sapphire → Royal Gold → Amber → Torch Orange → Sunburst Gold**. **Purple/magenta/pink neon overlays (`#a855f7`, `#e879f9`, `#e11d48` screen glow) are permanently banned** from `.arena-phase-atmosphere`, `.combo-chip`, and `vfx.ts`:

| Fever Phase | Streak Trigger | Name | `primary` | `secondary` | `aura` Wash | Rays / Rings / Sparkles |
| :---: | :--- | :--- | :--- | :--- | :--- | :--- |
| **Phase 1** | `streak < 3` | *Kombo Aktif* | `#38bdf8` | `#e0f2fe` | `rgba(56, 189, 248, 0.28)` | `0–6` rays · `0–1` ring · `0–1` sparkle/cell |
| **Phase 2** | `streak >= 3` | *Alev Modu* | `#fbbf24` | `#fef9c3` | `rgba(251, 191, 36, 0.34)` | `8` rays · `2` rings · `2` sparkles/cell |
| **Phase 3** | `streak >= 6` | *Süper Seri* | `#f59e0b` | `#fde047` | `rgba(245, 158, 11, 0.42)` | `10` rays · `2` rings · `2` sparkles/cell |
| **Phase 4** | `streak >= 10` | *Yüksek Ateş* | `#fb923c` | `#fef08a` | `rgba(251, 146, 60, 0.48)` | `12` rays · `3` rings · `2` sparkles/cell |
| **Phase 5** | `streak >= 15` (`12.00×` cap) | *Altın Fırtına* | `#facc15` | `#fef9c3` | `rgba(250, 204, 21, 0.56)` | `16` rays · `3` rings · `3` sparkles/cell |

---

## 5. Character Design Direction

KuboClash features one signature hero companion: **Kubo** (evolving from the geometric 4-cube crest in `GameIcons.tsx` into a living Royal Craft mascot as locked in `docs/art-direction/concept-a-royal-craft.jpg`).

### Kubo Mascot Physical Specification
- **Core Form**: A chunky, tactile **turquoise-teal matte ceramic cube** (`#2dd4bf` surface, `#99f6e4` `135°` top-left satin glaze highlight, `#0f766e` underside shadow) with `~22%` chamfered corners and `1.8px–2.6px` deep-navy `#0c183e` contour separation.
- **Forged Gold Corner Filigree**: Raised scrolled **forged-gold brackets** (`#fde047` → `#f59e0b` → `#b45309`) clasping all visible front cube corners, uniting Kubo's silhouette with the game's royal arenas and chests.
- **Mini Royal Crown**: A compact 3-point/5-orb **forged-gold crown** resting cleanly atop Kubo's upper bevel edge, tipped with small warm gold spheres (`#fef08a`).
- **Face & Extremities**: Large expressive dark-navy (`#0c183e`) eyes with prominent `135°` white/ice catchlights, soft warm coral cheek blushes (`#fb7185` at low opacity), clean readable brow arcs, and short stubby turquoise-ceramic arms and feet with gentle rounded paw pads.
- **Zero Baked Text Rule**: Kubo sprites and illustrations **never** include baked speech bubbles, score callouts, `"KUBO"`, `"WIN!"`, or `"LOADING"` text. All dialogue, hints, or emotes render as live localized DOM overlays (`Nunito` / `Baloo 2`).

### The 8 Canonical Emotional States

| State ID | Context / Screen | Pose & Silhouette Read | Facial Expression & Crown/Accent Detail | Frame / Layout Constraint |
| :--- | :--- | :--- | :--- | :--- |
| **`idle`** | Home Hub showcase / Shop header / Profile card | Centered, balanced 3/4 stance; arms relaxed at sides, slight upbeat bounce rhythm | Bright wide eyes, calm warm smile, steady crown tilt | Compact `56px–140px` footprint; never overlaps CTA text |
| **`loading_wave`** | Dedicated Loading / Entry screen (`concept-a-royal-craft.jpg` hero pose) | Left-hand arm raised in open friendly greeting wave (`4`-pad palm visible), slight weight shift on stubby legs | Joyful open smile, bright catchlights, rosy cheeks, warm torchlight rim on right chamfer | Paired with open stone dais & live `Baloo 2` lockup + real progress bar below |
| **`happy_combo`** | Clear streak milestone (`Seri 2–3`), Adventure level win preview, Chest open | Both stubby arms punched joyfully upward; subtle `1.06×` upbeat hop | Big beaming crescent grin, lifted eyebrows, small gold sparkle motes around crown | Appears only in peripheral badge/toast or modal header (`<= 64px`)—never over the `8×8` board |
| **`fever_cheer`** | `streak >= 6` Fever / `Altın Fırtına` (`Seri 4–5`) / Kubo Pass Gold unlock | Energetic celebratory lean, one fist pumping, crown glowing warm amber-gold (`#fde047`) | Exuberant cheering smile (`O` or wide grin), squinting happy eyes, warm golden glint on filigree | Peripheral HUD/end-modal celebration only; strictly respects `VFX_BUDGET_TOKENS` |
| **`hint_thinking`** | First-run non-blocking 2-step onboarding (`PlayArena.tsx`) & pause tips | One stubby hand resting thoughtfully on chin/lower bevel, slight curious head-cube tilt (`~6°`) | Focused upward eye glance toward board slot, inquisitive arched brows, soft smile | Paired with `HandGuideIcon` drag glide; disappears immediately on first placement |
| **`worried_low_moves`** | Adventure `maxMoves <= 3` remaining or `graceUsed === 2` streak-at-risk | Arms tucked slightly inward, subtle sweat drop (`#38bdf8` outline `#0c183e`) beside upper corner filigree | Wide alert eyes, tiny wavy mouth, crown slightly tilted | Subtle corner HUD indicator (`<= 44px`); never flickers aggressively or blocks board edges |
| **`victory`** | `PlayArenaEndModal` (VS Win, Adventure `1–3★` Clear, New Record) | Triumphant raised arms holding/framing a gleaming Star or Trophy silhouette (prop optional, zero baked numbers), confident chest-out stance | Beaming proud grin, star-bright eye catchlights, polished golden filigree sheen | Modal hero centerpiece (`88px–112px`) above score & MMR card |
| **`defeat`** | `PlayArenaEndModal` (Classic Over, Out-of-Moves, VS Close Loss) | Gentle slumped shoulders, one hand reassuringly rubbing cheek or waving `"next time!"` calmly | Empathetic gentle smile/encouraging determined brows (never miserable crying or harsh distress) | Supports **Gentle Defeat** tone (`0.8×` effort cushion / instant 1-tap retry) without punishing the player |

### Scale, Contrast & LOD Rules
- **Thumbnail-to-Hero Readability**: From `48px` HUD avatar badges up to `220px` Loading screen renders, Kubo retains a clean outer `#0c183e` contour (`1.8px`–`2.6px` scaled) and avoids micro-engraving inside the turquoise face plane so features never muddy on `360×640` screens.
- **Playfield Non-Interference**: During active `8×8` drag gameplay (`Classic`, `Adventure`, `VS`), Kubo never occupies space inside or over the `8×8` board canvas or the 3-piece tray; Kubo lives only in peripheral HUD badges (`<= 44px`) or pre/post-match overlays.

---

## 6. Environment Design Language

### Architectural & Atmospheric Standard
Anchored by [concept-a-royal-craft.jpg](file:///C:/Users/Furka/.gemini/antigravity/scratch/kuboclash-repo/docs/art-direction/concept-a-royal-craft.jpg) and `classic-arena.webp`, KuboClash arenas depict **arched, monumental puzzle sanctuaries** built from dressed stone, carved wood, crystal, or palace marble bathed in atmospheric twilight or directional rim light:
- **Foreground Framing (`Z-0 Edge`)**: Warm sandstone/slate-ochre foreground pillars, carved dais edges, and symmetrical architectural arches framing the vertical `9:16` viewport edges—drawing the player's eyes inward toward the `8×8` puzzle stage.
- **Deep Background (`Z-0 Center`)**: Vaulted Royal Sapphire colonnades (`#0b163b` → `#1c3582`) and distant silhouettes kept in low-contrast cool hues.
- **Peripheral Warm Accents**: Symmetrical torch sconces, lanterns, sunbeams, or ambient motes (`sparkles`, `snow`, `embers`, `dust`, `bubbles`) sit exclusively in the outer top/side margins.

### Mid-Value Play Zone Scrim Rule
- Every gameplay arena applies a vertical gradient scrim (`scrimTop` → calmed center → `scrimBottom`, defaulting to `SURFACE_TOKENS.scrimTop` `rgba(11, 20, 50, 0.32)` and `SURFACE_TOKENS.scrimBottom` `rgba(9, 15, 38, 0.56)`) across the central **`~55%` vertical play zone** directly behind the `8×8` board.
- **Prohibition**: No painted arena `.webp` may place high-contrast white highlights, intricate horizontal/vertical tile lines, or sharp character silhouettes behind the central `8×8` grid region that could visually compete with board grid lines or polyomino outlines.
- **Menu vs. Gameplay Separation**: Menu screens (`HomeScreen`, `ShopScreen`, `VsLobbyScreen`, `LeaderboardScreen`) keep the serene Royal Blue stage (`#3B82F6` → `#1D4ED8`) and show painted themes only inside framed preview windows (`arena-showcase-window`, `theme-pack-art`, `preview-modal-card`). Full-bleed arena backdrops activate exclusively inside gameplay (`in-game`).

### Legacy `.svg` Theme Retirement & Painted `.webp` Curation Plan

As audited in `docs/PROVENANCE.md` and `src/design/tokens.ts`, `GAME_THEMES` currently spans **20 theme IDs** across 4 tiers. Mixing early flat-primitive `.svg` scenes (`<circle>`, `<rect>`, `<polygon>`) alongside richly painted `.webp` scenes breaks studio cohesion. The Art Bible locks the following asset plan:

| Tier | Count | Format & Status | Theme IDs (`src/design/tokens.ts` & `src/systems/themes.ts`) | Art Direction Rule |
| :--- | :---: | :--- | :--- | :--- |
| **Primary Signature Showcase** (`CURATED_THEME_IDS`) | `8` | Painted `.webp` + `thumbs/*.webp` (**Active Vitrine**) | `classic-arena`, `crafted-wood`, `candy-kingdom`, `emerald-palace`, `ocean-reef`, `glacier-peak`, `sky-citadel`, `golden-empire` | Canonical storefront showcase. All 8 already ship as painted `.webp` illustrations and must match `concept-a-royal-craft.jpg` painterly depth, quieted mid-scrim, and `135°` light bias. |
| **Seasonal Painted Reserve** (`RESERVE_PAINTED_THEME_IDS`) | `3` | Painted `.webp` + `thumbs/*.webp` (**Seasonal Rotation**) | `volcanic-core`, `desert-mirage`, `cyber-tokyo` | Deployed during seasonal rotations/events. Note: `cyber-tokyo` must hold crisp electric cyan (`#22d3ee`) + slate discipline without bleeding neon purple/pink filters across the UI. |
| **Premium FX Painted Showcase** (`PREMIUM_FX_THEME_IDS`) | `2` | Painted `.webp` + `thumbs/*.webp` (**Signature FX Tier**) | `royal-observatory`, `aurora-forge` | High-craft brass/celestial & aurora-rune arenas paired with `THEME_VFX_PROFILES` diamond/star4 motes. |
| **Retired Legacy `.svg` Themes** (`RETIRED_SVG_THEME_IDS`) | `7` | Raw `.svg` (**Retired / Hidden from Store**) | `sakura-shrine` → `candy-kingdom`<br>`bamboo-zen` → `emerald-palace`<br>`pirate-cove` → `ocean-reef`<br>`pharaoh-tomb` → `golden-empire`<br>`viking-fjord` → `glacier-peak`<br>`moonlit-witch` → `sky-citadel`<br>`galactic-core` → `sky-citadel` | **Retired from storefront.** Existing player save profiles referencing any retired `.svg` ID map losslessly via `THEME_MIGRATION_MAP` / `resolveCuratedThemeId()` to their painted `.webp` equivalents. Any future resurrection requires commissioning full painted `.webp` + `thumbs/*.webp` artwork matching the 13-theme Royal Craft standard—never re-exposing primitive `.svg` files. |

---

## 7. UI/HUD Visual Direction

### Typography (`Baloo 2` + `Nunito` Only)
- **Bundled Families (`public/fonts/`)**:
  - **Display (`--kc-font-display`)**: **`Baloo 2`** (`500`, `600`, `700`, `800`; self-hosted `baloo-2-latin-*.woff2` + `baloo-2-latin-ext-*.woff2`, SIL OFL 1.1) — used for titles, wordmark, hero CTAs, praise callouts, scores, and modal headers.
  - **Body (`--kc-font-body`)**: **`Nunito`** (`400`, `600`, `700`, `800`, `900`; self-hosted `nunito-latin-*.woff2` + `nunito-latin-ext-*.woff2`, SIL OFL 1.1) — used for descriptions, quest rows, pills, metadata, and secondary UI labels.
  - **Strict Ban**: Zero 3rd font families (e.g., `Plus Jakarta Sans`, `Inter`, or default OS sans-serif fallback leaks on Latin text). Regional CJK/Arabic script fallbacks (`Noto Sans Arabic`, `Noto Sans JP`, `Noto Sans KR`, `Noto Sans SC`) engage only for non-Latin glyphs.
- **Type Scale (`TYPOGRAPHY_TOKENS.scale`)**:
  - `hero`: `38px` (`Baloo 2` `700`, `1.05` lh) | `2xl`: `30px` (`700`, `1.12`) | `xl`: `24px` (`700`, `1.18`) | `lg`: `20px` (`600`, `1.25`) | `md`: `16px` (`Nunito` `700`, `1.45`) | `sm`: `14px` (`700`, `1.40`) | `xs`: `12px` (`700`, `1.35`).
- **Numeric Stability & Stroke Legibility**:
  - **Mandatory `tabular-nums`**: Every score (`AnimatedScoreValue`), VS timer, Trophy balance, MMR delta, weekly countdown, and Kubo Pass progress counter **must** apply `font-variant-numeric: tabular-nums` so numbers never jitter horizontally.
  - **Contrast Stroking**: White/gold `Baloo 2` text placed over Royal Blue backdrops or painted arenas uses `.game-stroke` (`#0c183e` directional outline/drop shadow). Text over Matte Slate-Stone panels uses crisp dark-navy ink (`#111e42` / `#1A2B5C`).

### Tactile UI Components & Touch Ergonomics
- **`3D lip` Buttons (`StudioUI.tsx` `GameButton`)**: Six semantic finishes (`gold`, `green`, `battle`, `blue`, `slate`, `danger`), each featuring a `1.5px–2px` top-left inner highlight (`135°`), `3px–5px` solid bottom lip, palette-tinted navy ambient shadow, and `85ms` (`ANIMATION_TOKENS.buttonPress`) `translateY(3px)` press sink.
- **Touch Target Enforcement (`>= 48dp`)**: Every interactive button, tab, close icon, pin button, and storefront CTA **must measure at least `48px × 48px`** (`SPACING_TOKENS.touchMin = 48`, `touchPreferred = 48`) with `>= 8px` (`SPACING_TOKENS.s8`) gap between adjacent targets.
  - *Required Remediation*: Current codebase pockets below `48dp`—including `STOREFRONT_CTA_BASE` (`minHeight: 34` in `src/ui/ShopScreen.tsx:128`), `44px` `.modal-inline-close` / `.home-top-ribbons > button` / `.tab-btn` (`src/styles/modals.css`, `src/styles/home.css`), and any `36–38px` compact triggers flagged in `docs/ART_BIBLE.md`—must be brought up to `>= 48dp` hit areas (using expanded touch padding where visual pill height stays compact).
- **Zero Glassmorphism**: `.modal-backdrop` uses a clean solid translucent dark-sapphire scrim (`SURFACE_TOKENS.scrimBackdrop: rgba(8, 14, 36, 0.78)`), paired with solid Matte Slate-Stone cards (`#dce6f7` → `#c7d6ee`). `backdrop-filter: blur(...)` is prohibited across **all** graphics tiers.

### Iconography Unification Plan (`src/ui/GameIcons.tsx` Only)
All UI, HUD, navigation, shop, and social icons must belong to **one unified custom 2D sculpted vector language** in `src/ui/GameIcons.tsx`:
- **Visual Spec (`ICON_TOKENS`)**: Thick `#0c183e` outer contour (`1.8px`–`2.6px`, `paintOrder="stroke fill"`), saturated dual-tone vector fills, and a soft `135°` top-left specular crescent (`0.55` opacity). Scale steps: `16px (xs)`, `20px (sm)`, `24px (md)`, `32px (lg)`, `46px (hero)`.
- **Retire `public/icons/3d-*.png` Mismatches**:
  - `TrophyArt` (`size >= 24`), `CrownArt` (`size >= 24`), `Chest3DArt`, and `Gem3DArt` in `GameIcons.tsx` currently swap to legacy pre-rendered raster PNGs (`public/icons/3d-trophy.png`, `3d-crown.png`, `3d-chest.png`, `3d-gem.png`) with stale `"Blender 3D"` comments and CSS `filter: drop-shadow(...)`.
  - **Art Bible Rule**: Retire those 4 mismatched `3d-*.png` assets from runtime UI rendering and unify `TrophyArt`, `CrownArt`, `Chest3DArt`, and `Gem3DArt` at **all sizes** (`14px` to `98px`) as clean inline 2D Royal Craft SVGs (or matching 2D Royal Craft icon sprites logged in `PROVENANCE.md`) with baked vector ground shadows instead of CSS `filter: drop-shadow`.
- **Purge `lucide-react` Stock Leaks**:
  - Replace the remaining thin-line `lucide-react` imports (`Settings` in `src/ui/App.tsx:3` and `src/ui/PlayArena.tsx:4`) with the already-authored `SettingsGearIcon` in `GameIcons.tsx`, enabling complete removal of `lucide-react` from the production bundle.
- **Zero OS Emojis**: Replace any remaining OS flag/UI emojis (e.g., `FLAG_TO_CODE` fallback glyphs or `🏆` inside structured UI headers) with crisp `GameIcons.tsx` SVGs or clean ISO country badges.

### Explicit Responsive Fix for `"Kraliyet Are..."` Truncation (`360×640` & `390×844`)
- **Verified Root Cause (`src/styles/home.css:1285-1546`)**: `.home-center-arena` places `.arena-showcase-pedestal` between two `64px` (`.home-side-rail`, `54px` at `<=360px`) side columns, leaving only `~108–112px` for `.arena-showcase-title` when `.arena-showcase-bottom` forces both the title (`"Kraliyet Arenası"`) and `.arena-themes-chip` (`"Temalar >"`) onto a single horizontal `nowrap` flex row—clipping `"Kraliyet Arenası"` to **`"Kraliyet Are..."`** at both `360×640` and `390×844`.
- **Mandatory Layout Rule**:
  1. **Decouple Title & Action Chip**: Move `.arena-themes-chip` (`"Temalar →"`) to the **top-right corner inside `.arena-showcase-window`** (or a dedicated header strip) so the bottom caption bar (`100%` of showcase width) belongs exclusively to `.arena-showcase-title`.
  2. **Widen Center Showcase**: Reduce Home side-rail clutter to max `2` compact quick tiles per side or relocate secondary tiles into a clean horizontal strip/drawer below `680px` height, guaranteeing **at least `200px` readable horizontal span** for `.arena-showcase-title` on `360px` viewports.
  3. **Allow Clean 2-Line Fallback**: Set `.arena-showcase-title` to `font-size: clamp(14px, 3.8vw, 17px)`, allowing clean 2-line wrapping (`-webkit-line-clamp: 2`) instead of mid-word `text-overflow: ellipsis` on `"Kraliyet Arenası"` and all localized theme names across 11 languages.

### Key Screens Visual Direction (New Loading Screen + 3 Key Screens)

1. **Dedicated Royal Craft Loading / Entry Screen (`index.html` splash → `LoadingEntry`)**:
   - **Visual Architecture**: Full-bleed portrait `9:16` Royal Sapphire arched stone rotunda backdrop (`docs/art-direction/concept-a-royal-craft.jpg` composition without baked chest-label clutter), featuring Kubo in `loading_wave` pose centered in the upper-mid stage (`~55%` vertical focal zone) above a **live `Baloo 2` `KUBO CLASH` wordmark lockup** (`kubo` `#f8fafc` + `clash` `#fde047` with `#0c183e` stroke).
   - **Real Progress Bar**: Sculpted recessed slate-navy progress track (`14px` tall, `#091436` trough, `#60a5fa` border) filled with Warm Royal Gold (`#fde047` → `#f59e0b`) driven exclusively by actual boot milestones (`React hydration`, `Baloo 2` / `Nunito` font readiness, active `.webp` decode, local/session init; target `<= 1.2s`, **zero artificial delay timers**, 100% offline-capable). First-time boot transitions frictionlessly into Guest Play.

2. **Key Screen 1 — Home Focus (`HomeScreen`)**:
   - **3-Tier Visual Hierarchy**:
     - *Tier 1 (Hero Action — Dominant Thumb Zone)*: Full-width tactile gold `HEMEN OYNA` (`ClassicInfiniteIcon` + `Baloo 2`, height `>= 56dp`), paired cleanly below with `Macera` (`N/20`) and `1v1 VS` / Inventory access (`>= 48dp` targets).
     - *Tier 2 (Arena Pedestal & League Anchor)*: Center Royal Craft pedestal displaying the active painted theme (with untruncated title per the fix above), compact `LeagueShieldArt` + MMR badge, and single docked stats strip (`Best` / `Weekly`).
     - *Tier 3 (Compact Header & Peripheral Quick Access)*: Top bar (`Avatar / Name`, `Trophy` counter, `SettingsGearIcon`) + restrained side/quick icons preserving **`>= 20%` breathable Royal Blue space** across the viewport height.

3. **Key Screen 2 — Matchmaking VS Radar & Honest Bot Disclosure (`VsLobbyScreen` + Searching Overlay)**:
   - **Lobby Clarity**: Displays real server `livePresence.onlineByTier` telemetry (retiring fake sine-wave `getOnlineCountForTier` counts), 4 clearly differentiated `VS_ARENA_TIERS` Matte Slate-Stone cards (`VsTierEmblem3D` + locked `Padlock3DArt` + `ChainBand3D` treatment), and symmetric MMR filter selectors.
   - **Searching Overlay & Handover Transparency**: Concentric gold/sapphire radar pulse (`roomRadarPulse`) around `SwordsArt`. If no live human matches within **`3500ms`** (`850ms` offline), the search overlay switches cleanly to an **explicit amber-bordered Matte Slate-Stone handover notice** (*"Canlı rakip bulunamadı — Bot Rakip ile eşleşildi / Pratik Maçı"*) displaying the rival's **`BOT RAKİP`** badge and transparent MMR/Trophy rule tag **before** the board fades in.

4. **Key Screen 3 — Match End & `720×900` Share Card (`PlayArenaEndModal`)**:
   - **Modal Architecture**: Centered (or bottom-docked on narrow mobile) Matte Slate-Stone panel (`#dce6f7` → `#c7d6ee`, `24px` radius, `0 8px 0 #6c89bd` lip) over a solid `rgba(8, 14, 36, 0.78)` dark-sapphire scrim.
   - **Information Order**:
     1. Kubo `victory` / `defeat` header crest + result ribbon (`ZAFER!`, `YENİ REKOR!`, `1–3★`, or calm `TEKRAR DENE`).
     2. Score & Trophy summary (`tabular-nums`) + `LeagueShieldArt` with exact `scoring.ts` MMR delta (`+10..+39` win / `0.8×` close-loss cushion) and unmistakable **`BOT RAKİP` vs verified human badge**.
     3. Dominant thumb-zone buttons (`>= 48dp`): Gold `Rövanş / Tekrar Oyna`, Royal Blue `Skor Kartı Paylaş` (`720×900` PNG export rendered with live `Baloo 2` + `Nunito` and active painted arena frame), and clean secondary exit.

---

## 8. Asset Standards & VFX

### Unified Lighting Rig
- **Single Directional Source**: `LIGHT_SOURCE = { angleDeg: 135, vectorX: -0.707, vectorY: -0.707 }` (Top-Left Key Light).
- Every Canvas tile bevel, board empty-socket recess, `GameIcons.tsx` highlight arc, UI `3D lip` top edge, and painted Kubo / arena illustration must cast highlights on the **top-left (`-X, -Y`)** and shadows toward **bottom-right (`+X, +Y`)**.

### Naming Convention & Directory Structure
- **Canonical Asset Pattern**: `kubo_<category>_<name>_<variant>.<ext>` (strictly lowercase `[a-z0-9_]` `_`-delimited segments matching `asset-manifest.md` §1.1 & `technical-preferences.md`; zero uppercase, spaces, hyphens, or `@` symbols; `<category>` in `{char, env, tile, icon, ui, vfx, font, sfx, bgm}`).
  - Examples: `kubo_char_kubo_loading_wave_2x.webp`, `kubo_char_kubo_victory_1x.webp`, `kubo_env_loading_royal_arch_2x.webp`, `kubo_ui_badge_bot_rival.svg`.
- **Existing Runtime Theme Paths (Preserved Contract)**: `public/themes/<theme-id>.webp` (full portrait backdrop) and `public/themes/thumbs/<theme-id>.webp` (storefront card thumbnail) for the `13` painted themes.

### Resolution, Format & Bundle Budgets

| Asset Category | `@1x` Target | `@2x` Master Max | Format & Color Space | File Size Budget | Notes |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **Arena Backdrops (`env`)** | `540×960` | `720×1280` (up to `1080×1920` source) | `.webp` (lossy q82–88), **sRGB** | `<= 180 KB` master (`<= 95 KB` steady runtime per `asset-manifest.md`) | Zero baked text; central 55% low-contrast for board clarity |
| **Theme Thumbnails (`env_thumb`)** | `240×160` | `360×240` | `.webp` (q80), **sRGB** | `<= 35 KB` master (`<= 25 KB` strict runtime cap) | Cropped to showcase hero arch (`background-position: center 18%`) |
| **Kubo Mascot States (`char`)** | `256×256` | `384×384` runtime (`512×512` master) | `.webp` (alpha q90) or inline `.svg`, **sRGB** | `<= 120 KB` master (`<= 28 KB` `@2x` `.webp` / `<= 6 KB` SVG) | Transparent cutout, `#0c183e` outline, zero baked text |
| **UI / HUD / League Icons (`icon`)** | Vector (`16–46px`) | Scalable SVG | Inline React SVG (`GameIcons.tsx`) | `<= 4 KB` / icon | Replaces `public/icons/3d-*.png` and `lucide-react` |
| **Share Score Card (`card`)** | `720×900` | `720×900` | Runtime Canvas `.png` export, **sRGB** | In-memory export | Live `Baloo 2` + `Nunito` rendered at capture time |
| **Total Release AAB Budget** | — | — | Android Capacitor Release Build | **`<= 18 MB`** *(observed baseline `10.65 MB`)* | Cold start `<= 2.2s`; PSS memory ceiling `< 260 MB` |

### HTML5 Canvas 2D & WebView Performance Budgets
- **DPR Cap (`<= 1.5x`)**: `BoardCanvas.tsx` and `drawBlock.ts` strictly clamp `const dpr = Math.min(window.devicePixelRatio || 1, 1.5);` to protect fill-rate on mid-tier Android WebViews (`SM-A346E` target, `P95 <= 16.67 ms`, thermal status `NONE/LIGHT`).
- **Offscreen Caching**:
  - `tileSpriteCache`: Bounded **`96`-entry LRU cache** (`MAX_TILE_SPRITES = 96`) storing pre-baked 4-facet bevels, `2.8%–3.8%` procedural ceramic micro-grain (`applyCeramicMicroTexture`), and colorblind micro-emblems. Zero per-frame pixel noise loops.
  - `buildStaticBoardCache`: Pre-bakes outer bezel, `4×4` quadrant divider, and all 64 concave sockets into 1 offscreen bitmap per size/DPR/theme change.
- **Refresh Cadence**: `60 FPS` during active drag, `placeSquash`, or line-clear cascades; **`~12 FPS` (`84ms` throttle)** for passive `bomb`/`prism`/`galaxy` shimmer; **`0 FPS` idle sleep** when static.

### VFX & Motion Budgets (`VFX_BUDGET_TOKENS` — `48 / 3 / 2`)
- **Strict Canvas Pool Caps (`src/design/tokens.ts` & `src/render/vfx.ts`)**:
  - **`maxParticles: 48`** (`QUALITY_BUDGET_SCALES`: `48` high / `32` medium / `20` low based on hardware cores & RAM).
  - **`particlesPerClearedCell: 3`** (`3` high / `2` medium / `1` low).
  - **`maxPopupCount: 2`** simultaneous praise badges (`HARİKA!`, `MÜKEMMEL!`, `MUHTEŞEM!`, `EFSANE!`, `TAM TEMİZLİK!`).
- **Choreography & Kinesthetics**:
  - `touchLiftOffsetPx: 62` upward drag clearance (`dragScaleMultiplier: 1.06`) on a GPU-promoted `translate3d` drag layer.
  - `buttonPress`: `85ms` (`cubic-bezier(0.2, 0.8, 0.3, 1)`).
  - `placeSquash`: `180ms` volume-preserving spring (`sx: 1.12 -> 0.96 -> 1.0`, `sy = 1 / sx`).
  - `cellFlash` (`90ms` warm gold/white flash) → `lineBreak` (`220ms`, stepped by `waveStepDelayMs: 19` per cleared cell along row/col wave).
  - Camera Shake: `shakeBase: 4.5`, `+2.2` per combo (`shakePerCombo`), strictly clamped at `shakeMax: 15`.
- **Banned WebView Anti-Patterns**:
  - **Zero `ctx.shadowBlur`** in Canvas 2D (`vfx.ts` / `drawBlock.ts`).
  - **Zero `backdrop-filter: blur(...)`** in CSS (`modals.css` / `base.css`).
  - **Zero moving/animated CSS `filter: drop-shadow(...)`** on drag overlays, splash icons, or `GameIcons.tsx` components (bake ground ellipses inside SVG or use static `box-shadow`).
  - **Zero `setState` inside 60 FPS animation/drag loops** (update DOM scores via isolated leaf refs like `AnimatedScoreValue`).

### Provenance & Commercial License Gate (`docs/PROVENANCE.md`)
- Every asset in `public/`, `src/ui/GameIcons.tsx`, and `docs/art-direction/` **must** have an active entry in `docs/PROVENANCE.md` recording:
  1. Exact file path / component name.
  2. Authoring method (Canvas 2D procedural code, original inline SVG, SIL OFL 1.1 font `.woff2`, or Antigravity `image-generator` with prompt & date).
  3. **Zero-baked-text verification** sign-off.
  4. **Commercial redistribution license verification** (mandatory gate before Phase 6 Play Store release of `com.kuboclash.game` for any `image-generator` asset such as Kubo mascot states and loading backdrop).

---

## 9. Reference Direction & Accessibility

### Comparable Quality Bars & Divergence Matrix

| Reference Anchor | What KuboClash Takes From It | What KuboClash Explicitly Avoids / Diverges From |
| :--- | :--- | :--- |
| **[concept-a-royal-craft.jpg](file:///C:/Users/Furka/.gemini/antigravity/scratch/kuboclash-repo/docs/art-direction/concept-a-royal-craft.jpg)** *(Primary Visual Anchor)* | Arched Royal Sapphire evening stone architecture, warm sconce rim balance, matte glazed turquoise-ceramic **Kubo** with forged-gold corner filigree & mini crown, and `135°`-chamfered ceramic tile tactility | Any baked UI badges, text, or cluttered decorative props inside gameplay center zones |
| ***Royal Match*** | Plush physical button `3D lip` weight, warm Matte Slate-Stone panel framing against Royal Blue stages, cohesive `135°` lighting, and crisp `60 FPS` clear choreography | Match-3 gravity cascade randomness, 5-heart energy lockouts, pay-to-clear level walls, and heavy narrative renovation screens |
| ***Block Blast!*** | Instant `8×8` spatial grid contrast, zero-clutter 3-piece tray cadence, `62px` thumb-lift legibility, and escalating clear satisfaction | Unannounced impossible "brick" trays (`S_3` protects KuboClash solo), neon synthwave purple/pink glow drift, and zero competitive depth |
| ***Tetris 99 / Tetr.io*** | Shared-seed competitive tension, peripheral rival mini-board radar alerts (`KOMBO!`, `SON DÜZLÜK!`), and clean MMR league prestige | Tiny multi-board desktop clutter or unplayable two-handed controls; KuboClash distills parity rivalry into a one-handed portrait `9:16` sprint with explicit `BOT RAKİP` disclosure |

### Accessibility & Inclusivity Minimums (Mandatory Gates)

1. **Color & Contrast (WCAG AA+ Game Standard)**:
   - Body copy on Matte Slate-Stone (`#dce6f7`–`#c7d6ee`) uses `#111e42` / `#1A2B5C` (`>= 9:1` contrast); secondary text uses `#52648E` (`>= 4.5:1`).
   - Light copy on Royal Sapphire (`#0b163b`–`#1d4ed8`) uses `#f8fafc` (`>= 4.5:1`), plus `#0c183e` `.game-stroke` over illustrated backgrounds.
   - Gameplay blocks over `#111c40` / `#1b2a59` sockets maintain `>= 3:1` luminance contrast and crisp `1.35px` dark-navy boundary strokes.
2. **Colorblind Safety (Never Color Alone)**:
   - Every block color (`BLOCK_PALETTE_TOKENS[0..6]`) renders its unique `MicroEmblemKind` (`dot`, `diamond`, `bar`, `ring`, `cross`, `chevron`, `twin`) at `bs >= 10` across all 16 skins and mini tray pieces.
   - Valid/invalid drop previews combine color (`sky` vs `coral`) with pre-clear golden row/column outline beams (`#fde047`) and distinct audio/haptic cues.
   - Special blocks (`bomb`, `prism`, `ice`, `gold_cup`) carry distinct silhouettes (`sphere + fuse`, `8-point star`, `frosted fracture bevel`, `sculpted chalice`) readable in grayscale.
3. **Typography, Readability & Touch Targets**:
   - Minimum body font size `12px` (`TYPOGRAPHY_TOKENS.scale.xs`, `Nunito 700`), primary interactive labels `>= 14px`, zero ellipsis truncation on primary showcase titles (`"Kraliyet Arenası"`).
   - Minimum interactive touch target `>= 48dp × 48dp` (`SPACING_TOKENS.touchMin`) with Android safe-area inset padding (`env(safe-area-inset-*)`).
4. **Reduced Motion, Eco Mode & RTL Integrity**:
   - Respect `@media (prefers-reduced-motion: reduce)` and `[data-graphics="eco"]`: disable floating crest cubes, idle tray sway, camera shake, radial flare sweeps, and passive `12 FPS` special-tile pulses while preserving instant `placeSquash`-free snap and clear feedback.
   - Support `[dir="rtl"]` (Arabic) UI mirroring while isolating `.board-canvas-wrap`, `.tray`, and `.tabular-nums` strictly as `direction: ltr; unicode-bidi: isolate;` so spatial grid coordinates and score digits remain invariant.
