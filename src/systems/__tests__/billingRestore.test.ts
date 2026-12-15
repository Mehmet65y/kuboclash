import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { Capacitor } from '@capacitor/core';

vi.mock('react', () => ({
  default: {},
  useState: (init: unknown) => [typeof init === 'function' ? (init as () => unknown)() : init, vi.fn()],
  useRef: (init: unknown) => ({ current: init }),
  useEffect: vi.fn(),
}));

import {
  BillingService,
  saveStoredReceipt,
  loadStoredReceipts,
  billing,
  getBillingApiBase,
  isLocalDevWebSandbox,
} from '../billing';
import { createDefaultProfile, loadProfile } from '../economy';
import {
  breakPiggyBank,
  KUBO_PIGGY_BANK_BUNDLE,
  PIGGY_BANK_MIN_BREAK,
  syncPiggyBankState,
} from '../piggyBank';
import { KUBO_PASS_GOLD_BUNDLE, TL_STORE_BUNDLES } from '../storeBundles';
import { useBillingFlow } from '../../ui/app/useBillingFlow';

class MemoryStorage implements Storage {
  private map = new Map<string, string>();
  get length() {
    return this.map.size;
  }
  clear() {
    this.map.clear();
  }
  getItem(key: string) {
    return this.map.get(key) ?? null;
  }
  key(index: number) {
    return Array.from(this.map.keys())[index] ?? null;
  }
  removeItem(key: string) {
    this.map.delete(key);
  }
  setItem(key: string, value: string) {
    this.map.set(key, value);
  }
}

