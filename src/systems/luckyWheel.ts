import { AbilityType } from '../engine/types';
import { PlayerProfile } from './economy';
import { PotionId } from './potions';
import { getTurkeyDateKey } from './rewardedAds';

export interface LuckyWheelState {
  lastFreeSpinDateKey: string | null;
  totalSpins: number;
  maxSeenDateKey?: string;
  adSpinsToday?: number;
  lastAdSpinDateKey?: string | null;
}

export type WheelWedgeRarity = 'common' | 'rare' | 'epic' | 'legendary';
export type WheelWedgeIconKind =
  | 'trophies'
  | 'jackpot'
  | 'bomb'
  | 'rotate'
  | 'potion_20'
  | 'potion_50'
  | 'potion_score'
  | 'potion_charm';

export interface WheelWedge {
  id: string;
  label: string;
  color: string;
  trophies?: number;
  ability?: AbilityType;
  abilityAmount?: number;
  potion?: PotionId;
  rarity?: WheelWedgeRarity;
  iconKind: WheelWedgeIconKind;
  weight: number;
}

export const LUCKY_WHEEL_TROPHY_COST = 90;
export const MAX_DAILY_WHEEL_AD_SPINS = 1;

export const WHEEL_WEDGES: readonly WheelWedge[] = [
  {
    id: 'w_60',
    label: '+60 Kupa',
    color: '#2563eb',
    trophies: 60,
    rarity: 'common',
    iconKind: 'trophies',
    weight: 20,
  },
  {
    id: 'w_p20',
    label: '+%20 Kupa İksiri',
    color: '#0284c7',
    potion: 'trophy_boost_20',
    rarity: 'rare',
    iconKind: 'potion_20',
    weight: 16,
  },
  {
    id: 'w_bomb',
    label: '+2 Bomba',
    color: '#ea580c',
    ability: 'bomb',
    abilityAmount: 2,
    rarity: 'rare',
    iconKind: 'bomb',
    weight: 12,
  },
  {
    id: 'w_120',
    label: '+120 Kupa',
    color: '#16a34a',
    trophies: 120,
    rarity: 'rare',
    iconKind: 'trophies',
    weight: 11,
  },
  {
    id: 'w_pscore',
    label: '+%25 Skor İksiri',
    color: '#059669',
    potion: 'score_surge_25',
    rarity: 'epic',
    iconKind: 'potion_score',
    weight: 13,
  },
  {
    id: 'w_charm',
    label: 'Cephanelik İksiri',
    color: '#0ea5e9',
    potion: 'lucky_charm',
    rarity: 'epic',
    iconKind: 'potion_charm',
    weight: 12,
  },
  {
    id: 'w_p50',
    label: '+%50 Kupa İksiri',
    color: '#d97706',
    potion: 'trophy_boost_50',
    rarity: 'legendary',
    iconKind: 'potion_50',
    weight: 8,
  },
  {
    id: 'w_250',
    label: '+250 JACKPOT',
    color: '#eab308',
    trophies: 250,
    rarity: 'legendary',
    iconKind: 'jackpot',
    weight: 8,
  },
];

export interface WheelDropRate {
  wedge: WheelWedge;
  percentage: number;
}

export function getWheelDropRates(): WheelDropRate[] {
  const totalWeight = WHEEL_WEDGES.reduce((sum, w) => sum + w.weight, 0);
  return WHEEL_WEDGES.map((wedge) => ({
    wedge,
    percentage: totalWeight > 0 ? Math.round((wedge.weight / totalWeight) * 1000) / 10 : 0,
  }));
}

export function createInitialLuckyWheelState(): LuckyWheelState {
  return {
    lastFreeSpinDateKey: null,
    totalSpins: 0,
    adSpinsToday: 0,
    lastAdSpinDateKey: null,
  };
}

export function syncLuckyWheelState(
  state: LuckyWheelState | undefined,
  now = new Date()
): LuckyWheelState {
  const today = getTurkeyDateKey(now);
  const lastFree =
    typeof state?.lastFreeSpinDateKey === 'string' && state.lastFreeSpinDateKey.length > 0
      ? state.lastFreeSpinDateKey
      : null;
  const lastAd =
    typeof state?.lastAdSpinDateKey === 'string' && state.lastAdSpinDateKey.length > 0
      ? state.lastAdSpinDateKey
      : null;
  const prevMax = [state?.maxSeenDateKey, lastFree, lastAd]
    .filter((d): d is string => typeof d === 'string' && d.length > 0)
    .sort()
    .pop();
  const maxSeenDateKey = prevMax && prevMax > today ? prevMax : today;
  const adSpinsToday = lastAd === today ? Math.max(0, Math.floor(Number(state?.adSpinsToday) || 0)) : 0;
  return {
    lastFreeSpinDateKey: lastFree,
    totalSpins: Math.max(0, Math.floor(Number(state?.totalSpins) || 0)),
    maxSeenDateKey,
    adSpinsToday,
    lastAdSpinDateKey: lastAd,
  };
}

