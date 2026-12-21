import crypto from 'node:crypto';
import fs from 'node:fs';
import type http from 'node:http';
import net from 'node:net';
import os from 'node:os';
import path from 'node:path';
import type { AddressInfo } from 'node:net';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { WebSocket } from 'ws';
import { BillingVerifier } from '../billingVerifier';
import { createAppServer } from '../index';
import { LeaderboardStore } from '../leaderboardStore';
import { Matchmaker } from '../matchmaker';
import {
  EndpointRateLimiter,
  getClientIp,
  SESSION_HEADER_NAME,
  SessionAuth,
  SlidingWindowRateLimiter,
} from '../sessionAuth';

const VALID_SKU = 'com.kuboclash.bundle_starter_champ';
const OTHER_VALID_SKU = 'com.kuboclash.bundle_ice_fire';
const CONSUMABLE_SKU = 'com.kuboclash.pack_trophies_small';

const tempDirs: string[] = [];

function makeTmpDir(): string {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'kubo-sec-'));
  tempDirs.push(dir);
  return dir;
}

function makeRsaServiceAccount(): {
  serviceAccountJson: string;
  publicKey: crypto.KeyObject;
  clientEmail: string;
} {
  const { publicKey, privateKey } = crypto.generateKeyPairSync('rsa', {
    modulusLength: 2048,
  });
  const privatePem = privateKey.export({ type: 'pkcs8', format: 'pem' }).toString();
  const clientEmail = 'billing-verifier@kuboclash-test.iam.gserviceaccount.com';
  return {
    serviceAccountJson: JSON.stringify({
      type: 'service_account',
      client_email: clientEmail,
      private_key: privatePem,
    }),
    publicKey,
    clientEmail,
  };
}

afterEach(() => {
  while (tempDirs.length > 0) {
    const dir = tempDirs.pop();
    if (dir) {
      fs.rmSync(dir, { recursive: true, force: true });
    }
  }
});

