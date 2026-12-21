# System GDD: Kubo Pass (Seasonal Battle Pass)

- **Document ID:** `GDD-META-009`
- **System ID:** `kubo-pass`
- **Status:** `Designed` *(Phase 2 Systems Design — Baseline Code Truth + `[PROPOSED FOR USER APPROVAL]` `PROP-05`)*
- **System Layer:** Meta & Monetization (`P1`)
- **Package ID:** `com.kuboclash.game`
- **Primary Code Truth Sources:**
  - `src/systems/kuboPass.ts` (`KUBO_PASS_GOLD_COST`, `KUBO_PASS_XP_PER_TIER`, `KUBO_PASS_MAX_TIER`, `KUBO_PASS_TIERS`, `syncKuboPassState`, `calculatePassXpGain`, `awardKuboPassXp`, `unlockKuboPassGold`, `claimKuboPassTier`, `countClaimableKuboPassRewards`)
  - `src/systems/storeBundles.ts` (`KUBO_PASS_GOLD_BUNDLE`, `id: 'kubo_pass_gold'`, `playProductId: 'com.kuboclash.pass_gold'`, `₺69.99`)
  - `src/systems/themes.ts` (`BLOCK_SKINS`: `crystal`, `emerald`, `gold`; `GAME_THEMES`: `aurora-forge`)
  - `src/systems/economy.ts` (`ABILITY_CATALOG`, `getVsSeasonId`, `getVsSeasonEndDate`, `loadProfile`, `hasProcessedPurchaseToken`, `appendProcessedPurchaseToken`)
  - `src/ui/KuboPassModal.tsx`, `src/ui/App.tsx` (`handleSessionProgress`, `handleUnlockKuboPassGold`, `handleClaimKuboPassTier`, `applyClaimAllKuboPass`), `src/ui/app/useBillingFlow.ts` (`handlePurchaseKuboPassGoldIap`, `deliverRestoredPurchases`)
  - `server/billingVerifier.ts` (`BillingVerifier`, `restoreDelivered`, `tokenOwners`)
  - `tools/sim/economySim.ts` (`auditKuboPass`, 365-day cohort simulations)

---

## Summary

**Kubo Pass** is KuboClash's monthly **20-tier dual-track Seasonal Battle Pass** synchronized to the Turkey Time (`UTC+3`) calendar month (`YYYY-MM`) alongside 1v1 VS Seasons. Every Classic, Adventure, and 1v1 VS session awards **`15–240` Pass XP** via `calculatePassXpGain`, progressing through `20` tiers at `120` XP per tier (`2,400` XP total; stored XP clamped at `2,520`). The **Free Track** grants **`+484🏆`** + **`8` abilities** (`3` Bombs, `5` Rotates = `959🏆` gross value). The **Gold Track** unlocks either for **`450🏆`** (in-game Trophy sink) or **`₺69.99`** IAP (`KUBO_PASS_GOLD_BUNDLE`, `oneTimeOnly: false`, includes **`+50🏆`** instant bonus) and pays **`+264🏆`** direct trophies, **`16` abilities** (`8` Bombs, `8` Rerolls = `1,360🏆`), **`3` block skins** (`crystal` `650🏆`, `emerald` `1,700🏆`, `gold` `3,800🏆` = `6,150🏆`), and the Tier 20 **`aurora-forge`** theme (`3,800🏆` = `9,950🏆` total cosmetics) — totaling **`11,574🏆` Season 1 gross value** (`-186🏆` net direct Trophy sink on `450🏆` entry).

This Phase 2 GDD locks the verified codebase as baseline truth and defines **`PROP-05` (`[PROPOSED FOR USER APPROVAL]`)** to resolve two verified economic and audit defects: (1) an **infinite repeat-season Trophy loop** where Season 2+ duplicate cosmetic rebates (`+40🏆 × 3 + 120🏆 = +240🏆`) inflate Gold direct Trophy payouts to **`+504🏆`** against the `450🏆` entry cost (**`+54🏆` net positive Trophy profit every month**), and (2) `tools/sim/economySim.ts:263` omitting `aurora-forge` (`3,800🏆`) from `goldTrackCosmeticCatalogValue` (printing `6,150🏆` instead of the true `9,950🏆`).

---

## Overview

In KuboClash's nested progression and economy architecture, Kubo Pass acts as the **monthly cross-mode engagement spine** unifying all three core modes:
- **Universal Progression Feeder:** Unlike mode-specific rewards (Classic Leaderboard, Adventure Star Chests, VS MMR), **every** completed Classic, Adventure, and 1v1 VS session feeds `awardKuboPassXp` (`App.tsx:847`). Even a loss grants baseline `+12` victory-term XP (clamped to `>= 15` XP/run), ensuring non-punitive progress toward the next `120` XP tier milestone.
- **Dual-Currency Monetization Bridge:**
  - **Core F2P Trophy Sink (`450🏆`):** Engaged F2P players invest `450🏆` earned from quests, VS, and Adventure to convert liquid Trophies into `9,950🏆` of curated cosmetics + `1,360🏆` of tactical abilities (`25.72×` gross Season 1 value on `450🏆`), while absorbing `-186🏆` of liquid currency in Season 1.
  - **Accessible Seasonal IAP (`₺69.99`):** Paying players bypass the `450🏆` entry sink, gain `+50🏆` immediately at purchase, and unlock the same `20`-tier Gold reward lane (`oneTimeOnly: false`, repeatable across seasons).
