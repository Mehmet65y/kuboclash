import { describe, expect, it } from 'vitest';
import {
  ACHIEVEMENTS,
  COLLECTION_CROWNS,
  evaluateAchievements,
  getAchievementById,
  getCrownById,
} from '../achievements';
import { createDefaultProfile } from '../economy';

describe('Achievements & Collectible Gems/Crowns', () => {
  it('defines all 10 collectible crowns and prestige gems with valid shapes', () => {
    expect(COLLECTION_CROWNS).toHaveLength(10);

    const ids = new Set(COLLECTION_CROWNS.map((c) => c.id));
    expect(ids.size).toBe(10);

    const expectedShapes = new Set(['crown', 'ruby', 'sapphire', 'amethyst', 'emerald', 'prism']);
    for (const crown of COLLECTION_CROWNS) {
      expect(expectedShapes.has(crown.gemShape)).toBe(true);
      expect(getCrownById(crown.id)).toEqual(crown);
    }

    expect(getCrownById('crown_weekly_champ')?.gemShape).toBe('crown');
    expect(getCrownById('crown_double_emperor')?.gemShape).toBe('crown');
    expect(getCrownById('crown_dynasty_diamond')?.gemShape).toBe('prism');
    expect(getCrownById('crown_lightning_duelist')?.gemShape).toBe('amethyst');
    expect(getCrownById('crown_arena_gladiator')?.gemShape).toBe('ruby');
    expect(getCrownById('crown_theme_collector')?.gemShape).toBe('emerald');

    expect(getCrownById('gem_ruby_challenger')).toMatchObject({
      name: 'Yakut Mücadele Taşı',
      rarity: 'Destansı',
      gemShape: 'ruby',
      color: '#F43F5E',
      accent: '#FDA4AF',
      requirementLabel: '15× 1v1 VS Galibiyeti',
    });
    expect(getCrownById('gem_sapphire_grand')).toMatchObject({
      name: 'Safir Strateji Taşı',
      rarity: 'Efsanevi',
      gemShape: 'sapphire',
      color: '#38BDF8',
      accent: '#BAE6FD',
      requirementLabel: '15.000+ Klasik Puan',
    });
    expect(getCrownById('gem_amethyst_streak')).toMatchObject({
      name: 'Ametist Seri Taşı',
      rarity: 'Efsanevi',
      gemShape: 'amethyst',
      color: '#C084FC',
      accent: '#F3E8FF',
      requirementLabel: '7× Art Arda VS Zaferi',
    });
    expect(getCrownById('gem_prism_emperor')).toMatchObject({
      name: 'Prizma İmparator Taşı',
      rarity: 'Mitik',
      gemShape: 'prism',
      color: '#FACC15',
      accent: '#FEF9C3',
      requirementLabel: '30.000+ Klasik Puan',
    });
  });

  it('defines all 16 achievements with difficulty and category metadata', () => {
    expect(ACHIEVEMENTS).toHaveLength(16);

    const ids = new Set(ACHIEVEMENTS.map((a) => a.id));
    expect(ids.size).toBe(16);

    const validDifficulties = new Set(['Normal', 'Zor', 'Usta', 'Efsane']);
    const validCategories = new Set(['VS', 'Klasik', 'Koleksiyon', 'Macera']);

    for (const ach of ACHIEVEMENTS) {
      expect(validDifficulties.has(ach.difficulty)).toBe(true);
      expect(validCategories.has(ach.category)).toBe(true);
      expect(getAchievementById(ach.id)).toEqual(ach);
    }

    expect(getAchievementById('ach_classic_15k')).toMatchObject({
      title: 'Klasik Büyük Usta',
      difficulty: 'Zor',
      category: 'Klasik',
      rewardTrophies: 150,
      rewardCrownId: 'gem_sapphire_grand',
    });
    expect(getAchievementById('ach_classic_30k')).toMatchObject({
      title: 'Klasik Efsanesi',
      difficulty: 'Efsane',
      category: 'Klasik',
      rewardTrophies: 300,
      rewardCrownId: 'gem_prism_emperor',
    });
    expect(getAchievementById('ach_vs_15')).toMatchObject({
      title: 'Kıdemli Düellocu',
      difficulty: 'Zor',
      category: 'VS',
      rewardTrophies: 120,
      rewardCrownId: 'gem_ruby_challenger',
    });
    expect(getAchievementById('ach_vs_streak_7')).toMatchObject({
      title: 'Yenilmez Seri (7×)',
      difficulty: 'Efsane',
      category: 'VS',
      rewardTrophies: 200,
      rewardCrownId: 'gem_amethyst_streak',
    });
    expect(getAchievementById('ach_adventure_15')).toMatchObject({
      title: 'Macera Fatihi',
      difficulty: 'Usta',
      category: 'Macera',
      rewardTrophies: 140,
    });
    expect(getAchievementById('ach_theme_collector_8')).toMatchObject({
      title: 'Müze Küratörü',
      difficulty: 'Usta',
      category: 'Koleksiyon',
      rewardTrophies: 180,
    });
  });

  it('unlocks harder prestige achievements and prestige gems at 15k, 30k, 15 VS wins, and 7 win streak', () => {
    const base = createDefaultProfile();
    const initialTrophies = base.trophies;

    // 15,000 Classic Score unlocks 5k + 15k + Sapphire gem
    const after15k = evaluateAchievements({
      ...base,
      bestClassicScore: 15000,
    });
    expect(after15k.newlyUnlocked.map((a) => a.id)).toEqual(['ach_classic_5k', 'ach_classic_15k']);
    expect(after15k.nextProfile.unlockedCrowns).toContain('gem_sapphire_grand');
    expect(after15k.nextProfile.trophies).toBe(initialTrophies + 55 + 150);

    // 30,000 Classic Score subsequently unlocks 30k + Prism Emperor gem
    const after30k = evaluateAchievements({
      ...after15k.nextProfile,
      bestClassicScore: 30000,
    });
    expect(after30k.newlyUnlocked.map((a) => a.id)).toEqual(['ach_classic_30k']);
    expect(after30k.nextProfile.unlockedCrowns).toContain('gem_prism_emperor');
    expect(after30k.nextProfile.trophies).toBe(initialTrophies + 55 + 150 + 300);

    // 15 VS wins + 7 win streak unlocks VS prestige achievements & Ruby/Amethyst gems
    const vsProfile = {
      ...base,
      vsWins: 15,
      vsWinStreak: 7,
    };
    const afterVs = evaluateAchievements(vsProfile);
    const vsIds = afterVs.newlyUnlocked.map((a) => a.id);
    expect(vsIds).toContain('ach_vs_first');
    expect(vsIds).toContain('ach_vs_gladiator');
    expect(vsIds).toContain('ach_vs_streak_3');
    expect(vsIds).toContain('ach_vs_15');
    expect(vsIds).toContain('ach_vs_streak_7');
    expect(afterVs.nextProfile.unlockedCrowns).toContain('crown_arena_gladiator');
    expect(afterVs.nextProfile.unlockedCrowns).toContain('gem_ruby_challenger');
    expect(afterVs.nextProfile.unlockedCrowns).toContain('gem_amethyst_streak');

    // Adventure 15 levels & 8 themes
    const collectorProfile = {
      ...base,
      completedLevels: Array.from({ length: 15 }, (_, i) => i + 1),
      unlockedThemes: ['t1', 't2', 't3', 't4', 't5', 't6', 't7', 't8'],
    };
    const afterCollector = evaluateAchievements(collectorProfile);
    const collectorIds = afterCollector.newlyUnlocked.map((a) => a.id);
    expect(collectorIds).toContain('ach_adventure_15');
    expect(collectorIds).toContain('ach_theme_collector');
    expect(collectorIds).toContain('ach_theme_collector_8');
  });

  it('auto-features up to 3 showcase badges without exceeding 3 or re-unlocking', () => {
    const base = createDefaultProfile();
    const { nextProfile, newlyUnlocked } = evaluateAchievements({
      ...base,
      bestClassicScore: 30000,
      vsWins: 15,
      vsWinStreak: 7,
    });

    expect(newlyUnlocked.length).toBeGreaterThan(3);
    expect(nextProfile.featuredAchievements).toHaveLength(3);
    expect(new Set(nextProfile.featuredAchievements).size).toBe(3);

    // Re-evaluating the same profile should not unlock anything new or alter featuredAchievements
    const secondPass = evaluateAchievements(nextProfile);
    expect(secondPass.newlyUnlocked).toHaveLength(0);
    expect(secondPass.nextProfile.featuredAchievements).toEqual(nextProfile.featuredAchievements);
    expect(secondPass.nextProfile.trophies).toBe(nextProfile.trophies);
  });
});
