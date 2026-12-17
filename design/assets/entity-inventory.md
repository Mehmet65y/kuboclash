# Visual Entity & Screen Inventory — KuboClash

> **Generated**: 2026-12-17  
> **Branch / Scope**: `studio/phase-1` (`com.kuboclash.game`) — Option B (`React 19.1.0` + `HTML5 Canvas 2D <= 1.5x DPR` + `Inline SVG GameIcons.tsx` + `Capacitor 8.6.3 Android`)  
> **Sources Read**:  
> - `design/gdd/game-concept.md`  
> - `design/gdd/game-pillars.md`  
> - `design/gdd/systems-index.md`  
> - `design/gdd/core-systems-reverse.md`  
> - `design/art/art-bible.md` *(Phase 1 Art Bible v3.0 — locked Royal Craft, Kubo physical spec, `Baloo 2` + `Nunito`, `slateTop..slateLip` reconciliation)*  
> - `docs/ART_BIBLE.md` & `docs/DESIGN_SYSTEM.md` *(Phase 0 historical references)*  
> - `docs/PROVENANCE.md`  
> - `docs/PHASE0_PERF_PROFILE.md`  
> - `docs/PLAY_STORE_ASO_AND_LAUNCH.md`  
> - `docs/engine-reference/capacitor-canvas/VERSION.md`  
> - `.agents/docs/technical-preferences.md`  
> - Code & Disk Verification: `src/design/tokens.ts`, `src/render/drawBlock.ts`, `src/render/BoardCanvas.tsx`, `src/render/PieceMini.tsx`, `src/render/ThemePreviewBoard.tsx`, `src/render/vfx.ts`, `src/render/audio.ts`, `src/systems/themes.ts`, `src/systems/vsModes.ts`, `src/systems/storeBundles.ts`, `src/systems/kuboPass.ts`, `src/systems/piggyBank.ts`, `src/systems/luckyWheel.ts`, `src/systems/levels.ts`, `src/systems/potions.ts`, `src/systems/achievements.ts`, `src/systems/economy.ts`, `src/systems/shareScoreCard.ts`, `src/ui/GameIcons.tsx`, `src/ui/HomeScreen.tsx`, `src/ui/PlayArena.tsx`, `src/ui/arena/PlayArenaEndModal.tsx`, `src/ui/VsLobbyScreen.tsx`, `src/ui/ShopScreen.tsx`, `src/ui/LuckyWheelModal.tsx`, `src/ui/PiggyBankModal.tsx`, `src/ui/KuboPassModal.tsx`, `src/ui/DailyHubModal.tsx`, `src/ui/RewardRevealModal.tsx`, `src/ui/SettingsModal.tsx`, `index.html`, `public/*`, `docs/store-assets/*`

---

## Locked Art Direction & Non-Negotiable Technical Rules

| Rule | Locked Phase 1 Specification |
|---|---|
| **Visual Direction** | **Royal Craft** (*Mat Seramik & Kraliyet Taşı*) — tactile satin-glazed ceramic blocks, carved stone board recesses, matte slate-stone UI cards (`#dce6f7 -> #c7d6ee`, border `#93add8`, lip `#6c89bd` — *note: reconcile `SURFACE_TOKENS.slateTop..slateLip` ivory alias in `src/design/tokens.ts:141-150` during Phase 2/4*), `3D lip` buttons on Royal Sapphire evening stage (`#0b163b -> #1c3582`). |
| **Single Light Source** | **`135°` Top-Left Key Light** (`LIGHT_SOURCE`: `vectorX = -0.707`, `vectorY = -0.707`) shared across Canvas 2D bevels, SVG specular crescents, Kubo mascot rim light, and CSS button lips. |
| **Forbidden Pipelines & Leaks** | **Zero Blender / Blender MCP 3D**, **zero baked-in text/digits/labels** inside any raster or vector art asset, **zero `#000000` shadows** (use `#09102a` / `#0c183e`), **zero `backdrop-filter: blur`**, **zero moving CSS `filter: drop-shadow`**, **zero neon purple-pink Fever glow**, **zero `lucide-react` stock outline leaks**. |
| **Live Typography** | **`Baloo 2` (`500–800`) + `Nunito` (`400, 600–900`)** rendered dynamically in DOM/Canvas (`tabular-nums` on all scores, timers, MMR, trophies). *(Supersedes legacy `Fredoka` wording in `docs/ART_BIBLE.md` / `game-pillars.md`.)* |
| **Rendering Targets** | HTML5 Canvas 2D (`<= 1.5x` DPR, `MAX_TILE_SPRITES = 96`), Custom Inline SVG (`src/ui/GameIcons.tsx`), `1x/2x` `.webp`/`.png` transparent layers & painted arena `.webp` backdrops. |

---

## Inventory Summary by Disposition

| Category | Total Items | `New` | `Upgrade / Replace` | `Reuse / Verify` | `Retire / Migrate` |
|---|---:|---:|---:|---:|---:|
| **Entities — P1 Mascot, Backdrops, Core Meta & Leagues** (`ASSET-001..027`) | 27 | 12 | 6 | 9 | 0 |
| **Entities — P2 Skins, Special Tiles, Props & Store** (`ASSET-028..064`) | 37 | 1 | 7 | 29 | 0 |
| **Entities — P2 Arena Themes (`13 .webp` + `7 .svg`, excl. `13` paired thumbs)** (`ASSET-088..107`) | 20 | 0 | 1 | 12 | 7 |
| **UI Screens & Modals (§4.4 Key Screens + Meta)** | 20 | 1 | 12 | 7 | 0 |
| **HUD Elements & Controls** | 16 | 0 | 7 | 9 | 0 |
| **VFX / Particles** (`ASSET-065..076`) | 12 | 4 | 1 | 6 | 1 |
| **Audio (Procedural Web Audio Only)** (`ASSET-077..087`) | 11 | 0 | 2 | 9 | 0 |
| **Total Tracked Inventory Rows** | **143** | **18** | **36** | **81** | **8** |

---

## 1. Entities

### 1.1 Priority 1 — Kubo Mascot (`char_kubo_*`) & Friendly Rival Badge

Kubo is the game's expressive, friendly cubic companion evolving from the geometric 4-block crest in `GameIcons.tsx` (`KuboCrest`), crafted per [art-bible.md](file:///C:/Users/Furka/.gemini/antigravity/scratch/kuboclash-repo/design/art/art-bible.md) §5 in **turquoise-teal matte ceramic** (`#2dd4bf` surface, `#99f6e4` `135°` highlight, `#0f766e` underside shadow) with `~22%` chamfered corners, **forged-gold corner filigree brackets**, a **3-peak/5-orb mini Royal Crown**, stubby ceramic arms/feet, and `#0c183e` (`1.8–2.6px`) contour separation. **All 8 poses + rival badge contain zero baked text.**

| # | Asset ID | Canonical Name | Type | Priority | Disposition | Visual & Functional Description | Source Doc / Code Ref | Status |
|---:|---|---|---|---|---|---|---|---|
| 1 | `ASSET-001` | `char_kubo_loading_wave` | Character | **P1** | **New** | Kubo standing on carved sapphire plinth, right arm raised in warm greeting wave, joyful eyes, subtle gold star emblem on chest. Displayed on Entry/Loading screen (`<= 1.2s`). | `game-concept.md`, §4.4 Key Screen 1 | Needed |
| 2 | `ASSET-002` | `char_kubo_idle` | Character | **P1** | **New** | Neutral friendly stance with gentle attentive eyes and subtle `135°` ceramic sheen; anchors Home focus pedestal beside active arena window without cluttering layout. | `game-concept.md`, `HomeScreen.tsx` | Needed |
| 3 | `ASSET-003` | `char_kubo_happy_combo` | Character | **P1** | **New** | Upward bounce pose with open-mouth smile and raised fist/cube spark; triggers outside `8×8` board bounds on `HARİKA` / `MÜKEMMEL` multi-line clears. | `game-concept.md`, `PlayArena.tsx` | Needed |
| 4 | `ASSET-004` | `char_kubo_fever_cheer` | Character | **P1** | **New** | Royal Gold & Warm Amber aura cheer (`streak >= 6`, `Seri 3–5`), golden headband/crown glint; strictly zero neon purple/pink glow. | `tokens.ts` (`FEVER_PHASE_TOKENS`) | Needed |
| 5 | `ASSET-005` | `char_kubo_hint_thinking` | Character | **P1** | **New** | Tilted cube posture, one hand on chin, small golden lightbulb/sparkle silhouette (no words) for FTUE Steps 1–2 (`PlayArena.tsx`) and gentle idle nudges. | `game-concept.md`, `PlayArena.tsx:2297` | Needed |
| 6 | `ASSET-006` | `char_kubo_worried_low_moves` | Character | **P1** | **New** | Composed alert expression with single cyan sweat-drop (aligned to `VsEmoteArt` `sweat` motif) for Adventure `maxMoves <= 3` or crowded board warning (`occupancy >= 75%`). | `levels.ts`, `PlayArena.tsx:2100` | Needed |
| 7 | `ASSET-007` | `char_kubo_victory` | Character | **P1** | **New** | Celebratory raised-arms triumph holding mini golden trophy/crown silhouette; anchors Classic New Record, Adventure 1–3★ Win, and VS Victory modals. | §4.4 Key Screen 3, `PlayArenaEndModal.tsx` | Needed |
| 8 | `ASSET-008` | `char_kubo_defeat` | Character | **P1** | **New** | Warm encouraging expression (gentle supportive wave / determined nod—never mocking or punishing) paired with VS consolation trophy & Classic/Adventure retry prompt. | §4.4 Key Screen 3, `game-pillars.md` | Needed |
| 9 | `ASSET-009` | `char_rival_sidekick_badge` | Character / Badge | **P1** | **New** | Friendly opposing cube-knight silhouette/frame (`BOT RAKİP` robot/visor variant vs human challenger sapphire-gold crest) ensuring zero ambiguity between live humans and `VsBotRunner`. | `game-pillars.md` Pillar 3, `PlayArena.tsx:2738` | Needed |

