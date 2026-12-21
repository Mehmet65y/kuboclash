import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { KUBO_PIGGY_BANK_BUNDLE } from '../src/systems/piggyBank';
import { KUBO_PASS_GOLD_BUNDLE, StoreBundle, TL_STORE_BUNDLES } from '../src/systems/storeBundles';
import { CloudKvConfig, cloudKvGet, cloudKvSet, isCloudKvConfigured } from './cloudKv';
import { normalizePlayerIdKey } from './sessionAuth';

export type BillingMode = 'google_play' | 'sandbox';

export interface ConsumedBillingRecord {
  orderId: string;
  purchaseToken?: string;
  playProductId: string;
  bundleId: string;
  mode: BillingMode;
  playerId?: string;
  verifiedAt: number;
  restoreDelivered?: boolean;
}

interface BillingTokensPersisted {
  version: 1;
  orderIds: Record<string, ConsumedBillingRecord>;
  purchaseTokens: Record<string, ConsumedBillingRecord>;
  tokenOwners?: Record<string, string>;
}

export interface VerifyReceiptInput {
  playerId?: string;
  restoreCheck?: boolean;
  receipt: Record<string, unknown>;
}

export interface VerifyReceiptOutput {
  ok: boolean;
  verified: boolean;
  status: number;
  duplicate?: boolean;
  restored?: boolean;
  mode?: BillingMode;
  bundleId?: string;
  playProductId?: string;
  orderId?: string;
  error?: string;
}

export interface BillingVerifierOptions {
  dataFile?: string;
  isProd?: boolean;
  serviceAccountJson?: string;
  packageName?: string;
  cloudKey?: string;
  cloudConfig?: Partial<CloudKvConfig>;
  fetchImpl?: typeof fetch;
}

interface GoogleServiceAccount {
  client_email: string;
  private_key: string;
}

const DEFAULT_DATA_FILE = path.resolve(process.cwd(), 'server', 'data', 'billing_tokens.json');
const DEFAULT_PACKAGE_NAME = 'com.kuboclash.game';
const GOOGLE_OAUTH_TOKEN_URL = 'https://oauth2.googleapis.com/token';
const ANDROID_PUBLISHER_SCOPE = 'https://www.googleapis.com/auth/androidpublisher';
const GOOGLE_API_TIMEOUT_MS = 10_000;

const STORE_BUNDLE_BY_SKU = new Map<string, StoreBundle>(
  [KUBO_PASS_GOLD_BUNDLE, KUBO_PIGGY_BANK_BUNDLE, ...TL_STORE_BUNDLES].map((bundle) => [
    bundle.playProductId,
    bundle,
  ])
);

export function isProductionMode(argv = process.argv, env = process.env): boolean {
  return argv.includes('--prod') || env.NODE_ENV === 'production';
}

export function findStoreBundleByPlayProductId(playProductId: string): StoreBundle | undefined {
  return STORE_BUNDLE_BY_SKU.get(playProductId);
}

function writeJsonAtomic(filePath: string, data: unknown): void {
  const dir = path.dirname(filePath);
  fs.mkdirSync(dir, { recursive: true });
  const serialized = JSON.stringify(data, null, 2);
  const tmpFile = `${filePath}.${process.pid}.${Date.now()}.${Math.random().toString(16).slice(2)}.tmp`;
  fs.writeFileSync(tmpFile, serialized, 'utf8');
  try {
    fs.renameSync(tmpFile, filePath);
  } catch {
    fs.writeFileSync(filePath, serialized, 'utf8');
    try {
      fs.unlinkSync(tmpFile);
    } catch {
      // Ignore temp cleanup failures
    }
  }
}

export class BillingVerifier {
  private dataFile: string;
  private isProd: boolean;
  private serviceAccountJsonOverride?: string;
  private packageName: string;
  private cloudKey: string;
  private cloudConfig?: Partial<CloudKvConfig>;
  private fetchImpl: typeof fetch;
  private orderIds: Record<string, ConsumedBillingRecord> = {};
  private purchaseTokens: Record<string, ConsumedBillingRecord> = {};
  private tokenOwners: Record<string, string> = {};
  private inFlightKeys = new Set<string>();
  private cachedAccessToken: { token: string; expiresAt: number; cacheKey: string } | null = null;

