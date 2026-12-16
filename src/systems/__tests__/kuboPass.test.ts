import { describe, expect, it } from 'vitest';
import {
  appendProcessedPurchaseToken,
  createDefaultProfile,
  hasProcessedPurchaseToken,
} from '../economy';
import {
  awardKuboPassXp,
  claimKuboPassTier,
  countClaimableKuboPassRewards,
  KUBO_PASS_GOLD_COST,
  KUBO_PASS_TIERS,
  syncKuboPassState,
  unlockKuboPassGold,
} from '../kuboPass';
import { KUBO_PASS_GOLD_BUNDLE } from '../storeBundles';

describe('Kubo Pass 20-Tier Seasonal Progression', () => {
  it('awards XP even on short/lost sessions and unlocks free + gold track rewards', () => {
    expect(KUBO_PASS_GOLD_COST).toBe(450);
    const totalGoldDirectTrophies = KUBO_PASS_TIERS.reduce(
      (sum, tier) => sum + (tier.goldReward.kind === 'trophies' ? (tier.goldReward.trophies ?? 0) : 0),
      0
    );
    expect(totalGoldDirectTrophies).toBe(264);
    expect(KUBO_PASS_TIERS[19].goldReward.themeId).toBe('aurora-forge');
    expect(KUBO_PASS_TIERS[19].goldReward.label).toBe('Aurora Demirhanesi');
    expect(KUBO_PASS_GOLD_BUNDLE.artworkUrl).toBe('/themes/aurora-forge.webp');
    expect(KUBO_PASS_GOLD_BUNDLE.highlights.some((h) => h.includes('Aurora Demirhanesi'))).toBe(true);

    let profile = { ...createDefaultProfile(), trophies: 500 };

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

    // Unlock Gold Pass for 450 trophies
    const unlocked = unlockKuboPassGold(profile, '2026-12');
    expect(unlocked).not.toBeNull();
    expect(unlocked!.trophies).toBe(500 - KUBO_PASS_GOLD_COST);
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

  it('grants KUBO_PASS_GOLD_BUNDLE upgrade idempotently on purchase and restore', () => {
    const base = createDefaultProfile();
    const token = 'gp_pass_gold_token_001';
    expect(KUBO_PASS_GOLD_BUNDLE.id).toBe('kubo_pass_gold');
    expect(KUBO_PASS_GOLD_BUNDLE.oneTimeOnly).toBe(false);

    const applyGoldIap = (prev: typeof base, purchaseToken: string) => {
      if (hasProcessedPurchaseToken(prev, purchaseToken)) return prev;
      const synced = syncKuboPassState(prev.kuboPass, '2026-12');
      return appendProcessedPurchaseToken(
        {
          ...prev,
          trophies: prev.trophies + 50,
          kuboPass: { ...synced, goldUnlocked: true },
        },
        purchaseToken
      );
    };

    const upgraded = applyGoldIap(base, token);
    expect(upgraded.kuboPass?.goldUnlocked).toBe(true);
    expect(upgraded.trophies).toBe(base.trophies + 50);
    expect(hasProcessedPurchaseToken(upgraded, token)).toBe(true);

    // Restoring or re-delivering the same token is idempotent (no double +50 trophies)
    const restored = applyGoldIap(upgraded, token);
    expect(restored).toBe(upgraded);
    expect(restored.trophies).toBe(base.trophies + 50);
  });
});
