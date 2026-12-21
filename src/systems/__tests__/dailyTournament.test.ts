import { describe, expect, it } from 'vitest';
import {
  buildDailyTournamentTable,
  claimDailyTournamentReward,
  recordTournamentScore,
  syncDailyTournamentState,
} from '../dailyTournament';
import { createDefaultProfile } from '../economy';

describe('10-Player Daily Mini-Tournament (Günün Masası)', () => {
  it('generates a deterministic 10-player table and settles yesterday top-5 reward on day rollover', () => {
    const day1 = new Date('2026-12-03T18:00:00Z');
    const day2 = new Date('2026-12-04T12:00:00Z');

    let profile = { ...createDefaultProfile(), id: 'KC-TBL123', bestClassicScore: 1500 };

    const { entries } = buildDailyTournamentTable(profile, '2026-12-03', 0, day1);
    expect(entries.length).toBe(10);
    expect(entries.filter((e) => e.isPlayer).length).toBe(1);

    // Score high enough to take #1 on Day 1
    const rec = recordTournamentScore(profile, 9500, day1);
    expect(rec.improvedBest).toBe(true);
    expect(rec.newRank).toBe(1);
    profile = rec.nextProfile;

    // Rollover to Day 2 -> stages #1 reward (55 trophies + 1 bomb per PROP-04)
    const syncedDay2 = syncDailyTournamentState(profile, day2);
    expect(syncedDay2.bestDayScore).toBe(0);
    expect(syncedDay2.pendingReward?.rank).toBe(1);
    expect(syncedDay2.pendingReward?.trophies).toBe(55);

    const claimRes = claimDailyTournamentReward({ ...profile, dailyTournament: syncedDay2 }, day2);
    expect(claimRes?.claimed.trophies).toBe(55);
    expect(claimRes?.nextProfile.abilities.bomb).toBe(profile.abilities.bomb + 1);
  });

  it('preserves an existing unclaimed pendingReward across multi-day rollovers', () => {
    const day1 = new Date('2026-12-03T18:00:00Z');
    const day2 = new Date('2026-12-04T12:00:00Z');
    const day3 = new Date('2026-12-05T12:00:00Z');
    const day4 = new Date('2026-12-06T12:00:00Z');

    let profile = { ...createDefaultProfile(), id: 'KC-MULTI1', bestClassicScore: 1500 };

    // Day 1: #1 rank -> 90 trophies + 1 bomb pending on rollover
    const day1Rec = recordTournamentScore(profile, 9500, day1);
    expect(day1Rec.newRank).toBe(1);
    profile = {
      ...day1Rec.nextProfile,
      dailyTournament: syncDailyTournamentState(day1Rec.nextProfile, day2),
    };
    const originalPending = profile.dailyTournament?.pendingReward;
    expect(originalPending?.dayKey).toBe('2026-12-03');
    expect(originalPending?.rank).toBe(1);
    expect(originalPending?.trophies).toBe(55);

    // Day 2: player plays with a lower score without claiming Day 1's pendingReward
    const day2Rec = recordTournamentScore(profile, 200, day2);
    profile = day2Rec.nextProfile;

    // Rollover to Day 3 & Day 4 must NOT overwrite the unclaimed Day 1 reward
    const syncedDay3 = syncDailyTournamentState(profile, day3);
    expect(syncedDay3.dayKey).toBe('2026-12-05');
    expect(syncedDay3.bestDayScore).toBe(0);
    expect(syncedDay3.pendingReward).toEqual(originalPending);

    const syncedDay4 = syncDailyTournamentState(
      { ...profile, dailyTournament: syncedDay3 },
      day4
    );
    expect(syncedDay4.dayKey).toBe('2026-12-06');
    expect(syncedDay4.pendingReward).toEqual(originalPending);

    const claimRes = claimDailyTournamentReward({ ...profile, dailyTournament: syncedDay4 }, day4);
    expect(claimRes?.claimed).toEqual(originalPending);
    expect(claimRes?.nextProfile.dailyTournament?.pendingReward).toBeNull();
  });
});