  constructor(options?: BillingVerifierOptions) {
    this.dataFile = options?.dataFile ?? DEFAULT_DATA_FILE;
    this.isProd = options?.isProd ?? isProductionMode();
    this.serviceAccountJsonOverride = options?.serviceAccountJson;
    this.packageName =
      options?.packageName?.trim() ||
      process.env.GOOGLE_PLAY_PACKAGE_NAME?.trim() ||
      DEFAULT_PACKAGE_NAME;
    this.cloudKey = options?.cloudKey ?? 'kuboclash:billing_tokens:v1';
    this.cloudConfig = options?.cloudConfig;
    this.fetchImpl = options?.fetchImpl ?? globalThis.fetch;
    this.loadFromDisk();
  }

  public async syncFromCloud(): Promise<boolean> {
    if (!isCloudKvConfigured(this.cloudConfig)) return false;
    const remote = await cloudKvGet<Partial<BillingTokensPersisted>>(this.cloudKey, this.cloudConfig);
    if (remote && (remote.orderIds || remote.purchaseTokens || remote.tokenOwners)) {
      let mergedAdditions = false;
      if (remote.orderIds && typeof remote.orderIds === 'object') {
        for (const [k, rec] of Object.entries(remote.orderIds)) {
          if (!rec) continue;
          if (!Object.prototype.hasOwnProperty.call(this.orderIds, k)) {
            this.orderIds[k] = rec;
            mergedAdditions = true;
          } else if (!this.orderIds[k].restoreDelivered && rec.restoreDelivered) {
            this.orderIds[k] = { ...this.orderIds[k], restoreDelivered: true };
            mergedAdditions = true;
          }
        }
      }
      if (remote.purchaseTokens && typeof remote.purchaseTokens === 'object') {
        for (const [k, rec] of Object.entries(remote.purchaseTokens)) {
          if (!rec) continue;
          if (!Object.prototype.hasOwnProperty.call(this.purchaseTokens, k)) {
            this.purchaseTokens[k] = rec;
            mergedAdditions = true;
          } else if (!this.purchaseTokens[k].restoreDelivered && rec.restoreDelivered) {
            this.purchaseTokens[k] = { ...this.purchaseTokens[k], restoreDelivered: true };
            mergedAdditions = true;
          }
        }
      }
      if (remote.tokenOwners && typeof remote.tokenOwners === 'object') {
        for (const [k, owner] of Object.entries(remote.tokenOwners)) {
          if (
            typeof owner === 'string' &&
            owner.trim() &&
            !Object.prototype.hasOwnProperty.call(this.tokenOwners, k)
          ) {
            this.tokenOwners[k] = owner.trim();
            mergedAdditions = true;
          }
        }
      }
      if (this.backfillTokenOwnersFromRecords()) {
        mergedAdditions = true;
      }
      if (mergedAdditions) {
        this.writeLocalFile();
      }
      return true;
    }

    if (
      Object.keys(this.orderIds).length > 0 ||
      Object.keys(this.purchaseTokens).length > 0 ||
      Object.keys(this.tokenOwners).length > 0
    ) {
      await cloudKvSet(this.cloudKey, this.serializePayload(), this.cloudConfig);
    }
    return true;
  }

  private loadFromDisk(): void {
    try {
      if (!fs.existsSync(this.dataFile)) return;
      const raw = fs.readFileSync(this.dataFile, 'utf8');
      const parsed = JSON.parse(raw) as Partial<BillingTokensPersisted>;
      if (parsed.orderIds && typeof parsed.orderIds === 'object') {
        this.orderIds = { ...parsed.orderIds };
      }
      if (parsed.purchaseTokens && typeof parsed.purchaseTokens === 'object') {
        this.purchaseTokens = { ...parsed.purchaseTokens };
      }
      if (parsed.tokenOwners && typeof parsed.tokenOwners === 'object') {
        for (const [k, owner] of Object.entries(parsed.tokenOwners)) {
          if (typeof owner === 'string' && owner.trim()) {
            this.tokenOwners[k] = owner.trim();
          }
        }
      }
      this.backfillTokenOwnersFromRecords();
    } catch {
      // Keep empty in-memory maps if existing token file is unreadable/corrupt
    }
  }

  private serializePayload(): BillingTokensPersisted {
    return {
      version: 1,
      orderIds: this.orderIds,
      purchaseTokens: this.purchaseTokens,
      tokenOwners: this.tokenOwners,
    };
  }

