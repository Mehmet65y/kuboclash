# System GDD: Store, Cosmetic Catalog & IAP Billing

- **Document ID:** `GDD-MON-007`
- **System ID:** System #7 (`Store, Cosmetic Catalog & IAP Billing` — *Mağaza & Satın Alma*)
- **Layer / Priority:** Monetization (`P1`)
- **Status:** `Designed` *(Phase 2 Systems Design — Current Code Truth + `[PROPOSED FOR USER APPROVAL]` `PROP-07`, `PROP-04` Bundle Duplicate Parity & Veteran Prestige Sinks)*
- **Package ID:** `com.kuboclash.game`
- **Last Updated:** 2026-12-17
- **Primary Code Truth Sources:**
  - `src/systems/storeBundles.ts` (`TL_STORE_BUNDLES`, `KUBO_PASS_GOLD_BUNDLE`, `FIRST_PURCHASE_BONUS`, `formatTRY`, `getBundleSavingsPct`, `getBundleSavingsTRY`, `getDailyFlashDealBundle`)
  - `src/systems/themes.ts` (`GAME_THEMES`, `BLOCK_SKINS`, `getShowcaseThemes`, `resolveCuratedThemeId`, `normalizeThemeId`)
  - `src/design/tokens.ts` (`CURATED_THEME_IDS`, `RESERVE_PAINTED_THEME_IDS`, `PREMIUM_FX_THEME_IDS`, `RETIRED_SVG_THEME_IDS`, `THEME_MIGRATION_MAP`, `SURFACE_TOKENS`)
  - `src/systems/economy.ts` (`ABILITY_CATALOG`, `hasProcessedPurchaseToken`, `appendProcessedPurchaseToken`, `loadProfile`, `saveProfile`)
  - `src/systems/piggyBank.ts` (`KUBO_PIGGY_BANK_BUNDLE`)
  - `src/systems/billing.ts` (`BillingService`, `finishNativePurchase`, `isLocalDevWebSandbox`, `getBillingApiBase`)
  - `src/ui/app/useBillingFlow.ts` (`useBillingFlow`, `applyBundleEntitlement`, `deliverRestoredPurchases`, `runPendingPurchaseRecoveryRef`, `handlePurchaseBundle`, `handlePurchaseKuboPassGoldIap`, `handleBreakPiggyBank`, `handleRestorePurchases`)
  - `src/ui/ShopScreen.tsx`, `src/ui/BundleInspectorModal.tsx`, `src/ui/App.tsx` (`applyBuyOrEquipTheme`, `applyBuyOrEquipSkin`, `applyBuyAbility`)
  - `android/app/src/main/java/com/kuboclash/game/KuboBillingPlugin.java` (`getProducts`, `purchaseProduct`, `finishPurchase`, `restorePurchases`)
  - `server/billingVerifier.ts` (`BillingVerifier`, `verifyReceipt`, `verifyWithGooglePlay`, `persistCloudState`, `tokenOwners`)
