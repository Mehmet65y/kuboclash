# System GDD: Lucky Wheel

- **System ID:** Meta Economy (`Lucky Wheel` / *Şans Çarkı*)
- **Layer:** Meta / Retention & Resource Sink (`P1`)
- **Status:** `Designed` *(Phase 2 Systems Design — pending Phase 2 Gate & user sign-off on `[PROPOSED FOR USER APPROVAL]` item `PROP-06`)*
- **Package ID:** `com.kuboclash.game`
- **Last Updated:** 2026-12-17
- **Primary Code Truth Sources:**
  - `src/systems/luckyWheel.ts` (`WHEEL_WEDGES`, `LUCKY_WHEEL_TROPHY_COST`, `MAX_DAILY_WHEEL_AD_SPINS`, `getWheelDropRates`, `syncLuckyWheelState`, `canFreeSpinWheel`, `getRemainingWheelAdSpins`, `canAdSpinWheel`, `pickWeightedWedgeIndex`, `applyLuckyWheelSpin`)
  - `src/ui/LuckyWheelModal.tsx` (`LuckyWheelModal`, `"Ödül Oranları"` pre-spin odds grid, `renderWedgeIcon`, `scheduleSpinTicks`, `triggerSpin`)
  - `src/ui/App.tsx` (`handleSpinLuckyWheel`, `wheelRevealTimerRef`, `RewardRevealModal` dispatch)
  - `src/ui/HomeScreen.tsx` (`unlockWheelAndPass`, `freeSpinReady` home rail badge)
  - `src/systems/rewardedAds.ts` (`RewardedAdPlacement`, `REWARDED_AD_OFFERS`, `DAILY_REWARDED_AD_LIMIT`, `getTurkeyDateKey`, `claimRewardedAd`)
  - `src/systems/potions.ts` (`POTION_CATALOG`, `PotionId`, `lucky_charm`, `trophy_boost_20`, `trophy_boost_50`, `score_surge_25`)
  - `src/systems/economy.ts` (`ABILITY_CATALOG`, `PlayerProfile`, `saveProfile`)
  - `tools/sim/economySim.ts` (`auditLuckyWheel`, `simulateCohort` Lucky Wheel loop & cohort configs)

---

## Summary

The **Lucky Wheel** (*Şans Çarkı*) is KuboClash's daily variable-ratio meta reward spinner and mid-to-late-game **Trophy (`🏆`) sink**. Unlocked after **`2` completed runs** on the Home right rail (`unlockWheelAndPass`), it presents an 8-wedge (`totalWeight = 100`) luxury wheel distributing direct Trophies (`+60🏆`, `+120🏆`, `+250🏆 JACKPOT`), `+2 Bomba` charges, and all four `POTION_CATALOG` consumables (`trophy_boost_20`, `score_surge_25`, `lucky_charm`, `trophy_boost_50`) via three access modes: **`1/day` Free Daily Spin**, **`1/day` Rewarded Ad Spin** (sharing the global `DAILY_REWARDED_AD_LIMIT = 3` budget), and **Unlimited Paid Trophy Spins (`LUCKY_WHEEL_TROPHY_COST = 90🏆`)**. Every spin displays full `"Ödül Oranları"` percentages prior to commitment (`LuckyWheelModal.tsx:300-368`) and is strictly **trophy-deflationary** on paid spins (`-44.80🏆/spin` theoretical net trophy EV; `-44.645🏆/spin` empirical across `100,000` simulated spins in `task-4544`), while Phase 2 proposal **`PROP-06`** resolves the `'daily_trophies'` ad-placement collision, hardens synchronous spin-start `saveProfile` persistence against mid-animation app termination, aligns `w_charm` to the Royal Craft palette, and fixes `economySim.ts` cohort drift.

---

## Overview

### Scope & Responsibilities
1. **Access & Daily Cadence (`src/systems/luckyWheel.ts`, `src/ui/HomeScreen.tsx`)**:
   - Progressive FTUE gating hides the Lucky Wheel rail tile until `totalRuns >= 2` (`HomeScreen.tsx:118`), avoiding early-session meta overload.
   - Daily resets (`1/day` free spin and `1/day` ad spin) align to **`00:00` Turkey time (`TR UTC+3`)** via `getTurkeyDateKey(now)` and enforce monotonic `maxSeenDateKey` anti-clock-tampering guards.
2. **8-Wedge Loot Table & Pre-Spin Disclosure (`WHEEL_WEDGES`, `LuckyWheelModal.tsx`)**:
   - Deterministic single-table weighted roll (`sum(weight) = 100`) across `common`, `rare`, `epic`, and `legendary` tiers with transparent `"Ödül Oranları"` odds cards rendered before any free, ad, or `90🏆` paid spin.
