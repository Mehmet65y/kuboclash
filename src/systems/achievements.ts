import { PlayerProfile } from './economy';

export type GemShape = 'crown' | 'ruby' | 'sapphire' | 'amethyst' | 'emerald' | 'prism';
export type AchievementDifficulty = 'Normal' | 'Zor' | 'Usta' | 'Efsane';
export type AchievementCategory = 'VS' | 'Klasik' | 'Koleksiyon' | 'Macera';

export interface CollectionCrown {
  id: string;
  name: string;
  rarity: 'Nadir' | 'Destansı' | 'Efsanevi' | 'Mitik';
  gemShape: GemShape;
  description: string;
  color: string;
  accent: string;
  requirementLabel: string;
}

export const COLLECTION_CROWNS: readonly CollectionCrown[] = [
  {
    id: 'crown_weekly_champ',
    name: 'Haftalık Şampiyon Tacı',
    rarity: 'Destansı',
    gemShape: 'crown',
    description: 'Haftalık sıralamayı 1. sırada tamamlayan şampiyonlara verilir.',
    color: '#FACC15',
    accent: '#FEF08A',
    requirementLabel: '1× Haftalık 1. Ol',
  },
  {
    id: 'crown_double_emperor',
    name: 'Çifte İmparator Tacı',
    rarity: 'Efsanevi',
    gemShape: 'crown',
    description: 'Üst üste 2 hafta sıralamada 1. olan nadir ustalara özel koleksiyon tacı.',
    color: '#F97316',
    accent: '#FDE047',
    requirementLabel: '2× Art Arda Haftalık 1.',
  },
  {
    id: 'crown_dynasty_diamond',
    name: 'Efsane Hanedan Tacı',
    rarity: 'Mitik',
    gemShape: 'prism',
    description: 'Üst üste 3 hafta liderliği koruyan efsanelere özel elmas taç.',
    color: '#38BDF8',
    accent: '#E0F2FE',
    requirementLabel: '3× Art Arda Haftalık 1.',
  },
  {
    id: 'crown_lightning_duelist',
    name: 'Yıldırım Düellocu Tacı',
    rarity: 'Destansı',
    gemShape: 'amethyst',
    description: 'Bir 1v1 VS maçını maksimum hız çarpanıyla kazanan hız ustalarına özel.',
    color: '#C084FC',
    accent: '#F5D0FE',
    requirementLabel: 'Max Hızla VS Zaferi',
  },
  {
    id: 'crown_arena_gladiator',
    name: 'Arena Gladyatör Tacı',
    rarity: 'Nadir',
    gemShape: 'ruby',
    description: '1v1 VS arenasında 5 galibiyet alan deneyimli düelloculara verilir.',
    color: '#FB7185',
    accent: '#FECDD3',
    requirementLabel: '5× 1v1 VS Galibiyeti',
  },
  {
    id: 'crown_theme_collector',
    name: 'Zümrüt Koleksiyon Tacı',
    rarity: 'Destansı',
    gemShape: 'emerald',
    description: 'En az 3 farklı özel oyun temasını koleksiyonuna katan ustalara özel.',
    color: '#34D399',
    accent: '#A7F3D0',
    requirementLabel: '3+ Tema Koleksiyonu',
  },
  {
    id: 'gem_ruby_challenger',
    name: 'Yakut Mücadele Taşı',
    rarity: 'Destansı',
    gemShape: 'ruby',
    description: '1v1 VS arenasında 15 galibiyete ulaşan azimli düelloculara özel yakut taşı.',
    color: '#F43F5E',
    accent: '#FDA4AF',
    requirementLabel: '15× 1v1 VS Galibiyeti',
  },
  {
    id: 'gem_sapphire_grand',
    name: 'Safir Strateji Taşı',
    rarity: 'Efsanevi',
    gemShape: 'sapphire',
    description: 'Klasik modda tek oyunda 15.000 puanı aşan büyük ustalara verilen safir taş.',
    color: '#38BDF8',
    accent: '#BAE6FD',
    requirementLabel: '15.000+ Klasik Puan',
  },
  {
    id: 'gem_amethyst_streak',
    name: 'Ametist Seri Taşı',
    rarity: 'Efsanevi',
    gemShape: 'amethyst',
    description: '1v1 VS arenasında art arda 7 zafer kazanan yenilmezlere özel ametist taş.',
    color: '#C084FC',
    accent: '#F3E8FF',
    requirementLabel: '7× Art Arda VS Zaferi',
  },
  {
    id: 'gem_prism_emperor',
    name: 'Prizma İmparator Taşı',
    rarity: 'Mitik',
    gemShape: 'prism',
    description: 'Klasik modda 30.000 puan barajını aşan efsanevi imparatorlara özel prizma taş.',
    color: '#FACC15',
    accent: '#FEF9C3',
    requirementLabel: '30.000+ Klasik Puan',
  },
];

