import fs from 'node:fs';
import path from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { Capacitor } from '@capacitor/core';
import { RewardAdPluginEvents } from '@capacitor-community/admob';

const admobMock = vi.hoisted(() => ({
  initialize: vi.fn().mockResolvedValue(undefined),
  requestConsentInfo: vi.fn().mockResolvedValue({ isConsentFormAvailable: false, status: 'NOT_REQUIRED' }),
  showConsentForm: vi.fn().mockResolvedValue(undefined),
  prepareRewardVideoAd: vi.fn().mockResolvedValue({ adUnitId: 'ca-app-pub-3940256099942544/5224354917' }),
  showRewardVideoAd: vi.fn(),
  addListener: vi.fn(),
  showPrivacyOptionsForm: vi.fn().mockResolvedValue(undefined),
}));

vi.mock('@capacitor-community/admob', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@capacitor-community/admob')>();
  return {
    ...actual,
    AdMob: admobMock,
  };
});
import { BillingService, finishNativePurchase, loadStoredReceipts } from '../billing';
import {
  claimRewardedAd,
  DAILY_REWARDED_AD_LIMIT,
  getRemainingRewardedAds,
  getTurkeyDateKey,
  PROD_ADMOB_REWARDED_UNIT_ID,
  resolveAdMobRewardedConfig,
  TEST_ADMOB_REWARDED_UNIT_ID,
} from '../rewardedAds';
import { THEME_VFX_PROFILES } from '../../design/tokens';
import { SKIN_PLACEMENT_SFX } from '../../render/audio';
import { KUBO_PIGGY_BANK_BUNDLE } from '../piggyBank';
import {
  getBundleSavingsPct,
  getBundleSavingsTRY,
  getDailyFlashDealBundle,
  KUBO_PASS_GOLD_BUNDLE,
  TL_STORE_BUNDLES,
} from '../storeBundles';
import { BLOCK_SKINS, GAME_THEMES } from '../themes';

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