- **Monthly Reset Cadence:** Bound to `getVsSeasonId()` (`UTC+3` calendar month). On season rollover, `syncKuboPassState` resets `xp`, `goldUnlocked`, `claimedFreeTiers`, and `claimedGoldTiers`, keeping Pass progression evergreen without requiring manual player opt-in.

### Systems Dynamics (Reinforcing & Balancing Loops)
- **Reinforcing Engagement Loop (`R1 — Play-All-Modes Loop`):** Play Classic / Adventure / VS -> earn `15–240` Pass XP -> unlock `120`-XP tiers every `~1–3` sessions -> claim Trophies, `rotate`/`reroll`/`bomb` abilities, and showcase cosmetics -> sustain multi-mode play across the 30-day month.
- **Balancing Sink Loop (`B1 — Season 1 Trophy Compression`):** `450🏆` Gold unlock removes `450🏆` from liquid circulation up front while returning only `264🏆` liquid Trophies over 20 tiers (`-186🏆` net liquid sink), converting excess Trophy faucets into non-liquid cosmetic collection progress.
- **Broken Loop (`R2 — Repeat-Season +54🏆 Rebate Arbitrage`, Addressed by `PROP-05`):** Under current `kuboPass.ts:161-173`, owning `crystal`, `emerald`, `gold`, and `aurora-forge` turns Season 2+ Gold unlocks into a `504🏆` direct Trophy printer (`+54🏆` net profit + `16` free abilities) every month, reversing the sink into a perpetual faucet.

---

## Player Fantasy

Designed via the **MDA Framework** and **Self-Determination Theory (SDT)**:
- **Primary Aesthetics:**
  - **Discovery & Collection:** Climbing a gleaming twin-pedestal royal vault (`KuboPassModal.tsx`) where every 5 tiers unveils a signature jewel block set (`Kristal`, `Zümrüt`, `Altın`) culminating in the 3D-effect **`Aurora Demirhanesi`** board at Tier 20.
  - **Progression & Mastery Without Burnout:** Every match—even a tough Adventure defeat or a narrow 1v1 VS loss—pushes the segmented XP tube (`120` XP/tier) visibly forward, delivering deterministic milestone rewards rather than pure RNG.
- **Core SDT Alignment:**
  - **Autonomy:** Players earn Pass XP in whichever mode they prefer (Classic, Adventure, or VS) and choose whether to unlock the Gold Track via earned skill currency (`450🏆`) or direct purchase (`₺69.99`).
  - **Competence:** Clear `120`-XP steps, single-tap `"Tüm Hazır Ödülleri Al"` bulk claim, and retroactive Gold track claiming (`goldUnlocked` unlocks all previously reached tiers immediately).

---

## Detailed Rules

### 1. Season Lifecycle, State & Unlock Paths
1. **Season ID & Rollover (`src/systems/kuboPass.ts:81-95`, `economy.ts:237-252, 442`):**
   - Each season is keyed by `seasonId = getVsSeasonId()` (`"YYYY-MM"` in Turkey Time `UTC+3`, ending on the last day of the month at `23:59:59.999 UTC+3`).
   - Whenever `syncKuboPassState(state, seasonId)` detects `!state || state.seasonId !== seasonId`, it returns a clean `createInitialKuboPassState(seasonId)` (`xp: 0`, `goldUnlocked: false`, `claimedFreeTiers: []`, `claimedGoldTiers: []`).
   - `loadProfile()` runs `syncKuboPassState(parsed.kuboPass, currentVsSeason)` at startup.
2. **Gold Track Unlock Path A — In-Game Trophies (`unlockKuboPassGold` — `kuboPass.ts:135-149`):**
   - Costs **`KUBO_PASS_GOLD_COST = 450🏆`**.
   - Guarded by `!synced.goldUnlocked && profile.trophies >= 450`; returns `null` if already unlocked or insufficient Trophies.
   - Deducts `450🏆` and sets `goldUnlocked = true`. Retroactively unlocks claiming for all Tiers `1..currentLevel` already reached in the active season.
3. **Gold Track Unlock Path B — Real-Money IAP (`KUBO_PASS_GOLD_BUNDLE` — `storeBundles.ts:307-327`, `useBillingFlow.ts:298-346`):**
   - Bundle ID: `'kubo_pass_gold'`; Google Play SKU (`playProductId`): `'com.kuboclash.pass_gold'`; Price: **`₺69.99`** (`originalPriceTRY: ₺119.99`); `oneTimeOnly: false` (repeatable across seasons, consumable on Play Billing).
   - Guarded client-side against duplicate same-season purchase when `syncKuboPassState(...).goldUnlocked === true`.
   - Grants **`goldUnlocked = true`** plus **`+50🏆`** instant Trophy bonus (`contents.trophies: 50`). Does **not** trigger `FIRST_PURCHASE_BONUS` (`+150🏆 + 2 Bombs` is restricted to `handlePurchaseBundle` for `TL_STORE_BUNDLES`).