---

### 1.2 Priority 1 — Loading / Entry & Key Screen Framing Backdrops

| # | Asset ID | Canonical Name | Type | Priority | Disposition | Visual & Functional Description | Source Doc / Code Ref | Status |
|---:|---|---|---|---|---|---|---|---|
| 10 | `ASSET-010` | `env_loading_royal_arch` | Environment | **P1** | **New** | Layered text-free Royal Sapphire archway scene (`#0b163b -> #1c3582`), carved stone columns, twin empty torch sconces (`vfx_torch_glow_loading`), and lower recessed pedestal for `char_kubo_loading_wave`. Live DOM `Baloo 2` logo & real milestone bar overlay cleanly above arch. | `game-concept.md` §4.4 Screen 1, `index.html` | Needed |
| 11 | `ASSET-011` | `env_home_backdrop` | Environment | **P1** | **Upgrade** | Serene Royal Blue backdrop (`SURFACE_TOKENS.royalTop..royalDeep`) keeping `>= 20%` breathable space around the 3-tier Home hierarchy and framing the active theme window without `"Kraliyet Are..."` truncation. | `HomeScreen.tsx`, `docs/ART_BIBLE.md` §8 | Needed |
| 12 | `ASSET-012` | `env_share_card_frame` | Environment / Canvas | **P1** | **Reuse / Verify** | Procedural `720×900` Canvas 2D Share Card template (`renderShareCardBlob`) with Royal Sapphire gradient, gold border, warm cream center pedestal, dynamic league shield, and live `Baloo 2`/`Nunito` stats. Verify zero `#000000` shadows and add `BOT RAKİP` tag clarity for VS cards. | `src/systems/shareScoreCard.ts:52`, `PlayArenaEndModal.tsx` | Reuse/Verify |

---

### 1.3 Priority 1 — Core Meta Icons & 8 League Crests (`GameIcons.tsx` Unified Royal Craft)

> [!IMPORTANT]
> **Phase 0 PNG Bloat Cleanup**: `public/icons/` currently holds four `512×512` PNGs (`3d-chest.png` `142.62 KB`, `3d-crown.png` `164.60 KB`, `3d-gem.png` `107.56 KB`, `3d-trophy.png` `161.17 KB`) totaling **`575.95 KB` on disk** and **`4.00 MB` decoded RGBA**, annotated in `GameIcons.tsx` as legacy `"Blender 3D"` renders and styled with GPU-costly `filter: drop-shadow(...)`. Priority 1 replaces/unifies all four into clean Royal Craft 2D SVG / lightweight sprites.

| # | Asset ID | Canonical Name | Type | Priority | Disposition | Visual & Functional Description | Source Doc / Code Ref | Status |
|---:|---|---|---|---|---|---|---|---|
| 13 | `ASSET-013` | `icon_chest_closed` | Item / Icon | **P1** | **Replace / Unify** | Closed Royal Gold-trimmed oak/sapphire treasure chest (`#0c183e` `2.4px` contour, `135°` bevel highlight, gold clasp). Replaces `public/icons/3d-chest.png` (`142.62 KB`) and aligns with `TreasureChestIcon`. | `GameIcons.tsx:646, 1269`, `PROVENANCE.md` | Needed |
| 14 | `ASSET-014` | `icon_chest_opening` | Item / Icon | **P1** | **New** | Mid-open chest (`25°–35°` tilted lid) emitting warm `#fde047` Royal Gold interior radiance for `RewardRevealModal`, Star Chests (`12/25/40/55★`), and Club Chest unboxing beat. | `RewardRevealModal.tsx`, `levels.ts:52` | Needed |
| 15 | `ASSET-015` | `icon_chest_open` | Item / Icon | **P1** | **Upgrade / Unify** | Fully open chest with raised lid, visible gold/gem rim sheen, and settled sparkle cues (`TreasureChestIcon opened` unified across `16px–64px`). | `GameIcons.tsx:1269`, `DailyHubModal.tsx` | Needed |
| 16 | `ASSET-016` | `icon_meta_trophy` | Item / Icon | **P1** | **Replace / Unify** | Primary Trophy (`🏆`) currency emblem. Unifies `TrophyArt` (`size < 24` inline SVG) and `size >= 24` (`3d-trophy.png` `161.17 KB` retired) into one crisp Royal Gold SVG valid from `16px` HUD pill to `52px` reward hero. | `GameIcons.tsx:85`, `PHASE0_PERF_PROFILE.md` P2 | Needed |
| 17 | `ASSET-017` | `icon_meta_crown` | Item / Icon | **P1** | **Replace / Unify** | Royal Jeweled Crown (`CrownArt` + `JackpotCrown3D`) with cobalt velvet cushion, ruby/sapphire inlays, `#0c183e` contour. Retires `public/icons/3d-crown.png` (`164.60 KB`). | `GameIcons.tsx:170, 1834`, `achievements.ts` | Needed |
| 18 | `ASSET-018` | `icon_meta_gem` | Item / Icon | **P1** | **Replace / Unify** | Faceted Royal Gemstones (`GemStone3D`: `sapphire`, `ruby`, `amethyst`, `emerald`, `prism`). Retires `public/icons/3d-gem.png` (`107.56 KB`) and removes stacked CSS `filter: drop-shadow` on `GemStone3D`. | `GameIcons.tsx:663, 1955`, `achievements.ts` | Needed |
| 19 | `ASSET-019` | `icon_meta_coin` | Item / Icon | **P1** | **New / Unify** | Embossed Royal Gold Coin/Medallion (`135°` rim highlight, cube relief stamp, `#0c183e` contour) serving `golden-empire` / `pirate-cove` `'coin'` explosion particles and Piggy Bank fill stream visuals (while preserving Trophies as the wallet currency). | `tokens.ts:720, 786`, `piggyBank.ts` | Needed |
| 20 | `ASSET-020` | `icon_league_bronze` | Crest / Icon | **P1** | **Reuse / Verify** | **Bronz Ligi (`0+` MMR)**: Warm bronze kite shield (`#cd7f32`, `#e6a15c` 135° catch, central boss stud). Replaces legacy `🥉` badge in `scoring.ts:4`. | `GameIcons.tsx:277`, `scoring.ts:4` | Reuse/Verify |
| 21 | `ASSET-021` | `icon_league_silver` | Crest / Icon | **P1** | **Reuse / Verify** | **Gümüş Ligi (`300+` MMR)**: Brushed steel-silver kite shield (`#cbd5e1`, cobalt chevron, crisp `#f1f5f9` top-left facet). Replaces `🥈` string. | `GameIcons.tsx:298`, `scoring.ts:5` | Reuse/Verify |
| 22 | `ASSET-022` | `icon_league_gold` | Crest / Icon | **P1** | **Reuse / Verify** | **Altın Ligi (`700+` MMR)**: Crowned golden shield (`#facc15`, center star, `#b45309` bottom bevel). Replaces `🥇` string. | `GameIcons.tsx:317`, `scoring.ts:6` | Reuse/Verify |
| 23 | `ASSET-023` | `icon_league_diamond` | Crest / Icon | **P1** | **Reuse / Verify** | **Elmas Ligi (`1200+` MMR)**: Octagonal sapphire-diamond crest (`#38bdf8`, `#bae6fd` upper facet, `#0369a1` shadow). Replaces `💎` string. | `GameIcons.tsx:348`, `scoring.ts:7` | Reuse/Verify |
| 24 | `ASSET-024` | `icon_league_master` | Crest / Icon | **P1** | **Reuse / Verify** | **Usta Ligi (`1800+` MMR)**: Winged emerald heraldic shield (`#34d399`, `#6ee7b7` wings, faceted emerald core). Replaces `⚜️` string. | `GameIcons.tsx:367`, `scoring.ts:8` | Reuse/Verify |
| 25 | `ASSET-025` | `icon_league_grandmaster` | Crest / Icon | **P1** | **Reuse / Verify** | **Büyük Usta (`2500+` MMR)**: Crimson-amber flared-wing shield (`#fb7185` + `#fb923c`, golden diamond heart). Replaces `🔥` string. | `GameIcons.tsx:393`, `scoring.ts:9` | Reuse/Verify |
| 26 | `ASSET-026` | `icon_league_legend` | Crest / Icon | **P1** | **Reuse / Verify** | **Efsane Ligi (`3300+` MMR)**: Sunburst halo medallion framing golden shield & crimson star (`#f59e0b`, `#fef08a`). Replaces `⚔️` string. | `GameIcons.tsx:419`, `scoring.ts:10` | Reuse/Verify |
| 27 | `ASSET-027` | `icon_league_emperor` | Crest / Icon | **P1** | **Reuse / Verify** | **İmparator Ligi (`4200+` MMR)**: Celestial platinum-gold wings + triple spire crown + radiant sapphire-core star (`#fde047`, `#f8fafc`, `#38bdf8`). Replaces `👑` string. | `GameIcons.tsx:444`, `scoring.ts:11` | Reuse/Verify |