export interface AchievementDef {
  id: string;
  title: string;
  badgeShort: string;
  badgeColor: string;
  difficulty: AchievementDifficulty;
  category: AchievementCategory;
  description: string;
  rewardTrophies: number;
  rewardCrownId?: string;
  rewardThemeId?: string;
  progress: (p: PlayerProfile) => { current: number; target: number };
}

export const ACHIEVEMENTS: readonly AchievementDef[] = [
  {
    id: 'ach_weekly_1',
    title: 'Haftanın Kralı',
    badgeShort: 'Haftalık 1.',
    badgeColor: '#FACC15',
    difficulty: 'Usta',
    category: 'Klasik',
    description: 'Haftalık sıralamayı 1. sırada bitir',
    rewardTrophies: 250,
    rewardCrownId: 'crown_weekly_champ',
    rewardThemeId: 'golden-empire',
    progress: (p) => ({ current: Math.min(1, p.weeklyFirstCount), target: 1 }),
  },
  {
    id: 'ach_weekly_2_streak',
    title: 'Çifte İmparator (2× Seri)',
    badgeShort: '2× Şampiyon',
    badgeColor: '#F97316',
    difficulty: 'Efsane',
    category: 'Klasik',
    description: 'Art arda 2 hafta sıralamada 1. ol ve Çifte Altın Taç kazan',
    rewardTrophies: 200,
    rewardCrownId: 'crown_double_emperor',
    progress: (p) => ({ current: Math.min(2, p.bestWeeklyFirstStreak), target: 2 }),
  },
  {
    id: 'ach_weekly_3_streak',
    title: 'Efsane Hanedan (3× Seri)',
    badgeShort: '3× Hanedan',
    badgeColor: '#38BDF8',
    difficulty: 'Efsane',
    category: 'Klasik',
    description: 'Art arda 3 hafta 1. kalarak Elmas Hanedan Tacını aç',
    rewardTrophies: 350,
    rewardCrownId: 'crown_dynasty_diamond',
    progress: (p) => ({ current: Math.min(3, p.bestWeeklyFirstStreak), target: 3 }),
  },
  {
    id: 'ach_vs_first',
    title: 'İlk Düello Zaferi',
    badgeShort: 'İlk Zafer',
    badgeColor: '#4ADE80',
    difficulty: 'Normal',
    category: 'VS',
    description: '1v1 VS modunda ilk galibiyetini kazan',
    rewardTrophies: 15,
    progress: (p) => ({ current: Math.min(1, p.vsWins), target: 1 }),
  },
  {
    id: 'ach_vs_gladiator',
    title: 'Arena Gladyatörü',
    badgeShort: '5× VS Zafer',
    badgeColor: '#FB7185',
    difficulty: 'Normal',
    category: 'VS',
    description: '1v1 VS modunda toplam 5 galibiyete ulaş',
    rewardTrophies: 50,
    rewardCrownId: 'crown_arena_gladiator',
    progress: (p) => ({ current: Math.min(5, p.vsWins), target: 5 }),
  },
  {
    id: 'ach_vs_streak_3',
    title: 'Durdurulamaz Seri',
    badgeShort: '3× VS Seri',
    badgeColor: '#F59E0B',
    difficulty: 'Zor',
    category: 'VS',
    description: '1v1 VS modunda art arda 3 maç kazan',
    rewardTrophies: 45,
    progress: (p) => ({ current: Math.min(3, p.vsWinStreak), target: 3 }),
  },
  {
    id: 'ach_vs_lightning',
    title: 'Yıldırım Ustası',
    badgeShort: 'Yıldırım',
    badgeColor: '#C084FC',
    difficulty: 'Zor',
    category: 'VS',
    description: 'Bir 1v1 VS maçını maksimum hız çarpanıyla kazan',
    rewardTrophies: 40,
    rewardCrownId: 'crown_lightning_duelist',
    progress: (p) => ({ current: Math.min(1, p.lightningWins), target: 1 }),
  },
  {
    id: 'ach_vs_high_stakes',
    title: 'Usta Arena Fatihi',
    badgeShort: '2.500+ VS',
    badgeColor: '#FB923C',
    difficulty: 'Usta',
    category: 'VS',
    description: '2.500+ hedef puanlı 1v1 VS maçı kazan',
    rewardTrophies: 60,
    progress: (p) => ({ current: Math.min(1, p.highStakeWins), target: 1 }),
  },
  {
    id: 'ach_classic_5k',
    title: 'Klasik Stratejist',
    badgeShort: '5.000 Puan',
    badgeColor: '#60A5FA',
    difficulty: 'Normal',
    category: 'Klasik',
    description: 'Klasik modda tek oyunda 5.000 puanı aş',
    rewardTrophies: 55,
    progress: (p) => ({ current: Math.min(5000, p.bestClassicScore), target: 5000 }),
  },
  {
    id: 'ach_theme_collector',
    title: 'Koleksiyon Ustası',
    badgeShort: 'Koleksiyoncu',
    badgeColor: '#34D399',
    difficulty: 'Normal',
    category: 'Koleksiyon',
    description: '3 farklı oyun temasını aç ve Zümrüt Tacı kazan',
    rewardTrophies: 70,
    rewardCrownId: 'crown_theme_collector',
    progress: (p) => ({ current: Math.min(3, p.unlockedThemes.length), target: 3 }),
  },
  {
    id: 'ach_classic_15k',
    title: 'Klasik Büyük Usta',
    badgeShort: '15.000 Puan',
    badgeColor: '#38BDF8',
    difficulty: 'Zor',
    category: 'Klasik',
    description: 'Klasik modda tek oyunda 15.000 puanı aş ve Safir Strateji Taşını kazan',
    rewardTrophies: 150,
    rewardCrownId: 'gem_sapphire_grand',
    progress: (p) => ({ current: Math.min(15000, p.bestClassicScore), target: 15000 }),
  },
  {
    id: 'ach_classic_30k',
    title: 'Klasik Efsanesi',
    badgeShort: '30.000 Puan',
    badgeColor: '#FACC15',
    difficulty: 'Efsane',
    category: 'Klasik',
    description: 'Klasik modda tek oyunda 30.000 puanı aş ve Prizma İmparator Taşını kazan',
    rewardTrophies: 300,
    rewardCrownId: 'gem_prism_emperor',
    progress: (p) => ({ current: Math.min(30000, p.bestClassicScore), target: 30000 }),
  },
  {
    id: 'ach_vs_15',
    title: 'Kıdemli Düellocu',
    badgeShort: '15× VS Zafer',
    badgeColor: '#F43F5E',
    difficulty: 'Zor',
    category: 'VS',
    description: '1v1 VS modunda toplam 15 galibiyete ulaş ve Yakut Mücadele Taşını kazan',
    rewardTrophies: 120,
    rewardCrownId: 'gem_ruby_challenger',
    progress: (p) => ({ current: Math.min(15, p.vsWins), target: 15 }),
  },
  {
    id: 'ach_vs_streak_7',
    title: 'Yenilmez Seri (7×)',
    badgeShort: '7× VS Seri',
    badgeColor: '#C084FC',
    difficulty: 'Efsane',
    category: 'VS',
    description: '1v1 VS modunda art arda 7 maç kazan ve Ametist Seri Taşını kazan',
    rewardTrophies: 200,
    rewardCrownId: 'gem_amethyst_streak',
    progress: (p) => ({ current: Math.min(7, p.vsWinStreak), target: 7 }),
  },
  {
    id: 'ach_adventure_15',
    title: 'Macera Fatihi',
    badgeShort: '15 Bölüm',
    badgeColor: '#FB923C',
    difficulty: 'Usta',
    category: 'Macera',
    description: 'Macera modunda toplam 15 bölümü başarıyla tamamla',
    rewardTrophies: 140,
    progress: (p) => ({ current: Math.min(15, p.completedLevels.length), target: 15 }),
  },
  {
    id: 'ach_theme_collector_8',
    title: 'Müze Küratörü',
    badgeShort: '8+ Tema',
    badgeColor: '#10B981',
    difficulty: 'Usta',
    category: 'Koleksiyon',
    description: '8 farklı oyun temasını açarak koleksiyonunu taçlandır',
    rewardTrophies: 180,
    progress: (p) => ({ current: Math.min(8, p.unlockedThemes.length), target: 8 }),
  },
];