3. **Economic Role (Faucet vs. Sink Dual Role)**:
   - **Retention Faucet (Free & Ad Spins):** Grants `45.20🏆/spin` theoretical direct trophy EV plus `0.24` bombs and `0.49` potions per spin, creating a high-anticipation daily habit loop and introducing players to `POTION_CATALOG` buffs without flooding trophy progression.
   - **Trophy Sink (Paid Spins @ `90🏆`):** Converts surplus trophies into consumables (potions and `2× bomb`) at a **`-44.80🏆/spin` net trophy burn**, giving cosmetic-saturated veterans an optional trophy outlet without inflating leaderboard scores (`score_surge_25` stays isolated from ranked/weekly tables).
4. **Reward Psychology & Visual Reveal (`LuckyWheelModal.tsx`, `App.tsx`)**:
   - Combines a **Fixed-Interval Daily Anchor** (`1/day` free reset with `"ÜCRETSİZ"` badge) with a **Variable-Ratio Reinforcement Schedule** (`8.0%` Jackpot / `12.0%` Cephanelik / `8.0%` İmparator İksiri) amplified by a `5`-rotation ease-out spin, `28` decelerating audio/haptic ticks, and a celebratory `RewardRevealModal` pop-in.
5. **Phase 2 Defect Remediation (`PROP-06`)**:
   - Explicitly resolves four verified code/sim defects (`App.tsx:1283` placement reuse, `2.75s` mid-spin crash-loss risk, `w_charm` legacy purple `#7c3aed`, and `economySim.ts:1029` `dailyWheelAdSpins: 3` config drift).

### Spin Modes Matrix

| Mode | Payment / Cost | Daily Cap | Reset Clock & Guard | Global Dependency | Economic Role |
|---|---|---|---|---|---|
| **`'free'`** | `0` (Free) | **`1 / day`** | `00:00 TR (UTC+3)` + monotonic `maxSeenDateKey` | `unlockWheelAndPass` (`totalRuns >= 2`) | Daily retention faucet (`+45.20🏆` + consumables EV) |
| **`'ad'`** | `1` Rewarded Video | **`1 / day`** (`MAX_DAILY_WHEEL_AD_SPINS = 1`) | `00:00 TR (UTC+3)` + monotonic `maxSeenDateKey` | Shares `DAILY_REWARDED_AD_LIMIT = 3` (`rewardedAds.ts`); requires native AdMob or dev sandbox | Opt-in ad monetization faucet (capped at `1/day` regardless of remaining global ads) |
| **`'trophies'`** | **`90🏆`** (`LUCKY_WHEEL_TROPHY_COST`) | **Unlimited** *(while `trophies >= 90`)* | None | `profile.trophies >= 90` | Trophy sink (`-44.80🏆` theoretical net trophy EV; trades trophies for potions/bombs) |

---

## Player Fantasy

Players approach the **Royal Lucky Wheel** as a **luxurious daily treasure ritual**: tapping the glowing `"ÜCRETSİZ"` badge on the Home rail, reviewing the crisp `"Ödül Oranları"` odds grid with complete trust, spinning the `24`-LED golden bezel through `28` crisp decelerating ticks, and feeling the thrill of narrowly catching a `+250 JACKPOT` crown, `+2 Bomba`, or a rare `İmparator İksiri (+%50)` to supercharge their next Classic or VS push—knowing odds are fair, disclosed upfront, and never paywalled behind forced ads (**Pillars 2, 3, and 4**).

---

## Detailed Rules

### 1. Unlock Gating & Home Rail Entry
- **Home Rail Visibility (`src/ui/HomeScreen.tsx:118,299-313`)**:
  - The Lucky Wheel squircle tile renders on the Home right rail only when `unlockWheelAndPass` is `true` (`computedTotalRuns >= 2`, or legacy veteran floor in `App.tsx:350-363`).
  - Whenever `canFreeSpinWheel(profile.luckyWheel)` evaluates to `true`, the tile displays the `"ÜCRETSİZ"` (`home_free_tag`) pill to anchor daily check-in behavior.
- **Quick-Spin Hub Priority (`src/ui/LuckyWheelModal.tsx:158-164`)**:
  - Tapping the center `JackpotCrown3D` hub button selects `quickSpinMode` in strict priority order:
    1. `'free'` if `canFreeSpinWheel(profile.luckyWheel)` is `true`
    2. `'ad'` if `Math.min(remainingAds, getRemainingWheelAdSpins(profile.luckyWheel)) > 0`
    3. `'trophies'` if `profile.trophies >= LUCKY_WHEEL_TROPHY_COST` (`90🏆`)
    4. `null` (hub button disabled)
  - Separate footer CTAs (`Ücretsiz Günlük Çevir!`, `Video İzle & Çevir (1 Hak)`, and `90 Kupa ile Çevir`) allow explicit selection of any currently available mode.

### 2. Canonical 8-Wedge Loot Table (`WHEEL_WEDGES`)
The wheel contains exactly **8 wedges** (`45°` visual slice each), with integer weights summing to **`100`** (`src/systems/luckyWheel.ts:41-115`):

