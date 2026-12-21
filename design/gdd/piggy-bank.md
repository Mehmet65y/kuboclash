# System GDD: Piggy Bank

- **Document ID:** `GDD-SYS-12`
- **System ID:** System #12 (`Piggy Bank` — *Altın Kumbara*)
- **Layer / Priority:** Monetization (`P1`)
- **Status:** `Designed` *(Phase 2 Systems Design — Current Code Truth + `[PROPOSED FOR USER APPROVAL]` `PROP-07`)*
- **Package ID:** `com.kuboclash.game`
- **Last Updated:** 2026-12-17
- **Primary Code Truth Sources:**
  - `src/systems/piggyBank.ts` (`PiggyBankState`, `PIGGY_BANK_CAPACITY`, `PIGGY_BANK_MIN_BREAK`, `KUBO_PIGGY_BANK_BUNDLE`, `createInitialPiggyBankState`, `syncPiggyBankState`, `addPiggyBankTrophies`, `canBreakPiggyBank`, `breakPiggyBank`)
  - `src/ui/PiggyBankModal.tsx` (`PiggyBankModal`)
  - `src/ui/HomeScreen.tsx` (`arena-piggy-pill`, `onOpenPiggyBank`)
  - `src/ui/App.tsx` (`handleClassicFinish`, `handleAdventureWin`, `handleVsFinish`)
  - `src/ui/app/useBillingFlow.ts` (`handleBreakPiggyBank`, `deliverRestoredPurchases`, `runPendingPurchaseRecoveryRef`)
  - `src/systems/billing.ts`, `src/systems/economy.ts`, `server/billingVerifier.ts`, `tools/sim/economySim.ts`, `src/systems/__tests__/piggyAndWheel.test.ts`