---

### 1.4 Priority 2 — Procedural Canvas 2D Block Skins, Special Tiles & Board (`src/render/`)

All 16 block skins bake offscreen into `tileSpriteCache` (`MAX_TILE_SPRITES = 96`, unified `<= 1.5x` DPR) with 7 palette hues (`BLOCK_PALETTE_TOKENS`) and 7 colorblind micro-emblems (`dot`, `diamond`, `bar`, `ring`, `cross`, `chevron`, `twin` for `bs >= 10`).

| # | Asset ID | Canonical Name | Type | Priority | Disposition | Visual & Functional Description | Source Doc / Code Ref | Status |
|---:|---|---|---|---|---|---|---|---|
| 28 | `ASSET-028` | `tile_skin_classic` | Procedural Tile | **P2** | **Reuse / Verify** | **Parlak Küpler** (`0🏆`): Matte-satin ceramic 4-facet bevel (`135°` catch), organic micro-grain, soft satin corner dot (`drawBlock.ts:385`). | `themes.ts:636`, `drawBlock.ts` | Reuse/Verify |
| 29 | `ASSET-029` | `tile_skin_crystal` | Procedural Tile | **P2** | **Reuse / Verify** | **Buz Kristali** (`650🏆`): Diagonal faceted gem cut & crisp white bevel edge (`drawBlock.ts:413`). | `themes.ts:647`, `drawBlock.ts` | Reuse/Verify |
| 30 | `ASSET-030` | `tile_skin_pixel` | Procedural Tile | **P2** | **Reuse / Verify** | **Arcade Piksel** (`950🏆`): Crisp `<= 2px` radius, L-shaped pixel specular catch, bottom-right notch (`drawBlock.ts:445`). | `themes.ts:658`, `drawBlock.ts` | Reuse/Verify |
| 31 | `ASSET-031` | `tile_skin_emerald` | Procedural Tile | **P2** | **Reuse / Verify** | **Zümrüt Mücevher** (`1700🏆`): Faceted jewel bevel framed by `#fde047` gold inner rim (`drawBlock.ts:413`). | `themes.ts:669`, `drawBlock.ts` | Reuse/Verify |
| 32 | `ASSET-032` | `tile_skin_magma` | Procedural Tile | **P2** | **Reuse / Verify** | **Magma Kor** (`2400🏆`): Dark obsidian plateau with glowing `#fde047` diagonal molten fissure + `#fdba74` top bevel (`drawBlock.ts:434`). | `themes.ts:680`, `drawBlock.ts` | Reuse/Verify |
| 33 | `ASSET-033` | `tile_skin_gold` | Procedural Tile | **P2** | **Reuse / Verify** | **Kraliyet Altını** (`3800🏆`): Gilded `#fef9c3/#fde047/#92400e` frame around jewel fill (`drawBlock.ts:453`). | `themes.ts:691`, `drawBlock.ts` | Reuse/Verify |
| 34 | `ASSET-034` | `tile_skin_galaxy` | Procedural Tile | **P2** | **Reuse / Verify** | **Kozmik Nebula** (`5800🏆`): Indigo-nebula plateau + ~12 FPS animated dual star twinkle overlay (`drawBlock.ts:715`). | `themes.ts:718`, `drawBlock.ts` | Reuse/Verify |
| 35 | `ASSET-035` | `tile_skin_candy` | Procedural Tile | **P2** | **Reuse / Verify** | **Jöle Şekerleme** (`750🏆`): Saturated sugar glaze with soft `135°` elliptical dome highlight (`drawBlock.ts:466`). | `themes.ts:729`, `drawBlock.ts` | Reuse/Verify |
| 36 | `ASSET-036` | `tile_skin_wood` | Procedural Tile | **P2** | **Reuse / Verify** | **Oyma Ceviz** (`1150🏆`): Hand-carved wood grain waves + warm `135°` chisel catch (`drawBlock.ts:480`). | `themes.ts:740`, `drawBlock.ts` | Reuse/Verify |
| 37 | `ASSET-037` | `tile_skin_cyber` | Procedural Tile | **P2** | **Reuse / Verify** | **Siber Devre** (`1850🏆`): Deep navy-titanium center with glowing PCB trace + `#fef9c3` solder node (`drawBlock.ts:497`). | `themes.ts:751`, `drawBlock.ts` | Reuse/Verify |
| 38 | `ASSET-038` | `tile_skin_sakura` | Procedural Tile | **P2** | **Reuse / Verify** | **Porselen Çiçek** (`2500🏆`): Pastel porcelain sheen + `#fde68a` gold foil inner trim (`drawBlock.ts:453`). | `themes.ts:762`, `drawBlock.ts` | Reuse/Verify |
| 39 | `ASSET-039` | `tile_skin_pearl` | Procedural Tile | **P2** | **Reuse / Verify** | **Deniz İncisi** (`3300🏆`): Soft nacreous ivory-to-aqua center gradient + pearlescent dome glint (`drawBlock.ts:466`). | `themes.ts:773`, `drawBlock.ts` | Reuse/Verify |
| 40 | `ASSET-040` | `tile_skin_amber` | Procedural Tile | **P2** | **Reuse / Verify** | **Kehribar Reçine** (`4500🏆`): Translucent honey-amber gradient + diagonal warm light wedge (`drawBlock.ts:509`). | `themes.ts:784`, `drawBlock.ts` | Reuse/Verify |
| 41 | `ASSET-041` | `tile_skin_obsidian` | Procedural Tile | **P2** | **Reuse / Verify** | **Kara Rün Taşı** (`7200🏆`): Volcanic dark basalt plateau with glowing diamond rune outline (`drawBlock.ts:517`). | `themes.ts:795`, `drawBlock.ts` | Reuse/Verify |
| 42 | `ASSET-042` | `tile_skin_starlight` | Procedural Tile | **P2** | **Reuse / Verify** | **Yıldız Safiri** (`3400🏆`): Sapphire cut + golden 4-point celestial star flare + Celestial Harp SFX (`drawBlock.ts:527`). | `themes.ts:806`, `drawBlock.ts` | Reuse/Verify |
| 43 | `ASSET-043` | `tile_skin_titanium` | Procedural Tile | **P2** | **Reuse / Verify** | **Fırtına Çeliği** (`3900🏆`): Brushed diagonal steel sheen + 4 gold corner rivets + Anvil SFX (`drawBlock.ts:544`). | `themes.ts:817`, `drawBlock.ts` | Reuse/Verify |
| 44 | `ASSET-044` | `tile_special_bomb` | Special Tile | **P2** | **Reuse / Verify** | `3×3` non-chaining explosive tile: `#111e42` sphere, `#fb923c` pulsing frame (~12 FPS), `135°` highlight crescent, `#fde047` curved fuse + ember spark (`drawBlock.ts:789`). | `board.ts`, `drawBlock.ts:789` | Reuse/Verify |
| 45 | `ASSET-045` | `tile_special_ice_states` | Special Tile | **P2** | **Upgrade / Verify** | **2-HP Ice Tile**: Currently renders frost glaze + 6-arm snow crystal at `iceHp > 1` (`drawBlock.ts:732`) and drops to un-iced at `iceHp === 1`. Upgrade spec adds: (a) pre-baked offscreen frost glaze (no per-frame `createLinearGradient`) and (b) distinct **`ice_hp1_cracked`** hairline frost-crack visual cue if Adventure GDD retains visible `1-HP` thaw state. | `board.ts`, `drawBlock.ts:732`, `PHASE0_PERF_PROFILE.md` | Upgrade |
| 46 | `ASSET-046` | `tile_special_prism` | Special Tile | **P2** | **Reuse / Verify** | Color-chain tile: 3 crystalline corner facets, pulsing `#f8fafc` border, high-contrast 8-point star with `#0c183e` stroke (`drawBlock.ts:829`). | `board.ts`, `drawBlock.ts:829` | Reuse/Verify |
| 47 | `ASSET-047` | `tile_special_gold_cup` | Special Tile | **P2** | **Upgrade / Verify** | Gold Fever tile: `#fde047` pulsing rim + sculpted miniature trophy cup crest (`drawBlock.ts:884`). Note: verify `needsSpecialOverlay` / passive pulse flag checks `gold_cup` if kept active on board. | `pieces.ts`, `drawBlock.ts:884` | Reuse/Verify |
| 48 | `ASSET-048` | `board_recess_grid_8x8` | Environment / Canvas | **P2** | **Reuse / Verify** | Offscreen cached `8×8` board (`buildStaticBoardCache`): theme bezel, `#111c40` recess, 64 sockets, `8%` `4×4` quadrant divider, `45%` valid ghost, `#fb7185` invalid tint, `#fde047` pre-clear line highlight. | `BoardCanvas.tsx:62-162`, `tokens.ts` | Reuse/Verify |

