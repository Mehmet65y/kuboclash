# ADR-0003: Save Quarantine, Signed Profile Integrity, UTC+3 Clock Authority & Atomic Upstash KV

## Status

Accepted

## Date

2026-12-21

## Last Verified

2026-12-21

## Decision Makers

Technical Director, Systems Programmer, Producer, UX Designer

## Summary

To remediate `SEC-P0-03`, `SEC-P1-06`, and `SEC-P1-07` while preserving 100% offline solo playability (`Pillar 1/4`), KuboClash wraps `kuboclash_profile_v1` in a versioned, HMAC/checksummed integrity envelope with non-destructive corruption quarantine (`kuboclash_profile_corrupt_backup_v1`) and strict bounds clamping, synchronizes a server-authoritative UTC+3 clock offset (`GET /api/time`) across all daily/seasonal resets (`maxSeenDateKey` everywhere), and replaces monolithic Upstash KV JSON overwrites with awaited, per-entity keys and atomic Redis `SET ... NX` locks. Full server-side soft-currency RPC wallet authority is explicitly scoped to post-launch to avoid breaking offline solo play.

## Engine Compatibility

| Field | Value |
|-------|-------|
| **Engine** | Web Storage (`localStorage`), Web Crypto / SubtleCrypto (HMAC/SHA-256), Node.js, Upstash Redis REST API |
| **Domain** | Core / Persistence / Networking / Economy |
| **Knowledge Risk** | LOW — standard localStorage migration, Upstash REST `SET key val NX EX`, UTC+3 calendar arithmetic |
| **References Consulted** | `docs/PHASE0_SECURITY_AUDIT.md`, `design/ux/loading-entry-ux-spec.md`, `docs/ECONOMY.md`, `server/cloudKv.ts`, `server/billingVerifier.ts` |
| **Post-Cutoff APIs Used** | None |
| **Verification Required** | Unit tests for corrupt save quarantine, forward/backward clock-tamper immunity across `dailyTournament`/`liveEvents`/`kuboPass`/`clubSystem`, and concurrent Upstash `SET NX` lock tests |

## ADR Dependencies

| Field | Value |
|-------|-------|
| **Depends On** | ADR-0001 (`useProfileStore.ts` debounced persistence), ADR-0002 (authenticated session & `deviceSecret`) |
| **Enables** | ADR-0004 (atomic billing token locks & safe profile persistence during IAP delivery) |
| **Blocks** | Phase 4/5 Loading Screen (`CorruptSaveRecoveryCard`), Lucky Wheel sync commit (`PROP-06`), Kubo Pass rollover (`PROP-05`) |
| **Ordering Note** | Profile schema v2 migration must preserve 100% backward read compatibility with existing v1 `kuboclash_profile_v1` saves on closed-test devices. |

## Context

### Problem Statement

1. **`SEC-P0-03` (Unsigned Plaintext Profile & Silent Wipe):** `loadProfile()` (`src/systems/economy.ts:409-537`) reads `localStorage['kuboclash_profile_v1']` with zero checksum/signature and zero bounds validation (allowing trivial Trophy/IAP unlocks in DevTools/rooted devices) and silently resets corrupt JSON to a default profile without preserving a backup (`loading-entry-ux-spec.md` §7.4a).
2. **`SEC-P1-07` (Forward Clock Abuse & Missing `maxSeenDateKey`):** All daily/weekly/season resets trust `new Date()` on the device clock. Advancing the clock `+1 day` farms Daily Streak, Wheel, Ads, Weekly (`+300🏆`), and Season (`+600🏆`) payouts; `dailyTournament.ts`, `liveEvents.ts`, `kuboPass.ts`, and `clubSystem.ts` lack `maxSeenDateKey` guards, enabling infinite date-toggle loops.
3. **`SEC-P1-06` (Monolithic Upstash KV Overwrite & Fire-and-Forget Writes):** `server/billingVerifier.ts:242-250` overwrites the entire `kuboclash:billing_tokens:v1` JSON blob on every purchase using non-atomic `GET -> SET`, risking last-writer-wins data loss under horizontal scaling and hitting Upstash value size limits; `leaderboardStore.ts`, `matchmaker.ts`, and `sessionAuth.ts` call `void cloudKvSet(...)` without awaiting.
4. **`PROP-06` (Wheel Commit Race):** `LuckyWheelModal` commits rewards after a `2.75s` animation timer instead of synchronously on spin start.

### Current State

- `rewardedAds.ts`, `luckyWheel.ts`, `dailyQuests.ts`, and `potions.ts` have backward-clock guards (`maxSeenDateKey`), but no server time anchor and no coverage in `dailyTournament.ts`, `liveEvents.ts`, or `kuboPass.ts`.
- `server/cloudKv.ts` wraps Upstash REST `GET`/`SET` without `SET ... NX` atomic lock primitives.

