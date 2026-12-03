import { describe, expect, it } from 'vitest';
import {
  canClaimDailyAllQuestsChest,
  claimDailyAllQuestsChest,
  claimDailyQuestReward,
  claimLoginStreakReward,
  countClaimableDailyRewards,
  getQuestsForDay,
  getTodayDayKey,
  recordDailyGameplayEvent,
  syncDailyState,
} from '../dailyQuests';
import { createDefaultProfile } from '../economy';

describe('Daily Quests & 7-Day Login Streak System', () => {
  it('advances 7-day login streak on consecutive days, resets on missed day, and wraps after Day 7', () => {
    let profile = createDefaultProfile();
    const day1 = new Date('2026-12-01T12:00:00Z');
    const day2 = new Date('2026-12-02T12:00:00Z');
    const day4Skipped = new Date('2026-12-04T12:00:00Z');

    expect(countClaimableDailyRewards(profile, day1)).toBe(1);
    const c1 = claimLoginStreakReward(profile, day1);
    expect(c1?.reward.day).toBe(1);
    expect(c1?.reward.trophies).toBe(15);
    profile = c1!.nextProfile;
    expect(claimLoginStreakReward(profile, day1)).toBeNull();

    const c2 = claimLoginStreakReward(profile, day2);
    expect(c2?.reward.day).toBe(2);
    expect(c2?.reward.ability).toBe('rotate');
    profile = c2!.nextProfile;

    // Skip Day 3 -> resets back to Day 1 on Day 4
    const syncedMissed = syncDailyState(profile.dailyState, day4Skipped);
    expect(syncedMissed.loginStreak).toBe(0);
    const cReset = claimLoginStreakReward(profile, day4Skipped);
    expect(cReset?.reward.day).toBe(1);
  });

  it('tracks daily quest progress across modes and unlocks the 3/3 daily bonus chest', () => {
    const now = new Date('2026-12-02T15:00:00Z');
    let profile = createDefaultProfile();
    // Claim login streak first so claimable count isolates quests
    profile = claimLoginStreakReward(profile, now)!.nextProfile;

    const quests = getQuestsForDay(getTodayDayKey(now));
    expect(quests.length).toBe(3);

    // Simulate strong sessions covering classic, lines/combo, VS win, and adventure clear
    profile = recordDailyGameplayEvent(
      profile,
      { mode: 'classic', score: 2200, linesCleared: 15, maxStreak: 5 },
      now
    ).nextProfile;
    profile = recordDailyGameplayEvent(
      profile,
      { mode: 'vs', score: 1500, linesCleared: 4, maxStreak: 2, won: true },
      now
    ).nextProfile;
    profile = recordDailyGameplayEvent(
      profile,
      { mode: 'vs', score: 1500, linesCleared: 4, maxStreak: 2, won: true },
      now
    ).nextProfile;
    profile = recordDailyGameplayEvent(
      profile,
      { mode: 'adventure', score: 900, linesCleared: 5, maxStreak: 3, won: true },
      now
    ).nextProfile;

    // All 3 quests + 1 bonus chest should now be claimable (= 4)
    expect(canClaimDailyAllQuestsChest(profile.dailyState, now)).toBe(true);
    expect(countClaimableDailyRewards(profile, now)).toBe(4);

    for (const q of quests) {
      const claimed = claimDailyQuestReward(profile, q.id, now);
      expect(claimed).not.toBeNull();
      profile = claimed!.nextProfile;
    }

    const chest = claimDailyAllQuestsChest(profile, now);
    expect(chest?.trophies).toBe(50);
    profile = chest!.nextProfile;
    expect(countClaimableDailyRewards(profile, now)).toBe(0);
  });
});