| # | `id` | Label (`label` / Slice Short) | Weight | Stated & UI Rate | Rarity | Current Hex (`color`) | Target `PROP-06` Hex | Exact Reward Payload |
|---:|---|---|---:|---:|---|---|---|---|
| 1 | `w_60` | `+60 Kupa` | `20` | `20.0%` | `common` | `#2563eb` | `#2563eb` | `trophies: 60` (`+60🏆`) |
| 2 | `w_p20` | `+%20 Kupa İksiri` | `16` | `16.0%` | `rare` | `#0284c7` | `#0284c7` | `potion: 'trophy_boost_20'` (`+1`, `1.20×` Trophy `30m`) |
| 3 | `w_bomb` | `+2 Bomba` | `12` | `12.0%` | `rare` | `#ea580c` | `#ea580c` | `ability: 'bomb', abilityAmount: 2` (`200🏆` catalog eq.) |
| 4 | `w_120` | `+120 Kupa` | `11` | `11.0%` | `rare` | `#16a34a` | `#16a34a` | `trophies: 120` (`+120🏆`) |
| 5 | `w_pscore` | `+%25 Skor İksiri` | `13` | `13.0%` | `epic` | `#059669` | `#059669` | `potion: 'score_surge_25'` (`+1`, `1.25×` Score `30m`) |
| 6 | `w_charm` | `Cephanelik İksiri` | `12` | `12.0%` | `epic` | `#7c3aed` *(legacy)* | **`#fb923c` / `#0ea5e9`** | `potion: 'lucky_charm'` (`+1`, instant `+1 bomb/rotate/reroll`) |
| 7 | `w_p50` | `+%50 Kupa İksiri` | `8` | `8.0%` | `legendary` | `#d97706` | `#d97706` | `potion: 'trophy_boost_50'` (`+1`, `1.50×` Trophy `20m`) |
| 8 | `w_250` | `+250 JACKPOT` | `8` | `8.0%` | `legendary` | `#eab308` | `#eab308` | `trophies: 250` (`+250🏆`) |
| **Sum** | **8 Wedges** | — | **`100`** | **`100.0%`** | — | — | — | **Direct Trophy EV = `45.20🏆/spin`** |

- **Expected Acquisition & Floor/Ceiling**:
  - **Expected Attempts per Tier** ($1 / P(\text{tier})$):
    - Any Trophy wedge (`w_60` + `w_120` + `w_250` = `39.0%`): **`2.56` spins** on average (`12.50` spins for `+250 JACKPOT`).
    - Any Potion wedge (`w_p20` + `w_pscore` + `w_charm` + `w_p50` = `49.0%`): **`2.04` spins** on average (`8.33` spins for `w_charm`, `12.50` spins for `w_p50`).
    - `+2 Bomba` (`12.0%`): **`8.33` spins** on average.
  - **Pity Timer / Floor / Ceiling**: **None.** Every spin executes an independent memoryless weighted roll (`Math.random()` in live play; deterministic PRNG in simulation). Because all `8` outcomes are strictly positive grants (`>= 60🏆`, `2× bomb`, or `1× potion`) and exact odds are displayed pre-spin, no pity counter or streak clamp is used.

### 3. Pre-Spin Odds Disclosure (`"Ödül Oranları"`)
- `LuckyWheelModal.tsx:300-368` **must** always render the `"Ödül Oranları"` grid (`"8 Ödül • Toplam %100"`) directly beneath the wheel stage before any free, ad, or `90🏆` spin can be triggered.
- Each card computes `((wedge.weight / totalWeight) * 100).toFixed(1)` dynamically from `WHEEL_WEDGES`, ensuring UI percentages cannot drift from runtime roll weights.

### 4. Daily Reset, Ad-Spin Cap & Anti-Clock-Tampering
- **Turkey Timezone Anchor (`TR UTC+3`)**: Both `lastFreeSpinDateKey` and `lastAdSpinDateKey` use `getTurkeyDateKey(now)` (`YYYY-MM-DD` in UTC+3).
- **Monotonic `maxSeenDateKey` Guard (`luckyWheel.ts:152-195`)**:
  - `maxSeenDateKey` tracks the lexicographically highest date among `state.maxSeenDateKey`, `lastFreeSpinDateKey`, and `lastAdSpinDateKey`.
  - If `today < maxSeen` (device clock rolled backward), `canFreeSpinWheel` returns `false` and `getRemainingWheelAdSpins` returns `0`, blocking free/ad spin farming via clock manipulation.
- **Shared Global Ad Budget (`rewardedAds.ts:40`, `LuckyWheelModal.tsx:88`)**:
  - Available ad spins in UI equal `Math.min(remainingAds, getRemainingWheelAdSpins(profile.luckyWheel))`, where `remainingAds = DAILY_REWARDED_AD_LIMIT - watchedToday` (`3/day` global cap across `daily_trophies`, `free_ability`, `classic_revive`, and proposed `wheel_spin`).