### Constraints

- Classic and Adventure must remain 100% playable offline (`Pillar 1/4`).
- Existing closed-test players (`v1.0.5`) must upgrade seamlessly from `v1` plaintext saves to `v2` integrity-enveloped saves without losing a single Trophy, star, or cosmetic.
- Never log or expose `deviceSecret` or raw save tokens.

### Requirements

- Corrupt `kuboclash_profile_v1` is quarantined to `kuboclash_profile_corrupt_backup_v1` before any reset, pausing boot at `M3 (70%)` for `CorruptSaveRecoveryCard`.
- Tampered local fields exceeding sane bounds or failing integrity check are flagged/clamped and never trusted for server IAP/leaderboard/VS state.
- Server `GET /api/time` supplies signed UTC+3 epoch; all daily/weekly/season resets enforce monotonic `maxSeenDateKey`.
- All Upstash billing token writes use atomic `SET billing_token:token:<hash> <json> NX` and fail closed (`503`) if Upstash is unconfigured in `--prod`.

## Decision

### 1. Save Schema v2, Integrity Envelope & Non-Destructive Quarantine (`SEC-P0-03`, `PROP-09`)
- **Seamless v1 -> v2 Migration:** On first load of a legacy plaintext `kuboclash_profile_v1`, `loadProfile()` migrates it in-place to `{ schemaVersion: 2, payload: PlayerProfile, integrity: sha256(canonicalJson(payload) + deviceSecret) }` with zero data loss. Daily rewarded-ad counters previously stored in standalone `kuboclash_rewarded_ads_v1` are folded into `PlayerProfile.rewardedAdsState` inside `ProfileEnvelopeV2` (with one-time legacy read migration) so deleting `kuboclash_rewarded_ads_v1` can no longer reset daily ad caps (`SEC-P0-03`).
- **Corruption Quarantine:** If `JSON.parse` throws or required structural invariants fail, `loadProfile()` returns `{ status: 'corrupt', rawBackupKey: 'kuboclash_profile_corrupt_backup_v1' }`, writes the raw string to `kuboclash_profile_corrupt_backup_v1`, and **does not overwrite** `kuboclash_profile_v1` until the player taps `Retry Load` or `Start Fresh Safely` on `CorruptSaveRecoveryCard` (`loading-entry-ux-spec.md` §7.4a).
- **Tamper & Bounds Defense:** On every load, `sanitizeProfileBounds()` clamps impossible values (negative currencies, unknown SKU/theme IDs, potion durations > `durationMs`, `gold_cup` caps). If `integrity` fails verification against `deviceSecret`, paid IAP entitlements (`purchasedBundles`, `kuboPass.goldUnlocked`) are reconciled strictly against server-verified entitlements on next online sync.
- **Explicit Launch vs Post-Launch Scope:** Server-verified IAP entitlements + signed local envelope + server-verified leaderboards/VS ship at Launch; moving every offline Classic/Adventure Trophy delta to online-only server wallet RPCs is explicitly deferred post-launch to protect 100% offline solo play.

### 2. Server UTC+3 Clock Authority & Universal `maxSeenDateKey` (`SEC-P1-07`, `PROP-05`, `PROP-06`)
- **`GET /api/time`:** Lightweight endpoint returning `{ serverEpochMs, trDateKey, weeklyPeriodId, vsSeasonId }`. On boot (`M5`) and foreground resume, client computes `clockOffsetMs = serverEpochMs - Date.now()` and stores a monotonic `lastTrustedServerEpochMs` + `maxSeenDateKey`.
- **Universal `maxSeenDateKey` Guard:** Extend `maxSeenDateKey` + `lastClaimedPeriodId` guards to `dailyTournament.ts`, `liveEvents.ts`, `kuboPass.ts` (including season rollover auto-claim per `PROP-05` `H-11`), and `clubSystem.ts`, eliminating both forward-jump and backward-toggle farming.
- **Synchronous Wheel Commit (`PROP-06`):** `LuckyWheelModal` commits the RNG outcome and calls `saveProfile(next)` synchronously on spin start before playing the `2.75s` wheel animation, eliminating crash-reroll exploits.