### 2. Pass XP Sources & Pacing (`awardKuboPassXp` — `kuboPass.ts:101-133`, `App.tsx:844-848`)
- `handleSessionProgress(ev)` invokes `awardKuboPassXp(nextProfile, ev)` across all completed sessions in:
  - **Classic** (standard and `liveEvents` runs via `PlayArena.tsx`)
  - **Adventure** (both wins and deadlock/`maxMoves` losses)
  - **1v1 VS** (Ranked, `public_room`, `private_room`, and Bot matches)
- Each match yields **`[15, 240]` XP** (`calculatePassXpGain`).
- **Expected Completion Pace:**
  - Total XP for Tier 20: **`2,400` XP**.
  - Typical 1v1 VS / Adventure match (`~1,400` pts, `8` lines, `50%` win): `~138` XP (`win`) / `~110` XP (`loss`) -> `~124` XP average -> **~20 matches** (~7–10 active days at 2–3 matches/day) to finish all 20 tiers.
  - Typical Classic run (`~2,000` pts, `15` lines, `won: true`): `floor(180 + 23.5 + 40) = 243 -> clamped to 240` XP (**10 full Classic runs** to finish Tier 20).
  - Stored `xp` is capped at `KUBO_PASS_MAX_TIER * KUBO_PASS_XP_PER_TIER + 120 = 2,520` (`kuboPass.ts:118`).

### 3. Complete 20-Tier Reward Table (`KUBO_PASS_TIERS` — `src/systems/kuboPass.ts:35-69`)

Every tier requires **`120` incremental XP** (`xpRequired = tier * 120`). Store-equivalent values use `ABILITY_CATALOG` (`rotate = 35🏆`, `reroll = 70🏆`, `bomb = 100🏆`) and `themes.ts` catalog prices (`crystal = 650🏆`, `emerald = 1,700🏆`, `gold = 3,800🏆`, `aurora-forge = 3,800🏆`).

| Tier | `xpRequired` | Free Track Reward (`freeReward`) | Free Value (`🏆`) | Gold Track Reward (`goldReward`) | Gold Catalog Value (`🏆`) | Gold Repeat Dup Rebate (Current -> `PROP-05`) |
|---:|---:|---|---:|---|---:|---|
| **1** | `120` | `12 Kupa` (`trophies: 12`) | `12🏆` | `15 Kupa` (`trophies: 15`) | `15🏆` | `15🏆` |
| **2** | `240` | `14 Kupa` (`trophies: 14`) | `14🏆` | `2× Yenile` (`reroll × 2`) | `140🏆` | `—` (`140🏆` ability value) |
| **3** | `360` | `1× Döndür` (`rotate × 1`) | `35🏆` | `19 Kupa` (`trophies: 19`) | `19🏆` | `19🏆` |
| **4** | `480` | `18 Kupa` (`trophies: 18`) | `18🏆` | `2× Bomba` (`bomb × 2`) | `200🏆` | `—` (`200🏆` ability value) |
| **5** | `600` | `1× Bomba` (`bomb × 1`) | `100🏆` | `Kristal Bloklar` (`skinId: 'crystal'`) | `650🏆` | `+40🏆` -> **`+25🏆`** |
| **6** | `720` | `1× Döndür` (`rotate × 1`) | `35🏆` | `2× Yenile` (`reroll × 2`) | `140🏆` | `—` (`140🏆` ability value) |
| **7** | `840` | `24 Kupa` (`trophies: 24`) | `24🏆` | `27 Kupa` (`trophies: 27`) | `27🏆` | `27🏆` |
| **8** | `960` | `26 Kupa` (`trophies: 26`) | `26🏆` | `2× Bomba` (`bomb × 2`) | `200🏆` | `—` (`200🏆` ability value) |
| **9** | `1,080` | `1× Döndür` (`rotate × 1`) | `35🏆` | `31 Kupa` (`trophies: 31`) | `31🏆` | `31🏆` |
| **10** | `1,200` | `1× Bomba` (`bomb × 1`) | `100🏆` | `Zümrüt Bloklar` (`skinId: 'emerald'`) | `1,700🏆` | `+40🏆` -> **`+25🏆`** |
| **11** | `1,320` | `32 Kupa` (`trophies: 32`) | `32🏆` | `35 Kupa` (`trophies: 35`) | `35🏆` | `35🏆` |
| **12** | `1,440` | `1× Döndür` (`rotate × 1`) | `35🏆` | `2× Bomba` (`bomb × 2`) | `200🏆` | `—` (`200🏆` ability value) |
| **13** | `1,560` | `36 Kupa` (`trophies: 36`) | `36🏆` | `39 Kupa` (`trophies: 39`) | `39🏆` | `39🏆` |
| **14** | `1,680` | `38 Kupa` (`trophies: 38`) | `38🏆` | `2× Yenile` (`reroll × 2`) | `140🏆` | `—` (`140🏆` ability value) |
| **15** | `1,800` | `1× Bomba` (`bomb × 1`) | `100🏆` | `Altın Bloklar` (`skinId: 'gold'`) | `3,800🏆` | `+40🏆` -> **`+25🏆`** |
| **16** | `1,920` | `42 Kupa` (`trophies: 42`) | `42🏆` | `2× Bomba` (`bomb × 2`) | `200🏆` | `—` (`200🏆` ability value) |
| **17** | `2,040` | `44 Kupa` (`trophies: 44`) | `44🏆` | `47 Kupa` (`trophies: 47`) | `47🏆` | `47🏆` |
| **18** | `2,160` | `1× Döndür` (`rotate × 1`) | `35🏆` | `2× Yenile` (`reroll × 2`) | `140🏆` | `—` (`140🏆` ability value) |
| **19** | `2,280` | `48 Kupa` (`trophies: 48`) | `48🏆` | `51 Kupa` (`trophies: 51`) | `51🏆` | `51🏆` |
| **20** | `2,400` | `150 Kupa` (`trophies: 150`) | `150🏆` | `Aurora Demirhanesi` (`themeId: 'aurora-forge'`) | `3,800🏆` | `+120🏆` -> **`+85🏆`** |
| **Totals** | **`2,400`** | **`484🏆` + `3` Bombs + `5` Rotates** | **`959🏆`** | **`264🏆` + `8` Bombs + `8` Rerolls + `3` Skins + `1` Theme** | **`11,574🏆`** | **`+240🏆` (`504🏆`)** -> **`+160🏆` (`424🏆`)** |

