import { Capacitor } from '@capacitor/core';
import {
  AdMob,
  AdmobConsentStatus,
  MaxAdContentRating,
  RewardAdPluginEvents,
} from '@capacitor-community/admob';
import { AbilityType } from '../engine/types';

export type RewardedAdPlacement = 'daily_trophies' | 'free_ability' | 'classic_revive' | 'wheel_spin';

export interface RewardedAdConfig {
  placement: RewardedAdPlacement;
  title: string;
  subtitle: string;
  trophies?: number;
  randomAbility?: boolean;
}

export interface RewardedAdState {
  dateKey: string;
  watchedToday: number;
  dailyLimit: number;
  lastWatchedAt: number;
  maxSeenDateKey?: string;
}

export interface RewardedAdOutcome {
  granted: boolean;
  status?: 'granted' | 'limit_reached' | 'unavailable' | 'error';
  mode: 'admob' | 'sandbox';
  trophiesAwarded: number;
  abilityAwarded: AbilityType | null;
  remainingToday: number;
  message: string;
}

const STORAGE_KEY = 'kuboclash_rewarded_ads_v1';
const TR_OFFSET_MS = 3 * 60 * 60 * 1000;
export const DAILY_REWARDED_AD_LIMIT = 3;

/** Official Google AdMob Android Rewarded Test Unit ID (used in DEV builds) */
export const TEST_ADMOB_REWARDED_UNIT_ID = 'ca-app-pub-3940256099942544/5224354917';
/** Production AdMob Android Rewarded Unit ID fallback when VITE_ADMOB_REWARDED_ID is not set */
export const PROD_ADMOB_REWARDED_UNIT_ID = 'ca-app-pub-4891546606059045/7236670103';
/** @deprecated Use TEST_ADMOB_REWARDED_UNIT_ID or resolveAdMobRewardedConfig() */
export const DEFAULT_ADMOB_REWARDED_UNIT_ID = TEST_ADMOB_REWARDED_UNIT_ID;

export interface AdMobRewardedRuntimeConfig {
  adId: string;
  isTesting: boolean;
}

export interface AdMobEnvInput {
  DEV?: boolean | string;
  PROD?: boolean | string;
  VITE_ADMOB_REWARDED_ID?: string;
}

let adMobInitPromise: Promise<void> | null = null;
let rewardAdPreloaded = false;
let rewardAdPreloadPromise: Promise<boolean> | null = null;

function resolveAdMobEnv(envOverride?: AdMobEnvInput): AdMobEnvInput {
  const metaEnv = (import.meta as unknown as { env?: AdMobEnvInput }).env;
  return envOverride ?? metaEnv ?? {};
}

export function isLocalDevWebSandbox(envOverride?: AdMobEnvInput): boolean {
  if (Capacitor.isNativePlatform()) return false;
  const env = resolveAdMobEnv(envOverride);
  const isDev = env.DEV === true || env.DEV === 'true';
  const isProd = env.PROD === true || env.PROD === 'true';
  return isDev && !isProd;
}

/**
 * Resolves the AdMob rewarded unit ID and testing flag strictly by build environment:
 * - `DEV === true` (or non-PROD): Google official test unit ID with `isTesting: true`
 * - `PROD === true`: `VITE_ADMOB_REWARDED_ID` or production unit ID with `isTesting: false`
 */
export function resolveAdMobRewardedConfig(
  envOverride?: AdMobEnvInput
): AdMobRewardedRuntimeConfig {
  const env = resolveAdMobEnv(envOverride);
  const isProd = env.PROD === true || env.PROD === 'true';
  const isDev = env.DEV === true || env.DEV === 'true' || !isProd;
  if (isDev) {
    return {
      adId: TEST_ADMOB_REWARDED_UNIT_ID,
      isTesting: true,
    };
  }
  const rawProdId = env.VITE_ADMOB_REWARDED_ID?.trim() || '';
  // ADR-0004 / SEC-P1-10: Never allow placeholder or Google test publisher IDs in PROD builds
  const isInvalidProdId =
    !rawProdId ||
    rawProdId.includes('XXXX') ||
    rawProdId.includes('YYYY') ||
    rawProdId.includes('3940256099942544');
  const prodId = isInvalidProdId ? PROD_ADMOB_REWARDED_UNIT_ID : rawProdId;
  return {
    adId: prodId,
    isTesting: false,
  };
}

/**
 * Initializes Google Mobile Ads SDK and requests UMP GDPR consent when running on native Android/iOS.
 * Safe and no-op on web/test environments.
 */
export async function initializeAdMobAndConsent(): Promise<void> {
  if (typeof window === 'undefined' || !Capacitor.isNativePlatform()) return;
  if (adMobInitPromise) return adMobInitPromise;

  adMobInitPromise = (async () => {
    const { isTesting } = resolveAdMobRewardedConfig();

    try {
      await AdMob.initialize({
        initializeForTesting: isTesting,
        maxAdContentRating: MaxAdContentRating.General,
      });
    } catch {
      // Allow retry if initialization failed transiently
      adMobInitPromise = null;
      return;
    }

    try {
      const consentInfo = await AdMob.requestConsentInfo();
      if (consentInfo.isConsentFormAvailable && consentInfo.status === AdmobConsentStatus.REQUIRED) {
        await AdMob.showConsentForm();
      }
    } catch {
      // Non-blocking: offline or UMP unavailable must not block app startup
    }

    // Preload a rewarded video in the background so it opens immediately when tapped
    void preloadRewardedAd();
  })();

  return adMobInitPromise;
}