describe('Phase 3 Monetization, Rewarded Ads & Theme Assets', () => {
  const originalWindow = (globalThis as { window?: unknown }).window;
  const originalFetch = globalThis.fetch;

  beforeEach(() => {
    Object.defineProperty(globalThis, 'localStorage', {
      value: new MemoryStorage(),
      configurable: true,
    });
  });

  afterEach(() => {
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

  it('assigns unique Google Play Product IDs to every store bundle', () => {
    const allBundles = [...TL_STORE_BUNDLES, KUBO_PASS_GOLD_BUNDLE];
    const skus = allBundles.map((b) => b.playProductId);
    expect(new Set(skus).size).toBe(allBundles.length);
    for (const sku of skus) {
      expect(sku.startsWith('com.kuboclash.')).toBe(true);
    }
    expect(KUBO_PASS_GOLD_BUNDLE.playProductId).toBe('com.kuboclash.pass_gold');
    expect(KUBO_PASS_GOLD_BUNDLE.priceTRY).toBe(69.99);
    expect(KUBO_PASS_GOLD_BUNDLE.contents.trophies).toBe(50);

    const starter = TL_STORE_BUNDLES.find((b) => b.id === 'bundle_starter_champ')!;
    expect(getDailyFlashDealBundle([]).id).toBe('bundle_starter_champ');
    expect(getDailyFlashDealBundle(['bundle_starter_champ']).id).not.toBe('bundle_starter_champ');
    // PROP-07: Zero unverified strike-through originalPriceTRY discounts
    expect(getBundleSavingsPct(starter)).toBe(0);
    expect(getBundleSavingsTRY(starter)).toBe(0);
  });

  it('completes sandbox bundle purchase, persists receipt, and restores one-time packs', async () => {
    const service = new BillingService();
    expect(service.getMode()).toBe('sandbox');

    const starter = TL_STORE_BUNDLES.find((b) => b.id === 'bundle_starter_champ')!;
    const consumable = TL_STORE_BUNDLES.find((b) => b.id === 'pack_trophies_small')!;

    const res1 = await service.purchaseBundle(starter, 'test_player');
    expect(res1.status).toBe('purchased');
    expect(res1.receipt?.playProductId).toBe(starter.playProductId);

    await service.purchaseBundle(consumable, 'test_player');
    expect(loadStoredReceipts().length).toBe(2);

    const restored = await service.restorePurchases(TL_STORE_BUNDLES);
    expect(restored.restoredBundleIds).toContain(starter.id);
    expect(restored.restoredBundleIds).not.toContain(consumable.id);
  });

  it('enforces daily rewarded ad cap and resets on next Turkey day', async () => {
    const day1 = new Date('2026-12-01T12:00:00Z');
    const day2 = new Date('2026-12-02T12:00:00Z');
    expect(getTurkeyDateKey(day1)).not.toBe(getTurkeyDateKey(day2));
    expect(getRemainingRewardedAds(day1)).toBe(DAILY_REWARDED_AD_LIMIT);

    for (let i = 0; i < DAILY_REWARDED_AD_LIMIT; i++) {
      const outcome = await claimRewardedAd(i === 0 ? 'daily_trophies' : 'free_ability', day1, 0.25);
      expect(outcome.granted).toBe(true);
      if (i === 0) {
        expect(outcome.trophiesAwarded).toBe(10);
      } else {
        expect(outcome.abilityAwarded).toBe('rotate');
      }
    }

    const blocked = await claimRewardedAd('daily_trophies', day1);
    expect(blocked.granted).toBe(false);
    expect(blocked.remainingToday).toBe(0);

    // Next day resets cleanly
    expect(getRemainingRewardedAds(day2)).toBe(DAILY_REWARDED_AD_LIMIT);
    const nextDayGrant = await claimRewardedAd('daily_trophies', day2);
    expect(nextDayGrant.granted).toBe(true);
  });

  it('verifies every configured theme and bundle artwork exists in public/themes and catalog counts meet studio scope', () => {
    expect(GAME_THEMES.length).toBeGreaterThanOrEqual(18);
    expect(BLOCK_SKINS.length).toBeGreaterThanOrEqual(14);
    expect(TL_STORE_BUNDLES.length).toBeGreaterThanOrEqual(14);

    const publicDir = path.resolve(process.cwd(), 'public');
    for (const theme of GAME_THEMES) {
      const filePath = path.join(publicDir, theme.imageUrl.replace(/^\//, ''));
      expect(fs.existsSync(filePath)).toBe(true);
    }
    for (const bundle of TL_STORE_BUNDLES) {
      if (bundle.artworkUrl) {
        expect(bundle.artworkUrl.endsWith('.svg')).toBe(false);
        const filePath = path.join(publicDir, bundle.artworkUrl.replace(/^\//, ''));
        expect(fs.existsSync(filePath)).toBe(true);
      }
      for (const tId of bundle.contents.themes ?? []) {
        const theme = GAME_THEMES.find((t) => t.id === tId);
        expect(theme).toBeDefined();
        expect(theme!.imageUrl.endsWith('.webp')).toBe(true);
      }
      for (const sId of bundle.contents.skins ?? []) {
        expect(BLOCK_SKINS.some((s) => s.id === sId)).toBe(true);
      }
    }

    // Verify all 18 themes define custom explosion + impact VFX profiles and all 14 skins define custom SFX
    for (const theme of GAME_THEMES) {
      expect(THEME_VFX_PROFILES[theme.id]).toBeDefined();
    }
    for (const skin of BLOCK_SKINS) {
      expect(SKIN_PLACEMENT_SFX[skin.id]).toBeDefined();
    }
  });

  it('refuses free sandbox fallback when Capacitor.isNativePlatform() is true without native plugin', async () => {
    vi.spyOn(Capacitor, 'isNativePlatform').mockReturnValue(true);
    Object.defineProperty(globalThis, 'window', {
      value: { Capacitor: { Plugins: {} } },
      configurable: true,
    });

    const service = new BillingService();
    expect(service.getMode()).toBe('google_play');
    expect(service.getProviderMode()).toBe('google_play');

    const starter = TL_STORE_BUNDLES.find((b) => b.id === 'bundle_starter_champ')!;
    const result = await service.purchaseBundle(starter, 'native_player');
    expect(result.status).toBe('error');
    expect(result.mode).toBe('google_play');
    expect(result.receipt).toBeUndefined();
    expect(loadStoredReceipts()).toHaveLength(0);
  });

  it('restores both oneTimeOnly bundles and pending consumable purchases with tokens', async () => {
    vi.spyOn(Capacitor, 'isNativePlatform').mockReturnValue(true);
    const starter = TL_STORE_BUNDLES.find((b) => b.id === 'bundle_starter_champ')!;
    const consumable = TL_STORE_BUNDLES.find((b) => b.id === 'pack_trophies_small')!;

    const finishPurchaseMock = vi.fn().mockResolvedValue({ ok: true, purchaseToken: 'tok_consumable_1' });
    const restorePurchasesMock = vi.fn().mockResolvedValue({
      productIds: [starter.playProductId, consumable.playProductId],
      purchases: [
        {
          productId: starter.playProductId,
          orderId: 'GPA.1111-2222-3333',
          purchaseToken: 'tok_onetime_1',
          acknowledged: true,
        },
        {
          productId: consumable.playProductId,
          orderId: 'GPA.4444-5555-6666',
          purchaseToken: 'tok_consumable_1',
          acknowledged: false,
        },
      ],
    });

    Object.defineProperty(globalThis, 'window', {
      value: {
        Capacitor: {
          Plugins: {
            KuboBilling: {
              purchaseProduct: vi.fn(),
              restorePurchases: restorePurchasesMock,
              finishPurchase: finishPurchaseMock,
            },
          },
        },
      },
      configurable: true,
    });

    const service = new BillingService();
    const restored = await service.restorePurchases(TL_STORE_BUNDLES);
    expect(restored.mode).toBe('google_play');
    expect(restored.restoredBundleIds).toEqual([starter.id]);
    expect(restored.pendingConsumables).toHaveLength(1);
    expect(restored.pendingConsumables[0].bundle.id).toBe(consumable.id);
    expect(restored.pendingConsumables[0].receipt.orderId).toBe('GPA.4444-5555-6666');
    expect(restored.pendingConsumables[0].receipt.purchaseToken).toBe('tok_consumable_1');

    const finished = await finishNativePurchase(restored.pendingConsumables[0].receipt, true);
    expect(finished).toBe(true);
    expect(finishPurchaseMock).toHaveBeenCalledWith({
      purchaseToken: 'tok_consumable_1',
      consumable: true,
    });
  });

  it('prevents purchased status when server verification rejects with 409 or 403', async () => {
    vi.spyOn(Capacitor, 'isNativePlatform').mockReturnValue(true);
    const consumable = TL_STORE_BUNDLES.find((b) => b.id === 'pack_trophies_small')!;

    Object.defineProperty(globalThis, 'window', {
      value: {
        Capacitor: {
          Plugins: {
            KuboBilling: {
              purchaseProduct: vi.fn().mockResolvedValue({
                productId: consumable.playProductId,
                orderId: 'GPA.9999-0000-1111',
                purchaseToken: 'tok_dup_or_bad',
                purchaseState: 'purchased',
                acknowledged: false,
              }),
            },
          },
        },
      },
      configurable: true,
    });

    const service = new BillingService();

    // 409 duplicate receipt rejection
    globalThis.fetch = vi.fn().mockResolvedValue({
      ok: false,
      status: 409,
      json: async () => ({ verified: false, error: 'Duplicate purchase token' }),
    }) as unknown as typeof fetch;

    const dupResult = await service.purchaseBundle(consumable, 'native_player');
    expect(dupResult.status).toBe('error');
    expect(dupResult.mode).toBe('google_play');
    expect(dupResult.errorMessage).toContain('Duplicate purchase token');

    // 403 invalid receipt rejection
    globalThis.fetch = vi.fn().mockResolvedValue({
      ok: false,
      status: 403,
      json: async () => ({ verified: false, error: 'Invalid Google Play receipt' }),
    }) as unknown as typeof fetch;

    const invalidResult = await service.purchaseBundle(consumable, 'native_player');
    expect(invalidResult.status).toBe('error');
    expect(invalidResult.mode).toBe('google_play');
    expect(invalidResult.errorMessage).toContain('Invalid Google Play receipt');
    expect(loadStoredReceipts()).toHaveLength(0);
  });

  it('restores KUBO_PASS_GOLD_BUNDLE, KUBO_PIGGY_BANK_BUNDLE, and unacknowledged oneTimeOnly purchases', async () => {
    vi.spyOn(Capacitor, 'isNativePlatform').mockReturnValue(true);
    const starter = TL_STORE_BUNDLES.find((b) => b.id === 'bundle_starter_champ')!;

    const restorePurchasesMock = vi.fn().mockResolvedValue({
      productIds: [
        starter.playProductId,
        KUBO_PASS_GOLD_BUNDLE.playProductId,
        KUBO_PIGGY_BANK_BUNDLE.playProductId,
      ],
      purchases: [
        {
          productId: starter.playProductId,
          orderId: 'GPA.UNACK-1111',
          purchaseToken: 'tok_unack_onetime',
          acknowledged: false,
        },
        {
          productId: KUBO_PASS_GOLD_BUNDLE.playProductId,
          orderId: 'GPA.PASS-2222',
          purchaseToken: 'tok_pass_gold_1',
          acknowledged: false,
        },
        {
          productId: KUBO_PIGGY_BANK_BUNDLE.playProductId,
          orderId: 'GPA.PIGGY-3333',
          purchaseToken: 'tok_piggy_1',
          acknowledged: false,
        },
      ],
    });

    Object.defineProperty(globalThis, 'window', {
      value: {
        Capacitor: {
          Plugins: {
            KuboBilling: {
              purchaseProduct: vi.fn(),
              restorePurchases: restorePurchasesMock,
              finishPurchase: vi.fn().mockResolvedValue({ ok: true }),
            },
          },
        },
      },
      configurable: true,
    });

    const service = new BillingService();
    const restored = await service.restorePurchases([
      ...TL_STORE_BUNDLES,
      KUBO_PASS_GOLD_BUNDLE,
      KUBO_PIGGY_BANK_BUNDLE,
    ]);

    expect(restored.mode).toBe('google_play');
    expect(restored.restoredBundleIds).toEqual([starter.id]);
    expect(restored.unacknowledgedOneTime).toHaveLength(1);
    expect(restored.unacknowledgedOneTime[0].bundle.id).toBe(starter.id);
    expect(restored.unacknowledgedOneTime[0].receipt.purchaseToken).toBe('tok_unack_onetime');

    expect(restored.pendingConsumables.map((item) => item.bundle.id)).toEqual([
      KUBO_PASS_GOLD_BUNDLE.id,
      KUBO_PIGGY_BANK_BUNDLE.id,
    ]);
    expect(restored.pendingConsumables[0].receipt.playProductId).toBe('com.kuboclash.pass_gold');
    expect(restored.pendingConsumables[1].receipt.playProductId).toBe('com.kuboclash.piggy_bank');

    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => ({ verified: true }),
    });
    globalThis.fetch = fetchMock as unknown as typeof fetch;

    const verifyRes = await service.verifyReceiptWithServer(
      restored.unacknowledgedOneTime[0].receipt,
      'native_player',
      { restoreCheck: true }
    );
    expect(verifyRes.verified).toBe(true);
    const [, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(JSON.parse(String(init.body))).toMatchObject({
      playerId: 'native_player',
      restoreCheck: true,
    });
  });

  it('separates dev test AdMob unit ID from production AdMob unit ID and isTesting flag', () => {
    const devConfig = resolveAdMobRewardedConfig({
      DEV: true,
      PROD: false,
      VITE_ADMOB_REWARDED_ID: 'ca-app-pub-9999999999999999/1111111111',
    });
    expect(devConfig).toEqual({
      adId: TEST_ADMOB_REWARDED_UNIT_ID,
      isTesting: true,
    });
    expect(devConfig.adId).toBe('ca-app-pub-3940256099942544/5224354917');

    const prodFallback = resolveAdMobRewardedConfig({
      DEV: false,
      PROD: true,
    });
    expect(prodFallback).toEqual({
      adId: PROD_ADMOB_REWARDED_UNIT_ID,
      isTesting: false,
    });
    expect(prodFallback.adId).toBe('ca-app-pub-4891546606059045/7236670103');

    const prodOverride = resolveAdMobRewardedConfig({
      DEV: false,
      PROD: true,
      VITE_ADMOB_REWARDED_ID: 'ca-app-pub-1234567890123456/9876543210',
    });
    expect(prodOverride).toEqual({
      adId: 'ca-app-pub-1234567890123456/9876543210',
      isTesting: false,
    });
  });

  it('gates rewarded ad grants strictly on AdMob reward completion and denies dismiss/fail', async () => {
    vi.spyOn(Capacitor, 'isNativePlatform').mockReturnValue(true);
    Object.defineProperty(globalThis, 'window', {
      value: {},
      configurable: true,
    });

    admobMock.initialize.mockResolvedValue(undefined);
    admobMock.requestConsentInfo.mockResolvedValue({
      isConsentFormAvailable: false,
      status: 'NOT_REQUIRED',
    });
    admobMock.prepareRewardVideoAd.mockResolvedValue({ adUnitId: TEST_ADMOB_REWARDED_UNIT_ID });

    let rewardCallback: (() => void) | null = null;
    admobMock.addListener.mockImplementation((eventName: string, cb: () => void) => {
      if (eventName === RewardAdPluginEvents.Rewarded) {
        rewardCallback = cb;
      }
      return Promise.resolve({ remove: vi.fn().mockResolvedValue(undefined) });
    });

    const day = new Date('2026-12-03T12:00:00Z');

    // 1) User dismisses ad early without earning reward
    admobMock.showRewardVideoAd.mockResolvedValueOnce({ type: '', amount: 0 });
    const dismissed = await claimRewardedAd('daily_trophies', day);
    expect(dismissed.granted).toBe(false);
    expect(dismissed.mode).toBe('admob');
    expect(dismissed.trophiesAwarded).toBe(0);
    expect(getRemainingRewardedAds(day)).toBe(DAILY_REWARDED_AD_LIMIT);

    // 2) Ad fails to show / rejects
    admobMock.showRewardVideoAd.mockRejectedValueOnce(new Error('ad_closed_early'));
    const failed = await claimRewardedAd('daily_trophies', day);
    expect(failed.granted).toBe(false);
    expect(failed.mode).toBe('admob');
    expect(failed.trophiesAwarded).toBe(0);
    expect(getRemainingRewardedAds(day)).toBe(DAILY_REWARDED_AD_LIMIT);

    // 3) AdMob fires Rewarded event confirming completion
    admobMock.showRewardVideoAd.mockImplementationOnce(async () => {
      rewardCallback?.();
      return { type: 'reward', amount: 1 };
    });
    const completed = await claimRewardedAd('daily_trophies', day);
    expect(completed.granted).toBe(true);
    expect(completed.mode).toBe('admob');
    expect(completed.trophiesAwarded).toBe(10);
    expect(getRemainingRewardedAds(day)).toBe(DAILY_REWARDED_AD_LIMIT - 1);
  });
});
