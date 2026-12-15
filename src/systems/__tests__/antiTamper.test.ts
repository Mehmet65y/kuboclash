import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { Capacitor } from '@capacitor/core';
import { BillingService } from '../billing';
import { createDefaultProfile } from '../economy';
import {
  getLeaderboardSessionToken,
  submitLeaderboardScoreWithSession,
} from '../leaderboard';
import {
  applyLuckyWheelSpin,
  canFreeSpinWheel,
  LuckyWheelState,
  syncLuckyWheelState,
} from '../luckyWheel';
import {
  activatePotion,
  getActivePotionBuffs,
  getPotionById,
  getPotionRemainingMs,
  syncPotionsState,
} from '../potions';
import {
  claimRewardedAd,
  DAILY_REWARDED_AD_LIMIT,
  getRemainingRewardedAds,
  getTurkeyDateKey,
  isLocalDevWebSandbox,
  loadRewardedAdState,
} from '../rewardedAds';
import {
  clearCachedSessionToken,
  DEVICE_SECRET_STORAGE_KEY,
  getOrCreateDeviceSecret,
  resetSessionClientStateForTests,
} from '../sessionClient';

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

describe('Phase 1B Client Session Binding & Anti-Tamper Clock/Ad Guards', () => {
  const originalFetch = globalThis.fetch;
  const originalStorageDescriptor = Object.getOwnPropertyDescriptor(globalThis, 'localStorage');
  const originalCryptoDescriptor = Object.getOwnPropertyDescriptor(globalThis, 'crypto');

  beforeEach(() => {
    resetSessionClientStateForTests();
    Object.defineProperty(globalThis, 'localStorage', {
      value: new MemoryStorage(),
      configurable: true,
    });
  });

  afterEach(() => {
    vi.restoreAllMocks();
    globalThis.fetch = originalFetch;
    if (originalStorageDescriptor) {
      Object.defineProperty(globalThis, 'localStorage', originalStorageDescriptor);
    }
    if (originalCryptoDescriptor) {
      Object.defineProperty(globalThis, 'crypto', originalCryptoDescriptor);
    }
  });

  describe('Monotonic clock guards on Rewarded Ads & Lucky Wheel', () => {
    it('does not reset daily ad limit when device clock is turned backward', async () => {
      const day2 = new Date('2026-12-10T12:00:00Z');
      const day1Back = new Date('2026-12-09T12:00:00Z');
      const day3Forward = new Date('2026-12-11T12:00:00Z');

      for (let i = 0; i < DAILY_REWARDED_AD_LIMIT; i++) {
        const res = await claimRewardedAd('daily_trophies', day2, 0.5, { DEV: true, PROD: false });
        expect(res.granted).toBe(true);
      }
      expect(getRemainingRewardedAds(day2)).toBe(0);
      expect(loadRewardedAdState(day2).maxSeenDateKey).toBe(getTurkeyDateKey(day2));

      // Turn clock back to day1Back: daily count must remain exhausted
      expect(getRemainingRewardedAds(day1Back)).toBe(0);
      const tamperedAttempt = await claimRewardedAd('daily_trophies', day1Back, 0.5, {
        DEV: true,
        PROD: false,
      });
      expect(tamperedAttempt.granted).toBe(false);
      expect(tamperedAttempt.remainingToday).toBe(0);

      // Returning to day2 also stays exhausted
      expect(getRemainingRewardedAds(day2)).toBe(0);

      // Advancing to genuine next day resets cleanly
      expect(getRemainingRewardedAds(day3Forward)).toBe(DAILY_REWARDED_AD_LIMIT);
      const nextDayGrant = await claimRewardedAd('daily_trophies', day3Forward, 0.5, {
        DEV: true,
        PROD: false,
      });
      expect(nextDayGrant.granted).toBe(true);
      expect(loadRewardedAdState(day3Forward).maxSeenDateKey).toBe(getTurkeyDateKey(day3Forward));
    });

    it('preserves partial daily ad count across backward clock tamper', async () => {
      const day2 = new Date('2026-12-10T12:00:00Z');
      const day1Back = new Date('2026-12-08T12:00:00Z');

      await claimRewardedAd('daily_trophies', day2, 0.5, { DEV: true, PROD: false });
      await claimRewardedAd('daily_trophies', day2, 0.5, { DEV: true, PROD: false });
      expect(getRemainingRewardedAds(day2)).toBe(DAILY_REWARDED_AD_LIMIT - 2);

      // Turning clock backward keeps watchedToday = 2 (does not reset to 0)
      expect(getRemainingRewardedAds(day1Back)).toBe(DAILY_REWARDED_AD_LIMIT - 2);
      const third = await claimRewardedAd('daily_trophies', day1Back, 0.5, {
        DEV: true,
        PROD: false,
      });
      expect(third.granted).toBe(true);
      expect(third.remainingToday).toBe(0);

      // Returning to day2 still has 0 remaining
      expect(getRemainingRewardedAds(day2)).toBe(0);
    });

    it('blocks backward clock tampering for Lucky Wheel free spin and preserves backward compatibility', () => {
      const day2 = new Date('2026-12-10T12:00:00Z');
      const day1Back = new Date('2026-12-09T12:00:00Z');
      const day3Forward = new Date('2026-12-11T12:00:00Z');

      const profile = createDefaultProfile();
      const spun = applyLuckyWheelSpin(profile, 'free', day2, 0.1);
      expect(spun).not.toBeNull();
      expect(spun!.nextProfile.luckyWheel?.lastFreeSpinDateKey).toBe(getTurkeyDateKey(day2));
      expect(spun!.nextProfile.luckyWheel?.maxSeenDateKey).toBe(getTurkeyDateKey(day2));

      // Clock turned backward to day1Back: free spin blocked
      expect(canFreeSpinWheel(spun!.nextProfile.luckyWheel, day1Back)).toBe(false);
      expect(applyLuckyWheelSpin(spun!.nextProfile, 'free', day1Back, 0.1)).toBeNull();

      // Legacy saved profile without maxSeenDateKey is also protected against backward clock
      const legacyState: LuckyWheelState = {
        lastFreeSpinDateKey: getTurkeyDateKey(day2),
        totalSpins: 4,
      };
      expect(canFreeSpinWheel(legacyState, day1Back)).toBe(false);
      const syncedLegacy = syncLuckyWheelState(legacyState, day1Back);
      expect(syncedLegacy.maxSeenDateKey).toBe(getTurkeyDateKey(day2));

      // Genuine forward day unlocks free spin and advances maxSeenDateKey
      expect(canFreeSpinWheel(spun!.nextProfile.luckyWheel, day3Forward)).toBe(true);
      const forwardSpin = applyLuckyWheelSpin(spun!.nextProfile, 'free', day3Forward, 0.1);
      expect(forwardSpin).not.toBeNull();
      expect(forwardSpin!.nextProfile.luckyWheel?.maxSeenDateKey).toBe(
        getTurkeyDateKey(day3Forward)
      );
    });
  });

  describe('Potion duration clamping against backward clock manipulation', () => {
    it('clamps remaining potion duration to potion.durationMs when clock is set backward', () => {
      const t0 = 1_700_000_000_000;
      const potion = getPotionById('trophy_boost_20');
      expect(potion.durationMs).toBe(30 * 60_000);

      const base = {
        ...createDefaultProfile(),
        potions: { trophy_boost_20: 1 },
      };
      const activated = activatePotion(base, 'trophy_boost_20', t0);
      expect(activated).not.toBeNull();

      // Turn clock backward by 6 hours
      const sixHoursBack = t0 - 6 * 60 * 60_000;
      const clampedRemaining = getPotionRemainingMs(
        activated!.nextProfile,
        'trophy_boost_20',
        sixHoursBack
      );
      expect(clampedRemaining).toBe(potion.durationMs);

      const activeBuffs = getActivePotionBuffs(activated!.nextProfile, sixHoursBack);
      expect(activeBuffs).toHaveLength(1);
      expect(activeBuffs[0].remainingMs).toBe(potion.durationMs);
      expect(activeBuffs[0].expiresAt).toBe(sixHoursBack + potion.durationMs);

      // syncPotionsState clamps stored expiresAt so staying on backward clock cannot extend buff
      const synced = syncPotionsState(activated!.nextProfile, sixHoursBack);
      expect(synced.activePotionBuffs?.trophy_boost_20).toBe(sixHoursBack + potion.durationMs);

      // 31 minutes after sixHoursBack, the synced buff expires properly
      expect(getActivePotionBuffs(synced, sixHoursBack + 31 * 60_000)).toHaveLength(0);
    });
  });

  describe('Production web rewarded ad sandbox restriction', () => {
    it('refuses sandbox rewarded ad grants in production web without native AdMob plugin', async () => {
      vi.spyOn(Capacitor, 'isNativePlatform').mockReturnValue(false);
      const prodEnv = { DEV: false, PROD: true };
      expect(isLocalDevWebSandbox(prodEnv)).toBe(false);

      const day = new Date('2026-12-12T12:00:00Z');
      const outcome = await claimRewardedAd('daily_trophies', day, 0.5, prodEnv);

      expect(outcome.granted).toBe(false);
      expect(outcome.status).toBe('unavailable');
      expect(outcome.trophiesAwarded).toBe(0);
      expect(outcome.abilityAwarded).toBeNull();
      expect(getRemainingRewardedAds(day)).toBe(DAILY_REWARDED_AD_LIMIT);
    });
  });

  describe('Device secret persistence and shared X-Kubo-Session binding', () => {
    it('persists a >= 24-char secret in localStorage and falls back in memory if localStorage fails', () => {
      const secret1 = getOrCreateDeviceSecret();
      expect(secret1.length).toBeGreaterThanOrEqual(24);
      expect(localStorage.getItem(DEVICE_SECRET_STORAGE_KEY)).toBe(secret1);
      expect(getOrCreateDeviceSecret()).toBe(secret1);

      // Fallback when localStorage throws & crypto is absent
      resetSessionClientStateForTests();
      Object.defineProperty(globalThis, 'localStorage', {
        get() {
          throw new Error('Storage disabled');
        },
        configurable: true,
      });
      Object.defineProperty(globalThis, 'crypto', {
        value: undefined,
        configurable: true,
      });

      const memSecret1 = getOrCreateDeviceSecret();
      const memSecret2 = getOrCreateDeviceSecret();
      expect(memSecret1.length).toBeGreaterThanOrEqual(24);
      expect(memSecret1).toBe(memSecret2);
    });

    it('sends deviceSecret in POST /api/session and shares X-Kubo-Session token between billing.ts and leaderboard.ts', async () => {
      vi.spyOn(Capacitor, 'isNativePlatform').mockReturnValue(true);
      const expectedSecret = getOrCreateDeviceSecret();

      const sessionPayloads: Array<{ playerId?: string; deviceSecret?: string }> = [];
      const fetchMock = vi.fn(async (url: string, init?: RequestInit) => {
        if (url.endsWith('/api/session')) {
          const parsed = JSON.parse(String(init?.body ?? '{}')) as {
            playerId?: string;
            deviceSecret?: string;
          };
          sessionPayloads.push(parsed);
          return {
            ok: true,
            status: 200,
            json: async () => ({ ok: true, token: 'shared_tok_v1_abc' }),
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
        if (url.endsWith('/api/billing/verify')) {
          return {
            ok: true,
            status: 200,
            json: async () => ({ verified: true }),
          };
        }
        if (url.endsWith('/api/leaderboard/submit')) {
          return {
            ok: true,
            status: 200,
            json: async () => ({ ok: true, weeklyRank: 1, globalRank: 1 }),
          };
        }
        return { ok: false, status: 404, json: async () => ({}) };
      });
      globalThis.fetch = fetchMock as unknown as typeof fetch;

      clearCachedSessionToken();
      const billingService = new BillingService({ DEV: false, PROD: true, VITE_API_URL: 'https://api.kuboclash.app' });

      // Option A flow preserved: 401 -> /api/session (with deviceSecret) -> retry with X-Kubo-Session
      const verifyRes = await billingService.verifyReceiptWithServer(
        {
          orderId: 'GPA.SHARED-1',
          bundleId: 'pack_trophies_small',
          playProductId: 'com.kuboclash.pack_trophies_small',
          purchaseToken: 'tok_shared_1',
          purchasedAt: Date.now(),
          mode: 'google_play',
        },
        'KC-SHARED1'
      );
      expect(verifyRes.verified).toBe(true);
      expect(sessionPayloads).toHaveLength(1);
      expect(sessionPayloads[0]).toEqual({
        playerId: 'KC-SHARED1',
        deviceSecret: expectedSecret,
      });

      // Leaderboard reuses the cached X-Kubo-Session token without re-calling /api/session
      const lbToken = await getLeaderboardSessionToken('KC-SHARED1', 'https://api.kuboclash.app');
      expect(lbToken).toBe('shared_tok_v1_abc');
      expect(sessionPayloads).toHaveLength(1);

      const submitRes = await submitLeaderboardScoreWithSession({
        apiBase: 'https://api.kuboclash.app',
        profile: { id: 'KC-SHARED1', username: 'Test', country: 'TR' },
        score: 2400,
      });
      expect(submitRes.ok).toBe(true);
      expect(sessionPayloads).toHaveLength(1);

      const submitCall = fetchMock.mock.calls.find(([u]) =>
        String(u).endsWith('/api/leaderboard/submit')
      ) as [string, RequestInit];
      expect((submitCall[1].headers as Record<string, string>)['X-Kubo-Session']).toBe(
        'shared_tok_v1_abc'
      );
    });
  });
});