### 4. Claiming, Duplicate Conversion & `PROP-05` (`[PROPOSED FOR USER APPROVAL]`)
1. **Claim Rules (`claimKuboPassTier` — `kuboPass.ts:184-221`):**
   - A tier `t` on `'free'` is claimable iff `synced.xp >= t * 120` and `!claimedFreeTiers.includes(t)`.
   - A tier `t` on `'gold'` is claimable iff `synced.xp >= t * 120`, `synced.goldUnlocked === true`, and `!claimedGoldTiers.includes(t)`.
   - Players may claim tiers out of order or trigger `"Tüm Hazır Ödülleri Al"` (`applyClaimAllKuboPass`).
2. **Duplicate Cosmetic Rebate (Current Code Truth — `kuboPass.ts:161-173`):**
   - If `unlockedBlockSkins.includes(skinId)` when claiming Tier 5, 10, or 15: grants **`+40🏆`** instead of a skin.
   - If `unlockedThemes.includes(themeId)` when claiming Tier 20: grants **`+120🏆`** instead of a theme.
   - **Verified Infinite Trophy Loop Bug:** After Season 1 (or buying the skins/theme via Store/bundles), a Season 2+ player who pays `450🏆` to unlock Gold Track collects `264🏆 + (3 × 40🏆) + 120🏆 = 504🏆`, netting **`+54🏆` pure Trophy profit** plus `16` abilities (`1,360🏆`) every single month (`auditKuboPass` in `economySim.ts`).
3. **`[PROPOSED FOR USER APPROVAL — PROP-05]` Repeat-Season Loop Fix & `economySim.ts` Audit Fix:**
   - **Primary Option A (Recommended — Duplicate Rebate Rebalance):** Reduce repeat Gold Pass cosmetic duplicate conversion in `applyPassReward` (`src/systems/kuboPass.ts:163, 169`) from `skin: +40🏆 -> +25🏆` and `theme: +120🏆 -> +85🏆`. Total duplicate rebate drops from `+240🏆` to **`+160🏆`** (`25 × 3 + 85`), yielding **`424🏆`** direct return against the `450🏆` entry fee (**`-26🏆` slight net Trophy sink**) while still delivering `16` abilities (`1,360🏆` store value) for an overall `3.96×` total value return.
   - **Alternative Option B (Seasonal Cosmetic Rotation):** Rotate Gold Track Tier 5/10/15 skins and Tier 20 theme across **3–4 alternating seasonal sets** (selecting from `BLOCK_SKINS` and `GAME_THEMES` / `RESERVE_PAINTED_THEME_IDS` per season index) while still keeping Option A's `+25🏆` / `+85🏆` fallback if a player already owns the rotated item via Store bundles. *(Option A requires zero new art/SKU wiring for launch; Option B can layer on top in post-launch Live-Ops.)*
   - **Mandatory Sim Script Fix (`tools/sim/economySim.ts:263-265`):** Update `auditKuboPass()` so the `else if (tier.goldReward.kind === 'theme')` branch looks up `GAME_THEMES.find((t) => t.id === tier.goldReward.themeId)?.price ?? 0` (`3,800🏆` for `aurora-forge`) and adds it to `goldTrackCosmeticCatalogValue`, correcting the reported cosmetic catalog sum from **`6,150🏆`** to **`9,950🏆`**.

---

## Formulas

### 1. Match Pass XP Gain (`calculatePassXpGain` — `src/systems/kuboPass.ts:101-108`)