---

### 1.5 Priority 2 — Meta Feature Props, Collectibles, Store & Publishing Assets

| # | Asset ID | Canonical Name | Type | Priority | Disposition | Visual & Functional Description | Source Doc / Code Ref | Status |
|---:|---|---|---|---|---|---|---|---|
| 49 | `ASSET-049` | `prop_lucky_wheel_dial` | Item / UI Prop | **P2** | **Upgrade** | 8-wedge royal spinner (`WHEEL_WEDGES` in `luckyWheel.ts`), gold hub cap, top pointer flap, 24 perimeter LEDs refactored from animated `box-shadow` (`modals.css:1832`) to GPU `opacity/transform` (`PHASE0_PERF_PROFILE.md`). | `LuckyWheelModal.tsx`, `luckyWheel.ts` | Upgrade |
| 50 | `ASSET-050` | `prop_piggy_bank_states` | Item / Prop | **P2** | **New** | Dedicated Royal Craft glazed ceramic & forged-gold Piggy Bank replacing generic `TreasureChestIcon` in `PiggyBankModal.tsx`: 4 states (`filling < 250`, `ready >= 250`, `full == 600`, `cracked_payout`). Zero baked digits. | `PiggyBankModal.tsx:40`, `piggyBank.ts` | Needed |
| 51 | `ASSET-051` | `prop_kubo_pass_badges` | Item / UI Prop | **P2** | **Upgrade / Unify** | Season Pass Gold Ticket crest (`KUBO_PASS_GOLD_BUNDLE`), 20-tier node medallions (Free Slate vs Gold Foil), XP shield emblem, mini 3D skin swatches (`crystal`, `emerald`, `gold`) replacing flat CSS squares (`KuboPassModal.tsx:52`). | `KuboPassModal.tsx`, `kuboPass.ts` | Upgrade |
| 52 | `ASSET-052` | `prop_potion_trophy_20` | Item / Icon | **P2** | **Upgrade / Verify** | **Altın Kupa İksiri (+20%)**: `PotionFlask3D` (`#0ea5e9` sky-blue corked glass flask). Remove CSS `filter: drop-shadow` wrapper in `GameIcons.tsx:1584` (bake subtle SVG shadow ellipse instead). | `potions.ts:27`, `GameIcons.tsx:1559` | Reuse/Verify |
| 53 | `ASSET-053` | `prop_potion_trophy_50` | Item / Icon | **P2** | **Upgrade / Verify** | **İmparator İksiri (+50%)**: `PotionFlask3D` (`#f59e0b` royal amber-gold flask). Remove CSS `filter: drop-shadow`. | `potions.ts:39`, `GameIcons.tsx:1559` | Reuse/Verify |
| 54 | `ASSET-054` | `prop_potion_score_25` | Item / Icon | **P2** | **Upgrade / Verify** | **Zümrüt Skor İksiri (+25%)**: `PotionFlask3D` (`#10b981` emerald flask). Remove CSS `filter: drop-shadow`. | `potions.ts:51`, `GameIcons.tsx:1559` | Reuse/Verify |
| 55 | `ASSET-055` | `prop_potion_lucky_charm` | Item / Icon | **P2** | **Upgrade / Verify** | **Kraliyet Cephanelik İksiri**: Currently `#a855f7` purple in `potions.ts:72` & `LuckyWheelModal.tsx:47`; shift liquid/glow toward Royal Sapphire-Gold or Prism Cyan if enforcing strict zero-neon-purple across UI props. | `potions.ts:63`, `LuckyWheelModal.tsx:47` | Upgrade |
| 56 | `ASSET-056` | `prop_ability_rotate` | Item / Icon | **P2** | **Reuse / Verify** | **Döndür (90°)** (`35🏆`): `AbilityIconArt type="rotate"` (`#38bdf8 -> #1d4ed8` 3D tile + golden arrow). | `economy.ts:36`, `GameIcons.tsx:518` | Reuse/Verify |
| 57 | `ASSET-057` | `prop_ability_reroll` | Item / Icon | **P2** | **Reuse / Verify** | **Parça Yenile** (`70🏆`): `AbilityIconArt type="reroll"` (`#4ade80 -> #047857` 3D tile + ivory 5-pip die). | `economy.ts:43`, `GameIcons.tsx:558` | Reuse/Verify |
| 58 | `ASSET-058` | `prop_ability_bomb` | Item / Icon | **P2** | **Reuse / Verify** | **3×3 Bomba** (`100🏆`): `AbilityIconArt type="bomb"` (`#fb923c -> #dc2626` tile + slate bomb & fuse star). *Flag: retire dead `hold` variant (`GameIcons.tsx:540`, `BundlePackArtwork:686`).* | `economy.ts:50`, `GameIcons.tsx:579` | Reuse/Verify |
| 59 | `ASSET-059` | `prop_store_bundle_artworks` | Item / Showcase | **P2** | **Upgrade / Unify** | Showcase compositions for all 16 `TL_STORE_BUNDLES` (`10` theme-backed `.webp` cards + `6` non-theme packs: `bundle_ability_boost`, `pack_ability_pro`, `pack_trophies_small`, `pack_trophies_chest`, `pack_trophies_royal`, `pack_trophies_emperor`) + `KUBO_PASS_GOLD_BUNDLE` + `KUBO_PIGGY_BANK_BUNDLE`. Replace `Chest3DArt`/`Gem3DArt` PNGs & remove dead `hold` icon in `BundlePackArtwork`. | `storeBundles.ts`, `GameIcons.tsx:680` | Upgrade |
| 60 | `ASSET-060` | `prop_adventure_world_banners` | Environment / Badge | **P2** | **Reuse / Unify** | 3 Adventure Worlds (`world_1` *Buzul Zirvesi* / `glacier-peak`, `world_2` *Volkan Çekirdeği* / `volcanic-core`, `world_3` *Zümrüt Saray* / `emerald-palace`) + 4 Star Chests (`12/25/40/55★`) + `StarRatingIcon`. | `levels.ts:16-85`, `GameIcons.tsx:1315` | Reuse/Verify |
| 61 | `ASSET-061` | `prop_club_crests` | Crest / Icon | **P2** | **Reuse / Verify** | `ClubCrestArt` shields (`club_anadolu` ruby, `club_zumrut` emerald, `club_yildirim` sapphire, custom gold fallback). | `clubSystem.ts`, `GameIcons.tsx:1350` | Reuse/Verify |
| 62 | `ASSET-062` | `prop_padlock_chain` | Prop / Icon | **P2** | **Reuse / Verify** | `Padlock3DArt` + `ChainBand3D` steel/gold lock elements for locked VS brackets & bundles. | `GameIcons.tsx:1396-1479`, `VsLobbyScreen.tsx` | Reuse/Verify |
| 63 | `ASSET-063` | `prop_app_icon_adaptive` | Publishing / Icon | **P2** | **Upgrade** | `public/icon-512.svg` (`1.64 KB`), `docs/store-assets/play-store-icon-512.png` (`23.27 KB`), and Android `mipmap-*` adaptive launcher + `drawable*/splash.png`: upgrade to Royal Craft `135°` 4-block / Kubo silhouette inside `72%` safe circle, zero baked text. | `public/icon-512.svg`, `android/app/src/main/res/`, `PLAY_STORE_ASO_AND_LAUNCH.md` | Upgrade |
| 64 | `ASSET-064` | `prop_play_store_marketing` | Publishing / Store | **P2** | **Upgrade** | `docs/store-assets/play-store-feature-1024x500.png` (`245.94 KB`) + **6 Portrait `1080×1920` Store Screenshots** (`PLAY_STORE_ASO_AND_LAUNCH.md` §2.2: Combo Blast, Live 1v1 Duel, 8 Leagues, Adventure Specials, Offline Flow, Signature Arenas). Compress `screenshot-4` (`1.64 MB` -> `<= 450 KB`) and remove any outdated 3D/neon captures. | `docs/store-assets/*`, `PLAY_STORE_ASO_AND_LAUNCH.md` | Upgrade |