### 5. Spin Execution, Visual Reveal & State Persistence
- **Validation Sequence (`applyLuckyWheelSpin`)**:
  1. Check mode eligibility (`canFreeSpinWheel` for `'free'`, `canAdSpinWheel` for `'ad'`, `profile.trophies >= 90` for `'trophies'`); return `null` on failure.
  2. For `'ad'` mode, await `claimRewardedAd(...)` **before** rolling or mutating `LuckyWheelState`; if the ad is closed early, unavailable, or global daily ad limit (`3/day`) is reached, abort with zero spin/reward consumption.
  3. Deduct `90🏆` if `'trophies'` mode, sample `wedgeIndex = pickWeightedWedgeIndex(roll)`, apply reward (`trophies`, `abilities.bomb`, or `potions[id]`), increment `totalSpins`, and update daily date keys.
- **Animation & Audio/Haptic Sync (`LuckyWheelModal.tsx:107-155`, `App.tsx:1303-1321`)**:
  - `5` full rotations (`base + 5 * 360`) plus `360 - (wedgeIndex * 45 + 22.5)` align the rolled wedge under the top-center pointer.
  - `28` audio/haptic ticks (`sound.playWheelTick`, `haptics.selectionTick`) decelerate over `3100ms` (`t = 3100 * progress^2.25`, min `46ms` spacing); CSS disc rotation completes in `3.2s` (`3250ms` UI spin lock).
  - `App.tsx` closes `LuckyWheelModal` at `2750ms` (`2.75s`) via `wheelRevealTimerRef` and opens `RewardRevealModal` with `sound.playNewRecord()` + `haptics.heavy()`. *(Note: `RewardRevealModal` item mapping in `App.tsx:1315-1318` should also display a potion icon/badge rather than a generic `'trophies'` icon when `spun.wedge.potion` is won.)*

### 6. Known Defects & Phase 2 Proposed Fixes (`[PROPOSED FOR USER APPROVAL — PROP-06]`)

> **`[PROPOSED FOR USER APPROVAL — PROP-06]` Lucky Wheel Integrity, Ad Placement & Palette Alignment:**
> Approve the following four coordinated Phase 3 implementation fixes alongside retaining the pre-spin `"Ödül Oranları"` odds disclosure table:
> 1. **`PROP-06a` Dedicated `'wheel_spin'` Ad Placement (`src/systems/rewardedAds.ts`, `src/ui/App.tsx:1283`)**:
>    - **Current Defect:** `App.tsx:1283` calls `claimRewardedAd('daily_trophies')`, consuming a global ad slot while generating a `trophiesAwarded: 10` payload (`REWARDED_AD_OFFERS.daily_trophies`) that `handleSpinLuckyWheel` silently discards—corrupting ad-placement analytics and offer semantics.
>    - **Fix:** Add `'wheel_spin'` to `RewardedAdPlacement` and `REWARDED_AD_OFFERS` (`trophies: 0`, `randomAbility: false`, Turkish copy for Lucky Wheel bonus spin), still governed by `DAILY_REWARDED_AD_LIMIT = 3` and `MAX_DAILY_WHEEL_AD_SPINS = 1`, and update `App.tsx:1283` to call `claimRewardedAd('wheel_spin')`.
> 2. **`PROP-06b` Synchronous Spin-Start Persistence (`src/ui/App.tsx:1299-1320`)**:
>    - **Current Defect / Risk:** Reward persistence relies on `updateProfile` scheduling a React state update (`saveProfile` only fires asynchronously inside `useEffect([profile])` at `App.tsx:668`) while `wheelRevealTimerRef` opens the reveal modal after `2.75s` (`2750ms`). If the app is force-closed or crashes during the `2.75s` spin window before React's commit/effect flushes, the spin state and reward can be lost (or a `90🏆` paid spin outcome bypassed/rerolled).
>    - **Fix:** Call `saveProfile(spun.nextProfile)` **synchronously** immediately upon `applyLuckyWheelSpin` returning non-null (before starting the `2.75s`/`3.25s` spin animation and reveal timer), reserving the timer purely for visual reveal and `RewardRevealModal` presentation. Also dispatch proper potion visuals in `RewardRevealModal` for potion wedges.
> 3. **`PROP-06c` Royal Craft `w_charm` Palette Alignment (`src/systems/luckyWheel.ts:91`, `src/ui/LuckyWheelModal.tsx:47,358`)**:
>    - **Current Defect:** Wedge `w_charm` (`Cephanelik İksiri`) uses legacy violet `#7c3aed`, `#a855f7` flask liquid, `rgba(192, 132, 252, 0.7)` glow, and `#e9d5ff` epic percentage text—violating Art Bible v3.0 Royal Craft zero-purple discipline (paired with `PROP-08d` on `lucky_charm` in `potions.ts`).
>    - **Fix:** Update `w_charm.color` to Royal Craft Forge Orange (`#fb923c`, or `#0ea5e9` Sky Cobalt accent where adjacent slice contrast requires—note adjacent `w_pscore` `#059669` and `w_p50` `#d97706` sit on either side of `w_charm`, making `#0ea5e9` / `#fb923c` clean high-contrast Royal Craft choices) and update `renderWedgeIcon('potion_charm')` + epic odds text tokens accordingly.
> 4. **`PROP-06d` Simulation Cohort Config Alignment (`tools/sim/economySim.ts:1029`)**:
>    - **Current Defect:** Cohort `"Ad-Max F2P (1 Wheel Ad/d cap)"` configures `dailyWheelAdSpins: 3`, which relies on silent clamping to `1/day` inside `applyLuckyWheelSpin` (`MAX_DAILY_WHEEL_AD_SPINS = 1`).
>    - **Fix:** Set `dailyWheelAdSpins: 1` explicitly in `economySim.ts:1029` so cohort configuration matches `MAX_DAILY_WHEEL_AD_SPINS = 1` without silent clamping.

