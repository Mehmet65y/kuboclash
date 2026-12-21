# Active Studio Session State

- **Task:** Phase 4 — Production / Implementation (Sprint 1 complete on `studio/phase-4`)
- **Branch:** `studio/phase-4` (branched from `studio/phase-3` `8404428`)
- **Stage (`production/stage.txt`):** `Production`
- **Review Mode (`production/review-mode.txt`):** `lean`
- **Status:** Sprint 1 green (`23/23` test files, `140/140` tests, `tsc -b && vite build` `6.17s`):
  - **ADR-01:** `pieces.ts` `occupancy >= 0.45` guard + `maxStates = 800` + benchmark test, `ThemePreviewBoard` `1.5×` DPR + `React.memo`, `OppMiniBoardCanvas.tsx` `<canvas>` with 7 colorblind emblems replacing 64 DOM nodes in `PlayArena.tsx`, `SURFACE_TOKENS.slateTop..slateLip` synced to Matte Slate-Stone.
  - **ADR-02/03:** Authenticated `/ws` (`Sec-WebSocket-Protocol: kubo-auth.<token>` + `auth`/`hello` verification, `1008` reject on unauth/mismatch), stripped `onlinePlayerIds`/`inMatchPlayerIds` from public `/api/health` & `/api/vs/presence`, added `GET /api/time` (UTC+3), added atomic `cloudKvSetNx`.
  - **ADR-04:** `billingVerifier.ts` `purchaseType === 0` prod guard + `oneTimeOnly` cross-reinstall restore, `AndroidManifest.xml` `usesCleartextTraffic="false"` + `network_security_config.xml`, `MainActivity.java` WebView file-access hardening, `rewardedAds.ts` prod AdMob ID validation, `piggyBank.ts` fake discount/badge removal, `.gitignore` `google-services.json`.
- **Next (Sprint 2):** Client WS auth handshake (`src/systems/multiplayer.ts`), 1v1 VS server move replay (`server/matchmaker.ts`), Classic telemetry & `H-04` pre-revive freeze, `ProfileEnvelopeV2` + `kuboclash_profile_corrupt_backup_v1` quarantine + universal `maxSeenDateKey`, `PROP-01..10` economy tuning + `pnpm run sim` re-verification, and `LoadingEntryScreen` + `PlayArena`/`App` remaining split.