---

### 1.6 Priority 2 — Arena Theme Backgrounds (`13` Painted `.webp` + `13` Thumbs + `7` Legacy `.svg` Disposition)

> [!NOTE]
> **Exact Disk & Decode Footprint Audit (`public/themes/`)**:
> - **13 `.webp` full arenas**: `745.41 KB` total on disk (`11` at `768×1376 px` = `4.03 MB` RGBA each; `2` at `571×1024 px` = `2.23 MB` RGBA each).
> - **13 `thumbs/*.webp`**: `245.66 KB` total on disk (`360×645` / `360×646 px` = `0.89 MB` RGBA each).
> - **7 `.svg` themes**: `21.06 KB` total on disk — retired & mapped cleanly via `THEME_MIGRATION_MAP` (`src/design/tokens.ts:585-593`) so mixed primitive vector scenes never appear alongside painted arenas.

| # | Asset ID | Theme ID (`themes.ts`) | Tier (`tokens.ts`) | Existing File(s) & Observed Size / Res | Disposition | Target Action |
|---:|---|---|---|---|---|---|
| 65 | `ASSET-088` | `classic-arena` | `CURATED` (Primary 1) | `classic-arena.webp` (`62.03 KB`, `768×1376`) + `thumbs/` (`20.22 KB`, `360×645`) | **Reuse / Verify** | Active default; ONLY theme pre-decoded on cold start (`<= 120 KB`). |
| 66 | `ASSET-089` | `crafted-wood` | `CURATED` (Primary 2) | `crafted-wood.webp` (`34.99 KB`, `768×1376`) + `thumbs/` (`10.50 KB`, `360×645`) | **Reuse / Verify** | Lazy-load on equip/trial; thumb on Shop mount. |
| 67 | `ASSET-090` | `candy-kingdom` | `CURATED` (Primary 3) | `candy-kingdom.webp` (`59.58 KB`, `768×1376`) + `thumbs/` (`19.80 KB`, `360×645`) | **Reuse / Verify** | Also absorbs `sakura-shrine` saves via `THEME_MIGRATION_MAP`. |
| 68 | `ASSET-091` | `emerald-palace` | `CURATED` (Primary 4) | `emerald-palace.webp` (`35.47 KB`, `571×1024`) + `thumbs/` (`16.68 KB`, `360×646`) | **Reuse / Verify** | World 3 backdrop; absorbs `bamboo-zen` saves. |
| 69 | `ASSET-092` | `ocean-reef` | `CURATED` (Primary 5) | `ocean-reef.webp` (`29.46 KB`, `571×1024`) + `thumbs/` (`14.26 KB`, `360×646`) | **Reuse / Verify** | Absorbs `pirate-cove` saves. |
| 70 | `ASSET-093` | `glacier-peak` | `CURATED` (Primary 6) | `glacier-peak.webp` (`61.00 KB`, `768×1376`) + `thumbs/` (`19.86 KB`, `360×645`) | **Reuse / Verify** | World 1 backdrop; absorbs `viking-fjord` saves. |
| 71 | `ASSET-094` | `sky-citadel` | `CURATED` (Primary 7) | `sky-citadel.webp` (`75.97 KB`, `768×1376`) + `thumbs/` (`23.34 KB`, `360×645`) | **Reuse / Verify** | Absorbs `moonlit-witch` & `galactic-core` saves. |
| 72 | `ASSET-095` | `golden-empire` | `CURATED` (Primary 8) | `golden-empire.webp` (`69.28 KB`, `768×1376`) + `thumbs/` (`22.43 KB`, `360×645`) | **Reuse / Verify** | Weekly #1 reward; absorbs `pharaoh-tomb` saves. |
| 73 | `ASSET-096` | `volcanic-core` | `RESERVE` (Seasonal 1) | `volcanic-core.webp` (`44.03 KB`, `768×1376`) + `thumbs/` (`14.74 KB`, `360×645`) | **Reuse / Verify** | World 2 backdrop + `bundle_ice_fire` / `bundle_cyber_pirate`. |
| 74 | `ASSET-097` | `desert-mirage` | `RESERVE` (Seasonal 2) | `desert-mirage.webp` (`94.40 KB`, `768×1376`) + `thumbs/` (`26.32 KB`, `360×645`) | **Upgrade / Optimize** | Largest theme (`94.40 KB`); re-compress/downscale to `<= 70 KB` (`576×1024`) in optimization pass. |
| 75 | `ASSET-098` | `cyber-tokyo` | `RESERVE` (Seasonal 3) | `cyber-tokyo.webp` (`66.20 KB`, `768×1376`) + `thumbs/` (`21.70 KB`, `360×645`) | **Reuse / Verify** | Seasonal showcase + `bundle_cyber_pirate`; ensure center scrim calms neon highlights behind board. |
| 76 | `ASSET-099` | `royal-observatory` | `PREMIUM_FX` (1) | `royal-observatory.webp` (`54.12 KB`, `768×1376`) + `thumbs/` (`17.27 KB`, `360×645`) | **Reuse / Verify** | Special star4 burst VFX (`bundle_royal_observatory`). |
| 77 | `ASSET-100` | `aurora-forge` | `PREMIUM_FX` (2) | `aurora-forge.webp` (`58.88 KB`, `768×1376`) + `thumbs/` (`18.53 KB`, `360×645`) | **Reuse / Verify** | Kubo Pass Tier 20 + `bundle_aurora_forge`. |
| 78 | `ASSET-101` | `sakura-shrine` | `RETIRED_SVG` | `public/themes/sakura-shrine.svg` (`4.76 KB`) | **Retire / Migrate** | Mapped to `candy-kingdom` via `THEME_MIGRATION_MAP`; remove `.svg` after migration verification (or upgrade to painted `.webp` if seasonally resurrected). |
| 79 | `ASSET-102` | `bamboo-zen` | `RETIRED_SVG` | `public/themes/bamboo-zen.svg` (`2.71 KB`) | **Retire / Migrate** | Mapped to `emerald-palace`; delete legacy `.svg` post-migration. |
| 80 | `ASSET-103` | `pirate-cove` | `RETIRED_SVG` | `public/themes/pirate-cove.svg` (`2.94 KB`) | **Retire / Migrate** | Mapped to `ocean-reef`; delete legacy `.svg` post-migration. |
| 81 | `ASSET-104` | `pharaoh-tomb` | `RETIRED_SVG` | `public/themes/pharaoh-tomb.svg` (`2.81 KB`) | **Retire / Migrate** | Mapped to `golden-empire`; delete legacy `.svg` post-migration. |
| 82 | `ASSET-105` | `viking-fjord` | `RETIRED_SVG` | `public/themes/viking-fjord.svg` (`2.86 KB`) | **Retire / Migrate** | Mapped to `glacier-peak`; delete legacy `.svg` post-migration. |
| 83 | `ASSET-106` | `moonlit-witch` | `RETIRED_SVG` | `public/themes/moonlit-witch.svg` (`2.47 KB`) | **Retire / Migrate** | Mapped to `sky-citadel`; delete legacy `.svg` post-migration. |
| 84 | `ASSET-107` | `galactic-core` | `RETIRED_SVG` | `public/themes/galactic-core.svg` (`2.52 KB`) | **Retire / Migrate** | Mapped to `sky-citadel`; delete legacy `.svg` post-migration. |

---

## 2. UI Screens