  private writeLocalFile(): void {
    try {
      writeJsonAtomic(this.dataFile, this.serializePayload());
    } catch {
      // Ignore write errors in strictly read-only environments
    }
  }

  private async persistCloudState(record?: ConsumedBillingRecord): Promise<boolean> {
    if (!isCloudKvConfigured(this.cloudConfig)) {
      return true;
    }

    const tokenKeys = record
      ? [
          this.tokenOwnerOrderKey(record.orderId),
          ...(record.purchaseToken ? [this.tokenOwnerPurchaseKey(record.purchaseToken)] : []),
        ]
      : [];
    const snapshotPayload = this.serializePayload();

    try {
      const results = await Promise.all([
        ...tokenKeys.map((key) =>
          cloudKvSet(`billing_token:${key}`, record, this.cloudConfig)
        ),
        cloudKvSet(this.cloudKey, snapshotPayload, this.cloudConfig),
      ]);
      return results.every(Boolean);
    } catch {
      return false;
    }
  }

  private async save(record?: ConsumedBillingRecord): Promise<boolean> {
    if (isCloudKvConfigured(this.cloudConfig)) {
      const cloudOk = await this.persistCloudState(record);
      if (this.isProd && !cloudOk) {
        return false;
      }
    }
    this.writeLocalFile();
    return true;
  }

  private mergeConsumedRecord(rec: ConsumedBillingRecord | null | undefined): boolean {
    if (!rec || typeof rec !== 'object' || typeof rec.orderId !== 'string' || !rec.orderId.trim()) {
      return false;
    }
    let changed = false;
    const existingOrder = Object.prototype.hasOwnProperty.call(this.orderIds, rec.orderId)
      ? this.orderIds[rec.orderId]
      : undefined;
    if (!existingOrder) {
      this.orderIds[rec.orderId] = rec;
      changed = true;
    } else if (!existingOrder.restoreDelivered && rec.restoreDelivered) {
      this.orderIds[rec.orderId] = { ...existingOrder, restoreDelivered: true };
      changed = true;
    }

    if (rec.purchaseToken) {
      const existingTok = Object.prototype.hasOwnProperty.call(
        this.purchaseTokens,
        rec.purchaseToken
      )
        ? this.purchaseTokens[rec.purchaseToken]
        : undefined;
      if (!existingTok) {
        this.purchaseTokens[rec.purchaseToken] = rec;
        changed = true;
      } else if (!existingTok.restoreDelivered && rec.restoreDelivered) {
        this.purchaseTokens[rec.purchaseToken] = { ...existingTok, restoreDelivered: true };
        changed = true;
      }
    }

    const cleanOwner = rec.playerId?.trim();
    if (cleanOwner) {
      if (this.setTokenOwnerIfMissing(this.tokenOwnerOrderKey(rec.orderId), cleanOwner)) {
        changed = true;
      }
      if (
        rec.purchaseToken &&
        this.setTokenOwnerIfMissing(this.tokenOwnerPurchaseKey(rec.purchaseToken), cleanOwner)
      ) {
        changed = true;
      }
    }
    return changed;
  }

  private async hydrateFromCloudTokens(
    orderId: string,
    purchaseToken: string,
    includeExisting = false
  ): Promise<void> {
    if (!isCloudKvConfigured(this.cloudConfig)) return;

    const lookups: Array<Promise<ConsumedBillingRecord | null>> = [];
    if (
      orderId &&
      (includeExisting || !Object.prototype.hasOwnProperty.call(this.orderIds, orderId))
    ) {
      lookups.push(
        cloudKvGet<ConsumedBillingRecord>(
          `billing_token:${this.tokenOwnerOrderKey(orderId)}`,
          this.cloudConfig
        )
      );
    }
    if (
      purchaseToken &&
      (includeExisting ||
        !Object.prototype.hasOwnProperty.call(this.purchaseTokens, purchaseToken))
    ) {
      lookups.push(
        cloudKvGet<ConsumedBillingRecord>(
          `billing_token:${this.tokenOwnerPurchaseKey(purchaseToken)}`,
          this.cloudConfig
        )
      );
    }

    if (lookups.length === 0) return;

    const remoteRecords = await Promise.all(lookups);
    let changed = false;
    for (const remoteRec of remoteRecords) {
      if (this.mergeConsumedRecord(remoteRec)) {
        changed = true;
      }
    }
    if (changed) {
      this.writeLocalFile();
    }
  }

