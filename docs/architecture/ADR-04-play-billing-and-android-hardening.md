# ADR-0004: Play Billing `8.0.0` Restore/Lifecycle Hardening, Honest Store UI & Android Security Guards

## Status

Accepted

## Date

2026-12-21

## Last Verified

2026-12-21

## Decision Makers

Technical Director, Android/Capacitor Engineer, Monetization Designer

## Summary

To remediate all billing, key-hygiene, and Android platform P1/P2 audit findings (`SEC-P1-01..05`, `SEC-P1-09..11`, `SEC-P2-01`, `SEC-P2-04..05`) alongside `PROP-04`, `PROP-06`, and `PROP-07`, KuboClash hardens `KuboBillingPlugin.java` (Play Billing `8.0.0`) with `setObfuscatedAccountId`, foreground `PENDING -> PURCHASED` event broadcasting, and `ITEM_ALREADY_OWNED` recovery; enables safe cross-reinstall one-time purchase restoration on `server/billingVerifier.ts` while rejecting `purchaseType === 0` test receipts in production; completes upload-key rotation and secret hygiene (`SEC-P1-09`); serializes client checkout/recovery with functional React state updates; and locks Android `usesCleartextTraffic="false"`, `network_security_config.xml`, WebView file-access restrictions, and strict production AdMob/UMP minor guards.

## Engine Compatibility

| Field | Value |
|-------|-------|
| **Engine** | Capacitor `8.6.3`, Android SDK `36` (`minSdk 24`), `com.android.billingclient:billing:8.0.0`, `@capacitor-community/admob@^8.5.1`, Gradle `9.1.0` (JDK `21`) |
| **Domain** | Monetization / Native Bridge / Security / Android Platform |
| **Knowledge Risk** | LOW — Play Billing `8.0.0` APIs (`BillingFlowParams.setObfuscatedAccountId`, `queryPurchasesAsync`), Android `network_security_config.xml` |
| **References Consulted** | `docs/engine-reference/capacitor-canvas/VERSION.md`, `docs/PHASE0_SECURITY_AUDIT.md`, `design/gdd/store-iap.md`, `design/gdd/rewarded-ads.md`, `design/gdd/piggy-bank.md` |
| **Post-Cutoff APIs Used** | None |
| **Verification Required** | Android closed-test verification with Google Play license tester (`purchaseType === 0` flag check), reinstall Restore Purchases test, foreground `PENDING -> PURCHASED` test, and `apkanalyzer` manifest/ProGuard check |

## ADR Dependencies

| Field | Value |
|-------|-------|
| **Depends On** | ADR-0002 (authenticated `/api/billing/verify`), ADR-0003 (atomic `cloudKvSetNx` token ledger & safe `useProfileStore`) |
| **Enables** | Phase 4/5 Production Play Store release (`versionCode 9+`) |
| **Blocks** | Open Testing & Production Monetization sign-off |
| **Ordering Note** | Requires no Play Console SKU or `priceTRY` edits (`AGENTS.md` Rule 2); all `18` existing `INAPP` SKUs remain intact. |

## Context

### Problem Statement