| # | Screen Name | Priority | Disposition | Visual & Structural Description | Source Doc / Code Ref | Status |
|---:|---|---|---|---|---|---|
| 1 | **Loading / Entry Screen (`LoadingEntry`)** | **P1** | **New** | Seamless transition from `index.html` `.kc-splash` into layered `env_loading_royal_arch` + `vfx_torch_glow_loading` + `char_kubo_loading_wave`, live `Baloo 2` logo (zero baked text), and real milestone bar (React hydration, `Baloo 2`/`Nunito` fonts, active theme decode, local profile init — `<= 1.2s`, offline-capable). | `game-concept.md` §4.4 Screen 1, `index.html` | Needed |
| 2 | **Home Focus (`HomeScreen`)** | **P1** | **Upgrade** | Breathable Royal Blue stage (`>= 20%` open space) with 3-tier visual hierarchy: dominant `HEMEN OYNA` CTA (`>= 48dp`), `1v1 VS` & `Macera`, compact status bar, `char_kubo_idle` beside pedestal, fix `"Kraliyet Are..."` truncation at `360×640`/`390×844`. | `game-concept.md` §4.4 Screen 1, `HomeScreen.tsx` | Upgrade |
| 3 | **VS Lobby (`VsLobbyScreen`)** | **P1** | **Upgrade** | 4 VS brackets (`VsTierEmblem3D`), symmetric MMR filter chips (`same_league`, `any`, `higher_challenge`), open/private room tabs, real `livePresence.onlineByTier` telemetry (replacing `getOnlineCountForTier` sine wave). | `VsLobbyScreen.tsx`, `vsModes.ts`, `PHASE0_BALANCE_AUDIT.md` | Upgrade |
| 4 | **VS Matchmaking Radar Overlay (`VsMatchingOverlay`)** | **P1** | **Upgrade** | §4.4 Key Screen 2: Player vs Opponent face-off card featuring `vfx_vs_radar_portal` during `Canlı Havuz` search, `char_rival_sidekick_badge`, and **explicit `3500ms` (`850ms` offline) bot handover disclosure** + unmistakable `BOT RAKİP` badge before play starts. | `game-concept.md` §4.4 Screen 2, `PlayArena.tsx:2674` | Upgrade |
| 5 | **Play Arena — Classic / Adventure / VS / Theme Trial** | **P1** | **Upgrade** | `8×8` `BoardCanvas` + 3-piece `PieceMini` tray + `char_kubo_*` peripheral reactions (never covering board) + matte scrim over active theme. Replace `lucide-react` `Settings` (`PlayArena.tsx:4`) with `SettingsGearIcon`. | `PlayArena.tsx`, `BoardCanvas.tsx` | Upgrade |
| 6 | **Match End (`PlayArenaEndModal`)** | **P1** | **Upgrade** | §4.4 Key Screen 3: Matte slate-stone modal (zero blur), `vfx_victory_lightburst` + `char_kubo_victory` on wins, gentle consolation emblem + `char_kubo_defeat` on losses, accurate `+10..+39` MMR, explicit `BOT RAKİP` vs human tag, thumb-zone `Rövanş` & `720×900` Share Card trigger. | `game-concept.md` §4.4 Screen 3, `PlayArenaEndModal.tsx` | Upgrade |
| 7 | **Share Card Modal (`ShareCardModal`)** | **P1** | **Reuse / Verify** | Previews `renderShareCardBlob` (`720×900` PNG) and handles native share / clipboard copy. | `ShareCardModal.tsx`, `shareScoreCard.ts` | Reuse/Verify |
| 8 | **Shop Screen (`ShopScreen`)** | **P2** | **Upgrade** | 4 tabs (`Bundles`, `Themes`, `Skins`, `Abilities`) showing curated painted themes + `ThemePreviewBoard` (fix `2.0x -> 1.5x` DPR) + `BundlePackArtwork` without PNG bloat or dead `hold` icon. | `ShopScreen.tsx`, `ThemePreviewBoard.tsx` | Upgrade |
| 9 | **Bundle Inspector Modal (`BundleInspectorModal`)** | **P2** | **Reuse / Verify** | Detailed bundle item breakdown & duplicate rebate clarity (`useBillingFlow.ts`). | `BundleInspectorModal.tsx` | Reuse/Verify |
| 10 | **Leaderboard Screen (`LeaderboardScreen`)** | **P2** | **Reuse / Verify** | 3-tab leaderboard (`Haftalık`, `Global`, `VS Ligi`) with explicit `Bot` tags on seed bots (`isSeedBot`) and friend badges. | `LeaderboardScreen.tsx`, `game-pillars.md` | Reuse/Verify |
| 11 | **Rank Roadmap Modal (`RankRoadmapModal`)** | **P2** | **Upgrade** | 8-tier progression (`Bronz` → `İmparator`) with `LeagueShieldArt` crests; fix stale `+14..+40` MMR copy at line 267 to `+10..+39`. | `RankRoadmapModal.tsx`, `PHASE0_BALANCE_AUDIT.md` | Upgrade |
| 12 | **Lucky Wheel Modal (`LuckyWheelModal`)** | **P2** | **Upgrade** | 8-wedge royal wheel, pre-spin `"Ödül Oranları"` table, `JackpotCrown3D` / `PotionFlask3D`, GPU-safe LED indicators (remove animated `box-shadow`). | `LuckyWheelModal.tsx`, `luckyWheel.ts` | Upgrade |
| 13 | **Piggy Bank Modal (`PiggyBankModal`)** | **P2** | **Upgrade** | Features new `prop_piggy_bank_states` artwork, `600🏆` capacity tube, and `250🏆` minimum break CTA. | `PiggyBankModal.tsx`, `piggyBank.ts` | Upgrade |
| 14 | **Kubo Pass Modal (`KuboPassModal`)** | **P2** | **Upgrade** | 20-tier Free & Gold track cards (`prop_kubo_pass_badges`), seasonal XP bar, and `Aurora Demirhanesi` Tier 20 unlock. | `KuboPassModal.tsx`, `kuboPass.ts` | Upgrade |
| 15 | **Daily Hub Modal (`DailyHubModal`)** | **P2** | **Reuse / Verify** | Daily 3-Quest tab + 7-Day Login Streak tab + Daily All-Quests Chest (`icon_chest_*`). | `DailyHubModal.tsx`, `dailyQuests.ts` | Reuse/Verify |
| 16 | **Reward Reveal Modal (`RewardRevealModal`)** | **P2** | **Upgrade** | Burst rays + `icon_chest_opening`/`open` or `icon_meta_trophy`/`crown` reward cards; replace CSS skin square with `PieceMini`-style bevel cube. | `RewardRevealModal.tsx` | Upgrade |
| 17 | **Inventory Modal (`InventoryModal`)** | **P2** | **Reuse / Verify** | Active potion buffs + stored `PotionFlask3D` counts (`Backpack3DIcon` header). | `InventoryModal.tsx`, `potions.ts` | Reuse/Verify |
| 18 | **Club Modal (`ClubModal`)** | **P2** | **Reuse / Verify** | Weekly shared 140-line chest, `ClubCrestArt`, member contributions, preset/custom club management. | `ClubModal.tsx`, `clubSystem.ts` | Reuse/Verify |
| 19 | **Profile / Room Waiting / Review Prompt** | **P2** | **Reuse / Verify** | `ProfileModal` (season rank badges, `GemStone3D` achievements, friends), `RoomWaitingModal` (friend invite room code), `ReviewPromptModal` (post-peak positive trigger only). | `ProfileModal.tsx`, `RoomWaitingModal.tsx`, `ReviewPromptModal.tsx` | Reuse/Verify |
| 20 | **Settings Modal (`SettingsModal`)** | **P1** | **Fix Regression** | Audio/Music sliders, Graphics quality (`high/eco`), Language (`11` locales), Privacy/Ad consent. **Must remove `backdropFilter: 'blur(8px)'` (`SettingsModal.tsx:497`) and replace 14 `lucide-react` icons (`SettingsModal.tsx:2-17`) with `GameIcons.tsx` SVGs.** | `SettingsModal.tsx`, `PHASE0_PERF_PROFILE.md` | Upgrade/Fix |

---

## 3. HUD Elements

