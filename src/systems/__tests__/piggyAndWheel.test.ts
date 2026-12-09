import { describe, expect, it } from 'vitest';
import { createDefaultProfile } from '../economy';
import {
  addPiggyBankTrophies,
  breakPiggyBank,
  canBreakPiggyBank,
  KUBO_PIGGY_BANK_BUNDLE,
  PIGGY_BANK_CAPACITY,
  syncPiggyBankState,
} from '../piggyBank';
import {
  applyLuckyWheelSpin,
  canFreeSpinWheel,
  LUCKY_WHEEL_TROPHY_COST,
  WHEEL_WEDGES,
} from '../luckyWheel';

describe('Kubo Kumbara (Piggy Bank) & Şans Çarkı (Lucky Wheel)', () => {
  it('fills piggy bank up to cap and pays out stored trophies on break', () => {
    const profile = createDefaultProfile();
    expect(canBreakPiggyBank(profile.piggyBank)).toBe(false);

    const filled = addPiggyBankTrophies(profile, 200);
    expect(filled.added).toBe(200);
    expect(canBreakPiggyBank(filled.nextProfile.piggyBank)).toBe(true);

    const overfill = addPiggyBankTrophies(filled.nextProfile, 5000);
    expect(overfill.nextProfile.piggyBank?.storedTrophies).toBe(PIGGY_BANK_CAPACITY);
    expect(overfill.justFilled).toBe(true);

    const broken = breakPiggyBank(overfill.nextProfile);
    expect(broken).not.toBeNull();
    expect(broken?.payout).toBe(PIGGY_BANK_CAPACITY);
    expect(broken?.nextProfile.piggyBank?.storedTrophies).toBe(0);
    expect(broken?.nextProfile.trophies).toBe(profile.trophies + PIGGY_BANK_CAPACITY);
    expect(KUBO_PIGGY_BANK_BUNDLE.playProductId).toBe('com.kuboclash.piggy_bank');
  });

  it('allows 1 free spin per Turkey day and supports trophy spins', () => {
    const day1 = new Date('2026-12-06T12:00:00Z');
    const day2 = new Date('2026-12-07T12:00:00Z');
    const profile = createDefaultProfile();
    profile.trophies = 200;

    expect(canFreeSpinWheel(profile.luckyWheel, day1)).toBe(true);
    const freeSpin = applyLuckyWheelSpin(profile, 'free', day1, 0.1);
    expect(freeSpin).not.toBeNull();
    expect(WHEEL_WEDGES.length).toBe(8);
    expect(canFreeSpinWheel(freeSpin!.nextProfile.luckyWheel, day1)).toBe(false);

    // Second free spin same day is blocked
    expect(applyLuckyWheelSpin(freeSpin!.nextProfile, 'free', day1, 0.1)).toBeNull();

    // Trophy spin works
    const trophySpin = applyLuckyWheelSpin(freeSpin!.nextProfile, 'trophies', day1, 0.5);
    expect(trophySpin).not.toBeNull();
    expect(trophySpin!.nextProfile.trophies).toBe(
      freeSpin!.nextProfile.trophies - LUCKY_WHEEL_TROPHY_COST + (trophySpin!.wedge.trophies ?? 0)
    );

    // Next day resets free spin
    expect(canFreeSpinWheel(trophySpin!.nextProfile.luckyWheel, day2)).toBe(true);
  });

  it('sanitizes NaN or non-finite storedTrophies in syncPiggyBankState', () => {
    const synced = syncPiggyBankState({
      storedTrophies: Number.NaN,
      capacity: 600,
      brokenCount: Number.NaN,
      lastFilledAt: 0,
    });
    expect(synced.storedTrophies).toBe(0);
    expect(synced.brokenCount).toBe(0);
    expect(synced.lastFilledAt).toBeGreaterThan(0);
  });
});