export async function preloadRewardedAd(): Promise<boolean> {
  if (typeof window === 'undefined' || !Capacitor.isNativePlatform()) return false;
  if (rewardAdPreloaded) return true;
  if (rewardAdPreloadPromise) return rewardAdPreloadPromise;

  rewardAdPreloadPromise = (async () => {
    try {
      const { adId, isTesting } = resolveAdMobRewardedConfig();
      await AdMob.prepareRewardVideoAd({
        adId,
        isTesting,
      });
      rewardAdPreloaded = true;
      return true;
    } catch {
      rewardAdPreloaded = false;
      return false;
    } finally {
      rewardAdPreloadPromise = null;
    }
  })();

  return rewardAdPreloadPromise;
}

/**
 * Re-opens the Google UMP GDPR consent / privacy preferences form for EU/UK users.
 */
export async function openAdPrivacyOptions(): Promise<'opened' | 'unavailable'> {
  if (typeof window === 'undefined' || !Capacitor.isNativePlatform()) {
    return 'unavailable';
  }
  try {
    await initializeAdMobAndConsent();
    await AdMob.showPrivacyOptionsForm();
    return 'opened';
  } catch {
    return 'unavailable';
  }
}

export const REWARDED_AD_OFFERS: Record<RewardedAdPlacement, RewardedAdConfig> = {
  daily_trophies: {
    placement: 'daily_trophies',
    title: 'İsteğe Bağlı Video Ödülü',
    subtitle: 'Kısa video izle, anında +10 Kupa kazan (zorunlu reklam yok)',
    trophies: 10,
  },
  free_ability: {
    placement: 'free_ability',
    title: 'Ücretsiz Yetenek Desteği',
    subtitle: 'Kısa video izle, +1 rastgele bölüm yeteneği kazan',
    randomAbility: true,
  },
  classic_revive: {
    placement: 'classic_revive',
    title: 'Altın Şok Kurtarma',
    subtitle: 'Merkez 4×4 alanı temizle ve Klasik serini sürdür',
  },
  wheel_spin: {
    placement: 'wheel_spin',
    title: 'Şans Çarkı Ekstra Çevirme',
    subtitle: 'Kısa video izle, Şans Çarkı için +1 çevirme hakkı kazan',
  },
};

const ABILITY_POOL: readonly AbilityType[] = ['rotate', 'reroll', 'bomb'];

export function getTurkeyDateKey(now = new Date()): string {
  const tr = new Date(now.getTime() + TR_OFFSET_MS);
  const y = tr.getUTCFullYear();
  const m = String(tr.getUTCMonth() + 1).padStart(2, '0');
  const d = String(tr.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function loadRewardedAdState(now = new Date()): RewardedAdState {
  const today = getTurkeyDateKey(now);
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return {
        dateKey: today,
        watchedToday: 0,
        dailyLimit: DAILY_REWARDED_AD_LIMIT,
        lastWatchedAt: 0,
        maxSeenDateKey: today,
      };
    }
    const parsed = JSON.parse(raw) as Partial<RewardedAdState>;
    const prevMax =
      [parsed.maxSeenDateKey, parsed.dateKey]
        .filter((d): d is string => typeof d === 'string' && d.length > 0)
        .sort()
        .pop() ?? '';

    // Monotonic clock guard: if device clock is turned backward, preserve highest seen day's count
    if (prevMax && today < prevMax) {
      return {
        dateKey: prevMax,
        watchedToday: Math.max(0, Number(parsed.watchedToday) || 0),
        dailyLimit: DAILY_REWARDED_AD_LIMIT,
        lastWatchedAt: Number(parsed.lastWatchedAt) || 0,
        maxSeenDateKey: prevMax,
      };
    }

    if (parsed.dateKey !== today && (!prevMax || today > prevMax)) {
      return {
        dateKey: today,
        watchedToday: 0,
        dailyLimit: DAILY_REWARDED_AD_LIMIT,
        lastWatchedAt: 0,
        maxSeenDateKey: today,
      };
    }

    const maxSeenDateKey = prevMax && prevMax > today ? prevMax : today;
    return {
      dateKey: today,
      watchedToday: Math.max(0, Number(parsed.watchedToday) || 0),
      dailyLimit: DAILY_REWARDED_AD_LIMIT,
      lastWatchedAt: Number(parsed.lastWatchedAt) || 0,
      maxSeenDateKey,
    };
  } catch {
    return {
      dateKey: today,
      watchedToday: 0,
      dailyLimit: DAILY_REWARDED_AD_LIMIT,
      lastWatchedAt: 0,
      maxSeenDateKey: today,
    };
  }
}