describe('Work Package 1A: BillingVerifier (Google Play & Replay Protection)', () => {
  it('creates billing_tokens.json on demand and blocks duplicate orderId & purchaseToken across instances', async () => {
    const tmpDir = makeTmpDir();
    const tokenFile = path.join(tmpDir, 'nested', 'billing_tokens.json');
    expect(fs.existsSync(tokenFile)).toBe(false);

    const verifier1 = new BillingVerifier({ dataFile: tokenFile, isProd: false });
    const first = await verifier1.verifyReceipt({
      playerId: 'KC-TEST01',
      receipt: {
        mode: 'sandbox',
        playProductId: VALID_SKU,
        orderId: 'ORD-1001',
        purchaseToken: 'TOK-1001',
      },
    });
    expect(first).toMatchObject({
      ok: true,
      verified: true,
      status: 200,
      mode: 'sandbox',
      bundleId: 'bundle_starter_champ',
      orderId: 'ORD-1001',
    });
    expect(fs.existsSync(tokenFile)).toBe(true);

    // Simulate process restart with a brand-new verifier reading the same file
    const verifier2 = new BillingVerifier({ dataFile: tokenFile, isProd: false });

    const replayOrder = await verifier2.verifyReceipt({
      playerId: 'KC-TEST01',
      receipt: {
        mode: 'sandbox',
        playProductId: VALID_SKU,
        orderId: 'ORD-1001',
        purchaseToken: 'TOK-NEW-2',
      },
    });
    expect(replayOrder).toMatchObject({
      ok: false,
      verified: false,
      duplicate: true,
      status: 409,
    });

    const replayToken = await verifier2.verifyReceipt({
      playerId: 'KC-TEST01',
      receipt: {
        mode: 'sandbox',
        playProductId: VALID_SKU,
        orderId: 'ORD-NEW-2',
        purchaseToken: 'TOK-1001',
      },
    });
    expect(replayToken).toMatchObject({
      ok: false,
      verified: false,
      duplicate: true,
      status: 409,
    });
  });

  it('rejects sandbox/non-google_play receipts with 403 and unconfigured SA with 503 in production', async () => {
    const tmpDir = makeTmpDir();
    const tokenFile = path.join(tmpDir, 'billing_tokens.json');
    const verifier = new BillingVerifier({
      dataFile: tokenFile,
      isProd: true,
      serviceAccountJson: '',
    });

    const sandboxRes = await verifier.verifyReceipt({
      playerId: 'KC-PROD01',
      receipt: {
        mode: 'sandbox',
        playProductId: VALID_SKU,
        orderId: 'SANDBOX-1',
        purchaseToken: 'sandbox_tok_1',
      },
    });
    expect(sandboxRes).toMatchObject({ ok: false, verified: false, status: 403 });

    const missingModeRes = await verifier.verifyReceipt({
      playerId: 'KC-PROD01',
      receipt: {
        playProductId: VALID_SKU,
        orderId: 'ORD-NOMODE',
        purchaseToken: 'tok_nomode',
      },
    });
    expect(missingModeRes).toMatchObject({ ok: false, verified: false, status: 403 });

    const missingTokenRes = await verifier.verifyReceipt({
      playerId: 'KC-PROD01',
      receipt: {
        mode: 'google_play',
        playProductId: VALID_SKU,
        orderId: 'GPA.1234',
      },
    });
    expect(missingTokenRes).toMatchObject({ ok: false, verified: false, status: 400 });

    const unconfiguredRes = await verifier.verifyReceipt({
      playerId: 'KC-PROD01',
      receipt: {
        mode: 'google_play',
        playProductId: VALID_SKU,
        orderId: 'GPA.1234',
        purchaseToken: 'real_token_123',
      },
    });
    expect(unconfiguredRes).toMatchObject({ ok: false, verified: false, status: 503 });
    expect(unconfiguredRes.error).toContain('Google Play verification not configured');
  });

  it('signs RS256 JWT assertion, verifies purchaseState === 0 via Google Play API, and rejects invalid states', async () => {
    const tmpDir = makeTmpDir();
    const tokenFile = path.join(tmpDir, 'billing_tokens.json');
    const { serviceAccountJson, publicKey, clientEmail } = makeRsaServiceAccount();

    let nextPurchaseState = 0;
    let nextPlayStatus = 200;
    let verifiedJwtSignature = false;
    let calledAndroidPublisherUrl = '';

    const mockFetch = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = String(input);
      if (url === 'https://oauth2.googleapis.com/token') {
        const params = new URLSearchParams(String(init?.body ?? ''));
        expect(params.get('grant_type')).toBe('urn:ietf:params:oauth:grant-type:jwt-bearer');
        const assertion = params.get('assertion') || '';
        const [hdrB64, payB64, sigB64] = assertion.split('.');
        const hdr = JSON.parse(Buffer.from(hdrB64, 'base64url').toString('utf8')) as {
          alg: string;
          typ: string;
        };
        const pay = JSON.parse(Buffer.from(payB64, 'base64url').toString('utf8')) as {
          iss: string;
          scope: string;
          aud: string;
        };
        expect(hdr).toEqual({ alg: 'RS256', typ: 'JWT' });
        expect(pay.iss).toBe(clientEmail);
        expect(pay.scope).toBe('https://www.googleapis.com/auth/androidpublisher');
        expect(pay.aud).toBe('https://oauth2.googleapis.com/token');

        verifiedJwtSignature = crypto.verify(
          'RSA-SHA256',
          Buffer.from(`${hdrB64}.${payB64}`),
          publicKey,
          Buffer.from(sigB64, 'base64url')
        );
        expect(verifiedJwtSignature).toBe(true);

        return new Response(
          JSON.stringify({ access_token: 'mock_google_access_tok', expires_in: 3600 }),
          { status: 200 }
        );
      }

      if (url.startsWith('https://androidpublisher.googleapis.com/androidpublisher/v3/applications/')) {
        calledAndroidPublisherUrl = url;
        const headers = new Headers(init?.headers);
        expect(headers.get('authorization')).toBe('Bearer mock_google_access_tok');
        if (nextPlayStatus !== 200) {
          return new Response(JSON.stringify({ error: { message: 'Invalid token' } }), {
            status: nextPlayStatus,
          });
        }
        return new Response(JSON.stringify({ purchaseState: nextPurchaseState }), { status: 200 });
      }

      throw new Error(`Unexpected fetch URL: ${url}`);
    }) as unknown as typeof fetch;

    const verifier = new BillingVerifier({
      dataFile: tokenFile,
      isProd: true,
      serviceAccountJson,
      fetchImpl: mockFetch,
    });

    // Purchase state 1 (Canceled) -> 403 and must NOT consume token
    nextPurchaseState = 1;
    const canceled = await verifier.verifyReceipt({
      playerId: 'KC-PROD01',
      receipt: {
        mode: 'google_play',
        playProductId: VALID_SKU,
        orderId: 'GPA.CANCELED-1',
        purchaseToken: 'gp_tok_canceled',
      },
    });
    expect(canceled).toMatchObject({ ok: false, verified: false, status: 403 });
    expect(verifiedJwtSignature).toBe(true);

    // Google Play HTTP 404 -> 403
    nextPlayStatus = 404;
    const apiReject = await verifier.verifyReceipt({
      playerId: 'KC-PROD01',
      receipt: {
        mode: 'google_play',
        playProductId: VALID_SKU,
        orderId: 'GPA.NOTFOUND-1',
        purchaseToken: 'gp_tok_missing',
      },
    });
    expect(apiReject).toMatchObject({ ok: false, verified: false, status: 403 });

    // Valid purchaseState === 0 -> 200 and persisted
    nextPlayStatus = 200;
    nextPurchaseState = 0;
    const ok = await verifier.verifyReceipt({
      playerId: 'KC-PROD01',
      receipt: {
        mode: 'google_play',
        playProductId: VALID_SKU,
        orderId: 'GPA.VALID-100',
        purchaseToken: 'gp_tok_valid_100',
      },
    });
    expect(ok).toMatchObject({
      ok: true,
      verified: true,
      status: 200,
      mode: 'google_play',
      bundleId: 'bundle_starter_champ',
      orderId: 'GPA.VALID-100',
    });
    expect(calledAndroidPublisherUrl).toContain(
      `/applications/com.kuboclash.game/purchases/products/${VALID_SKU}/tokens/gp_tok_valid_100`
    );

    // Replay same Google Play token -> 409
    const replay = await verifier.verifyReceipt({
      playerId: 'KC-PROD02',
      receipt: {
        mode: 'google_play',
        playProductId: VALID_SKU,
        orderId: 'GPA.DIFFERENT-ORDER',
        purchaseToken: 'gp_tok_valid_100',
      },
    });
    expect(replay).toMatchObject({ ok: false, verified: false, duplicate: true, status: 409 });
  });

  it('prevents concurrent duplicate verification race conditions with 409', async () => {
    const tmpDir = makeTmpDir();
    const { serviceAccountJson } = makeRsaServiceAccount();
    let releasePlayResponse!: () => void;
    const playGate = new Promise<void>((resolve) => {
      releasePlayResponse = resolve;
    });

    const mockFetch = vi.fn(async (input: RequestInfo | URL) => {
      const url = String(input);
      if (url === 'https://oauth2.googleapis.com/token') {
        return new Response(JSON.stringify({ access_token: 'tok', expires_in: 3600 }), {
          status: 200,
        });
      }
      await playGate;
      return new Response(JSON.stringify({ purchaseState: 0 }), { status: 200 });
    }) as unknown as typeof fetch;

    const verifier = new BillingVerifier({
      dataFile: path.join(tmpDir, 'billing.json'),
      isProd: true,
      serviceAccountJson,
      fetchImpl: mockFetch,
    });

    const p1 = verifier.verifyReceipt({
      playerId: 'KC-RACE1',
      receipt: {
        mode: 'google_play',
        playProductId: VALID_SKU,
        orderId: 'GPA.RACE-1',
        purchaseToken: 'gp_race_tok',
      },
    });
    const p2 = verifier.verifyReceipt({
      playerId: 'KC-RACE1',
      receipt: {
        mode: 'google_play',
        playProductId: VALID_SKU,
        orderId: 'GPA.RACE-1',
        purchaseToken: 'gp_race_tok',
      },
    });

    // Second call enters synchronously into in-flight lock and fails immediately
    const r2 = await p2;
    releasePlayResponse();
    const r1 = await p1;

    expect(r1).toMatchObject({ ok: true, verified: true, status: 200 });
    expect(r2).toMatchObject({ ok: false, verified: false, duplicate: true, status: 409 });
  });

  it('syncs and persists consumed billing tokens via Cloud KV when configured', async () => {
    const tmpDir = makeTmpDir();
    const kv = new Map<string, string>();
    const cloudFetch = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = String(input);
      if (init?.method === 'POST') {
        const [, key, value] = JSON.parse(String(init.body)) as [string, string, string];
        kv.set(key, value);
        return new Response(JSON.stringify({ result: 'OK' }), { status: 200 });
      }
      const key = decodeURIComponent(url.split('/get/')[1] ?? '');
      return new Response(JSON.stringify({ result: kv.get(key) ?? null }), { status: 200 });
    }) as unknown as typeof fetch;

    const originalFetch = globalThis.fetch;
    globalThis.fetch = cloudFetch;
    try {
      const cloudConfig = { url: 'https://mock-upstash.local', token: 'tok' };
      const v1 = new BillingVerifier({
        dataFile: path.join(tmpDir, 'b1.json'),
        isProd: false,
        cloudKey: 'test:billing:v1',
        cloudConfig,
      });
      await v1.syncFromCloud();
      const res1 = await v1.verifyReceipt({
        playerId: 'KC-CLOUD1',
        receipt: {
          mode: 'sandbox',
          playProductId: VALID_SKU,
          orderId: 'ORD-CLOUD-1',
          purchaseToken: 'TOK-CLOUD-1',
        },
      });
      expect(res1.verified).toBe(true);
      await new Promise((r) => setTimeout(r, 20));

      const v2 = new BillingVerifier({
        dataFile: path.join(tmpDir, 'b2_empty_disk.json'),
        isProd: false,
        cloudKey: 'test:billing:v1',
        cloudConfig,
      });
      expect(await v2.syncFromCloud()).toBe(true);

      const replay = await v2.verifyReceipt({
        playerId: 'KC-CLOUD1',
        receipt: {
          mode: 'sandbox',
          playProductId: VALID_SKU,
          orderId: 'ORD-CLOUD-NEW',
          purchaseToken: 'TOK-CLOUD-1',
        },
      });
      expect(replay).toMatchObject({ ok: false, verified: false, duplicate: true, status: 409 });
    } finally {
      globalThis.fetch = originalFetch;
    }
  });

  it('allows idempotent restoreCheck re-verification only for matching owner and persists tokenOwners', async () => {
    const tmpDir = makeTmpDir();
    const tokenFile = path.join(tmpDir, 'billing_tokens.json');
    const verifier1 = new BillingVerifier({ dataFile: tokenFile, isProd: false });

    const initial = await verifier1.verifyReceipt({
      playerId: 'KC-OWNER1',
      receipt: {
        mode: 'sandbox',
        playProductId: VALID_SKU,
        orderId: 'ORD-RESTORE-1',
        purchaseToken: 'TOK-RESTORE-1',
      },
    });
    expect(initial).toMatchObject({ ok: true, verified: true, status: 200 });

    const persisted = JSON.parse(fs.readFileSync(tokenFile, 'utf8')) as {
      tokenOwners?: Record<string, string>;
    };
    expect(persisted.tokenOwners).toMatchObject({
      'order:ORD-RESTORE-1': 'KC-OWNER1',
      'token:TOK-RESTORE-1': 'KC-OWNER1',
    });

    const verifier2 = new BillingVerifier({ dataFile: tokenFile, isProd: false });

    // Normal checkout without restoreCheck still blocks replay
    const nonRestore = await verifier2.verifyReceipt({
      playerId: 'KC-OWNER1',
      restoreCheck: false,
      receipt: {
        mode: 'sandbox',
        playProductId: VALID_SKU,
        orderId: 'ORD-RESTORE-1',
        purchaseToken: 'TOK-RESTORE-1',
      },
    });
    expect(nonRestore).toMatchObject({ ok: false, verified: false, duplicate: true, status: 409 });

    // Different playerId with restoreCheck: true is rejected
    const wrongOwner = await verifier2.verifyReceipt({
      playerId: 'KC-INTRUDER',
      restoreCheck: true,
      receipt: {
        mode: 'sandbox',
        playProductId: VALID_SKU,
        orderId: 'ORD-RESTORE-1',
        purchaseToken: 'TOK-RESTORE-1',
      },
    });
    expect(wrongOwner).toMatchObject({ ok: false, verified: false, duplicate: true, status: 409 });

    // Missing playerId with restoreCheck: true is rejected
    const missingOwner = await verifier2.verifyReceipt({
      restoreCheck: true,
      receipt: {
        mode: 'sandbox',
        playProductId: VALID_SKU,
        orderId: 'ORD-RESTORE-1',
        purchaseToken: 'TOK-RESTORE-1',
      },
    });
    expect(missingOwner).toMatchObject({ ok: false, verified: false, duplicate: true, status: 409 });

    // Mismatched SKU with restoreCheck: true is rejected
    const wrongSku = await verifier2.verifyReceipt({
      playerId: 'KC-OWNER1',
      restoreCheck: true,
      receipt: {
        mode: 'sandbox',
        playProductId: OTHER_VALID_SKU,
        orderId: 'ORD-RESTORE-1',
        purchaseToken: 'TOK-RESTORE-1',
      },
    });
    expect(wrongSku).toMatchObject({ ok: false, verified: false, duplicate: true, status: 409 });

    // Matching owner (case-insensitive) with restoreCheck: true succeeds cleanly
    const restored = await verifier2.verifyReceipt({
      playerId: 'kc-owner1',
      restoreCheck: true,
      receipt: {
        mode: 'sandbox',
        playProductId: VALID_SKU,
        orderId: 'ORD-RESTORE-1',
        purchaseToken: 'TOK-RESTORE-1',
      },
    });
    expect(restored).toMatchObject({
      ok: true,
      verified: true,
      status: 200,
      restored: true,
      mode: 'sandbox',
      bundleId: 'bundle_starter_champ',
      playProductId: VALID_SKU,
      orderId: 'ORD-RESTORE-1',
    });

    // Restore fallback by purchaseToken when orderId is empty ('') succeeds for matching owner
    const restoredWithoutOrderId = await verifier2.verifyReceipt({
      playerId: 'KC-OWNER1',
      restoreCheck: true,
      receipt: {
        mode: 'sandbox',
        playProductId: VALID_SKU,
        orderId: '',
        purchaseToken: 'TOK-RESTORE-1',
      },
    });
    expect(restoredWithoutOrderId).toMatchObject({
      ok: true,
      verified: true,
      status: 200,
      restored: true,
      orderId: 'ORD-RESTORE-1',
    });

    // Backwards compatibility with legacy billing_tokens.json lacking tokenOwners
    const legacyFile = path.join(tmpDir, 'legacy_billing_tokens.json');
    fs.writeFileSync(
      legacyFile,
      JSON.stringify({
        version: 1,
        orderIds: {
          'ORD-LEG-OWNED': {
            orderId: 'ORD-LEG-OWNED',
            purchaseToken: 'TOK-LEG-OWNED',
            playProductId: VALID_SKU,
            bundleId: 'bundle_starter_champ',
            mode: 'sandbox',
            playerId: 'KC-LEGACY1',
            verifiedAt: 1_700_000_000_000,
          },
          'ORD-LEG-NOOWNER': {
            orderId: 'ORD-LEG-NOOWNER',
            purchaseToken: 'TOK-LEG-NOOWNER',
            playProductId: VALID_SKU,
            bundleId: 'bundle_starter_champ',
            mode: 'sandbox',
            verifiedAt: 1_700_000_000_000,
          },
        },
        purchaseTokens: {},
      }),
      'utf8'
    );
    const legacyVerifier = new BillingVerifier({ dataFile: legacyFile, isProd: false });
    const legacyOk = await legacyVerifier.verifyReceipt({
      playerId: 'KC-LEGACY1',
      restoreCheck: true,
      receipt: {
        mode: 'sandbox',
        playProductId: VALID_SKU,
        orderId: 'ORD-LEG-OWNED',
        purchaseToken: 'TOK-LEG-OWNED',
      },
    });
    expect(legacyOk).toMatchObject({ ok: true, verified: true, status: 200, restored: true });

    const legacyNoOwner = await legacyVerifier.verifyReceipt({
      playerId: 'KC-LEGACY1',
      restoreCheck: true,
      receipt: {
        mode: 'sandbox',
        playProductId: VALID_SKU,
        orderId: 'ORD-LEG-NOOWNER',
        purchaseToken: 'TOK-LEG-NOOWNER',
      },
    });
    expect(legacyNoOwner).toMatchObject({ ok: false, verified: false, duplicate: true, status: 409 });
  });

  it('re-verifies purchaseState === 0 with Google Play on prod restoreCheck', async () => {
    const tmpDir = makeTmpDir();
    const { serviceAccountJson } = makeRsaServiceAccount();
    let purchaseState = 0;
    let playCallCount = 0;

    const mockFetch = vi.fn(async (input: RequestInfo | URL) => {
      const url = String(input);
      if (url === 'https://oauth2.googleapis.com/token') {
        return new Response(JSON.stringify({ access_token: 'gp_access', expires_in: 3600 }), {
          status: 200,
        });
      }
      playCallCount += 1;
      return new Response(JSON.stringify({ purchaseState }), { status: 200 });
    }) as unknown as typeof fetch;

    const verifier = new BillingVerifier({
      dataFile: path.join(tmpDir, 'prod_restore.json'),
      isProd: true,
      serviceAccountJson,
      fetchImpl: mockFetch,
    });

    const initial = await verifier.verifyReceipt({
      playerId: 'KC-GP1',
      receipt: {
        mode: 'google_play',
        playProductId: VALID_SKU,
        orderId: 'GPA.RESTORE-1',
        purchaseToken: 'gp_restore_tok_1',
      },
    });
    expect(initial).toMatchObject({ ok: true, verified: true, status: 200 });
    expect(playCallCount).toBe(1);

    // Matching owner restore re-checks Google Play purchaseState === 0
    const restoreOk = await verifier.verifyReceipt({
      playerId: 'KC-GP1',
      restoreCheck: true,
      receipt: {
        mode: 'google_play',
        playProductId: VALID_SKU,
        orderId: 'GPA.RESTORE-1',
        purchaseToken: 'gp_restore_tok_1',
      },
    });
    expect(restoreOk).toMatchObject({
      ok: true,
      verified: true,
      status: 200,
      restored: true,
      mode: 'google_play',
    });
    expect(playCallCount).toBe(2);

    // ADR-0004 / SEC-P1-01: Different playerId restoring a live Google-verified oneTimeOnly SKU succeeds (reinstall recovery)
    const restoreReinstall = await verifier.verifyReceipt({
      playerId: 'KC-GP2',
      restoreCheck: true,
      receipt: {
        mode: 'google_play',
        playProductId: VALID_SKU,
        orderId: 'GPA.RESTORE-1',
        purchaseToken: 'gp_restore_tok_1',
      },
    });
    expect(restoreReinstall).toMatchObject({
      ok: true,
      verified: true,
      status: 200,
      restored: true,
      mode: 'google_play',
    });
    expect(playCallCount).toBe(3);

    // If purchase was later refunded/canceled (purchaseState !== 0), restore fails with 403
    purchaseState = 1;
    const restoreCanceled = await verifier.verifyReceipt({
      playerId: 'KC-GP1',
      restoreCheck: true,
      receipt: {
        mode: 'google_play',
        playProductId: VALID_SKU,
        orderId: 'GPA.RESTORE-1',
        purchaseToken: 'gp_restore_tok_1',
      },
    });
    expect(restoreCanceled).toMatchObject({ ok: false, verified: false, status: 403 });
    expect(playCallCount).toBe(4);
  });

  it('rejects consumptionState === 1 for consumables and Google Play orderId mismatches while allowing oneTimeOnly', async () => {
    const tmpDir = makeTmpDir();
    const { serviceAccountJson } = makeRsaServiceAccount();
    let playResponsePayload: Record<string, unknown> = {
      purchaseState: 0,
      consumptionState: 1,
      orderId: 'GPA.CONS-1',
    };

    const mockFetch = vi.fn(async (input: RequestInfo | URL) => {
      const url = String(input);
      if (url === 'https://oauth2.googleapis.com/token') {
        return new Response(JSON.stringify({ access_token: 'gp_access', expires_in: 3600 }), {
          status: 200,
        });
      }
      return new Response(JSON.stringify(playResponsePayload), { status: 200 });
    }) as unknown as typeof fetch;

    const verifier = new BillingVerifier({
      dataFile: path.join(tmpDir, 'gp_consumption.json'),
      isProd: true,
      serviceAccountJson,
      fetchImpl: mockFetch,
    });

    // Consumable with consumptionState === 1 must be rejected
    const consumedRes = await verifier.verifyReceipt({
      playerId: 'KC-CONS1',
      receipt: {
        mode: 'google_play',
        playProductId: CONSUMABLE_SKU,
        orderId: 'GPA.CONS-1',
        purchaseToken: 'gp_tok_cons_1',
      },
    });
    expect(consumedRes).toMatchObject({
      ok: false,
      verified: false,
      status: 403,
      error: 'Already consumed on Google Play',
    });

    // oneTimeOnly bundle with consumptionState === 1 must NOT fail on consumptionState
    playResponsePayload = {
      purchaseState: 0,
      consumptionState: 1,
      orderId: 'GPA.ONETIME-1',
    };
    const oneTimeRes = await verifier.verifyReceipt({
      playerId: 'KC-CONS1',
      receipt: {
        mode: 'google_play',
        playProductId: VALID_SKU,
        orderId: 'GPA.ONETIME-1',
        purchaseToken: 'gp_tok_onetime_1',
      },
    });
    expect(oneTimeRes).toMatchObject({ ok: true, verified: true, status: 200 });

    // Non-empty caller orderId mismatch with Google Play orderId must be rejected
    playResponsePayload = {
      purchaseState: 0,
      consumptionState: 0,
      orderId: 'GPA.REAL-999',
    };
    const mismatchRes = await verifier.verifyReceipt({
      playerId: 'KC-CONS1',
      receipt: {
        mode: 'google_play',
        playProductId: CONSUMABLE_SKU,
        orderId: 'GPA.SPOOFED-111',
        purchaseToken: 'gp_tok_mismatch_1',
      },
    });
    expect(mismatchRes).toMatchObject({
      ok: false,
      verified: false,
      status: 403,
    });
    expect(mismatchRes.error).toContain('orderId mismatch');

    // Valid unconsumed consumable with matching orderId succeeds
    playResponsePayload = {
      purchaseState: 0,
      consumptionState: 0,
      orderId: 'GPA.GOOD-CONS-1',
    };
    const validConsumable = await verifier.verifyReceipt({
      playerId: 'KC-CONS1',
      receipt: {
        mode: 'google_play',
        playProductId: CONSUMABLE_SKU,
        orderId: 'GPA.GOOD-CONS-1',
        purchaseToken: 'gp_tok_good_cons_1',
      },
    });
    expect(validConsumable).toMatchObject({ ok: true, verified: true, status: 200 });
  });

  it('delivers consumable restoreCheck once (restoreDelivered: true) and rejects repeat replays with 409 while oneTimeOnly stays idempotent', async () => {
    const tmpDir = makeTmpDir();
    const tokenFile = path.join(tmpDir, 'consumable_restore.json');
    const v1 = new BillingVerifier({ dataFile: tokenFile, isProd: false });

    // Initial consumable purchase
    const initialConsumable = await v1.verifyReceipt({
      playerId: 'KC-CR1',
      receipt: {
        mode: 'sandbox',
        playProductId: CONSUMABLE_SKU,
        orderId: 'ORD-CONS-R1',
        purchaseToken: 'TOK-CONS-R1',
      },
    });
    expect(initialConsumable).toMatchObject({ ok: true, verified: true, status: 200 });

    // Initial oneTimeOnly purchase
    const initialOneTime = await v1.verifyReceipt({
      playerId: 'KC-CR1',
      receipt: {
        mode: 'sandbox',
        playProductId: VALID_SKU,
        orderId: 'ORD-OT-R1',
        purchaseToken: 'TOK-OT-R1',
      },
    });
    expect(initialOneTime).toMatchObject({ ok: true, verified: true, status: 200 });

    // First restoreCheck on consumable for matching owner delivers once and persists restoreDelivered: true
    const firstRestore = await v1.verifyReceipt({
      playerId: 'KC-CR1',
      restoreCheck: true,
      receipt: {
        mode: 'sandbox',
        playProductId: CONSUMABLE_SKU,
        orderId: 'ORD-CONS-R1',
        purchaseToken: 'TOK-CONS-R1',
      },
    });
    expect(firstRestore).toMatchObject({
      ok: true,
      verified: true,
      status: 200,
      restored: true,
      orderId: 'ORD-CONS-R1',
    });

    const persisted = JSON.parse(fs.readFileSync(tokenFile, 'utf8')) as {
      orderIds: Record<string, { restoreDelivered?: boolean }>;
      purchaseTokens: Record<string, { restoreDelivered?: boolean }>;
    };
    expect(persisted.orderIds['ORD-CONS-R1']?.restoreDelivered).toBe(true);
    expect(persisted.purchaseTokens['TOK-CONS-R1']?.restoreDelivered).toBe(true);

    // Repeat restoreCheck on same consumable (both same instance and reloaded instance, with or without orderId) -> 409
    const secondRestore = await v1.verifyReceipt({
      playerId: 'KC-CR1',
      restoreCheck: true,
      receipt: {
        mode: 'sandbox',
        playProductId: CONSUMABLE_SKU,
        orderId: 'ORD-CONS-R1',
        purchaseToken: 'TOK-CONS-R1',
      },
    });
    expect(secondRestore).toMatchObject({
      ok: false,
      verified: false,
      duplicate: true,
      status: 409,
    });

    const v2 = new BillingVerifier({ dataFile: tokenFile, isProd: false });
    const thirdRestoreByToken = await v2.verifyReceipt({
      playerId: 'KC-CR1',
      restoreCheck: true,
      receipt: {
        mode: 'sandbox',
        playProductId: CONSUMABLE_SKU,
        orderId: '',
        purchaseToken: 'TOK-CONS-R1',
      },
    });
    expect(thirdRestoreByToken).toMatchObject({
      ok: false,
      verified: false,
      duplicate: true,
      status: 409,
    });

    // oneTimeOnly bundle remains idempotently restorable for matching owner
    const otRestore1 = await v2.verifyReceipt({
      playerId: 'KC-CR1',
      restoreCheck: true,
      receipt: {
        mode: 'sandbox',
        playProductId: VALID_SKU,
        orderId: 'ORD-OT-R1',
        purchaseToken: 'TOK-OT-R1',
      },
    });
    const otRestore2 = await v2.verifyReceipt({
      playerId: 'KC-CR1',
      restoreCheck: true,
      receipt: {
        mode: 'sandbox',
        playProductId: VALID_SKU,
        orderId: 'ORD-OT-R1',
        purchaseToken: 'TOK-OT-R1',
      },
    });
    expect(otRestore1).toMatchObject({ ok: true, verified: true, status: 200, restored: true });
    expect(otRestore2).toMatchObject({ ok: true, verified: true, status: 200, restored: true });
  });

  it('awaits per-token Cloud KV writes before 200 and fails closed (503) in prod on KV write failures', async () => {
    const tmpDir = makeTmpDir();
    const { serviceAccountJson } = makeRsaServiceAccount();
    const kv = new Map<string, string>();
    let kvWriteMode: 'ok' | 'http_500' | 'throw' = 'ok';

    const cloudFetch = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = String(input);
      if (init?.method === 'POST') {
        if (kvWriteMode === 'throw') {
          throw new Error('Upstash network failure');
        }
        if (kvWriteMode === 'http_500') {
          return new Response(JSON.stringify({ error: 'KV down' }), { status: 500 });
        }
        const [, key, value] = JSON.parse(String(init.body)) as [string, string, string];
        kv.set(key, value);
        return new Response(JSON.stringify({ result: 'OK' }), { status: 200 });
      }
      const key = decodeURIComponent(url.split('/get/')[1] ?? '');
      return new Response(JSON.stringify({ result: kv.get(key) ?? null }), { status: 200 });
    }) as unknown as typeof fetch;

    const googleFetch = vi.fn(async (input: RequestInfo | URL) => {
      const url = String(input);
      if (url === 'https://oauth2.googleapis.com/token') {
        return new Response(JSON.stringify({ access_token: 'gp_access', expires_in: 3600 }), {
          status: 200,
        });
      }
      return new Response(JSON.stringify({ purchaseState: 0, consumptionState: 0 }), {
        status: 200,
      });
    }) as unknown as typeof fetch;

    const originalFetch = globalThis.fetch;
    globalThis.fetch = cloudFetch;
    try {
      const cloudConfig = { url: 'https://mock-upstash.local', token: 'tok' };
      const prodVerifier = new BillingVerifier({
        dataFile: path.join(tmpDir, 'prod_kv.json'),
        isProd: true,
        serviceAccountJson,
        cloudKey: 'test:prod_billing:v1',
        cloudConfig,
        fetchImpl: googleFetch,
      });

      // KV returns HTTP 500 -> fail closed 503, verified: false, and rollback so retry is not poisoned
      kvWriteMode = 'http_500';
      const failed500 = await prodVerifier.verifyReceipt({
        playerId: 'KC-PROD-KV',
        receipt: {
          mode: 'google_play',
          playProductId: CONSUMABLE_SKU,
          orderId: 'GPA.KV-FAIL-1',
          purchaseToken: 'gp_kv_tok_1',
        },
      });
      expect(failed500).toMatchObject({ ok: false, verified: false, status: 503 });

      // KV throws -> fail closed 503, verified: false
      kvWriteMode = 'throw';
      const failedThrow = await prodVerifier.verifyReceipt({
        playerId: 'KC-PROD-KV',
        receipt: {
          mode: 'google_play',
          playProductId: CONSUMABLE_SKU,
          orderId: 'GPA.KV-FAIL-1',
          purchaseToken: 'gp_kv_tok_1',
        },
      });
      expect(failedThrow).toMatchObject({ ok: false, verified: false, status: 503 });

      // Once KV recovers, retry succeeds (inFlightKeys released & memory rolled back) and per-token keys exist immediately
      kvWriteMode = 'ok';
      const succeeded = await prodVerifier.verifyReceipt({
        playerId: 'KC-PROD-KV',
        receipt: {
          mode: 'google_play',
          playProductId: CONSUMABLE_SKU,
          orderId: 'GPA.KV-FAIL-1',
          purchaseToken: 'gp_kv_tok_1',
        },
      });
      expect(succeeded).toMatchObject({ ok: true, verified: true, status: 200 });
      expect(kv.has('billing_token:order:GPA.KV-FAIL-1')).toBe(true);
      expect(kv.has('billing_token:token:gp_kv_tok_1')).toBe(true);
      expect(kv.has('test:prod_billing:v1')).toBe(true);

      // Fresh instance without syncFromCloud detects duplicate via per-token KV key
      const freshVerifier = new BillingVerifier({
        dataFile: path.join(tmpDir, 'prod_kv_fresh.json'),
        isProd: true,
        serviceAccountJson,
        cloudKey: 'test:prod_billing:v1',
        cloudConfig,
        fetchImpl: googleFetch,
      });
      const replay = await freshVerifier.verifyReceipt({
        playerId: 'KC-PROD-KV',
        receipt: {
          mode: 'google_play',
          playProductId: CONSUMABLE_SKU,
          orderId: 'GPA.KV-FAIL-1',
          purchaseToken: 'gp_kv_tok_1',
        },
      });
      expect(replay).toMatchObject({ ok: false, verified: false, duplicate: true, status: 409 });
    } finally {
      globalThis.fetch = originalFetch;
    }
  });
});

