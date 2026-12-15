import { createEmptyGrid } from '../engine/board';
import { AbilityType, Grid, SpecialType } from '../engine/types';
import type { PlayerProfile } from './economy';

export type AdventureWorldId = 'world_1' | 'world_2' | 'world_3';

export interface AdventureWorldSpec {
  id: AdventureWorldId;
  title: string;
  shortTitle: string;
  rangeLabel: string;
  themeId: string;
  accent: string;
}

export const ADVENTURE_WORLDS: readonly AdventureWorldSpec[] = [
  {
    id: 'world_1',
    title: 'Buzul Zirvesi',
    shortTitle: 'Buzul (1-7)',
    rangeLabel: 'Bölüm 1–7',
    themeId: 'glacier-peak',
    accent: '#38bdf8',
  },
  {
    id: 'world_2',
    title: 'Volkan Çekirdeği',
    shortTitle: 'Volkan (8-14)',
    rangeLabel: 'Bölüm 8–14',
    themeId: 'volcanic-core',
    accent: '#f97316',
  },
  {
    id: 'world_3',
    title: 'Zümrüt Saray',
    shortTitle: 'Zümrüt (15-20)',
    rangeLabel: 'Bölüm 15–20',
    themeId: 'emerald-palace',
    accent: '#34d399',
  },
];

export interface AdventureStarChestSpec {
  starsRequired: number;
  title: string;
  rewardTrophies: number;
  rewardAbility: AbilityType;
  rewardAbilityCount: number;
  rewardAbilityLabel: string;
}

export const ADVENTURE_STAR_CHESTS: readonly AdventureStarChestSpec[] = [
  {
    starsRequired: 12,
    title: 'Buzul Yıldız Sandığı',
    rewardTrophies: 40,
    rewardAbility: 'rotate',
    rewardAbilityCount: 1,
    rewardAbilityLabel: '+1 Döndür',
  },
  {
    starsRequired: 25,
    title: 'Kor Yıldız Sandığı',
    rewardTrophies: 75,
    rewardAbility: 'bomb',
    rewardAbilityCount: 1,
    rewardAbilityLabel: '+1 Bomba',
  },
  {
    starsRequired: 40,
    title: 'Zümrüt Yıldız Sandığı',
    rewardTrophies: 120,
    rewardAbility: 'reroll',
    rewardAbilityCount: 2,
    rewardAbilityLabel: '+2 Yenile',
  },
  {
    starsRequired: 55,
    title: 'İmparator Yıldız Kasası',
    rewardTrophies: 220,
    rewardAbility: 'bomb',
    rewardAbilityCount: 2,
    rewardAbilityLabel: '+2 Bomba',
  },
];

export interface AdventureLevel {
  id: number;
  worldId: AdventureWorldId;
  themeId: string;
  title: string;
  subtitle: string;
  targetScore: number;
  twoStarScore: number;
  threeStarScore: number;
  targetIceBreak: number;
  targetLines: number;
  /** Optional move limit for tactical puzzle chapters */
  maxMoves?: number;
  rewardTrophies: number;
  allowSpecials: boolean;
  buildInitialGrid: () => Grid;
}

interface PatternCell {
  r: number;
  c: number;
  color: number;
  ice?: boolean;
  special?: SpecialType;
}

function makePatternGrid(coords: PatternCell[]): Grid {
  const grid = createEmptyGrid();
  for (const item of coords) {
    if (item.r < 0 || item.r >= 8 || item.c < 0 || item.c >= 8) continue;
    const sp: SpecialType = item.special ?? (item.ice ? 'ice' : 'none');
    grid[item.r][item.c] = {
      filled: true,
      colorIndex: item.color % 7,
      special: sp,
      iceHp: sp === 'ice' ? 2 : 1,
    };
  }
  return grid;
}