### 3. Atomic Upstash Redis `SET NX` & Awaited Persistence (`SEC-P1-06`)
- **Retire Monolithic Snapshot:** Remove full-map `kuboclash:billing_tokens:v1` overwrites in `server/billingVerifier.ts`. Store each token/order exclusively under per-entity keys using the existing closed-test prefix (`billing_token:token:<sha256>`, `billing_token:order:<orderId>`, `billing_token:owner:<playerId>`).
- **Atomic Claim Lock:** Add `cloudKvSetNx(key, value, ttlSec)` in `server/cloudKv.ts` using Upstash REST `["SET", key, value, "NX", "EX", ttl]` to serialize concurrent verify/restore calls across horizontally scaled instances.
- **Awaited Writes & Prod Fail-Fast:** `await` Cloud KV writes in `LeaderboardStore.save()`, `Matchmaker.saveDirectory()`, and `SessionAuth.saveDeviceBindings()` (with coalesced write queue to avoid blocking hot paths). In `--prod`, fail fast on startup if `UPSTASH_REDIS_REST_URL` or `UPSTASH_REDIS_REST_TOKEN` is missing so ephemeral Render disk fallback can never silently lose billing tokens.

### Architecture

```
localStorage['kuboclash_profile_v1']
   │
   ├─► Valid JSON & Schema v1/v2 ──► verifyIntegrity(deviceSecret) + sanitizeBounds()
   │                                    └──► Sync UTC+3 offset via GET /api/time
   │                                         └──► Monotonic maxSeenDateKey across ALL meta systems
   │
   └─► Corrupt JSON / Invalid Schema ──► Copy raw -> 'kuboclash_profile_corrupt_backup_v1'
                                         └──► Pause Boot M3 (70%) -> CorruptSaveRecoveryCard

Server Billing / Auth / LB Writes
   └──► server/cloudKv.ts
          ├── cloudKvSetNx("lock:billing:<tokenHash>", instanceId, 30)        [Atomic Redis NX]
          ├── Per-entity key SET ("billing_token:token:<tokenHash>", record)  [No monolithic blob]
          └── Fail-fast startup check if UPSTASH_* missing in --prod
```

### Key Interfaces

```ts
export interface ProfileEnvelopeV2 {
  schemaVersion: 2;
  payload: PlayerProfile;
  integrity: string; // SHA-256 hex(canonical(payload) + deviceSecret)
  savedAtEpochMs: number;
}

export type ProfileLoadResult =
  | { status: 'ok'; profile: PlayerProfile; migratedFromV1: boolean; integrityValid: boolean }
  | { status: 'corrupt'; backupKey: 'kuboclash_profile_corrupt_backup_v1'; reason: string }
  | { status: 'newer_schema'; foundVersion: number; supportedVersion: 2 };

export interface ServerTimeResponse {
  serverEpochMs: number;
  trDateKey: string;      // YYYY-MM-DD in UTC+3
  weeklyPeriodId: string;
  vsSeasonId: string;
}

export function cloudKvSetNx(key: string, value: string, ttlSeconds?: number): Promise<boolean>;
```

### Implementation Guidelines

- Keep `canonicalJson` deterministic (sorted keys) so integrity hashes are stable across JS engines.
- Never overwrite `kuboclash_profile_v1` if `schemaVersion > 2` (surface `UpdateAvailableCard` per `loading-entry-ux-spec.md` §7.4b).
- Use a short coalesced write queue (`250ms`) for `Matchmaker.saveDirectory()` so awaiting KV never stalls WebSocket ticks, while `BillingVerifier` awaits every individual `SET NX` synchronously before returning `200`.

## Alternatives Considered

### Alternative 1: Online-Only Server Soft-Currency Wallet at Launch

- **Description**: Move all Trophy earns/spends (Classic, Adventure, Quests, Wheel, Shop) to mandatory server RPCs.
- **Pros**: Eliminates all client-side soft-currency tampering.
- **Cons**: Breaks 100% offline Classic/Adventure play (`Pillar 1/4`), triples Phase 4/5 backend scope, and adds latency to every single solo run.
- **Estimated Effort**: 3×–4× chosen approach.
- **Rejection Reason**: Violates offline-first player pillar and Producer's bounded Phase 4/5 launch scope. Revisit post-launch as optional cloud sync.

### Alternative 2: Keep Monolithic `kuboclash:billing_tokens:v1` with Optimistic Locking

- **Description**: Retain single JSON blob with Redis `WATCH`/`MULTI`.
- **Pros**: Fewer keys in Upstash.
- **Cons**: Still hits Upstash single-value size ceiling as purchases grow and degrades throughput under concurrency.
- **Estimated Effort**: 1× chosen approach.
- **Rejection Reason**: Per-entity keys + `SET NX` is simpler, O(1), and scales indefinitely.

## Consequences

### Positive

- Closes `SEC-P0-03` (quarantine + integrity envelope + bounds), `SEC-P1-06` (atomic KV + no snapshot race), and `SEC-P1-07` (UTC+3 + universal `maxSeenDateKey`).
- Protects closed-test players from silent profile wipes and unifies boot recovery with `loading-entry-ux-spec.md`.
- Eliminates Lucky Wheel `2.75s` crash-reroll (`PROP-06`) and Kubo Pass rollover bugs (`PROP-05`).

### Negative

