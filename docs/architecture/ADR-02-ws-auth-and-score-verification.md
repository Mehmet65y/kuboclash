# ADR-0002: Authenticated WebSocket `/ws`, `deviceSecret` Binding, VS Move Replay & Classic Telemetry

## Status

Accepted

## Date

2026-12-21

## Last Verified

2026-12-21

## Decision Makers

Technical Director, Network Programmer, Security Reviewer

## Summary

To remediate release-blocking P0 vulnerabilities (`SEC-P0-01`, `SEC-P0-02`, `SEC-P0-04`) and `SEC-P1-08`, KuboClash requires every WebSocket `/ws` connection to authenticate via an HMAC-SHA256 `X-Kubo-Session` token bound to a mandatory `deviceSecret`, removes public `onlinePlayerIds` enumeration, and enforces explicit `ALLOWED_ORIGINS` and `SESSION_SECRET` in production deployment configs. Competitive integrity is enforced by replaying compact 1v1 VS move tuples deterministically on the server via shared `src/engine/` modules and validating Classic leaderboard submissions with run-telemetry plausibility checks, pre-revive score freezes (`H-04`), and server-authoritative UI reconciliation.

## Engine Compatibility

| Field | Value |
|-------|-------|
| **Engine** | Node.js + `ws@8.23.1` + TypeScript `5.8.3` (shared `src/engine/` pure TS) |
| **Domain** | Networking / Security / Core |
| **Knowledge Risk** | LOW — standard HMAC-SHA256, WebSocket upgrade/auth handshake, deterministic replay |
| **References Consulted** | `docs/PHASE0_SECURITY_AUDIT.md`, `design/gdd/vs-mmr-leagues.md`, `design/gdd/clubs-leaderboard.md` |
| **Post-Cutoff APIs Used** | None |
| **Verification Required** | Server integration tests (`server/__tests__/securityAndBilling.test.ts` & `matchmaker.test.ts`) verifying WS impersonation rejection (`401`/`1008`), forged VS move rejection, forged Classic score rejection, and pre-bind hijack prevention |

## ADR Dependencies

| Field | Value |
|-------|-------|
| **Depends On** | ADR-0001 (pure `src/engine/` with zero browser/DOM imports so Node.js server can import `board.ts`, `pieces.ts`, `scoring.ts`) |
| **Enables** | ADR-0003 (authenticated player identity for UTC+3 clock sync & KV writes) |
| **Blocks** | Phase 4/5 Production Launch / Open Testing release gate (`NO-GO` until `SEC-P0-01/02/04` fixed) |
| **Ordering Note** | Deploy client & server session-boot handshake cleanly with a short backward-compat flag only for dev (`REQUIRE_SESSION_AUTH=false`); production always fails closed (`true`). |

## Context

### Problem Statement