export const ADVENTURE_LEVELS: readonly AdventureLevel[] = [
  // ================= WORLD 1: BUZUL ZİRVESİ (1..7) =================
  {
    id: 1,
    worldId: 'world_1',
    themeId: 'glacier-peak',
    title: 'İlk Kıvılcım',
    subtitle: '400 puana ulaş ve temel komboları öğren',
    targetScore: 400,
    twoStarScore: 560,
    threeStarScore: 760,
    targetIceBreak: 0,
    targetLines: 3,
    rewardTrophies: 8,
    allowSpecials: false,
    buildInitialGrid: () =>
      makePatternGrid([
        { r: 7, c: 0, color: 0 },
        { r: 7, c: 1, color: 0 },
        { r: 7, c: 5, color: 2 },
        { r: 7, c: 6, color: 2 },
        { r: 7, c: 7, color: 2 },
      ]),
  },
  {
    id: 2,
    worldId: 'world_1',
    themeId: 'glacier-peak',
    title: 'Buz Kırıcı',
    subtitle: '4 buzlu bloğu çözerek 600 puana ulaş',
    targetScore: 600,
    twoStarScore: 820,
    threeStarScore: 1080,
    targetIceBreak: 4,
    targetLines: 4,
    rewardTrophies: 10,
    allowSpecials: true,
    buildInitialGrid: () =>
      makePatternGrid([
        { r: 3, c: 2, color: 0, ice: true },
        { r: 3, c: 5, color: 0, ice: true },
        { r: 4, c: 2, color: 4, ice: true },
        { r: 4, c: 5, color: 4, ice: true },
      ]),
  },
  {
    id: 3,
    worldId: 'world_1',
    themeId: 'glacier-peak',
    title: 'Çapraz Ateş',
    subtitle: 'Merkezdeki bloğu dağıt, 850 puan topla',
    targetScore: 850,
    twoStarScore: 1120,
    threeStarScore: 1450,
    targetIceBreak: 4,
    targetLines: 6,
    rewardTrophies: 12,
    allowSpecials: true,
    buildInitialGrid: () =>
      makePatternGrid([
        { r: 2, c: 3, color: 1, ice: true },
        { r: 2, c: 4, color: 1, ice: true },
        { r: 5, c: 3, color: 3, ice: true },
        { r: 5, c: 4, color: 3, ice: true },
        { r: 3, c: 3, color: 5 },
        { r: 4, c: 4, color: 5 },
      ]),
  },
  {
    id: 4,
    worldId: 'world_1',
    themeId: 'glacier-peak',
    title: 'Bomba Zamanı',
    subtitle: 'Bomba bloklarını tetikleyerek 1.100 puan yap',
    targetScore: 1100,
    twoStarScore: 1450,
    threeStarScore: 1850,
    targetIceBreak: 5,
    targetLines: 7,
    rewardTrophies: 15,
    allowSpecials: true,
    buildInitialGrid: () =>
      makePatternGrid([
        { r: 1, c: 1, color: 0, ice: true },
        { r: 1, c: 6, color: 0, ice: true },
        { r: 3, c: 3, color: 2, special: 'bomb' },
        { r: 4, c: 4, color: 2, ice: true },
        { r: 6, c: 1, color: 6, ice: true },
        { r: 6, c: 6, color: 6, ice: true },
      ]),
  },
  {
    id: 5,
    worldId: 'world_1',
    themeId: 'glacier-peak',
    title: 'Kuzey Duvarı',
    subtitle: '22 hamlede üst buz hattını kır ve 1.250 puana çık',
    targetScore: 1250,
    twoStarScore: 1600,
    threeStarScore: 2050,
    targetIceBreak: 6,
    targetLines: 8,
    maxMoves: 22,
    rewardTrophies: 18,
    allowSpecials: true,
    buildInitialGrid: () =>
      makePatternGrid([
        { r: 1, c: 1, color: 0, ice: true },
        { r: 1, c: 2, color: 0, ice: true },
        { r: 1, c: 3, color: 0, ice: true },
        { r: 1, c: 4, color: 0, ice: true },
        { r: 1, c: 5, color: 0, ice: true },
        { r: 1, c: 6, color: 0, ice: true },
        { r: 6, c: 2, color: 3 },
        { r: 6, c: 5, color: 3 },
      ]),
  },
  {
    id: 6,
    worldId: 'world_1',
    themeId: 'glacier-peak',
    title: 'Kristal Kale',
    subtitle: '8 buz bloğunu parçala, 1.650 puana ulaş',
    targetScore: 1650,
    twoStarScore: 2100,
    threeStarScore: 2600,
    targetIceBreak: 8,
    targetLines: 10,
    rewardTrophies: 20,
    allowSpecials: true,
    buildInitialGrid: () =>
      makePatternGrid([
        { r: 2, c: 2, color: 4, ice: true },
        { r: 2, c: 5, color: 4, ice: true },
        { r: 3, c: 3, color: 1, ice: true },
        { r: 3, c: 4, color: 1, ice: true },
        { r: 4, c: 3, color: 1, ice: true },
        { r: 4, c: 4, color: 1, ice: true },
        { r: 5, c: 2, color: 4, ice: true },
        { r: 5, c: 5, color: 4, ice: true },
      ]),
  },
  {
    id: 7,
    worldId: 'world_1',
    themeId: 'glacier-peak',
    title: 'Buzul Muhafızı',
    subtitle: 'Buzul Zirvesi finali: 2.000 puan ve 11 hat',
    targetScore: 2000,
    twoStarScore: 2550,
    threeStarScore: 3150,
    targetIceBreak: 8,
    targetLines: 11,
    rewardTrophies: 25,
    allowSpecials: true,
    buildInitialGrid: () =>
      makePatternGrid([
        { r: 0, c: 3, color: 2, ice: true },
        { r: 0, c: 4, color: 2, ice: true },
        { r: 3, c: 0, color: 5, ice: true },
        { r: 3, c: 7, color: 5, ice: true },
        { r: 4, c: 0, color: 5, ice: true },
        { r: 4, c: 7, color: 5, ice: true },
        { r: 7, c: 3, color: 2, ice: true },
        { r: 7, c: 4, color: 2, ice: true },
        { r: 3, c: 3, color: 1, special: 'prism' },
      ]),
  },

  // ================= WORLD 2: VOLKAN ÇEKİRDEĞİ (8..14) =================
  {
    id: 8,
    worldId: 'world_2',
    themeId: 'volcanic-core',
    title: 'Kor Geçidi',
    subtitle: '26 hamlede lav bombasından yararlanıp 1.200 puan yap',
    targetScore: 1200,
    twoStarScore: 1650,
    threeStarScore: 2200,
    targetIceBreak: 4,
    targetLines: 6,
    maxMoves: 26,
    rewardTrophies: 24,
    allowSpecials: true,
    buildInitialGrid: () =>
      makePatternGrid([
        { r: 2, c: 2, color: 1, special: 'bomb' },
        { r: 2, c: 5, color: 1, ice: true },
        { r: 5, c: 2, color: 1, ice: true },
        { r: 5, c: 5, color: 1, special: 'bomb' },
        { r: 3, c: 3, color: 6, ice: true },
        { r: 4, c: 4, color: 6, ice: true },
      ]),
  },
  {
    id: 9,
    worldId: 'world_2',
    themeId: 'volcanic-core',
    title: 'Magma Halkası',
    subtitle: 'Çemberdeki engelleri kır ve 1.900 puana ulaş',
    targetScore: 1900,
    twoStarScore: 2400,
    threeStarScore: 3000,
    targetIceBreak: 6,
    targetLines: 10,
    rewardTrophies: 26,
    allowSpecials: true,
    buildInitialGrid: () =>
      makePatternGrid([
        { r: 1, c: 3, color: 1, ice: true },
        { r: 1, c: 4, color: 1, ice: true },
        { r: 3, c: 1, color: 2, ice: true },
        { r: 4, c: 6, color: 2, ice: true },
        { r: 6, c: 3, color: 1, ice: true },
        { r: 6, c: 4, color: 1, ice: true },
      ]),
  },
  {
    id: 10,
    worldId: 'world_2',
    themeId: 'volcanic-core',
    title: 'Sıcak Zincir',
    subtitle: '28 hamlede prizma zinciriyle 1.400 puan topla',
    targetScore: 1400,
    twoStarScore: 1950,
    threeStarScore: 2550,
    targetIceBreak: 4,
    targetLines: 7,
    maxMoves: 28,
    rewardTrophies: 28,
    allowSpecials: true,
    buildInitialGrid: () =>
      makePatternGrid([
        { r: 2, c: 3, color: 4, special: 'prism' },
        { r: 5, c: 4, color: 4, special: 'prism' },
        { r: 1, c: 1, color: 4, ice: true },
        { r: 1, c: 6, color: 4, ice: true },
        { r: 6, c: 1, color: 4, ice: true },
        { r: 6, c: 6, color: 4, ice: true },
        { r: 3, c: 1, color: 0, ice: true },
        { r: 4, c: 6, color: 0, ice: true },
      ]),
  },
  {
    id: 11,
    worldId: 'world_2',
    themeId: 'volcanic-core',
    title: 'İkiz Krater',
    subtitle: '8 kilitli bloğu çöz ve 2.250 puanı geç',
    targetScore: 2250,
    twoStarScore: 2850,
    threeStarScore: 3500,
    targetIceBreak: 8,
    targetLines: 12,
    rewardTrophies: 30,
    allowSpecials: true,
    buildInitialGrid: () =>
      makePatternGrid([
        { r: 1, c: 1, color: 1, ice: true },
        { r: 1, c: 2, color: 1, ice: true },
        { r: 2, c: 1, color: 1, ice: true },
        { r: 2, c: 2, color: 2, special: 'bomb' },
        { r: 5, c: 5, color: 2, special: 'bomb' },
        { r: 5, c: 6, color: 3, ice: true },
        { r: 6, c: 5, color: 3, ice: true },
        { r: 6, c: 6, color: 3, ice: true },
        { r: 3, c: 6, color: 5, ice: true },
        { r: 4, c: 1, color: 5, ice: true },
      ]),
  },
  {
    id: 12,
    worldId: 'world_2',
    themeId: 'volcanic-core',
    title: 'Kızgın Köprü',
    subtitle: 'Orta köprüyü temizle ve 2.500 puana ulaş',
    targetScore: 2500,
    twoStarScore: 3150,
    threeStarScore: 3850,
    targetIceBreak: 8,
    targetLines: 13,
    rewardTrophies: 32,
    allowSpecials: true,
    buildInitialGrid: () =>
      makePatternGrid([
        { r: 3, c: 1, color: 2, ice: true },
        { r: 3, c: 2, color: 2, ice: true },
        { r: 3, c: 5, color: 2, ice: true },
        { r: 3, c: 6, color: 2, ice: true },
        { r: 4, c: 1, color: 6, ice: true },
        { r: 4, c: 2, color: 6, ice: true },
        { r: 4, c: 5, color: 6, ice: true },
        { r: 4, c: 6, color: 6, ice: true },
      ]),
  },
  {
    id: 13,
    worldId: 'world_2',
    themeId: 'volcanic-core',
    title: 'Kül Fırtınası',
    subtitle: '30 hamlede 8 hat sil ve 1.700 puan kazan',
    targetScore: 1700,
    twoStarScore: 2300,
    threeStarScore: 3000,
    targetIceBreak: 4,
    targetLines: 8,
    maxMoves: 30,
    rewardTrophies: 34,
    allowSpecials: true,
    buildInitialGrid: () =>
      makePatternGrid([
        { r: 0, c: 2, color: 1, ice: true },
        { r: 0, c: 5, color: 1, ice: true },
        { r: 2, c: 0, color: 3, ice: true },
        { r: 5, c: 7, color: 3, ice: true },
        { r: 7, c: 2, color: 1, ice: true },
        { r: 7, c: 5, color: 1, ice: true },
        { r: 3, c: 4, color: 2, special: 'bomb' },
      ]),
  },
  {
    id: 14,
    worldId: 'world_2',
    themeId: 'volcanic-core',
    title: 'Volkan Lordu',
    subtitle: 'Volkan Çekirdeği finali: 8 kilitli blok + 2.200 puan',
    targetScore: 2200,
    twoStarScore: 2900,
    threeStarScore: 3700,
    targetIceBreak: 8,
    targetLines: 11,
    rewardTrophies: 40,
    allowSpecials: true,
    buildInitialGrid: () =>
      makePatternGrid([
        { r: 1, c: 1, color: 0, ice: true },
        { r: 1, c: 6, color: 0, ice: true },
        { r: 2, c: 2, color: 1, ice: true },
        { r: 2, c: 5, color: 1, ice: true },
        { r: 5, c: 2, color: 3, ice: true },
        { r: 5, c: 5, color: 3, ice: true },
        { r: 6, c: 1, color: 4, ice: true },
        { r: 6, c: 6, color: 4, ice: true },
        { r: 3, c: 4, color: 5, special: 'bomb' },
      ]),
  },

  // ================= WORLD 3: ZÜMRÜT SARAY (15..20) =================
  {
    id: 15,
    worldId: 'world_3',
    themeId: 'emerald-palace',
    title: 'Zümrüt Avlu',
    subtitle: '30 hamlede 1.750 puan ve 8 hat temizliği',
    targetScore: 1750,
    twoStarScore: 2350,
    threeStarScore: 3100,
    targetIceBreak: 4,
    targetLines: 8,
    maxMoves: 30,
    rewardTrophies: 36,
    allowSpecials: true,
    buildInitialGrid: () =>
      makePatternGrid([
        { r: 1, c: 2, color: 3, ice: true },
        { r: 1, c: 5, color: 3, ice: true },
        { r: 3, c: 3, color: 3, special: 'prism' },
        { r: 4, c: 4, color: 3, special: 'prism' },
        { r: 6, c: 2, color: 3, ice: true },
        { r: 6, c: 5, color: 3, ice: true },
        { r: 2, c: 6, color: 5, ice: true },
        { r: 5, c: 1, color: 5, ice: true },
      ]),
  },
  {
    id: 16,
    worldId: 'world_3',
    themeId: 'emerald-palace',
    title: 'Kraliyet Labirenti',
    subtitle: 'Simetrik zümrüt duvarlarını çöz, 3.100 puan topla',
    targetScore: 3100,
    twoStarScore: 3850,
    threeStarScore: 4650,
    targetIceBreak: 8,
    targetLines: 15,
    rewardTrophies: 38,
    allowSpecials: true,
    buildInitialGrid: () =>
      makePatternGrid([
        { r: 1, c: 2, color: 3, ice: true },
        { r: 2, c: 2, color: 3, ice: true },
        { r: 5, c: 2, color: 3, ice: true },
        { r: 6, c: 2, color: 3, ice: true },
        { r: 1, c: 5, color: 4, ice: true },
        { r: 2, c: 5, color: 4, ice: true },
        { r: 5, c: 5, color: 4, ice: true },
        { r: 6, c: 5, color: 4, ice: true },
      ]),
  },
  {
    id: 17,
    worldId: 'world_3',
    themeId: 'emerald-palace',
    title: 'Prizma Tacı',
    subtitle: 'Çapraz kırılımlarla 3.400 puana yüksel',
    targetScore: 3400,
    twoStarScore: 4200,
    threeStarScore: 5100,
    targetIceBreak: 8,
    targetLines: 16,
    rewardTrophies: 42,
    allowSpecials: true,
    buildInitialGrid: () =>
      makePatternGrid([
        { r: 2, c: 2, color: 5, special: 'prism' },
        { r: 2, c: 5, color: 5, ice: true },
        { r: 5, c: 2, color: 5, ice: true },
        { r: 5, c: 5, color: 5, special: 'bomb' },
        { r: 0, c: 3, color: 2, ice: true },
        { r: 0, c: 4, color: 2, ice: true },
        { r: 7, c: 3, color: 2, ice: true },
        { r: 7, c: 4, color: 2, ice: true },
        { r: 3, c: 0, color: 6, ice: true },
        { r: 4, c: 7, color: 6, ice: true },
      ]),
  },
  {
    id: 18,
    worldId: 'world_3',
    themeId: 'emerald-palace',
    title: 'Kusursuz Hamle',
    subtitle: '32 hamlede 2.100 puan ve 9 hat barajını geç',
    targetScore: 2100,
    twoStarScore: 2800,
    threeStarScore: 3600,
    targetIceBreak: 6,
    targetLines: 9,
    maxMoves: 32,
    rewardTrophies: 45,
    allowSpecials: true,
    buildInitialGrid: () =>
      makePatternGrid([
        { r: 1, c: 1, color: 3, ice: true },
        { r: 1, c: 6, color: 3, ice: true },
        { r: 2, c: 3, color: 4, ice: true },
        { r: 2, c: 4, color: 4, ice: true },
        { r: 5, c: 3, color: 4, ice: true },
        { r: 5, c: 4, color: 4, ice: true },
        { r: 6, c: 1, color: 3, ice: true },
        { r: 6, c: 6, color: 3, ice: true },
        { r: 3, c: 3, color: 2, special: 'bomb' },
      ]),
  },
  {
    id: 19,
    worldId: 'world_3',
    themeId: 'emerald-palace',
    title: 'Muhafızların Sınavı',
    subtitle: '8 buz mührünü kır ve 2.400 puana ulaş',
    targetScore: 2400,
    twoStarScore: 3200,
    threeStarScore: 4200,
    targetIceBreak: 8,
    targetLines: 12,
    rewardTrophies: 50,
    allowSpecials: true,
    buildInitialGrid: () =>
      makePatternGrid([
        { r: 1, c: 2, color: 0, ice: true },
        { r: 1, c: 5, color: 0, ice: true },
        { r: 2, c: 1, color: 3, ice: true },
        { r: 2, c: 6, color: 3, ice: true },
        { r: 5, c: 1, color: 3, ice: true },
        { r: 5, c: 6, color: 3, ice: true },
        { r: 6, c: 2, color: 0, ice: true },
        { r: 6, c: 5, color: 0, ice: true },
        { r: 4, c: 3, color: 2, special: 'prism' },
      ]),
  },
  {
    id: 20,
    worldId: 'world_3',
    themeId: 'emerald-palace',
    title: 'Zümrüt İmparator',
    subtitle: 'Büyük Final: 36 hamlede 8 mühür kır ve 2.600 puan yap!',
    targetScore: 2600,
    twoStarScore: 3400,
    threeStarScore: 4400,
    targetIceBreak: 8,
    targetLines: 11,
    maxMoves: 36,
    rewardTrophies: 75,
    allowSpecials: true,
    buildInitialGrid: () =>
      makePatternGrid([
        { r: 1, c: 1, color: 3, ice: true },
        { r: 1, c: 3, color: 4, ice: true },
        { r: 1, c: 4, color: 4, ice: true },
        { r: 1, c: 6, color: 3, ice: true },
        { r: 3, c: 1, color: 5, ice: true },
        { r: 4, c: 6, color: 5, ice: true },
        { r: 6, c: 1, color: 3, ice: true },
        { r: 6, c: 3, color: 4, ice: true },
        { r: 6, c: 4, color: 4, ice: true },
        { r: 6, c: 6, color: 3, ice: true },
        { r: 3, c: 3, color: 2, special: 'bomb' },
        { r: 4, c: 4, color: 6, special: 'prism' },
      ]),
  },
];