export function canFreeSpinWheel(
  state: LuckyWheelState | undefined,
  now = new Date()
): boolean {
  const today = getTurkeyDateKey(now);
  const maxSeen =
    [state?.maxSeenDateKey, state?.lastFreeSpinDateKey, state?.lastAdSpinDateKey]
      .filter((d): d is string => typeof d === 'string' && d.length > 0)
      .sort()
      .pop() ?? '';
  if (maxSeen && today < maxSeen) {
    return false;
  }
  return state?.lastFreeSpinDateKey !== today;
}

export function getRemainingWheelAdSpins(
  state: LuckyWheelState | undefined,
  now = new Date()
): number {
  const today = getTurkeyDateKey(now);
  const maxSeen =
    [state?.maxSeenDateKey, state?.lastFreeSpinDateKey, state?.lastAdSpinDateKey]
      .filter((d): d is string => typeof d === 'string' && d.length > 0)
      .sort()
      .pop() ?? '';
  if (maxSeen && today < maxSeen) {
    return 0;
  }
  const usedToday =
    state?.lastAdSpinDateKey === today
      ? Math.max(0, Math.floor(Number(state?.adSpinsToday) || 0))
      : 0;
  return Math.max(0, MAX_DAILY_WHEEL_AD_SPINS - usedToday);
}

export function canAdSpinWheel(
  state: LuckyWheelState | undefined,
  now = new Date()
): boolean {
  return getRemainingWheelAdSpins(state, now) > 0;
}

export function pickWeightedWedgeIndex(randomRoll = Math.random()): number {
  const total = WHEEL_WEDGES.reduce((s, w) => s + w.weight, 0);
  let roll = Math.max(0, Math.min(0.999999, randomRoll)) * total;
  for (let i = 0; i < WHEEL_WEDGES.length; i++) {
    roll -= WHEEL_WEDGES[i].weight;
    if (roll <= 0) return i;
  }
  return 0;
}

export function applyLuckyWheelSpin(
  profile: PlayerProfile,
  paymentMode: 'free' | 'ad' | 'trophies',
  now = new Date(),
  randomRoll = Math.random()
): { nextProfile: PlayerProfile; wedge: WheelWedge; wedgeIndex: number } | null {
  const today = getTurkeyDateKey(now);
  if (paymentMode === 'free' && !canFreeSpinWheel(profile.luckyWheel, now)) {
    return null;
  }
  if (paymentMode === 'ad' && !canAdSpinWheel(profile.luckyWheel, now)) {
    return null;
  }
  if (paymentMode === 'trophies' && profile.trophies < LUCKY_WHEEL_TROPHY_COST) {
    return null;
  }

  const wedgeIndex = pickWeightedWedgeIndex(randomRoll);
  const wedge = WHEEL_WEDGES[wedgeIndex];

  const baseTrophies =
    paymentMode === 'trophies'
      ? profile.trophies - LUCKY_WHEEL_TROPHY_COST
      : profile.trophies;

  const nextAbilities = { ...profile.abilities };
  if (wedge.ability) {
    nextAbilities[wedge.ability] = (nextAbilities[wedge.ability] ?? 0) + (wedge.abilityAmount ?? 1);
  }

  const nextPotions = { ...(profile.potions ?? {}) };
  if (wedge.potion) {
    nextPotions[wedge.potion] = (nextPotions[wedge.potion] ?? 0) + 1;
  }

  const syncedWheel = syncLuckyWheelState(profile.luckyWheel, now);

  return {
    wedge,
    wedgeIndex,
    nextProfile: {
      ...profile,
      trophies: baseTrophies + (wedge.trophies ?? 0),
      abilities: nextAbilities,
      potions: nextPotions,
      luckyWheel: {
        lastFreeSpinDateKey:
          paymentMode === 'free' ? today : syncedWheel.lastFreeSpinDateKey,
        totalSpins: syncedWheel.totalSpins + 1,
        maxSeenDateKey: syncedWheel.maxSeenDateKey,
        adSpinsToday:
          paymentMode === 'ad' ? (syncedWheel.adSpinsToday ?? 0) + 1 : syncedWheel.adSpinsToday ?? 0,
        lastAdSpinDateKey:
          paymentMode === 'ad' ? today : syncedWheel.lastAdSpinDateKey ?? null,
      },
    },
  };
}