| # | Element | Priority | Disposition | Visual & Ergonomic Specification | Source Doc / Code Ref | Status |
|---:|---|---|---|---|---|---|
| 1 | **Bottom Navigation Bar (4 Tabs)** | **P1** | **Reuse / Verify** | `HomeGameIcon`, `SwordsArt`, `TrophyArt`, `ShopBagGameIcon` (`20–24px`, `#0c183e` outline, `>= 48dp` tap height). Verify `App.tsx` removes `lucide-react` `Settings` leak. | `App.tsx`, `GameIcons.tsx` | Reuse/Verify |
| 2 | **Top Trophy Wallet & Currency Pill** | **P1** | **Upgrade / Unify** | Uses unified SVG `icon_meta_trophy` (`20px`) + `tabular-nums` balance + `PlusAddIcon` (`>= 44–48dp`). | `App.tsx`, `GameIcons.tsx` | Upgrade |
| 3 | **Hero Score Counter (`AnimatedScoreValue`)** | **P1** | **Upgrade / Isolate** | Isolated leaf DOM ref (`Baloo 2` `tabular-nums` + subtle `240ms` `scoreTick` scale); eliminate root `PlayArena` 60 FPS `setDisplayScore` re-renders. | `AnimatedScoreValue.tsx`, `PHASE0_PERF_PROFILE.md` | Upgrade |
| 4 | **Streak / Fever Meter Pill (`Seri 1–5`)** | **P1** | **Reuse / Verify** | `FlameStreakIcon` + dynamic Royal Gold/Amber phase color (`FEVER_PHASE_TOKENS`), 2-move grace pips (`COMBO_GRACE_MOVES = 2`); suppress continuous `goldAuraBreath` in eco/thermal guard. | `PlayArena.tsx`, `tokens.ts` | Reuse/Verify |
| 5 | **Adventure & Live Event Goal Strip** | **P2** | **Reuse / Verify** | Compact pills for `Skor`, `Satır`, `Buz` (`iceBrokenTotal`), `Hamle` (`maxMoves` coral warning at `<= 3`), and `liveEvent` countdown. | `PlayArena.tsx:2068-2105` | Reuse/Verify |
| 6 | **VS Opponent Mini-Board & Radar Alerts** | **P1** | **Upgrade / Optimize** | `8×8` opponent board + `KOMBO!`, `SON DÜZLÜK!`, `KURTARMA!` radar pills + `BOT` badge. **Convert 64 DOM `<div>` cells (`PlayArena.tsx:2206`) to lightweight `<canvas>` with colorblind micro-emblem / contrast parity.** | `PlayArena.tsx:2201-2269`, `PHASE0_PERF_PROFILE.md` | Upgrade |
| 7 | **VS Emote Bar & Chat Mute Toggle** | **P2** | **Reuse / Verify** | 4 `VsEmoteArt` buttons (`applause` *İyi!*, `fire` *Alev!*, `sweat` *Eyvah!*, `gg` *GG*) + `EmoteBubbleToggleIcon`. Zero OS emoji fallback. | `vsModes.ts:14`, `GameIcons.tsx:1175` | Reuse/Verify |
| 8 | **3-Piece Tray Slots (`PieceMini`)** | **P1** | **Reuse / Verify** | 3 equal slots rendering `PieceMini` at unified `<= 1.5x` DPR with `React.memo` and hoisted style (`fitPieceCellSize`). | `PieceMini.tsx`, `PlayArena.tsx:2353` | Reuse/Verify |
| 9 | **Dragged Piece Lift Layer (`.drag-overlay`)** | **P1** | **Upgrade / Fix** | `62px` / `1.7× cellSize` touch lift (`translate3d`, `1.06×` scale). **Replace moving CSS `filter: drop-shadow` (`arena.css:1418`) with lightweight Canvas/SVG shadow (`vfx_tile_drag_shadow`).** | `PlayArena.tsx:134`, `arena.css:1418` | Upgrade |
| 10 | **Solo Ability Bar (`rotate`, `reroll`, `bomb`)** | **P2** | **Reuse / Verify** | 3 sculpted `AbilityIconArt` buttons (`>= 48dp`) with stock badge (`tabular-nums`) and Contextual Restock modal trigger. | `PlayArena.tsx:2380`, `GameIcons.tsx` | Reuse/Verify |
| 11 | **FTUE 2-Step Guide (`HandGuideIcon` + Strip)** | **P1** | **Upgrade** | Non-blocking Step 1/2 coach pill + `HandGuideIcon` (`28–34px`) + `char_kubo_hint_thinking`; stop continuous idle 60 FPS `BoardCanvas` wake while FTUE ghost rests. | `PlayArena.tsx:2297`, `PHASE0_PERF_PROFILE.md` | Upgrade |
| 12 | **Pause / Back / Audio / Settings Controls** | **P1** | **Upgrade / Fix** | `PauseBarsIcon`, `ArrowBackIcon`, `SoundOnIcon`, `SoundOffIcon`, `MusicNoteIcon`, `VibrateIcon`, `SettingsGearIcon` (replacing `lucide-react` `Settings`). | `GameIcons.tsx`, `PlayArena.tsx` | Upgrade |
| 13 | **Compact Touch Controls (`.pin-btn`, `.modal-inline-close`)** | **P1** | **Upgrade / Fix** | Enlarge `36px`/`38px` legacy hitboxes (`styles/modals.css` / `home.css`) to `>= 44–48dp` (`SPACING_TOKENS.touchMin`) while keeping `24–28px` visual icon size. | `docs/ART_BIBLE.md` §1.6, `tokens.ts:263` | Upgrade |
| 14 | **Rank & Friend Tags (`RankTagPill`)** | **P2** | **Reuse / Verify** | Compact pill pairing `LeagueShieldArt` (`15px`), `CrownArt`, and explicit `BOT` / `✓ Arkadaş` badges. | `StudioUI.tsx`, `PlayArena.tsx:2234` | Reuse/Verify |
| 15 | **Shop Category & Preview Badges** | **P2** | **Reuse / Verify** | `ShopCategoryArt` (`bundles`, `themes`, `skins`, `abilities`), `EyePreviewIcon`, `FilmRewardIcon` (`3/day` Rewarded Ad indicator), `ShieldProtectIcon`. | `GameIcons.tsx:604, 1041, 1157` | Reuse/Verify |
| 16 | **Progress & Status Bars (`pass-xp-tube`, `progress-track`)** | **P1** | **Reuse / Verify** | Real milestone bar on Loading screen + XP/target bars in Kubo Pass, Piggy Bank, Adventure, and VS HUD (`#38bdf8 -> #4ade80` / `#fde047 -> #f59e0b`). | `PlayArena.tsx`, `KuboPassModal.tsx` | Reuse/Verify |

---

## 4. VFX / Particles

All VFX strictly avoid `ctx.shadowBlur`, pure `#000000` shadows, and purple-pink neon overlays (`FEVER_PHASE_TOKENS`), using `compactInPlace()` and quality-tier caps (`VFX_BUDGET_TOKENS`: `high` `48 / 3 / 2`, `medium` `32 / 2 / 2`, `low` `20 / 1 / 1`, `prefers-reduced-motion` bypass).

| # | Asset ID | Canonical Name | Type | Priority | Disposition | Visual & Budget Specification | Source Doc / Code Ref | Status |
|---:|---|---|---|---|---|---|---|---|
| 1 | `ASSET-065` | `vfx_vs_radar_portal` | VFX / UI Motion | **P1** | **New / Upgrade** | Crisp `2D` rotating/pulsing concentric Sapphire-Gold search portal & sweep arc inside `VsLobby` / `VsMatchingOverlay` searching state (`opacity` + `transform` GPU-only; replaces `box-shadow` pulse at `modals.css:1200`). | §4.4 Key Screen 2, `PlayArena.tsx:2772` | Needed |
| 2 | `ASSET-066` | `vfx_victory_lightburst` | VFX / UI Layer | **P1** | **New / Upgrade** | Sunburst Royal Gold radial rays (`12–16` faceted rays, `#fde047` -> transparent, `<= 15 KB` SVG or static pre-rendered gradient sprite rotated slowly via CSS `transform`) behind Victory Trophy & Reward Reveal hero. | §4.4 Key Screen 3, `RewardRevealModal.tsx:67` | Needed |
| 3 | `ASSET-067` | `vfx_torch_glow_loading` | VFX / UI Layer | **P1** | **New** | Warm amber radial sconce flicker layer (`#fb923c` / `#fde047`, pure CSS `opacity`/`scale` on `env_loading_royal_arch` torch brackets; disabled under `prefers-reduced-motion`). | `game-concept.md` §4.4 Screen 1 | Needed |
| 4 | `ASSET-068` | `vfx_tile_drag_shadow` | VFX / Canvas Shadow | **P1** | **New / Fix** | Lightweight translucent `#09102a` (`alpha 0.34`) canvas/SVG offset shadow under lifted tray piece, replacing expensive per-frame `.drag-overlay` Gaussian `filter: drop-shadow` (`arena.css:1418`). | `PHASE0_PERF_PROFILE.md` P0, `arena.css` | Needed |
| 5 | `ASSET-069` | `vfx_place_squash_flash` | Canvas 2D Motion | **P2** | **Reuse / Verify** | Volume-preserving `180ms` placement squash (`1.12x -> 0.96x -> 1.0x`) + `90ms` `cellFlash` + `19ms`-stepped `220ms` `lineBreak` wave contraction. | `BoardCanvas.tsx:38`, `tokens.ts:310-377` | Reuse/Verify |
| 6 | `ASSET-070` | `vfx_theme_explosion_motifs` | Canvas 2D Particles | **P2** | **Reuse / Verify** | 11 procedural particle shapes in `BoardVfxEngine`: `diamond`, `snowflake`, `shard`, `orb`, `bubble`, `petal`, `leaf`, `pixel`, `sprinkle`, `coin`, `star4` (`maxParticles <= 48`). | `tokens.ts:612-858`, `vfx.ts` | Reuse/Verify |
| 7 | `ASSET-071` | `vfx_line_sweep_flare` | Canvas 2D Effects | **P2** | **Upgrade / Optimize** | `LineSweep`, `BurstFlare` (up to `16` rays at Tier 5), and `Shockwave` (`circle`, `square`, `diamond`). **Refactor per-frame `ctx.createLinearGradient` inside render loop (`vfx.ts:940,957,997`) to cached/solid layered strokes.** | `vfx.ts:940-1020`, `PHASE0_PERF_PROFILE.md` | Upgrade |
| 8 | `ASSET-072` | `vfx_prism_lightning_beam` | Canvas 2D Effect | **P2** | **Reuse / Verify** | Jagged multi-stroke `LightningBeam` connecting cleared `prism` source to `<= 2` color-matched targets (zero `shadowBlur`, uses layered translucent strokes). | `vfx.ts:161`, `PERFORMANCE.md` | Reuse/Verify |
| 9 | `ASSET-073` | `vfx_collector_mote` | Canvas 2D Effect | **P2** | **Reuse / Verify** | Arc-interpolated glowing motes flying from cleared lines toward score counter (`maxCollectors: 8/6/4` across quality tiers). | `vfx.ts:89` | Reuse/Verify |
| 10 | `ASSET-074` | `vfx_floating_callout_badges` | Canvas 2D Text FX | **P2** | **Reuse / Verify** | Live-rendered `Baloo 2` floating praise callouts (`HARİKA!`, `MÜKEMMEL!`, `MUHTEŞEM!`, `EFSANE!`, `TAM TEMİZLİK!`) with `#0c183e` stroke (`maxPopupCount: 2`). | `tokens.ts:497-537`, `vfx.ts:124` | Reuse/Verify |
| 11 | `ASSET-075` | `vfx_fever_phase_aura` | Canvas / CSS Aura | **P2** | **Reuse / Verify** | 5 escalating Royal Gold/Amber/Sapphire board border pulses (`getStreakTierVisual`, `FEVER_PHASE_TOKENS`); wire `.arena-phase-atmosphere.phase-5` (`arena.css:58`) to eco/thermal suppression. | `tokens.ts:398-488`, `BoardCanvas.tsx:410` | Reuse/Verify |
| 12 | `ASSET-076` | `vfx_ambient_layer_cleanup` | CSS / DOM Cleanup | **P2** | **Retire / Clean** | Remove 14 orphaned static `<span className="ambient-dot">` DOM nodes (`App.tsx:1548-1563`) & unbound `@keyframes` (`base.css:250-274`), or unify into lightweight Canvas ambient toggle if needed in `high` tier only. | `PHASE0_PERF_PROFILE.md` §3.3.4 | Retire/Clean |