**Named Expression:**
$$\text{XP}_{\text{match}}(L, S, w) = \operatorname{clamp}\!\left(15,\; 240,\; \left\lfloor 12 \cdot L + \frac{S}{85} + \mathbb{I}_{w} \right\rfloor\right), \qquad \mathbb{I}_{w} = \begin{cases} 40 & \text{if } w = \text{true} \\ 12 & \text{if } w = \text{false} \end{cases}$$

| Variable | Type | Domain | Meaning |
|---|---|---|---|
| $L$ | int | $[0, \infty)$ | `linesCleared` in the completed session (`Classic`, `Adventure`, or `1v1 VS`) |
| $S$ | int | $[0, \infty)$ | Final unboosted run score passed to `handleSessionProgress` |
| $w$ | bool | `{false, true}` | Optional `won` flag (`true` in Classic / Adventure wins / VS wins; `false` on losses) |
| $\text{XP}_{\text{match}}$ | int | `[15, 240]` | Pass XP awarded for the session |

**Output Range:** Integer in `[15, 240]` XP per completed session.

**Worked Examples:**
- **1v1 VS Win (`standard_1500`, `S = 1,500`, `L = 9`, `won = true`):** $\lfloor 12(9) + 1500/85 + 40 \rfloor = \lfloor 108 + 17.647 + 40 \rfloor = \lfloor 165.647 \rfloor = \mathbf{165\text{ XP}}$.
- **Adventure Loss (`S = 450`, `L = 2`, `won = false`):** $\lfloor 12(2) + 450/85 + 12 \rfloor = \lfloor 24 + 5.294 + 12 \rfloor = \mathbf{41\text{ XP}}$.
- **0-Line Quick Loss (`S = 40`, `L = 0`, `won = false`):** $\lfloor 0 + 0.47 + 12 \rfloor = 12 \xrightarrow{\max(15, \cdot)} \mathbf{15\text{ XP}}$ (minimum floor).

---

### 2. Season XP Accumulation & Tier Level (`awardKuboPassXp`, `getKuboPassLevel` — `kuboPass.ts:97-99, 110-133`)

**Named Expressions:**
$$\text{XP}_{\text{next}} = \min\!\Big(20 \cdot 120 + 120,\; \text{XP}_{\text{prev}} + \text{XP}_{\text{match}}\Big) = \min\!\big(2{,}520,\; \text{XP}_{\text{prev}} + \text{XP}_{\text{match}}\big)$$
$$\text{Tier}(\text{XP}) = \min\!\left(20,\; \left\lfloor \frac{\max(0, \text{XP})}{120} \right\rfloor\right)$$

**Output Range:** $\text{XP} \in [0, 2{,}520]$; $\text{Tier} \in \{0, 1, \dots, 20\}$; tier $t \in \{1..20\}$ unlocks when $\text{XP} \ge 120 \cdot t$.

**Worked Example:**
- A player starts at $\text{XP}_{\text{prev}} = 580$ (`Tier 4`, `100/120` toward Tier 5) and finishes a Classic run earning $\text{XP}_{\text{match}} = 165$:
  - $\text{XP}_{\text{next}} = \min(2{,}520,\; 580 + 165) = \mathbf{745}$.
  - $\text{Tier}(745) = \min(20,\; \lfloor 745 / 120 \rfloor) = \mathbf{6}$ (`leveledUp = true`, unlocking both Tier 5 and Tier 6).

---

### 3. Net Trophy Flow & Repeat-Season Economics (`KUBO_PASS_TIERS`, `PROP-05`)

**Named Expressions:**
$$T_{\text{free}} = 150 + \sum_{t \in \{1,2,4,7,8,11,13,14,16,17,19\}} (10 + 2t) = \mathbf{484\text{🏆}}$$
$$T_{\text{gold,direct}} = \sum_{t \in \{1,3,7,9,11,13,17,19\}} (13 + 2t) = \mathbf{264\text{🏆}}$$
$$\Delta T_{\text{gold,net}}(r_{\text{skin}}, r_{\text{theme}}) = \begin{cases} T_{\text{gold,direct}} - 450 = -186\text{🏆} & \text{(Season 1, Trophy unlock)} \\ T_{\text{gold,direct}} + 3 r_{\text{skin}} + r_{\text{theme}} - 450 & \text{(Repeat Season, Trophy unlock)} \\ T_{\text{gold,direct}} + 50 + \mathbb{I}_{\text{repeat}}(3 r_{\text{skin}} + r_{\text{theme}}) & \text{(IAP } \text{₺}69.99 \text{ unlock)} \end{cases}$$

**Output Range & Worked Comparison:**
- **Baseline Code (`r_skin = 40`, `r_theme = 120`):**
  - Season 1 Trophy Unlock: $264 - 450 = \mathbf{-186\text{🏆}}$ net liquid Trophies (`+11,310🏆` in abilities & cosmetics).
  - Season 2+ Trophy Unlock: $264 + 3(40) + 120 - 450 = 504 - 450 = \mathbf{+54\text{🏆}}$ net positive Trophy profit (infinite loop).