- Client-side integrity hash raises the bar significantly against casual tampering but cannot stop a determined attacker who extracts `deviceSecret` from a rooted device (mitigated because competitive leaderboards, 1v1 VS MMR, and paid IAP verification are server-authoritative via `ADR-02` and `ADR-04`).

### Neutral

- Existing v1 profiles upgrade transparently on first launch after update.

## Risks

| Risk | Probability | Impact | Mitigation |
|------|------------|--------|-----------|
| Offline player travels across timezones legitimately | Medium | Low | All daily resets already use fixed `TR UTC+3` (`Europe/Istanbul`), independent of local timezone; `maxSeenDateKey` only blocks backward date jumps |
| Upstash REST transient latency spikes during billing verification | Low | Medium | Keep `10s` timeout + fail-closed `503` so Play Billing retains unconsumed purchase for automatic retry (`ADR-04`) |
| Schema v2 migration edge case on partial v1 saves | Low | High | Add comprehensive Vitest fixture suite testing `v1.0.0..v1.0.6` legacy save payloads |

## Performance Implications

| Metric | Before | Expected After | Budget |
|--------|--------|---------------|--------|
| Boot M3 profile load + hash | `10–20 ms` | `12–28 ms` | `<= 45 ms` |
| Profile save during gameplay | Sync `JSON.stringify` every state change | Debounced `250 ms` + `pagehide` flush | `0 ms` on hot drag/clear frames |
| Server billing KV write | O(N) monolithic JSON overwrite | O(1) per-token `SET NX` (~15–40 ms) | `<= 150 ms` |

## Migration Plan

1. Implement `ProfileEnvelopeV2`, `sanitizeProfileBounds()`, and `kuboclash_profile_corrupt_backup_v1` quarantine in `src/systems/economy.ts` + `useProfileStore.ts`.
2. Add `GET /api/time` on `server/index.ts` and wire UTC+3 offset + `maxSeenDateKey` into `dailyTournament.ts`, `liveEvents.ts`, `kuboPass.ts`, and `clubSystem.ts`.
3. Update `LuckyWheelModal.tsx` to commit spin outcome synchronously on spin start (`PROP-06`).
4. Add `cloudKvSetNx` in `server/cloudKv.ts`, migrate `server/billingVerifier.ts` to per-entity keys (with one-time read fallback from legacy snapshot key), and add `--prod` Upstash fail-fast check.

**Rollback plan**: `ProfileEnvelopeV2` keeps `payload` structurally identical to `PlayerProfile`; legacy readers can unwrap `payload` if needed, and `billingVerifier.ts` retains read-only fallback for existing `kuboclash:billing_tokens:v1` records during transition.

## Validation Criteria

- [ ] Corrupt `localStorage['kuboclash_profile_v1']` triggers `status: 'corrupt'`, preserves raw string in `kuboclash_profile_corrupt_backup_v1`, and never wipes original key automatically.
- [ ] Forward/backward clock shifts in `antiTamper.test.ts` yield `0` duplicate rewards across `dailyQuests`, `dailyTournament`, `liveEvents`, `kuboPass`, `luckyWheel`, and `clubSystem`.
- [ ] Concurrent duplicate `verifyReceipt` calls in `securityAndBilling.test.ts` execute atomically via `cloudKvSetNx` with exactly `1` grant and `1` `409` rejection.
- [ ] Server started with `--prod` and missing `UPSTASH_REDIS_REST_URL`/`TOKEN` fails fast with exit code `1`.

## GDD Requirements Addressed

| GDD Document | System | Requirement | How This ADR Satisfies It |
|-------------|--------|-------------|--------------------------|
| `design/ux/loading-entry-ux-spec.md` | Boot & Entry UX | Non-destructive corrupt save quarantine at `M3 (70%)` | `ProfileLoadResult` quarantine to `kuboclash_profile_corrupt_backup_v1` |
| `design/gdd/kubo-pass.md` | Kubo Pass | `PROP-05` `maxSeenDateKey` + season rollover auto-claim (`H-11`) | Universal `maxSeenDateKey` + UTC+3 clock authority |
| `design/gdd/lucky-wheel.md` | Lucky Wheel | `PROP-06` synchronous spin-start commit | Commit + `saveProfile` prior to `2.75s` animation |
| `design/gdd/daily-quests-streak.md` | Daily Meta | UTC+3 server sync & anti-clock-abuse | `GET /api/time` offset + `maxSeenDateKey` in `dailyTournament` & `liveEvents` |

## Related

- [architecture.md](./architecture.md)
- [ADR-0002](./ADR-02-ws-auth-and-score-verification.md)
- [ADR-0004](./ADR-04-play-billing-and-android-hardening.md)
- [PHASE0_SECURITY_AUDIT.md](../PHASE0_SECURITY_AUDIT.md)
