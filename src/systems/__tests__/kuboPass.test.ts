import { describe, expect, it } from 'vitest';
import { createDefaultProfile } from '../economy';
import {
  awardKuboPassXp,
  claimKuboPassTier,
  countClaimableKuboPassRewards,
  KUBO_PASS_GOLD_COST,
  unlockKuboPassGold,
} from '../kuboPass';

describe('Kubo Pass 20-Tier Seasonal Progression', () => {
  it('awards XP even on short/lost sessions and unlocks free + gold track rewards', () => {
    let profile = { ...createDefaultProfile(), trophies: 300 };

    // Lost/short game still gives >= 15 XP
    const shortRes = awardKuboPassXp(profile, { score: 80, linesCleared: 0, won: false }, '2026-12');
    expect(shortRes.xpGained).toBeGreaterThanOrEqual(15);
    profile = shortRes.nextProfile;

    // Strong game pushes past Tier 1 (120 XP)
    const bigRes = awardKuboPassXp(profile, { score: 2500, linesCleared: 8, won: true }, '2026-12');
    expect(bigRes.newLevel).toBeGreaterThanOrEqual(1);
    profile = bigRes.nextProfile;

    expect(countClaimableKuboPassRewards(profile, '2026-12')).toBeGreaterThanOrEqual(1);

    // Gold track cannot be claimed before unlock
    expect(claimKuboPassTier(profile, 1, 'gold', '2026-12')).toBeNull();

    // Unlock Gold Pass for 250 trophies
    const unlocked = unlockKuboPassGold(profile, '2026-12');
    expect(unlocked).not.toBeNull();
    expect(unlocked!.trophies).toBe(300 - KUBO_PASS_GOLD_COST);
    profile = unlocked!;

    const free1 = claimKuboPassTier(profile, 1, 'free', '2026-12');
    expect(free1?.reward.trophies).toBeGreaterThan(0);
    profile = free1!.nextProfile;

    const gold1 = claimKuboPassTier(profile, 1, 'gold', '2026-12');
    expect(gold1?.reward.trophies).toBeGreaterThan(0);
    profile = gold1!.nextProfile;

    // Cannot double-claim
    expect(claimKuboPassTier(profile, 1, 'free', '2026-12')).toBeNull();
  });
});