- **`PROP-05` Proposed (`r_skin = 25`, `r_theme = 85`):**
  - Season 1 Trophy Unlock: $264 - 450 = \mathbf{-186\text{🏆}}$ (unchanged).
  - Season 2+ Trophy Unlock: $264 + 3(25) + 85 - 450 = 424 - 450 = \mathbf{-26\text{🏆}}$ net liquid Trophy sink (infinite loop eliminated; player still nets `16` abilities worth `1,360🏆` for `26` net Trophies = `52.3×` ability efficiency).
  - Season 2+ IAP Unlock (`₺69.99`): $264 + 50 + 160 = \mathbf{+474\text{🏆}}$ + `16` abilities (`1,360🏆`) = **`1,834🏆` total repeat value** (`26.20🏆/₺`).

---

## Edge Cases

1. **Gold IAP Restore & Token Idempotency (Phase 0 Security Findings — `useBillingFlow.ts`, `billingVerifier.ts`, `economy.ts`):**
   - **Correct Two-Phase Purchase-Verify-Persist-Consume Sequence (`useBillingFlow.ts:298-346`):** For `KUBO_PASS_GOLD_BUNDLE` (`oneTimeOnly: false`), `billing.purchaseBundle` calls Google Play Billing, then `verifyReceiptWithServer` *before* any grant. On success, `handlePurchaseKuboPassGoldIap` checks `!hasProcessedPurchaseToken(prev, tokenKey)`, appends `tokenKey` via `appendProcessedPurchaseToken`, sets `goldUnlocked = true` + `+50🏆`, calls `saveProfile(next)` synchronously, and only *then* calls `finishNativePurchase(result.receipt, true)` (`consumeAsync`).
   - **Pending / Interrupted Consumable Recovery (`deliverRestoredPurchases`, `useBillingFlow.ts:177-225`):** On native app launch and `appStateChange` (`isActive === true`, `5,000ms` cooldown), `restorePurchases` checks `pendingConsumables` (which includes unconsumed `com.kuboclash.pass_gold` receipts). If not in `processedPurchaseTokens`, it verifies with `restoreCheck: true`, grants `+50🏆` + `goldUnlocked = true` once, marks `restoreDelivered: true` on the server (`billingVerifier.ts`), and calls `finishNativePurchase(..., true)`.
   - **Open Phase 0 Security Risks Impacting Pass Gold IAP (`docs/PHASE0_SECURITY_AUDIT.md`):**
     1. **Reinstall / Progress Reset Owner Lockout (`SEC-P1-01`):** `AndroidManifest.xml` sets `allowBackup="false"`, so reinstalling generates a new ephemeral `KC-XXXXXX` `playerId`. `BillingVerifier.verifyReceipt` (`server/billingVerifier.ts:925-938`) rejects `restoreCheck: true` with `409` if `storedOwner !== cleanPlayerId`, preventing legitimate unconsumed Pass Gold recovery after reinstall until account binding (`setObfuscatedAccountId` / `SEC-P1-03`) is added.
     2. **Client `MAX_PROCESSED_PURCHASE_TOKENS = 100` Eviction & React State Race (`SEC-P0-03`, `SEC-P1-04`):** `appendProcessedPurchaseToken` (`economy.ts:138-159`) caps local history at `100` tokens in unsigned `localStorage`, and `useBillingFlow.ts:323-325` calls `setProfile(next)` (direct object, not functional updater), risking concurrent state overwrites with `App.tsx:668` auto-save or WS updates.
     3. **`ITEM_ALREADY_OWNED` & Foreground `PENDING -> PURCHASED` Drop (`SEC-P1-02`):** If `finishNativePurchase` fails transiently after local grant, tapping Buy again hits Play `ITEM_ALREADY_OWNED`; and `PENDING` payments clearing while the app remains open in foreground are not picked up until background/resume or manual Restore.
2. **Product SKU Naming Discrepancy (`storeBundles.ts:308-309`):**
   - `KUBO_PASS_GOLD_BUNDLE.id` is `'kubo_pass_gold'`, whereas `playProductId` in `src/systems/storeBundles.ts:309` is **`'com.kuboclash.pass_gold'`** (note: some planning notes refer to `com.kuboclash.kubo_pass_gold`; Play Console SKU and `BillingVerifier` `STORE_BUNDLE_BY_SKU` must stay synchronized on `'com.kuboclash.pass_gold'`).
3. **Unclaimed Rewards Expire on Monthly Rollover (`syncKuboPassState`, `economy.ts:442`):**
   - When the UTC+3 month changes (`state.seasonId !== seasonId`), `syncKuboPassState` immediately wipes `xp`, `goldUnlocked`, `claimedFreeTiers`, and `claimedGoldTiers` without auto-claiming unclaimed tiers. **`PROP-05` Enhancement:** Auto-deliver unlocked unclaimed Pass rewards during season settlement before resetting, and enforce `maxSeenDateKey` / server season ID to close device-clock rollover resets (`SEC-P1-07`).
   - **Honest Storefront Alignment (`PROP-07`):** Remove strike-through `originalPriceTRY: ₺119.99` from `KUBO_PASS_GOLD_BUNDLE` (`storeBundles.ts:308-315`) and tag Pass-included cosmetics (`crystal`, `emerald`, `gold`, `aurora-forge`) in Shop with `"Kubo Pass'te Mevcut"` so players never accidentally buy them for full Trophy price right before unlocking Pass Gold.
