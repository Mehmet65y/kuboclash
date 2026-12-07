export const GRID_SIZE = 8;

export type SpecialType = 'none' | 'bomb' | 'ice' | 'prism' | 'gold_cup';

export interface Cell {
  filled: boolean;
  colorIndex: number; // 0..6 palette index
  special: SpecialType;
  iceHp?: number; // 2 = frozen (needs 1 clear to thaw, 2nd to destroy), 1 = normal
}

export type Grid = Cell[][];

export interface ShapeCell {
  r: number;
  c: number;
  special?: SpecialType;
}

export interface Piece {
  id: string;
  shapeId: string;
  cells: ShapeCell[];
  colorIndex: number;
  width: number;
  height: number;
}

export type GameMode = 'classic' | 'adventure' | 'vs';

export type AbilityType = 'rotate' | 'hold' | 'bomb' | 'reroll';

export interface Coord {
  r: number;
  c: number;
}

export interface ClearPreview {
  valid: boolean;
  rows: number[];
  cols: number[];
}

export interface ResolveResult {
  nextGrid: Grid;
  placedCells: number;
  clearedRows: number[];
  clearedCols: number[];
  clearedCoords: Coord[];
  bombExplosions: Coord[];
  prismChains: Array<{ from: Coord; to: Coord }>;
  iceBroken: number;
  goldCubesCleared: number;
  allClear: boolean;
}

export interface MoveScoreBreakdown {
  total: number;
  placementPoints: number;
  linePoints: number;
  crossBonus: number;
  comboBonus: number;
  specialBonus: number;
  allClearBonus: number;
  linesCleared: number;
  newStreak: number;
  newGraceUsed: number;
  streakBroken: boolean;
  streakMultiplier: number;
}

export type LeagueId =
  | 'bronze'
  | 'silver'
  | 'gold'
  | 'diamond'
  | 'master'
  | 'grandmaster'
  | 'legend'
  | 'emperor';

export interface LeagueTier {
  id: LeagueId;
  name: string;
  minRating: number;
  color: string;
  weeklyRewardTrophies: number;
  badge: string;
}

export type VsRoomMode = 'ranked' | 'public_room' | 'private_room';

export interface VsRewardResult {
  trophies: number;
  multiplier: number;
  label: string;
  mmrDelta: number;
  won: boolean;
  draw: boolean;
}