export function getCrownById(id: string | null): CollectionCrown | null {
  if (!id) return null;
  return COLLECTION_CROWNS.find((c) => c.id === id) ?? null;
}

export function getAchievementById(id: string): AchievementDef | null {
  return ACHIEVEMENTS.find((a) => a.id === id) ?? null;
}

export function evaluateAchievements(profile: PlayerProfile): {
  nextProfile: PlayerProfile;
  newlyUnlocked: AchievementDef[];
} {
  let next = { ...profile };
  const newlyUnlocked: AchievementDef[] = [];

  for (const ach of ACHIEVEMENTS) {
    if (next.unlockedAchievements.includes(ach.id)) continue;
    const { current, target } = ach.progress(next);
    if (current >= target) {
      newlyUnlocked.push(ach);
      const nextFeatured =
        next.featuredAchievements.length < 3 && !next.featuredAchievements.includes(ach.id)
          ? [...next.featuredAchievements, ach.id]
          : next.featuredAchievements;

      next = {
        ...next,
        trophies: next.trophies + ach.rewardTrophies,
        unlockedAchievements: [...next.unlockedAchievements, ach.id],
        featuredAchievements: nextFeatured,
        unlockedCrowns:
          ach.rewardCrownId && !next.unlockedCrowns.includes(ach.rewardCrownId)
            ? [...next.unlockedCrowns, ach.rewardCrownId]
            : next.unlockedCrowns,
        equippedCrown: next.equippedCrown ?? ach.rewardCrownId ?? null,
        unlockedThemes:
          ach.rewardThemeId && !next.unlockedThemes.includes(ach.rewardThemeId)
            ? [...next.unlockedThemes, ach.rewardThemeId]
            : next.unlockedThemes,
      };
    }
  }

  return { nextProfile: next, newlyUnlocked };
}