  private tokenOwnerOrderKey(orderId: string): string {
    return `order:${orderId}`;
  }

  private tokenOwnerPurchaseKey(purchaseToken: string): string {
    return `token:${purchaseToken}`;
  }

  private setTokenOwnerIfMissing(key: string, owner: string): boolean {
    if (!Object.prototype.hasOwnProperty.call(this.tokenOwners, key)) {
      this.tokenOwners[key] = owner;
      return true;
    }
    return false;
  }

  private backfillTokenOwnersFromRecords(): boolean {
    let changed = false;
    for (const [orderId, rec] of Object.entries(this.orderIds)) {
      const owner = rec?.playerId?.trim();
      if (!owner) continue;
      if (this.setTokenOwnerIfMissing(this.tokenOwnerOrderKey(orderId), owner)) {
        changed = true;
      }
      if (
        rec.purchaseToken &&
        this.setTokenOwnerIfMissing(this.tokenOwnerPurchaseKey(rec.purchaseToken), owner)
      ) {
        changed = true;
      }
    }
    for (const [purchaseToken, rec] of Object.entries(this.purchaseTokens)) {
      const owner = rec?.playerId?.trim();
      if (!owner) continue;
      if (this.setTokenOwnerIfMissing(this.tokenOwnerPurchaseKey(purchaseToken), owner)) {
        changed = true;
      }
      if (rec.orderId && this.setTokenOwnerIfMissing(this.tokenOwnerOrderKey(rec.orderId), owner)) {
        changed = true;
      }
    }
    return changed;
  }

  private hasConsumed(orderId: string, purchaseToken: string): boolean {
    if (orderId && Object.prototype.hasOwnProperty.call(this.orderIds, orderId)) {
      return true;
    }
    if (
      purchaseToken &&
      Object.prototype.hasOwnProperty.call(this.purchaseTokens, purchaseToken)
    ) {
      return true;
    }
    return false;
  }

  private getConsumedMatches(
    orderId: string,
    purchaseToken: string
  ): { orderRecord?: ConsumedBillingRecord; tokenRecord?: ConsumedBillingRecord } {
    const orderRecord =
      orderId && Object.prototype.hasOwnProperty.call(this.orderIds, orderId)
        ? this.orderIds[orderId]
        : undefined;
    const tokenRecord =
      purchaseToken && Object.prototype.hasOwnProperty.call(this.purchaseTokens, purchaseToken)
        ? this.purchaseTokens[purchaseToken]
        : undefined;
    return { orderRecord, tokenRecord };
  }

  private resolveStoredOwner(record: ConsumedBillingRecord): string | undefined {
    const orderKey = this.tokenOwnerOrderKey(record.orderId);
    const orderOwner = Object.prototype.hasOwnProperty.call(this.tokenOwners, orderKey)
      ? this.tokenOwners[orderKey]?.trim()
      : undefined;

    const tokenKey = record.purchaseToken
      ? this.tokenOwnerPurchaseKey(record.purchaseToken)
      : '';
    const tokenOwner =
      tokenKey && Object.prototype.hasOwnProperty.call(this.tokenOwners, tokenKey)
        ? this.tokenOwners[tokenKey]?.trim()
        : undefined;

    if (
      orderOwner &&
      tokenOwner &&
      normalizePlayerIdKey(orderOwner) !== normalizePlayerIdKey(tokenOwner)
    ) {
      return undefined;
    }

    const resolved = orderOwner || tokenOwner || record.playerId?.trim() || '';
    return resolved || undefined;
  }

  private isRecordRestoreDelivered(record: ConsumedBillingRecord): boolean {
    const orderRec = record.orderId ? this.orderIds[record.orderId] : undefined;
    const tokenRec = record.purchaseToken ? this.purchaseTokens[record.purchaseToken] : undefined;
    return Boolean(
      record.restoreDelivered || orderRec?.restoreDelivered || tokenRec?.restoreDelivered
    );
  }

