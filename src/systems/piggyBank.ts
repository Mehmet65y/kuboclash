import { PlayerProfile } from './economy';
import { StoreBundle } from './storeBundles';

export interface PiggyBankState {
  storedTrophies: number;
  capacity: number;
  brokenCount: number;
  lastFilledAt: number;
}

export const PIGGY_BANK_CAPACITY = 600;
export const PIGGY_BANK_MIN_BREAK = 250;

export const KUBO_PIGGY_BANK_BUNDLE: StoreBundle = {
  id: 'kubo_piggy_bank',
  playProductId: 'com.kuboclash.piggy_bank',
  name: 'Altın Kumbara Kırma',
  tagline: 'Biriken tüm kupalarını anında kasana aktar!',
  priceTRY: 29.99,
  originalPriceTRY: 59.99,
  badge: '2× Değer',
  accentGradient: 'linear-gradient(135deg, #f59e0b 0%, #b45309 100%)',
  oneTimeOnly: false,
  contents: {
    trophies: 0,
  },
  highlights: ['Biriken tüm kupaları al', 'Her maçta otomatik dolar', 'İstediğin an kır'],
};

export function createInitialPiggyBankState(): PiggyBankState {
  return {
    storedTrophies: 120,
    capacity: PIGGY_BANK_CAPACITY,
    brokenCount: 0,
    lastFilledAt: Date.now(),
  };
}

export function syncPiggyBankState(
  state: PiggyBankState | undefined
): PiggyBankState {
  if (!state) return createInitialPiggyBankState();
  const rawStored = Number.isFinite(state.storedTrophies) ? state.storedTrophies : 0;
  const rawBroken = Number.isFinite(state.brokenCount) ? state.brokenCount : 0;
  return {
    storedTrophies: Math.max(0, Math.min(PIGGY_BANK_CAPACITY, rawStored)),
    capacity: PIGGY_BANK_CAPACITY,
    brokenCount: Math.max(0, rawBroken),
    lastFilledAt: Number.isFinite(state.lastFilledAt) && state.lastFilledAt > 0 ? state.lastFilledAt : Date.now(),
  };
}

export function addPiggyBankTrophies(
  profile: PlayerProfile,
  earnedAmount: number
): { nextProfile: PlayerProfile; added: number; justFilled: boolean } {
  const current = syncPiggyBankState(profile.piggyBank);
  if (earnedAmount <= 0 || current.storedTrophies >= current.capacity) {
    return { nextProfile: profile, added: 0, justFilled: false };
  }
  const nextStored = Math.min(current.capacity, current.storedTrophies + earnedAmount);
  const added = nextStored - current.storedTrophies;
  const justFilled =
    current.storedTrophies < current.capacity && nextStored >= current.capacity;

  return {
    added,
    justFilled,
    nextProfile: {
      ...profile,
      piggyBank: {
        ...current,
        storedTrophies: nextStored,
        lastFilledAt: Date.now(),
      },
    },
  };
}

export function canBreakPiggyBank(state: PiggyBankState | undefined): boolean {
  const s = syncPiggyBankState(state);
  return s.storedTrophies >= PIGGY_BANK_MIN_BREAK;
}

export function breakPiggyBank(
  profile: PlayerProfile,
  options?: { forceMinimumPayout?: boolean }
): { nextProfile: PlayerProfile; payout: number } | null {
  const current = syncPiggyBankState(profile.piggyBank);
  const forceMin = Boolean(options?.forceMinimumPayout);
  if (!forceMin && current.storedTrophies < PIGGY_BANK_MIN_BREAK) return null;
  const payout = forceMin
    ? Math.max(PIGGY_BANK_MIN_BREAK, current.storedTrophies)
    : current.storedTrophies;
  return {
    payout,
    nextProfile: {
      ...profile,
      trophies: profile.trophies + payout,
      piggyBank: {
        storedTrophies: 0,
        capacity: PIGGY_BANK_CAPACITY,
        brokenCount: current.brokenCount + 1,
        lastFilledAt: Date.now(),
      },
    },
  };
}
