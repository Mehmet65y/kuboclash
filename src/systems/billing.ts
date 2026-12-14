import { Capacitor } from '@capacitor/core';
import { formatTRY, StoreBundle, TL_STORE_BUNDLES } from './storeBundles';

export type BillingProviderMode = 'google_play' | 'sandbox';

export interface BillingReceipt {
  orderId: string;
  bundleId: string;
  playProductId: string;
  purchaseToken: string;
  purchasedAt: number;
  mode: BillingProviderMode;
}

export interface BillingPurchaseResult {
  status: 'purchased' | 'cancelled' | 'error';
  mode: BillingProviderMode;
  receipt?: BillingReceipt;
  errorMessage?: string;
}

export interface PendingConsumableRestore {
  bundle: StoreBundle;
  receipt: BillingReceipt;
}

export interface RestorePurchasesResult {
  mode: BillingProviderMode;
  restoredBundleIds: string[];
  pendingConsumables: PendingConsumableRestore[];
  unacknowledgedOneTime: Array<{ bundle: StoreBundle; receipt: BillingReceipt }>;
}

export interface VerifyReceiptResult {
  verified: boolean;
  rejected?: boolean;
  errorMessage?: string;
}

interface NativeBillingPlugin {
  getProducts?: (opts: { productIds: string[] }) => Promise<{
    products?: Array<{ productId: string; localizedPrice: string }>;
  }>;
  purchaseProduct?: (opts: { productId: string; consumable: boolean }) => Promise<{
    productId?: string;
    orderId: string;
    purchaseToken: string;
    purchaseState?: string;
    acknowledged?: boolean;
  }>;
  finishPurchase?: (opts: { purchaseToken: string; consumable: boolean }) => Promise<{
    ok: boolean;
    purchaseToken: string;
  }>;
  restorePurchases?: () => Promise<{
    productIds: string[];
    purchases?: Array<{
      productId: string;
      orderId: string;
      purchaseToken: string;
      acknowledged?: boolean;
    }>;
  }>;
}

const RECEIPTS_STORAGE_KEY = 'kuboclash_billing_receipts_v1';

function getBillingApiBase(): string {
  const envUrl = (import.meta as unknown as { env?: Record<string, string> }).env?.VITE_API_URL;
  if (envUrl && envUrl.trim()) {
    return envUrl.trim().replace(/\/$/, '');
  }
  try {
    const stored = typeof localStorage !== 'undefined' ? localStorage.getItem('kuboclash_api_url') : null;
    if (stored && stored.trim()) {
      return stored.trim().replace(/\/$/, '');
    }
  } catch {
    // Ignore storage errors
  }
  if (typeof window !== 'undefined' && window.location?.origin) {
    return window.location.origin.replace(/\/$/, '');
  }
  return '';
}

function getNativeBillingPlugin(): NativeBillingPlugin | null {
  if (typeof window === 'undefined') return null;
  if (!Capacitor.isNativePlatform()) return null;
  const plugins = (window as unknown as { Capacitor?: { Plugins?: Record<string, unknown> } }).Capacitor?.Plugins;
  const candidate = (plugins?.KuboBilling ?? plugins?.NativePurchases ?? plugins?.Billing) as
    | NativeBillingPlugin
    | undefined;
  return candidate && typeof candidate.purchaseProduct === 'function' ? candidate : null;
}

export function loadStoredReceipts(): BillingReceipt[] {
  try {
    const raw = localStorage.getItem(RECEIPTS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as BillingReceipt[]) : [];
  } catch {
    return [];
  }
}