Phase 0 Security Audit (`PHASE0_SECURITY_AUDIT.md`) flagged three critical (`P0`) network/competitive blockers:
1. **`SEC-P0-01` (Unauthenticated `/ws`):** Anyone can connect to `/ws` and send `{ type: 'hello', playerId: 'KC-VICTIM' }` to overwrite a victim's VS leaderboard name, hijack live 1v1 matches via `tryResumeMatchOnHello`, forfeit to drain MMR, or flood `players.json`/`leaderboard.json`.
2. **`SEC-P0-02` (Client-Reported Scores):** `/api/leaderboard/submit` accepts arbitrary `{ score: 2000000 }` with no gameplay proof; 1v1 VS `parseValidatedMatchScore` checks only elapsed time (`140 pts/sec + 220`), allowing trivial paced-cheat wins without playing moves.
3. **`SEC-P0-04` (Pre-Bind Hijack & Prod Config Gaps):** `/api/vs/presence` and `/api/health` publicly broadcast `onlinePlayerIds` while clients defer `POST /api/session` until after a game/IAP—allowing attackers to pre-bind victim IDs with attacker `deviceSecret`s. Meanwhile `render.yaml`, `docker-compose.yml`, and `.env.production.example` omit `ALLOWED_ORIGINS` (defaulting to `*`) and `SESSION_SECRET` (ephemeral on restart).
4. **`SEC-P1-08` & `PROP-10`:** `reconcileLeaderboardEntries` lets local `Math.max` supersede server rankings; `score_surge_25` locally inflated `bestClassicScore` (`49,751` Feedback #38 bug) without offline retry.

### Current State

- HTTP endpoints (`/api/billing/verify`, `/api/leaderboard/submit`) already validate `X-Kubo-Session`, but `POST /api/session` still allows omitting `deviceSecret` and `/ws` performs zero token checks.
- `server/matchmaker.ts` already generates a deterministic `match.seed` for every 1v1 VS room, and `src/engine/` is already pure TypeScript.

### Constraints

- Classic mode must remain 100% playable offline and reconcile cleanly on reconnect (`C-01` retry queue).
- VS move-replay verification must execute in `< 5ms` per move / `< 20ms` per match finish on single-core Render instances.
- Must not break existing `21` security integration tests and `9` matchmaker tests.

### Requirements

- `0` unauthenticated `/ws` messages accepted in production (`REQUIRE_SESSION_AUTH = true`).
- `100%` of live 1v1 VS ranked outcomes derived from server-replayed moves against `match.seed`.
- `POST /api/session` rejects missing/short `< 16`-char `deviceSecret` in production and is called early in boot (`M5`, non-blocking) **before** `/ws` connects.
- Public `/api/vs/presence` and `/api/health` return aggregate counts only (zero `onlinePlayerIds` / `inMatchPlayerIds` arrays).
- Production server refuses to start (`fail-fast` exit `1`) if `SESSION_SECRET` or `ALLOWED_ORIGINS` is unset when `--prod` / `NODE_ENV=production`.

## Decision

### 1. Authenticated WebSocket `/ws` & Early `deviceSecret` Binding (`SEC-P0-01`, `SEC-P0-04`)
- **Mandatory `deviceSecret`:** `POST /api/session` requires `deviceSecret` (`>= 16` chars, `48`-hex CSPRNG from `sessionClient.ts`) in production; binding-less issuance is removed.
- **Boot Order:** `useMultiplayerSync.ts` calls `getOrCreateSessionToken()` during `M5` (non-blocking) and only opens `/ws` once a valid `X-Kubo-Session` token is obtained.
- **WS Auth Handshake:** Client sends the session token via WebSocket subprotocol (`Sec-WebSocket-Protocol: kubo-auth.<token>`) or first-frame `{ type: 'auth', token }` within `3,000ms` of connect (never in URL query string, preventing proxy/access-log token leaks). Server verifies HMAC signature + expiry via `SessionAuth.verifyToken(token)`, binds `ws.authenticatedPlayerId = payload.playerId`, and rejects any `hello` or match message whose `playerId !== ws.authenticatedPlayerId` with WS close `1008`.
- **Presence Privacy & Prod Fail-Fast:** Strip `onlinePlayerIds` and `inMatchPlayerIds` from unauthenticated `GET /api/vs/presence` and `GET /api/health` (expose friend statuses only over authenticated `/ws`). Add explicit `ALLOWED_ORIGINS` and `SESSION_SECRET` to `render.yaml`, `docker-compose.yml`, and `.env.production.example`, and fail fast on startup in `--prod` if either is missing.

### 2. Authoritative 1v1 VS Move Replay (`SEC-P0-02`, `PROP-03`)
- **Compact Move Tuples:** On each placement in a live 1v1 VS match, client sends `{ type: 'vs:move', matchId, seq, pieceIdx, row, col, tsDeltaMs }` (abilities are banned in VS, keeping move tuples minimal).
- **Server Deterministic Replay:** `Matchmaker` maintains a lightweight `BoardState` + `PieceGenerator(match.seed)` per active VS player using shared `src/engine/board.ts`, `pieces.ts`, and `scoring.ts`. Each `vs:move` is validated (`canPlace`, tray index valid, monotonic `seq`, plausible `tsDeltaMs >= 120ms`); the server computes authoritative `score`, `linesCleared`, and `oppGrid` and broadcasts them to the opponent.
- **Honest Bot Handover & MMR (`PROP-03`):** Remove silent `3.5s` bot cut (emit explicit `vs:no_live_opponent` -> client modal `"Canlı Rakip Bulunamadı — Bot Antrenmanı"` + Cancel), auto-expand `higher_challenge` after `1.8s`, cap Bot MMR `<= 300–450` (or `0` Practice), and enforce symmetric `mmrLoss` (`H-03`).

### 3. Classic Leaderboard Telemetry, Pre-Revive Freeze & Server Reconciliation (`SEC-P0-02`, `SEC-P1-08`, `PROP-10`)
- **Run Telemetry Digest:** `POST /api/leaderboard/submit` requires `{ score, preReviveScore, revived, movesCount, linesCleared, maxCombo, durationMs, goldCupsCollected, checkpoints[] }` (where `score` submitted to Weekly/Global LB is strictly unboosted—excluding `score_surge_25` per `C-01`—and frozen at `preReviveScore` if `revived === true` per `H-04`).
- **Server Plausibility Verification:** Rejects impossible ratios (e.g., `score > maxTheoreticalScore(movesCount, linesCleared, maxCombo)`, `durationMs < movesCount * 250`, `movesCount <= 0` for `score > 0`, or inconsistent monotonic checkpoints) with `422 Unprocessable Entity`.
- **Offline Retry Queue (`C-01`) & Reconciliation (`SEC-P1-08`):** Unsynced Classic runs persist in `kuboclash_pending_lb_v1` and flush on reconnect; `reconcileLeaderboardEntries` trusts server-authoritative VS MMR/wins and Classic scores rather than `Math.max(server, local)`.

### Architecture

```
Client Boot (M5, non-blocking)
  │
  ├──► POST /api/session { playerId, deviceSecret }
  │       └─► SessionAuth: SHA-256 bind + HMAC-SHA256 token (15m TTL)
  │
  └──► WS /ws (Sec-WebSocket-Protocol: kubo-auth.<token>)
          └─► server/index.ts verifies token -> binds ws.playerId
                │
                ▼
         server/matchmaker.ts (Live 1v1 VS)
           ├── Receives: vs:move { seq, pieceIdx, row, col, tsDeltaMs }
           ├── Replays via shared src/engine/{board,pieces,scoring}.ts
           └── Broadcasts authoritative score + oppGrid + MMR delta

Classic Run End
  └──► POST /api/leaderboard/submit (X-Kubo-Session + telemetry digest + preReviveScore)
         └─► server/leaderboardStore.ts validates plausibility -> awaits Upstash KV
```

### Key Interfaces

```ts
export interface VsMoveMessage {
  type: 'vs:move';
  matchId: string;
  seq: number;
  pieceIdx: 0 | 1 | 2;
  row: number; // 0..7
  col: number; // 0..7
  tsDeltaMs: number;
}

export interface ClassicSubmitPayload {
  playerId: string;
  username: string;
  country: string;
  score: number;           // Strictly unboosted & frozen at preReviveScore if revived
  preReviveScore: number;  // Exact score snapshot at loss reveal prior to Classic revive (H-04)
  revived: boolean;
  movesCount: number;
  linesCleared: number;
  maxCombo: number;
  durationMs: number;
  goldCupsCollected: number; // Bounded by PROP-01 Classic gold_cup cap
  checkpoints: Array<{ move: number; score: number; elapsedMs: number }>;
}
```

### Implementation Guidelines

- Never pass `X-Kubo-Session` in URL query parameters (`/ws?token=...`); use `Sec-WebSocket-Protocol` or first-frame `auth` with a `3s` timeout.
- Reuse exact `src/engine/` functions inside `server/matchmaker.ts`—never duplicate scoring or piece-generation formulas in `server/`.
- Preserve `server/index.ts` read-endpoint rate limiting (`GET /api/leaderboard`, `/api/vs/presence`: `60/min` per IP).

## Alternatives Considered

### Alternative 1: Full Move-by-Move Server Replay for Classic Mode Too

- **Description**: Record and upload every move of a 20-minute Classic endurance run (`1,000+` moves) to replay on the server.
- **Pros**: Near-100% proof of Classic score validity.
- **Cons**: Large payloads (`> 64 KB` body cap on long runs), high server CPU for solo runs, and friction with offline-first Classic retries.
- **Estimated Effort**: 2× telemetry digest approach.
- **Rejection Reason**: Telemetry + checkpoint plausibility checks eliminate trivial `{ score: 2000000 }` spoofing immediately while keeping solo Classic lightweight and offline-friendly; full Classic replay can be added post-launch for Top-100 weekly audits if needed.

### Alternative 2: Client-Reported VS Score with Tighter Rate Caps Only

- **Description**: Keep `parseValidatedMatchScore` and lower `140 pts/sec` ceiling.
- **Pros**: Minimal server change.
- **Cons**: Still trivially beaten by paced cheats; fails `SEC-P0-02` audit requirement.
- **Estimated Effort**: 0.2× chosen approach.
- **Rejection Reason**: Fails Pillar 3 competitive fairness and P0 security gate.

## Consequences

### Positive

- Closes `SEC-P0-01`, `SEC-P0-02`, `SEC-P0-04`, `SEC-P1-08`, and `SEC-P2-02` completely.
- Guarantees bit-exact 1v1 VS fairness because both players' boards are simulated by the same `src/engine/` code on the server.
- Fixes Feedback #38 (`49,751` score divergence) via unboosted `bestClassicScore` + offline retry queue (`C-01`).

### Negative

- Active 1v1 VS rooms consume slightly more server RAM (~4 KB per active match for two `8×8` `BoardState` + RNG states—negligible up to thousands of concurrent matches).
- Older client builds (`v1.0.5`) without WS auth will be rejected once production `REQUIRE_SESSION_AUTH=true` enforces WS auth (mitigated by coordinating closed-test version rollout).

### Neutral

- `GET /api/vs/presence` schema shrinks to aggregate tier/online counts instead of raw player ID lists.

## Risks

| Risk | Probability | Impact | Mitigation |
|------|------------|--------|-----------|
| RNG/piece-generator drift between client and server during VS replay | Low | High | Both import the exact same `src/engine/pieces.ts` & `rng.ts`; add Vitest parity test replaying 100 random VS games |
| `SESSION_SECRET` / `ALLOWED_ORIGINS` missing on Render deploy causing boot crash | Medium | High | Document explicitly in `render.yaml` & `docs/render_upstash_deploy_guide.md`; print clear startup diagnostic naming missing env var |
| Legitimate high-combo Classic run falsely rejected by plausibility bounds | Low | Medium | Calibrate upper bounds against `puzzleSim.ts` (`500` runs max observed score/move ratios + `25%` safety margin) |

## Performance Implications

| Metric | Before | Expected After | Budget |
|--------|--------|---------------|--------|
| Server CPU per VS move | `< 0.1 ms` | `~0.3–0.8 ms` (8×8 placement + clear) | `<= 5 ms` |
| Server Memory per VS match | `~2 KB` | `~6 KB` | `<= 20 KB` |
| WS Network Bandwidth (VS) | `~1.5 KB/s` (full 64-cell grid) | `~0.4 KB/s` (compact move tuple) | `<= 2 KB/s` |

## Migration Plan

1. Enforce `deviceSecret` + early `M5` `/api/session` bootstrap and WS `Sec-WebSocket-Protocol` auth in `server/index.ts`, `server/sessionAuth.ts`, and `src/systems/multiplayer.ts`.
2. Strip `onlinePlayerIds` from public endpoints and add `--prod` fail-fast checks for `SESSION_SECRET` / `ALLOWED_ORIGINS`.
3. Wire `vs:move` deterministic replay in `server/matchmaker.ts` + `PlayArena` VS hook, plus `PROP-03` honest bot handover.
4. Wire Classic telemetry digest, `H-04` pre-revive freeze, `C-01` offline retry queue, and server-authoritative `reconcileLeaderboardEntries`.
5. Expand `server/__tests__/securityAndBilling.test.ts` and `matchmaker.test.ts` to cover all attack scenarios.

**Rollback plan**: Feature-flag `VS_SERVER_REPLAY=true` in staging during QA; production launch requires it enabled (`true`).

## Validation Criteria

- [ ] Unauthenticated `/ws` connection or mismatched `hello.playerId` is rejected with `401` / close `1008` in `securityAndBilling.test.ts`.
- [ ] Forged `vs:move` (invalid placement, wrong piece index, or impossible score claim) is rejected by `Matchmaker` replay verifier.
- [ ] `POST /api/leaderboard/submit` with `{ score: 2000000, movesCount: 1 }` returns `422`; revived Classic run submits `preReviveScore` only (`H-04`).
- [ ] `GET /api/vs/presence` and `GET /api/health` contain zero `playerId` strings.
- [ ] Server started with `--prod` and unset `SESSION_SECRET` or `ALLOWED_ORIGINS` exits non-zero with clear error.

## GDD Requirements Addressed

| GDD Document | System | Requirement | How This ADR Satisfies It |
|-------------|--------|-------------|--------------------------|
| `design/gdd/vs-mmr-leagues.md` | 1v1 VS & MMR | `PROP-03` honest bot handover, `SEC-P0-01/02` fair play, `H-03` symmetric MMR loss | Authenticated `/ws` + server deterministic move replay + explicit bot handover |
| `design/gdd/clubs-leaderboard.md` | Clubs & Leaderboard | `PROP-10` Feedback #38 `49,751` fix (`C-01`), `SEC-P1-08` server authority | Unboosted `bestClassicScore`, offline retry queue, server-authoritative reconciliation |
| `design/gdd/rewarded-ads.md` | Rewarded Ads | `H-04` Classic revive freezes Weekly/Global LB score at pre-revive value | `ClassicSubmitPayload.preReviveScore` + server enforcement |

## Related

- [architecture.md](./architecture.md)
- [ADR-0001](./ADR-01-option-b-perf-and-module-split.md)
- [ADR-0003](./ADR-03-save-quarantine-wallet-and-kv-atomicity.md)
- [PHASE0_SECURITY_AUDIT.md](../PHASE0_SECURITY_AUDIT.md)
