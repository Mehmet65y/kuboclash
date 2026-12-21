# Active Studio Session State

- **Task:** Phase 4 — Production / Implementation (Sprint 2 complete on `studio/phase-4`)
- **Branch:** `studio/phase-4` (branched from `studio/phase-3` `8404428`)
- **Stage (`production/stage.txt`):** `Production`
- **Review Mode (`production/review-mode.txt`):** `lean`
- **Status:** Sprint 1 + Sprint 2 green (`23/23` test files, `140/140` tests, `tsc -b && vite build` `7.15s`):
  - **Sprint 1 (`bf55bc0`):** `ADR-01` (`pieces.ts` `maxStates=800` + `occupancy>=0.45`, `OppMiniBoardCanvas` `<canvas>`, `ThemePreviewBoard` `1.5×` DPR, `SURFACE_TOKENS.slateTop..slateLip`), `ADR-02` (`/ws` auth + presence privacy), `ADR-03` (`/api/time` + `cloudKvSetNx`), `ADR-04` (`purchaseType===0` + `oneTimeOnly` reinstall restore + Android `usesCleartextTraffic="false"` / `network_security_config.xml` / `MainActivity` WebView hardening + AdMob prod ID check + Piggy honest UI).
  - **Sprint 2:** Client `/ws` auth frame (`multiplayer.ts`), non-destructive corrupt save quarantine (`kuboclash_profile_corrupt_backup_v1`) + bounds clamping (`economy.ts`), universal `maxSeenDateKey`/`maxSeenSeasonId` guards (`dailyTournament.ts`, `liveEvents.ts`, `kuboPass.ts`), `PROP-05` Kubo Pass repeat-season rebate fix (`40->25` skin, `120->85` theme = `-26🏆` net sink), `PROP-07` `storeBundles.ts` zero fake `originalPriceTRY` strike-throughs + Royal Craft palette purge.
- **Next (Sprint 3):** `PROP-06` Lucky Wheel synchronous spin-start commit + `'wheel_spin'` ad placement, `PROP-01` Classic `gold_cup` cap + `PROP-08` `ClassicReviveCard` (`H-04` pre-revive LB freeze), `PROP-03` honest 1v1 VS bot handover + server move replay, `PROP-10` offline LB retry queue + club solo toggle, and `LoadingEntryScreen` (`PROP-09`) + `pnpm run sim` re-verification.
