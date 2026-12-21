# System GDD: Rewarded Ads & Consent

- **System ID:** System #8 (`Rewarded Ads` / *Ödüllü Video Reklamlar ve İzin*)
- **Layer:** Monetization & Compliance (`P1`)
- **Status:** `Designed` *(Phase 2 Systems Design — pending Phase 2 Gate & user sign-off on `[PROPOSED FOR USER APPROVAL]` items `PROP-06` and `PROP-08`)*
- **Package ID:** `com.kuboclash.game`
- **Last Updated:** 2026-12-17
- **Primary Code Truth Sources:**
  - `src/systems/rewardedAds.ts` (`RewardedAdPlacement`, `RewardedAdConfig`, `RewardedAdState`, `RewardedAdOutcome`, `DAILY_REWARDED_AD_LIMIT`, `TEST_ADMOB_REWARDED_UNIT_ID`, `PROD_ADMOB_REWARDED_UNIT_ID`, `REWARDED_AD_OFFERS`, `ABILITY_POOL`, `isLocalDevWebSandbox`, `resolveAdMobRewardedConfig`, `initializeAdMobAndConsent`, `preloadRewardedAd`, `openAdPrivacyOptions`, `getTurkeyDateKey`, `loadRewardedAdState`, `saveRewardedAdState`, `getRemainingRewardedAds`, `claimRewardedAd`)
  - `src/engine/board.ts` (`applyRoyalShockRevive`)
  - `src/systems/economy.ts` (`ABILITY_CATALOG`)
  - `src/systems/luckyWheel.ts` (`MAX_DAILY_WHEEL_AD_SPINS`, `canAdSpinWheel`, `getRemainingWheelAdSpins`, `applyLuckyWheelSpin`)
  - `src/ui/App.tsx` (`initializeAdMobAndConsent` mount hook, `handleSpinLuckyWheel`, `handleClaimRewardedAd`, `PlayArena` `onWatchAbilityAd`)
  - `src/ui/ShopScreen.tsx` (`triggerOptInAd`, Bundles tab `daily_trophies` CTA, Abilities tab `free_ability` CTA)
  - `src/ui/SettingsModal.tsx` (`handleAdPrivacy`, `openAdPrivacyOptions`)
  - `src/ui/PlayArena.tsx` (`restockAbility`, `handleDeadlockGameOver`, `endModalCollapsed`)
  - `src/systems/__tests__/antiTamper.test.ts` (`rewardedAds` monotonic clock guard & prod web sandbox restriction tests)