  private async recordConsumed(record: ConsumedBillingRecord): Promise<boolean> {
    const orderKey = record.orderId;
    const tokenKey = record.purchaseToken || '';
    const ownerOrderKey = this.tokenOwnerOrderKey(orderKey);
    const ownerTokenKey = tokenKey ? this.tokenOwnerPurchaseKey(tokenKey) : '';

    const prevOrderRec = Object.prototype.hasOwnProperty.call(this.orderIds, orderKey)
      ? this.orderIds[orderKey]
      : undefined;
    const prevTokenRec =
      tokenKey && Object.prototype.hasOwnProperty.call(this.purchaseTokens, tokenKey)
        ? this.purchaseTokens[tokenKey]
        : undefined;
    const prevOwnerOrder = Object.prototype.hasOwnProperty.call(this.tokenOwners, ownerOrderKey)
      ? this.tokenOwners[ownerOrderKey]
      : undefined;
    const prevOwnerToken =
      ownerTokenKey && Object.prototype.hasOwnProperty.call(this.tokenOwners, ownerTokenKey)
        ? this.tokenOwners[ownerTokenKey]
        : undefined;

    this.orderIds[orderKey] = record;
    if (tokenKey) {
      this.purchaseTokens[tokenKey] = record;
    }
    const cleanOwner = record.playerId?.trim();
    if (cleanOwner) {
      this.tokenOwners[ownerOrderKey] = cleanOwner;
      if (ownerTokenKey) {
        this.tokenOwners[ownerTokenKey] = cleanOwner;
      }
    }

    const ok = await this.save(record);
    if (!ok) {
      if (prevOrderRec !== undefined) {
        this.orderIds[orderKey] = prevOrderRec;
      } else {
        delete this.orderIds[orderKey];
      }

      if (tokenKey) {
        if (prevTokenRec !== undefined) {
          this.purchaseTokens[tokenKey] = prevTokenRec;
        } else {
          delete this.purchaseTokens[tokenKey];
        }
      }

      if (prevOwnerOrder !== undefined) {
        this.tokenOwners[ownerOrderKey] = prevOwnerOrder;
      } else {
        delete this.tokenOwners[ownerOrderKey];
      }

      if (ownerTokenKey) {
        if (prevOwnerToken !== undefined) {
          this.tokenOwners[ownerTokenKey] = prevOwnerToken;
        } else {
          delete this.tokenOwners[ownerTokenKey];
        }
      }
      return false;
    }
    return true;
  }

  private parseServiceAccount(rawJson: string | undefined): GoogleServiceAccount | null {
    const trimmed = rawJson?.trim();
    if (!trimmed) return null;

    let decoded = trimmed;
    if (!decoded.startsWith('{')) {
      try {
        const b64 = Buffer.from(decoded, 'base64').toString('utf8').trim();
        if (b64.startsWith('{')) {
          decoded = b64;
        }
      } catch {
        return null;
      }
    }

    try {
      const parsed = JSON.parse(decoded) as {
        client_email?: unknown;
        private_key?: unknown;
      };
      if (
        typeof parsed.client_email !== 'string' ||
        !parsed.client_email.trim() ||
        typeof parsed.private_key !== 'string' ||
        !parsed.private_key.trim()
      ) {
        return null;
      }
      return {
        client_email: parsed.client_email.trim(),
        private_key: parsed.private_key.replace(/\\n/g, '\n'),
      };
    } catch {
      return null;
    }
  }

  private createGoogleJwtAssertion(
    sa: GoogleServiceAccount,
    nowSec = Math.floor(Date.now() / 1000)
  ): string {
    const headerB64 = Buffer.from(
      JSON.stringify({ alg: 'RS256', typ: 'JWT' }),
      'utf8'
    ).toString('base64url');

    const payloadB64 = Buffer.from(
      JSON.stringify({
        iss: sa.client_email,
        scope: ANDROID_PUBLISHER_SCOPE,
        aud: GOOGLE_OAUTH_TOKEN_URL,
        iat: nowSec,
        exp: nowSec + 3600,
      }),
      'utf8'
    ).toString('base64url');

    const signingInput = `${headerB64}.${payloadB64}`;
    const signatureB64 = crypto
      .createSign('RSA-SHA256')
      .update(signingInput)
      .end()
      .sign(sa.private_key)
      .toString('base64url');

    return `${signingInput}.${signatureB64}`;
  }

