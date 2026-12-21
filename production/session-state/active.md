# Active Studio Session State

- **Task:** Phase 4 — Production / Implementation (Sprints 1–4 complete on `studio/phase-4`)
- **Branch:** `studio/phase-4` (branched from `studio/phase-3` `8404428`)
- **Stage (`production/stage.txt`):** `Production`
- **Review Mode (`production/review-mode.txt`):** `lean`
- **Status:** Sprints 1–4 green (`23/23` test files, `140/140` tests, `tsc -b && vite build`, `pnpm run sim` exit `0` with `ledgerBalanceDelta: 0`):
  - **Sprint 1 (`bf55bc0`):** `ADR-01` (`pieces.ts` `maxStates=800` + `occupancy>=0.45`, `OppMiniBoardCanvas` `<canvas>`, `ThemePreviewBoard` `1.5×` DPR, `SURFACE_TOKENS.slateTop..slateLip`), `ADR-02` (`/ws` auth + presence privacy), `ADR-03` (`/api/time` + `cloudKvSetNx`), `ADR-04` (`purchaseType===0` + `oneTimeOnly` reinstall restore + Android `usesCleartextTraffic="false"` / `network_security_config.xml` / `MainActivity` WebView hardening + AdMob prod ID check + Piggy honest UI).
  - **Sprint 2 (`0b63141`):** Client `/ws` auth (`multiplayer.ts`), corrupt save quarantine (`kuboclash_profile_corrupt_backup_v1`) + bounds clamping (`economy.ts`), universal `maxSeenDayKey`/`maxSeenSeasonId` (`dailyTournament`, `liveEvents`, `kuboPass`), `PROP-05` Kubo Pass repeat-season rebate fix (`-26🏆` net sink -> verified in `pnpm run sim`: `11,616 -> 10,736🏆/yr`), `PROP-07` `storeBundles.ts` honest UI & purple purge.
  - **Sprint 3 (`bc32499`):** `PROP-06` (`'wheel_spin'` ad placement + sync `saveProfile` spin-start commit + `w_charm` Royal Craft `#0ea5e9`), `PROP-01` (Classic `<= 35🏆` & Adventure `<= 15🏆` `gold_cup` cap), `PROP-08` (`lucky_charm` Royal Craft colors), `PROP-03` (`higher_challenge` `1.8s` auto-expand), `PROP-10` (unboosted `bestClassicScore` Feedback #38 fix).
  - **Sprint 4:** `KuboBillingPlugin.java` (`ITEM_ALREADY_OWNED` recovery + foreground `purchaseUpdated` event emitter), `useBillingFlow.ts` (`PROP-04` `+85🏆` theme / `+25🏆` skin duplicate bundle rebates + `online` retry listener + functional `setProfile`), full `pnpm run sim` verified.
- **Next (Sprint 5 — Final Polish & Phase 4 Gate):** Remaining `PROP-04` faucet trim + `economySim` Day `240–280` verification, `LoadingEntryScreen` (`PROP-09`), `BoardCanvasHandle` imperative drag ref (`ADR-01`), server-side VS move replay (`ADR-02`), and Phase 4 Gate Check.