describe('Work Package 1A: SessionAuth, RateLimiter & LeaderboardStore Hardening', () => {
  it('signs and verifies HMAC-SHA256 session tokens and rejects tampering, expiry, and playerId mismatch', () => {
    let fakeNow = 1_700_000_000_000;
    const auth = new SessionAuth({
      secret: 'unit-test-hmac-secret-32-bytes-minimum',
      ttlMs: 60_000,
      now: () => fakeNow,
    });

    const issued = auth.issueToken('KC-ALPHA1');
    expect(issued.playerId).toBe('KC-ALPHA1');
    expect(issued.token.startsWith('v1.')).toBe(true);

    // Valid (case-insensitive playerId check)
    expect(auth.verifyToken(issued.token, 'kc-alpha1')).toMatchObject({
      valid: true,
      playerId: 'KC-ALPHA1',
    });

    // Mismatched playerId
    expect(auth.verifyToken(issued.token, 'KC-OTHER9')).toMatchObject({
      valid: false,
      reason: 'player_mismatch',
    });

    // Tampered payload (forge pid while keeping original signature)
    const parts = issued.token.split('.');
    const forgedPayload = Buffer.from(
      JSON.stringify({
        pid: 'KC-VICTIM',
        iat: fakeNow,
        exp: fakeNow + 60_000,
        jti: '1234567890abcdef',
      }),
      'utf8'
    ).toString('base64url');
    expect(auth.verifyToken(`${parts[0]}.${forgedPayload}.${parts[2]}`, 'KC-VICTIM')).toMatchObject({
      valid: false,
      reason: 'invalid_signature',
    });

    // Tampered signature
    const badSig = parts[2].slice(0, -1) + (parts[2].endsWith('A') ? 'B' : 'A');
    expect(auth.verifyToken(`${parts[0]}.${parts[1]}.${badSig}`, 'KC-ALPHA1')).toMatchObject({
      valid: false,
      reason: 'invalid_signature',
    });

    // Malformed token
    expect(auth.verifyToken('not.a.valid.jwt.token', 'KC-ALPHA1')).toMatchObject({
      valid: false,
      reason: 'malformed',
    });

    // Expired token
    fakeNow += 60_001;
    expect(auth.verifyToken(issued.token, 'KC-ALPHA1')).toMatchObject({
      valid: false,
      reason: 'expired',
    });
  });

  it('enforces per-IP and per-player sliding-window rate limits and recovers after window slides', () => {
    let now = 10_000;
    const limiter = new SlidingWindowRateLimiter({
      windowMs: 5_000,
      maxIpRequests: 4,
      maxPlayerRequests: 2,
      now: () => now,
    });

    // Same player hits player limit (2)
    expect(limiter.check('10.0.0.1', 'KC-P1').allowed).toBe(true);
    expect(limiter.check('10.0.0.2', 'KC-P1').allowed).toBe(true);
    const playerBlocked = limiter.check('10.0.0.3', 'KC-P1');
    expect(playerBlocked.allowed).toBe(false);
    expect(playerBlocked.limitType).toBe('player');
    expect(playerBlocked.retryAfterMs).toBeGreaterThan(0);

    // Same IP across multiple players hits IP limit (4)
    expect(limiter.check('10.0.0.9', 'KC-A').allowed).toBe(true);
    expect(limiter.check('10.0.0.9', 'KC-B').allowed).toBe(true);
    expect(limiter.check('10.0.0.9', 'KC-C').allowed).toBe(true);
    expect(limiter.check('10.0.0.9', 'KC-D').allowed).toBe(true);
    const ipBlocked = limiter.check('10.0.0.9', 'KC-E');
    expect(ipBlocked.allowed).toBe(false);
    expect(ipBlocked.limitType).toBe('ip');

    // Advance past sliding window
    now += 5_001;
    expect(limiter.check('10.0.0.9', 'KC-P1').allowed).toBe(true);
  });

  it('enforces score bounds, integer checks, and username sanitization in LeaderboardStore.submitClassicScore', () => {
    const tmpDir = makeTmpDir();
    const store = new LeaderboardStore(path.join(tmpDir, 'lb.json'));

    expect(
      store.submitClassicScore({
        playerId: 'KC-BAD1',
        username: 'Cheat',
        country: 'TR',
        score: -10,
      }).ok
    ).toBe(false);

    expect(
      store.submitClassicScore({
        playerId: 'KC-BAD1',
        username: 'Cheat',
        country: 'TR',
        score: Number.NaN,
      }).ok
    ).toBe(false);

    expect(
      store.submitClassicScore({
        playerId: 'KC-BAD1',
        username: 'Cheat',
        country: 'TR',
        score: 1500.5,
      }).ok
    ).toBe(false);

    expect(
      store.submitClassicScore({
        playerId: 'KC-BAD1',
        username: 'Cheat',
        country: 'TR',
        score: 2_000_001,
      }).ok
    ).toBe(false);

    expect(
      store.submitClassicScore({
        playerId: 'bad id with spaces',
        username: 'Cheat',
        country: 'TR',
        score: 1000,
      }).ok
    ).toBe(false);

    const ok = store.submitClassicScore({
      playerId: 'KC-GOOD1',
      username: ' <Hero>\n ',
      country: 'TR',
      score: 2_000_000,
    });
    expect(ok.ok).toBe(true);
    const summary = store.getPlayerLeaderboardSummary('KC-GOOD1');
    expect(summary?.username).toBe('Hero');
    expect(summary?.globalBestScore).toBe(2_000_000);
  });
});