4. **Device-Clock Rollover Vulnerability (`SEC-P1-07`):**
   - `getVsSeasonId()` reads local `new Date()`. Unlike `dailyQuests.ts` and `luckyWheel.ts`, `kuboPass.ts` has no `maxSeenDateKey` or server season authority, allowing device clock toggles between months to reset `kuboPass` repeatedly (especially lucrative under the current `+54🏆` repeat-season loop).
5. **Reserved `'crown'` Kind in `KuboPassReward` (`kuboPass.ts:10, 16, 151-174`):**
   - `KuboPassReward.kind` includes `'crown'` and `crownId`, and `App.tsx:1003` maps `crown -> theme` in the reveal modal, yet `applyPassReward` has no `reward.kind === 'crown'` branch. Any future tier using `kind: 'crown'` would silently grant nothing unless implemented.
6. **`economySim.ts:263` Audit Undercount:**
   - `auditKuboPass()` in `tools/sim/economySim.ts:259-265` sums `BLOCK_SKINS` prices (`6,150🏆`) into `goldTrackCosmeticCatalogValue` but skips `GAME_THEMES` lookup inside `else if (tier.goldReward.kind === 'theme')`, under-reporting Gold cosmetic catalog value by `3,800🏆` (`aurora-forge`).

---

## Dependencies