describe('Phase 1A Billing, Restore & Piggy Bank Hardening', () => {
  const originalWindow = (globalThis as { window?: unknown }).window;
  const originalFetch = globalThis.fetch;

  beforeEach(() => {
    Object.defineProperty(globalThis, 'localStorage', {
      value: new MemoryStorage(),
      configurable: true,
    });
  });

  afterEach(() => {
    vi.unstubAllEnvs();
    vi.restoreAllMocks();
    if (originalWindow === undefined) {
      delete (globalThis as { window?: unknown }).window;
    } else {
      Object.defineProperty(globalThis, 'window', {
        value: originalWindow,
        configurable: true,
      });
    }
    globalThis.fetch = originalFetch;
  });

  describe('breakPiggyBank forceMinimumPayout', () => {
    it('grants at least PIGGY_BANK_MIN_BREAK (250) even when storedTrophies is 120', () => {
      const profile = createDefaultProfile();
      expect(syncPiggyBankState(profile.piggyBank).storedTrophies).toBe(120);

      // Without forceMinimumPayout, breaking below 250 returns null
      expect(breakPiggyBank(profile)).toBeNull();

      // With forceMinimumPayout, a paid break never grants 0 trophies
      const broken = breakPiggyBank(profile, { forceMinimumPayout: true });
      expect(broken).not.toBeNull();
      expect(broken!.payout).toBe(PIGGY_BANK_MIN_BREAK);
      expect(broken!.payout).toBeGreaterThanOrEqual(250);
      expect(broken!.nextProfile.trophies).toBe(profile.trophies + PIGGY_BANK_MIN_BREAK);
      expect(broken!.nextProfile.piggyBank?.storedTrophies).toBe(0);
      expect(broken!.nextProfile.piggyBank?.brokenCount).toBe(1);
    });

    it('pays out full storedTrophies when storedTrophies exceeds PIGGY_BANK_MIN_BREAK', () => {
      const base = createDefaultProfile();
      const profile = {
        ...base,
        piggyBank: {
          ...base.piggyBank!,
          storedTrophies: 420,
        },
      };

      const broken = breakPiggyBank(profile, { forceMinimumPayout: true });
      expect(broken).not.toBeNull();
      expect(broken!.payout).toBe(420);
      expect(broken!.nextProfile.trophies).toBe(base.trophies + 420);
      expect(broken!.nextProfile.piggyBank?.storedTrophies).toBe(0);
    });
  });

  describe('Production & Native billing / restore restrictions', () => {
    it('blocks sandbox purchaseBundle fallback in production web builds', async () => {
      vi.spyOn(Capacitor, 'isNativePlatform').mockReturnValue(false);
      const prodEnv = { DEV: false, PROD: true };
      expect(isLocalDevWebSandbox(prodEnv)).toBe(false);

      const service = new BillingService(prodEnv);
      const starter = TL_STORE_BUNDLES.find((b) => b.id === 'bundle_starter_champ')!;
      const result = await service.purchaseBundle(starter, 'prod_web_player');

      expect(result.status).toBe('error');
      expect(result.receipt).toBeUndefined();
      expect(loadStoredReceipts()).toHaveLength(0);
    });

    it('never reads kuboclash_api_url from localStorage when PROD is true', async () => {
      vi.spyOn(Capacitor, 'isNativePlatform').mockReturnValue(true);
      const prodEnv = { DEV: false, PROD: true, VITE_API_URL: '' };

      localStorage.setItem('kuboclash_api_url', 'https://attacker.example.com');
      Object.defineProperty(globalThis, 'window', {
        value: { location: { origin: 'https://api.kuboclash.app' } },
        configurable: true,
      });

      expect(getBillingApiBase(prodEnv)).toBe('https://api.kuboclash.app');

      const fetchMock = vi.fn().mockResolvedValue({
        ok: true,
        status: 200,
        json: async () => ({ verified: true }),
      });
      globalThis.fetch = fetchMock as unknown as typeof fetch;

      const service = new BillingService(prodEnv);
      await service.verifyReceiptWithServer(
        {
          orderId: 'GPA.1',
          bundleId: 'bundle_starter_champ',
          playProductId: 'com.kuboclash.bundle_starter_champ',
          purchaseToken: 'tok_1',
          purchasedAt: Date.now(),
          mode: 'google_play',
        },
        'player_1'
      );

      const [calledUrl] = fetchMock.mock.calls[0] as [string, RequestInit];
      expect(calledUrl).toBe('https://api.kuboclash.app/api/billing/verify');
      expect(calledUrl).not.toContain('attacker.example.com');
    });

    it('refuses localStorage receipt fallback on native when restorePurchases fails', async () => {
      vi.spyOn(Capacitor, 'isNativePlatform').mockReturnValue(true);
      const starter = TL_STORE_BUNDLES.find((b) => b.id === 'bundle_starter_champ')!;

      // Plant a forged localStorage receipt
      saveStoredReceipt({
        orderId: 'FORGED-1',
        bundleId: starter.id,
        playProductId: starter.playProductId,
        purchaseToken: 'forged_tok',
        purchasedAt: Date.now(),
        mode: 'google_play',
      });

      Object.defineProperty(globalThis, 'window', {
        value: {
          Capacitor: {
            Plugins: {
              KuboBilling: {
                purchaseProduct: vi.fn(),
                restorePurchases: vi.fn().mockRejectedValue(new Error('Billing disconnected')),
              },
            },
          },
        },
        configurable: true,
      });

      const service = new BillingService();
      const res = await service.restorePurchases(TL_STORE_BUNDLES);
      expect(res.mode).toBe('google_play');
      expect(res.restoredBundleIds).toEqual([]);
      expect(res.restoredOneTimeReceipts).toEqual([]);
      expect(res.pendingConsumables).toEqual([]);
      expect(res.error).toBeTruthy();
    });

    it('refuses localStorage receipt fallback in production web mode', async () => {
      vi.spyOn(Capacitor, 'isNativePlatform').mockReturnValue(false);
      const prodEnv = { DEV: false, PROD: true };

      const starter = TL_STORE_BUNDLES.find((b) => b.id === 'bundle_starter_champ')!;
      saveStoredReceipt({
        orderId: 'FORGED-WEB',
        bundleId: starter.id,
        playProductId: starter.playProductId,
        purchaseToken: 'forged_web_tok',
        purchasedAt: Date.now(),
        mode: 'sandbox',
      });

      const service = new BillingService(prodEnv);
      const res = await service.restorePurchases(TL_STORE_BUNDLES);
      expect(res.restoredBundleIds).toEqual([]);
      expect(res.restoredOneTimeReceipts).toEqual([]);
      expect(res.error).toBeTruthy();
    });

    it('collects restoredOneTimeReceipts for all oneTimeOnly purchases and exposes pending counts', async () => {
      vi.spyOn(Capacitor, 'isNativePlatform').mockReturnValue(true);
      const starter = TL_STORE_BUNDLES.find((b) => b.id === 'bundle_starter_champ')!;
      const iceFire = TL_STORE_BUNDLES.find((b) => b.id === 'bundle_ice_fire')!;

      Object.defineProperty(globalThis, 'window', {
        value: {
          Capacitor: {
            Plugins: {
              KuboBilling: {
                purchaseProduct: vi.fn(),
                restorePurchases: vi.fn().mockResolvedValue({
                  productIds: [starter.playProductId, iceFire.playProductId],
                  purchases: [
                    {
                      productId: starter.playProductId,
                      orderId: 'GPA.ACK-1',
                      purchaseToken: 'tok_ack_1',
                      acknowledged: true,
                    },
                    {
                      productId: iceFire.playProductId,
                      orderId: 'GPA.UNACK-2',
                      purchaseToken: 'tok_unack_2',
                      acknowledged: false,
                    },
                  ],
                  pendingCount: 1,
                  pendingProductIds: [KUBO_PIGGY_BANK_BUNDLE.playProductId],
                }),
              },
            },
          },
        },
        configurable: true,
      });

      const service = new BillingService();
      const res = await service.restorePurchases([
        ...TL_STORE_BUNDLES,
        KUBO_PIGGY_BANK_BUNDLE,
      ]);

      expect(res.restoredBundleIds).toEqual([starter.id, iceFire.id]);
      expect(res.restoredOneTimeReceipts.map((r) => r.bundle.id)).toEqual([starter.id, iceFire.id]);
      expect(res.unacknowledgedOneTime.map((r) => r.bundle.id)).toEqual([iceFire.id]);
      expect(res.pendingCount).toBe(1);
      expect(res.pendingProductIds).toEqual([KUBO_PIGGY_BANK_BUNDLE.playProductId]);
    });

    it('fetches and caches X-Kubo-Session on 401 and attaches it to subsequent verify requests', async () => {
      vi.spyOn(Capacitor, 'isNativePlatform').mockReturnValue(true);

      const fetchMock = vi.fn(async (url: string, init?: RequestInit) => {
        if (url.endsWith('/api/session')) {
          return {
            ok: true,
            status: 200,
            json: async () => ({ ok: true, token: 'signed_session_abc' }),
          };
        }
        const headers = (init?.headers ?? {}) as Record<string, string>;
        if (!headers['X-Kubo-Session']) {
          return {
            ok: false,
            status: 401,
            json: async () => ({ verified: false, error: 'Session required' }),
          };
        }
        return {
          ok: true,
          status: 200,
          json: async () => ({ verified: true }),
        };
      });
      globalThis.fetch = fetchMock as unknown as typeof fetch;

      const service = new BillingService();
      const receipt = {
        orderId: 'GPA.SESS-1',
        bundleId: 'pack_trophies_small',
        playProductId: 'com.kuboclash.pack_trophies_small',
        purchaseToken: 'tok_sess_1',
        purchasedAt: Date.now(),
        mode: 'google_play' as const,
      };

      const res1 = await service.verifyReceiptWithServer(receipt, 'player_sess');
      expect(res1.verified).toBe(true);
      expect(fetchMock).toHaveBeenCalledTimes(3); // 401 verify -> /api/session -> retry verify

      // Second verify reuses cached token immediately on first call
      const res2 = await service.verifyReceiptWithServer(receipt, 'player_sess');
      expect(res2.verified).toBe(true);
      expect(fetchMock).toHaveBeenCalledTimes(4);
      const [, secondCallInit] = fetchMock.mock.calls[3] as [string, RequestInit];
      expect((secondCallInit.headers as Record<string, string>)['X-Kubo-Session']).toBe(
        'signed_session_abc'
      );
    });
  });

  describe('useBillingFlow restore, piggy payout & double-charge protection', () => {
    it('does not unlock oneTimeOnly bundles when server verification rejects restored receipt', async () => {
      vi.spyOn(Capacitor, 'isNativePlatform').mockReturnValue(true);
      const starter = TL_STORE_BUNDLES.find((b) => b.id === 'bundle_starter_champ')!;

      const initialProfile = createDefaultProfile();
      const profileRef = { current: initialProfile };
      const setProfile = vi.fn((next) => {
        profileRef.current = typeof next === 'function' ? next(profileRef.current) : next;
      });

      const verifySpy = vi
        .spyOn(billing, 'verifyReceiptWithServer')
        .mockResolvedValue({ verified: false, rejected: true, errorMessage: 'Invalid receipt' });

      const flow = useBillingFlow({
        profileRef,
        setProfile,
        showToast: vi.fn(),
        setRewardReveal: vi.fn(),
        setPiggyModalOpen: vi.fn(),
      });

      const outcome = await flow.deliverRestoredPurchases(
        {
          mode: 'google_play',
          restoredBundleIds: [starter.id],
          restoredOneTimeReceipts: [
            {
              bundle: starter,
              receipt: {
                orderId: 'GPA.BAD-1',
                bundleId: starter.id,
                playProductId: starter.playProductId,
                purchaseToken: 'tok_bad_1',
                purchasedAt: Date.now(),
                mode: 'google_play',
              },
            },
          ],
          pendingConsumables: [],
          unacknowledgedOneTime: [],
        },
        initialProfile.id
      );

      expect(verifySpy).toHaveBeenCalledWith(
        expect.objectContaining({ purchaseToken: 'tok_bad_1' }),
        initialProfile.id,
        { restoreCheck: true }
      );
      expect(outcome.restoredOneTimeCount).toBe(0);
      expect(profileRef.current.purchasedBundles).not.toContain(starter.id);
    });

    it('grants >=250 piggy trophies, saves profile before finishPurchase, and guards Pass Gold double-charge', async () => {
      vi.spyOn(Capacitor, 'isNativePlatform').mockReturnValue(true);

      const events: string[] = [];
      const finishPurchaseMock = vi.fn().mockImplementation(async () => {
        // Profile must already reflect the saved payout before finishPurchase runs
        const persisted = loadProfile().profile;
        expect(persisted.trophies).toBeGreaterThanOrEqual(PIGGY_BANK_MIN_BREAK);
        events.push('finishPurchase');
        return { ok: true, purchaseToken: 'tok_piggy_restore' };
      });

      Object.defineProperty(globalThis, 'window', {
        value: {
          Capacitor: {
            Plugins: {
              KuboBilling: {
                purchaseProduct: vi.fn(),
                finishPurchase: finishPurchaseMock,
              },
            },
          },
        },
        configurable: true,
      });

      const initialProfile = createDefaultProfile();
      expect(syncPiggyBankState(initialProfile.piggyBank).storedTrophies).toBe(120);
      const profileRef = { current: initialProfile };
      const setProfile = vi.fn((next) => {
        events.push('setProfile');
        profileRef.current = typeof next === 'function' ? next(profileRef.current) : next;
      });
      const showToast = vi.fn();

      vi.spyOn(billing, 'verifyReceiptWithServer').mockResolvedValue({ verified: true });

      const flow = useBillingFlow({
        profileRef,
        setProfile,
        showToast,
        setRewardReveal: vi.fn(),
        setPiggyModalOpen: vi.fn(),
      });

      const restored = await flow.deliverRestoredPurchases(
        {
          mode: 'google_play',
          restoredBundleIds: [],
          restoredOneTimeReceipts: [],
          pendingConsumables: [
            {
              bundle: KUBO_PIGGY_BANK_BUNDLE,
              receipt: {
                orderId: 'GPA.PIGGY-RESTORE',
                bundleId: KUBO_PIGGY_BANK_BUNDLE.id,
                playProductId: KUBO_PIGGY_BANK_BUNDLE.playProductId,
                purchaseToken: 'tok_piggy_restore',
                purchasedAt: Date.now(),
                mode: 'google_play',
              },
            },
          ],
          unacknowledgedOneTime: [],
        },
        initialProfile.id
      );

      expect(restored.restoredConsumableCount).toBe(1);
      expect(profileRef.current.trophies).toBe(initialProfile.trophies + PIGGY_BANK_MIN_BREAK);
      expect(profileRef.current.piggyBank?.storedTrophies).toBe(0);
      expect(events).toEqual(['setProfile', 'finishPurchase']);

      // Double-charge guard on Kubo Pass Gold when goldUnlocked is already true
      const purchaseSpy = vi.spyOn(billing, 'purchaseBundle');
      profileRef.current = {
        ...profileRef.current,
        kuboPass: {
          ...profileRef.current.kuboPass!,
          goldUnlocked: true,
        },
      };
      await flow.handlePurchaseKuboPassGoldIap();
      expect(purchaseSpy).not.toHaveBeenCalled();
      expect(showToast).toHaveBeenCalledWith('Altın Pass zaten aktif.');
      expect(KUBO_PASS_GOLD_BUNDLE.id).toBe('kubo_pass_gold');
    });
  });
});