describe('Work Package 1A: HTTP Endpoints Security Integration', () => {
  async function startTestHttpServer(opts?: {
    isProd?: boolean;
    requireSessionAuth?: boolean;
    trustProxy?: boolean;
    rateLimiter?: EndpointRateLimiter;
    serviceAccountJson?: string;
    fetchImpl?: typeof fetch;
  }) {
    const tmpDir = makeTmpDir();
    const leaderboard = new LeaderboardStore(path.join(tmpDir, 'lb.json'));
    const matchmaker = new Matchmaker(leaderboard, path.join(tmpDir, 'players.json'));
    const billingVerifier = new BillingVerifier({
      dataFile: path.join(tmpDir, 'billing_tokens.json'),
      isProd: opts?.isProd ?? false,
      serviceAccountJson: opts?.serviceAccountJson,
      fetchImpl: opts?.fetchImpl,
    });
    const sessionAuth = new SessionAuth({ secret: 'integration-test-secret' });

    const app = createAppServer({
      isProd: opts?.isProd ?? false,
      leaderboard,
      matchmaker,
      billingVerifier,
      sessionAuth,
      rateLimiter: opts?.rateLimiter,
      trustProxy: opts?.trustProxy,
      requireSessionAuth: opts?.requireSessionAuth ?? false,
      serveStatic: false,
    });

    await app.boot(0, '127.0.0.1');
    const addr = app.server.address() as AddressInfo;
    const baseUrl = `http://127.0.0.1:${addr.port}`;

    return {
      baseUrl,
      close: () =>
        new Promise<void>((resolve) => {
          app.server.close(() => resolve());
        }),
    };
  }

  it('issues /api/session tokens and validates X-Kubo-Session & score on /api/leaderboard/submit', async () => {
    const srv = await startTestHttpServer({ requireSessionAuth: false });
    try {
      // GET /api/session
      const sessionGet = await fetch(`${srv.baseUrl}/api/session?playerId=KC-HTTP01`);
      expect(sessionGet.status).toBe(200);
      const headerTok = sessionGet.headers.get(SESSION_HEADER_NAME);
      const getBody = (await sessionGet.json()) as { ok: boolean; token: string; playerId: string };
      expect(getBody.ok).toBe(true);
      expect(getBody.playerId).toBe('KC-HTTP01');
      expect(headerTok).toBe(getBody.token);

      // POST /api/session
      const sessionPost = await fetch(`${srv.baseUrl}/api/session`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ playerId: 'KC-HTTP02' }),
      });
      expect(sessionPost.status).toBe(200);
      const postBody = (await sessionPost.json()) as { token: string };

      // Tampered X-Kubo-Session -> 401 even when requireSessionAuth is false
      const tamperedRes = await fetch(`${srv.baseUrl}/api/leaderboard/submit`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          [SESSION_HEADER_NAME]: `${headerTok}tamper`,
        },
        body: JSON.stringify({ playerId: 'KC-HTTP01', username: 'Ali', country: 'TR', score: 1200 }),
      });
      expect(tamperedRes.status).toBe(401);

      // Mismatched playerId token -> 403
      const mismatchRes = await fetch(`${srv.baseUrl}/api/leaderboard/submit`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          [SESSION_HEADER_NAME]: postBody.token,
        },
        body: JSON.stringify({ playerId: 'KC-HTTP01', username: 'Ali', country: 'TR', score: 1200 }),
      });
      expect(mismatchRes.status).toBe(403);

      // Non-integer score -> 400
      const floatScoreRes = await fetch(`${srv.baseUrl}/api/leaderboard/submit`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          [SESSION_HEADER_NAME]: headerTok!,
        },
        body: JSON.stringify({ playerId: 'KC-HTTP01', username: 'Ali', country: 'TR', score: 12.5 }),
      });
      expect(floatScoreRes.status).toBe(400);

      // Valid session token + valid integer score -> 200
      const validRes = await fetch(`${srv.baseUrl}/api/leaderboard/submit`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          [SESSION_HEADER_NAME]: headerTok!,
        },
        body: JSON.stringify({ playerId: 'KC-HTTP01', username: 'Ali', country: 'TR', score: 4500 }),
      });
      expect(validRes.status).toBe(200);
      const validBody = (await validRes.json()) as { ok: boolean; weeklyRank: number };
      expect(validBody.ok).toBe(true);
      expect(validBody.weeklyRank).toBeGreaterThan(0);

      // Offline/dev fallback compatibility without X-Kubo-Session when requireSessionAuth is false -> 200
      const compatRes = await fetch(`${srv.baseUrl}/api/leaderboard/submit`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ playerId: 'KC-COMPAT', username: 'Dev', country: 'TR', score: 1500 }),
      });
      expect(compatRes.status).toBe(200);
    } finally {
      await srv.close();
    }
  });

  it('requires X-Kubo-Session when REQUIRE_SESSION_AUTH is enabled and enforces rate limits on write endpoints', async () => {
    const rateLimiter = new EndpointRateLimiter({
      'leaderboard:submit': { windowMs: 60_000, maxIpRequests: 5, maxPlayerRequests: 2 },
      'players:profile': { windowMs: 60_000, maxIpRequests: 2, maxPlayerRequests: 2 },
      'billing:verify': { windowMs: 60_000, maxIpRequests: 3, maxPlayerRequests: 2 },
    });

    const srv = await startTestHttpServer({
      isProd: true,
      requireSessionAuth: true,
      rateLimiter,
    });

    try {
      // Missing session header rejected with 401
      const noTokenRes = await fetch(`${srv.baseUrl}/api/leaderboard/submit`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ playerId: 'KC-STRICT1', username: 'S', country: 'TR', score: 500 }),
      });
      expect(noTokenRes.status).toBe(401);

      const sessRes = await fetch(`${srv.baseUrl}/api/session?playerId=KC-STRICT1`);
      const { token } = (await sessRes.json()) as { token: string };

      // 2 allowed requests, 3rd hits 429 rate limit
      for (let i = 0; i < 2; i++) {
        const res = await fetch(`${srv.baseUrl}/api/leaderboard/submit`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            [SESSION_HEADER_NAME]: token,
          },
          body: JSON.stringify({
            playerId: 'KC-STRICT1',
            username: 'S',
            country: 'TR',
            score: 1000 + i,
          }),
        });
        expect(res.status).toBe(200);
      }

      const rateLimitedSubmit = await fetch(`${srv.baseUrl}/api/leaderboard/submit`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          [SESSION_HEADER_NAME]: token,
        },
        body: JSON.stringify({ playerId: 'KC-STRICT1', username: 'S', country: 'TR', score: 1002 }),
      });
      expect(rateLimitedSubmit.status).toBe(429);
      expect(Number(rateLimitedSubmit.headers.get('retry-after'))).toBeGreaterThanOrEqual(1);

      // /api/players/profile rate limited on 3rd request
      expect((await fetch(`${srv.baseUrl}/api/players/profile?playerId=w1`)).status).toBe(200);
      expect((await fetch(`${srv.baseUrl}/api/players/profile?playerId=w2`)).status).toBe(200);
      expect((await fetch(`${srv.baseUrl}/api/players/profile?playerId=w3`)).status).toBe(429);

      // /api/billing/verify in prod with authenticated session: sandbox -> 403, google_play unconfigured -> 503, 3rd -> 429
      const prodSandbox = await fetch(`${srv.baseUrl}/api/billing/verify`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          [SESSION_HEADER_NAME]: token,
        },
        body: JSON.stringify({
          playerId: 'KC-STRICT1',
          receipt: {
            mode: 'sandbox',
            playProductId: VALID_SKU,
            orderId: 'ORD-1',
            purchaseToken: 'tok-1',
          },
        }),
      });
      expect(prodSandbox.status).toBe(403);

      const prodNoSa = await fetch(`${srv.baseUrl}/api/billing/verify`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          [SESSION_HEADER_NAME]: token,
        },
        body: JSON.stringify({
          playerId: 'KC-STRICT1',
          receipt: {
            mode: 'google_play',
            playProductId: VALID_SKU,
            orderId: 'GPA.1',
            purchaseToken: 'gp-tok-1',
          },
        }),
      });
      expect(prodNoSa.status).toBe(503);

      const rateLimitedBilling = await fetch(`${srv.baseUrl}/api/billing/verify`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          [SESSION_HEADER_NAME]: token,
        },
        body: JSON.stringify({
          playerId: 'KC-STRICT1',
          receipt: {
            mode: 'google_play',
            playProductId: VALID_SKU,
            orderId: 'GPA.2',
            purchaseToken: 'gp-tok-2',
          },
        }),
      });
      expect(rateLimitedBilling.status).toBe(429);
    } finally {
      await srv.close();
    }
  });

  it('supports restoreCheck: true for matching playerId on /api/billing/verify and rejects mismatched/non-restore replays', async () => {
    const srv = await startTestHttpServer({ isProd: false });
    try {
      const first = await fetch(`${srv.baseUrl}/api/billing/verify`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          playerId: 'KC-HTTP-RESTORE',
          receipt: {
            mode: 'sandbox',
            playProductId: VALID_SKU,
            orderId: 'ORD-HTTP-R1',
            purchaseToken: 'TOK-HTTP-R1',
          },
        }),
      });
      expect(first.status).toBe(200);

      const replayNoRestore = await fetch(`${srv.baseUrl}/api/billing/verify`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          playerId: 'KC-HTTP-RESTORE',
          restoreCheck: false,
          receipt: {
            mode: 'sandbox',
            playProductId: VALID_SKU,
            orderId: 'ORD-HTTP-R1',
            purchaseToken: 'TOK-HTTP-R1',
          },
        }),
      });
      expect(replayNoRestore.status).toBe(409);

      const replayDifferentPlayer = await fetch(`${srv.baseUrl}/api/billing/verify`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          playerId: 'KC-OTHER-PLAYER',
          restoreCheck: true,
          receipt: {
            mode: 'sandbox',
            playProductId: VALID_SKU,
            orderId: 'ORD-HTTP-R1',
            purchaseToken: 'TOK-HTTP-R1',
          },
        }),
      });
      expect(replayDifferentPlayer.status).toBe(409);

      const restoreSamePlayer = await fetch(`${srv.baseUrl}/api/billing/verify`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          playerId: 'KC-HTTP-RESTORE',
          restoreCheck: true,
          receipt: {
            mode: 'sandbox',
            playProductId: VALID_SKU,
            orderId: 'ORD-HTTP-R1',
            purchaseToken: 'TOK-HTTP-R1',
          },
        }),
      });
      expect(restoreSamePlayer.status).toBe(200);
      const restoreBody = (await restoreSamePlayer.json()) as {
        ok: boolean;
        verified: boolean;
        restored?: boolean;
      };
      expect(restoreBody).toMatchObject({ ok: true, verified: true, restored: true });
    } finally {
      await srv.close();
    }
  });

  it('prevents unauthenticated player-bucket DoS on /api/billing/verify from another IP', async () => {
    const rateLimiter = new EndpointRateLimiter({
      'billing:verify': { windowMs: 60_000, maxIpRequests: 10, maxPlayerRequests: 2 },
    });
    const srv = await startTestHttpServer({
      isProd: false,
      trustProxy: true,
      rateLimiter,
    });

    try {
      // Attacker IP blasts unauthenticated requests claiming victim's playerId
      for (let i = 0; i < 4; i++) {
        const res = await fetch(`${srv.baseUrl}/api/billing/verify`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'X-Forwarded-For': '198.51.100.77',
          },
          body: JSON.stringify({
            playerId: 'KC-VICTIM',
            receipt: {
              mode: 'sandbox',
              playProductId: VALID_SKU,
              orderId: `ORD-ATK-${i}`,
              purchaseToken: `TOK-ATK-${i}`,
            },
          }),
        });
        expect(res.status).toBe(200);
      }

      // Attacker also tries an invalid session header targeting KC-VICTIM -> 401 and must not consume victim quota
      const forgedRes = await fetch(`${srv.baseUrl}/api/billing/verify`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Forwarded-For': '198.51.100.77',
          [SESSION_HEADER_NAME]: 'v1.forged.token',
        },
        body: JSON.stringify({
          playerId: 'KC-VICTIM',
          receipt: {
            mode: 'sandbox',
            playProductId: VALID_SKU,
            orderId: 'ORD-ATK-FORGED',
            purchaseToken: 'TOK-ATK-FORGED',
          },
        }),
      });
      expect(forgedRes.status).toBe(401);

      // Victim from another IP still has full player quota available
      const sessRes = await fetch(`${srv.baseUrl}/api/session?playerId=KC-VICTIM`, {
        headers: { 'X-Forwarded-For': '203.0.113.10' },
      });
      expect(sessRes.status).toBe(200);
      const { token: victimToken } = (await sessRes.json()) as { token: string };

      for (let i = 0; i < 2; i++) {
        const victimRes = await fetch(`${srv.baseUrl}/api/billing/verify`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'X-Forwarded-For': '203.0.113.10',
            [SESSION_HEADER_NAME]: victimToken,
          },
          body: JSON.stringify({
            playerId: 'KC-VICTIM',
            receipt: {
              mode: 'sandbox',
              playProductId: VALID_SKU,
              orderId: `ORD-VICTIM-${i}`,
              purchaseToken: `TOK-VICTIM-${i}`,
            },
          }),
        });
        expect(victimRes.status).toBe(200);
      }

      // Authenticated 3rd request from victim hits victim's own player limit (2)
      const victimOverLimit = await fetch(`${srv.baseUrl}/api/billing/verify`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Forwarded-For': '203.0.113.11',
          [SESSION_HEADER_NAME]: victimToken,
        },
        body: JSON.stringify({
          playerId: 'KC-VICTIM',
          receipt: {
            mode: 'sandbox',
            playProductId: VALID_SKU,
            orderId: 'ORD-VICTIM-2',
            purchaseToken: 'TOK-VICTIM-2',
          },
        }),
      });
      expect(victimOverLimit.status).toBe(429);
    } finally {
      await srv.close();
    }
  });

  it('rejects /api/billing/verify with 401 when REQUIRE_SESSION_AUTH is true and X-Kubo-Session is missing/invalid, and 403 on player mismatch', async () => {
    const prevEnv = process.env.REQUIRE_SESSION_AUTH;
    process.env.REQUIRE_SESSION_AUTH = '1';
    const tmpDir = makeTmpDir();
    const leaderboard = new LeaderboardStore(path.join(tmpDir, 'lb.json'));
    const matchmaker = new Matchmaker(leaderboard, path.join(tmpDir, 'players.json'));
    const billingVerifier = new BillingVerifier({
      dataFile: path.join(tmpDir, 'billing_tokens.json'),
      isProd: false,
    });
    const sessionAuth = new SessionAuth({ secret: 'env-require-session-secret' });
    const app = createAppServer({
      isProd: false,
      leaderboard,
      matchmaker,
      billingVerifier,
      sessionAuth,
      serveStatic: false,
    });
    await app.boot(0, '127.0.0.1');
    const addr = app.server.address() as AddressInfo;
    const baseUrl = `http://127.0.0.1:${addr.port}`;

    try {
      // Missing X-Kubo-Session -> 401
      const missingRes = await fetch(`${baseUrl}/api/billing/verify`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          playerId: 'KC-BILLAUTH1',
          receipt: {
            mode: 'sandbox',
            playProductId: VALID_SKU,
            orderId: 'ORD-AUTH-1',
            purchaseToken: 'TOK-AUTH-1',
          },
        }),
      });
      expect(missingRes.status).toBe(401);
      expect(await missingRes.json()).toMatchObject({ ok: false, verified: false });

      // Invalid X-Kubo-Session -> 401
      const invalidRes = await fetch(`${baseUrl}/api/billing/verify`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          [SESSION_HEADER_NAME]: 'v1.bad.token',
        },
        body: JSON.stringify({
          playerId: 'KC-BILLAUTH1',
          receipt: {
            mode: 'sandbox',
            playProductId: VALID_SKU,
            orderId: 'ORD-AUTH-2',
            purchaseToken: 'TOK-AUTH-2',
          },
        }),
      });
      expect(invalidRes.status).toBe(401);

      // Mismatched playerId session -> 403
      const sessRes = await fetch(`${baseUrl}/api/session?playerId=KC-BILLAUTH1`);
      const { token } = (await sessRes.json()) as { token: string };
      const mismatchRes = await fetch(`${baseUrl}/api/billing/verify`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          [SESSION_HEADER_NAME]: token,
        },
        body: JSON.stringify({
          playerId: 'KC-OTHER-USER',
          receipt: {
            mode: 'sandbox',
            playProductId: VALID_SKU,
            orderId: 'ORD-AUTH-3',
            purchaseToken: 'TOK-AUTH-3',
          },
        }),
      });
      expect(mismatchRes.status).toBe(403);

      // Valid matching session -> 200
      const validRes = await fetch(`${baseUrl}/api/billing/verify`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          [SESSION_HEADER_NAME]: token,
        },
        body: JSON.stringify({
          playerId: 'KC-BILLAUTH1',
          receipt: {
            mode: 'sandbox',
            playProductId: VALID_SKU,
            orderId: 'ORD-AUTH-4',
            purchaseToken: 'TOK-AUTH-4',
          },
        }),
      });
      expect(validRes.status).toBe(200);
      expect(await validRes.json()).toMatchObject({ ok: true, verified: true });
    } finally {
      if (prevEnv === undefined) {
        delete process.env.REQUIRE_SESSION_AUTH;
      } else {
        process.env.REQUIRE_SESSION_AUTH = prevEnv;
      }
      await new Promise<void>((resolve) => {
        app.server.close(() => resolve());
      });
    }
  });
});