export function saveStoredReceipt(receipt: BillingReceipt): void {
  try {
    const existing = loadStoredReceipts();
    const next = [receipt, ...existing.filter((r) => r.orderId !== receipt.orderId)].slice(0, 50);
    localStorage.setItem(RECEIPTS_STORAGE_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage errors
  }
}

export async function finishNativePurchase(
  receipt: BillingReceipt,
  consumable: boolean
): Promise<boolean> {
  if (receipt.mode !== 'google_play' || !receipt.purchaseToken) {
    return receipt.mode === 'sandbox';
  }
  const native = getNativeBillingPlugin();
  if (!native?.finishPurchase) {
    return false;
  }
  try {
    const res = await native.finishPurchase({
      purchaseToken: receipt.purchaseToken,
      consumable,
    });
    return res?.ok !== false;
  } catch {
    return false;
  }
}

const VERIFY_TIMEOUT_MS = 8000;

function isLocalDevWebSandbox(): boolean {
  if (Capacitor.isNativePlatform()) return false;
  return Boolean((import.meta as unknown as { env?: Record<string, unknown> }).env?.DEV);
}

export class BillingService {
  private localizedPrices = new Map<string, string>();
  private initialized = false;

  getMode(): BillingProviderMode {
    if (Capacitor.isNativePlatform()) {
      return 'google_play';
    }
    return getNativeBillingPlugin() ? 'google_play' : 'sandbox';
  }

  getProviderMode(): BillingProviderMode {
    return this.getMode();
  }

  async initialize(bundles: readonly StoreBundle[] = TL_STORE_BUNDLES): Promise<BillingProviderMode> {
    if (this.initialized) return this.getMode();
    this.initialized = true;

    const native = getNativeBillingPlugin();
    if (!native?.getProducts) {
      return this.getMode();
    }

    try {
      const res = await native.getProducts({
        productIds: bundles.map((b) => b.playProductId),
      });
      for (const item of res.products ?? []) {
        if (item.productId && item.localizedPrice) {
          this.localizedPrices.set(item.productId, item.localizedPrice);
        }
      }
      return 'google_play';
    } catch {
      return this.getMode();
    }
  }

  getDisplayPrice(bundle: StoreBundle): string {
    return this.localizedPrices.get(bundle.playProductId) ?? formatTRY(bundle.priceTRY);
  }

  async purchaseBundle(bundle: StoreBundle, playerId: string): Promise<BillingPurchaseResult> {
    const native = getNativeBillingPlugin();
    if (Capacitor.isNativePlatform() && !native?.purchaseProduct) {
      return {
        status: 'error',
        mode: 'google_play',
        errorMessage: 'Google Play Billing eklentisi hazır değil.',
      };
    }

    if (native?.purchaseProduct) {
      try {
        const res = await native.purchaseProduct({
          productId: bundle.playProductId,
          consumable: !bundle.oneTimeOnly,
        });
        const receipt: BillingReceipt = {
          orderId: res.orderId,
          bundleId: bundle.id,
          playProductId: bundle.playProductId,
          purchaseToken: res.purchaseToken,
          purchasedAt: Date.now(),
          mode: 'google_play',
        };
        const verification = await this.verifyReceiptWithServer(receipt, playerId);
        if (!verification.verified) {
          return {
            status: 'error',
            mode: 'google_play',
            errorMessage: verification.errorMessage ?? 'Satın alma sunucu tarafından doğrulanamadı.',
          };
        }
        saveStoredReceipt(receipt);
        return { status: 'purchased', mode: 'google_play', receipt };
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Satın alma iptal edildi';
        const cancelled = /cancel/i.test(msg);
        return {
          status: cancelled ? 'cancelled' : 'error',
          mode: 'google_play',
          errorMessage: cancelled ? 'Satın alma iptal edildi.' : msg,
        };
      }
    }

    // Controlled Web / Local Dev Sandbox Checkout (never allowed on native)
    const receipt: BillingReceipt = {
      orderId: `SANDBOX-${Date.now()}-${Math.floor(Math.random() * 9000 + 1000)}`,
      bundleId: bundle.id,
      playProductId: bundle.playProductId,
      purchaseToken: `sandbox_token_${bundle.playProductId}`,
      purchasedAt: Date.now(),
      mode: 'sandbox',
    };
    const verification = await this.verifyReceiptWithServer(receipt, playerId);
    if (!verification.verified) {
      return {
        status: 'error',
        mode: 'sandbox',
        errorMessage: verification.errorMessage ?? 'Satın alma sunucu tarafından doğrulanamadı.',
      };
    }
    saveStoredReceipt(receipt);
    return { status: 'purchased', mode: 'sandbox', receipt };
  }

  async restorePurchases(bundles: readonly StoreBundle[] = TL_STORE_BUNDLES): Promise<RestorePurchasesResult> {
    const bundleBySku = new Map(bundles.map((b) => [b.playProductId, b]));
    const oneTimeBySku = new Map(
      bundles.filter((b) => b.oneTimeOnly).map((b) => [b.playProductId, b.id])
    );

    const native = getNativeBillingPlugin();
    if (native?.restorePurchases) {
      try {
        const res = await native.restorePurchases();
        const restoredOneTime = new Set<string>();
        const pendingConsumables: PendingConsumableRestore[] = [];
        const unacknowledgedOneTime: Array<{ bundle: StoreBundle; receipt: BillingReceipt }> = [];
        const seenConsumableTokens = new Set<string>();
        const seenOneTimeTokens = new Set<string>();

        for (const p of res.purchases ?? []) {
          const bundle = bundleBySku.get(p.productId);
          if (!bundle) continue;
          if (bundle.oneTimeOnly) {
            restoredOneTime.add(bundle.id);
            if (p.acknowledged === false && p.purchaseToken && !seenOneTimeTokens.has(p.purchaseToken)) {
              seenOneTimeTokens.add(p.purchaseToken);
              unacknowledgedOneTime.push({
                bundle,
                receipt: {
                  orderId: p.orderId ?? '',
                  bundleId: bundle.id,
                  playProductId: bundle.playProductId,
                  purchaseToken: p.purchaseToken,
                  purchasedAt: Date.now(),
                  mode: 'google_play',
                },
              });
            }
          } else if (p.purchaseToken && !seenConsumableTokens.has(p.purchaseToken)) {
            seenConsumableTokens.add(p.purchaseToken);
            pendingConsumables.push({
              bundle,
              receipt: {
                orderId: p.orderId ?? '',
                bundleId: bundle.id,
                playProductId: bundle.playProductId,
                purchaseToken: p.purchaseToken,
                purchasedAt: Date.now(),
                mode: 'google_play',
              },
            });
          }
        }

        for (const sku of res.productIds ?? []) {
          const id = oneTimeBySku.get(sku);
          if (id) restoredOneTime.add(id);
        }

        return {
          mode: 'google_play',
          restoredBundleIds: Array.from(restoredOneTime),
          pendingConsumables,
          unacknowledgedOneTime,
        };
      } catch {
        // Fall through to local receipt recovery
      }
    }

    const receipts = loadStoredReceipts();
    const restored = receipts
      .map((r) => oneTimeBySku.get(r.playProductId))
      .filter((id): id is string => Boolean(id));
    return {
      mode: this.getMode(),
      restoredBundleIds: Array.from(new Set(restored)),
      pendingConsumables: [],
      unacknowledgedOneTime: [],
    };
  }

  async verifyReceiptWithServer(
    receipt: BillingReceipt,
    playerId: string,
    options?: { restoreCheck?: boolean }
  ): Promise<VerifyReceiptResult> {
    const allowOfflineDevSandbox = isLocalDevWebSandbox() && receipt.mode === 'sandbox';
    if (typeof fetch !== 'function') {
      return allowOfflineDevSandbox
        ? { verified: true }
        : { verified: false, errorMessage: 'Doğrulama servisi kullanılamıyor.' };
    }

    const controller = typeof AbortController === 'function' ? new AbortController() : null;
    const timeoutId = controller
      ? setTimeout(() => controller.abort(), VERIFY_TIMEOUT_MS)
      : null;

    try {
      const apiBase = getBillingApiBase();
      const res = await fetch(`${apiBase}/api/billing/verify`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          playerId,
          receipt,
          restoreCheck: Boolean(options?.restoreCheck),
        }),
        signal: controller?.signal,
      });

      const data = (await res.json().catch(() => null)) as {
        verified?: boolean;
        error?: string;
        message?: string;
      } | null;

      if (res.status === 403 || res.status === 409) {
        return {
          verified: false,
          rejected: true,
          errorMessage: data?.error ?? data?.message ?? 'Satın alma doğrulanamadı.',
        };
      }

      if (res.ok && data?.verified === true) {
        return { verified: true };
      }

      if (res.ok) {
        return {
          verified: false,
          rejected: true,
          errorMessage: data?.error ?? data?.message ?? 'Satın alma doğrulanamadı.',
        };
      }

      if (allowOfflineDevSandbox) {
        return { verified: true };
      }

      return {
        verified: false,
        errorMessage: data?.error ?? data?.message ?? 'Satın alma doğrulanamadı.',
      };
    } catch {
      if (allowOfflineDevSandbox) {
        return { verified: true };
      }
      return {
        verified: false,
        errorMessage: 'Satın alma sunucuya doğrulanamadı.',
      };
    } finally {
      if (timeoutId !== null) {
        clearTimeout(timeoutId);
      }
    }
  }
}

export const billing = new BillingService();