- **Cross-References:** [systems-index.md](file:///C:/Users/Furka/.gemini/antigravity/scratch/kuboclash-repo/design/gdd/systems-index.md), [game-pillars.md](file:///C:/Users/Furka/.gemini/antigravity/scratch/kuboclash-repo/design/gdd/game-pillars.md), [PHASE0_BALANCE_AUDIT.md](file:///C:/Users/Furka/.gemini/antigravity/scratch/kuboclash-repo/docs/PHASE0_BALANCE_AUDIT.md), [PHASE0_SECURITY_AUDIT.md](file:///C:/Users/Furka/.gemini/antigravity/scratch/kuboclash-repo/docs/PHASE0_SECURITY_AUDIT.md), [ECONOMY.md](file:///C:/Users/Furka/.gemini/antigravity/scratch/kuboclash-repo/docs/ECONOMY.md)

---

## Summary

The **Piggy Bank (*Altın Kumbara*)** is KuboClash's recurring consumable **play-earned value vault** (`com.kuboclash.piggy_bank`, `₺29.99`). Across every Classic run (`+18🏆` at score `≥ 500`, `+10🏆` below `500`), Adventure victory (`+20🏆`), and 1v1 VS match (`+25🏆` win, `+10🏆` loss/draw), bonus Trophies automatically accumulate inside a side vault alongside—and never deducted from—the player's regular match payouts. New profiles start seeded at **`120🏆`**, unlock break eligibility at **`PIGGY_BANK_MIN_BREAK = 250🏆`** (reached in `6–8` early wins), and cap at **`PIGGY_BANK_CAPACITY = 600🏆`**, where a full break delivers **`20.01🏆/₺`** (`20.0🏆/₺` — outperforming direct entry Trophy packs `pack_trophies_small` at `16.01🏆/₺` and `pack_trophies_chest` at `18.34🏆/₺` while remaining below high-ticket bundles `21.54–26.00🏆/₺`).

Phase 1 billing hardening guarantees `>= 250🏆` payout via `breakPiggyBank(prev, { forceMinimumPayout: true })`, verifies every purchase server-side via Google Play Android Publisher v3 (`server/billingVerifier.ts`), and persists `processedPurchaseTokens` + wallet credit synchronously before calling `finishNativePurchase(..., true)`. In `task-4544` 365-day simulation (`economySim.ts`), the `Pass + Piggy Spender` cohort breaks the bank **`52` times** (`1/week`), injecting **`31,200🏆`** (`+750🏆` Pass Gold / first-purchase IAP = `31,950🏆`). Phase 2 proposal **`PROP-07` (`[PROPOSED FOR USER APPROVAL]`)** removes the deceptive strike-through `originalPriceTRY: 59.99` and `'2× Değer'` hype badge (`piggyBank.ts:20-21`) in favor of strict real-value transparency, and mandates functional `setProfile(prev => ...)` state updates in `useBillingFlow.ts` alongside Phase 3/5 billing recovery fixes (`SEC-P1-01`, `SEC-P1-02`, `SEC-P1-04`).

---

## Overview

### Role in KuboClash Economy & Session Loop
- **Monetization Archetype:** Low-ticket (`₺29.99`), repeatable consumable IAP (`oneTimeOnly: false`) anchored directly to core puzzle play rather than arbitrary cash shop purchases.
- **Zero-Friction Access (`HomeScreen.tsx:211-221`):** Always visible as the top-right showcase header pill (`arena-piggy-pill`) displaying live `storedTrophies` and pulsing `.is-ready` once `storedTrophies >= 250`. No level gate or daily timer blocks access.
- **Non-Punitive Side-Accrual (Pillar 4):** Piggy Bank deposits are additive side-credits (`addPiggyBankTrophies`), never skimmed from earned match trophies. Non-paying players still receive 100% of their match, quest, Star Chest, and Free Pass trophies untouched.
- **Tiered Store Positioning (`storeBundles.ts`):**

| SKU / Offer | Type | Price (`TRY`) | Trophy Payout | Efficiency (`🏆/₺`) | Strategic Position |
|---|---|---:|---:|---:|---|
| **`KUBO_PIGGY_BANK_BUNDLE`** *(Min Break)* | Consumable IAP | `₺29.99` | `250🏆` | `8.34🏆/₺` | Floor safeguard; UI warns player to fill toward `600🏆` |
| `pack_trophies_small` (*Kupa Kesesi*) | Direct Consumable | `₺24.99` | `400🏆` | `16.01🏆/₺` | Instant no-play baseline (`Piggy` beats this at `>= 481🏆`) |
| `pack_trophies_chest` (*Şampiyon Sandığı*) | Direct Consumable | `₺59.99` | `1,100🏆` | `18.34🏆/₺` | Mid-tier direct pack (`Piggy` beats this at `>= 551🏆`) |
| **`KUBO_PIGGY_BANK_BUNDLE`** *(Full Cap)* | Consumable IAP | `₺29.99` | **`600🏆`** | **`20.01🏆/₺`** | **Sweet-spot earned reward (`+25.0%` vs `pack_trophies_small`)** |
| `pack_trophies_royal` (*Kraliyet Sandığı*) | Direct Consumable | `₺129.99` | `2,800🏆` | `21.54🏆/₺` | High-ticket direct pack (preserves whale/bundle tier incentive) |
| `pack_trophies_emperor` (*İmparator Kasası*) | Direct Consumable | `₺199.99` | `5,200🏆` | `26.00🏆/₺` | Top-end direct reserve |

---

## Player Fantasy

Designed under **Pillar 4 (*2-Minute Respect & Honest Economy*)** and Self-Determination Theory (**Autonomy** & **Competence**):

- **Earned Progress Over Coercive Discounts:** *"Every Classic run, Adventure clear, and 1v1 duel quietly tops up my Royal Vault; breaking a full `600🏆` Piggy Bank feels like cashing out my own winning streak at fair `₺29.99` value—without fake `'50% OFF!'` banners or countdown timers."*
- **Patient Value Optimization:** Seeing `120 / 600` grow to `250 / 600` (*ready*) and finally `600 / 600` (*full*) gives players clear **Autonomy** to wait for maximum `20.01🏆/₺` value (`600🏆`) rather than pressuring an immediate premature purchase.

---

## Detailed Rules

### 1. State Schema, Constants & Lifecycle (`src/systems/piggyBank.ts`)

| Identifier | Current Code Value | Behavior & Constraints | Source |
|---|---|---|---|
| `PIGGY_BANK_CAPACITY` | `600` | Maximum `storedTrophies` storable per break cycle. Excess match deposits are clamped at `600`. | `piggyBank.ts:11` |
| `PIGGY_BANK_MIN_BREAK` | `250` | Minimum `storedTrophies` required to enable the break CTA (`canBreakPiggyBank`). | `piggyBank.ts:12` |
| Initial Seed (`createInitialPiggyBankState`) | `storedTrophies: 120`, `brokenCount: 0` | New profiles (or profiles with `piggyBank === undefined`) start at `120 / 600` (`20%` pre-filled), requiring `+130🏆` to reach first break. | `piggyBank.ts:30-37` |
| `syncPiggyBankState(state)` | Clamps `[0, 600]` | If `state` is `undefined`, returns `createInitialPiggyBankState()` (`120🏆`). Otherwise sanitizes non-finite/NaN `storedTrophies` & `brokenCount` to `0`, clamps `storedTrophies ∈ [0, 600]`, forces `capacity = 600`, and repairs invalid `lastFilledAt` to `Date.now()`. | `piggyBank.ts:39-51` |
| `KUBO_PIGGY_BANK_BUNDLE` | `id: 'kubo_piggy_bank'`, `playProductId: 'com.kuboclash.piggy_bank'`, `priceTRY: 29.99`, `oneTimeOnly: false` | Consumable Google Play SKU. `contents.trophies = 0` because actual grant comes dynamically from `breakPiggyBank`. Currently carries `originalPriceTRY: 59.99` and `badge: '2× Değer'` (`L20-21`, targeted by `PROP-07`). | `piggyBank.ts:14-28` |

### 2. Per-Mode Accrual Faucets (`src/ui/App.tsx`)

Deposits are invoked exclusively on match completion callbacks in `App.tsx` (never inside `PlayArena` trial runs or abandoned runs):

| Mode / Outcome | Trigger Location | Accrual Added (`earnedAmount`) | Conditions & Exclusions |
|---|---|---:|---|
| **Classic — Standard or Live Event (`score >= 500`)** | `App.tsx:1111` (`handleClassicFinish`) | **`+18🏆`** | Triggers on deadlock game-over or `sprint_60` timer end; **excluded** in `theme_trial` (`isTrialMode`). |
| **Classic — Early Finish (`score < 500`)** | `App.tsx:1111` (`handleClassicFinish`) | **`+10🏆`** | Ensures even brief <2-minute sessions progress the vault. |
| **Adventure — Victory** | `App.tsx:1139` (`handleAdventureWin`) | **`+20🏆`** | Applies to both first clears and level replays; **Adventure losses grant `0🏆`** (never triggers `onAdventureWin`). |
| **1v1 VS — Win** | `App.tsx:1183` (`handleVsFinish`) | **`+25🏆`** | Highest single-match rate; applies across `ranked`, `public_room`, `private_room`, and `VsBotRunner`. |
| **1v1 VS — Loss or Draw** | `App.tsx:1183` (`handleVsFinish`) | **`+10🏆`** | `reward.won ? 25 : 10` credits `+10🏆` for both losses and draws (`reward.draw === true`). |

- **Isolation Rules:**
  - `addPiggyBankTrophies` is **unaffected** by active Trophy Boost potions (`trophy_boost_20`, `trophy_boost_50`) and **unaffected** by VS `roomScale` (`0.5×` / `0.4×`) or `higher_challenge` (`1.25×`).
  - Once `storedTrophies === 600`, `addPiggyBankTrophies` returns `{ nextProfile: profile, added: 0, justFilled: false }` (no overflow banking, no carry-over after break).

### 3. Modal UX, Purchase Flow & Phase 1 Billing Safety (`PiggyBankModal.tsx`, `useBillingFlow.ts`)

1. **Modal Presentation (`src/ui/PiggyBankModal.tsx`):**
   - Displays current `storedTrophies` (`120`..`600`), exact ratio `{storedTrophies} / 600 ({pct}%)`, and fill bar (`width: Math.max(4, pct)%`).
   - Three-state status guidance:
     - `storedTrophies < 250`: CTA disabled (`disabled={!ready || billingBusy}`); label `"En az 250 Kupa Gerekli"`.
     - `250 <= storedTrophies < 600`: CTA enabled; helper copy `"Kırmaya hazır! İstersen 600 dolana kadar biriktir."`
     - `storedTrophies >= 600`: CTA enabled; helper copy `"Kumbara tamamen doldu! Maksimum değerde kırabilirsin."`
2. **Purchase → Verify → Persist → Consume Order (`src/ui/app/useBillingFlow.ts:348-386`):**
   - `handleBreakPiggyBank` guards re-entry with `if (billingBusy) return; setBillingBusy(true);`.
   - Calls `billing.purchaseBundle(KUBO_PIGGY_BANK_BUNDLE, profileRef.current.id)` -> native `KuboBilling.purchaseProduct({ productId: 'com.kuboclash.piggy_bank', consumable: true })` -> server `POST /api/billing/verify` (Google Play Android Publisher v3 check: `purchaseState === 0`, `consumptionState !== 1`, `orderId` match, production sandbox rejection).
   - Verifies `!hasProcessedPurchaseToken(prev, tokenKey)` before granting.
   - Executes `breakPiggyBank(prev, { forceMinimumPayout: true })`:
     - Grants `payout = Math.max(250, storedTrophies)` directly to `profile.trophies`.
     - Resets `piggyBank.storedTrophies = 0` and increments `brokenCount += 1`.
   - Appends `tokenKey` via `appendProcessedPurchaseToken` (`MAX_PROCESSED_PURCHASE_TOKENS = 100`), calls **`saveProfile(next)`** synchronously, updates `profileRef.current = next`, calls `setProfile(next)`, and **only then** awaits `finishNativePurchase(result.receipt, true)` (`consumeAsync` on Google Play).
   - Triggers `RewardRevealModal` (`+displayPayout Kupa`). Does **not** trigger `FIRST_PURCHASE_BONUS` (`+150🏆 + 2 Bomba`) or add `'kubo_piggy_bank'` to `purchasedBundles`.
3. **Startup & Foreground Recovery (`useBillingFlow.ts:178-262`):**
   - Unconsumed `com.kuboclash.piggy_bank` purchases returned in `restorePurchases().pendingConsumables` undergo `verifyReceiptWithServer(..., { restoreCheck: true })`, invoke `breakPiggyBank(prev, { forceMinimumPayout: true })` (if token unprocessed), persist synchronously, and then call `finishNativePurchase(receipt, true)`.

### 4. Baseline Simulation & Open Security Audit Findings (`task-4544`, `PHASE0_SECURITY_AUDIT`)

- **365-Day Economy Benchmark (`task-4544` `economySim.ts` — `Pass + Piggy Spender` cohort):**
  - Plays `7` days/week (`2` Classic + `3` VS @ `55%` WR + `2` Adventure until cleared), breaking Piggy Bank **only at full `600🏆` capacity** (`cfg.breaksPiggyBankIap`).
  - Result: **`52` Piggy Bank breaks** over `365` days (`1.0` break per week; `₺1,559.48` Piggy spend out of `₺2,399.36` total), contributing **`31,200🏆`** (`+750🏆` Pass Gold / first-purchase IAP = `31,950🏆` `iapAndPiggy`).
  - Saturation Day moves modestly from `Day 135` (`Core F2P`) to **`Day 104`** (`Pass + Piggy Spender`), proving Piggy Bank accelerates cosmetic completion (`~23%` faster) without collapsing the multi-month progression arc.
- **Open Phase 1 Audit Risks Affecting Piggy Bank (`docs/PHASE0_SECURITY_AUDIT.md`):**
  - **`SEC-P1-04` (State Overwrite Race):** `useBillingFlow.ts:199-201, 366-368` calls `setProfile(next)` with a captured object snapshot instead of a functional updater `setProfile(prev => ...)`. Concurrent WebSocket `friends:statuses` or session updates during async `finishNativePurchase` can overwrite or revert `trophies` / `piggyBank` via `App.tsx:668` auto-save.
  - **`SEC-P1-02` (Consumable `ITEM_ALREADY_OWNED` & `PENDING` Foreground Drops):** If `finishNativePurchase` fails transiently after grant, Google Play returns `ITEM_ALREADY_OWNED` on retry (`KuboBillingPlugin.java:272-275`), rejecting instead of auto-consuming/delivering; additionally, `PENDING -> PURCHASED` transitions clearing in foreground are dropped until app resume or manual Restore.
  - **`SEC-P1-01` (Reinstall `playerId` Loss):** `android:allowBackup="false"` resets `KC-XXXXXX` `playerId` on reinstall, causing `server/billingVerifier.ts` (`storedOwner !== cleanPlayerId`) to reject pending consumable restore with `409`.

---

### 5. Phase 2 Proposed Changes (`[PROPOSED FOR USER APPROVAL]`)

> **Important:** The following proposal modifies Current Code Truth in `src/systems/piggyBank.ts`, `src/ui/PiggyBankModal.tsx`, and `src/ui/app/useBillingFlow.ts` and requires explicit user approval prior to Phase 3/5 engineering.

- **`[PROPOSED FOR USER APPROVAL]` `PROP-07` — Honest Monetization Cleanup on Piggy Bank & Functional State Guard:**
  1. **Remove Fake Anchor & Hype Badge (`piggyBank.ts:20-21`):** Delete `originalPriceTRY: 59.99` and `badge: '2× Değer'` from `KUBO_PIGGY_BANK_BUNDLE`. Piggy Bank has no fixed `₺59.99` standalone price, so displaying a `₺59.99` strike-through or `'2× Değer'` badge violates **Pillar 4** (*Zero Dark Patterns*).
  2. **Pure Real-Value Display (`PiggyBankModal.tsx`):** Render strictly:
     - Exact accrued Trophy count (`storedTrophies`) and exact capacity progress (`storedTrophies / 600🏆`, `{pct}%`).
     - Exact **trophy-per-TL clarity** (`(storedTrophies / priceTRY).toFixed(1)` `🏆/₺`, e.g., `20.0🏆/₺` at `600 / 600`) and localized store price (`billing.getDisplayPrice(KUBO_PIGGY_BANK_BUNDLE)` falling back to `formatTRY(29.99)`).
     - Patient-value guidance when `250 <= storedTrophies < 600` (e.g., showing remaining trophies to full `600🏆` capacity rather than urging immediate break).
  3. **Confirm Functional Updater & Billing Recovery Pattern (Phase 3/5 Refactor):**
     - Refactor `useBillingFlow.ts` (`handleBreakPiggyBank` and `deliverRestoredPurchases`) to commit grants atomically via **`setProfile(prev => ...)`** (re-evaluating `hasProcessedPurchaseToken` and `breakPiggyBank` inside the updater, keeping `profileRef.current` and `saveProfile` synchronized inside/immediately after the state transition) to eliminate `SEC-P1-04`.
     - Coordinate Phase 3/5 native fixes for `ITEM_ALREADY_OWNED` recovery (`SEC-P1-02`), `setObfuscatedAccountId` (`SEC-P1-03`), and Play-token-tolerant restore ownership (`SEC-P1-01`).

---

## Formulas

### Formula 1: Mode-Specific Piggy Bank Deposit (`App.tsx:1111, 1139, 1183`)

**Named Expression:**
$$\Delta_{\text{deposit}}(\text{mode}, S, \text{won}, \text{isTrial}) = \begin{cases} 0 & \text{if } \text{isTrial} = \text{true} \\ 18 & \text{if } \text{mode} = \text{'classic'} \land S \ge 500 \\ 10 & \text{if } \text{mode} = \text{'classic'} \land S < 500 \\ 20 & \text{if } \text{mode} = \text{'adventure\_win'} \\ 0 & \text{if } \text{mode} = \text{'adventure\_lose'} \\ 25 & \text{if } \text{mode} = \text{'vs'} \land \text{won} = \text{true} \\ 10 & \text{if } \text{mode} = \text{'vs'} \land \text{won} = \text{false} \end{cases}$$

**Variable Table:**

| Symbol | Type | Range | Description |
|---|---|---|---|
| $\text{mode}$ | enum | `classic`, `adventure_win`, `adventure_lose`, `vs` | Completed session mode callback (`App.tsx`) |
| $S$ | int | $[0, \infty)$ | Final Classic score (evaluated before `score_surge_25` display boost) |
| $\text{won}$ | bool | $\{\text{true}, \text{false}\}$ | VS match victory flag (`false` for both losses and draws) |
| $\text{isTrial}$ | bool | $\{\text{true}, \text{false}\}$ | `true` during Shop `"Dene"` (`theme_trial`) runs |
| $\Delta_{\text{deposit}}$ | int | $\{0, 10, 18, 20, 25\}$ | Raw trophies passed to `addPiggyBankTrophies` |

**Output Range:** Discrete integer in $\{0, 10, 18, 20, 25\}$ per completed game.

**Worked Example:** A player completes a `theme_trial` run (0 deposit), loses a Classic run with `S = 450` (`+10`), wins a 1v1 VS match (`+25`), and draws a 1v1 VS match (`+10`). Total raw accrual across the 4 sessions = $0 + 10 + 25 + 10 = \mathbf{45\text{🏆}}$.

---

### Formula 2: Clamped Vault Accumulation (`addPiggyBankTrophies` — `src/systems/piggyBank.ts:39-78`)

**Named Expression:**
$$T_{\text{cur}} = \begin{cases} 120 & \text{if state undefined} \\ \min\left(C,\; \max\left(0,\; T_{\text{raw}}\right)\right) & \text{if } T_{\text{raw}} \text{ finite} \\ 0 & \text{otherwise} \end{cases}$$

$$\Delta_{\text{added}} = \begin{cases} 0 & \text{if } \Delta_{\text{deposit}} \le 0 \lor T_{\text{cur}} \ge C \\ \min\left(C,\; T_{\text{cur}} + \Delta_{\text{deposit}}\right) - T_{\text{cur}} & \text{otherwise} \end{cases}$$

$$T_{\text{next}} = T_{\text{cur}} + \Delta_{\text{added}}, \qquad I_{\text{justFilled}} = \mathbb{I}\left(T_{\text{cur}} < C \land T_{\text{next}} \ge C\right)$$

**Variable Table:**

| Symbol | Type | Range | Description |
|---|---|---|---|
| $C$ | int | `600` | `PIGGY_BANK_CAPACITY` constant (`piggyBank.ts:11`) |
| $T_{\text{raw}}$ | float \| NaN | $(-\infty, \infty)$ | Persisted `profile.piggyBank?.storedTrophies` |
| $T_{\text{cur}}, T_{\text{next}}$ | float | $[0, 600]$ | Sanitized vault balance before and after match deposit |
| $\Delta_{\text{added}}$ | float | $[0, \Delta_{\text{deposit}}]$ | Actual trophies added after clamping at $C = 600$ |
| $I_{\text{justFilled}}$ | int | $\{0, 1\}$ | `1` (`true`) strictly on the single deposit that reaches $600$ |

**Output Range:** $T_{\text{next}} \in [0, 600]$; $\Delta_{\text{added}} \in [0, 25]$.

**Worked Example:** Given $T_{\text{cur}} = 590$ and a VS win ($\Delta_{\text{deposit}} = 25$):
- $\Delta_{\text{added}} = \min(600, 590 + 25) - 590 = 600 - 590 = \mathbf{10\text{🏆}}$ (`15🏆` overflow is discarded).
- $T_{\text{next}} = \mathbf{600\text{🏆}}$, $I_{\text{justFilled}} = \mathbb{I}(590 < 600 \land 600 \ge 600) = \mathbf{1}$.

---

### Formula 3: Break Eligibility, Payout & Reset (`canBreakPiggyBank`, `breakPiggyBank`)

**Named Expression:**
$$I_{\text{ready}}(T_{\text{cur}}) = \mathbb{I}\left(T_{\text{cur}} \ge T_{\min}\right)$$

$$\text{Payout}(T_{\text{cur}}, F_{\min}) = \begin{cases} \text{null} & \text{if } \neg F_{\min} \land T_{\text{cur}} < T_{\min} \\ \max\left(T_{\min},\; T_{\text{cur}}\right) & \text{if } F_{\min} = \text{true} \\ T_{\text{cur}} & \text{if } \neg F_{\min} \land T_{\text{cur}} \ge T_{\min} \end{cases}$$

On non-null settlement:
$$W_{\text{next}} = W_{\text{cur}} + \text{Payout}, \qquad T_{\text{next}} = 0, \qquad B_{\text{next}} = B_{\text{cur}} + 1$$

**Variable Table:**

| Symbol | Type | Range | Description |
|---|---|---|---|
| $T_{\min}$ | int | `250` | `PIGGY_BANK_MIN_BREAK` constant (`piggyBank.ts:12`) |
| $F_{\min}$ | bool | `{true, false}` | `options.forceMinimumPayout` (`true` in `useBillingFlow.ts` IAP paths) |
| $W_{\text{cur}}, W_{\text{next}}$ | int | $[0, \infty)$ | `profile.trophies` liquid wallet before and after break |
| $B_{\text{cur}}, B_{\text{next}}$ | int | $[0, \infty)$ | `piggyBank.brokenCount` lifetime break counter |
| $\text{Payout}$ | int \| null | `[250, 600]` or `null` | Trophies transferred to liquid wallet |

**Output Range:** When `F_min = true` (production IAP flow), `Payout` is strictly bounded in **`[250, 600]`**🏆; when `F_min = false` (UI/sim strict check), returns `null` if $T_{\text{cur}} < 250$, else `[250, 600]`🏆.

**Worked Example:** Suppose a pending consumable restore or corrupted local state triggers `breakPiggyBank(prev, { forceMinimumPayout: true })` while `prev.piggyBank.storedTrophies = 120` and `prev.trophies = 340`:
- $\text{Payout} = \max(250, 120) = \mathbf{250\text{🏆}}$.
- $W_{\text{next}} = 340 + 250 = \mathbf{590\text{🏆}}$, $T_{\text{next}} = \mathbf{0}$, $B_{\text{next}} = 0 + 1 = \mathbf{1}$.

---

### Formula 4: Value Efficiency (`V_TL`) & Cycle Velocity

**Named Expression:**
$$V_{\text{TL}}(T_{\text{payout}}) = \frac{T_{\text{payout}}}{P_{\text{TRY}}}, \qquad N_{\text{games}}(T_{\text{start}}, T_{\text{target}}, \Delta) = \left\lceil \frac{\max(0,\; T_{\text{target}} - T_{\text{start}})}{\Delta} \right\rceil$$

**Variable Table:**

| Symbol | Type | Range | Description |
|---|---|---|---|
| $P_{\text{TRY}}$ | float | `29.99` | `KUBO_PIGGY_BANK_BUNDLE.priceTRY` (`₺29.99`) |
| $T_{\text{payout}}$ | int | `[250, 600]` | Trophies granted at break time |
| $V_{\text{TL}}$ | float | `[8.34, 20.01]` | Exact trophy-per-TL ratio displayed under `PROP-07` |
| $T_{\text{start}}, T_{\text{target}}$ | int | `120` or `0`; `250` or `600` | Initial/cycle start balance and break/cap target |
| $\Delta$ | int | `{10, 18, 20, 25}` (or blended mean) | Per-match accrual rate |

**Output Range:** $V_{\text{TL}} \in [8.34, 20.01]\text{🏆/₺}$. Cycle games from `0 -> 600`: `24` (VS wins) to `60` (`<500` Classic / VS losses).

**Worked Example:**
- **First Break from `120` Seed (`120 -> 250`):**
  - Classic (`S >= 500`, `+18`): $\lceil 130 / 18 \rceil = \mathbf{8\text{ runs}}$ (`264🏆`).
  - VS Wins (`+25`): $\lceil 130 / 25 \rceil = \mathbf{6\text{ wins}}$ (`270🏆`).
- **Full Refill Cycle (`0 -> 600`) in `task-4544` `Pass + Piggy Spender` Daily Mix:**
  - `2` Classic (`S >= 500`: `2 * 18 = 36`) + `3` VS (`55%` WR: `1.65 * 25 + 1.35 * 10 = 54.75`) = **`90.75🏆/day`** (plus `+20🏆/Adv win` for first 10 days).
  - Refill time $= 600 / 90.75 = \mathbf{6.61\text{ days/cycle}}$ → **`52` breaks in `365` days** (`52 * 600 = 31,200🏆`).
- **Value Efficiency (`PROP-07`):** At `250🏆`: `8.34🏆/₺`; at `481🏆`: `16.04🏆/₺` (beats `pack_trophies_small`); at `600🏆`: **`20.01🏆/₺`** (`20.0🏆/₺`).

---

## Edge Cases

1. **Pre-250 Paid Break & Pending Consumable Restore (`forceMinimumPayout: true`):**
   - If a user purchases `com.kuboclash.piggy_bank` normally (`>= 250`), crashes before local persistence, or restores a pending Google Play purchase on a fresh/desynced profile (`storedTrophies = 120` or `0`), `breakPiggyBank(prev, { forceMinimumPayout: true })` (`useBillingFlow.ts:195, 362`) guarantees a **`>= 250🏆`** payout so real-money buyers never receive `< 250🏆` (`120🏆` or `0🏆`).
   - *UI Display Caveat (`useBillingFlow.ts:359, 374`):* If `hasProcessedPurchaseToken(prev, tokenKey)` was already `true` on retry, `payoutAmount` stays `0` and `displayPayout` falls back to `prev.piggyBank?.storedTrophies ?? 0` for the modal text without double-crediting `profile.trophies`.
2. **Duplicate Token Idempotency & `100`-Token Eviction (`economy.ts:138-162`):**
   - `processedPurchaseTokens` deduplicates local delivery up to `100` tokens (`piggyAndWheel.test.ts:195-226`). For an active Piggy Spender (`~52` breaks/year), eviction only occurs after `>100` lifetime consumable purchases—and Google Play consumables are already consumed (`consumeAsync`) immediately after `finishNativePurchase`, while `server/billingVerifier.ts` persists permanent server-side `purchaseTokens` / `orderIds` ledger records.
3. **NaN / Non-Finite Save Corruption (`syncPiggyBankState`):**
   - Legacy or corrupted saves with `storedTrophies: NaN`, negative values, or `> 600` clamp cleanly to `[0, 600]` (`piggyAndWheel.test.ts:94-104`); `undefined` `piggyBank` cleanly backfills to the `120🏆` seed.
4. **Sequential `setProfile(next)` State Race (`SEC-P1-04`):**
   - Currently `useBillingFlow.ts:368` calls `setProfile(next)` directly. If a WebSocket `friends:statuses` or achievement update triggers `setProfile(prev => ...)` concurrently before React flushes, `setProfile(next)` can clobber concurrent profile updates. Resolved by `PROP-07` item 3 (`setProfile(prev => ...)`).
5. **Consumable `ITEM_ALREADY_OWNED` & Reinstall Ownership (`SEC-P1-01`, `SEC-P1-02`):**
   - If network/app termination interrupts `finishNativePurchase(..., true)` after `saveProfile(next)`, Google Play retains an unconsumed token (`ITEM_ALREADY_OWNED` on next tap). Startup/foreground recovery (`runPendingPurchaseRecoveryRef`) consumes it if `hasProcessedPurchaseToken` is true, **unless** the user reinstalled (`android:allowBackup="false"` -> new `KC-XXXXXX` `playerId` -> server `409` owner mismatch). Addressed in Phase 3/5 security roadmap.
6. **UI Localization & Dynamic Store Price Gaps (`PiggyBankModal.tsx`):**
   - `PiggyBankModal.tsx` currently hardcodes Turkish strings (`"Altın Kumbara"`, `"Kumbarayı Kır"`) and calls `formatTRY(KUBO_PIGGY_BANK_BUNDLE.priceTRY)` instead of `billing.getDisplayPrice(KUBO_PIGGY_BANK_BUNDLE)` (Play Console localized currency) and `i18n` `t(language, ...)`. Must be localized alongside `PROP-07` UI cleanup.
7. **VS Draw, AFK & Anti-Farm Floor (`App.tsx:1183`, `H-05`, `H-06`, `H-09`):**
   - `addPiggyBankTrophies(base, reward.won ? 25 : 10)` treats a VS draw identically to a VS loss (`+10🏆`). Under Phase 2 hardening (`PROP-07` / `PROP-03`), **VS AFK (`scoreRatio < 0.25`) suppresses Piggy `+10🏆` accrual**, voluntary **Pause -> Restart requires `score >= 150` or `moves >= 5`** before crediting Classic `+10🏆` (closing the 1-move restart farming loop), Piggy Bank Home visibility gates behind **`totalRuns >= 3`** (keeping Run 0 clean per `player-journey.md`), and **`PIGGY_BANK_MIN_BREAK` is proposed to raise from `250🏆` (`8.34🏆/₺`) to `450🏆` (`15.0🏆/₺`)** so premature breaks never deliver worse `🏆/₺` value than entry Trophy packs.

---

## Dependencies

Per [systems-index.md](file:///C:/Users/Furka/.gemini/antigravity/scratch/kuboclash-repo/design/gdd/systems-index.md):

- **Depends On:** `scoring-and-specials.md`, `vs-mmr-leagues.md`, `adventure-20-levels.md`, `store-iap.md`
- **Depended On By:** None (Leaf Monetization)

### Dependency Contract Summary

| Direction | System / GDD | Concrete Interface & Shared Data |
|---|---|---|
| **Upstream (`Depends On`)** | `scoring-and-specials.md` | Consumes Classic run final `score` (`S >= 500` threshold -> `+18🏆` vs `+10🏆`) via `handleClassicFinish` (`App.tsx:1111`), excluding `theme_trial`. |
| **Upstream (`Depends On`)** | `vs-mmr-leagues.md` | Consumes VS match outcome `reward.won` (`+25🏆` win vs `+10🏆` loss/draw) via `handleVsFinish` (`App.tsx:1183`) across all VS modes. |
| **Upstream (`Depends On`)** | `adventure-20-levels.md` | Consumes Adventure stage victory callback via `handleAdventureWin` (`App.tsx:1139`), adding `+20🏆` per clear (0 on defeat). |
| **Upstream (`Depends On`)** | `store-iap.md` | Shares `StoreBundle` SKU schema, `BillingService` (`billing.ts`), `useBillingFlow.ts` purchase/restore/token-idempotency pipeline, `server/billingVerifier.ts` Play v3/v7 verification, and `pack_trophies_*` `🏆/₺` pricing ladder. |
| **Downstream (`Depended On By`)** | *None (Leaf Monetization)* | Credits liquid `profile.trophies` directly on break without modifying upstream gameplay or meta loops. |

---

## Tuning Knobs

| Knob / Constant | Source File | Current Baseline | Safe Range | Economy & Monetization Impact |
|---|---|---|---|---|
| `PIGGY_BANK_CAPACITY` | `src/systems/piggyBank.ts:11` | `600🏆` | `500 – 750🏆` | Controls `🏆/₺` ceiling (`20.01🏆/₺` @ `₺29.99`) and weekly break cadence (`~6.6d` / `52/yr`). Raising above `650` undercuts `pack_trophies_royal` (`21.54🏆/₺`). |
| `PIGGY_BANK_MIN_BREAK` | `src/systems/piggyBank.ts:12` | `250🏆` | `200 – 350🏆` | Floor payout guarantee (`8.34🏆/₺`); prevents ultra-low accidental purchases while opening break CTA within session 1–2. |
| Initial Seed (`storedTrophies`) | `src/systems/piggyBank.ts:32` | `120🏆` | `80 – 150🏆` | Sets FTUE first-break distance (`130🏆` = `6–8` wins). `0` seed delays discovery too far; `>= 250` bypasses play-to-fill fantasy. |
| Mode Accrual Rates | `src/ui/App.tsx:1111, 1139, 1183` | `18/10` Classic, `20` Adv, `25/10` VS | `10 – 30🏆/match` | Controls days-to-cap (`6.6d` baseline). `25` on VS win rewards active PvP engagement (`~24` wins to cap). |
| `KUBO_PIGGY_BANK_BUNDLE.priceTRY` | `src/systems/piggyBank.ts:19` | `₺29.99` | `₺24.99 – ₺39.99` | Low-friction entry price sitting cleanly between `pack_trophies_small` (`₺24.99`) and `pack_trophies_chest` (`₺59.99`). |
| `originalPriceTRY` & `badge` (`PROP-07`) | `src/systems/piggyBank.ts:20-21` | `59.99` / `'2× Değer'` | **Removed (`undefined`)** | Eliminates misleading anchor pricing & hype badge; aligns UI strictly with Pillar 4 honest monetization. |

---

## Acceptance Criteria

1. **Seed, Clamp & Capacity Bounds (`piggyAndWheel.test.ts`):**
   - **GIVEN** a newly created profile (`createInitialPiggyBankState()`), **WHEN** `syncPiggyBankState` and `canBreakPiggyBank` are evaluated, **THEN** `storedTrophies === 120`, `capacity === 600`, `canBreakPiggyBank === false`, non-finite corrupted inputs sanitize to `0`, and `addPiggyBankTrophies(profile, 5000)` clamps `storedTrophies` at `600` with `justFilled === true`.
2. **Per-Mode Accrual Parity (`App.tsx`):**
   - **GIVEN** a Piggy Bank at `0 / 600`, **WHEN** the player completes one Classic run at `score = 499`, one Classic run at `score = 500`, one Adventure win, one VS win, and one VS draw/loss, **THEN** `storedTrophies` advances by `+10`, `+18`, `+20`, `+25`, and `+10` respectively (`83🏆` total), while `theme_trial` and Adventure defeats add `0🏆`.
3. **Break Payout & Consumable Idempotency (`piggyBank.ts`, `useBillingFlow.ts`):**
   - **GIVEN** a verified `com.kuboclash.piggy_bank` receipt (`oneTimeOnly: false`) with token `T_1`, **WHEN** `handleBreakPiggyBank` executes on a profile with `storedTrophies = 120` vs `600`, **THEN** `breakPiggyBank(prev, { forceMinimumPayout: true })` grants `250🏆` vs `600🏆` respectively, resets `storedTrophies = 0`, increments `brokenCount` by `1`, persists `T_1` synchronously before `finishNativePurchase(..., true)`, and rejects duplicate delivery of `T_1`.
4. **Honest Monetization Cleanup (`PROP-07` — Upon Approval & Implementation):**
   - **GIVEN** `KUBO_PIGGY_BANK_BUNDLE` and `PiggyBankModal.tsx`, **WHEN** `PROP-07` is implemented, **THEN** `originalPriceTRY` and `badge: '2× Değer'` are absent from `KUBO_PIGGY_BANK_BUNDLE`, `PiggyBankModal` displays strictly real `storedTrophies / 600`, exact `🏆/₺` efficiency (`(storedTrophies / priceTRY).toFixed(1)`), and localized store price via `billing.getDisplayPrice`, and `useBillingFlow.ts` commits Piggy Bank grants via functional `setProfile(prev => ...)` (`SEC-P1-04`).
5. **365-Day Economy Stability (`tools/sim/economySim.ts`):**
   - **GIVEN** `runEconomySim({ days: 365 })`, **WHEN** evaluating `Pass + Piggy Spender`, **THEN** Piggy Bank breaks occur at full `600🏆` capacity (`~52` breaks/year, `~31,200🏆`), maintaining full-catalog saturation around `Day 104` without causing `ledgerBalanceDelta !== 0` or infinite trophy inflation.