describe('Work Package 1B: Network Hardening, Origin Validation & Device Secret Binding', () => {
  it('getClientIp reads rightmost non-empty X-Forwarded-For entry when trustProxy is true', () => {
    const mockReq = (xff: string | string[] | undefined, remoteAddress = '10.0.0.5') =>
      ({
        headers: xff !== undefined ? { 'x-forwarded-for': xff } : {},
        socket: { remoteAddress },
      }) as unknown as http.IncomingMessage;

    expect(getClientIp(mockReq('1.2.3.4, 198.51.100.7, 203.0.113.42'), true)).toBe('203.0.113.42');
    expect(getClientIp(mockReq('1.2.3.4, 203.0.113.42,  '), true)).toBe('203.0.113.42');
    expect(getClientIp(mockReq(['1.1.1.1', '9.9.9.9, 192.0.2.55']), true)).toBe('192.0.2.55');
    expect(getClientIp(mockReq('1.2.3.4, 203.0.113.42'), false)).toBe('10.0.0.5');
    expect(getClientIp(mockReq(undefined, '127.0.0.1'), true)).toBe('127.0.0.1');
  });

  it('binds /api/session to optional deviceSecret (SHA-256), returns 403 on wrong/missing secret, and preserves unbound callers', async () => {
    const tmpDir = makeTmpDir();
    const deviceFile = path.join(tmpDir, 'session_devices.json');
    const leaderboard = new LeaderboardStore(path.join(tmpDir, 'lb.json'));
    const matchmaker = new Matchmaker(leaderboard, path.join(tmpDir, 'players.json'));
    const billingVerifier = new BillingVerifier({
      dataFile: path.join(tmpDir, 'billing.json'),
      isProd: false,
    });
    const sessionAuth = new SessionAuth({
      secret: 'device-bind-test-secret',
      dataFile: deviceFile,
    });
    const app = createAppServer({
      isProd: false,
      leaderboard,
      matchmaker,
      billingVerifier,
      sessionAuth,
      serveStatic: false,
    });
    await app.boot(0, '127.0.0.1');
    const port = (app.server.address() as AddressInfo).port;
    const baseUrl = `http://127.0.0.1:${port}`;

    try {
      // Unbound legacy/test player without deviceSecret continues working
      const unboundRes = await fetch(`${baseUrl}/api/session`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ playerId: 'KC-UNBOUND1' }),
      });
      expect(unboundRes.status).toBe(200);

      // Too-short deviceSecret on first bind is rejected with 400
      const shortRes = await fetch(`${baseUrl}/api/session`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ playerId: 'KC-BOUND1', deviceSecret: 'too-short' }),
      });
      expect(shortRes.status).toBe(400);

      // Bind KC-BOUND1 on first valid >= 16-char deviceSecret
      const mySecret = 'device-secret-alpha-9876543210';
      const bindRes = await fetch(`${baseUrl}/api/session`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ playerId: 'KC-BOUND1', deviceSecret: mySecret }),
      });
      expect(bindRes.status).toBe(200);
      const bindJson = (await bindRes.json()) as { ok: boolean; token: string };
      expect(bindJson.ok).toBe(true);
      expect(bindJson.token).toBeTruthy();

      // Persisted disk file stores SHA-256 hash, never plaintext secret
      const rawDisk = fs.readFileSync(deviceFile, 'utf8');
      expect(rawDisk).not.toContain(mySecret);
      expect(rawDisk).toContain(crypto.createHash('sha256').update(mySecret, 'utf8').digest('hex'));

      // Same device with matching deviceSecret succeeds
      const refreshRes = await fetch(`${baseUrl}/api/session`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ playerId: 'kc-bound1', deviceSecret: mySecret }),
      });
      expect(refreshRes.status).toBe(200);

      // Another device missing deviceSecret -> 403
      const missingSecretPost = await fetch(`${baseUrl}/api/session`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ playerId: 'KC-BOUND1' }),
      });
      expect(missingSecretPost.status).toBe(403);

      const missingSecretGet = await fetch(`${baseUrl}/api/session?playerId=KC-BOUND1`);
      expect(missingSecretGet.status).toBe(403);

      // Another device with wrong deviceSecret -> 403
      const wrongSecretRes = await fetch(`${baseUrl}/api/session`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          playerId: 'KC-BOUND1',
          deviceSecret: 'attacker-secret-different-00000',
        }),
      });
      expect(wrongSecretRes.status).toBe(403);

      // Reloaded SessionAuth from disk still enforces binding
      const reloadedAuth = new SessionAuth({
        secret: 'device-bind-test-secret',
        dataFile: deviceFile,
      });
      expect(reloadedAuth.verifyOrBindDeviceSecret('KC-BOUND1', 'wrong-secret-00000000').status).toBe(403);
      expect(reloadedAuth.verifyOrBindDeviceSecret('KC-BOUND1', mySecret).ok).toBe(true);
    } finally {
      await new Promise<void>((resolve) => {
        app.server.close(() => resolve());
      });
    }
  });

  it('defaults requireSessionAuth to true in prod, handles malformed Host headers with 400, and enforces ALLOWED_ORIGINS + WS hardening', async () => {
    const prevRequire = process.env.REQUIRE_SESSION_AUTH;
    delete process.env.REQUIRE_SESSION_AUTH;
    const tmpDir = makeTmpDir();
    const leaderboard = new LeaderboardStore(path.join(tmpDir, 'lb.json'));
    const matchmaker = new Matchmaker(leaderboard, path.join(tmpDir, 'players.json'));
    const billingVerifier = new BillingVerifier({
      dataFile: path.join(tmpDir, 'billing.json'),
      isProd: true,
    });
    const sessionAuth = new SessionAuth({ secret: 'prod-hardening-secret' });

    const app = createAppServer({
      isProd: true,
      leaderboard,
      matchmaker,
      billingVerifier,
      sessionAuth,
      serveStatic: false,
      allowedOrigins: 'https://kuboclash.app, capacitor://localhost',
    });
    await app.boot(0, '127.0.0.1');
    const port = (app.server.address() as AddressInfo).port;
    const baseUrl = `http://127.0.0.1:${port}`;

    try {
      // 1. isProd: true requires session auth by default
      const unauthSubmit = await fetch(`${baseUrl}/api/leaderboard/submit`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ playerId: 'KC-PRODDEF1', username: 'A', country: 'TR', score: 100 }),
      });
      expect(unauthSubmit.status).toBe(401);

      // 2. Malformed Host header returns 400 cleanly via outer try/catch without unhandled rejection
      const rawHttpStatus = await new Promise<string>((resolve, reject) => {
        const sock = net.createConnection({ port, host: '127.0.0.1' }, () => {
          sock.write('GET /api/health HTTP/1.1\r\nHost: invalid host header [::1\r\nConnection: close\r\n\r\n');
        });
        let data = '';
        sock.on('data', (chunk) => {
          data += chunk.toString('utf8');
        });
        sock.on('end', () => resolve(data));
        sock.on('error', reject);
      });
      expect(rawHttpStatus.startsWith('HTTP/1.1 400')).toBe(true);

      // 3. ALLOWED_ORIGINS CORS enforcement on HTTP
      const blockedHttp = await fetch(`${baseUrl}/api/health`, {
        headers: { Origin: 'https://evil.example' },
      });
      expect(blockedHttp.status).toBe(403);
      expect(blockedHttp.headers.get('access-control-allow-origin')).toBeNull();

      const allowedHttp = await fetch(`${baseUrl}/api/health`, {
        headers: { Origin: 'https://kuboclash.app' },
      });
      expect(allowedHttp.status).toBe(200);
      expect(allowedHttp.headers.get('access-control-allow-origin')).toBe('https://kuboclash.app');

      // 4. ALLOWED_ORIGINS validation on WebSocket upgrade
      const wsRejectedStatus = await new Promise<number>((resolve, reject) => {
        const badWs = new WebSocket(`ws://127.0.0.1:${port}/ws`, {
          headers: { Origin: 'https://evil.example' },
        });
        badWs.on('unexpected-response', (_req, res) => {
          resolve(res.statusCode ?? 0);
          badWs.close();
        });
        badWs.on('open', () => {
          badWs.close();
          reject(new Error('Disallowed WS origin should not open'));
        });
        badWs.on('error', () => {
          // Handled via unexpected-response or rejection
        });
      });
      expect(wsRejectedStatus).toBe(403);

      // 5a. ADR-0002 / SEC-P0-01: Unauthenticated WS message in prod closes with 1008
      const unauthWs = new WebSocket(`ws://127.0.0.1:${port}/ws`, {
        headers: { Origin: 'capacitor://localhost' },
      });
      const unauthClose = await new Promise<number>((resolve, reject) => {
        unauthWs.on('open', () => {
          unauthWs.send(JSON.stringify({ type: 'hello', playerId: 'KC-VICTIM' }));
        });
        unauthWs.on('close', (code) => resolve(code));
        unauthWs.on('error', reject);
      });
      expect(unauthClose).toBe(1008);

      // 5b. Authenticated WS with allowed origin connects, drops excess (>25/s), closes on severe flood (>=50/s -> 1008), and enforces maxPayload (32KB -> 1009)
      const wsSessionRes = await fetch(`http://127.0.0.1:${port}/api/session`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Origin: 'capacitor://localhost' },
        body: JSON.stringify({ playerId: 'KC-WSF123', deviceSecret: 'ws-flood-secret-123456' }),
      });
      expect(wsSessionRes.status).toBe(200);
      const wsSessionJson = (await wsSessionRes.json()) as { token: string };
      expect(wsSessionJson.token).toBeTruthy();
      const goodWs = new WebSocket(`ws://127.0.0.1:${port}/ws`, [`kubo-auth.${wsSessionJson.token}`], {
        headers: { Origin: 'capacitor://localhost' },
      });
      await new Promise<void>((resolve, reject) => {
        goodWs.on('open', () => resolve());
        goodWs.on('error', reject);
      });

      const receivedTypes: string[] = [];
      goodWs.on('message', (raw) => {
        try {
          const parsed = JSON.parse(raw.toString()) as { type?: string };
          if (parsed.type) receivedTypes.push(parsed.type);
        } catch {
          // ignore
        }
      });

      // Send 30 friends:sync frames in a single burst -> only first 25 processed, remaining 5 dropped
      for (let i = 0; i < 30; i++) {
        goodWs.send(JSON.stringify({ type: 'friends:sync', friendIds: [] }));
      }
      await new Promise((r) => setTimeout(r, 80));
      expect(receivedTypes.filter((t) => t === 'friends:statuses').length).toBe(25);
      expect(goodWs.readyState).toBe(WebSocket.OPEN);

      // Continuing to flood within the same 1s window triggers 1008 Policy Violation close
      const closeResult = await new Promise<number>((resolve) => {
        goodWs.on('close', (code) => resolve(code));
        for (let i = 0; i < 30; i++) {
          if (goodWs.readyState === WebSocket.OPEN) {
            goodWs.send(JSON.stringify({ type: 'friends:sync', friendIds: [] }));
          }
        }
      });
      expect(closeResult).toBe(1008);

      // Oversized payload > 32KB rejected with 1009
      const bigWs = new WebSocket(`ws://127.0.0.1:${port}/ws`, {
        headers: { Origin: 'https://kuboclash.app' },
      });
      await new Promise<void>((resolve, reject) => {
        bigWs.on('open', () => resolve());
        bigWs.on('error', reject);
      });
      const bigCloseCode = await new Promise<number>((resolve) => {
        bigWs.on('close', (code) => resolve(code));
        bigWs.on('error', () => {
          // ws may emit error alongside close 1009
        });
        bigWs.send('x'.repeat(40 * 1024));
      });
      expect(bigCloseCode).toBe(1009);
    } finally {
      if (prevRequire === undefined) {
        delete process.env.REQUIRE_SESSION_AUTH;
      } else {
        process.env.REQUIRE_SESSION_AUTH = prevRequire;
      }
      await new Promise<void>((resolve) => {
        app.server.close(() => resolve());
      });
    }
  });
});