---

## Formulas

### Formula 1: Weighted Wedge Selection & UI Drop Rate (`pickWeightedWedgeIndex`, `getWheelDropRates`)

**Named Expression:**
$$W_{\text{total}} = \sum_{i=0}^{N-1} w_i = 100, \qquad p_i = \frac{w_i}{W_{\text{total}}}, \qquad p_{i,\text{UI}} = \frac{\text{round}\left(1000 \cdot p_i\right)}{10}$$

$$r_{\text{scaled}} = \text{clamp}\left(u,\; 0,\; 0.999999\right) \cdot W_{\text{total}}, \qquad i^* = \min\left\{k \in \{0, \dots, N-1\} \;\middle|\; r_{\text{scaled}} - \sum_{j=0}^{k} w_j \le 0\right\}$$

**Variable Table:**

| Symbol | Type | Range | Description |
|---|---|---|---|
| $N$ | int | `8` | Total wedges in `WHEEL_WEDGES` |
| $w_i$ | int | $\{8, 11, 12, 13, 16, 20\}$ | Weight of wedge $i$ (`src/systems/luckyWheel.ts:41-115`) |
| $W_{\text{total}}$ | int | `100` | Sum of all wedge weights |
| $p_i$ | float | $[0.08, 0.20]$ | Exact probability of landing on wedge $i$ |
| $p_{i,\text{UI}}$ | float | $[8.0, 20.0]$ | Percentage disclosed in `"Ödül Oranları"` (`getWheelDropRates`) |
| $u$ | float | $[0, 1)$ | Uniform random roll (`Math.random()` or seeded `rng.next()`) |
| $i^*$ | int | $[0, 7]$ | Selected wedge index (falls back to `0` if floating error leaves sum $> 0$) |

**Output Range:** $i^* \in \{0, 1, \dots, 7\}$, exact discrete probability $P(i^* = k) = w_k / 100$ (up to $10^{-6}$ clamp boundary at `0.999999`).

**Worked Example:**
Given $u = 0.635$:
- $r_{\text{scaled}} = 0.635 \times 100 = 63.5$.
- Cumulative weights: $w_0=20$, $+w_1=36$, $+w_2=48$, $+w_3=59$, $+w_4=72 \ge 63.5$.
- First index where $63.5 - \sum_{j=0}^k w_j \le 0$ is $k = \mathbf{4}$ (`w_pscore`: `+%25 Skor İksiri`, weight `13`, `13.0%`).

---

### Formula 2: Expected Value (EV) & Paid Spin Net Trophy Burn

**Named Expression:**
$$\text{EV}_{\text{trophy}} = \sum_{i=0}^{7} p_i \cdot T_i = 0.20(60) + 0.11(120) + 0.08(250) = 45.20\text{🏆/spin}$$

$$\text{EV}_{\text{net\_paid\_trophy}} = \text{EV}_{\text{trophy}} - C_{\text{spin}} = 45.20 - 90 = -44.80\text{🏆/spin}$$

$$\text{EV}_{\text{bomb}} = 0.12 \cdot 2 = 0.24\text{ bombs/spin}, \qquad \text{EV}_{\text{potion}} = 0.16 + 0.13 + 0.12 + 0.08 = 0.49\text{ potions/spin}$$

$$\text{EV}_{\text{value\_eq}} = \text{EV}_{\text{trophy}} + \left(\text{EV}_{\text{bomb}} \cdot 100\right) + \left(p_{\text{charm}} \cdot 205\right) = 45.20 + 24.00 + 24.60 = 93.80\text{🏆 eq. (excl. duration potions)}$$

**Variable Table:**

| Symbol | Type | Value / Range | Description |
|---|---|---|---|
| $T_i$ | int | $\{0, 60, 120, 250\}$ | Direct trophy grant of wedge $i$ |
| $C_{\text{spin}}$ | int | `90` | `LUCKY_WHEEL_TROPHY_COST` (`src/systems/luckyWheel.ts:38`) |
| $\text{EV}_{\text{trophy}}$ | float | `45.20` | Theoretical gross trophy EV per spin |
| $\text{EV}_{\text{net\_paid\_trophy}}$ | float | `-44.80` | Theoretical net trophy delta on a `90🏆` paid spin |
| $\text{EV}_{\text{bomb}}$ | float | `0.24` | Expected `bomb` ability charges per spin (`100🏆` catalog price each) |
| $\text{EV}_{\text{potion}}$ | float | `0.49` | Expected potion drops per spin (`0.16` `+20%`, `0.13` `+25% Score`, `0.12` `lucky_charm`, `0.08` `+50%`) |
| $p_{\text{charm}}$ | float | `0.12` | Weight of `w_charm` (`lucky_charm` = `1 bomb` + `1 rotate` + `1 reroll` = `100 + 35 + 70 = 205🏆`) |