  private async fetchWithTimeout(url: string, init: RequestInit): Promise<Response> {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), GOOGLE_API_TIMEOUT_MS);
    try {
      return await this.fetchImpl(url, { ...init, signal: controller.signal });
    } finally {
      clearTimeout(timer);
    }
  }

  private async getGoogleAccessToken(
    sa: GoogleServiceAccount
  ): Promise<{ ok: true; token: string } | { ok: false; status: number; error: string }> {
    const cacheKey = crypto
      .createHash('sha256')
      .update(`${sa.client_email}\0${sa.private_key}`)
      .digest('hex');

    if (
      this.cachedAccessToken &&
      this.cachedAccessToken.cacheKey === cacheKey &&
      Date.now() < this.cachedAccessToken.expiresAt - 60_000
    ) {
      return { ok: true, token: this.cachedAccessToken.token };
    }

    let assertion: string;
    try {
      assertion = this.createGoogleJwtAssertion(sa);
    } catch {
      return {
        ok: false,
        status: 503,
        error: 'Google Play verification not configured',
      };
    }

    const body = new URLSearchParams({
      grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer',
      assertion,
    }).toString();

    try {
      const res = await this.fetchWithTimeout(GOOGLE_OAUTH_TOKEN_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body,
      });

      if (!res.ok) {
        return {
          ok: false,
          status: 403,
          error: 'Google OAuth2 token request rejected',
        };
      }

      const data = (await res.json().catch(() => null)) as {
        access_token?: unknown;
        expires_in?: unknown;
      } | null;

      if (!data || typeof data.access_token !== 'string' || !data.access_token.trim()) {
        return {
          ok: false,
          status: 403,
          error: 'Google OAuth2 response missing access token',
        };
      }

      const expiresInSec =
        typeof data.expires_in === 'number' && Number.isFinite(data.expires_in)
          ? Math.max(60, data.expires_in)
          : 3600;

      this.cachedAccessToken = {
        token: data.access_token,
        expiresAt: Date.now() + expiresInSec * 1000,
        cacheKey,
      };
      return { ok: true, token: data.access_token };
    } catch {
      return {
        ok: false,
        status: 503,
        error: 'Google OAuth2 endpoint unreachable',
      };
    }
  }

  private async verifyWithGooglePlay(
    playProductId: string,
    purchaseToken: string,
    sa: GoogleServiceAccount,
    options: { oneTimeOnly: boolean; expectedOrderId?: string }
  ): Promise<{ ok: true } | { ok: false; status: number; error: string }> {
    const auth = await this.getGoogleAccessToken(sa);
    if (!auth.ok) {
      return auth;
    }

    const endpoint =
      `https://androidpublisher.googleapis.com/androidpublisher/v3/applications/` +
      `${encodeURIComponent(this.packageName)}/purchases/products/` +
      `${encodeURIComponent(playProductId)}/tokens/${encodeURIComponent(purchaseToken)}`;

    try {
      const res = await this.fetchWithTimeout(endpoint, {
        method: 'GET',
        headers: {
          Authorization: `Bearer ${auth.token}`,
        },
      });

      if (!res.ok) {
        return {
          ok: false,
          status: 403,
          error: 'Google Play rejected purchase receipt',
        };
      }

      const data = (await res.json().catch(() => null)) as {
        purchaseState?: unknown;
        consumptionState?: unknown;
        purchaseType?: unknown;
        orderId?: unknown;
      } | null;

      if (!data || data.purchaseState !== 0) {
        return {
          ok: false,
          status: 403,
          error: 'Purchase is not in purchased state',
        };
      }

      // ADR-0004 / SEC-P1-05: Reject Google Play license-tester (purchaseType === 0) receipts in prod unless explicitly allowed for QA
      if (
        this.isProd &&
        data.purchaseType === 0 &&
        process.env.ALLOW_TEST_PURCHASES !== 'true' &&
        process.env.ALLOW_TEST_PURCHASES !== '1'
      ) {
        return {
          ok: false,
          status: 403,
          error: 'Test purchase not allowed in production',
        };
      }

      if (!options.oneTimeOnly && data.consumptionState === 1) {
        return {
          ok: false,
          status: 403,
          error: 'Already consumed on Google Play',
        };
      }

      const googleOrderId = typeof data.orderId === 'string' ? data.orderId.trim() : '';
      const expectedOrderId = options.expectedOrderId?.trim() ?? '';
      if (expectedOrderId && googleOrderId && googleOrderId !== expectedOrderId) {
        return {
          ok: false,
          status: 403,
          error: 'Google Play orderId mismatch',
        };
      }

      return { ok: true };
    } catch {
      return {
        ok: false,
        status: 503,
        error: 'Google Play verification service unreachable',
      };
    }
  }

  private async checkGooglePlayReceipt(
    playProductId: string,
    purchaseToken: string,
    options: { oneTimeOnly: boolean; expectedOrderId?: string }
  ): Promise<{ ok: true } | { ok: false; status: number; error: string }> {
    const rawSa =
      this.serviceAccountJsonOverride ?? process.env.GOOGLE_PLAY_SERVICE_ACCOUNT_JSON;
    const sa = this.parseServiceAccount(rawSa);
    if (!sa) {
      return {
        ok: false,
        status: 503,
        error: 'Google Play verification not configured',
      };
    }
    return this.verifyWithGooglePlay(playProductId, purchaseToken, sa, options);
  }

  public async verifyReceipt(input: VerifyReceiptInput): Promise<VerifyReceiptOutput> {
    const receipt = input.receipt ?? {};
    const restoreCheck = input.restoreCheck === true;
    const cleanPlayerId = typeof input.playerId === 'string' ? input.playerId.trim() : '';
    const rawMode = typeof receipt.mode === 'string' ? receipt.mode.trim() : '';
    const mode = rawMode || 'sandbox';

    if (this.isProd && mode !== 'google_play') {
      return {
        ok: false,
        verified: false,
        status: 403,
        error: 'Sandbox billing receipts are not allowed in production',
      };
    }

    if (mode !== 'google_play' && mode !== 'sandbox') {
      return {
        ok: false,
        verified: false,
        status: 400,
        error: 'Unsupported billing mode',
      };
    }

    const playProductId =
      typeof receipt.playProductId === 'string' ? receipt.playProductId.trim() : '';
    const orderId = typeof receipt.orderId === 'string' ? receipt.orderId.trim() : '';
    const purchaseToken =
      typeof receipt.purchaseToken === 'string' ? receipt.purchaseToken.trim() : '';

    const matched = findStoreBundleByPlayProductId(playProductId);
    if (!matched || (!orderId && !(restoreCheck && purchaseToken))) {
      return {
        ok: false,
        verified: false,
        status: 400,
        error: 'Unknown product SKU or orderId',
      };
    }

    if (mode === 'google_play' && !purchaseToken) {
      return {
        ok: false,
        verified: false,
        status: 400,
        error: 'Missing purchaseToken for Google Play receipt',
      };
    }

    if (!restoreCheck && this.hasConsumed(orderId, purchaseToken)) {
      return {
        ok: false,
        verified: false,
        duplicate: true,
        status: 409,
        error: 'Order or purchase token already verified',
      };
    }

    const lockKeys = [
      ...(orderId ? [`order:${orderId}`] : []),
      ...(purchaseToken ? [`token:${purchaseToken}`] : []),
    ];
    if (lockKeys.some((key) => this.inFlightKeys.has(key))) {
      return {
        ok: false,
        verified: false,
        duplicate: true,
        status: 409,
        error: 'Receipt verification already in progress',
      };
    }

    for (const key of lockKeys) {
      this.inFlightKeys.add(key);
    }

    try {
      await this.hydrateFromCloudTokens(orderId, purchaseToken, false);
      const { orderRecord, tokenRecord } = this.getConsumedMatches(orderId, purchaseToken);
      if (orderRecord || tokenRecord) {
        if (!restoreCheck) {
          return {
            ok: false,
            verified: false,
            duplicate: true,
            status: 409,
            error: 'Order or purchase token already verified',
          };
        }

        if (orderRecord && tokenRecord && orderRecord.orderId !== tokenRecord.orderId) {
          return {
            ok: false,
            verified: false,
            duplicate: true,
            status: 409,
            error: 'Order or purchase token already verified',
          };
        }

        const existingRecord = orderRecord ?? tokenRecord!;
        const extraLockKeys = [
          this.tokenOwnerOrderKey(existingRecord.orderId),
          ...(existingRecord.purchaseToken
            ? [this.tokenOwnerPurchaseKey(existingRecord.purchaseToken)]
            : []),
        ].filter((k) => !lockKeys.includes(k));
        if (extraLockKeys.some((k) => this.inFlightKeys.has(k))) {
          return {
            ok: false,
            verified: false,
            duplicate: true,
            status: 409,
            error: 'Receipt verification already in progress',
          };
        }
        for (const k of extraLockKeys) {
          this.inFlightKeys.add(k);
          lockKeys.push(k);
        }

        if (
          (orderId && existingRecord.orderId !== orderId) ||
          (purchaseToken &&
            existingRecord.purchaseToken &&
            existingRecord.purchaseToken !== purchaseToken) ||
          existingRecord.playProductId !== matched.playProductId ||
          existingRecord.mode !== mode
        ) {
          return {
            ok: false,
            verified: false,
            duplicate: true,
            status: 409,
            error: 'Order or purchase token already verified',
          };
        }

        const storedOwner = this.resolveStoredOwner(existingRecord);
        const ownerMatches =
          Boolean(cleanPlayerId) &&
          Boolean(storedOwner) &&
          normalizePlayerIdKey(storedOwner!) === normalizePlayerIdKey(cleanPlayerId);
        // ADR-0004 / SEC-P1-01: Allow cross-reinstall restore for Google-verified oneTimeOnly bundles
        const allowReinstallRebind =
          !ownerMatches && Boolean(cleanPlayerId) && matched.oneTimeOnly && mode === 'google_play';

        if (!ownerMatches && !allowReinstallRebind) {
          return {
            ok: false,
            verified: false,
            duplicate: true,
            status: 409,
            error: 'Order or purchase token already verified',
          };
        }

        if (!matched.oneTimeOnly) {
          if (!this.isRecordRestoreDelivered(existingRecord)) {
            await this.hydrateFromCloudTokens(
              existingRecord.orderId,
              existingRecord.purchaseToken ?? purchaseToken,
              true
            );
          }
          if (this.isRecordRestoreDelivered(existingRecord)) {
            return {
              ok: false,
              verified: false,
              duplicate: true,
              status: 409,
              error: 'Consumable restore already delivered',
            };
          }
        }

        if (mode === 'google_play') {
          const playResult = await this.checkGooglePlayReceipt(
            matched.playProductId,
            purchaseToken,
            {
              oneTimeOnly: matched.oneTimeOnly,
              expectedOrderId: orderId,
            }
          );
          if (!playResult.ok) {
            return {
              ok: false,
              verified: false,
              status: playResult.status,
              error: playResult.error,
            };
          }
        }

        if (!matched.oneTimeOnly) {
          const updatedRecord: ConsumedBillingRecord = {
            ...existingRecord,
            restoreDelivered: true,
          };
          const persisted = await this.recordConsumed(updatedRecord);
          if (!persisted) {
            return {
              ok: false,
              verified: false,
              status: 503,
              error: 'Billing persistence unavailable',
            };
          }
        }

        return {
          ok: true,
          verified: true,
          status: 200,
          restored: true,
          mode: existingRecord.mode,
          bundleId: existingRecord.bundleId,
          playProductId: existingRecord.playProductId,
          orderId: existingRecord.orderId,
        };
      }

      if (!orderId) {
        return {
          ok: false,
          verified: false,
          status: 400,
          error: 'Unknown product SKU or orderId',
        };
      }

      if (mode === 'google_play') {
        const playResult = await this.checkGooglePlayReceipt(
          matched.playProductId,
          purchaseToken,
          {
            oneTimeOnly: matched.oneTimeOnly,
            expectedOrderId: orderId,
          }
        );
        if (!playResult.ok) {
          return {
            ok: false,
            verified: false,
            status: playResult.status,
            error: playResult.error,
          };
        }
      }

      const record: ConsumedBillingRecord = {
        orderId,
        ...(purchaseToken ? { purchaseToken } : {}),
        playProductId: matched.playProductId,
        bundleId: matched.id,
        mode: mode as BillingMode,
        ...(cleanPlayerId ? { playerId: cleanPlayerId } : {}),
        verifiedAt: Date.now(),
        ...(restoreCheck && !matched.oneTimeOnly ? { restoreDelivered: true } : {}),
      };
      const persisted = await this.recordConsumed(record);
      if (!persisted) {
        return {
          ok: false,
          verified: false,
          status: 503,
          error: 'Billing persistence unavailable',
        };
      }

      return {
        ok: true,
        verified: true,
        status: 200,
        mode: mode as BillingMode,
        bundleId: matched.id,
        playProductId: matched.playProductId,
        orderId,
      };
    } finally {
      for (const key of lockKeys) {
        this.inFlightKeys.delete(key);
      }
    }
  }
}
