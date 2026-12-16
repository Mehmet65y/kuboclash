import { describe, expect, it } from 'vitest';
import {
  appendProcessedPurchaseToken,
  createDefaultProfile,
  hasProcessedPurchaseToken,
} from '../economy';
import {
  claimDailyAllQuestsChest,
  claimDailyQuestReward,
  claimLoginStreakReward,
  getQuestsForDay,
  getTodayDayKey,
  recordDailyGameplayEvent,
} from '../dailyQuests';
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
  canAdSpinWheel,
  canFreeSpinWheel,
  getRemainingWheelAdSpins,
  getWheelDropRates,
  LUCKY_WHEEL_TROPHY_COST,
  MAX_DAILY_WHEEL_AD_SPINS,
  pickWeightedWedgeIndex,
  WHEEL_WEDGES,
} from '../luckyWheel';
import { createRng } from '../../engine/rng';
import {
  activatePotion,
  formatRemainingBuff,
  getActivePotionBuffs,
  getActiveScoreMultiplier,
  getActiveTrophyMultiplier,
  getPotionById,
  getPotionCount,
  getTotalPotionCount,
  POTION_CATALOG,
} from '../potions';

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

  it('grants potions, +2 bomb, and jackpot trophies from the upgraded 8-wedge royal wheel', () => {
    const day = new Date('2026-12-08T12:00:00Z');
    const profile = createDefaultProfile();
    profile.trophies = 500;

    const rates = getWheelDropRates();
    expect(rates).toHaveLength(8);
    const totalPct = rates.reduce((sum, r) => sum + r.percentage, 0);
    expect(totalPct).toBeCloseTo(100, 5);

    // Weight table: 20 (w_60), 16 (w_p20), 12 (w_bomb), 11 (w_120), 13 (w_pscore), 12 (w_charm), 8 (w_p50), 8 (w_250)
    // Roll 0.25 * 100 = 25 -> lands in w_p20 (20..36)
    const potionSpin = applyLuckyWheelSpin(profile, 'trophies', day, 0.25);
    expect(potionSpin).not.toBeNull();
    expect(potionSpin!.wedge.id).toBe('w_p20');
    expect(getPotionCount(potionSpin!.nextProfile, 'trophy_boost_20')).toBe(1);

    // Roll 0.40 * 100 = 40 -> lands in w_bomb (36..48)
    const bombSpin = applyLuckyWheelSpin(potionSpin!.nextProfile, 'trophies', day, 0.4);
    expect(bombSpin).not.toBeNull();
    expect(bombSpin!.wedge.id).toBe('w_bomb');
    expect(bombSpin!.nextProfile.abilities.bomb).toBe(profile.abilities.bomb + 2);

    // Roll 0.95 * 100 = 95 -> lands in w_250 (92..100)
    const jackpotSpin = applyLuckyWheelSpin(bombSpin!.nextProfile, 'trophies', day, 0.95);
    expect(jackpotSpin).not.toBeNull();
    expect(jackpotSpin!.wedge.id).toBe('w_250');
    expect(jackpotSpin!.nextProfile.trophies).toBe(
      bombSpin!.nextProfile.trophies - LUCKY_WHEEL_TROPHY_COST + 250
    );
  });

  it('activates timed potion buffs, instant lucky_charm, and computes multipliers', () => {
    expect(POTION_CATALOG).toHaveLength(4);
    expect(getPotionById('trophy_boost_50').trophyMultiplier).toBe(1.5);

    const now = 1_700_000_000_000;
    const base = createDefaultProfile();
    expect(activatePotion(base, 'trophy_boost_20', now)).toBeNull();

    const stocked = {
      ...base,
      potions: {
        trophy_boost_20: 1,
        trophy_boost_50: 1,
        score_surge_25: 1,
        lucky_charm: 1,
      },
    };
    expect(getTotalPotionCount(stocked)).toBe(4);

    // Activate +20% trophy potion (30 min)
    const step1 = activatePotion(stocked, 'trophy_boost_20', now);
    expect(step1).not.toBeNull();
    expect(getPotionCount(step1!.nextProfile, 'trophy_boost_20')).toBe(0);
    expect(getActiveTrophyMultiplier(step1!.nextProfile, now + 1000)).toBe(1.2);
    expect(getActiveScoreMultiplier(step1!.nextProfile, now + 1000)).toBe(1);

    // Activate +50% trophy potion (20 min) -> highest trophy multiplier (1.5) wins
    const step2 = activatePotion(step1!.nextProfile, 'trophy_boost_50', now);
    expect(step2).not.toBeNull();
    expect(getActiveTrophyMultiplier(step2!.nextProfile, now + 5 * 60_000)).toBe(1.5);

    // After 21 minutes, +50% expired, +20% (30 min) still active
    expect(getActiveTrophyMultiplier(step2!.nextProfile, now + 21 * 60_000)).toBe(1.2);

    // After 31 minutes, all expired
    expect(getActiveTrophyMultiplier(step2!.nextProfile, now + 31 * 60_000)).toBe(1);
    expect(getActivePotionBuffs(step2!.nextProfile, now + 31 * 60_000)).toHaveLength(0);

    // Activate +25% score potion (30 min)
    const step3 = activatePotion(step2!.nextProfile, 'score_surge_25', now);
    expect(step3).not.toBeNull();
    expect(getActiveScoreMultiplier(step3!.nextProfile, now + 1000)).toBe(1.25);

    // Activate lucky_charm -> instant +1 bomb, +1 rotate, +1 reroll
    const step4 = activatePotion(step3!.nextProfile, 'lucky_charm', now);
    expect(step4).not.toBeNull();
    expect(step4!.nextProfile.abilities.bomb).toBe(base.abilities.bomb + 1);
    expect(step4!.nextProfile.abilities.rotate).toBe(base.abilities.rotate + 1);
    expect(step4!.nextProfile.abilities.reroll).toBe(base.abilities.reroll + 1);
    expect(getTotalPotionCount(step4!.nextProfile)).toBe(0);

    // Remaining buff formatting
    expect(formatRemainingBuff((29 * 60 + 15) * 1000)).toBe('29dk 15sn');
    expect(formatRemainingBuff(45 * 1000)).toBe('45sn');
    expect(formatRemainingBuff(0)).toBe('0sn');
  });

  it('deduplicates KUBO_PIGGY_BANK_BUNDLE delivery via processedPurchaseTokens and caps at 100 tokens', () => {
    const base = addPiggyBankTrophies(createDefaultProfile(), 350).nextProfile;
    const token = 'gp_piggy_token_abc123';

    expect(hasProcessedPurchaseToken(base, token)).toBe(false);
    expect(hasProcessedPurchaseToken(base, '')).toBe(false);

    // First delivery breaks piggy bank and records token
    const broken = breakPiggyBank(base);
    expect(broken).not.toBeNull();
    expect(broken!.payout).toBeGreaterThanOrEqual(350);
    const delivered = appendProcessedPurchaseToken(broken!.nextProfile, token);
    expect(delivered.trophies).toBe(base.trophies + broken!.payout);
    expect(delivered.piggyBank?.storedTrophies).toBe(0);
    expect(hasProcessedPurchaseToken(delivered, token)).toBe(true);

    // Duplicate delivery with same token is blocked
    const refilled = addPiggyBankTrophies(delivered, 200).nextProfile;
    expect(hasProcessedPurchaseToken(refilled, token)).toBe(true);
    const maybeDuplicate = hasProcessedPurchaseToken(refilled, token) ? refilled : breakPiggyBank(refilled)!.nextProfile;
    expect(maybeDuplicate.trophies).toBe(delivered.trophies);
    expect(maybeDuplicate.piggyBank?.storedTrophies).toBe(200);

    // Token list caps at 100 entries, keeping the most recent tokens
    let capped = delivered;
    for (let i = 0; i < 120; i++) {
      capped = appendProcessedPurchaseToken(capped, `tok_${i}`);
    }
    expect(capped.processedPurchaseTokens?.length).toBe(100);
    expect(hasProcessedPurchaseToken(capped, token)).toBe(false);
    expect(hasProcessedPurchaseToken(capped, 'tok_119')).toBe(true);
  });

  it('blocks backward clock tampering for daily login streak and daily quest chest', () => {
    const day2 = new Date('2026-12-10T12:00:00Z');
    const day1Past = new Date('2026-12-09T12:00:00Z');

    let profile = createDefaultProfile();
    const claimDay2 = claimLoginStreakReward(profile, day2);
    expect(claimDay2).not.toBeNull();
    profile = claimDay2!.nextProfile;

    // Complete all quests and claim the daily chest on day2
    const quests = getQuestsForDay(getTodayDayKey(day2));
    profile = recordDailyGameplayEvent(
      profile,
      { mode: 'classic', score: 2500, linesCleared: 15, maxStreak: 5 },
      day2
    ).nextProfile;
    profile = recordDailyGameplayEvent(
      profile,
      { mode: 'vs', score: 1200, linesCleared: 4, maxStreak: 2, won: true },
      day2
    ).nextProfile;
    profile = recordDailyGameplayEvent(
      profile,
      { mode: 'vs', score: 1200, linesCleared: 4, maxStreak: 2, won: true },
      day2
    ).nextProfile;
    profile = recordDailyGameplayEvent(
      profile,
      { mode: 'adventure', score: 800, linesCleared: 5, maxStreak: 3, won: true },
      day2
    ).nextProfile;

    for (const q of quests) {
      const res = claimDailyQuestReward(profile, q.id, day2);
      expect(res).not.toBeNull();
      profile = res!.nextProfile;
    }
    const chestRes = claimDailyAllQuestsChest(profile, day2);
    expect(chestRes).not.toBeNull();
    profile = chestRes!.nextProfile;

    // Tamper clock backwards to day1Past: cannot re-claim streak or re-trigger daily chest
    expect(claimLoginStreakReward(profile, day1Past)).toBeNull();
    expect(claimDailyAllQuestsChest(profile, day1Past)).toBeNull();
    expect(claimDailyQuestReward(profile, quests[0].id, day1Past)).toBeNull();
  });

  it('caps Lucky Wheel rewarded ad spins to 1/day, resets next day, and stays backward-compatible with v1 profiles', () => {
    const day1 = new Date('2026-12-10T12:00:00Z');
    const day2 = new Date('2026-12-11T12:00:00Z');
    const day0Past = new Date('2026-12-09T12:00:00Z');

    // Legacy v1 profile without adSpinsToday / lastAdSpinDateKey fields
    const legacyProfile = {
      ...createDefaultProfile(),
      luckyWheel: {
        lastFreeSpinDateKey: null,
        totalSpins: 3,
      },
    };
    expect(MAX_DAILY_WHEEL_AD_SPINS).toBe(1);
    expect(canAdSpinWheel(legacyProfile.luckyWheel, day1)).toBe(true);
    expect(getRemainingWheelAdSpins(legacyProfile.luckyWheel, day1)).toBe(1);

    const ad1 = applyLuckyWheelSpin(legacyProfile, 'ad', day1, 0.25);
    expect(ad1).not.toBeNull();
    expect(canAdSpinWheel(ad1!.nextProfile.luckyWheel, day1)).toBe(false);
    expect(getRemainingWheelAdSpins(ad1!.nextProfile.luckyWheel, day1)).toBe(0);

    // 2nd ad spin on the same day is blocked
    expect(applyLuckyWheelSpin(ad1!.nextProfile, 'ad', day1, 0.25)).toBeNull();

    // Clock rollback to day0Past is also blocked
    expect(canAdSpinWheel(ad1!.nextProfile.luckyWheel, day0Past)).toBe(false);
    expect(applyLuckyWheelSpin(ad1!.nextProfile, 'ad', day0Past, 0.25)).toBeNull();

    // Next day resets to 1 ad spin
    expect(canAdSpinWheel(ad1!.nextProfile.luckyWheel, day2)).toBe(true);
    expect(getRemainingWheelAdSpins(ad1!.nextProfile.luckyWheel, day2)).toBe(1);
  });

  it('proves Lucky Wheel empirical RNG frequencies match stated drop rates across 100,000 spins', () => {
    const rng = createRng(20261215);
    const totalSpins = 100_000;
    const counts = new Array<number>(WHEEL_WEDGES.length).fill(0);

    for (let i = 0; i < totalSpins; i++) {
      counts[pickWeightedWedgeIndex(rng.next())] += 1;
    }

    const stated = getWheelDropRates();
    expect(stated.reduce((sum, r) => sum + r.percentage, 0)).toBeCloseTo(100, 1);

    for (let i = 0; i < WHEEL_WEDGES.length; i++) {
      const empiricalPct = (counts[i] / totalSpins) * 100;
      const diffPct = Math.abs(empiricalPct - stated[i].percentage);
      expect(diffPct).toBeLessThanOrEqual(0.5);
    }
  });
});