**Output Range & Empirical Audit (`task-4544`, `100,000` spins, `seed = 2026_04_06`):**
- **Empirical Trophy EV:** **`45.355🏆/spin`** (`+0.155🏆` vs. `45.20🏆` theoretical).
- **Empirical Paid Net Trophy EV (`@90🏆`):** **`-44.645🏆/spin`** (strictly trophy-deflationary; zero infinite-loop trophy exploit).
- **Max Probability Deviation across all 8 wedges:** **`0.231%`**.

**Worked Example:**
A cosmetic-saturated player spends `900🏆` on **`10` paid spins**:
- Expected direct trophies returned: $10 \times 45.20 = \mathbf{452\text{🏆}}$ (net trophy sink = **`-448🏆`**).
- Expected consumables gained alongside that `448🏆` burn: **`2.4` Bombs** (`240🏆` value), **`1.2` Cephanelik İksiri** (`246🏆` value), **`1.6` Altın Kupa İksiri (`+20%`)**, **`0.8` İmparator İksiri (`+50%`)**, and **`1.3` Zümrüt Skor İksiri (`+25%`)**.

---

### Formula 3: Daily Reset & Monotonic Ad-Spin Eligibility (`canFreeSpinWheel`, `getRemainingWheelAdSpins`)

**Named Expression:**
$$d_{\text{today}}(t) = \text{UTCDateString}\left(t + 3\text{h}\right), \qquad d_{\max} = \max\left(d_{\text{maxSeen}},\; d_{\text{lastFree}},\; d_{\text{lastAd}}\right)$$

$$I_{\text{free\_ready}} = \mathbb{I}\left(d_{\text{today}} \ge d_{\max} \land d_{\text{lastFree}} \neq d_{\text{today}}\right)$$

$$N_{\text{ad\_rem\_wheel}} = \begin{cases} 0 & \text{if } d_{\text{today}} < d_{\max} \\ \max\left(0,\; L_{\text{wheel\_ad}} - \mathbb{I}(d_{\text{lastAd}} = d_{\text{today}}) \cdot c_{\text{ad\_today}}\right) & \text{otherwise} \end{cases}$$

$$N_{\text{ad\_UI}} = \min\left(N_{\text{ad\_global\_rem}},\; N_{\text{ad\_rem\_wheel}}\right)$$

**Variable Table:**

| Symbol | Type | Range | Description |
|---|---|---|---|
| $t$ | epoch ms | $[0, \infty)$ | Current system timestamp (`now`) |
| $d_{\text{today}}$ | string | `YYYY-MM-DD` | Turkey calendar date (`TR UTC+3`) |
| $d_{\max}$ | string | `YYYY-MM-DD` | Monotonic highest seen wheel date (`maxSeenDateKey`) |
| $L_{\text{wheel\_ad}}$ | int | `1` | `MAX_DAILY_WHEEL_AD_SPINS` (`luckyWheel.ts:39`) |
| $c_{\text{ad\_today}}$ | int | $[0, \infty)$ | `adSpinsToday` recorded for `lastAdSpinDateKey` |
| $N_{\text{ad\_global\_rem}}$ | int | $[0, 3]$ | Remaining global ads under `DAILY_REWARDED_AD_LIMIT = 3` |
| $N_{\text{ad\_UI}}$ | int | $\{0, 1\}$ | Ad spins actually exposed in `LuckyWheelModal` |

**Output Range:** $I_{\text{free\_ready}} \in \{0, 1\}$, $N_{\text{ad\_rem\_wheel}} \in \{0, 1\}$, $N_{\text{ad\_UI}} \in \{0, 1\}$.

**Worked Example:**
Player used their `1` daily free spin and `1` wheel ad spin on `2026-12-17` (`d_max = '2026-12-17'`, `c_ad_today = 1`), then rolls device clock back to `2026-12-16`:
- Because $d_{\text{today}} = \text{'2026-12-16'} < d_{\max} = \text{'2026-12-17'}$, $I_{\text{free\_ready}} = \mathbf{0}$ and $N_{\text{ad\_rem\_wheel}} = \mathbf{0}$. Clock rollback grants `0` extra spins.

---

### Formula 4: Wheel Target Rotation Angle (`LuckyWheelModal.tsx:144-149`)

**Named Expression:**
$$\Delta\theta = \frac{360^\circ}{8} = 45^\circ, \qquad \theta_{\text{target}}(i^*) = 360^\circ - \left(i^* \cdot 45^\circ + 22.5^\circ\right)$$

$$\theta_{\text{next}} = \left\lceil \frac{\theta_{\text{prev}}}{360^\circ} \right\rceil \cdot 360^\circ + 5 \cdot 360^\circ + \theta_{\text{target}}(i^*)$$