Per [systems-index.md](file:///C:/Users/Furka/.gemini/antigravity/scratch/kuboclash-repo/design/gdd/systems-index.md):

- **Depends On:** `scoring-and-specials.md`, `vs-mmr-leagues.md`, `adventure-20-levels.md`, `store-iap.md`
- **Depended On By:** None (Leaf Meta)

### Dependency Contract Summary

| Direction | GDD / System | Concrete Interface & Shared State |
|---|---|---|
| **Upstream (`Depends On`)** | `scoring-and-specials.md` | Classic run `score` + `linesCleared` feed `awardKuboPassXp` (`handleSessionProgress`); Pass rewards feed `abilities` (`bomb`, `rotate`, `reroll`) valued via `ABILITY_CATALOG` (`100🏆` / `35🏆` / `70🏆`). |
| **Upstream (`Depends On`)** | `vs-mmr-leagues.md` | Shares exact monthly `getVsSeasonId()` / `getVsSeasonEndDate()` (`UTC+3` calendar month) boundary; VS matches (`ranked`, `public_room`, `private_room`, Bot) feed `awardKuboPassXp` with `won` flag (`+40` vs `+12` bonus term). |
| **Upstream (`Depends On`)** | `adventure-20-levels.md` | Adventure completions and failures invoke `reportSessionOnce('adventure', score, won)` -> `handleSessionProgress` -> `awardKuboPassXp`, contributing `15–240` Pass XP per attempt. |
| **Upstream (`Depends On`)** | `store-iap.md` | Owns `KUBO_PASS_GOLD_BUNDLE` (`id: 'kubo_pass_gold'`, `playProductId: 'com.kuboclash.pass_gold'`, `₺69.99`, `oneTimeOnly: false`, `+50🏆`), `BillingService` / `BillingVerifier` receipt verification, `processedPurchaseTokens` idempotency, and `GAME_THEMES` / `BLOCK_SKINS` catalog pricing (`9,950🏆` Pass Gold cosmetic value). |
| **Downstream (`Depended On By`)** | None (Leaf Meta) | Terminal meta progression & sink system; emits no downstream progression triggers into other gameplay or meta GDDs. |

---

## Tuning Knobs

| Knob / Constant | Source File | Current Baseline | Proposed / Safe Range | Gameplay & Economy Impact |
|---|---|---|---|---|
| `KUBO_PASS_GOLD_COST` | `src/systems/kuboPass.ts:5` | `450🏆` | `425🏆 – 550🏆` | Primary F2P Trophy sink; paired with `264🏆` direct return, `450🏆` ensures `-186🏆` Season 1 liquid absorption |
| `KUBO_PASS_XP_PER_TIER` | `src/systems/kuboPass.ts:6` | `120` XP (`2,400` total) | `100 – 150` XP | Controls monthly completion cadence (~10 Classic or ~20 VS/Adventure matches at `120`) |
| `KUBO_PASS_MAX_TIER` | `src/systems/kuboPass.ts:7` | `20` tiers | `20 – 25` tiers | Matches 30-day cadence without overwhelming casual players (`15`–`25` mins/day) |
| `calculatePassXpGain` Bounds & Weights | `src/systems/kuboPass.ts:106-107` | `12*lines + score/85 + (40\|12)`, `[15, 240]` | `[15, 250]`, win `+35..+45` | Prevents 1-game Tier skipping while rewarding high-clear skill and guaranteeing loss progress |
| Gold Direct Trophy Sum | `src/systems/kuboPass.ts:64` | `13 + tier*2` (`264🏆` across 8 tiers) | `240🏆 – 280🏆` | Determines Season 1 Trophy payback ratio (`58.7%` of `450🏆`) |
| Duplicate Skin Rebate (`PROP-05`) | `src/systems/kuboPass.ts:163` | `+40🏆` (`3 × 40 = 120🏆`) | **`+25🏆`** (`PROP-05`: `3 × 25 = 75🏆`) | Prevents repeat-season infinite Trophy profit when combined with theme rebate cap |
| Duplicate Theme Rebate (`PROP-05`) | `src/systems/kuboPass.ts:169` | `+120🏆` | **`+85🏆`** (`PROP-05`) | Total repeat rebate `+160🏆` -> `424🏆` vs `450🏆` cost (**`-26🏆` net sink**) |
| `KUBO_PASS_GOLD_BUNDLE.priceTRY` & Bonus | `src/systems/storeBundles.ts:312, 319` | `₺69.99`, `+50🏆` | `₺59.99–₺79.99`, `+50🏆..+75🏆` | Positions Pass Gold as top-value seasonal IAP (`166.1🏆/₺` gross Season 1 value) |

---

## Acceptance Criteria

1. **20-Tier Structure & Season 1 Accounting:**
   - **GIVEN** `KUBO_PASS_TIERS` in `src/systems/kuboPass.ts`, **WHEN** inspecting all `20` tiers, **THEN** `xpRequired` equals `tier * 120` (`120..2,400`), Free Track sums to exactly **`484🏆` + `3` Bombs + `5` Rotates (`959🏆` gross)**, and Gold Track sums to **`264🏆` + `8` Bombs + `8` Rerolls + `3` Skins (`crystal`, `emerald`, `gold`) + `1` Theme (`aurora-forge`)** totaling **`11,574🏆` Season 1 gross value** (`-186🏆` net direct Trophy sink on `450🏆` unlock).
2. **Match XP Clamp & Stored XP Ceiling:**
   - **GIVEN** `calculatePassXpGain` and `awardKuboPassXp`, **WHEN** called with extreme low (`score: 0, linesCleared: 0, won: false`) and high (`score: 50000, linesCleared: 50, won: true`) inputs across repeated calls, **THEN** per-match XP clamps strictly within `[15, 240]`, `xp` clamps at `2,520`, and `getKuboPassLevel(xp)` clamps at `20`.
3. **Season Rollover & Claim Idempotency:**
   - **GIVEN** a profile with `kuboPass.seasonId = '2026-11'`, `xp = 2400`, `goldUnlocked = true`, and claimed tiers `[1..20]`, **WHEN** `syncKuboPassState(profile.kuboPass, '2026-12')` runs, **THEN** `seasonId` updates to `'2026-12'`, `xp` resets to `0`, `goldUnlocked` resets to `false`, and both `claimedFreeTiers` and `claimedGoldTiers` reset to `[]`; within the same season, calling `claimKuboPassTier` twice on the same `(tier, track)` returns `null` on the second call.
4. **Gold IAP Verification, `+50🏆` Grant & Restore Idempotency:**
   - **GIVEN** a player purchasing `KUBO_PASS_GOLD_BUNDLE` (`playProductId: 'com.kuboclash.pass_gold'`, `₺69.99`, `oneTimeOnly: false`), **WHEN** `handlePurchaseKuboPassGoldIap` or `deliverRestoredPurchases` processes receipt `tokenKey`, **THEN** server receipt verification succeeds *before* local grant, `+50🏆` and `goldUnlocked = true` are granted and saved synchronously *before* `finishNativePurchase(..., true)`, and replaying the same `tokenKey` neither re-grants `+50🏆` nor duplicates Gold rewards (`hasProcessedPurchaseToken` + `BillingVerifier` `restoreDelivered` guard).
5. **`PROP-05` Repeat-Season Trophy Loop Elimination (Upon Approval & Implementation):**
   - **GIVEN** a player who already owns `crystal`, `emerald`, `gold`, and `aurora-forge` unlocks Gold Pass in Season 2+ for `450🏆` and claims all 20 Gold tiers, **WHEN** `PROP-05` (`+25🏆` skin / `+85🏆` theme duplicate rebates) is active, **THEN** total Gold direct + duplicate Trophies equal `264 + 75 + 85 = 424🏆`, yielding **`-26🏆` net Trophy sink** (`repeatSeasonNetTrophyDelta < 0`) rather than `+54🏆` net profit.
6. **`economySim.ts:263` Catalog Audit Accuracy (Upon Approval & Implementation):**
   - **GIVEN** `auditKuboPass()` in `tools/sim/economySim.ts`, **WHEN** evaluating `KUBO_PASS_TIERS`, **THEN** `goldTrackCosmeticCatalogValue` includes Tier 20 `aurora-forge` (`3,800🏆`) alongside the `3` skins (`6,150🏆`), reporting exactly **`9,950🏆`**.
