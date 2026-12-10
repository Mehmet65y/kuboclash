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

export interface RestorePurchasesResult {
  mode: BillingProviderMode;
  restoredBundleIds: string[];
}

interface NativeBillingPlugin {
  getProducts?: (opts: { productIds: string[] }) => Promise<{
    products?: Array<{ productId: string; localizedPrice: string }>;
  }>;
  purchaseProduct?: (opts: { productId: string; consumable: boolean }) => Promise<{
    orderId: string;
    purchaseToken: string;
  }>;
  restorePurchases?: () => Promise<{
    productIds: string[];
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

export class BillingService {
  private localizedPrices = new Map<string, string>();
  private initialized = false;

  getMode(): BillingProviderMode {
    return getNativeBillingPlugin() ? 'google_play' : 'sandbox';
  }

  async initialize(bundles: readonly StoreBundle[] = TL_STORE_BUNDLES): Promise<BillingProviderMode> {
    if (this.initialized) return this.getMode();
    this.initialized = true;

    const native = getNativeBillingPlugin();
    if (!native?.getProducts) {
      return 'sandbox';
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
      return 'sandbox';
    }
  }

  getDisplayPrice(bundle: StoreBundle): string {
    return this.localizedPrices.get(bundle.playProductId) ?? formatTRY(bundle.priceTRY);
  }

  async purchaseBundle(bundle: StoreBundle, playerId: string): Promise<BillingPurchaseResult> {
    const native = getNativeBillingPlugin();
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
        saveStoredReceipt(receipt);
        void this.verifyReceiptWithServer(receipt, playerId);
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

    // Controlled Web / Local Dev Sandbox Checkout
    const receipt: BillingReceipt = {
      orderId: `SANDBOX-${Date.now()}-${Math.floor(Math.random() * 9000 + 1000)}`,
      bundleId: bundle.id,
      playProductId: bundle.playProductId,
      purchaseToken: `sandbox_token_${bundle.playProductId}`,
      purchasedAt: Date.now(),
      mode: 'sandbox',
    };
    saveStoredReceipt(receipt);
    void this.verifyReceiptWithServer(receipt, playerId);
    return { status: 'purchased', mode: 'sandbox', receipt };
  }

  async restorePurchases(bundles: readonly StoreBundle[] = TL_STORE_BUNDLES): Promise<RestorePurchasesResult> {
    const oneTimeBySku = new Map(
      bundles.filter((b) => b.oneTimeOnly).map((b) => [b.playProductId, b.id])
    );

    const native = getNativeBillingPlugin();
    if (native?.restorePurchases) {
      try {
        const res = await native.restorePurchases();
        const restored = (res.productIds ?? [])
          .map((sku) => oneTimeBySku.get(sku))
          .filter((id): id is string => Boolean(id));
        return { mode: 'google_play', restoredBundleIds: Array.from(new Set(restored)) };
      } catch {
        // Fall through to local receipt recovery
      }
    }

    const receipts = loadStoredReceipts();
    const restored = receipts
      .map((r) => oneTimeBySku.get(r.playProductId))
      .filter((id): id is string => Boolean(id));
    return { mode: this.getMode(), restoredBundleIds: Array.from(new Set(restored)) };
  }

  private async verifyReceiptWithServer(receipt: BillingReceipt, playerId: string): Promise<void> {
    if (typeof fetch !== 'function') return;
    try {
      const apiBase = getBillingApiBase();
      await fetch(`${apiBase}/api/billing/verify`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ playerId, receipt }),
      });
    } catch {
      // Offline play supported; server verification retries when online
    }
  }
}

export const billing = new BillingService();