Phase 0 Security Audit (`PHASE0_SECURITY_AUDIT.md`) and Phase 2 GDD reviews identified 7 high-priority (`P1`) billing and Android hardening gaps:
1. **`SEC-P1-01` & `SEC-P1-03` (Reinstall Breaks Restore):** `allowBackup="false"` wipes `localStorage` on reinstall, generating a new `KC-XXXXXX` `playerId`. `BillingVerifier` rejects `restoreCheck: true` with `409` whenever `storedOwner !== cleanPlayerId`, permanently locking paying users out of their one-time bundles after reinstalling or switching phones. Meanwhile `KuboBillingPlugin.launchFlow` does not call `setObfuscatedAccountId(playerId)`.
2. **`SEC-P1-02` & `SEC-P1-04` (Foreground Pending Drop, `ITEM_ALREADY_OWNED`, React State Race):** `KuboBillingPlugin.onPurchasesUpdated` drops async `PENDING -> PURCHASED` events while the app is open (`pendingProductId == null`) and rejects `ITEM_ALREADY_OWNED` instead of triggering recovery. In JS, `useBillingFlow.ts` runs recovery without `billingBusy` lock, lacks an `online` retry listener, and calls direct `setProfile(next)` instead of functional `setProfile(prev => ...)`, risking overwrites from `App.tsx` auto-save.
3. **`SEC-P1-05` (`purchaseType === 0` Test Receipts):** `verifyWithGooglePlay` does not check `data.purchaseType`, allowing license-tester receipts (`purchaseType: 0`) to pass as paid revenue in production unless guarded.
4. **`SEC-P1-09` (Unencrypted Keystore Archive Hygiene):** Phase 0 audit flagged an unencrypted external archive (`KuboClash-PlayStore-Hazir.zip`) containing the prior upload keystore and plaintext `keystore.properties`. Following workstation reset, a fresh `2048-bit RSA` `kuboclash-upload.jks` + `keystore.properties` was generated and Play Console upload-key rotation was submitted (effective `2026-12-23 16:24`).
5. **`SEC-P1-10` & `SEC-P1-11` (AdMob Validation & API 24–27 Cleartext):** `resolveAdMobRewardedConfig` accepts placeholder (`XXXX`) or test (`3940256099942544`) IDs in `PROD` if misconfigured; `AndroidManifest.xml` omits `usesCleartextTraffic="false"` and `network_security_config.xml` (defaulting to cleartext allowed on Android 7.0–8.1 / API `24–27`).
6. **`SEC-P2-01/04/05` & `PROP-04/06/07`:** `BillingService.getMode()` reports `'sandbox'` on prod web; `MainActivity.java` lacks WebView file-access hardening; `storeBundles.ts` / `piggyBank.ts` contain unverified strike-through prices (`originalPriceTRY`) and `0🏆` duplicate cosmetic rebates; Lucky Wheel ad consumes `'daily_trophies'` instead of `'wheel_spin'`.

### Current State

- Two-phase purchase -> verify -> persist -> consume/acknowledge order is already working (`KuboBillingPlugin.java` + `useBillingFlow.ts`), and all `18` Play SKUs are live in Closed Testing.
- Upload key reset is scheduled on Play Console (effective `2026-12-23 16:24`) with new local `android/kuboclash-upload.jks` + `keystore.properties` ready.

### Constraints

- Must preserve `18` existing Google Play `INAPP` SKU IDs and `priceTRY` values unless explicitly approved by the user (`AGENTS.md` Rule 2).
- Must maintain compatibility with `minSdkVersion = 24`, `targetSdkVersion = 36`, `com.android.billingclient:billing:8.0.0`, and `@capacitor-community/admob@^8.5.1`.
- Zero `localStorage` fallback for native or production web billing.

### Requirements

- Reinstalling the app on the same Google Play account restores all owned `oneTimeOnly` bundles cleanly without `409` lockout.
- Foreground `PENDING -> PURCHASED` transitions and `ITEM_ALREADY_OWNED` retries recover automatically without user intervention.
- Production backend rejects `purchaseType === 0` unless `ALLOW_TEST_PURCHASES=true` is explicitly set for closed-test QA.
- Android manifest enforces `usesCleartextTraffic="false"` + `network_security_config.xml` across API `24–36`.
- Production AdMob config rejects placeholder/test unit IDs and respects UMP age/minor consent rules (`H-10`).

## Decision

