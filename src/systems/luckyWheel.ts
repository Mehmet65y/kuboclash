import { AbilityType } from '../engine/types';
import { PlayerProfile } from './economy';
import { getTurkeyDateKey } from './rewardedAds';

export interface LuckyWheelState {
  lastFreeSpinDateKey: string | null;
  totalSpins: number;
}

export interface WheelWedge {
  id: string;
  label: string;
  color: string;
  trophies?: number;
  ability?: AbilityType;
  weight: number;
}

export const LUCKY_WHEEL_TROPHY_COST = 60;

export const WHEEL_WEDGES: readonly WheelWedge[] = [
  { id: 'w_30', label: '+30 Kupa', color: '#2563eb', trophies: 30, weight: 22 },
  { id: 'w_bomb', label: '+1 Bomba', color: '#ea580c', ability: 'bomb', weight: 14 },
  { id: 'w_50', label: '+50 Kupa', color: '#16a34a', trophies: 50, weight: 18 },
  { id: 'w_rot', label: '+1 Döndür', color: '#0284c7', ability: 'rotate', weight: 15 },
  { id: 'w_100', label: '+100 Kupa', color: '#ca8a04', trophies: 100, weight: 9 },
  { id: 'w_reroll', label: '+1 Yenile', color: '#0d9488', ability: 'reroll', weight: 11 },
  { id: 'w_hold', label: '+1 Yedek', color: '#4f46e5', ability: 'hold', weight: 8 },
  { id: 'w_200', label: '+200 Kupa', color: '#f59e0b', trophies: 200, weight: 3 },
];

export function createInitialLuckyWheelState(): LuckyWheelState {
  return {
    lastFreeSpinDateKey: null,
    totalSpins: 0,
  };
}

export function canFreeSpinWheel(
  state: LuckyWheelState | undefined,
  now = new Date()
): boolean {
  const today = getTurkeyDateKey(now);
  return state?.lastFreeSpinDateKey !== today;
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
    nextAbilities[wedge.ability] = (nextAbilities[wedge.ability] ?? 0) + 1;
  }

  return {
    wedge,
    wedgeIndex,
    nextProfile: {
      ...profile,
      trophies: baseTrophies + (wedge.trophies ?? 0),
      abilities: nextAbilities,
      luckyWheel: {
        lastFreeSpinDateKey:
          paymentMode === 'free' ? today : (profile.luckyWheel?.lastFreeSpinDateKey ?? null),
        totalSpins: (profile.luckyWheel?.totalSpins ?? 0) + 1,
      },
    },
  };
}