- **Cross-References:** [systems-index.md](file:///C:/Users/Furka/.gemini/antigravity/scratch/kuboclash-repo/design/gdd/systems-index.md), [art-bible.md](file:///C:/Users/Furka/.gemini/antigravity/scratch/kuboclash-repo/design/art/art-bible.md), [PHASE0_BALANCE_AUDIT.md](file:///C:/Users/Furka/.gemini/antigravity/scratch/kuboclash-repo/docs/PHASE0_BALANCE_AUDIT.md), [PHASE0_SECURITY_AUDIT.md](file:///C:/Users/Furka/.gemini/antigravity/scratch/kuboclash-repo/docs/PHASE0_SECURITY_AUDIT.md), [ECONOMY.md](file:///C:/Users/Furka/.gemini/antigravity/scratch/kuboclash-repo/docs/ECONOMY.md)

---

## Summary

The **Store, Cosmetic Catalog & IAP Billing** system is KuboClash's central monetization and sink ledger, governing:
1. **The Trophy (`🏆`) Cosmetic & Ability Sink Catalog (`src/systems/themes.ts`, `src/systems/economy.ts`):** **`73,100🏆`** in total cosmetic sinks across **`26` buyable items** (`11` buyable Showcase Themes = **`29,250🏆`**; `15` buyable Block Skins = **`43,850🏆`**; plus free starter `classic-arena` = `0🏆`, Weekly #1 exclusive `golden-empire` = `0🏆`, and starter `classic` skin = `0🏆`), alongside **`3` tactical ability sinks** (`rotate`: `35🏆`, `reroll`: `70🏆`, `bomb`: `100🏆`).
2. **The `18`-SKU Google Play Billing v7+ Storefront (`src/systems/storeBundles.ts`, `src/systems/piggyBank.ts`):** `16` TL Store Bundles (`₺24.99`–`₺199.99`, split across `10` one-time cosmetic+ability+trophy collection packs, `2` repeatable ability packs, and `4` repeatable direct Trophy packs) plus **`KUBO_PASS_GOLD_BUNDLE`** (`id: 'kubo_pass_gold'`, `playProductId: 'com.kuboclash.pass_gold'`, `₺69.99`, `oneTimeOnly: false`) and **`KUBO_PIGGY_BANK_BUNDLE`** (`id: 'kubo_piggy_bank'`, `playProductId: 'com.kuboclash.piggy_bank'`, `₺29.99`, `oneTimeOnly: false`), anchored by a `+150🏆 + 2× Bombs` First Purchase Bonus on `TL_STORE_BUNDLES`.
3. **Two-Phase Server-Verified Billing & Recovery Pipeline (`src/systems/billing.ts`, `src/ui/app/useBillingFlow.ts`, `server/billingVerifier.ts`, `KuboBillingPlugin.java`):** Enforces `purchaseProduct` -> server `POST /api/billing/verify` (RS256 Android Publisher v3 validation in prod, sandbox blocked under `--prod`/`NODE_ENV=production`) -> synchronous `appendProcessedPurchaseToken` + `saveProfile(next)` -> `finishNativePurchase` (`consumeAsync` / `acknowledgePurchase`), paired with native launch and foreground-resume `INAPP` recovery.

This Phase 2 GDD locks current verified code truth while proposing two targeted improvements (`[PROPOSED FOR USER APPROVAL]`):
- **`PROP-07` (Honest Store Presentation & Art Bible Compliance):** Strip all unverified strike-through `originalPriceTRY` fields (`79.99`–`329.99`, `59.99`, `119.99`) and `'%50 İndirim'` / percentage hype badges across `storeBundles.ts` and `piggyBank.ts`, replace purple/indigo gradient accents (`#7c3aed`, `#4f46e5`, `#3730a3`) with Royal Craft Sapphire/Emerald/Gold/Bronze palettes, and present exact item breakdowns, catalog Trophy values, and localized Google Play pricing (`billing.getDisplayPrice`).
- **`PROP-04` Bundle Duplicate Parity & Veteran Prestige Sinks:** Grant **`+25🏆`** (skin) / **`+85🏆`** (theme) duplicate compensation on paid bundles (matching `PROP-05` Kubo Pass parity instead of the current `0🏆` loss at `useBillingFlow.ts:89-94`), introduce Phase 4/5 late-game **Prestige Trophy Sinks** (seasonal Trophy Chests, Avatar Frames, Animated Emblem Tiers) for post-Day-240 veterans who saturate the `73,100🏆` catalog, and resolve all open Phase 0 billing security findings (`SEC-P1-01`, `SEC-P1-02`, `SEC-P1-03`, `SEC-P1-04`, `SEC-P1-05`, `SEC-P1-06`, `SEC-P2-01`) before scale.

> **Governance Note (Play Console Pricing):** Per Studio Master Prompt §1.6, **no Google Play Console SKU price (`priceTRY`), SKU identifier (`playProductId`), or regional pricing tier may be changed without explicit user approval.**

---

## Overview

### Role in KuboClash's Economy & Progression Loop
The Store serves a dual structural purpose:
1. **Primary Long-Term Trophy Drain (`73,100🏆` Catalog + Infinite Ability Consumables):** Every Trophy faucet in KuboClash (Classic runs, `gold_cup` Fever cubes, Adventure levels & Star Chests, 1v1 VS payouts, Daily Quests & Streak, Daily Tournament, Live Events, Lucky Wheel, Club Chest, and Kubo Pass) flows toward unlocking the `11` Showcase Themes (`29,250🏆`) and `15` Block Skins (`43,850🏆`), with `rotate` (`35🏆`), `reroll` (`70🏆`), and `bomb` (`100🏆`) acting as ongoing tactical sinks. Excluding the `4` cosmetics inside Kubo Pass Gold (`crystal` `650`, `emerald` `1,700`, `gold` `3,800`, `aurora-forge` `3,800` = `9,950🏆`), F2P players face **`63,150🏆`** of store-exclusive cosmetic sinks.
2. **Non-Pay-to-Win Real-Money Storefront (`Pillar 4` & `Pillar 3`):** All `18` SKUs sell **cosmetics**, **Solo/Adventure tactical consumables**, or **Trophies** (`pack_trophies_*`, `KUBO_PIGGY_BANK_BUNDLE`, `KUBO_PASS_GOLD_BUNDLE`). Because Active Abilities are disabled in 1v1 VS (`allowSpecials = false`, `strictSeeded = true`), spending real money never grants competitive stat or move-generation advantages in ranked PvP.

### Storefront Architecture (`ShopScreen.tsx` & `BundleInspectorModal.tsx`)
The Shop UI organizes into four tabs (`ShopTab = 'bundles' | 'themes' | 'skins' | 'abilities'`):
- **`bundles` (`Paketler`):** Displays the `FIRST_PURCHASE_BONUS` banner (`+150🏆` & `+2 Bomba`, visible while `purchasedBundles.length === 0`), optional `daily_trophies` Rewarded Ad button, category pills (`all` `16`, `collections` `10`, `trophies` `6`), a daily UTC+3 Flash Deal spotlight card (`getDailyFlashDealBundle`), and a Google Play safety/Restore Purchases footer (`onRestorePurchases`). Tapping any bundle opens `BundleInspectorModal` with live `"Dene"` theme test-drive and `"Gör"` block-skin audio/board preview.
- **`themes` (`Temalar`):** Displays the `13` Showcase Themes (`getShowcaseThemes(true)` — `2` Premium 3D FX + `8` Curated `.webp` + `3` Reserve `.webp`, hiding the `7` retired `.svg` themes) with `all` / `owned` / `locked` filters, lock-chain overlays, live playable `"Dene"` test-drive (`screen = 'theme_trial'`), and Trophy purchase / equip CTAs.
- **`skins` (`Bloklar`):** Displays all `16` `BLOCK_SKINS` with 3-piece mini previews (`SAMPLE_PIECES`), per-skin placement SFX badge (`SKIN_PLACEMENT_SFX`), `"Sesi Dene"` audio test button, and Trophy purchase / equip CTAs.
- **`abilities` (`Yetenekler`):** Displays a `free_ability` Rewarded Ad card alongside the `3` `ABILITY_CATALOG` cards (`rotate`, `reroll`, `bomb`) with live inventory stock counts.

---

## Player Fantasy

Designed under **Pillar 2 (*Tactile 2D Craft*)** and **Pillar 4 (*2-Minute Respect & Honest Economy*)**, anchored to Self-Determination Theory (**Autonomy**, **Competence**, **Relatedness**):
- **Tactile Collector's Vault:** Players browse a clean, Royal Sapphire & Slate-Stone gallery where every arena backdrop and ceramic/crystal/forged-steel block set can be **test-driven on a real `8×8` board** (`theme_trial`) or **auditioned for its acoustic placement chime** (`playPlace(skinId)`) before spending a single Trophy or lira.
- **Zero-Trickery Trust (`Pillar 4`):** Players inspect exact bundle contents inside `BundleInspectorModal` at their own pace without countdown timers, fake `"%50 İndirim"` anchors, or coercive paywalls—supported by deterministic `oneTimeOnly` purchase protection and one-tap `"Satın Alımları Geri Yükle"` recovery.
- **Earned & Celebrated Milestones:** Unlocking a signature board like `Zümrüt Saray` or `Aurora Demirhanesi` feels like permanently upgrading the player's personal tabletop arena, rewarded visibly on `HomeScreen` and in `PlayArena`.

---

## Detailed Rules

### 1. Trophy Store Cosmetic & Ability Catalog (`src/systems/themes.ts`, `src/systems/economy.ts`)

#### 1.1 Showcase Themes (`GAME_THEMES` — `13` Showcase + `7` Retired Legacy SVG)
- **Buyable Showcase Count:** **`11`** themes totaling **`29,250🏆`** (`16,350🏆` Curated + `5,900🏆` Reserve + `7,000🏆` 3D FX).
- **Non-Buyable Showcase Themes (`2`):** `classic-arena` (`0🏆`, unlocked at profile creation) and `golden-empire` (`0🏆`, `exclusiveReward: 'weekly_first'`, awarded exclusively via `settleWeeklyPeriod` for finishing Weekly #1).
- **Legacy Retired SVG Themes (`7`):** `sakura-shrine` (`1,250`), `bamboo-zen` (`1,950`), `pirate-cove` (`3,400`), `pharaoh-tomb` (`4,100`), `viking-fjord` (`4,750`), `moonlit-witch` (`5,600`), `galactic-core` (`6,800`) remain defined in `GAME_THEMES` for backward data compatibility, are excluded from `getShowcaseThemes(true)`, and transparently map to curated `.webp` equivalents via `THEME_MIGRATION_MAP` / `resolveCuratedThemeId` (`src/design/tokens.ts:573-600`).

| # | Theme ID | Turkish Name | Tier Group (`tokens.ts`) | Badge | Price (`🏆`) | Also In Paid Bundle / Pass |
|---:|---|---|---|---|---:|---|
| 1 | `classic-arena` | Kraliyet Arenası | `CURATED_THEME_IDS` | `Başlangıç` | `0` | Starter default |
| 2 | `glacier-peak` | Buzul Zirvesi | `CURATED_THEME_IDS` | `Normal` | `750` | `bundle_ice_fire`, `bundle_ancient_nord` |
| 3 | `crafted-wood` | Ahşap Atölye | `CURATED_THEME_IDS` | `Normal` | `1,100` | `bundle_starter_champ`, `bundle_candy_wood` |
| 4 | `desert-mirage` | Altın Vaha | `RESERVE_PAINTED_THEME_IDS` | `Normal` | `1,500` | `bundle_zen_oasis`, `bundle_ancient_nord` |
| 5 | `volcanic-core` | Volkanik Krater | `RESERVE_PAINTED_THEME_IDS` | `Destansı` | `1,800` | `bundle_ice_fire`, `bundle_cyber_pirate` |
| 6 | `ocean-reef` | Derin Mercan | `CURATED_THEME_IDS` | `Destansı` | `2,500` | `bundle_zen_oasis` |
| 7 | `cyber-tokyo` | Siber Gökdelen | `RESERVE_PAINTED_THEME_IDS` | `Destansı` | `2,600` | `bundle_cyber_pirate` |
| 8 | `candy-kingdom` | Şeker Kalesi | `CURATED_THEME_IDS` | `Destansı` | `2,900` | `bundle_candy_wood` |
| 9 | `royal-observatory` | Kraliyet Rasathanesi | `PREMIUM_FX_THEME_IDS` | `3D Efektli` | `3,200` | `bundle_royal_observatory`, `bundle_cosmic_mega` |
| 10 | `emerald-palace` | Zümrüt Saray | `CURATED_THEME_IDS` | `Zorlu` | `3,600` | `bundle_imperial_collection` |
| 11 | `aurora-forge` | Aurora Demirhanesi | `PREMIUM_FX_THEME_IDS` | `3D Efektli` | `3,800` | `bundle_aurora_forge`, `bundle_cosmic_mega`, **Kubo Pass Gold T20** |
| 12 | `sky-citadel` | Gökyüzü Tapınağı | `CURATED_THEME_IDS` | `Efsanevi` | `5,500` | `bundle_imperial_collection` |
| 13 | `golden-empire` | Altın İmparatorluk | `CURATED_THEME_IDS` | `Haftalık 1. Ödülü` | `0` *(Exclusive)* | Weekly #1 (`settleWeeklyPeriod`) only |
| — | **Total Buyable Themes** | **`11` Buyable / `13` Showcase** | — | — | **`29,250🏆`** | (`25,450🏆` excl. Pass Gold `aurora-forge`) |

#### 1.2 Block Skins (`BLOCK_SKINS` — `16` Total, `15` Buyable)
- **Buyable Block Skin Count:** **`15`** skins totaling **`43,850🏆`** (`classic` = `0🏆` starter default).

| # | Skin ID | Turkish Name | Price (`🏆`) | Also In Paid Bundle / Pass |
|---:|---|---|---:|---|
| 1 | `classic` | Parlak Küpler | `0` | Starter default |
| 2 | `crystal` | Buz Kristali | `650` | `bundle_starter_champ`, **Kubo Pass Gold T5** |
| 3 | `candy` | Jöle Şekerleme | `750` | `bundle_candy_wood` |
| 4 | `pixel` | Arcade Piksel | `950` | Trophy Store exclusive |
| 5 | `wood` | Oyma Ceviz | `1,150` | `bundle_candy_wood` |
| 6 | `emerald` | Zümrüt Mücevher | `1,700` | `bundle_imperial_collection`, **Kubo Pass Gold T10** |
| 7 | `cyber` | Siber Devre | `1,850` | `bundle_cyber_pirate` |
| 8 | `magma` | Magma Kor | `2,400` | `bundle_ice_fire` |
| 9 | `sakura` | Porselen Çiçek | `2,500` | `bundle_zen_oasis` |
| 10 | `pearl` | Deniz İncisi | `3,300` | `bundle_zen_oasis` |
| 11 | `starlight` | Yıldız Safiri | `3,400` | `bundle_royal_observatory` |
| 12 | `gold` | Kraliyet Altını | `3,800` | `bundle_imperial_collection`, **Kubo Pass Gold T15** |
| 13 | `titanium` | Fırtına Çeliği | `3,900` | `bundle_aurora_forge` |
| 14 | `amber` | Kehribar Reçine | `4,500` | `bundle_ancient_nord` |
| 15 | `galaxy` | Kozmik Nebula | `5,800` | `bundle_cosmic_mega` |
| 16 | `obsidian` | Kara Rün Taşı | `7,200` | `bundle_cosmic_mega` |
| — | **Total Buyable Skins** | **`15` Buyable / `16` Total** | **`43,850🏆`** | (`37,700🏆` excl. Pass Gold `6,150🏆`) |

- **Combined Trophy Store Cosmetic Catalog (`auditCatalog`):** `29,250🏆 + 43,850🏆 =` **`73,100🏆`** across **`26` buyable items** (`63,150🏆` excluding the `4` Kubo Pass Gold cosmetics totaling `9,950🏆`).

#### 1.3 Tactical Ability Consumables (`ABILITY_CATALOG` — `src/systems/economy.ts:34-56`)

| Ability ID | Turkish Name | Price (`🏆`) | Starter Grant | Purchase Handler |
|---|---|---:|---:|---|
| `rotate` | Döndür (90°) | **`35🏆`** | `2` | `applyBuyAbility` (`App.tsx:257-282`) |
| `reroll` | Parça Yenile | **`70🏆`** | `1` | `applyBuyAbility` (`App.tsx:257-282`) |
| `bomb` | 3×3 Bomba | **`100🏆`** | `1` | `applyBuyAbility` (`App.tsx:257-282`) |

- **Direct Trophy Purchase Rules (`App.tsx:187-282`):**
  - Purchasing an unowned, non-exclusive theme (`applyBuyOrEquipTheme`) deducts `item.price` from `trophies`, appends `themeId` to `unlockedThemes`, and equips `activeTheme = themeId` immediately.
  - Purchasing an unowned block skin (`applyBuyOrEquipSkin`) deducts `item.price` from `trophies`, appends `skinId` to `unlockedBlockSkins`, and equips `activeBlockSkin = skinId` immediately.
  - Purchasing an ability (`applyBuyAbility`) deducts `item.price` from `trophies` and increments `abilities[ability] += 1`. No stock cap is enforced on abilities.

---

### 2. Complete `18`-SKU Google Play IAP Catalog (`src/systems/storeBundles.ts`, `src/systems/piggyBank.ts`)

All `18` Google Play In-App Products (`BillingClient.ProductType.INAPP`, Billing v7+) are registered in `STORE_BUNDLE_BY_SKU` (`server/billingVerifier.ts:69-74`):

| # | `bundle.id` | `playProductId` (Google Play SKU) | Turkish Name | `priceTRY` | `oneTimeOnly` | Exact Contents (`themes`, `skins`, `abilities`, `trophies`) | Store-Equiv. Value (`🏆`) | `🏆/₺` | Current Code Anchor (`originalPriceTRY` / `badge` / Gradient) |
|---:|---|---|---|---:|:---:|---|---:|---:|---|
| 1 | `bundle_starter_champ` | `com.kuboclash.bundle_starter_champ` | Başlangıç Şampiyon Paketi | `₺39.99` | `true` | Theme: `crafted-wood` (`1,100`); Skin: `crystal` (`650`); `5×` each (`rotate/reroll/bomb` = `1,025`); `+250🏆` | `3,025🏆` | `75.6` | `orig: 79.99`, `'%50 İndirim'`, green-blue |
| 2 | `bundle_ice_fire` | `com.kuboclash.bundle_ice_fire` | Buz & Volkan Düello Paketi | `₺74.99` | `true` | Themes: `glacier-peak`, `volcanic-core` (`2,550`); Skin: `magma` (`2,400`); `8×` each (`1,640`); `+450🏆` | `7,040🏆` | `93.9` | `orig: 139.99`, `'En Popüler'`, blue-orange |
| 3 | `bundle_imperial_collection` | `com.kuboclash.bundle_imperial_collection` | Saray & Gökyüzü Koleksiyonu | `₺119.99` | `true` | Themes: `emerald-palace`, `sky-citadel` (`9,100`); Skins: `emerald`, `gold` (`5,500`); `13×` each (`2,665`); `+850🏆` | `18,115🏆` | `151.0` | `orig: 219.99`, `'Efsane Değer'`, **`#7c3aed` purple** |
| 4 | `bundle_ability_boost` | `com.kuboclash.bundle_ability_boost` | Bölüm Ustası Yetenek Paketi | `₺29.99` | `false` | `8×` `rotate`, `8×` `reroll`, `8×` `bomb` (`1,640`); `+120🏆` | `1,760🏆` | `58.7` | No `orig`, `'Tekrar Alınabilir'`, **`#4f46e5` purple-indigo** |
| 5 | `pack_trophies_small` | `com.kuboclash.pack_trophies_small` | Kupa Kesesi | `₺24.99` | `false` | `+400🏆` | `400🏆` | `16.0` | No `orig`, no `badge`, gold-orange |
| 6 | `pack_trophies_chest` | `com.kuboclash.pack_trophies_chest` | Şampiyon Kupa Sandığı | `₺59.99` | `false` | `+1,100🏆` | `1,100🏆` | `18.3` | No `orig`, `'+%30 Bonus'`, gold-amber |
| 7 | `bundle_candy_wood` | `com.kuboclash.bundle_candy_wood` | Şeker & Ahşap Koleksiyonu | `₺49.99` | `true` | Themes: `candy-kingdom`, `crafted-wood` (`4,000`); Skins: `candy`, `wood` (`1,900`); `8×` each (`1,640`); `+350🏆` | `7,890🏆` | `157.8` | `orig: 99.99`, `'%50 İndirim'`, pink-rose |
| 8 | `bundle_zen_oasis` | `com.kuboclash.bundle_zen_oasis` | Mercan & Vaha Hazinesi | `₺64.99` | `true` | Themes: `ocean-reef`, `desert-mirage` (`4,000`); Skins: `sakura`, `pearl` (`5,800`); `10×` each (`2,050`); `+500🏆` | `12,350🏆` | `190.0` | `orig: 119.99`, `'Özel Set'`, teal-amber |
| 9 | `bundle_cyber_pirate` | `com.kuboclash.bundle_cyber_pirate` | Siber & Volkan Paketi | `₺89.99` | `true` | Themes: `cyber-tokyo`, `volcanic-core` (`4,400`); Skin: `cyber` (`1,850`); `13×` each (`2,665`); `+750🏆` | `9,665🏆` | `107.4` | `orig: 169.99`, `'Çok Satan'`, sky-slate |
| 10 | `bundle_ancient_nord` | `com.kuboclash.bundle_ancient_nord` | Çöl & Buzul Efsanesi | `₺109.99` | `true` | Themes: `desert-mirage`, `glacier-peak` (`2,250`); Skin: `amber` (`4,500`); `16×` each (`3,280`); `+1,000🏆` | `11,030🏆` | `100.3` | `orig: 199.99`, `'Zorlu Değer'`, amber-emerald |
| 11 | `bundle_cosmic_mega` | `com.kuboclash.bundle_cosmic_mega` | Kozmik Rasathane VIP | `₺169.99` | `true` | Themes: `royal-observatory`, `aurora-forge` (`7,000`); Skins: `galaxy`, `obsidian` (`13,000`); `20×` each (`4,100`); `+2,000🏆` | `26,100🏆` | `153.5` | `orig: 329.99`, `'Mega VIP'`, **`#7c3aed` purple** |
| 12 | `pack_ability_pro` | `com.kuboclash.pack_ability_pro` | Usta Cephanelik Paketi | `₺54.99` | `false` | `20×` `rotate`, `20×` `reroll`, `20×` `bomb` (`4,100`); `+300🏆` | `4,400🏆` | `80.0` | No `orig`, `'Tekrar Alınabilir'`, sky-indigo (`#3730a3`) |
| 13 | `pack_trophies_royal` | `com.kuboclash.pack_trophies_royal` | Kraliyet Hazine Sandığı | `₺129.99` | `false` | `+2,800🏆` | `2,800🏆` | `21.5` | No `orig`, `'+%40 Bonus'`, amber-brown |
| 14 | `pack_trophies_emperor` | `com.kuboclash.pack_trophies_emperor` | İmparatorun Büyük Kasası | `₺199.99` | `false` | `+5,200🏆` | `5,200🏆` | `26.0` | No `orig`, `'+%55 Bonus'`, gold-crimson |
| 15 | `bundle_royal_observatory` | `com.kuboclash.bundle_royal_observatory` | Kraliyet Rasathanesi 3D Seti | `₺84.99` | `true` | Theme: `royal-observatory` (`3,200`); Skin: `starlight` (`3,400`); `10×` each (`2,050`); `+600🏆` | `9,250🏆` | `108.8` | `orig: 159.99`, `'Yeni 3D Efektli'`, royal-gold |
| 16 | `bundle_aurora_forge` | `com.kuboclash.bundle_aurora_forge` | Aurora Demirhanesi 3D Seti | `₺94.99` | `true` | Theme: `aurora-forge` (`3,800`); Skin: `titanium` (`3,900`); `13×` each (`2,665`); `+750🏆` | `11,115🏆` | `117.0` | `orig: 179.99`, `'Özel Sesli 3D'`, emerald-orange |
| 17 | `kubo_pass_gold` | `com.kuboclash.pass_gold` | Kubo Pass • Altın Yol | `₺69.99` | `false` | Unlocks 20-tier Gold Track (`11,574🏆` S1 catalog value) + `+50🏆` instant | `11,624🏆` *(S1)* | `166.1` | `orig: 119.99`, `'Sezon Bileti'`, gold-amber |
| 18 | `kubo_piggy_bank` | `com.kuboclash.piggy_bank` | Altın Kumbara Kırma | `₺29.99` | `false` | Dynamic `breakPiggyBank` payout `[250, 600]🏆` (`contents.trophies: 0`) | `250–600🏆` | `8.3–20.0` | `orig: 59.99`, `'2× Değer'`, gold-amber |

### 3. First Purchase Bonus, Daily Flash Deal & Duplicate Cosmetic Handling
1. **First Purchase Bonus (`FIRST_PURCHASE_BONUS` — `storeBundles.ts:329-332`, `useBillingFlow.ts:96-98, 402`):**
   - Grants **`+150🏆`** + **`+2× Bombs`** (`200🏆` ability value = `350🏆` total bonus) on the player's **first** `TL_STORE_BUNDLES` purchase (`grantFirstBonus === true && prev.purchasedBundles.length === 0`).
   - **Excluded** from `KUBO_PASS_GOLD_BUNDLE` (`handlePurchaseKuboPassGoldIap`) and `KUBO_PIGGY_BANK_BUNDLE` (`handleBreakPiggyBank`), and never granted during `deliverRestoredPurchases` (`grantFirstBonus = false`).
2. **Daily Flash Deal Rotation (`getDailyFlashDealBundle` — `storeBundles.ts:352-368`):**
   - Anchored to Turkey Time (`UTC+3`). Always spotlights `bundle_starter_champ` until purchased; afterward selects deterministically from unpurchased `oneTimeOnly` bundles + repeatable packs via `daySeed % pool.length`.
3. **Duplicate Bundle Cosmetic Gap (Current Code Truth — `useBillingFlow.ts:89-94`):**
   - `applyBundleEntitlement` currently deduplicates `unlockedThemes` and `unlockedBlockSkins` via `Set`, granting **`0🏆` compensation** when a player buys a bundle (e.g., `bundle_imperial_collection` or `bundle_cosmic_mega`) containing a theme or skin they already unlocked via Trophy Store, Kubo Pass, or an earlier bundle (e.g., `crafted-wood` appears in both `bundle_starter_champ` and `bundle_candy_wood`).

### 4. Two-Phase Billing, Server Verification & Native Recovery Order (`billing.ts`, `useBillingFlow.ts`, `KuboBillingPlugin.java`, `server/billingVerifier.ts`)
Phase 1 implemented strict ordering across every IAP purchase and restore path:
1. **Localized Price Query (`BillingService.initialize`):** Queries `KuboBilling.getProducts` (`ProductType.INAPP`) for Play Console localized pricing; falls back to `formatTRY(bundle.priceTRY)` if unavailable.
2. **Purchase -> Verify -> Persist -> Consume/Acknowledge Sequence:**
   - **Step A (Native Checkout):** `billing.purchaseBundle` calls `KuboBilling.purchaseProduct({ productId, consumable: !bundle.oneTimeOnly })`. `KuboBillingPlugin.resolvePendingPurchase` returns `{ productId, orderId, purchaseToken, purchaseState, acknowledged }` **without** calling `consumeAsync` or `acknowledgePurchase`.
   - **Step B (Server Verification):** `billing.verifyReceiptWithServer` posts `{ playerId, receipt, restoreCheck }` with `X-Kubo-Session` (`15m` HMAC-SHA256 token bound to `deviceSecret`) to `POST /api/billing/verify` (`8,000ms` timeout; `EndpointRateLimiter`: `20/min` IP, `10/min` player).
     - **Production Sandbox Lock (`server/billingVerifier.ts:792-799`):** Whenever `isProd` (`--prod` or `NODE_ENV === 'production'`), any `mode !== 'google_play'` (including empty `mode`) is rejected with HTTP `403`. Missing `GOOGLE_PLAY_SERVICE_ACCOUNT_JSON` fails closed with `503`.
     - **Android Publisher v3 Check (`server/billingVerifier.ts:693-765`):** Signs RS256 OAuth2 JWT (`https://www.googleapis.com/auth/androidpublisher`), validates `purchaseState === 0`, rejects consumables already marked `consumptionState === 1`, and validates `googleOrderId === expectedOrderId`.
     - **Idempotency & Cloud Persistence:** Tracks `orderIds`, `purchaseTokens`, and `tokenOwners` in `inFlightKeys`, hydrates/writes Upstash Cloud KV (`billing_token:order:*`, `billing_token:token:*`, `kuboclash:billing_tokens:v1`), rejects non-restore replays with `409`, and caps consumable `restoreCheck: true` delivery to once via `restoreDelivered: true`.
   - **Step C (Synchronous Local Grant):** Only after `verification.verified === true`, `useBillingFlow` checks `!hasProcessedPurchaseToken(prev, tokenKey)`, applies the grant, appends `tokenKey` via `appendProcessedPurchaseToken` (client cap `MAX_PROCESSED_PURCHASE_TOKENS = 100`), calls `saveProfile(next)` synchronously, updates `profileRef.current`, and calls `setProfile(next)`.
   - **Step D (Native Finish):** Only **after** synchronous save does `useBillingFlow` await `finishNativePurchase(result.receipt, !bundle.oneTimeOnly)`, invoking `consumeAsync` (consumables) or `acknowledgePurchase` (non-consumables).
3. **Startup & Foreground Resume Recovery (`useBillingFlow.ts:126-296`):**
   - On native mount and `@capacitor/app` `appStateChange` (`isActive === true`, `5,000ms` cooldown, `recoveryInFlightRef` guard), queries `INAPP` purchases across all `18` SKUs (`[...TL_STORE_BUNDLES, KUBO_PIGGY_BANK_BUNDLE, KUBO_PASS_GOLD_BUNDLE]`).
   - Splits `PURCHASED` entries into `oneTimeOnly` (`restoredOneTimeReceipts`, `unacknowledgedOneTime` where `acknowledged === false`) and `pendingConsumables` (deduplicated by `purchaseToken`), verifies each via `/api/billing/verify` (`restoreCheck: true`), grants once, and finishes consumption/acknowledgement.
4. **Open Phase 0 Security Findings (`docs/PHASE0_SECURITY_AUDIT.md`):**
   - **`SEC-P1-01` (Reinstall `playerId` Lockout):** `android:allowBackup="false"` (`AndroidManifest.xml#L5`) and `clearAllSavedProgress()` wipe `playerId`, generating a new `KC-XXXXXX` ID. `BillingVerifier` rejects `restoreCheck: true` with `409` when `storedOwner !== cleanPlayerId` (`server/billingVerifier.ts:925-938`), locking legitimate buyers out of restores after reinstall until Play account binding (`SEC-P1-03`: `setObfuscatedAccountId`) and `oneTimeOnly` ownership transfer are implemented.
   - **`SEC-P1-02` (`PENDING -> PURCHASED` Foreground Drop, Recovery Race & `ITEM_ALREADY_OWNED`):** `KuboBillingPlugin.onPurchasesUpdated` clears `pendingPurchaseCall` on `PENDING`, dropping foreground `PENDING -> PURCHASED` completions until background/resume or manual Restore; `runPendingPurchaseRecovery` does not check/set `billingBusy` or retry on `online` reconnect; unconsumed consumables hit `ITEM_ALREADY_OWNED` (`KuboBillingPlugin.java:272-275`) and reject instead of invoking recovery/consume.
   - **`SEC-P1-04` (`setProfile(next)` State Overwrite Race):** `useBillingFlow.ts:121-123, 199-201, 215-217, 323-325, 366-368` passes a captured object `next` rather than a functional updater `setProfile(prev => ...)`, risking concurrent WS/gameplay state races via `App.tsx:668` auto-save; UI also displays reward modals even when duplicate token checks skipped granting.
   - **`SEC-P1-05` (`purchaseType === 0` Tester Receipts):** `verifyWithGooglePlay` (`server/billingVerifier.ts:725-756`) does not reject `data.purchaseType === 0` (Google Play license-tester purchases) in `isProd`.
   - **`SEC-P1-06` (Upstash Monolithic Snapshot Race):** `persistCloudState` (`server/billingVerifier.ts:242-250`) overwrites the entire `kuboclash:billing_tokens:v1` JSON object on every verification instead of atomic per-token Redis `SET ... NX` locks/records.
   - **`SEC-P2-01` (Prod Web `'sandbox'` Label & Plaintext Receipt Storage):** `BillingService.getMode()` (`src/systems/billing.ts:188-193`) returns `'sandbox'` on production web browsers (causing `ShopScreen.tsx:611` to display `"Test Mağazası"` even though `purchaseBundle` blocks checkout), and `saveStoredReceipt` still writes Play tokens to plaintext `localStorage['kuboclash_billing_receipts_v1']`.
   - *(Note also `SEC-P0-03`: client `kuboclash_profile_v1` remains unsigned plaintext `localStorage` until Phase 3/5 server-authoritative wallet migration.)*

---

### 5. Phase 2 Proposed Changes (`[PROPOSED FOR USER APPROVAL]`)

> **Approval Gate:** All items below modify Current Code Truth and require explicit user sign-off before Phase 3/5 implementation. **No SKU `priceTRY` or `playProductId` changes are proposed without explicit user instruction.**

1. **`[PROPOSED FOR USER APPROVAL]` `PROP-07` — Honest Store Presentation & Royal Craft Palette Cleanup (`storeBundles.ts`, `piggyBank.ts`, `ShopScreen.tsx`, `BundleInspectorModal.tsx`):**
   - **Remove Unverified Anchors & Hype Badges:** Remove `originalPriceTRY` (`79.99`, `99.99`, `119.99`, `139.99`, `159.99`, `169.99`, `179.99`, `199.99`, `219.99`, `329.99`, `59.99`) and misleading `'%50 İndirim'` / `'2× Değer'` / `'Mega VIP'` / `'Efsane Değer'` hype badges from all `18` SKUs (plus delete dead `getBundleSavingsPct` / `getBundleSavingsTRY` helpers). For direct Trophy packs (`pack_trophies_chest`, `pack_trophies_royal`, `pack_trophies_emperor`), replace `'+%30/+%40/+%55 Bonus'` with transparent **`🏆/₺` efficiency labels** anchored to the base `pack_trophies_small` rate (`16.0🏆/₺` -> `18.3🏆/₺`, `21.5🏆/₺`, `26.0🏆/₺`).
   - **Royal Craft Palette Enforcement:** Eliminate all purple/indigo gradients in `storeBundles.ts`:
     - `bundle_imperial_collection` (`L76`): `#059669 -> #7c3aed` -> **Emerald-Gold** (`linear-gradient(135deg, #047857 0%, #f59e0b 100%)`).
     - `bundle_ability_boost` (`L94`): `#2563eb -> #4f46e5` -> **Royal Sapphire** (`linear-gradient(135deg, #3b82f6 0%, #1d4ed8 100%)`).
     - `bundle_cosmic_mega` (`L213`): `#7c3aed -> #1e1b4b` -> **Midnight Cobalt-Gold** (`linear-gradient(135deg, #1e3a8a 0%, #091436 100%)`).
     - `pack_ability_pro` (`L231`): `#0284c7 -> #3730a3` -> **Deep Sapphire-Sky** (`linear-gradient(135deg, #0284c7 0%, #1e3a8a 100%)`).
   - **Transparent Card & Inspector Display:** Always surface exact item list (`themes`, `skins`, `abilities`, `trophies`), total catalog Trophy value, and localized `billing.getDisplayPrice(bundle)`. Fix `BillingService.getMode()` (`SEC-P2-01`) so production web reports unavailable/live-only rather than `'sandbox'` (`"Test Mağazası"`).

2. **`[PROPOSED FOR USER APPROVAL]` `PROP-04` Bundle Duplicate Parity & Veteran Prestige Trophy Sinks (`useBillingFlow.ts`, Phase 4/5 Meta):**
   - **Bundle Duplicate Cosmetic Rebate Parity (`useBillingFlow.ts:89-94`):** When a paid `TL_STORE_BUNDLES` purchase includes a theme or skin already present in `prev.unlockedThemes` or `prev.unlockedBlockSkins`, grant fair duplicate compensation matching `PROP-05` Kubo Pass rebates: **`+85🏆` per duplicate theme** and **`+25🏆` per duplicate block skin** (and display the converted bonus clearly inside `RewardRevealModal` and `BundleInspectorModal` when owned items overlap).
   - **Phase 4/5 Late-Game Veteran Prestige Trophy Sinks:** In `task-4544` 365-day simulation (`economySim.ts`), `Pass + Piggy Spender` saturates the `73,100🏆` catalog by **Day `104`** (and `Core F2P` saturates by **Day `135`**; **Day `240–280`** under `PROP-04` daily faucet rebalancing), after which veteran players accumulate `100,000+🏆` with no remaining cosmetic sinks. To absorb post-Day-240 veteran liquidity without creating pay-to-win power creep, Phase 4/5 adds **3 repeatable/tiered Prestige Trophy Sinks**:
     1. **Seasonal Prestige Trophy Chests (`750🏆`–`1,500🏆`):** Repeatable cosmetic/emblem/potion chests rotating per monthly season (using `getVsSeasonId()`).
     2. **Profile Avatar Frames (`1,500🏆`–`6,000🏆`):** Multi-tier Royal Craft bronze/silver/gold/sapphire portrait bezels shown on `HomeScreen`, VS radar, and Leaderboards.
     3. **Animated Emblem / Crown Tiers (`2,500🏆`–`10,000🏆`):** Trophy-upgradable animated crest tiers layered onto `ProfileModal` and `equippedCrown`.

---

## Formulas

### Formula 1: Cosmetic Catalog Valuation & Store-Equivalent Bundle Value

**Named Expressions:**
$$V_{\text{catalog}} = \sum_{t \in \mathcal{T}_{\text{buy}}} P_{\text{theme}}(t) + \sum_{s \in \mathcal{S}_{\text{buy}}} P_{\text{skin}}(s) = 29{,}250 + 43{,}850 = \mathbf{73{,}100\text{🏆}}$$

$$V_{\text{bundle}}(B) = T_{\text{direct}}(B) + \sum_{t \in B.\text{themes}} P_{\text{theme}}(t) + \sum_{s \in B.\text{skins}} P_{\text{skin}}(s) + \sum_{a \in \{\text{rotate}, \text{reroll}, \text{bomb}\}} q_a(B) \cdot P_{\text{ab}}(a)$$

$$E_{\text{TL}}(B) = \frac{V_{\text{bundle}}(B)}{\text{priceTRY}(B)}$$

| Symbol | Type | Domain / Value | Meaning |
|---|---|---|---|
| $\mathcal{T}_{\text{buy}}$ | set | `11` Showcase Themes | `getShowcaseThemes(true)` with `price > 0 && !exclusiveReward` |
| $\mathcal{S}_{\text{buy}}$ | set | `15` Block Skins | `BLOCK_SKINS` with `price > 0` |
| $P_{\text{ab}}(a)$ | int | `{35, 70, 100}` | `ABILITY_CATALOG` price (`rotate = 35`, `reroll = 70`, `bomb = 100`) |
| $V_{\text{bundle}}(B)$ | int | `[400, 26100]` | Total catalog-equivalent Trophy value of bundle $B$ |
| $E_{\text{TL}}(B)$ | float | `[16.01, 190.03]` (`TL_STORE_BUNDLES`) | Store-equivalent Trophy efficiency per Turkish Lira (`🏆/₺`) |

**Worked Examples:**
- **`pack_trophies_emperor` (`₺199.99`, `+5,200🏆`):** $E_{\text{TL}} = 5{,}200 / 199.99 = \mathbf{26.00\text{🏆/₺}}$ (vs `pack_trophies_small` baseline $400 / 24.99 = \mathbf{16.01\text{🏆/₺}}$ — a true `+62.4%` liquid efficiency gain without fake anchor pricing).
- **`bundle_starter_champ` (`₺39.99`, `crafted-wood` `1,100` + `crystal` `650` + `5×` each ability `1,025` + `250🏆`):**
  - Base value $= 250 + 1{,}100 + 650 + 5(35 + 70 + 100) = \mathbf{3{,}025\text{🏆}}$ ($E_{\text{TL}} = \mathbf{75.64\text{🏆/₺}}$).
  - With `FIRST_PURCHASE_BONUS` (`+150🏆` + `2` Bombs = `+350🏆`): $3{,}025 + 350 = \mathbf{3{,}375\text{🏆}}$ ($E_{\text{TL}} = \mathbf{84.40\text{🏆/₺}}$).

---

### Formula 2: Bundle Entitlement & `PROP-04` Duplicate Rebate Settlement (`useBillingFlow.ts`)

**Named Expressions:**
Let $\Delta_{\text{dup\_theme}}(B, \mathcal{U}_T) = \left|\{t \in B.\text{themes} \mid t \in \mathcal{U}_T\}\right|$ and $\Delta_{\text{dup\_skin}}(B, \mathcal{U}_S) = \left|\{s \in B.\text{skins} \mid s \in \mathcal{U}_S\}\right|$.

$$R_{\text{dup}}(B, \mathcal{U}_T, \mathcal{U}_S) = \begin{cases} 0 & \text{(Current Code Truth)} \\ 85 \cdot \Delta_{\text{dup\_theme}} + 25 \cdot \Delta_{\text{dup\_skin}} & \text{([PROPOSED] `PROP-04` / `PROP-05` Parity)} \end{cases}$$

$$T_{\text{grant}} = T_{\text{direct}}(B) + R_{\text{dup}} + \mathbb{I}_{\text{first}} \cdot 150, \qquad q_{\text{bomb\_grant}} = q_{\text{bomb}}(B) + \mathbb{I}_{\text{first}} \cdot 2$$

where $\mathbb{I}_{\text{first}} = \mathbb{I}(\text{grantFirstBonus} = \text{true} \land |\text{purchasedBundles}| = 0 \land B \in \text{TL\_STORE\_BUNDLES})$.

**Worked Example (`PROP-04` Duplicate Parity):**
A player already owns `crafted-wood` (`1,100🏆` from `bundle_starter_champ`) and `candy` skin (`750🏆` from Trophy Store), and purchases `bundle_candy_wood` (`₺49.99`: `candy-kingdom`, `crafted-wood`, `candy`, `wood`, `+350🏆`, `8×` abilities) as their 2nd purchase ($\mathbb{I}_{\text{first}} = 0$):
- **Current Code:** $R_{\text{dup}} = 0 \implies T_{\text{grant}} = \mathbf{350\text{🏆}}$ (`crafted-wood` and `candy` lost silently).
- **Proposed (`PROP-04`):** $\Delta_{\text{dup\_theme}} = 1$, $\Delta_{\text{dup\_skin}} = 1 \implies R_{\text{dup}} = 85(1) + 25(1) = \mathbf{110\text{🏆}} \implies T_{\text{grant}} = 350 + 110 = \mathbf{460\text{🏆}}$ + `candy-kingdom` + `wood` + `8×` all abilities.

---

### Formula 3: Daily Flash Deal Index (`getDailyFlashDealBundle` — `storeBundles.ts:352-368`)

**Named Expressions:**
$$\text{pool}(\mathcal{P}) = \begin{cases} [\text{bundle\_starter\_champ}] & \text{if } \text{bundle\_starter\_champ} \notin \mathcal{P} \\ \text{candidates}(\mathcal{P}) & \text{if } |\text{candidates}(\mathcal{P})| > 0 \\ \text{TL\_STORE\_BUNDLES} & \text{otherwise} \end{cases}$$

$$\text{daySeed}(t_{\text{UTC}}) = Y_{\text{TR}} \cdot 372 + M_{\text{TR}} \cdot 31 + D_{\text{TR}}, \qquad \text{deal} = \text{pool}[\text{daySeed} \bmod |\text{pool}|]$$

where $(Y_{\text{TR}}, M_{\text{TR}}, D_{\text{TR}})$ are the UTC year, 0-based month, and day-of-month of $t_{\text{UTC}} + 10{,}800{,}000\text{ ms}$ (`UTC+3`), and $\text{candidates}(\mathcal{P}) = \{B \in \text{TL\_STORE\_BUNDLES} \mid \neg(B.\text{oneTimeOnly} \land B.\text{id} \in \mathcal{P})\}$.

**Output Range:** Always returns a valid `StoreBundle` from `TL_STORE_BUNDLES` (`[0, 15]`).

**Worked Example:**
On `2026-12-17 18:00 UTC` (`2026-12-17 21:00 UTC+3`, $Y_{\text{TR}}=2026$, $M_{\text{TR}}=11$, $D_{\text{TR}}=17$) for a player who already bought `bundle_starter_champ` (`|\text{pool}| = 15`):
- $\text{daySeed} = 2026 \cdot 372 + 11 \cdot 31 + 17 = 753{,}672 + 341 + 17 = \mathbf{754{,}030}$.
- Index $= 754{,}030 \bmod 15 = \mathbf{10}$ (11th item in `candidates`).

---

## Edge Cases

1. **Duplicate `oneTimeOnly` Purchase Protection (`useBillingFlow.ts:86-88, 390`):**
   - `handlePurchaseBundle` blocks buying any `oneTimeOnly: true` bundle already in `profile.purchasedBundles`. If a late `restorePurchases` delivers an already-owned `oneTimeOnly` receipt, `applyBundleEntitlement` only appends `tokenKey` to `processedPurchaseTokens` without re-granting trophies, cosmetics, or abilities.
2. **Reinstall / Reset `playerId` Restore Lockout (`SEC-P1-01`):**
   - Because `AndroidManifest.xml#L5` disables backups (`allowBackup="false"`) and `clearAllSavedProgress()` wipes `kuboclash_profile_v1`, reinstalling generates a new `KC-XXXXXX` `playerId`. Current `BillingVerifier.verifyReceipt` (`server/billingVerifier.ts:925-938`) rejects `restoreCheck: true` with `409` whenever `storedOwner !== cleanPlayerId`. Phase 3/5 must add `setObfuscatedAccountId` (`SEC-P1-03`) and allow verified Google Play `oneTimeOnly` token restoration across reinstalls while preserving strict single-use `restoreDelivered` locking on consumables.
3. **Foreground `PENDING -> PURCHASED` & `ITEM_ALREADY_OWNED` Recovery (`SEC-P1-02`):**
   - If a Play payment enters `PurchaseState.PENDING` and clears while the app stays open in foreground, `KuboBillingPlugin.onPurchasesUpdated` currently discards the update (`pendingProductId == null`). Similarly, if `finishNativePurchase` fails after grant, tapping Buy on the same consumable hits `ITEM_ALREADY_OWNED`. Phase 3/5 must emit Capacitor `purchasesUpdated` events to `useBillingFlow`, guard `runPendingPurchaseRecovery` with `billingBusy` + `online` listener, and auto-trigger recovery on `ITEM_ALREADY_OWNED`.
4. **React Async State Overwrite & Client `100`-Token Cap (`SEC-P1-04`, `SEC-P0-03`):**
   - `useBillingFlow.ts` currently calls `setProfile(next)` directly instead of functional `setProfile(prev => ...)`, creating a race window with `App.tsx:668` auto-save and WS updates; Phase 3/5 must convert all billing delivery paths to functional updaters and suppress `RewardRevealModal` when `hasProcessedPurchaseToken` skipped granting. Client `processedPurchaseTokens` caps at `100` entries (`economy.ts:138`), making server-side `BillingVerifier` ledger (`orderIds` / `purchaseTokens`) the authoritative replay barrier.
5. **Production License-Tester & Cloud KV Races (`SEC-P1-05`, `SEC-P1-06`):**
   - `verifyWithGooglePlay` must reject `data.purchaseType === 0` in `isProd` unless `ALLOW_PLAY_TEST_PURCHASES=1` is explicitly set for closed QA testing. `persistCloudState` must migrate from whole-snapshot `kuboclash:billing_tokens:v1` overwrites to atomic per-token Redis `SET ... NX` locks/records before horizontal scaling.
6. **Retired SVG Themes & Legacy Theme Normalization (`normalizeThemeId` — `themes.ts:882-887`):**
   - Legacy profiles referencing `'midnight' | 'neon' | 'zen' | 'pastel' | 'royal'` or any of the `7` `RETIRED_SVG_THEME_IDS` (`sakura-shrine`, `bamboo-zen`, etc.) normalize transparently via `LEGACY_THEME_MAP` + `resolveCuratedThemeId` into active `.webp` Showcase Themes (`classic-arena`, `candy-kingdom`, `emerald-palace`, `ocean-reef`, `golden-empire`, `glacier-peak`, `sky-citadel`) without data loss.
7. **Bundle Multi-Source Overlap on `activeTheme` / `activeBlockSkin`:**
   - Buying a Trophy Store item or paid bundle auto-equips the purchased theme/skin (`activeTheme = bundle.contents.themes?.[0] ?? prev.activeTheme`), whereas `applyPassReward` in Kubo Pass unlocks without overriding the player's currently equipped theme/skin.

---

## Dependencies

Per [systems-index.md](file:///C:/Users/Furka/.gemini/antigravity/scratch/kuboclash-repo/design/gdd/systems-index.md):

- **Depends On:** `scoring-and-specials.md`
- **Depended On By:** `kubo-pass.md`, `lucky-wheel.md`, `piggy-bank.md`, `daily-quests-streak.md`, `rewarded-ads.md`

### Dependency Contract Summary

| Direction | System / GDD | Concrete Interface & Shared Contract |
|---|---|---|
| **Upstream (`Depends On`)** | `scoring-and-specials.md` | Provides `ABILITY_CATALOG` (`rotate = 35🏆`, `reroll = 70🏆`, `bomb = 100🏆`) consumed by Store abilities tab, `TL_STORE_BUNDLES` ability packs, and bundle value equivalence; Trophy earnings from Classic/Gold Fever feed the `73,100🏆` Cosmetic Catalog sink. |
| **Downstream (`Depended On By`)** | `kubo-pass.md` | Consumes `KUBO_PASS_GOLD_BUNDLE` (`com.kuboclash.pass_gold`, `₺69.99`), `BillingService` / `BillingVerifier` pipeline, `themes.ts` catalog valuation (`crystal` `650`, `emerald` `1,700`, `gold` `3,800`, `aurora-forge` `3,800`), and `PROP-05`/`PROP-04` duplicate rebate parity (`+25🏆` / `+85🏆`). |
| **Downstream (`Depended On By`)** | `piggy-bank.md` | Consumes `KUBO_PIGGY_BANK_BUNDLE` (`com.kuboclash.piggy_bank`, `₺29.99`), `BillingService` / `BillingVerifier` consumable verification, and `pack_trophies_*` `🏆/₺` efficiency benchmarks (`16.01`–`26.00🏆/₺`). |
| **Downstream (`Depended On By`)** | `lucky-wheel.md` | Anchors `LUCKY_WHEEL_TROPHY_COST = 90🏆` and item EV valuations (`+2` Bombs = `200🏆`, `lucky_charm` = `205🏆` ability equivalent) against `ABILITY_CATALOG` and Store Trophy sink pacing. |
| **Downstream (`Depended On By`)** | `daily-quests-streak.md` | Daily quests/streak abilities and trophies feed directly into the `73,100🏆` Cosmetic Catalog & `PROP-04` Veteran Prestige Trophy Sinks so annual F2P saturation lands at Day `240–280` rather than Day `135`. |
| **Downstream (`Depended On By`)** | `rewarded-ads.md` | Anchors `ShopScreen` `daily_trophies` / `free_ability` rewarded ad placements (`DAILY_REWARDED_AD_LIMIT = 3`) alongside `ABILITY_CATALOG` values (`35` / `70` / `100🏆`) and Store bundles. |

---

## Tuning Knobs

| Knob / Constant | Source File | Current Baseline | Proposed / Safe Range | Economy & Monetization Impact |
|---|---|---|---|---|
| Total Cosmetic Catalog Cost | `src/systems/themes.ts` | `73,100🏆` (`11` themes `29,250` + `15` skins `43,850`) | `70,000 – 85,000🏆` (+ Veteran Sinks) | Sets primary progression runway (~`135d` baseline / `240–280d` under `PROP-04`) |
| `ABILITY_CATALOG` Prices | `src/systems/economy.ts:34-56` | `35` / `70` / `100🏆` | `25–50` / `50–100` / `80–150🏆` | Anchors ongoing gameplay Trophy sink and bundle ability valuation |
| `FIRST_PURCHASE_BONUS` | `src/systems/storeBundles.ts:329-332` | `+150🏆` + `2× Bombs` | `+100..+200🏆`, `2× Bombs` | First-buyer conversion incentive on `TL_STORE_BUNDLES` (excluded from Pass/Piggy) |
| Duplicate Bundle Rebate (`PROP-04`) | `src/ui/app/useBillingFlow.ts:89-94` | `0🏆` (missing) | **`+25🏆` skin / `+85🏆` theme** | Eliminates punishing `0🏆` overlap when buying bundles after Trophy/Pass unlocks |
| `originalPriceTRY` & Hype Badges (`PROP-07`) | `src/systems/storeBundles.ts`, `piggyBank.ts` | `12` SKUs with `originalPriceTRY`, `%` badges | **Removed (`undefined`)** | Enforces Pillar 4 Honest Monetization; replaces with true `🏆/₺` clarity |
| Accent Gradients (`PROP-07`) | `src/systems/storeBundles.ts:76, 94, 213, 231` | `#7c3aed` / `#4f46e5` / `#3730a3` | **Royal Sapphire / Emerald / Gold** | Eliminates Art Bible purple-accent violations across Store cards |
| `priceTRY` & `playProductId` (`18` SKUs) | `storeBundles.ts`, `piggyBank.ts` | `₺24.99`–`₺199.99` (`18` Play SKUs) | **Locked (Requires User Approval)** | Play Console pricing/SKU edits require explicit Creative Director sign-off (§1.6) |
| Veteran Prestige Sinks (`PROP-04` Ph 4/5) | *Phase 4/5 New* | None (`0` post-catalog sink) | `750–10,000🏆` tiered/seasonal | Prevents `100,000+🏆` idle hoarding for post-Day-240 veterans |

---

## Acceptance Criteria

1. **`18`-SKU Registry & Catalog Valuation Integrity:**
   - **GIVEN** `TL_STORE_BUNDLES`, `KUBO_PASS_GOLD_BUNDLE`, `KUBO_PIGGY_BANK_BUNDLE`, `GAME_THEMES`, `BLOCK_SKINS`, and `ABILITY_CATALOG`, **WHEN** auditing counts and prices, **THEN** exactly `18` Google Play SKUs exist in `STORE_BUNDLE_BY_SKU`, `getShowcaseThemes(true)` contains `11` buyable themes totaling `29,250🏆`, `BLOCK_SKINS` contains `15` buyable skins totaling `43,850🏆` (`73,100🏆` combined), and `ABILITY_CATALOG` prices equal `35` / `70` / `100🏆`.
2. **Two-Phase Purchase -> Verify -> Persist -> Consume/Acknowledge Order:**
   - **GIVEN** a native Google Play purchase in `useBillingFlow.ts` and `billing.ts`, **WHEN** `purchaseBundle` executes, **THEN** `POST /api/billing/verify` validates the Play receipt *before* any profile grant, `appendProcessedPurchaseToken` + `saveProfile(next)` commit *before* `finishNativePurchase`, sandbox receipts are rejected with `403` when `isProd === true`, and replaying the same `orderId`/`purchaseToken` without `restoreCheck` returns `409`.
3. **First Purchase Bonus Scope:**
   - **GIVEN** a profile with `purchasedBundles.length === 0`, **WHEN** purchasing any `TL_STORE_BUNDLES` item via `handlePurchaseBundle`, **THEN** `+150🏆` and `+2` Bombs are added once; purchasing `KUBO_PASS_GOLD_BUNDLE` or `KUBO_PIGGY_BANK_BUNDLE` or restoring via `deliverRestoredPurchases` never grants `FIRST_PURCHASE_BONUS`.
4. **`PROP-07` Honest Store & Palette Compliance (Upon Approval & Implementation):**
   - **GIVEN** `storeBundles.ts`, `piggyBank.ts`, `ShopScreen.tsx`, and `BundleInspectorModal.tsx`, **WHEN** `PROP-07` is implemented, **THEN** zero `originalPriceTRY` fields, zero `'%50 İndirim'` / `'2× Değer'` hype badges, and zero `#7c3aed` / `#4f46e5` / `#3730a3` purple/indigo gradients remain, `BillingService.getMode()` does not label production web `'sandbox'`, and all cards display exact item contents plus localized `billing.getDisplayPrice`.
5. **`PROP-04` Bundle Duplicate Rebates & Phase 3–5 Security Closure (Upon Approval & Implementation):**
   - **GIVEN** a player who already owns `1` theme and `1` skin inside a newly purchased `TL_STORE_BUNDLES` pack, **WHEN** `applyBundleEntitlement` commits inside a functional `setProfile(prev => ...)` updater (`SEC-P1-04`), **THEN** the player receives `+85🏆 + +25🏆 = +110🏆` duplicate compensation, `BillingVerifier` enforces `purchaseType !== 0` (`SEC-P1-05`) and atomic per-token Cloud KV writes (`SEC-P1-06`), and Play account binding resolves reinstall restores (`SEC-P1-01`, `SEC-P1-03`) alongside `PENDING` / `ITEM_ALREADY_OWNED` recovery (`SEC-P1-02`).
