import fs from 'node:fs';
import path from 'node:path';
import { beforeEach, describe, expect, it } from 'vitest';
import { BillingService, loadStoredReceipts } from '../billing';
import {
  claimRewardedAd,
  DAILY_REWARDED_AD_LIMIT,
  getRemainingRewardedAds,
  getTurkeyDateKey,
} from '../rewardedAds';
import { THEME_VFX_PROFILES } from '../../design/tokens';
import { SKIN_PLACEMENT_SFX } from '../../render/audio';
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
  beforeEach(() => {
    Object.defineProperty(globalThis, 'localStorage', {
      value: new MemoryStorage(),
      configurable: true,
    });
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
    expect(getBundleSavingsPct(starter)).toBe(50);
    expect(getBundleSavingsTRY(starter)).toBe(40);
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
        const filePath = path.join(publicDir, bundle.artworkUrl.replace(/^\//, ''));
        expect(fs.existsSync(filePath)).toBe(true);
      }
      for (const tId of bundle.contents.themes ?? []) {
        expect(GAME_THEMES.some((t) => t.id === tId)).toBe(true);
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
});
