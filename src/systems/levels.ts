import { createEmptyGrid } from '../engine/board';
import { Grid } from '../engine/types';

export interface AdventureLevel {
  id: number;
  title: string;
  subtitle: string;
  targetScore: number;
  targetIceBreak: number;
  targetLines: number;
  rewardTrophies: number;
  allowSpecials: boolean;
  buildInitialGrid: () => Grid;
}

function makePatternGrid(coords: Array<{ r: number; c: number; color: number; ice?: boolean }>): Grid {
  const grid = createEmptyGrid();
  for (const item of coords) {
    grid[item.r][item.c] = {
      filled: true,
      colorIndex: item.color,
      special: item.ice ? 'ice' : 'none',
      iceHp: item.ice ? 2 : 1,
    };
  }
  return grid;
}

export const ADVENTURE_LEVELS: readonly AdventureLevel[] = [
  {
    id: 1,
    title: 'İlk Kıvılcım',
    subtitle: '400 puana ulaş ve temel komboları öğren',
    targetScore: 400,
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
    title: 'Buz Kırıcı',
    subtitle: '4 buzlu bloğu çözerek 600 puana ulaş',
    targetScore: 600,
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
    title: 'Çapraz Ateş',
    subtitle: 'Merkezdeki bloğu dağıt, 850 puan topla',
    targetScore: 850,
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
    title: 'Bomba Zamanı',
    subtitle: 'Özel bomba ve prizma bloklarıyla 1.100 puan yap',
    targetScore: 1100,
    targetIceBreak: 6,
    targetLines: 7,
    rewardTrophies: 15,
    allowSpecials: true,
    buildInitialGrid: () =>
      makePatternGrid([
        { r: 1, c: 1, color: 0, ice: true },
        { r: 1, c: 6, color: 0, ice: true },
        { r: 3, c: 3, color: 2, ice: true },
        { r: 4, c: 4, color: 2, ice: true },
        { r: 6, c: 1, color: 6, ice: true },
        { r: 6, c: 6, color: 6, ice: true },
      ]),
  },
  {
    id: 5,
    title: 'Kuzey Duvarı',
    subtitle: 'Üstteki buz hattını kır ve 1.400 puana çık',
    targetScore: 1400,
    targetIceBreak: 6,
    targetLines: 9,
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
    title: 'Elmas Kalesi',
    subtitle: '8 buz bloğunu parçala, 1.750 puana ulaş',
    targetScore: 1750,
    targetIceBreak: 8,
    targetLines: 10,
    rewardTrophies: 22,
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
    title: 'Kombo Ustası',
    subtitle: '12 hat temizle ve 2.200 puanı aş',
    targetScore: 2200,
    targetIceBreak: 6,
    targetLines: 12,
    rewardTrophies: 26,
    allowSpecials: true,
    buildInitialGrid: () =>
      makePatternGrid([
        { r: 0, c: 3, color: 2, ice: true },
        { r: 0, c: 4, color: 2, ice: true },
        { r: 3, c: 0, color: 5, ice: true },
        { r: 4, c: 7, color: 5, ice: true },
        { r: 7, c: 3, color: 2, ice: true },
        { r: 7, c: 4, color: 2, ice: true },
      ]),
  },
  {
    id: 8,
    title: 'Şampiyon Sınavı',
    subtitle: '10 buz bloğu + 2.800 puan — gerçek strateji testi',
    targetScore: 2800,
    targetIceBreak: 10,
    targetLines: 14,
    rewardTrophies: 35,
    allowSpecials: true,
    buildInitialGrid: () =>
      makePatternGrid([
        { r: 1, c: 1, color: 0, ice: true },
        { r: 1, c: 6, color: 0, ice: true },
        { r: 2, c: 2, color: 1, ice: true },
        { r: 2, c: 5, color: 1, ice: true },
        { r: 3, c: 3, color: 2, ice: true },
        { r: 4, c: 4, color: 2, ice: true },
        { r: 5, c: 2, color: 3, ice: true },
        { r: 5, c: 5, color: 3, ice: true },
        { r: 6, c: 1, color: 4, ice: true },
        { r: 6, c: 6, color: 4, ice: true },
      ]),
  },
];

export function getAdventureLevel(id: number): AdventureLevel {
  return ADVENTURE_LEVELS.find((l) => l.id === id) ?? ADVENTURE_LEVELS[0];
}
