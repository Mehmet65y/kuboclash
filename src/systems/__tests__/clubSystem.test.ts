import { describe, expect, it } from 'vitest';
import {
  claimClubChestReward,
  createCustomClub,
  getClubTotalLines,
  isClubChestReady,
  joinPresetClub,
  recordClubLines,
} from '../clubSystem';
import { createDefaultProfile } from '../economy';

describe('Kubo Club & Weekly Shared Team Chest', () => {
  it('allows joining/creating a club, contributes lines, and unlocks shared weekly chest', () => {
    let profile = createDefaultProfile();
    const club = joinPresetClub(profile, 'club_anadolu');
    expect(club).not.toBeNull();
    expect(club!.members.some((m) => m.isPlayer)).toBe(true);
    profile = { ...profile, club };

    // Contribute enough lines to reach 140 target
    const res = recordClubLines(profile, 35);
    profile = res.nextProfile;
    expect(getClubTotalLines(profile.club)).toBeGreaterThanOrEqual(profile.club!.weeklyTargetLines);
    expect(isClubChestReady(profile.club)).toBe(true);

    const claimed = claimClubChestReward(profile);
    expect(claimed?.trophies).toBe(120);
    expect(claimed?.nextProfile.club?.chestClaimed).toBe(true);
    expect(claimClubChestReward(claimed!.nextProfile)).toBeNull();

    // Anti-exploit: leaving and rejoining another club in the same week cannot double-claim
    const leftProfile = { ...claimed!.nextProfile, club: null };
    const rejoinedClub = joinPresetClub(leftProfile, 'club_zumrut');
    expect(rejoinedClub?.chestClaimed).toBe(true);
    expect(claimClubChestReward({ ...leftProfile, club: rejoinedClub })).toBeNull();

    const custom = createCustomClub(profile, 'Efsane Tim');
    expect(custom?.name).toBe('Efsane Tim');
    expect(custom?.members[0].role).toBe('Başkan');
  });
});