**Variable Table:**

| Symbol | Type | Range | Description |
|---|---|---|---|
| $i^*$ | int | $[0, 7]$ | Rolled wedge index returned by `applyLuckyWheelSpin` |
| $\theta_{\text{prev}}, \theta_{\text{next}}$ | float (deg) | $[0, \infty)$ | Cumulative CSS rotation angle on `.luxury-wheel-disc` |
| $\theta_{\text{target}}(i^*)$ | float (deg) | $[22.5, 337.5]$ | Angle bringing wedge $i^*$ center directly beneath the `0°` top pointer |

**Output Range:** Always advances forward by at least `5` full revolutions (`1800°`), landing dead-center on slice $i^*$.

**Worked Example:**
Starting from $\theta_{\text{prev}} = 1485^\circ$ and rolling $i^* = 7$ (`w_250` `+250 JACKPOT`):
- $\theta_{\text{target}}(7) = 360 - (7 \cdot 45 + 22.5) = 360 - 337.5 = \mathbf{22.5^\circ}$.
- $\lceil 1485 / 360 \rceil \cdot 360 = 5 \cdot 360 = 1800^\circ$.
- $\theta_{\text{next}} = 1800 + 1800 + 22.5 = \mathbf{3622.5^\circ}$ (`10` full turns + `22.5°`), centering `w_250` under the top pointer.

---

## Edge Cases

- **App Termination or Crash Mid-Spin (`2.75s` Animation Window — `PROP-06b`):** Without synchronous `saveProfile(spun.nextProfile)` at spin start, force-closing between `applyLuckyWheelSpin` and the `2.75s` reveal timeout (or before React flushes `useEffect([profile])`) risks losing the won reward on a free/ad spin or allowing players to inspect/reroll a `90🏆` paid spin. `PROP-06b` mandates synchronous `saveProfile` immediately upon spin start.
- **Global Ad Limit Exhausted Before Wheel Ad Spin (`remainingAds === 0`):** If the player already watched `3` ads today in Shop / Classic Revive / Free Ability, `wheelAdsRemaining = Math.min(0, 1) = 0` hides the `"Video İzle & Çevir"` button, and any direct call to `claimRewardedAd` returns `status: 'limit_reached'` without decrementing `adSpinsToday` (`App.tsx:1285-1289`).
- **Ad Closed Early / Offline / Web Production (`!granted`):** `App.tsx:1285-1289` clears `wheelSpinning` and returns `null` before `applyLuckyWheelSpin` is called; `profile.luckyWheel.adSpinsToday` and `remainingToday` remain untouched.
- **Double-Tap / Concurrent Spin Guard & Back-Button Lock:** Both `App.tsx:1276` (`if (wheelSpinning) return null`) and `LuckyWheelModal.tsx:134` (`if (spinning) return`) reject simultaneous taps, while `App.tsx:769` (`if (wheelSpinning) return`) blocks Android hardware Back dismissal mid-spin.
- **`0.0` / `1.0` Boundary RNG Rolls:** `pickWeightedWedgeIndex` clamps `randomRoll` to `[0, 0.999999]` (`luckyWheel.ts:212`), ensuring `0` selects `w_60` (`index 0`) and `0.999999` selects `w_250` (`index 7`) without out-of-bounds access.
- **Device Clock Tampering (Backward & Forward):** Rolling the device clock backward triggers `today < maxSeen` in `canFreeSpinWheel` and `getRemainingWheelAdSpins`, returning `false` / `0`. Rolling forward consumes that future date into `maxSeenDateKey`, locking daily resets until real time catches up past that date.
- **Legacy Profile Migration (`profile.luckyWheel === undefined`):** `syncLuckyWheelState`, `canFreeSpinWheel`, and `getRemainingWheelAdSpins` all safely accept `undefined`, initializing `lastFreeSpinDateKey: null` and `adSpinsToday: 0` cleanly on first spin.
- **Potion Wedge Reward Reveal Icon (`App.tsx:1315-1318`):** Currently `App.tsx` passes `{ kind: 'trophies', label: spun.wedge.label }` to `RewardRevealModal` when `spun.wedge.potion` is defined, displaying a Trophy icon next to a Potion label; `PROP-06b` cleanup adds proper potion visual support in `RewardRevealModal`.

---

## Dependencies

- **Depends On:** `scoring-and-specials.md`, `store-iap.md`, `rewarded-ads.md`
- **Depended On By:** None (Leaf Meta)

---

## Tuning Knobs