export function saveRewardedAdState(state: RewardedAdState): void {
  try {
    const maxSeenDateKey =
      state.maxSeenDateKey && state.maxSeenDateKey > state.dateKey
        ? state.maxSeenDateKey
        : state.dateKey;
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ ...state, maxSeenDateKey }));
  } catch {
    // Ignore storage errors
  }
}

function isNativeAdMobAvailable(): boolean {
  return typeof window !== 'undefined' && Capacitor.isNativePlatform();
}

export function getRemainingRewardedAds(now = new Date()): number {
  const state = loadRewardedAdState(now);
  return Math.max(0, state.dailyLimit - state.watchedToday);
}

export async function claimRewardedAd(
  placement: RewardedAdPlacement,
  now = new Date(),
  rngValue = Math.random(),
  envOverride?: AdMobEnvInput
): Promise<RewardedAdOutcome> {
  const state = loadRewardedAdState(now);
  const nativeAvailable = isNativeAdMobAvailable();

  if (!nativeAvailable && !isLocalDevWebSandbox(envOverride)) {
    return {
      granted: false,
      status: 'unavailable',
      mode: 'sandbox',
      trophiesAwarded: 0,
      abilityAwarded: null,
      remainingToday: Math.max(0, state.dailyLimit - state.watchedToday),
      message: 'Ödüllü video reklamları yalnızca mobil uygulamada kullanılabilir.',
    };
  }

  if (state.watchedToday >= state.dailyLimit) {
    return {
      granted: false,
      status: 'limit_reached',
      mode: nativeAvailable ? 'admob' : 'sandbox',
      trophiesAwarded: 0,
      abilityAwarded: null,
      remainingToday: 0,
      message: 'Bugünkü ödüllü video limitine ulaştın. Yarın tekrar deneyebilirsin!',
    };
  }

  let mode: 'admob' | 'sandbox' = 'sandbox';

  if (nativeAvailable) {
    mode = 'admob';
    let rewardHandle: { remove: () => Promise<void> } | null = null;
    try {
      await initializeAdMobAndConsent();
      const { adId, isTesting } = resolveAdMobRewardedConfig(envOverride);
      let earnedReward = false;
      rewardHandle = await AdMob.addListener(RewardAdPluginEvents.Rewarded, () => {
        earnedReward = true;
      });
      if (!rewardAdPreloaded) {
        await AdMob.prepareRewardVideoAd({
          adId,
          isTesting,
        });
      }
      rewardAdPreloaded = false;
      const rewardItem = await AdMob.showRewardVideoAd();
      void preloadRewardedAd();
      const rewardConfirmed = earnedReward || (Boolean(rewardItem) && Number(rewardItem.amount) > 0);
      if (!rewardConfirmed) {
        return {
          granted: false,
          status: 'error',
          mode: 'admob',
          trophiesAwarded: 0,
          abilityAwarded: null,
          remainingToday: state.dailyLimit - state.watchedToday,
          message: 'Video tamamlanmadan kapatıldı; ödül verilmedi.',
        };
      }
    } catch (err) {
      rewardAdPreloaded = false;
      const reason = err instanceof Error ? err.message : '';
      return {
        granted: false,
        status: 'error',
        mode: 'admob',
        trophiesAwarded: 0,
        abilityAwarded: null,
        remainingToday: state.dailyLimit - state.watchedToday,
        message: reason
          ? `Reklam şu an hazır değil (${reason}). Birazdan tekrar dene.`
          : 'Video yüklenemedi veya tamamlanmadan kapatıldı.',
      };
    } finally {
      if (rewardHandle) {
        void rewardHandle.remove().catch(() => {});
      }
    }
  }

  const offer = REWARDED_AD_OFFERS[placement];
  const trophiesAwarded = offer.trophies ?? 0;
  const abilityAwarded: AbilityType | null = offer.randomAbility
    ? ABILITY_POOL[Math.min(ABILITY_POOL.length - 1, Math.floor(Math.max(0, Math.min(0.999, rngValue)) * ABILITY_POOL.length))]
    : null;

  const today = getTurkeyDateKey(now);
  const prevMax = state.maxSeenDateKey ?? state.dateKey;
  const maxSeenDateKey = today > prevMax ? today : prevMax;
  const nextState: RewardedAdState = {
    dateKey: maxSeenDateKey,
    watchedToday: state.watchedToday + 1,
    dailyLimit: state.dailyLimit,
    lastWatchedAt: now.getTime(),
    maxSeenDateKey,
  };
  saveRewardedAdState(nextState);

  const remainingToday = Math.max(0, nextState.dailyLimit - nextState.watchedToday);
  const message =
    placement === 'classic_revive'
      ? 'Altın Şok Kurtarma hakkı açıldı!'
      : trophiesAwarded > 0
        ? `Video ödülü: +${trophiesAwarded} Kupa hesabına eklendi!`
        : `Video ödülü: +1 bölüm yeteneği hesabına eklendi!`;

  return {
    granted: true,
    status: 'granted',
    mode,
    trophiesAwarded,
    abilityAwarded,
    remainingToday,
    message,
  };
}