---

## 5. Audio (Procedural Web Audio API Descriptions Only — Zero Generation Prompts)

> [!NOTE]
> Per `docs/PROVENANCE.md` and `asset-spec/SKILL.md`, KuboClash uses **zero external `.mp3`/`.wav`/`.ogg` files** in the repository. All audio is synthesized in real time by `SoundEngine` (`src/render/audio.ts`, `1,289` lines) behind a `DynamicsCompressorNode` master limiter with `MAX_SFX_VOICES = 16`, individual SFX & Music volume sliders, and Capacitor lifecycle suspend/resume.

| # | Asset ID | Method / Identifier (`audio.ts`) | Type | Priority | Disposition | Sonic Character & Design Description | Source Doc / Code Ref | Status |
|---:|---|---|---|---|---|---|---|---|
| 1 | `ASSET-077` | `playPick(skinId)` | SFX | **P2** | **Reuse / Verify** | Soft tactile lift transient (`bandpass` noise burst `~1850 Hz` + short upward pitch chirp matching equipped skin's `overtoneWave`). | `audio.ts` | Reuse/Verify |
| 2 | `ASSET-078` | `playPlace(skinId)` — **16 Skin Profiles** | SFX | **P2** | **Reuse / Verify** | Physical seat thud customized across all 16 `SKIN_PLACEMENT_SFX` profiles (*Oyuncak Tokmağı*, *Kristal Çanı*, *8-Bit Atari*, *Zümrüt Tınısı*, *Magma Vuruşu*, *Altın Şıngırtısı*, *Nebula Parıltısı*, *Jöle Sekişi*, *Ahşap Tıkırtısı*, *Devre Çıtırtısı*, *Porselen Çınlaması*, *İnci Damlası*, *Kehribar Tıkı*, *Rünik Bazalt*, *Yıldız Arpı*, *Dövme Örs*). | `audio.ts:21-230` | Reuse/Verify |
| 3 | `ASSET-079` | `playSnapTick()` | SFX | **P2** | **Reuse / Verify** | Crisp micro-click (`2200 Hz` bandpass + `540->680 Hz` 12ms sine) synced with grid-cell snap & `haptics.selectionTick()`. | `audio.ts` | Reuse/Verify |
| 4 | `ASSET-080` | `playClear()` & `playLineWave()` | SFX | **P2** | **Reuse / Verify** | Sub-bass pop (`130->50 Hz`), airy shimmer transient (`1750 Hz` highpass), and pentatonic harmonic arpeggio ascending with `linesCleared` and `combo` depth. | `audio.ts` | Reuse/Verify |
| 5 | `ASSET-081` | `playStreakStep()` & `playPhaseShift()` | SFX | **P2** | **Reuse / Verify** | Rising triangle + octave sine chord cascade signaling Fever tier transitions (`Seri 1 -> 5`). *(Recommend adding subtle low-pulse cue at `graceUsed === 2` per `game-pillars.md` Pillar 1.)* | `audio.ts`, `game-pillars.md` | Reuse/Verify |
| 6 | `ASSET-082` | `playBomb()` & `playPrism()` & `playReviveShock()` | SFX | **P2** | **Reuse / Verify** | `playBomb`: deep lowpass noise boom (`580 Hz`) + `150->38 Hz` sawtooth drop; `playPrism`: crystalline dual chime (`740->1320 Hz`, `987->1568 Hz`); `playReviveShock`: electric chord sweep. | `audio.ts` | Reuse/Verify |
| 7 | `ASSET-083` | `playMatchStart()`, `playWin()`, `playLose()` / `playGameOver()` | SFX | **P1** | **Reuse / Verify** | `playMatchStart`: crisp brassy fifth fanfare (`G4 -> D5`); `playWin`: bright ascending major resolution; `playLose`: warm descending gentle cadence (never harsh buzzer). | `audio.ts` | Reuse/Verify |
| 8 | `ASSET-084` | `playNewRecord()`, `playChestOpen()`, `playTrophyClink()`, `playUnlock()` | SFX | **P1** | **Reuse / Verify** | Celebration stingers: triumphant shimmer arpeggio (`playNewRecord`), lid creak + latch click + golden chime chord (`playChestOpen`), metallic ceramic clink (`playTrophyClink`), and crisp reward pop (`playUnlock`). | `audio.ts` | Reuse/Verify |
| 9 | `ASSET-085` | `playClick()` & `playWheelTick(progress)` | SFX | **P2** | **Reuse / Verify** | Tactile UI button pop (`420->760 Hz` + `210->145 Hz`) and Lucky Wheel peg ratchet decelerating across spin progress (`960->620 Hz`). | `audio.ts`, `LuckyWheelModal.tsx:119` | Reuse/Verify |
| 10 | `ASSET-086` | `bgm_calm` (`MusicMode: 'calm'`) | Music | **P2** | **Upgrade / Schedule** | Warm ambient puzzle groove (`230ms` 8th-note step, soft pads, sub-bass roots, pluck lead, subtle shaker/rim) with `duckMusic()` during clears. **Upgrade scheduling from `setInterval` to `AudioContext.currentTime` lookahead + voice cap (`PHASE0_PERF_PROFILE.md` P1).** | `audio.ts:403, 660-949` | Upgrade |
| 11 | `ASSET-087` | `bgm_versus` (`MusicMode: 'versus'`) | Music | **P2** | **Upgrade / Schedule** | Energetic 1v1 sprint loop (`234ms` step, driving bass pattern, kick/hat percussion, crisp triangle lead). **Apply same `AudioContext.currentTime` lookahead + voice pooling upgrade.** | `audio.ts:403, 660-949` | Upgrade |

---

## Recommended Next Steps (Phase 1 -> Phase 2/3)

1. Approve Priority 1 specs (`char_kubo_*` 8 poses, `env_loading_royal_arch`, `vfx_vs_radar_portal`, `vfx_victory_lightburst`, unified `icon_chest_*` / `icon_meta_*` SVG replacements for the `575.95 KB` `3d-*.png` pack) alongside `design/assets/asset-manifest.md`.
2. Run `/ux-design loading-entry` using `ASSET-001`, `ASSET-010`, and `ASSET-067` to lock Loading / Entry milestones (`<= 1.2s`).
3. Create individual generation/authoring spec sheets under `design/assets/specs/` during Phase 2–4 after confirming commercial license receipts in `docs/PROVENANCE.md`.