| Knob / Constant | Source File | Current Value | Safe Range | Gameplay & Economy Impact / Failure Mode |
|---|---|---|---|---|
| `LUCKY_WHEEL_TROPHY_COST` | `src/systems/luckyWheel.ts:38` | `90🏆` | `75 – 120🏆` | `< 60🏆` flips paid trophy EV positive (infinite trophy loop); `> 120🏆` kills paid sink adoption |
| `MAX_DAILY_WHEEL_AD_SPINS` | `src/systems/luckyWheel.ts:39` | `1 / day` | `1 / day (hard cap)` | `>= 2` creates an arbitrage leak & crowds out `classic_revive` under `DAILY_REWARDED_AD_LIMIT = 3` (authoritative owner; cross-referenced by `rewarded-ads.md`) |
| `WHEEL_WEDGES` Weights (`w_60`..`w_250`) | `src/systems/luckyWheel.ts:41-115` | `20, 16, 12, 11, 13, 12, 8, 8` (`sum = 100`) | Sum `100`; Jackpot `5–10%` | Raising `w_250` or `w_120` pushes `EV_trophy` toward `90🏆`; dropping potions removes sink appeal |
| Direct Trophy Rewards (`w_60`, `w_120`, `w_250`) | `src/systems/luckyWheel.ts:46,74,110` | `60`, `120`, `250🏆` | `40–70`, `100–140`, `200–300🏆` | Sets `EV_trophy = 45.20🏆`; raising Jackpot `> 350🏆` spikes early-game variance |
| `w_bomb` Ability Grant | `src/systems/luckyWheel.ts:65` | `2` (`12.0%`) | `1 – 2` (`8–15%`) | Contributes `0.24` bombs/spin; `>= 3` floods Adventure/Classic bomb economy |
| `unlockWheelAndPass` Gate | `src/ui/HomeScreen.tsx:118` | `totalRuns >= 2` | `1 – 3` runs | `0` overwhelms FTUE; `>= 5` delays D1 retention hook |
| Spin Duration & Reveal Timer | `LuckyWheelModal.tsx:151`, `App.tsx:1320` | `3250ms` modal / `2750ms` reveal | `2200 – 3500ms` | `< 1800ms` weakens anticipation arc; `> 4000ms` feels sluggish on repeat paid spins |

---

## Acceptance Criteria

1. **GIVEN** `WHEEL_WEDGES` in `src/systems/luckyWheel.ts`, **WHEN** `getWheelDropRates()` is computed and `auditLuckyWheel(100_000)` executes, **THEN** all `8` wedge weights sum to `100`, `"Ödül Oranları"` displays exact `%` matching `weight / 100` prior to spinning, empirical trophy EV sits within `±1.0🏆` of `45.20🏆/spin` (`45.355🏆` verified), paid net trophy EV (`@90🏆`) remains strictly negative (`-44.645🏆` verified), and max per-wedge deviation stays `< 0.5%` (`0.231%` verified).
2. **GIVEN** a player with `totalRuns < 2`, **WHEN** `HomeScreen` renders, **THEN** the Lucky Wheel rail button is hidden; **WHEN** `totalRuns >= 2` and `lastFreeSpinDateKey !== today` (TR UTC+3), **THEN** the tile renders with the `"ÜCRETSİZ"` badge.
3. **GIVEN** a player who used today's free spin and/or ad spin (`2026-12-17`), **WHEN** the device clock is rolled back to `2026-12-16`, **THEN** `canFreeSpinWheel` returns `false` and `getRemainingWheelAdSpins` returns `0`.
4. **GIVEN** a player tapping `"Video İzle & Çevir"` (`mode === 'ad'`) under **`PROP-06a`**, **WHEN** `handleSpinLuckyWheel('ad')` executes, **THEN** `claimRewardedAd('wheel_spin')` is invoked (never `'daily_trophies'`), `REWARDED_AD_OFFERS.wheel_spin` awards `0` extra side-trophies, both `DAILY_REWARDED_AD_LIMIT = 3` and `MAX_DAILY_WHEEL_AD_SPINS = 1` are enforced, and closing the ad early consumes `0` spins and grants `0` rewards.
5. **GIVEN** any valid spin (`'free'`, `'ad'`, or `'trophies'` with `trophies >= 90`) under **`PROP-06b`**, **WHEN** `applyLuckyWheelSpin` succeeds, **THEN** `saveProfile(spun.nextProfile)` commits synchronously to storage **before** the `2.75s` reveal timer or `3.25s` wheel animation runs, so closing or killing the app mid-spin preserves the exact rolled outcome and spent/daily state.
6. **GIVEN** wedge `w_charm` (`Cephanelik İksiri`) rendered on the wheel disc and `"Ödül Oranları"` grid under **`PROP-06c`**, **WHEN** `WHEEL_WEDGES` and `LuckyWheelModal.tsx` are inspected, **THEN** zero legacy purple hexes (`#7c3aed`, `#a855f7`, `#c084fc`, `#e9d5ff`) remain, replaced by Royal Craft Forge Orange / Sky Cobalt tokens (`#fb923c` / `#0ea5e9`).
7. **GIVEN** cohort `"Ad-Max F2P (1 Wheel Ad/d cap)"` in `tools/sim/economySim.ts` under **`PROP-06d`**, **WHEN** `runEconomySim()` executes, **THEN** `dailyWheelAdSpins` is explicitly configured to `1` (matching `MAX_DAILY_WHEEL_AD_SPINS = 1` without relying on silent clamping).