- **Linked Anchors:** [systems-index.md](file:///C:/Users/Furka/.gemini/antigravity/scratch/kuboclash-repo/design/gdd/systems-index.md), [game-pillars.md](file:///C:/Users/Furka/.gemini/antigravity/scratch/kuboclash-repo/design/gdd/game-pillars.md), [PHASE0_BALANCE_AUDIT.md](file:///C:/Users/Furka/.gemini/antigravity/scratch/kuboclash-repo/docs/PHASE0_BALANCE_AUDIT.md), [PHASE0_SECURITY_AUDIT.md](file:///C:/Users/Furka/.gemini/antigravity/scratch/kuboclash-repo/docs/PHASE0_SECURITY_AUDIT.md), [ECONOMY.md](file:///C:/Users/Furka/.gemini/antigravity/scratch/kuboclash-repo/docs/ECONOMY.md)

---

## Summary

The **Rewarded Ads & Consent** system governs all opt-in video monetization, Google AdMob SDK initialization, UMP GDPR consent collection, daily cap enforcement, and environment-isolated ad unit routing in KuboClash. Aligned strictly with **Pillar 4 (2-Minute Respect & Honest Economy)**, KuboClash enforces **zero forced interstitial ads** anywhere in the game and bounds all opt-in rewarded video views inside a shared **`DAILY_REWARDED_AD_LIMIT = 3`** daily cap anchored to Turkey time (`TR UTC+3`) with a monotonic `maxSeenDateKey` anti-clock-tampering guard (`kuboclash_rewarded_ads_v1`). Native AdMob initializes with `MaxAdContentRating.General`, triggers Google UMP consent (`AdmobConsentStatus.REQUIRED -> showConsentForm()`), separates Google test unit IDs (`DEV`) from production IDs (`PROD`), restricts web sandbox grants strictly to local dev (`isLocalDevWebSandbox`), and grants rewards solely upon `RewardAdPluginEvents.Rewarded` + completion.

Phase 0/1 audits identified four concrete defects that this Phase 2 specification documents alongside two coordinated remediation proposals (**`PROP-06`** and **`PROP-08`**):
1. **`PROP-06` (`App.tsx:1283`):** Lucky Wheel ad spins currently invoke `claimRewardedAd('daily_trophies')`, consuming a daily ad slot and discarding `+10🏆` instead of routing through a dedicated `'wheel_spin'` placement (`MAX_DAILY_WHEEL_AD_SPINS = 1`).
2. **`PROP-08` (`App.tsx:1940-1956` vs `ShopScreen.tsx`):** `ShopScreen` grants `outcome.abilityAwarded` (uniform 1/3 random roll across `['rotate', 'reroll', 'bomb']`), whereas `PlayArena` ignores `outcome.abilityAwarded` and grants whichever empty ability slot was clicked.
3. **`PROP-08` (`rewardedAds.ts:193`, `board.ts:296`):** `classic_revive` (`applyRoyalShockRevive` center `4×4` clear) is defined in `REWARDED_AD_OFFERS` and the engine, but remains completely unwired in `PlayArena.tsx`.
4. **Client Clock Authority (`SEC-P1-07`, `SEC-P0-03`):** `rewardedAds.ts` relies on local `Date.now()` + `maxSeenDateKey` in unsigned `localStorage`; Phase 3 server hardening must anchor daily resets to `/api/session` `UTC+3` server time.

---

## Overview

### Scope & Responsibilities
1. **SDK Initialization, Family Rating & UMP GDPR Consent (`initializeAdMobAndConsent`, `openAdPrivacyOptions`)**:
   - Initializes `@capacitor-community/admob` once per native session (`adMobInitPromise` singleton) with `MaxAdContentRating.General` and environment-appropriate `initializeForTesting`.
   - Executes Google UMP `requestConsentInfo()` and displays `showConsentForm()` whenever `isConsentFormAvailable && status === AdmobConsentStatus.REQUIRED`, failing non-blockingly when offline so startup never stalls.
   - Exposes `openAdPrivacyOptions()` in **Settings -> Account** (`SettingsModal.tsx:430-433`) so EU/UK users can revoke or modify consent via `AdMob.showPrivacyOptionsForm()`.
2. **Environment & Sandbox Isolation (`resolveAdMobRewardedConfig`, `isLocalDevWebSandbox`)**:
   - Prevents accidental production test-ad leaks or web-browser free-reward exploits by strictly gating unit IDs and `isTesting` flags on Vite `DEV` / `PROD` env flags and `Capacitor.isNativePlatform()`.
3. **Completion-Only Reward Execution (`claimRewardedAd`)**:
   - Enforces the shared `3/day` cap before presenting an ad, attaches `RewardAdPluginEvents.Rewarded`, preloads the next rewarded video after display, and aborts with zero counter consumption if the user closes early or the ad fails to load.
4. **Economic Role & Placement Governance**:
   - Provides a controlled, non-coercive opt-in faucet (`10🏆` in Store, `1` tactical ability, `1` daily Lucky Wheel spin, or `1` Classic board rescue per run) that supplements core play without enabling ad-farming arbitrage or Pay-to-Win VS interference.

### Placement & Access Matrix

| Placement ID (`RewardedAdPlacement`) | Code Status | Entry Point(s) | Exact Reward Payload | Mode / Sub-Cap |
|---|---|---|---|---|
| `'daily_trophies'` | **Live** (`rewardedAds.ts:181`) | `ShopScreen.tsx:392` (*Bundles* tab promo button) | **`+10🏆`** (`trophies: 10`) | Global `3/day` cap (`<= 30🏆/day` max) |
| `'free_ability'` | **Live — Parity Defect** (`rewardedAds.ts:187`) | `ShopScreen.tsx:863` (*Abilities* tab) & `PlayArena.tsx:2857` (*Quick Ability Restock Sheet*) | **Current:** `ShopScreen` = uniform `1/3` random (`rotate` / `reroll` / `bomb`); `PlayArena` = clicked slot.<br>**`PROP-08`:** Unified contract (targeted or explicit `1/3` roll) | Global `3/day` cap; excluded from `vs` |
| `'classic_revive'` | **Dead / Unwired** (`rewardedAds.ts:193`, `board.ts:296`) | **`PROP-08` [PROPOSED]:** `PlayArena.tsx` on Classic deadlock (`!isTrialMode`, non-timed) | `applyRoyalShockRevive(grid)` clears center `4×4` (`r=2..5, c=2..5`); preserves `score`, `streak`, `graceUsed` | **`1/run`** max in Classic; shares global `3/day` cap; excluded from `sprint_60`, Adventure, VS |
| `'wheel_spin'` | **`PROP-06` [PROPOSED]** *(Currently calls `'daily_trophies'` at `App.tsx:1283`)* | `LuckyWheelModal` (`handleSpinLuckyWheel('ad')`) | `trophies: 0, randomAbility: false`; unlocks `1` weighted spin on `WHEEL_WEDGES` | **`MAX_DAILY_WHEEL_AD_SPINS = 1/day`** inside global `3/day` cap; `totalRuns >= 2` |

---

## Player Fantasy

Rewarded ads in KuboClash follow a **"Respectful Bonus Contract" (Pillar 4)** rather than an interruption loop:
- **Zero Ambush Trust (*Submission — Pillar 4*):** *"I can finish a full Classic run, retry an Adventure stage, or jump between VS duels without ever getting ambushed by a surprise video interstitial between screens."*
- **Earned Second Wind (*Skill-Earned Rhythm — Pillar 1*):** *"When my Classic board finally locks up during a hot high-score run, I get one clean, honest choice to watch a short opt-in video for a Golden Shock (`4×4` center clear) — or tap `×` to inspect my final board and move on."*
- **Clear Value Exchange (*Transparency — Pillar 3 & 4*):** *"Every watch button shows my remaining `X/3` daily allowance upfront, never takes away my reward slot if an ad fails, and gives me exact control over my ad privacy preferences in Settings."*

---

## Detailed Rules

### 1. Zero Interstitial Policy & Opt-In Trigger Discipline
- **No Forced Interstitials:** KuboClash contains zero interstitial or banner ad placements (`AdMob.showInterstitial` / `showBanner` are never imported or called). Every ad view requires an explicit user tap on a clearly labeled rewarded video CTA (`FilmRewardIcon` + reward label + remaining daily quota).
- **Competitive Isolation (Pillar 3):** Rewarded ads are **never** offered or redeemable inside active 1v1 VS matches (`PlayArena.tsx:2817` explicitly gates `restockAbility` with `mode !== 'vs'`, and `'classic_revive'` is restricted strictly to non-timed Classic runs).

### 2. SDK Initialization, Content Rating & UMP GDPR Consent (`rewardedAds.ts:105-178`)
1. **Startup Sequence (`App.tsx:471-472 -> initializeAdMobAndConsent()`):**
   - Immediately returns as a safe no-op on web/test environments (`typeof window === 'undefined' || !Capacitor.isNativePlatform()`).
   - Deduplicates concurrent calls via `adMobInitPromise`; resets `adMobInitPromise = null` on transient initialization error so subsequent `claimRewardedAd` or `openAdPrivacyOptions` calls can retry cleanly.
   - Calls `AdMob.initialize({ initializeForTesting: isTesting, maxAdContentRating: MaxAdContentRating.General })` — locking ad inventory to family-safe **General** content ratings across all builds.
2. **UMP Consent Check:**
   - Calls `AdMob.requestConsentInfo()`.
   - If `consentInfo.isConsentFormAvailable && consentInfo.status === AdmobConsentStatus.REQUIRED`, awaits `AdMob.showConsentForm()`.
   - Failures during `requestConsentInfo()` or `showConsentForm()` (e.g., offline boot or UMP service timeout) are caught non-blockingly so core offline puzzle play remains uninterrupted.
3. **Background Preload:**
   - Fires `void preloadRewardedAd()` immediately after consent check (`rewardedAds.ts:133`) and again immediately after `AdMob.showRewardVideoAd()` returns (`rewardedAds.ts:344`), keeping ad open latency near-zero on mobile.
4. **User-Initiated Privacy Preferences (`SettingsModal.tsx:122-127, 430-433`):**
   - Tapping **Settings -> Account -> Ad Preferences** calls `openAdPrivacyOptions()`, which awaits `initializeAdMobAndConsent()` and opens `AdMob.showPrivacyOptionsForm()`. On non-native web or if UMP privacy options are unavailable, returns `'unavailable'` and displays a warning toast (`settings_ad_preferences_unavailable`).

### 3. Build Environment & Unit ID Separation (`rewardedAds.ts:43-99`)
- **AdMob Unit Resolution (`resolveAdMobRewardedConfig`):**
  - **`DEV` or non-`PROD` (`env.DEV === true || env.DEV === 'true' || !isProd`):** Always resolves to Google's official Android Rewarded Test Unit ID **`ca-app-pub-3940256099942544/5224354917`** (`TEST_ADMOB_REWARDED_UNIT_ID`) with **`isTesting: true`**.
  - **`PROD` (`isProd && !isDev`):** Resolves to `env.VITE_ADMOB_REWARDED_ID?.trim() || PROD_ADMOB_REWARDED_UNIT_ID` (`ca-app-pub-4891546606059045/7236670103`) with **`isTesting: false`**.
- **Web Sandbox Gate (`isLocalDevWebSandbox`):**
  - Returns `true` **only** when `!Capacitor.isNativePlatform() && isDev && !isProd`.
  - On production web builds (`PROD === true`, `!Capacitor.isNativePlatform()`), `claimRewardedAd` immediately returns `{ granted: false, status: 'unavailable', mode: 'sandbox', remainingToday }` without modifying `watchedToday` (verified by `antiTamper.test.ts:210-223`).

### 4. Daily Cap, Turkey Timezone Reset & Monotonic Clock Guard (`rewardedAds.ts:38-40, 202-289`)
- **Global Shared Cap:** `DAILY_REWARDED_AD_LIMIT = 3` per Turkey calendar day (`YYYY-MM-DD` at `UTC+3`, `TR_OFFSET_MS = 10,800,000 ms`), persisted in `localStorage['kuboclash_rewarded_ads_v1']`.
- **Shared Across All Placements:** Watching any rewarded ad (`daily_trophies`, `free_ability`, `classic_revive`, or proposed `wheel_spin`) increments the single `watchedToday` counter by `1`.
- **Monotonic `maxSeenDateKey` Anti-Tamper Guard:**
  - `loadRewardedAdState(now)` computes `prevMax = max(parsed.maxSeenDateKey, parsed.dateKey)`.
  - If `today < prevMax` (device clock rolled backward), the guard preserves `dateKey: prevMax` and the existing `watchedToday` count rather than resetting to `0`.
  - If `today > prevMax`, `watchedToday` resets cleanly to `0` and `maxSeenDateKey` advances to `today`.
  - **Phase 3 Server Time Dependency (`SEC-P1-07`):** Because `now = new Date()` currently reads the local device clock and `kuboclash_rewarded_ads_v1` is unsigned `localStorage`, advancing the clock forward by `+1 day` or wiping storage can bypass the local cap. Phase 3 hardening anchors daily date keys to server `/api/session` `UTC+3` timestamps.

### 5. Completion-Only Grant Lifecycle (`claimRewardedAd`, `rewardedAds.ts:291-413`)
1. Load `state = loadRewardedAdState(now)` and verify platform eligibility (`nativeAvailable || isLocalDevWebSandbox()`).
2. Verify `state.watchedToday < state.dailyLimit`; otherwise return `status: 'limit_reached'` (`granted: false`).
3. On native (`nativeAvailable === true`):
   - Await `initializeAdMobAndConsent()`.
   - Register `AdMob.addListener(RewardAdPluginEvents.Rewarded, () => { earnedReward = true; })`.
   - If `!rewardAdPreloaded`, call `AdMob.prepareRewardVideoAd({ adId, isTesting })`.
   - Clear `rewardAdPreloaded = false`, await `rewardItem = AdMob.showRewardVideoAd()`, and immediately start background `void preloadRewardedAd()`.
   - Evaluate `rewardConfirmed = earnedReward || (Boolean(rewardItem) && Number(rewardItem.amount) > 0)`.
   - If `!rewardConfirmed` or any exception is thrown (ad closed early, fill failure, network drop): return `status: 'error'`, `granted: false`, keeping `watchedToday` unchanged. Remove the listener cleanly in `finally`.
4. Only after completion is confirmed:
   - Compute `trophiesAwarded` and `abilityAwarded` from `REWARDED_AD_OFFERS[placement]`.
   - Increment `watchedToday + 1`, update `lastWatchedAt = now.getTime()`, advance `maxSeenDateKey`, and call `saveRewardedAdState(nextState)`.
   - Return `granted: true`, `status: 'granted'`, and updated `remainingToday`.

### 6. Reward Output Table & Probability Distribution
All probabilistic and deterministic placement outputs are specified explicitly below:

| Placement | Output / Outcome | Probability / Rate | Condition or Weight | Store-Equiv. Value (`🏆`) | Notes |
|---|---|---:|---|---:|---|
| `'daily_trophies'` | `+10🏆` (`trophiesAwarded = 10`) | `100.0%` | Completion confirmed; `watchedToday < 3` | `10🏆` | Deterministic Shop Bundles promo grant (`<= 30🏆/day`). |
| `'free_ability'` *(Random Roll — `ShopScreen` current & `PROP-08` Option A)* | `+1 Döndür` (`rotate`) | **`33.33%`** (`1/3`) | `ABILITY_POOL[0]`, `rng ∈ [0, 1/3)` | `35🏆` | Uniform 3-way roll (`0.333` each); expected value = **`68.33🏆/ad`**. |
| `'free_ability'` | `+1 Parça Yenile` (`reroll`) | **`33.33%`** (`1/3`) | `ABILITY_POOL[1]`, `rng ∈ [1/3, 2/3)` | `70🏆` | Uniform 3-way roll. |
| `'free_ability'` | `+1 3×3 Bomba` (`bomb`) | **`33.33%`** (`1/3`) | `ABILITY_POOL[2]`, `rng ∈ [2/3, 1)` | `100🏆` | Uniform 3-way roll. |
| `'classic_revive'` *(`PROP-08`)* | Center `4×4` Clear (`rows 2..5, cols 2..5`) | `100.0%` | Non-timed Classic deadlock; `revivesUsed === 0` (`max 1/run`) | Run continuation *(non-currency)* | Preserves `score`, `streak`, `graceUsed`; deals fresh tray if needed (`canAnyPieceFit`). |
| `'wheel_spin'` *(`PROP-06`)* | Delegates to `WHEEL_WEDGES` (`8` wedges, `sum = 100`) | `100.0%` *(per wedge `8%–20%`)* | `totalRuns >= 2`; `adSpinsToday < 1`; `watchedToday < 3` | `45.20🏆` trophy EV + `0.24` bomb + `0.49` potion (`~93.80🏆+` total EV) | See [lucky-wheel.md](file:///C:/Users/Furka/.gemini/antigravity/scratch/kuboclash-repo/design/gdd/lucky-wheel.md) for full 8-wedge table. |

- **Expected Acquisition (`'free_ability'` Uniform Pool):**
  - Any ability: **`1.0` completed ad** (`100%`).
  - Specific target ability (e.g., `bomb`): **$1 / (1/3) = 3.0$ completed ads** on average (`1` full daily global quota of `3` ads).
- **Floor / Ceiling:**
  - **Ceiling:** `DAILY_REWARDED_AD_LIMIT = 3/day` across all placements; `MAX_DAILY_WHEEL_AD_SPINS = 1/day` on Lucky Wheel; `1/run` on `classic_revive`.
  - **Pity Timer:** None required for `'free_ability'` because every outcome is a direct playable consumable (`35–100🏆` value) and daily attempts cap at `3`.

---

### 7. Known Defects & Phase 2 Proposed Changes (`[PROPOSED FOR USER APPROVAL]`)

> **`[PROPOSED FOR USER APPROVAL — PROP-06]` Dedicated `'wheel_spin'` Ad Placement (`rewardedAds.ts`, `App.tsx:1283`):**
> - **Current Code Defect:** In `App.tsx:1283`, `handleSpinLuckyWheel('ad')` calls `claimRewardedAd('daily_trophies')`, decrementing `DAILY_REWARDED_AD_LIMIT` while generating a `trophiesAwarded: 10` payload that `handleSpinLuckyWheel` silently discards.
> - **Proposed Change:**
>   1. Extend `RewardedAdPlacement` to `'daily_trophies' | 'free_ability' | 'classic_revive' | 'wheel_spin'`.
>   2. Register `REWARDED_AD_OFFERS.wheel_spin = { placement: 'wheel_spin', title: 'Şans Çarkı Çevirme', subtitle: 'Kısa video izle, günlük bonus Şans Çarkı hakkı kazan', trophies: 0, randomAbility: false }` and return a dedicated confirmation message on completion.
>   3. Update `App.tsx:1283` to call `await claimRewardedAd('wheel_spin')` and trigger `applyLuckyWheelSpin(profile, 'ad', now, roll)` strictly after `outcome.granted === true` (paired with `PROP-06b` synchronous `saveProfile` persistence).
>   4. Enforce `MAX_DAILY_WHEEL_AD_SPINS = 1` inside the shared `DAILY_REWARDED_AD_LIMIT = 3` budget.

> **`[PROPOSED FOR USER APPROVAL — PROP-08]` Classic Revive Wiring & `'free_ability'` Parity Alignment (`PlayArena.tsx`, `App.tsx:1940-1956`, `ShopScreen.tsx`):**
> 1. **Wire `'classic_revive'` (`applyRoyalShockRevive` — `board.ts:296`, `rewardedAds.ts:193`):**
>    - **Scope:** Available **only** in standard Classic and non-timed `bomb_rain` Live Events (`mode === 'classic' && !isTrialMode && liveEvent?.id !== 'sprint_60'`), capped strictly at **`max 1 revive per run`** (`classicReviveUsed === false`) and gated by `remainingAds > 0`. Never offered in Adventure (`maxMoves`/deadlock ends stage) or 1v1 VS.
>    - **UX Flow (Feedback #38 Compliance):** On Classic deadlock (`!canAnyPieceFit`), `PlayArena` triggers the existing `1100ms` delayed loss-board reveal (`deadlockNotice`) so the player clearly sees the final board state first. When `remainingAds > 0 && !classicReviveUsed`, present a **dismissible bottom revive card** (`Altın Şok Kurtarma — Merkez 4×4 Temizle`) with an explicit `×` close / `Tahtayı Gör` affordance that collapses straight to the normal end-of-run flow without penalty.
>    - **Resolution on Ad Completion (`outcome.granted === true`):** Execute `applyRoyalShockRevive(grid)` (clears filled cells in rows `2..5`, cols `2..5` with **zero** move score, streak gain, or `gold_cup` bonus payout), preserve `score`, `currentStreak`, and `streakGraceUsed`, check `canAnyPieceFit(revivedGrid, tray)` (if existing tray pieces still fail to fit, deal a fresh `S_3`-validated tray via `generateTray`), mark `classicReviveUsed = true`, and resume play.
>    - **Abandon / Decline:** If the player declines or closes the ad early (`!outcome.granted`), consume `0` daily ad slots and proceed immediately to `calculateClassicTrophies` / `onClassicFinish` (`endState: 'classic_over'`).
> 2. **Align `'free_ability'` Parity (`App.tsx:1940-1956` vs `ShopScreen.tsx:260-269, 863`):**
>    - **Current Code Defect:** `ShopScreen` calls `handleClaimRewardedAd('free_ability')` which awards `outcome.abilityAwarded` (uniform 1/3 random roll across `rotate`, `reroll`, `bomb`), whereas `PlayArena`'s `onWatchAbilityAd(ab)` calls `claimRewardedAd('free_ability')`, discards `outcome.abilityAwarded`, and unconditionally awards the clicked slot `ab` (allowing deterministic `100🏆` `bomb` farming inside `PlayArena` while `ShopScreen` averages `68.33🏆`).
>    - **Proposed Resolution (Choose One Unified Contract — Option A Recommended):**
>      - **Option A (Recommended — Targeted PlayArena + Transparent Shop):** Update `claimRewardedAd('free_ability', ..., targetAbility?: AbilityType)` so `PlayArena` quick-restock explicitly passes `restockAbility` (`+1` of the exact needed tactical tool without RNG waste in a deadlock emergency), while `ShopScreen` either displays and rolls the uniform `1/3` random pool (`33.3%` each, `68.33🏆` EV) **or** lets the player pick which ability card to watch for. Either way, `App.tsx` **must** stop discarding `outcome.abilityAwarded` and both UI surfaces must accurately state what the ad grants before playback.
>      - **Option B (Strict Random Parity):** Update `PlayArena` quick-restock copy to `"+1 Rastgele Yetenek Kazan"` and grant `outcome.abilityAwarded` in `App.tsx:1945-1951` (discarding the `ab` override). *(Inferior UX mid-game when the player specifically needs a `bomb` or `rotate` to avoid losing.)*
>    - **Shop Delay Cleanup (`ShopScreen.tsx:264`):** Remove the hardcoded `await new Promise((r) => window.setTimeout(r, 900))` pre-ad wait on native builds so `AdMob.showRewardVideoAd()` launches immediately on tap (`900ms` simulated wait retained only in `isLocalDevWebSandbox()` if needed for visual feedback).

---

## Formulas

### Formula 1: Turkey Date Key & Monotonic Daily Cap (`getTurkeyDateKey`, `loadRewardedAdState`)

**Named Expression:**
$$d_{\text{today}}(t) = \text{UTCDateString}\left(t + 10{,}800{,}000\text{ ms}\right), \qquad d_{\max} = \max\left(d_{\text{maxSeen}},\; d_{\text{stored}}\right)$$

$$c_{\text{watched}}(t) = \begin{cases} c_{\text{stored}} & \text{if } d_{\text{today}}(t) \le d_{\max} \\ 0 & \text{if } d_{\text{today}}(t) > d_{\max} \end{cases}$$

$$N_{\text{rem}}(t) = \max\left(0,\; L_{\text{global}} - c_{\text{watched}}(t)\right), \qquad N_{\text{wheel\_rem}}(t) = \min\left(N_{\text{rem}}(t),\; L_{\text{wheel\_ad}} - c_{\text{wheel\_today}}\right)$$

**Variable Table:**

| Symbol | Type | Range / Constant | Description |
|---|---|---|---|
| $t$ | epoch ms | $[0, \infty)$ | Current system timestamp (`now.getTime()`) |
| $d_{\text{today}}$ | string | `YYYY-MM-DD` | Turkey calendar date (`UTC+3`) |
| $d_{\text{stored}}, d_{\text{maxSeen}}$ | string | `YYYY-MM-DD` | Stored `dateKey` and monotonic `maxSeenDateKey` in `kuboclash_rewarded_ads_v1` |
| $L_{\text{global}}$ | int | `3` | `DAILY_REWARDED_AD_LIMIT` (`rewardedAds.ts:40`) |
| $L_{\text{wheel\_ad}}$ | int | `1` | `MAX_DAILY_WHEEL_AD_SPINS` (`luckyWheel.ts:39`) |
| $c_{\text{watched}}$ | int | $[0, 3]$ | Global rewarded ads completed in active day window |
| $N_{\text{rem}}$ | int | $[0, 3]$ | Remaining global rewarded ad slots (`getRemainingRewardedAds`) |
| $N_{\text{wheel\_rem}}$ | int | $\{0, 1\}$ | Remaining Lucky Wheel ad spins exposed in UI |

**Output Range:** $N_{\text{rem}} \in \{0, 1, 2, 3\}$; $N_{\text{wheel\_rem}} \in \{0, 1\}$. Turning the clock backward ($d_{\text{today}} < d_{\max}$) never resets $c_{\text{watched}}$.

**Worked Example:**
On `2026-12-17` (`TR UTC+3`), a player watches `1` `'wheel_spin'` ad and `1` `'daily_trophies'` ad ($c_{\text{watched}} = 2$, $c_{\text{wheel\_today}} = 1$, $d_{\max} = \text{'2026-12-17'}$).
- $N_{\text{rem}} = \max(0, 3 - 2) = \mathbf{1}$ remaining ad (usable for `'daily_trophies'`, `'free_ability'`, or `'classic_revive'`), while $N_{\text{wheel\_rem}} = \min(1, 1 - 1) = \mathbf{0}$.
- If the device clock is set back to `2026-12-16` ($d_{\text{today}} < d_{\max}$): $c_{\text{watched}}$ remains $\mathbf{2}$, $N_{\text{rem}} = \mathbf{1}$ (cannot regain the 2 spent slots).

---

### Formula 2: `'free_ability'` Uniform Pool Selection & Store-Equivalent Expected Value (`rewardedAds.ts:380-382`)

**Named Expression:**
$$u_{\text{clamped}} = \min\left(0.999,\; \max\left(0,\; u\right)\right), \qquad k = \min\left(2,\; \left\lfloor u_{\text{clamped}} \cdot 3 \right\rfloor\right)$$

$$\text{EV}_{\text{ability\_random}} = \frac{P_{\text{rotate}} + P_{\text{reroll}} + P_{\text{bomb}}}{3} = \frac{35 + 70 + 100}{3} = 68.33\text{🏆 eq./ad}$$

**Variable Table:**

| Symbol | Type | Value / Range | Description |
|---|---|---|---|
| $u$ | float | $[0, 1)$ | `rngValue` passed to `claimRewardedAd` (defaults to `Math.random()`) |
| $k$ | int | $\{0, 1, 2\}$ | Index into `ABILITY_POOL = ['rotate', 'reroll', 'bomb']` |
| $P_{\text{rotate}}, P_{\text{reroll}}, P_{\text{bomb}}$ | int | `35`, `70`, `100` | Catalog trophy prices in `ABILITY_CATALOG` (`economy.ts:34-56`) |

**Output Range:** $k \in \{0, 1, 2\}$ (`33.33%` each, modulo `0.999` clamp). Store-equivalent value is `68.33🏆/ad` under uniform random selection vs. `100🏆/ad` if targeted strictly to `bomb` (current `PlayArena` bug).

**Worked Example:**
Given $u = 0.72$:
- $u_{\text{clamped}} = 0.72$; $k = \min(2, \lfloor 0.72 \times 3 \rfloor) = \min(2, 2) = \mathbf{2}$.
- `ABILITY_POOL[2]` = `'bomb'` (`100🏆` catalog value).

---

### Formula 3: Daily Economy Faucet Impact Across Placements (Max Theoretical Daily Value)

**Named Expression:**
$$V_{\text{max\_F2P\_ads}} = \underbrace{1 \cdot \text{EV}_{\text{wheel}}}_{\text{wheel\_spin (cap 1)}} + \underbrace{2 \cdot \max\left(V_{\text{daily\_trophies}},\; \text{EV}_{\text{ability}}\right)}_{\text{remaining 2 global ad slots}}$$

- With `daily_trophies` (`10🏆`) × 3: $V = \mathbf{30\text{🏆/day}}$ (`10,950🏆/yr` direct liquid trophies).
- With `1 × wheel_spin` (`45.20🏆` trophy EV + `48.60🏆` eq. bomb/charm + potion) + `2 × daily_trophies` (`20🏆`): **$V_{\text{trophy}} = 65.20\text{🏆/day}$** (`23,798🏆/yr` direct trophies + consumables).
- With `1 × wheel_spin` + `2 × free_ability` (`2 × 68.33🏆` eq. random, or `2 × 100🏆` if targeted `bomb`): **$V_{\text{trophy}} = 45.20\text{🏆/day}$** direct trophies + **`136.67–200.00🏆/day`** consumable equivalent.

*(Note: `tools/sim/economySim.ts` models the `"Ad-Max F2P"` cohort at `1` Wheel Ad/day + `2` Trophy Ads/day, yielding `524.82🏆/day` total cohort income vs `470.83🏆/day` for zero-ad `Core F2P` — a controlled `+11.5%` opt-in progression boost with zero Pay-to-Win VS leakage. Under **`PROP-08c` (`H-04` Pillar 3 Isolation)**, activating `classic_revive` freezes Weekly/Global/Daily Tournament Leaderboard score submission at the **pre-revive** score. Under **Minors & Age Compliance (`H-10`)**, Play Console target age (`13+` non-child-directed vs mixed-audience `tagForUnderAgeOfConsent` / `tagForChildDirectedTreatment`) must be declared before launch alongside a soft daily cap on paid Lucky Wheel spins if serving mixed audiences.)*

---

### Formula 4: Classic Revive Center Clear Footprint (`applyRoyalShockRevive`, `board.ts:296-311`)

**Named Expression:**
$$\mathcal{R}_{\text{shock}} = \left\{(r, c) \in \{0,\dots,7\}^2 \;\middle|\; 2 \le r \le 5 \;\land\; 2 \le c \le 5\right\}, \qquad |\mathcal{R}_{\text{shock}}| = 4 \times 4 = 16\text{ cells}$$

$$C_{\text{cleared}} = \sum_{(r, c) \in \mathcal{R}_{\text{shock}}} \mathbb{I}\left(\text{grid}[r][c].\text{filled} = \text{true}\right) \in [0, 16]$$

**Variable Table:**

| Symbol | Type | Range | Description |
|---|---|---|---|
| $(r, c)$ | `(int, int)` | `[2..5] × [2..5]` | Central `4×4` coordinates on the `8×8` Classic grid |
| $\mathcal{R}_{\text{shock}}$ | set | `16` coords | Fixed center clear region (`25%` of the `64`-cell board) |
| $C_{\text{cleared}}$ | int | $[0, 16]$ | Filled cells cleared (`clearedCoords.length`) |

**Output Range:** Clears up to `16` central cells, guaranteeing empty center space for `1×1` up to `4×4` shapes (`sq3` `3×3`, `rect2x3`, `h5`/`v5` depending on adjacent open borders) without awarding move score or inflating `gold_cup` trophies.

**Worked Example:**
A deadlocked Classic board has `14` of the `16` center cells `(2..5, 2..5)` filled (`1` `gold_cup`, `13` standard blocks).
- Triggering `applyRoyalShockRevive(grid)` clears all `14` filled cells (`C_cleared = 14`), awards **`0` points** and **`0🏆`** from the cleared `gold_cup`, preserves `score`, `streak`, and `graceUsed`, and re-evaluates `canAnyPieceFit` against the active tray.

---

## Edge Cases

- **Ad Closed Early / Back Button Mid-Ad / Network Drop (`!rewardConfirmed`):** `AdMob.showRewardVideoAd()` either rejects or resolves without `earnedReward` / positive `rewardItem.amount`. `claimRewardedAd` returns `status: 'error'`, `granted: false`, leaves `watchedToday` unchanged, removes the `Rewarded` listener in `finally`, and clears `rewardAdPreloaded = false`.
- **Double-Tap / Concurrent Ad Requests:** Both `ShopScreen.tsx:261` (`if (watchingAd) return`) and `PlayArena.tsx:2853` (`disabled={remainingAds <= 0 || restockAdBusy}`) lock buttons while awaiting `claimRewardedAd`. Additionally, `rewardedAds.ts` deduplicates SDK initialization (`adMobInitPromise`) and preloading (`rewardAdPreloadPromise`).
- **Preload Stale or Failed Before Tap:** If `preloadRewardedAd()` failed offline at startup (`rewardAdPreloaded === false`), `claimRewardedAd` transparently falls back to `await AdMob.prepareRewardVideoAd(...)` on demand before calling `showRewardVideoAd()`.
- **Production Web Build (`!Capacitor.isNativePlatform() && PROD`):** `isLocalDevWebSandbox()` evaluates to `false`; `claimRewardedAd` immediately returns `status: 'unavailable'`, `granted: false` without touching `watchedToday`, blocking free browser reward farming.
- **EU/UK User Denies Personalized Ads or Withdraws Consent via UMP:** AdMob serves non-personalized (contextual) rewarded ads per UMP consent string or fails fill gracefully (`status: 'error'`); `SettingsModal` -> **Ad Preferences** (`openAdPrivacyOptions()`) remains accessible at any time on native builds.
- **Device Clock Rollback (`today < maxSeenDateKey`):** `loadRewardedAdState` locks to `maxSeenDateKey` and preserves `watchedToday`, preventing backward clock resets of the `3/day` cap (`antiTamper.test.ts:84-137`). *(Forward clock shifts & `localStorage` deletion remain open until Phase 3 server `/api/session` UTC+3 anchoring — `SEC-P1-07`, `SEC-P0-03`.)*
- **`classic_revive` Edge Case — Existing Tray Still Unplaceable After Center `4×4` Clear (`PROP-08`):** If the player's current unplaced tray contains an `h5` or `v5` (`5`-cell line) and outer border columns/rows `(0, 1, 6, 7)` block a `5`-cell span even after clearing `(2..5, 2..5)`, `!canAnyPieceFit(revivedGrid, tray)` triggers an automatic `S_3`-guarded `generateTray` replacement (no charge consumed) so a paid-ad revive can **never** immediately re-deadlock on the same turn.
- **Lucky Wheel Ad Spin Sync Failure (`PROP-06`):** Calling `claimRewardedAd('wheel_spin')` must precede `applyLuckyWheelSpin`; if the ad fails or is aborted, `applyLuckyWheelSpin` is never called (`adSpinsToday` stays intact). Conversely, once `outcome.granted === true`, `PROP-06b` commits `saveProfile(spun.nextProfile)` synchronously so closing the app during the `2.75s` wheel spin never loses the won wedge.

---

## Dependencies

- **Depends On:** `core-puzzle-and-pieces.md`, `scoring-and-specials.md`, `store-iap.md`
- **Depended On By:** `lucky-wheel.md`, `daily-quests-streak.md`

---

## Tuning Knobs

| Knob / Constant | Source File | Current Value | Safe Range | Gameplay & Economy Impact / Failure Mode |
|---|---|---|---|---|
| `DAILY_REWARDED_AD_LIMIT` | `src/systems/rewardedAds.ts:40` | `3 / day` | `3 – 5 / day` | `< 3` starves `classic_revive` when Wheel + Shop ads are used; `> 5` undermines Trophy/Store sink tension |
| `MAX_DAILY_WHEEL_AD_SPINS` | `src/systems/luckyWheel.ts:39` | `1 / day` | `1 / day` (hard cap) | `>= 2` leaks `+93.8🏆+` eq./spin and crowds out `classic_revive` (`economySim.ts` proved `3/day` yielded `62.5k🏆/yr` arbitrage) |
| `REWARDED_AD_OFFERS.daily_trophies.trophies` | `src/systems/rewardedAds.ts:185` | `10🏆` | `8 – 15🏆` | `30🏆/day` max; `>= 25🏆` makes ad watching outpace active Classic/Adventure skill play |
| `ABILITY_POOL` (`free_ability`) | `src/systems/rewardedAds.ts:200` | `['rotate', 'reroll', 'bomb']` | Equal `1/3` or targeted `PROP-08` | `68.33🏆` uniform EV (`100🏆` if targeted `bomb`); excluding `bomb` lowers retention value, while unlimited targeted `bomb` at `>3/day` cheapens `100🏆` store sink |
| `applyRoyalShockRevive` Footprint | `src/engine/board.ts:302-303` | Center `4×4` (`r=2..5, c=2..5`) | `3×3` – `4×4` (`1/run`) | `<= 2×2` frequently leaves the board deadlocked; full `8×8` wipe trivializes Classic survival and leaderboard integrity |
| Classic Revive Run Cap | `PlayArena.tsx` (`PROP-08`) | `1 / run` | `1 / run` | `>= 2 / run` allows Classic leaderboard scores to scale on ad inventory instead of spatial skill (**violates Pillar 1**) |
| `MaxAdContentRating` | `src/systems/rewardedAds.ts:115` | `MaxAdContentRating.General` | `General` (locked) | Raising above `General` violates family-safe store compliance and brand trust |

---

## Acceptance Criteria

1. **GIVEN** a native build (`Capacitor.isNativePlatform() === true`) on app boot, **WHEN** `initializeAdMobAndConsent()` executes, **THEN** `AdMob.initialize` is called with `MaxAdContentRating.General`, `isTesting` matches `resolveAdMobRewardedConfig()` (`true` + `ca-app-pub-3940256099942544/5224354917` in `DEV`, `false` + `VITE_ADMOB_REWARDED_ID || PROD_ADMOB_REWARDED_UNIT_ID` in `PROD`), UMP `requestConsentInfo()` shows `showConsentForm()` when `REQUIRED`, and `openAdPrivacyOptions()` remains reachable in Settings -> Account.
2. **GIVEN** a production web browser (`!Capacitor.isNativePlatform() && PROD === true`), **WHEN** `claimRewardedAd` is called for any placement, **THEN** `isLocalDevWebSandbox()` returns `false`, `claimRewardedAd` returns `{ granted: false, status: 'unavailable' }`, and `watchedToday` remains unchanged.
3. **GIVEN** a player watching a native rewarded video, **WHEN** the user closes the video before `RewardAdPluginEvents.Rewarded` fires (or the SDK throws), **THEN** `claimRewardedAd` returns `{ granted: false, status: 'error' }`, awards `0` trophies/abilities/revives/spins, and does **not** increment `watchedToday`.
4. **GIVEN** a player who completed `3` rewarded ads on `2026-12-17` (`TR UTC+3`), **WHEN** the device clock is rolled back to `2026-12-16` and `getRemainingRewardedAds` / `claimRewardedAd` is called, **THEN** `maxSeenDateKey` locks the counter at `3/3`, returning `remainingToday: 0` and `status: 'limit_reached'` until `TR UTC+3` advances past `2026-12-17`.
5. **GIVEN** **`PROP-06`** implemented on Lucky Wheel, **WHEN** the player completes `"Video İzle & Çevir"`, **THEN** `handleSpinLuckyWheel('ad')` calls `claimRewardedAd('wheel_spin')` (never `'daily_trophies'`), awards `0` extra `10🏆` side trophies, consumes `1` global ad slot and `1` `MAX_DAILY_WHEEL_AD_SPINS` slot, and grants the wheel spin strictly after ad completion.
6. **GIVEN** **`PROP-08`** implemented on Classic Mode and Ability Restock, **WHEN** a non-timed Classic run deadlocks with `remainingAds > 0 && !classicReviveUsed`, **THEN** the delayed loss-board reveal displays first (`1100ms`), followed by a dismissible bottom `classic_revive` card (`×` close to inspect board/decline); watching the ad to completion executes `applyRoyalShockRevive` (center `4×4` clear, `max 1/run`, preserving `score`/`streak`/`graceUsed` and guaranteeing a playable tray via `canAnyPieceFit`), **AND** `PlayArena` and `ShopScreen` `'free_ability'` outcomes execute a unified, accurately disclosed contract without discarding `outcome.abilityAwarded`.
