import { describe, expect, it } from 'vitest';
import {
  claimClubChestReward,
  createCustomClub,
  getClubTotalLines,
  isClubChestReady,
  joinPresetClub,
  kickClubMember,
  recordClubLines,
  updateCustomClubSettings,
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
    expect(custom?.members).toHaveLength(1);
    expect(custom?.members[0].isPlayer).toBe(true);
    expect(custom?.members[0].role).toBe('Başkan');
  });

  it('creates custom club with only the creator (0 bots) and allows Başkan to update settings and kick members', () => {
    const profile = createDefaultProfile();
    const custom = createCustomClub(profile, 'Kubo Birliği');
    expect(custom).not.toBeNull();
    expect(custom!.members).toHaveLength(1);
    expect(custom!.members[0].id).toBe(profile.id);
    expect(custom!.members[0].isPlayer).toBe(true);
    expect(custom!.members[0].role).toBe('Başkan');

    const updated = updateCustomClubSettings(custom, profile.id, {
      name: '  Yeni Kubo Birliği  ',
      motto: '  Zirveye oynuyoruz!  ',
      emblemColor: '#2563EB',
      minTrophies: 250.9,
      joinPolicy: 'approval',
    });
    expect(updated).not.toBeNull();
    expect(updated!.name).toBe('Yeni Kubo Birliği');
    expect(updated!.motto).toBe('Zirveye oynuyoruz!');
    expect(updated!.emblemColor).toBe('#2563EB');
    expect(updated!.minTrophies).toBe(250);
    expect(updated!.joinPolicy).toBe('approval');

    // Non-leader cannot update settings
    expect(
      updateCustomClubSettings(updated, 'OTHER-PLAYER', { name: 'Hack Club' })
    ).toBeNull();

    // Add a non-player member and verify Başkan can kick them, but cannot kick self
    const withMember = {
      ...updated!,
      members: [
        ...updated!.members,
        {
          id: 'MEM-2',
          username: 'MisafirUye',
          vsRating: 900,
          weeklyLines: 10,
          isPlayer: false,
          role: 'Üye' as const,
        },
      ],
    };

    expect(kickClubMember(withMember, profile.id, profile.id)).toBeNull();
    expect(kickClubMember(withMember, 'MEM-2', profile.id)).toBeNull();

    const afterKick = kickClubMember(withMember, profile.id, 'MEM-2');
    expect(afterKick).not.toBeNull();
    expect(afterKick!.members).toHaveLength(1);
    expect(afterKick!.members[0].id).toBe(profile.id);
  });
});
