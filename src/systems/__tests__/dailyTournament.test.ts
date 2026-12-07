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

    // Rollover to Day 2 -> stages #1 reward (90 trophies + 1 bomb)
    const syncedDay2 = syncDailyTournamentState(profile, day2);
    expect(syncedDay2.bestDayScore).toBe(0);
    expect(syncedDay2.pendingReward?.rank).toBe(1);
    expect(syncedDay2.pendingReward?.trophies).toBe(90);

    const claimRes = claimDailyTournamentReward({ ...profile, dailyTournament: syncedDay2 }, day2);
    expect(claimRes?.claimed.trophies).toBe(90);
    expect(claimRes?.nextProfile.abilities.bomb).toBe(profile.abilities.bomb + 1);
  });
});