### 1. Play Billing `8.0.0` Native & Restore Hardening (`SEC-P1-01..04`)
- **Account Binding (`SEC-P1-03`):** `KuboBillingPlugin.launchFlow` accepts `playerId` and sets `BillingFlowParams.newBuilder().setObfuscatedAccountId(sha256(playerId))`.
- **Safe Cross-Reinstall One-Time Restore (`SEC-P1-01`):** For `oneTimeOnly === true` non-consumable bundles during `restoreCheck: true`, `server/billingVerifier.ts` verifies directly against Google Play Android Publisher v3 that `purchaseState === 0` and `orderId` matches Google's live purchase record on the user's Play account. If the caller presents a live, Google-verified `purchaseToken` + `orderId` for a `oneTimeOnly` SKU, `BillingVerifier` allows transferring/re-attaching ownership to the new `playerId` (logging the rebind event and revoking the old `playerId`'s restore claim), while **strictly preserving** single-delivery `restoreDelivered: true` lockout on consumables.
- **Foreground `PENDING -> PURCHASED` & `ITEM_ALREADY_OWNED` (`SEC-P1-02`):**
  - When `onPurchasesUpdated` receives `PURCHASED` while `pendingPurchaseCall == null`, `KuboBillingPlugin` emits a Capacitor plugin event `notifyListeners("purchaseUpdated", payload)` so `useBillingFlow.ts` immediately runs verification and delivery while in foreground.
  - On `BillingResponseCode.ITEM_ALREADY_OWNED`, `KuboBillingPlugin` triggers `queryPurchasesAsync` and returns the existing unconsumed/unacknowledged purchase for immediate server verification + `finishPurchase`.
- **Serialized Client Lock & Functional State (`SEC-P1-02`, `SEC-P1-04`):** `useBillingFlow.ts` shares a single `billingBusyRef` mutex across user checkout, startup/resume recovery, `purchaseUpdated` events, and `window.addEventListener('online', ...)` retries; all profile grants use functional `setProfile(prev => ...)` via `useProfileStore.ts` and skip reward modals if `hasProcessedPurchaseToken(prev, token)` is already true.

### 2. Server `purchaseType` Guard & Honest Store/Ad Contracts (`SEC-P1-05`, `SEC-P2-01`, `PROP-04/06/07`)
- **License Tester Guard (`SEC-P1-05`):** `verifyWithGooglePlay` inspects `data.purchaseType`. When `isProd && data.purchaseType === 0 && process.env.ALLOW_TEST_PURCHASES !== 'true'`, return `403 Test purchase not allowed in production` (set `ALLOW_TEST_PURCHASES=true` only during Closed Testing QA, flip to `false` before Production launch).
- **Honest Store & Piggy UI (`PROP-07`, `SEC-P2-01`):**
  - `BillingService.getMode()` returns `'google_play'` on native, `'sandbox'` only in local dev web, and `'unavailable'` on production web (removing misleading `"Test Mağazası"` badge).
  - Strip all unverified `originalPriceTRY` strike-through prices and `'%50 İndirim'` / `'2× Değer'` hype labels; raise `PIGGY_BANK_MIN_BREAK` `250 -> 450🏆` (`15.0🏆/₺`); add `+25🏆` skin / `+85🏆` theme duplicate cosmetic rebates in `useBillingFlow.ts` (`PROP-04`).
  - Stop persisting raw Google Play `purchaseToken`s into `localStorage['kuboclash_billing_receipts_v1']` on native (`SEC-P2-01`).
- **Rewarded Ads & UMP (`SEC-P1-10`, `PROP-06`, `H-10`):**
  - `resolveAdMobRewardedConfig` throws/falls back to `PROD_ADMOB_REWARDED_UNIT_ID` and logs a build/runtime error if `VITE_ADMOB_REWARDED_ID` contains `XXXX` or Google's test publisher `3940256099942544` in `PROD`.
  - Wire dedicated `'wheel_spin'` placement (`MAX_DAILY_WHEEL_AD_SPINS = 1`), wire `classic_revive` (`1/run`, `H-04` pre-revive LB freeze), and enforce UMP minor/non-personalized consent flags (`H-10`).

### 3. Android Network, WebView & Build Hardening (`SEC-P1-11`, `SEC-P2-04`, `SEC-P2-05`)
- **`usesCleartextTraffic="false"` & `network_security_config.xml` (`SEC-P1-11`):** Explicitly set `android:usesCleartextTraffic="false"` and `android:networkSecurityConfig="@xml/network_security_config"` in `AndroidManifest.xml` (disallowing cleartext across all API `24–36` devices; debug variant allows `127.0.0.1`/`localhost` only via `src/debug/res/xml/`).
- **WebView & Navigation Hardening (`SEC-P2-04`):** In `MainActivity.java`, explicitly set `webSettings.setAllowFileAccess(false)`, `setAllowFileAccessFromFileURLs(false)`, and `setAllowUniversalAccessFromFileURLs(false)`. Replace `<access origin="*" />` in `config.xml` and configure `capacitor.config.ts` `server.allowNavigation` to KuboClash's production API origin only.
- **R8 Optimization (`SEC-P2-05`):** Switch `android/app/build.gradle` from `proguard-android.txt` to `proguard-android-optimize.txt` and tighten `proguard-rules.pro` keep rules to `KuboBillingPlugin` and Capacitor `@CapacitorPlugin` annotated classes.
- **Secret & Keystore Hygiene (`SEC-P1-09`, `SEC-P2-03`):** Complete Google Play upload-key activation (`2026-12-23 16:24`) so the prior key is permanently invalidated; never bundle `kuboclash-upload.jks` + `keystore.properties` in unencrypted `.zip` archives (store in encrypted vault / private Drive); add `google-services.json` and `.env.*` (except `!.env.production.example`) to root `.gitignore`.
- **Build-Time `VITE_API_URL` Guard:** Fail `vite build` (`PROD`) if `VITE_API_URL` is unset or points to `localhost` when building Android release (`CAPACITOR_RELEASE=1`).

### Architecture

```
KuboBillingPlugin.java (Play Billing 8.0.0)
  ├── launchFlow(sku, sha256(playerId)) ──► BillingFlowParams.setObfuscatedAccountId
  ├── onPurchasesUpdated:
  │     ├── Active call ──► resolvePendingPurchase
  │     ├── Async PENDING->PURCHASED ──► notifyListeners("purchaseUpdated")
  │     └── ITEM_ALREADY_OWNED ──► queryPurchasesAsync recovery
  └── finishPurchase(token, isConsumable) ──► consumeAsync / acknowledgePurchase
           ▲
           │ (only AFTER server 200 + functional saveProfile)
useBillingFlow.ts (Single billingBusyRef mutex + online listener)
           │
           ▼
POST /api/billing/verify (X-Kubo-Session + atomic Redis SET NX)
  ├── Google Play Publisher v3 RS256 check (purchaseState === 0)
  ├── Reject purchaseType === 0 in prod (unless ALLOW_TEST_PURCHASES=true)
  └── Allow verified oneTimeOnly re-bind on reinstall; strictly 1x on consumables
```

### Key Interfaces

```ts
export type BillingRuntimeMode = 'google_play' | 'sandbox' | 'unavailable';

export interface NativePurchaseUpdatedEvent {
  productId: string;
  orderId: string;
  purchaseToken: string;
  acknowledged: boolean;
  purchaseState: 'PURCHASED' | 'PENDING';
}

export interface VerifyReceiptOptions {
  restoreCheck?: boolean;
  oneTimeOnly: boolean;
  allowTestPurchases?: boolean; // Server env ALLOW_TEST_PURCHASES
}
```

### Implementation Guidelines

- Never read, print, or commit `android/kuboclash-upload.jks`, `android/keystore.properties`, or `.env.production` (`AGENTS.md` Rule 1).
- Test `proguard-android-optimize.txt` with a release `.aab` build (`JAVA_HOME` = JDK 21) and verify `KuboBillingPlugin` reflection methods survive R8 shrinking.
- Keep `ALLOW_TEST_PURCHASES=true` documented for Closed Testing QA and explicitly listed in the Pre-Production Launch Checklist to flip to `false`.

## Alternatives Considered

### Alternative 1: Require Mandatory Google Play Games Sign-In Before Any Purchase

- **Description**: Block IAP until user signs in with Play Games Services to provide a permanent cross-device ID.
- **Pros**: Stable `playerId` across reinstalls without token re-attachment.
- **Cons**: Violates zero-login frictionless Guest Play (`Pillar 4`, `loading-entry-ux-spec.md`) and adds PGS v2 SDK + OAuth setup overhead.
- **Estimated Effort**: 2.5× chosen approach.
- **Rejection Reason**: Google Play already authenticates the user's Google account when `queryPurchasesAsync` returns live owned `oneTimeOnly` receipts; verifying against Android Publisher v3 solves reinstall restore cleanly without forcing login.

### Alternative 2: Keep `allowBackup="true"` on Android

- **Description**: Let Android Auto Backup restore `localStorage` after reinstall.
- **Pros**: Preserves `playerId` on reinstall.
- **Cons**: Re-opens ADB backup extraction of `kuboclash_profile_v1` and `deviceSecret` (`SEC-P0-03`).
- **Estimated Effort**: 0.1× chosen approach.
- **Rejection Reason**: Unacceptable security regression; `allowBackup="false"` must remain enforced.

## Consequences

### Positive

- Closes all 7 billing & Android platform P1 findings (`SEC-P1-01..05`, `SEC-P1-10..11`) and 3 P2 findings (`SEC-P2-01/04/05`).
- Paying closed-test and production users can reinstall or switch devices and restore all one-time bundles seamlessly.
- Eliminates fake discount UI (`PROP-07`), lost foreground pending purchases, and cleartext HTTP on Android 7–8.

### Negative

- `ALLOW_TEST_PURCHASES` env var requires explicit discipline to switch from `true` (Closed Test) to `false` (Production).

### Neutral

- Production web browsers cleanly display `"Mobil Uygulamada Mevcut"` (`mode: 'unavailable'`) instead of `"Test Mağazası"`.

## Risks

| Risk | Probability | Impact | Mitigation |
|------|------------|--------|-----------|
| `proguard-android-optimize.txt` strips a `@PluginMethod` in `KuboBillingPlugin` | Low | High | Add explicit `-keep class com.kuboclash.game.KuboBillingPlugin { *; }` and smoke-test release AAB on `SM-A346E` |
| `network_security_config.xml` blocks local dev live-reload if misconfigured | Low | Low | Place localhost cleartext exception exclusively in `android/app/src/debug/res/xml/network_security_config.xml` |
| `oneTimeOnly` reinstall re-bind abused across two devices sharing one Google account | Low | Low | Standard Google Play non-consumable behavior (one Play account owns the bundle across the user's devices); consumables remain strictly 1× |

## Performance Implications

| Metric | Before | Expected After | Budget |
|--------|--------|---------------|--------|
| Android Release AAB Size | `10.65 MB` | `~10.2–10.6 MB` (`proguard-android-optimize.txt`) | `<= 18.0 MB` |
| Billing Verify Latency | `~250–450 ms` | `~250–450 ms` (unchanged) | `<= 1,500 ms` |

## Migration Plan

1. Update `KuboBillingPlugin.java` (`setObfuscatedAccountId`, `purchaseUpdated` foreground event, `ITEM_ALREADY_OWNED` recovery).
2. Update `server/billingVerifier.ts` (`oneTimeOnly` reinstall re-bind via Google Play live check, `purchaseType === 0` guard) and `src/ui/app/useBillingFlow.ts` (`billingBusyRef` mutex, `online` retry, functional `setProfile`, duplicate cosmetic rebates).
3. Update `src/systems/billing.ts`, `storeBundles.ts`, `piggyBank.ts`, and `rewardedAds.ts` (`'unavailable'` prod web mode, strip fake discounts, `450🏆` min-break, `'wheel_spin'` placement, prod AdMob ID validator).
4. Add `usesCleartextTraffic="false"`, `network_security_config.xml`, `MainActivity.java` WebView hardening, and `proguard-android-optimize.txt`.
5. Run `pnpm test` (`billingRestore.test.ts`, `monetization.test.ts`, `securityAndBilling.test.ts`) and build release AAB with JDK 21.

**Rollback plan**: Server `ALLOW_TEST_PURCHASES` is env-configurable without redeploy; Android manifest/ProGuard hardening is verified on closed-test track before production rollout.

## Validation Criteria

- [ ] `billingRestore.test.ts` & `securityAndBilling.test.ts`: new `playerId` restoring a verified `oneTimeOnly` SKU succeeds (`200`), while consumable restore remains strictly `1×` (`409` on replay).
- [ ] `securityAndBilling.test.ts`: `purchaseType: 0` returns `403` when `isProd && !ALLOW_TEST_PURCHASES`.
- [ ] `rewardedAds.ts` rejects `XXXX` and `3940256099942544` unit IDs when `PROD === true`.
- [ ] `AndroidManifest.xml` declares `android:usesCleartextTraffic="false"` and `android:networkSecurityConfig="@xml/network_security_config"`.
- [ ] Zero `originalPriceTRY` fake strike-throughs or `'2× Değer'` badges in `storeBundles.ts` / `piggyBank.ts`.
- [ ] `SEC-P1-09` closed: Play Console new upload key active (`>= 2026-12-23 16:24`), zero unencrypted keystore `.zip` archives in workspace/parent directories, and `google-services.json` added to `.gitignore`.

## GDD Requirements Addressed

| GDD Document | System | Requirement | How This ADR Satisfies It |
|-------------|--------|-------------|--------------------------|
| `design/gdd/store-iap.md` | Store & IAP | `PROP-07` honest UI, `PROP-04` duplicate rebates, `18` Play SKUs, Play Billing v7/8 compliance | `KuboBillingPlugin` hardening, `'unavailable'` web mode, duplicate rebates, no fake discounts |
| `design/gdd/piggy-bank.md` | Piggy Bank | `PROP-07` honest UI & `450🏆` min-break | Removes `'2× Değer'` / `59.99` and raises `PIGGY_BANK_MIN_BREAK` |
| `design/gdd/rewarded-ads.md` | Rewarded Ads | `PROP-06` `'wheel_spin'` placement, `H-10` minors/UMP compliance | Dedicated `'wheel_spin'` placement, prod AdMob ID guard, UMP flags |

## Related

- [architecture.md](./architecture.md)
- [ADR-0001](./ADR-01-option-b-perf-and-module-split.md)
- [ADR-0002](./ADR-02-ws-auth-and-score-verification.md)
- [ADR-0003](./ADR-03-save-quarantine-wallet-and-kv-atomicity.md)
- [PHASE0_SECURITY_AUDIT.md](../PHASE0_SECURITY_AUDIT.md)
