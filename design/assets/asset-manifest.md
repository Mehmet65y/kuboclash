# Asset Manifest — KuboClash

> **Last Updated**: 2026-12-17  
> **Phase / Branch**: `studio/phase-1` (`com.kuboclash.game`)  
> **Target Stack**: Option B — React `19.1.0` + HTML5 Canvas 2D (`<= 1.5x` DPR, `MAX_TILE_SPRITES = 96`) + Inline SVG (`src/ui/GameIcons.tsx`) + Capacitor `8.6.3` Android  
> **Paired Inventory**: [entity-inventory.md](file:///C:/Users/Furka/.gemini/antigravity/scratch/kuboclash-repo/design/assets/entity-inventory.md)  
> **Locked Art Bible**: [art-bible.md](file:///C:/Users/Furka/.gemini/antigravity/scratch/kuboclash-repo/design/art/art-bible.md) *(v3.0 — Royal Craft)*  
> **Commercial Gate Reference**: [PROVENANCE.md](file:///C:/Users/Furka/.gemini/antigravity/scratch/kuboclash-repo/docs/PROVENANCE.md)  
> **Hardware Baseline**: [PHASE0_PERF_PROFILE.md](file:///C:/Users/Furka/.gemini/antigravity/scratch/kuboclash-repo/docs/PHASE0_PERF_PROFILE.md) (Samsung Galaxy A34 `SM-A346E`, Android 16 / SDK 36)

---

## Progress Summary

| Total | Needed (`New`) | Upgrade / Replace | Reuse / Verify | Retire / Migrate | Approved |
|---:|---:|---:|---:|---:|---:|
| **110** | **17** | **18** | **67** | **8** | **0** *(awaiting Phase 1 gate sign-off)* |

---

## 1. Strict Naming Convention & Asset Hygiene

### 1.1 Canonical Filename Grammar
Every newly authored, exported, or normalized asset in the production pipeline MUST follow:

```text
kubo_<category>_<name>_<variant>.<ext>
```

- **Character Set**: Strictly lowercase `[a-z0-9_]` within segments (`_`-delimited). **Zero uppercase letters, zero spaces, zero hyphens or `@` symbols inside asset filenames** (ensuring 100% pass rate against `.agents/docs/hooks-reference/post-merge-asset-validation.md`; supersedes hyphen/`@2x` illustrative examples in `design/art/art-bible.md` §8).
- **Zero Baked Text Rule**: Raster (`.webp`, `.png`) and vector (`.svg`) assets must contain **zero baked words, numbers, prices, or badges**. All strings (`TR`/`EN` + 9 locales) and `tabular-nums` counters render dynamically in React DOM or Canvas 2D via `Baloo 2` + `Nunito`.
- **Legacy Path Bridging**: Existing runtime files in `public/themes/*.webp` and `public/fonts/*.woff2` retain their legacy hyphenated names in Phase 1–2 (`Reuse / Verify`) to avoid breaking live imports; they map 1:1 to canonical manifest IDs below until the Phase 4/6 asset sweep.
- **Tighter Technical Artist Hard Budgets**: Where `art-bible.md` §8 defines broad upper master limits (`<= 180 KB` backdrop, `<= 120 KB` character), this manifest enforces stricter runtime budgets (`<= 95 KB` steady-state theme / `<= 120 KB` cold-start active theme ceiling, `<= 28 KB` `@2x` Kubo `.webp` or `<= 6 KB` inline SVG) to meet the `SM-A346E` `< 260 MB` combined PSS & `<= 18 MB` AAB gates.

### 1.2 Allowed `<category>`, `<variant>`, and `<ext>` Tokens

| Token Slot | Allowed Values | Scope / Usage |
|---|---|---|
| `<category>` | `char`, `env`, `tile`, `icon`, `ui`, `vfx`, `font`, `sfx`, `bgm` | Matches `entity-inventory.md` taxonomy (`char` = Kubo/rival, `env` = arches/arenas/cards, `tile` = Canvas 2D skins/specials, `icon` = meta/leagues/abilities/potions, `ui` = props/wheel/store/app-icon, `vfx` = portals/bursts/shadows, `font`/`sfx`/`bgm` = typography & Web Audio). |
| `<variant>` | `1x`, `2x`, `vector`, `bg`, `thumb`, `atlas`, `overlay`, `closed`, `opening`, `open`, `idle`, `active`, `filling`, `ready`, `full`, `cracked`, `store_tr`, `store_en`, `latin`, `latin_ext`, `canvas2d`, `webaudio` | Explicitly declares resolution tier, animation/interaction state, or runtime synthesis target. |
| `<ext>` | `.webp`, `.png`, `.svg`, `.woff2`, `.canvas2d`, `.webaudio` | Option B strictly forbids `.glb`, `.gltf`, `.fbx`, `.blend`, `.mp3`, `.wav`. |

---

## 2. Output Targets & Rendering Pipeline Rules

| Output Target | Applicable Assets | Technical & Export Standard |
|---|---|---|
| **Target A: `1x` / `2x` Transparent `.webp` / `.png` Layers** | `char_kubo_*` (if rasterized), `env_loading_royal_arch`, `prop_piggy_bank_*`, `prop_lucky_wheel_dial`, `public/themes/*.webp`, `docs/store-assets/*.png` | - **In-app layers**: Lossy/lossless **`.webp`** (`q=78–84`, transparent alpha where needed; `.png` fallback only for Android adaptive launcher & Play Console uploads).<br>- **`1x` baseline**: `360–440px` portrait (`max-width: 440px`).<br>- **`2x` ceiling**: `<= 720px` wide for scenes (`576×1024` or `720×1280`), `<= 384×384` for hero character/prop sprites (`1x: 192×192`, `2x: 384×384`).<br>- **Strict Ban**: Never ship `512×512` raw PNG UI icons inside `public/icons/` (`575.95 KB` legacy bloat -> retire). |
| **Target B: Canvas 2D Offscreen Sprites (`src/render/`)** | `16` Block Skins (`drawBlock.ts`), `4` Special Tiles, `8×8` `BoardCanvas`, `PieceMini`, `ThemePreviewBoard`, `ShareCard` (`720×900`), `BoardVfxEngine` | - **Unified DPR Cap**: **`Math.min(window.devicePixelRatio || 1, 1.5)`** enforced identically across `BoardCanvas.tsx`, `drawBlock.ts`, `PieceMini.tsx`, and **`ThemePreviewBoard.tsx` (`2.0 -> 1.5` fix)**.<br>- **Sprite LRU Cache**: **`MAX_TILE_SPRITES = 96`** with explicit `sprite.width = 0; sprite.height = 0` eviction (`drawBlock.ts:195-204`).<br>- **Zero Frame Allocations**: Pre-cache ice frost gradient, pre-cache/avoid `vfx.ts:940,957,997` per-frame `createLinearGradient`, zero `ctx.shadowBlur`, `compactInPlace()` pools (`high: 48/3/2`, `medium: 32/2/2`, `low: 20/1/1`).<br>- **Idle Sleep & Throttling**: `0 FPS` when idle; `~12 FPS` (`84ms`) passive `bomb`/`prism`/`galaxy` pulse; FTUE ghost must not lock 60 FPS idle loop. |
| **Target C: Inline Vector SVG (`src/ui/GameIcons.tsx`)** | `icon_chest_*`, `icon_meta_*`, `8` League Crests, `AbilityIconArt`, `PotionFlask3D`, `ClubCrestArt`, `VsEmoteArt`, `Padlock3DArt`, `ChainBand3D`, HUD & Navigation Icons (optionally `char_kubo_*` modular vector rig) | - **Stroke & Weight**: `#0c183e` outer contour (`1.8–2.6px`, `paintOrder="stroke fill"`), single `135°` top-left highlight crescent, unique `React.useId()` gradient IDs.<br>- **WebView GPU Rule**: **Zero CSS `filter: drop-shadow(...)`** on animated/list SVGs (`GameIcons.tsx:100,190,656,673,1584,1850,1974` — bake soft `#09102a` ellipse shadows inside SVG instead).<br>- **Zero Stock Leaks**: Remove all 14 `lucide-react` imports (`App.tsx:3`, `PlayArena.tsx:4`, `SettingsModal.tsx:2-17`). |

---

## 3. Hard KB, WebView RAM & Android AAB Budgets (Phase 0 `SM-A346E` Gate)

### 3.1 Observed Phase 0 Baseline vs Phase 1–2 Targets

| Metric | Phase 0 Observed (`SM-A346E` / Build) | Hard Budget Ceiling | Target After Phase 1–2 Asset & Render Hygiene |
|---|---|---|---|
| **Android Release AAB Size** | **`10.65 MB`** (`11,165,083 B`, `v1.0.6` — `base/assets` `1.964 MB` compressed) | **`<= 18.00 MB`** | **`<= 12.00 MB`** (`-575.95 KB` PNG + `-21.06 KB` SVG savings offset P1 Kubo/Arch `.webp` additions). |
| **`public/` Raw Disk Footprint** | **`1,889.12 KB`** (`1.84 MB`: Themes `766.47 KB`, Thumbs `245.66 KB`, Icons `575.95 KB`, Fonts `295.71 KB`) | **`<= 2,600 KB`** (`2.54 MB`) | **`<= 1,750 KB`** (retiring `575.95 KB` `3d-*.png` + `21.06 KB` `.svg` themes; adding `<= 420 KB` P1/P2 `.webp`). |
| **Cold-Start Image Pre-Decode** | Active `.webp` (`62.03 KB`) + sequential idle decode of `8–13` thumbs (`~10.6–11.5 MB` RGBA) | **`<= 120 KB`** active theme ONLY on cold start | **Pre-decode active theme ONLY (`62.03 KB`, `<= 4.03 MB` RGBA)**; defer Shop thumb decoding strictly until Shop opens (`<= 4` LRU thumbs). |
| **Steady-State Gameplay Bitmap RAM** | `tileSpriteCache` (`1.5x` / `96`) + `boardBaseCanvas` + `4.03 MB` theme + `4.00 MB` `512px` PNGs + `11.5 MB` thumbs | **`<= 12.00 MB`** image/canvas decode RAM | **`<= 8.20 MB`** (`Active Theme <= 4.03 MB` + `boardBaseCanvas ~1.67 MB` + `96 tile sprites <= 1.90 MB` + `HUD/Kubo <= 0.60 MB`). |
| **Combined App + WebView PSS** | `491.6 MB` (`v1.0.5`) -> **`341.0 MB`** (`Spike f43f944`) | **`< 260 MB`** combined PSS | Trim remaining bitmap RAM (`-15 MB` from thumbs/PNGs/DPR) + React/CSS hot-path splits. |
| **Cold Start (`am start -W`)** | `460 ms` (`v1.0.5`) / `521 ms` (`Spike f43f944`) | **`<= 2.2s`** (Loading screen `<= 1.2s`) | Preserve `< 600 ms` native WebView boot + `<= 1.2s` milestone readiness. |
| **Frame Pacing & Thermal** | `8.55%` legacy 16ms jank (`P95 = 23 ms`), `Thermal Status: 0` | **`< 5%` jank** (`P95 <= 16.67 ms`), `NONE/LIGHT` | Eliminate `.drag-overlay` `drop-shadow`, `SettingsModal` blur, `60 FPS` score roll-up, and `64`-node VS DOM churn. |

### 3.2 Per-Asset Category Hard KB & Decode Ceilings

| Asset Category | Max File Size (Disk) | Max Pixel Dimensions | Max Decoded RGBA (`W×H×4`) | Decode Lifecycle Rule |
|---|---|---|---|---|
| **Loading Arch Backdrop (`ASSET-010`)** | `<= 85 KB` (`.webp`) | `<= 720×1280` (target `576×1024`) | `<= 3.52 MB` (`2.25 MB` @ `576×1024`) | Decode on boot; **explicitly release/unmount** once Home/Play mounts (`0 MB` in-game). |
| **Kubo Mascot (`ASSET-001..008`)** | SVG: `<= 6 KB/pose` (`<= 28 KB` modular)<br>Raster `.webp`: `<= 28 KB` `@2x` (`<= 12 KB` `@1x`) | SVG: scalable<br>Raster: `<= 384×384` `@2x` (`192×192` `@1x`) | SVG: `0 MB`<br>Raster: `<= 0.56 MB` per active pose | Only **1 active pose** rendered/decoded at a time (`preload` `loading_wave` -> lazy swap `idle`/`victory`). |
| **Arena Theme Full (`ASSET-088..100`)** | `<= 95 KB` (default `classic-arena` `<= 65 KB`; cold-start active cap `<= 120 KB`) | `<= 768×1376` (new/re-encoded `<= 576×1024`) | `<= 4.03 MB` (`2.25 MB` @ `576×1024`) | **Pre-decode ONLY active theme on cold start.** Unload previous theme ref on switch. |
| **Arena Theme Thumbnails (`thumbs/*.webp`)** | `<= 25 KB` each | `<= 360×646` (target `270×480`) | `<= 0.89 MB` (`0.50 MB` @ `270×480`) | **Do NOT pre-decode on cold start.** Decode on Shop scroll visibility / cap cache. |
| **Meta Props (`Piggy Bank`, `Lucky Wheel`)** | `<= 35 KB` (`.webp`) or `<= 8 KB` SVG | `<= 384×384` (`@2x`) / `512×512` wheel dial | `<= 1.00 MB` | Lazy-load inside modal chunk; unmounted when modal closes. |
| **Meta & HUD Icons (`GameIcons.tsx`)** | `<= 4 KB` TSX/SVG per icon | Vector (`16 / 20 / 24 / 32 / 46 / 48` px) | `0 MB` bitmap cache | Zero external PNG fetch; zero `filter: drop-shadow` on lists/buttons. |
| **Store Marketing (`docs/store-assets/`)** | `<= 450 KB` per `1080×1920` `.png`; Feature `<= 250 KB` | `512×512`, `1024×500`, `1080×1920` | N/A *(Play Console only — excluded from AAB)* | Never include `docs/store-assets/` inside Vite `public/` or Android `assets/`. |

---

## 4. Visual Readability (`48px`) & Colorblind Verification Matrix

### 4.1 `48px` & `16px` Silhouette Readability Gate
All Priority 1 & Priority 2 icons/mascots must pass manual visual verification at three physical checkpoints before approval:
1. **`48px` Hero / Touch Target Check (`SPACING_TOKENS.touchMin = 48`)**: Every interactive button, ability tile, league shield in `RankRoadmapModal` / `VsLobby`, and Kubo badge reads clearly with `>= 1.8px` `#0c183e` silhouette separation and single `135°` highlight catch.
2. **`24px` Navigation & Tray Check**: `HomeGameIcon`, `SwordsArt`, `TrophyArt`, `ShopBagGameIcon`, `AbilityIconArt`, `VsEmoteArt` maintain distinct silhouettes without interior line collapse.
3. **`16px` Compact HUD Badge Check**: `LeagueShieldArt` (`15–16px`), `CrownArt`, `TreasureChestIcon`, `StarRatingIcon`, `TimerClockIcon`, and `ShieldProtectIcon` keep `paintOrder="stroke fill"` and omit micro-details `< 1px`.

### 4.2 7 Colorblind Micro-Emblems Verification (`BLOCK_PALETTE_TOKENS` & `drawBlock.ts`)

| Color Index | Token ID (`tokens.ts`) | Surface Hex | Top Highlight | Bottom Shadow | Micro-Emblem (`MicroEmblemKind`) | Verification Scope & Acceptance Rule |
|:---:|---|---|---|---|---|---|
| `0` | `sky` | `#38bdf8` | `#bae6fd` | `#0369a1` | `dot` (center disc) | Distinct at `bs >= 10` (`PieceMini` `11–28px`, `8×8` board `~42–48px`); debossed `#09102a` shadow + ivory top (`14–28%` opacity). |
| `1` | `rose` | `#fb7185` | `#fecdd3` | `#be123c` | `diamond` (4-point stroke) | High-contrast corner placement (`ix0 + 0.24*iw`) verified on dark line-art skins (`magma`, `cyber`, `obsidian`, `bs >= 24`). |
| `2` | `amber` | `#fbbf24` | `#fef08a` | `#b45309` | `bar` (horizontal capsule) | Never confused with `orange` (`#fb923c` `chevron`) or `gold` skin inner rim. |
| `3` | `emerald` | `#34d399` | `#a7f3d0` | `#047857` | `ring` (hollow circle) | Distinct from `dot` (`sky`) and `twin` (`teal`) even under deuteranopia/protanopia simulation. |
| `4` | `violet` | `#a78bfa` | `#ddd6fe` | `#6d28d9` | `cross` (plus stroke) | Verified against `sky` and `rose` under tritanopia/deuteranopia filters. |
| `5` | `orange` | `#fb923c` | `#fed7aa` | `#c2410c` | `chevron` (upward caret) | Clearly distinguishable from `amber` (`bar`) and `rose` (`diamond`). |
| `6` | `teal` | `#2dd4bf` | `#99f6e4` | `#0f766e` | `twin` (dual horizontal dots) | Clearly distinguishable from `sky` (`dot`) and `emerald` (`ring`). |

> [!WARNING]
> **Phase 2–4 Colorblind Parity Gap Identified**: `PlayArena.tsx:2206-2218` currently renders the VS opponent `mini-board` as 64 flat colored DOM `<div>` cells without micro-emblems. Converting `.mini-board` to a lightweight `<canvas>` (which also eliminates 64 DOM updates per bot tick!) allows rendering `drawMicroEmblem` or high-contrast swatches at `~10–12px`.

---

## 5. `docs/PROVENANCE.md` Commercial-License Gate

No asset may transition to **`Approved`** until it passes **all 5 checks** below and is logged in `docs/PROVENANCE.md`:

| Gate Check | Mandatory Requirement | Disqualifying Failure (Immediate Reject) |
|---|---|---|
| **1. License Whitelist** | First-party KuboClash code/SVG/WebAudio; **`CC0`**; **`CC BY 4.0`** (with exact attribution recorded); **`SIL OFL 1.1`** (fonts); or **verified commercial-tier 2D tool / generator license**. | Any `CC BY-NC` (Non-Commercial), `CC BY-ND` (when cropped/edited), `GPL` contaminating proprietary assets, or unknown/unverified license. |
| **2. Origin Traceability** | Exact source file, author/tool, generation date, and commercial license URL/plan documented in `docs/PROVENANCE.md`. *(Specifically resolve Nano Banana commercial terms note in `PROVENANCE.md:46` before final raster production.)* | Unverified web scraping, stock sites without commercial receipt, third-party game rips (*Block Blast!*, *Royal Match*, etc.). |
| **3. Zero Blender / 3D Rule** | Strictly Option B 2D assets (`Canvas 2D`, `SVG`, `2D .webp/.png`). | Any Blender `.blend`/render sheet, `.glb`/`.gltf`, or legacy `3d-*.png` retained past replacement. |
| **4. Zero Baked Text Check** | Visual QA verifies `0` baked characters, numerals, currency symbols, or `"BOT"`/`"1v1"` stickers in art layers. | Any baked language text, score, discount tag, or UI button inside raster/SVG artwork. |
| **5. Royal Craft & Budget Check** | `135°` key light, zero `#000000` shadows, `48px` & `16px` readability, and disk/RAM size within Section 3 caps. | Oversized PNGs (`> 35 KB` prop / `> 95 KB` theme), missing `1x`/`2x` sizing, or neon purple-pink Fever drift. |

---

## 6. Master Asset Manifest (`ASSET-001` – `ASSET-110`)

### 6.1 Priority 1 — Kubo Mascot (`char_kubo_*`), Rival Badge & Key Screen Backdrops

| Asset ID | Canonical Manifest Filename | Current / Legacy Path | Category | Output Target | Resolution / Tier & Budget | License Gate | Status |
|---|---|---|---|---|---|---|---|
| `ASSET-001` | `kubo_char_kubo_loading_wave_2x.webp` *(or `_vector.svg`)* | *(New)* | `char` | `WebP 1x/2x` or `Inline SVG` | `1x: 192×192` (`<=12 KB`), `2x: 384×384` (`<=28 KB`, `<=0.56 MB` RGBA) / SVG `<=6 KB` | Pending commercial 2D / 1st-party SVG | **Needed** |
| `ASSET-002` | `kubo_char_kubo_idle_2x.webp` *(or `_vector.svg`)* | *(New)* | `char` | `WebP 1x/2x` or `Inline SVG` | `1x: 192×192`, `2x: 384×384` (`<=28 KB`) / SVG `<=6 KB` | Pending commercial 2D / 1st-party SVG | **Needed** |
| `ASSET-003` | `kubo_char_kubo_happy_combo_2x.webp` *(or `_vector.svg`)* | *(New)* | `char` | `WebP 1x/2x` or `Inline SVG` | `1x: 192×192`, `2x: 384×384` (`<=28 KB`) / SVG `<=6 KB` | Pending commercial 2D / 1st-party SVG | **Needed** |
| `ASSET-004` | `kubo_char_kubo_fever_cheer_2x.webp` *(or `_vector.svg`)* | *(New)* | `char` | `WebP 1x/2x` or `Inline SVG` | `1x: 192×192`, `2x: 384×384` (`<=28 KB`) / SVG `<=6 KB` | Pending commercial 2D / 1st-party SVG | **Needed** |
| `ASSET-005` | `kubo_char_kubo_hint_thinking_2x.webp` *(or `_vector.svg`)* | *(New)* | `char` | `WebP 1x/2x` or `Inline SVG` | `1x: 192×192`, `2x: 384×384` (`<=28 KB`) / SVG `<=6 KB` | Pending commercial 2D / 1st-party SVG | **Needed** |
| `ASSET-006` | `kubo_char_kubo_worried_low_moves_2x.webp` *(or `_vector.svg`)* | *(New)* | `char` | `WebP 1x/2x` or `Inline SVG` | `1x: 192×192`, `2x: 384×384` (`<=28 KB`) / SVG `<=6 KB` | Pending commercial 2D / 1st-party SVG | **Needed** |
| `ASSET-007` | `kubo_char_kubo_victory_2x.webp` *(or `_vector.svg`)* | *(New)* | `char` | `WebP 1x/2x` or `Inline SVG` | `1x: 192×192`, `2x: 384×384` (`<=28 KB`) / SVG `<=6 KB` | Pending commercial 2D / 1st-party SVG | **Needed** |
| `ASSET-008` | `kubo_char_kubo_defeat_2x.webp` *(or `_vector.svg`)* | *(New)* | `char` | `WebP 1x/2x` or `Inline SVG` | `1x: 192×192`, `2x: 384×384` (`<=28 KB`) / SVG `<=6 KB` | Pending commercial 2D / 1st-party SVG | **Needed** |
| `ASSET-009` | `kubo_char_rival_sidekick_badge.svg` | *(New)* | `char` | `Inline SVG` | `48×48` hero / `34×34` faceoff (`<=3 KB`, `0 MB` RAM) | 1st-party KuboClash SVG | **Needed** |
| `ASSET-010` | `kubo_env_loading_royal_arch_2x.webp` | *(New; extends `index.html` splash)* | `env` | `WebP 1x/2x` | `1x: 360×640` (`<=45 KB`), `2x: 576×1024` (`<=85 KB`, `2.25 MB` RGBA, disposed post-boot) | Pending commercial 2D verification | **Needed** |
| `ASSET-011` | `kubo_env_home_backdrop_bg.css` | `src/styles/home.css`, `HomeScreen.tsx` | `env` | `CSS Gradient + Pedestal` | Viewport `360×640`–`440×956` (`0 KB` image decode) | 1st-party CSS/TS | **Upgrade** |
| `ASSET-012` | `kubo_env_share_card_frame.canvas2d` | `src/systems/shareScoreCard.ts` | `env` | `Canvas 2D` | `720×900` PNG export on demand (`0 MB` idle) | 1st-party TS | **Reuse/Verify** |

### 6.2 Priority 1 — Core Meta Icons & 8 League Crests

| Asset ID | Canonical Manifest Filename | Current / Legacy Path | Category | Output Target | Resolution / Tier & Budget | License Gate | Status |
|---|---|---|---|---|---|---|---|
| `ASSET-013` | `kubo_icon_chest_closed.svg` | `public/icons/3d-chest.png` (`142.62 KB` -> retire) + `GameIcons.tsx:1269` | `icon` | `Inline SVG` | `20 / 48 / 64px` (`<=3.5 KB` TSX, saves `142.62 KB` + `1.00 MB` RAM) | 1st-party KuboClash SVG | **Upgrade/Replace** |
| `ASSET-014` | `kubo_icon_chest_opening.svg` | *(New)* | `icon` | `Inline SVG` | `48 / 64px` (`<=3.5 KB` TSX, `0 MB` decode RAM) | 1st-party KuboClash SVG | **Needed** |
| `ASSET-015` | `kubo_icon_chest_open.svg` | `GameIcons.tsx:1269` (`opened`) | `icon` | `Inline SVG` | `20 / 56 / 64px` (`<=3.5 KB` TSX) | 1st-party KuboClash SVG | **Upgrade/Unify** |
| `ASSET-016` | `kubo_icon_meta_trophy.svg` | `public/icons/3d-trophy.png` (`161.17 KB` -> retire) + `GameIcons.tsx:85` | `icon` | `Inline SVG` | `16 / 20 / 32 / 52px` (`<=3 KB` TSX, saves `161.17 KB` + `1.00 MB` RAM) | 1st-party KuboClash SVG | **Upgrade/Replace** |
| `ASSET-017` | `kubo_icon_meta_crown.svg` | `public/icons/3d-crown.png` (`164.60 KB` -> retire) + `GameIcons.tsx:170,1834` | `icon` | `Inline SVG` | `16 / 24 / 48 / 54px` (`<=3.5 KB` TSX, saves `164.60 KB` + `1.00 MB` RAM) | 1st-party KuboClash SVG | **Upgrade/Replace** |
| `ASSET-018` | `kubo_icon_meta_gem.svg` | `public/icons/3d-gem.png` (`107.56 KB` -> retire) + `GameIcons.tsx:1955` | `icon` | `Inline SVG` | `24 / 44 / 56 / 80px` (`<=4 KB` TSX, saves `107.56 KB` + `1.00 MB` RAM) | 1st-party KuboClash SVG | **Upgrade/Replace** |
| `ASSET-019` | `kubo_icon_meta_coin.svg` | *(New; unifies `tokens.ts` `'coin'` motif)* | `icon` | `Inline SVG + Canvas 2D` | `16 / 24 / 48px` (`<=2 KB` TSX) | 1st-party KuboClash SVG | **Needed** |
| `ASSET-020` | `kubo_icon_league_bronze.svg` | `GameIcons.tsx:277` | `icon` | `Inline SVG` | `15 / 24 / 34 / 48px` (`<=2 KB` TSX) | 1st-party KuboClash SVG | **Reuse/Verify** |
| `ASSET-021` | `kubo_icon_league_silver.svg` | `GameIcons.tsx:298` | `icon` | `Inline SVG` | `15 / 24 / 34 / 48px` (`<=2 KB` TSX) | 1st-party KuboClash SVG | **Reuse/Verify** |
| `ASSET-022` | `kubo_icon_league_gold.svg` | `GameIcons.tsx:317` | `icon` | `Inline SVG` | `15 / 24 / 34 / 48px` (`<=2 KB` TSX) | 1st-party KuboClash SVG | **Reuse/Verify** |
| `ASSET-023` | `kubo_icon_league_diamond.svg` | `GameIcons.tsx:348` | `icon` | `Inline SVG` | `15 / 24 / 34 / 48px` (`<=2 KB` TSX) | 1st-party KuboClash SVG | **Reuse/Verify** |
| `ASSET-024` | `kubo_icon_league_master.svg` | `GameIcons.tsx:367` | `icon` | `Inline SVG` | `15 / 24 / 34 / 48px` (`<=2 KB` TSX) | 1st-party KuboClash SVG | **Reuse/Verify** |
| `ASSET-025` | `kubo_icon_league_grandmaster.svg` | `GameIcons.tsx:393` | `icon` | `Inline SVG` | `15 / 24 / 34 / 48px` (`<=2 KB` TSX) | 1st-party KuboClash SVG | **Reuse/Verify** |
| `ASSET-026` | `kubo_icon_league_legend.svg` | `GameIcons.tsx:419` | `icon` | `Inline SVG` | `15 / 24 / 34 / 48px` (`<=2 KB` TSX) | 1st-party KuboClash SVG | **Reuse/Verify** |
| `ASSET-027` | `kubo_icon_league_emperor.svg` | `GameIcons.tsx:444` | `icon` | `Inline SVG` | `15 / 24 / 34 / 48px` (`<=2 KB` TSX) | 1st-party KuboClash SVG | **Reuse/Verify** |

### 6.3 Priority 2 — Procedural Canvas 2D Block Skins, Special Tiles & Board (`src/render/`)

*(All skins bake into `tileSpriteCache` capped at `MAX_TILE_SPRITES = 96` and `<= 1.5x` DPR; worst-case cache footprint `<= 1.90 MB` RGBA.)*

| Asset ID | Canonical Manifest Filename | Current / Legacy Path | Category | Output Target | Resolution / Tier & Budget | License Gate | Status |
|---|---|---|---|---|---|---|---|
| `ASSET-028` | `kubo_tile_skin_classic.canvas2d` | `drawBlock.ts:385`, `themes.ts:636` | `tile` | `Canvas 2D Offscreen` | `<= 1.5x` DPR, 7 hues + 7 micro-emblems | 1st-party KuboClash TS | **Reuse/Verify** |
| `ASSET-029` | `kubo_tile_skin_crystal.canvas2d` | `drawBlock.ts:413`, `themes.ts:647` | `tile` | `Canvas 2D Offscreen` | `<= 1.5x` DPR, faceted cut | 1st-party KuboClash TS | **Reuse/Verify** |
| `ASSET-030` | `kubo_tile_skin_pixel.canvas2d` | `drawBlock.ts:445`, `themes.ts:658` | `tile` | `Canvas 2D Offscreen` | `<= 1.5x` DPR, `<= 2px` crisp bevel | 1st-party KuboClash TS | **Reuse/Verify** |
| `ASSET-031` | `kubo_tile_skin_emerald.canvas2d` | `drawBlock.ts:413`, `themes.ts:669` | `tile` | `Canvas 2D Offscreen` | `<= 1.5x` DPR, gold rim cut | 1st-party KuboClash TS | **Reuse/Verify** |
| `ASSET-032` | `kubo_tile_skin_magma.canvas2d` | `drawBlock.ts:434`, `themes.ts:680` | `tile` | `Canvas 2D Offscreen` | `<= 1.5x` DPR, corner micro-emblem (`bs>=24`) | 1st-party KuboClash TS | **Reuse/Verify** |
| `ASSET-033` | `kubo_tile_skin_gold.canvas2d` | `drawBlock.ts:453`, `themes.ts:691` | `tile` | `Canvas 2D Offscreen` | `<= 1.5x` DPR, gilded bevel | 1st-party KuboClash TS | **Reuse/Verify** |
| `ASSET-034` | `kubo_tile_skin_galaxy.canvas2d` | `drawBlock.ts:715`, `themes.ts:718` | `tile` | `Canvas 2D Offscreen` | `<= 1.5x` DPR, ~12 FPS passive twinkle | 1st-party KuboClash TS | **Reuse/Verify** |
| `ASSET-035` | `kubo_tile_skin_candy.canvas2d` | `drawBlock.ts:466`, `themes.ts:729` | `tile` | `Canvas 2D Offscreen` | `<= 1.5x` DPR, glazed dome | 1st-party KuboClash TS | **Reuse/Verify** |
| `ASSET-036` | `kubo_tile_skin_wood.canvas2d` | `drawBlock.ts:480`, `themes.ts:740` | `tile` | `Canvas 2D Offscreen` | `<= 1.5x` DPR, wood grain lines | 1st-party KuboClash TS | **Reuse/Verify** |
| `ASSET-037` | `kubo_tile_skin_cyber.canvas2d` | `drawBlock.ts:497`, `themes.ts:751` | `tile` | `Canvas 2D Offscreen` | `<= 1.5x` DPR, PCB trace + corner emblem | 1st-party KuboClash TS | **Reuse/Verify** |
| `ASSET-038` | `kubo_tile_skin_sakura.canvas2d` | `drawBlock.ts:453`, `themes.ts:762` | `tile` | `Canvas 2D Offscreen` | `<= 1.5x` DPR, porcelain + gold foil | 1st-party KuboClash TS | **Reuse/Verify** |
| `ASSET-039` | `kubo_tile_skin_pearl.canvas2d` | `drawBlock.ts:466`, `themes.ts:773` | `tile` | `Canvas 2D Offscreen` | `<= 1.5x` DPR, nacreous sheen | 1st-party KuboClash TS | **Reuse/Verify** |
| `ASSET-040` | `kubo_tile_skin_amber.canvas2d` | `drawBlock.ts:509`, `themes.ts:784` | `tile` | `Canvas 2D Offscreen` | `<= 1.5x` DPR, honey resin | 1st-party KuboClash TS | **Reuse/Verify** |
| `ASSET-041` | `kubo_tile_skin_obsidian.canvas2d` | `drawBlock.ts:517`, `themes.ts:795` | `tile` | `Canvas 2D Offscreen` | `<= 1.5x` DPR, rune diamond + corner emblem | 1st-party KuboClash TS | **Reuse/Verify** |
| `ASSET-042` | `kubo_tile_skin_starlight.canvas2d` | `drawBlock.ts:527`, `themes.ts:806` | `tile` | `Canvas 2D Offscreen` | `<= 1.5x` DPR, 4-point star flare | 1st-party KuboClash TS | **Reuse/Verify** |
| `ASSET-043` | `kubo_tile_skin_titanium.canvas2d` | `drawBlock.ts:544`, `themes.ts:817` | `tile` | `Canvas 2D Offscreen` | `<= 1.5x` DPR, brushed steel + rivets | 1st-party KuboClash TS | **Reuse/Verify** |
| `ASSET-044` | `kubo_tile_special_bomb.canvas2d` | `drawBlock.ts:789` | `tile` | `Canvas 2D` | `<= 1.5x` DPR, ~12 FPS ember pulse | 1st-party KuboClash TS | **Reuse/Verify** |
| `ASSET-045` | `kubo_tile_special_ice_states.canvas2d` | `drawBlock.ts:732` | `tile` | `Canvas 2D Offscreen` | `<= 1.5x` DPR, pre-bake frost grad + 2-HP crack spec | 1st-party KuboClash TS | **Upgrade** |
| `ASSET-046` | `kubo_tile_special_prism.canvas2d` | `drawBlock.ts:829` | `tile` | `Canvas 2D` | `<= 1.5x` DPR, 8-point star + ~12 FPS pulse | 1st-party KuboClash TS | **Reuse/Verify** |
| `ASSET-047` | `kubo_tile_special_gold_cup.canvas2d` | `drawBlock.ts:884` | `tile` | `Canvas 2D` | `<= 1.5x` DPR, Gold Fever trophy crest | 1st-party KuboClash TS | **Reuse/Verify** |
| `ASSET-048` | `kubo_env_board_recess_grid.canvas2d` | `BoardCanvas.tsx:62` | `env` | `Canvas 2D Offscreen` | `<= 1.5x` DPR (`~1.67 MB` RGBA at `400px`) | 1st-party KuboClash TS | **Reuse/Verify** |

### 6.4 Priority 2 — Meta Props, Potions, Abilities, Bundles & Publishing

| Asset ID | Canonical Manifest Filename | Current / Legacy Path | Category | Output Target | Resolution / Tier & Budget | License Gate | Status |
|---|---|---|---|---|---|---|---|
| `ASSET-049` | `kubo_ui_lucky_wheel_dial.svg` | `LuckyWheelModal.tsx`, `modals.css:1832` | `ui` | `CSS/SVG (GPU-safe)` | `280–320px` dial, zero animated `box-shadow` | 1st-party KuboClash TSX/CSS | **Upgrade** |
| `ASSET-050` | `kubo_ui_piggy_bank_states_2x.webp` *(or `.svg`)* | *(New; replaces chest in `PiggyBankModal.tsx:40`)* | `ui` | `WebP 1x/2x` or `Inline SVG` | `256×256` (`<=28 KB`, `<=0.25 MB` RGBA) / SVG `<=5 KB` | Pending commercial 2D / 1st-party SVG | **Needed** |
| `ASSET-051` | `kubo_ui_kubo_pass_badges.svg` | `KuboPassModal.tsx`, `kuboPass.ts` | `ui` | `Inline SVG` | `24–48px` tier badges & skin cube previews (`<=4 KB`) | 1st-party KuboClash SVG | **Upgrade** |
| `ASSET-052` | `kubo_icon_potion_trophy_20.svg` | `GameIcons.tsx:1559`, `potions.ts:27` | `icon` | `Inline SVG` | `20 / 48px` (`<=3 KB`, remove CSS `drop-shadow`) | 1st-party KuboClash SVG | **Reuse/Verify** |
| `ASSET-053` | `kubo_icon_potion_trophy_50.svg` | `GameIcons.tsx:1559`, `potions.ts:39` | `icon` | `Inline SVG` | `20 / 48px` (`<=3 KB`, remove CSS `drop-shadow`) | 1st-party KuboClash SVG | **Reuse/Verify** |
| `ASSET-054` | `kubo_icon_potion_score_25.svg` | `GameIcons.tsx:1559`, `potions.ts:51` | `icon` | `Inline SVG` | `20 / 48px` (`<=3 KB`, remove CSS `drop-shadow`) | 1st-party KuboClash SVG | **Reuse/Verify** |
| `ASSET-055` | `kubo_icon_potion_lucky_charm.svg` | `GameIcons.tsx:1559`, `potions.ts:63` | `icon` | `Inline SVG` | `20 / 48px` (`<=3 KB`, shift purple `#a855f7` if required) | 1st-party KuboClash SVG | **Upgrade** |
| `ASSET-056` | `kubo_icon_ability_rotate.svg` | `GameIcons.tsx:518`, `economy.ts:36` | `icon` | `Inline SVG` | `26 / 44 / 48px` (`<=2 KB`) | 1st-party KuboClash SVG | **Reuse/Verify** |
| `ASSET-057` | `kubo_icon_ability_reroll.svg` | `GameIcons.tsx:558`, `economy.ts:43` | `icon` | `Inline SVG` | `26 / 44 / 48px` (`<=2 KB`) | 1st-party KuboClash SVG | **Reuse/Verify** |
| `ASSET-058` | `kubo_icon_ability_bomb.svg` | `GameIcons.tsx:579`, `economy.ts:50` | `icon` | `Inline SVG` | `26 / 44 / 48px` (`<=2 KB`, retire dead `hold`) | 1st-party KuboClash SVG | **Reuse/Verify** |
| `ASSET-059` | `kubo_ui_store_bundle_cards.tsx` | `BundlePackArtwork` (`GameIcons.tsx:680`, `storeBundles.ts`) | `ui` | `Inline SVG + Theme Thumbs` | Composes `16` bundles without `512px` PNGs or dead `hold` | 1st-party KuboClash TSX | **Upgrade** |
| `ASSET-060` | `kubo_ui_adventure_world_badges.tsx` | `levels.ts:16-85`, `StarRatingIcon` | `ui` | `Inline SVG + Theme Thumbs` | `3` world banners + `4` Star Chests + `StarRatingIcon` | 1st-party KuboClash TSX | **Reuse/Verify** |
| `ASSET-061` | `kubo_icon_club_crests.svg` | `GameIcons.tsx:1350`, `clubSystem.ts` | `icon` | `Inline SVG` | `38 / 48px` (`<=2.5 KB`, 4 club variants) | 1st-party KuboClash SVG | **Reuse/Verify** |
| `ASSET-062` | `kubo_icon_padlock_chain.svg` | `GameIcons.tsx:1396-1479` | `icon` | `Inline SVG` | `34 / 48px` (`<=2.5 KB`) | 1st-party KuboClash SVG | **Reuse/Verify** |
| `ASSET-063` | `kubo_ui_app_icon_adaptive.png` | `public/icon-512.svg`, `android/app/src/main/res/` | `ui` | `SVG + Android PNGs` | `512×512` (`<=35 KB`), `mipmap-*` + `splash.png` (`<=340 KB` res) | 1st-party KuboClash Art | **Upgrade** |
| `ASSET-064` | `kubo_ui_store_marketing_kit.png` | `docs/store-assets/*` | `ui` | `PNG (Play Console Only)` | `1024×500` (`<=250 KB`) + `6×` `1080×1920` (`<=450 KB` ea; compress `screenshot-4` `1,644 KB`) | 1st-party Capture/Art | **Upgrade** |

### 6.5 Priority 1 & 2 — VFX Layers & Particles

| Asset ID | Canonical Manifest Filename | Current / Legacy Path | Category | Output Target | Resolution / Tier & Budget | License Gate | Status |
|---|---|---|---|---|---|---|---|
| `ASSET-065` | `kubo_vfx_vs_radar_portal.svg` | `PlayArena.tsx:2772`, `modals.css:1200` | `vfx` | `Inline SVG + CSS Transform` | `72×72` GPU `opacity/transform` (`<=2 KB`, zero `box-shadow`) | 1st-party KuboClash SVG | **Needed** |
| `ASSET-066` | `kubo_vfx_victory_lightburst.svg` | `RewardRevealModal.tsx:67`, `PlayArenaEndModal.tsx` | `vfx` | `Inline SVG + CSS Transform` | `180×180` rotating ray burst (`<=2.5 KB`, `0 MB` decode) | 1st-party KuboClash SVG | **Needed** |
| `ASSET-067` | `kubo_vfx_torch_glow_loading.svg` | *(New; Loading Arch sconces)* | `vfx` | `Inline SVG / Radial Div` | `96×96` warm amber pulse (disposed post-boot) | 1st-party KuboClash SVG | **Needed** |
| `ASSET-068` | `kubo_vfx_tile_drag_shadow.canvas2d` | Replaces `arena.css:1418` `drop-shadow` | `vfx` | `Canvas 2D / SVG Shadow` | Translucent `#09102a` offset (`0` Gaussian blur passes) | 1st-party KuboClash TS | **Needed** |
| `ASSET-069` | `kubo_vfx_place_squash_flash.canvas2d` | `BoardCanvas.tsx:38`, `vfx.ts` | `vfx` | `Canvas 2D` | `180ms` squash + `90ms` flash + `19ms` wave | 1st-party KuboClash TS | **Reuse/Verify** |
| `ASSET-070` | `kubo_vfx_theme_motifs.canvas2d` | `vfx.ts`, `tokens.ts:612` | `vfx` | `Canvas 2D` | `11` shapes, `<=48/32/20` particles | 1st-party KuboClash TS | **Reuse/Verify** |
| `ASSET-071` | `kubo_vfx_line_sweep_flare.canvas2d` | `vfx.ts:940-1020` | `vfx` | `Canvas 2D` | Refactor per-frame `createLinearGradient` allocs | 1st-party KuboClash TS | **Upgrade** |
| `ASSET-072` | `kubo_vfx_prism_lightning.canvas2d` | `vfx.ts:161` | `vfx` | `Canvas 2D` | Multi-stroke beam (zero `shadowBlur`) | 1st-party KuboClash TS | **Reuse/Verify** |
| `ASSET-073` | `kubo_vfx_collector_mote.canvas2d` | `vfx.ts:89` | `vfx` | `Canvas 2D` | `maxCollectors: 8/6/4` | 1st-party KuboClash TS | **Reuse/Verify** |
| `ASSET-074` | `kubo_vfx_floating_callout.canvas2d` | `vfx.ts:124`, `tokens.ts:497` | `vfx` | `Canvas 2D` | Live `Baloo 2` text (`maxPopupCount: 2`) | 1st-party KuboClash TS | **Reuse/Verify** |
| `ASSET-075` | `kubo_vfx_fever_phase_aura.canvas2d` | `BoardCanvas.tsx:410`, `arena.css:58` | `vfx` | `Canvas 2D + CSS` | Royal Gold/Amber phases 1–5; eco throttle on `.phase-5` | 1st-party KuboClash TS | **Reuse/Verify** |
| `ASSET-076` | `kubo_vfx_ambient_dots_legacy.css` | `App.tsx:1548`, `base.css:250` | `vfx` | `DOM Cleanup` | Remove 14 orphaned static DOM nodes & unbound keyframes | 1st-party KuboClash CSS | **Retire/Clean** |

### 6.6 Audio (Procedural Web Audio API — Zero External Audio Files)

| Asset ID | Canonical Manifest Filename | Current / Legacy Path | Category | Output Target | Performance & Voice Budget | License Gate | Status |
|---|---|---|---|---|---|---|---|
| `ASSET-077` | `kubo_sfx_piece_pick.webaudio` | `audio.ts` (`playPick`) | `sfx` | `Web Audio API` | Shares `MAX_SFX_VOICES = 16` + limiter | 1st-party KuboClash TS | **Reuse/Verify** |
| `ASSET-078` | `kubo_sfx_piece_place_skins.webaudio` | `audio.ts:21-230` (`16` profiles) | `sfx` | `Web Audio API` | `2–3` short oscillators/noise per drop | 1st-party KuboClash TS | **Reuse/Verify** |
| `ASSET-079` | `kubo_sfx_snap_tick.webaudio` | `audio.ts` (`playSnapTick`) | `sfx` | `Web Audio API` | Throttled hover snap + haptics | 1st-party KuboClash TS | **Reuse/Verify** |
| `ASSET-080` | `kubo_sfx_clear_wave.webaudio` | `audio.ts` (`playClear`/`playLineWave`) | `sfx` | `Web Audio API` | Pentatonic escalation `<= 8` stepped notes | 1st-party KuboClash TS | **Reuse/Verify** |
| `ASSET-081` | `kubo_sfx_fever_streak.webaudio` | `audio.ts` (`playStreakStep`/`playPhaseShift`) | `sfx` | `Web Audio API` | Chord swell; add `graceUsed === 2` cue | 1st-party KuboClash TS | **Reuse/Verify** |
| `ASSET-082` | `kubo_sfx_special_tiles.webaudio` | `audio.ts` (`playBomb`/`playPrism`/`playReviveShock`) | `sfx` | `Web Audio API` | `<= 3` voices per trigger | 1st-party KuboClash TS | **Reuse/Verify** |
| `ASSET-083` | `kubo_sfx_match_lifecycle.webaudio` | `audio.ts` (`playMatchStart`/`playWin`/`playLose`) | `sfx` | `Web Audio API` | Short fanfare / gentle cadence | 1st-party KuboClash TS | **Reuse/Verify** |
| `ASSET-084` | `kubo_sfx_rewards_celebration.webaudio` | `audio.ts` (`playNewRecord`/`playChestOpen`/`playTrophyClink`/`playUnlock`) | `sfx` | `Web Audio API` | Stepped chimes behind limiter | 1st-party KuboClash TS | **Reuse/Verify** |
| `ASSET-085` | `kubo_sfx_ui_wheel_click.webaudio` | `audio.ts` (`playClick`/`playWheelTick`) | `sfx` | `Web Audio API` | `<= 46ms` min wheel tick interval | 1st-party KuboClash TS | **Reuse/Verify** |
| `ASSET-086` | `kubo_bgm_calm_loop.webaudio` | `audio.ts:660` (`MusicMode: 'calm'`) | `bgm` | `Web Audio API` | Upgrade `setInterval` (`230ms`) -> `currentTime` lookahead + voice cap | 1st-party KuboClash TS | **Upgrade** |
| `ASSET-087` | `kubo_bgm_versus_loop.webaudio` | `audio.ts:660` (`MusicMode: 'versus'`) | `bgm` | `Web Audio API` | Upgrade `setInterval` (`234ms`) -> `currentTime` lookahead + voice cap | 1st-party KuboClash TS | **Upgrade** |

### 6.7 Priority 2 — Arena Themes (`13 .webp` + `13 thumbs/*.webp` + `7 Retired .svg`)

| Asset ID | Canonical Manifest Filename | Current / Legacy Path | Category | Output Target | Observed Size, Res & Decode RAM | License Gate | Status |
|---|---|---|---|---|---|---|---|
| `ASSET-088` | `kubo_env_classic_arena_bg.webp` *(+ `_thumb.webp`)* | `public/themes/classic-arena.webp` + `thumbs/` | `env` | `WebP` | `62.03 KB` (`768×1376`, `4.03 MB` RGBA) + `20.22 KB` (`360×645`, `0.89 MB`) — **Cold-Start Active Cap OK** | 1st-party KuboClash Art | **Reuse/Verify** |
| `ASSET-089` | `kubo_env_crafted_wood_bg.webp` *(+ `_thumb.webp`)* | `public/themes/crafted-wood.webp` + `thumbs/` | `env` | `WebP` | `34.99 KB` (`768×1376`, `4.03 MB`) + `10.50 KB` (`0.89 MB`) | 1st-party KuboClash Art | **Reuse/Verify** |
| `ASSET-090` | `kubo_env_candy_kingdom_bg.webp` *(+ `_thumb.webp`)* | `public/themes/candy-kingdom.webp` + `thumbs/` | `env` | `WebP` | `59.58 KB` (`768×1376`, `4.03 MB`) + `19.80 KB` (`0.89 MB`) | 1st-party KuboClash Art | **Reuse/Verify** |
| `ASSET-091` | `kubo_env_emerald_palace_bg.webp` *(+ `_thumb.webp`)* | `public/themes/emerald-palace.webp` + `thumbs/` | `env` | `WebP` | `35.47 KB` (`571×1024`, `2.23 MB`) + `16.68 KB` (`0.89 MB`) | 1st-party KuboClash Art | **Reuse/Verify** |
| `ASSET-092` | `kubo_env_ocean_reef_bg.webp` *(+ `_thumb.webp`)* | `public/themes/ocean-reef.webp` + `thumbs/` | `env` | `WebP` | `29.46 KB` (`571×1024`, `2.23 MB`) + `14.26 KB` (`0.89 MB`) | 1st-party KuboClash Art | **Reuse/Verify** |
| `ASSET-093` | `kubo_env_glacier_peak_bg.webp` *(+ `_thumb.webp`)* | `public/themes/glacier-peak.webp` + `thumbs/` | `env` | `WebP` | `61.00 KB` (`768×1376`, `4.03 MB`) + `19.86 KB` (`0.89 MB`) | 1st-party KuboClash Art | **Reuse/Verify** |
| `ASSET-094` | `kubo_env_sky_citadel_bg.webp` *(+ `_thumb.webp`)* | `public/themes/sky-citadel.webp` + `thumbs/` | `env` | `WebP` | `75.97 KB` (`768×1376`, `4.03 MB`) + `23.34 KB` (`0.89 MB`) | 1st-party KuboClash Art | **Reuse/Verify** |
| `ASSET-095` | `kubo_env_golden_empire_bg.webp` *(+ `_thumb.webp`)* | `public/themes/golden-empire.webp` + `thumbs/` | `env` | `WebP` | `69.28 KB` (`768×1376`, `4.03 MB`) + `22.43 KB` (`0.89 MB`) | 1st-party KuboClash Art | **Reuse/Verify** |
| `ASSET-096` | `kubo_env_volcanic_core_bg.webp` *(+ `_thumb.webp`)* | `public/themes/volcanic-core.webp` + `thumbs/` | `env` | `WebP` | `44.03 KB` (`768×1376`, `4.03 MB`) + `14.74 KB` (`0.89 MB`) | 1st-party KuboClash Art | **Reuse/Verify** |
| `ASSET-097` | `kubo_env_desert_mirage_bg.webp` *(+ `_thumb.webp`)* | `public/themes/desert-mirage.webp` + `thumbs/` | `env` | `WebP` | `94.40 KB` (`768×1376`, `4.03 MB`) + `26.32 KB` (`0.89 MB`) — **Downscale/re-compress `<= 70 KB` & thumb `<= 22 KB`** | 1st-party KuboClash Art | **Upgrade** |
| `ASSET-098` | `kubo_env_cyber_tokyo_bg.webp` *(+ `_thumb.webp`)* | `public/themes/cyber-tokyo.webp` + `thumbs/` | `env` | `WebP` | `66.20 KB` (`768×1376`, `4.03 MB`) + `21.70 KB` (`0.89 MB`) | 1st-party KuboClash Art | **Reuse/Verify** |
| `ASSET-099` | `kubo_env_royal_observatory_bg.webp` *(+ `_thumb.webp`)* | `public/themes/royal-observatory.webp` + `thumbs/` | `env` | `WebP` | `54.12 KB` (`768×1376`, `4.03 MB`) + `17.27 KB` (`0.89 MB`) | 1st-party KuboClash Art | **Reuse/Verify** |
| `ASSET-100` | `kubo_env_aurora_forge_bg.webp` *(+ `_thumb.webp`)* | `public/themes/aurora-forge.webp` + `thumbs/` | `env` | `WebP` | `58.88 KB` (`768×1376`, `4.03 MB`) + `18.53 KB` (`0.89 MB`) | 1st-party KuboClash Art | **Reuse/Verify** |
| `ASSET-101` | `kubo_env_sakura_shrine_legacy.svg` | `public/themes/sakura-shrine.svg` (`4.76 KB`) | `env` | `Retired SVG` | Migrates -> `candy-kingdom`; remove file in Phase 4/6 | 1st-party KuboClash SVG | **Retire/Migrate** |
| `ASSET-102` | `kubo_env_bamboo_zen_legacy.svg` | `public/themes/bamboo-zen.svg` (`2.71 KB`) | `env` | `Retired SVG` | Migrates -> `emerald-palace`; remove file in Phase 4/6 | 1st-party KuboClash SVG | **Retire/Migrate** |
| `ASSET-103` | `kubo_env_pirate_cove_legacy.svg` | `public/themes/pirate-cove.svg` (`2.94 KB`) | `env` | `Retired SVG` | Migrates -> `ocean-reef`; remove file in Phase 4/6 | 1st-party KuboClash SVG | **Retire/Migrate** |
| `ASSET-104` | `kubo_env_pharaoh_tomb_legacy.svg` | `public/themes/pharaoh-tomb.svg` (`2.81 KB`) | `env` | `Retired SVG` | Migrates -> `golden-empire`; remove file in Phase 4/6 | 1st-party KuboClash SVG | **Retire/Migrate** |
| `ASSET-105` | `kubo_env_viking_fjord_legacy.svg` | `public/themes/viking-fjord.svg` (`2.86 KB`) | `env` | `Retired SVG` | Migrates -> `glacier-peak`; remove file in Phase 4/6 | 1st-party KuboClash SVG | **Retire/Migrate** |
| `ASSET-106` | `kubo_env_moonlit_witch_legacy.svg` | `public/themes/moonlit-witch.svg` (`2.47 KB`) | `env` | `Retired SVG` | Migrates -> `sky-citadel`; remove file in Phase 4/6 | 1st-party KuboClash SVG | **Retire/Migrate** |
| `ASSET-107` | `kubo_env_galactic_core_legacy.svg` | `public/themes/galactic-core.svg` (`2.52 KB`) | `env` | `Retired SVG` | Migrates -> `sky-citadel`; remove file in Phase 4/6 | 1st-party KuboClash SVG | **Retire/Migrate** |

### 6.8 Typography & Unified Shell SVG Vector Bundle

| Asset ID | Canonical Manifest Filename | Current / Legacy Path | Category | Output Target | Observed Size & Budget | License Gate | Status |
|---|---|---|---|---|---|---|---|
| `ASSET-108` | `kubo_font_baloo2_family.woff2` | `public/fonts/baloo-2-latin-*.woff2` (`8` files, `136.88 KB` total) | `font` | `WOFF2` | `500–800` `latin` + `latin-ext`; `700` preloaded in `index.html` | `SIL OFL 1.1` (Verified) | **Reuse/Verify** |
| `ASSET-109` | `kubo_font_nunito_family.woff2` | `public/fonts/nunito-latin-*.woff2` (`10` files, `158.83 KB` total) | `font` | `WOFF2` | `400,600–900` `latin` + `latin-ext`; `700` preloaded in `index.html` | `SIL OFL 1.1` (Verified) | **Reuse/Verify** |
| `ASSET-110` | `kubo_icon_shell_ui_family.svg` | `src/ui/GameIcons.tsx` (`HomeGameIcon`..`HandGuideIcon`, replacing `lucide-react` in `App.tsx`, `PlayArena.tsx`, `SettingsModal.tsx`) | `icon` | `Inline SVG` | `16–48px` unified `#0c183e` outline set (`0 MB` image decode) | 1st-party KuboClash SVG | **Upgrade** |
