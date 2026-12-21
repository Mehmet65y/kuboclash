# Active Studio Session State

- **Task:** Phase 4 — Production / Implementation (Sprint 3 complete on `studio/phase-4`)
- **Branch:** `studio/phase-4` (branched from `studio/phase-3` `8404428`)
- **Stage (`production/stage.txt`):** `Production`
- **Review Mode (`production/review-mode.txt`):** `lean`
- **Status:** Sprints 1–3 green (`23/23` test files, `140/140` tests, `tsc -b && vite build` `7.33s`):
  - **Sprint 1 (`bf55bc0`):** `ADR-01` (`pieces.ts` `maxStates=800` + `occupancy>=0.45`, `OppMiniBoardCanvas` `<canvas>`, `ThemePreviewBoard` `1.5×` DPR, `SURFACE_TOKENS.slateTop..slateLip`), `ADR-02` (`/ws` auth + presence privacy), `ADR-03` (`/api/time` + `cloudKvSetNx`), `ADR-04` (`purchaseType===0` + `oneTimeOnly` reinstall restore + Android `usesCleartextTraffic="false"` / `network_security_config.xml` / `MainActivity` WebView hardening + AdMob prod ID check + Piggy honest UI).
  - **Sprint 2 (`0b63141`):** Client `/ws` auth (`multiplayer.ts`), corrupt save quarantine (`kuboclash_profile_corrupt_backup_v1`) + bounds clamping (`economy.ts`), universal `maxSeenDayKey`/`maxSeenSeasonId` (`dailyTournament`, `liveEvents`, `kuboPass`), `PROP-05` Kubo Pass repeat-season rebate fix (`-26🏆` net sink), `PROP-07` `storeBundles.ts` honest UI & purple purge.
  - **Sprint 3:** `PROP-06` (`'wheel_spin'` ad placement + synchronous `saveProfile` spin-start commit + `w_charm` Royal Craft `#0ea5e9`), `PROP-01` (Classic `<= 35🏆` & Adventure `<= 15🏆` `gold_cup` cap + stop fever spawn on cap), `PROP-08` (`lucky_charm` Royal Craft colors `#fb923c`/`#0ea5e9`), `PROP-03` (`matchmaker.ts` `higher_challenge` auto-expand after `1.8s`), `PROP-10` (`App.tsx` unboosted `bestClassicScore` fixing Feedback #38 `49,751` divergence).
- **Next (Sprint 4):** Server-side 1v1 VS move replay (`ADR-02`), `PlayArena` `BoardCanvasHandle` imperative drag ref (`ADR-01`), `LoadingEntryScreen` (`PROP-09`), `KuboBillingPlugin.java` `setObfuscatedAccountId` + foreground `purchaseUpdated` (`ADR-04`), and full `pnpm run sim` + Phase 4 Gate Check.
