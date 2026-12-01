import { PlayerProfile } from './economy';

export interface CollectionCrown {
  id: string;
  name: string;
  rarity: 'Nadir' | 'Destansı' | 'Efsanevi' | 'Mitik';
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
    description: 'Haftalık sıralamayı 1. sırada tamamlayan şampiyonlara verilir.',
    color: '#FACC15',
    accent: '#FEF08A',
    requirementLabel: '1× Haftalık 1. Ol',
  },
  {
    id: 'crown_double_emperor',
    name: 'Çifte İmparator Tacı',
    rarity: 'Efsanevi',
    description: 'Üst üste 2 hafta sıralamada 1. olan nadir ustalara özel koleksiyon tacı.',
    color: '#F97316',
    accent: '#FDE047',
    requirementLabel: '2× Art Arda Haftalık 1.',
  },
  {
    id: 'crown_dynasty_diamond',
    name: 'Efsane Hanedan Tacı',
    rarity: 'Mitik',
    description: 'Üst üste 3 hafta liderliği koruyan efsanelere özel elmas taç.',
    color: '#38BDF8',
    accent: '#E0F2FE',
    requirementLabel: '3× Art Arda Haftalık 1.',
  },
  {
    id: 'crown_lightning_duelist',
    name: 'Yıldırım Düellocu Tacı',
    rarity: 'Destansı',
    description: 'Bir 1v1 VS maçını maksimum hız çarpanıyla kazanan hız ustalarına özel.',
    color: '#C084FC',
    accent: '#F5D0FE',
    requirementLabel: 'Max Hızla VS Zaferi',
  },
  {
    id: 'crown_arena_gladiator',
    name: 'Arena Gladyatör Tacı',
    rarity: 'Nadir',
    description: '1v1 VS arenasında 5 galibiyet alan deneyimli düelloculara verilir.',
    color: '#FB7185',
    accent: '#FECDD3',
    requirementLabel: '5× 1v1 VS Galibiyeti',
  },
  {
    id: 'crown_theme_collector',
    name: 'Zümrüt Koleksiyon Tacı',
    rarity: 'Destansı',
    description: 'En az 3 farklı özel oyun temasını koleksiyonuna katan ustalara özel.',
    color: '#34D399',
    accent: '#A7F3D0',
    requirementLabel: '3+ Tema Koleksiyonu',
  },
];

export interface AchievementDef {
  id: string;
  title: string;
  badgeShort: string;
  badgeColor: string;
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
    description: '1v1 VS modunda ilk galibiyetini kazan',
    rewardTrophies: 15,
    progress: (p) => ({ current: Math.min(1, p.vsWins), target: 1 }),
  },
  {
    id: 'ach_vs_gladiator',
    title: 'Arena Gladyatörü',
    badgeShort: '5× VS Zafer',
    badgeColor: '#FB7185',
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
    description: '1v1 VS modunda art arda 3 maç kazan',
    rewardTrophies: 45,
    progress: (p) => ({ current: Math.min(3, p.vsWinStreak), target: 3 }),
  },
  {
    id: 'ach_vs_lightning',
    title: 'Yıldırım Ustası',
    badgeShort: 'Yıldırım',
    badgeColor: '#C084FC',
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
    description: '2.500+ hedef puanlı 1v1 VS maçı kazan',
    rewardTrophies: 60,
    progress: (p) => ({ current: Math.min(1, p.highStakeWins), target: 1 }),
  },
  {
    id: 'ach_classic_5k',
    title: 'Klasik Stratejist',
    badgeShort: '5.000 Puan',
    badgeColor: '#60A5FA',
    description: 'Klasik modda tek oyunda 5.000 puanı aş',
    rewardTrophies: 55,
    progress: (p) => ({ current: Math.min(5000, p.bestClassicScore), target: 5000 }),
  },
  {
    id: 'ach_theme_collector',
    title: 'Koleksiyon Ustası',
    badgeShort: 'Koleksiyoncu',
    badgeColor: '#34D399',
    description: '3 farklı oyun temasını aç ve Zümrüt Tacı kazan',
    rewardTrophies: 70,
    rewardCrownId: 'crown_theme_collector',
    progress: (p) => ({ current: Math.min(3, p.unlockedThemes.length), target: 3 }),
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