export function getAdventureLevel(id: number): AdventureLevel {
  return ADVENTURE_LEVELS.find((l) => l.id === id) ?? ADVENTURE_LEVELS[0];
}

export function getAdventureWorld(worldId: AdventureWorldId): AdventureWorldSpec {
  return ADVENTURE_WORLDS.find((w) => w.id === worldId) ?? ADVENTURE_WORLDS[0];
}

export function calculateAdventureStars(
  level: AdventureLevel,
  score: number,
  movesUsed: number
): 1 | 2 | 3 {
  const moveBonus3 = level.maxMoves ? movesUsed <= Math.max(1, level.maxMoves - 5) : false;
  const moveBonus2 = level.maxMoves ? movesUsed <= Math.max(1, level.maxMoves - 2) : false;
  if (score >= level.threeStarScore || (score >= level.twoStarScore && moveBonus3)) {
    return 3;
  }
  if (score >= level.twoStarScore || moveBonus2) {
    return 2;
  }
  return 1;
}

export function getLevelStars(profile: PlayerProfile, levelId: number): number {
  const explicit = profile.adventureStars?.[levelId];
  if (typeof explicit === 'number' && explicit >= 1) {
    return Math.min(3, Math.floor(explicit));
  }
  return profile.completedLevels.includes(levelId) ? 1 : 0;
}

export function getTotalAdventureStars(profile: PlayerProfile): number {
  let sum = 0;
  for (const lvl of ADVENTURE_LEVELS) {
    sum += getLevelStars(profile, lvl.id);
  }
  return sum;
}

export function claimAdventureStarChest(
  profile: PlayerProfile,
  starsRequired: number
): { nextProfile: PlayerProfile; chest: AdventureStarChestSpec } | null {
  const chest = ADVENTURE_STAR_CHESTS.find((c) => c.starsRequired === starsRequired);
  if (!chest) return null;

  const claimed = profile.claimedStarChests ?? [];
  if (claimed.includes(starsRequired)) return null;

  const totalStars = getTotalAdventureStars(profile);
  if (totalStars < starsRequired) return null;

  const nextAbilities = {
    ...profile.abilities,
    [chest.rewardAbility]: (profile.abilities[chest.rewardAbility] ?? 0) + chest.rewardAbilityCount,
  };

  return {
    chest,
    nextProfile: {
      ...profile,
      trophies: profile.trophies + chest.rewardTrophies,
      abilities: nextAbilities,
      claimedStarChests: [...claimed, starsRequired],
    },
  };
}
