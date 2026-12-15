import { canPlacePiece, createEmptyGrid, placePieceAndResolve } from '../engine/board';
import { generateTray } from '../engine/pieces';
import { createRng, SeededRng } from '../engine/rng';
import { calculateMoveScore, getLeagueForRating } from '../engine/scoring';
import { GRID_SIZE, Grid, Piece } from '../engine/types';
import { MmrRangeOption } from './vsModes';

export interface VsOpponentProfile {
  name: string;
  countryFlag: string;
  rating: number;
  leagueBadge: string;
  equippedCrown?: string;
  moveIntervalMs: number;
  isBot?: boolean;
}

const OPPONENT_NAMES = [
  { name: 'YildirimKaan', flag: '🇹🇷' },
  { name: 'FirtinaEce', flag: '🇹🇷' },
  { name: 'HizliMert', flag: '🇹🇷' },
  { name: 'BlitzYaren', flag: '🇹🇷' },
  { name: 'SoraMatrix', flag: '🇯🇵' },
  { name: 'KuboTitan', flag: '🇩🇪' },
  { name: 'NovaClara', flag: '🇫🇷' },
  { name: 'ArdaVortex', flag: '🇹🇷' },
];

export function matchOpponentForRating(
  playerRating: number,
  options?: {
    mmrFilter?: MmrRangeOption;
    forcedName?: string;
    forcedRating?: number;
  }
): VsOpponentProfile {
  const pick = OPPONENT_NAMES[Math.floor(Math.random() * OPPONENT_NAMES.length)];
  const [minOff, maxOff] = options?.mmrFilter?.ratingOffsetRange ?? [-160, 160];
  const offset = Math.round(minOff + Math.random() * (maxOff - minOff));
  const rating = options?.forcedRating ?? Math.max(50, playerRating + offset);
  const league = getLeagueForRating(rating);

  let moveIntervalMs = 2600;
  if (rating >= 3300) moveIntervalMs = 1000;
  else if (rating >= 2500) moveIntervalMs = 1150;
  else if (rating >= 1800) moveIntervalMs = 1320;
  else if (rating >= 1100) moveIntervalMs = 1620;
  else if (rating >= 650) moveIntervalMs = 1920;
  else if (rating >= 300) moveIntervalMs = 2220;

  let equippedCrown: string | undefined;
  if (rating >= 4200) equippedCrown = 'crown_dynasty_diamond';
  else if (rating >= 3300) equippedCrown = 'crown_double_emperor';
  else if (rating >= 1800) equippedCrown = 'crown_weekly_champ';
  else if (rating >= 1200) equippedCrown = 'crown_arena_gladiator';

  return {
    name: options?.forcedName ?? pick.name,
    countryFlag: pick.flag,
    rating,
    leagueBadge: league.badge,
    equippedCrown,
    moveIntervalMs,
    isBot: true,
  };
}

export const VS_RESCUE_SCORE_PENALTY = 100;

export class VsBotRunner {
  public grid: Grid;
  public tray: Array<Piece | null>;
  public score = 0;
  public streak = 0;
  public streakGraceUsed = 0;
  public rescuesLeft = 1;
  public stuck = false;
  private rng: SeededRng;

  constructor(seed: number) {
    this.rng = createRng(seed);
    this.grid = createEmptyGrid();
    this.tray = generateTray(this.grid, this.rng, { strictSeeded: true, allowSpecials: false });
  }

  public step(): { score: number; stuck: boolean; grid: Grid; linesCleared: number; rescued?: boolean } {
    if (this.stuck) {
      return { score: this.score, stuck: true, grid: this.grid, linesCleared: 0 };
    }

    let bestMove: {
      trayIndex: number;
      piece: Piece;
      r: number;
      c: number;
      heuristic: number;
    } | null = null;

    for (let idx = 0; idx < this.tray.length; idx++) {
      const piece = this.tray[idx];
      if (!piece) continue;

      for (let r = 0; r <= GRID_SIZE - piece.height; r++) {
        for (let c = 0; c <= GRID_SIZE - piece.width; c++) {
          if (!canPlacePiece(this.grid, piece, r, c)) continue;
          const res = placePieceAndResolve(this.grid, piece, r, c);
          const lines = res.clearedRows.length + res.clearedCols.length;
          const filledCount = countFilled(res.nextGrid);
          const heuristic = lines * 140 - filledCount * 1.5 + piece.cells.length * 4;
          if (!bestMove || heuristic > bestMove.heuristic) {
            bestMove = { trayIndex: idx, piece, r, c, heuristic };
          }
        }
      }
    }

    if (!bestMove) {
      if (this.rescuesLeft > 0) {
        this.rescuesLeft -= 1;
        this.score = Math.max(0, this.score - VS_RESCUE_SCORE_PENALTY);
        this.streak = 0;
        this.streakGraceUsed = 0;
        this.grid = createEmptyGrid();
        this.tray = generateTray(this.grid, this.rng, { strictSeeded: true, allowSpecials: false });
        return { score: this.score, stuck: false, grid: this.grid, linesCleared: 0, rescued: true };
      }
      this.stuck = true;
      return { score: this.score, stuck: true, grid: this.grid, linesCleared: 0 };
    }

    const resolved = placePieceAndResolve(this.grid, bestMove.piece, bestMove.r, bestMove.c, this.rng);
    const linesCleared = resolved.clearedRows.length + resolved.clearedCols.length;
    const scoreBreakdown = calculateMoveScore({
      placedCells: resolved.placedCells,
      linesCleared,
      currentStreak: this.streak,
      streakGraceUsed: this.streakGraceUsed,
      bombCount: resolved.bombExplosions.length,
      prismCount: resolved.prismChains.length,
      allClear: resolved.allClear,
      isCrossClear: resolved.clearedRows.length > 0 && resolved.clearedCols.length > 0,
    });

    this.grid = resolved.nextGrid;
    this.score += scoreBreakdown.total;
    this.streak = scoreBreakdown.newStreak;
    this.streakGraceUsed = scoreBreakdown.newGraceUsed;
    this.tray[bestMove.trayIndex] = null;

    if (this.tray.every((p) => p === null)) {
      this.tray = generateTray(this.grid, this.rng, { strictSeeded: true, allowSpecials: false });
    }

    return {
      score: this.score,
      stuck: false,
      grid: this.grid,
      linesCleared,
    };
  }
}

function countFilled(grid: Grid): number {
  let n = 0;
  for (let r = 0; r < GRID_SIZE; r++) {
    for (let c = 0; c < GRID_SIZE; c++) {
      if (grid[r][c].filled) n += 1;
    }
  }
  return n;
}
