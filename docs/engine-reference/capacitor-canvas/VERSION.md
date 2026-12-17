# Engine Version Reference — React 19 + HTML5 Canvas 2D + Capacitor 8

> **Pinned Stack:** Option B (confirmed after real-device SM-A346E performance spike `f43f944`)  
> **Last Verified:** 2026-12-17

## Pinned Versions (Verified in `package.json`, `android/variables.gradle`, `android/app/build.gradle`)
- **UI & Bundler:** `react@^19.1.0`, `react-dom@^19.1.0`, `typescript@^5.8.3`, `vite@^6.3.5`, `@vitejs/plugin-react@^4.4.1`, `vitest@^3.1.4`
- **Capacitor Android:** `@capacitor/core@^8.6.3`, `@capacitor/android@^8.6.3`, `@capacitor/app@^8.1.2`, `@capacitor/haptics@^8.0.2`, `@capacitor/status-bar@^8.0.4`, `@capacitor-community/admob@^8.5.1`
- **Android SDK & Billing:** `minSdkVersion = 24`, `compileSdkVersion = 36`, `targetSdkVersion = 36`, `androidxWebkitVersion = '1.14.0'`, `com.android.billingclient:billing:8.0.0`, `cordovaAndroidVersion = '14.0.1'`
- **Backend / Sim:** `ws@^8.23.1`, `tsx@^4.23.15`

## High-Risk Domains & Deprecated / Forbidden Patterns on Android WebView
1. **Android WebView GPU / Compositor:** Moving CSS `filter: drop-shadow(...)`, modal `backdrop-filter: blur(...)`, or continuous 60 FPS root `setState` roll-ups cause Skia blur spikes (`39.54%` legacy 16ms jank -> `8.55%` after spike `f43f944`). Always animate `transform`/`opacity` only, use leaf refs (`AnimatedScoreValue`), and cap DPR `<= 1.5` identically across `BoardCanvas`, `drawBlock`, and `PieceMini`.
2. **Android API 24–27 Network Security:** `minSdkVersion = 24` requires explicit `usesCleartextTraffic="false"` / `network_security_config.xml` (tracked for Phase 3/5 security hardening).
3. **Play Billing 8.0.0 & Capacitor Lifecycle:** Never consume/acknowledge before server verification + durable save; handle `PENDING -> PURCHASED` transitions across app resume.
4. **Java Toolchain:** Gradle 9.1.0 in `android/` requires **JDK 21** (`JAVA_HOME = C:\Program Files\Java\jdk-21.0.12`); Java 26 fails `_BuildScript_` class file major version 70.
