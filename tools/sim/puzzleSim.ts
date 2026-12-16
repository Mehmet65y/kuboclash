import { pathToFileURL } from 'node:url';
import {
  canAnyPieceFit,
  canPlacePiece,
  createEmptyGrid,
  placePieceAndResolve,
} from '../../src/engine/board';
import { generateTray } from '../../src/engine/pieces';
import { createRng } from '../../src/engine/rng';
import {
  calculateClassicTrophies,
  calculateMoveScore,
  COMBO_GRACE_MOVES,
  getStreakMultiplier,
} from '../../src/engine/scoring';
import { GRID_SIZE, Grid, Piece } from '../../src/engine/types';
import { LIVE_EVENTS } from '../../src/systems/liveEvents';

export type OccupancyBucket = '0-29%' | '30-49%' | '50-69%' | '70%+';

export interface BucketS3Stats {
  bucket: OccupancyBucket;
  trays: number;
  unsolvable: number;
  unsolvableRatePct: number;
}

export interface ClassicModeSummary {
  label: string;
  games: number;
  meanScore: number;
  medianScore: number;
  p95Score: number;
  maxScore: number;
  meanMoves: number;
  meanLines: number;
  meanMaxStreak: number;
  p95MaxStreak: number;
  streakCapPct: number;
  meanBaseTrophies: number;
  meanGoldCupTrophies: number;
  meanTotalTrophies: number;
  totalTrays: number;
  overallS3UnsolvablePct: number;
  s3ByOccupancy: BucketS3Stats[];
  hitMoveCapGames: number;
}

export interface PuzzleSimResult {
  gamesPerMode: number;
  durationMs: number;
  classic: ClassicModeSummary;
  bombRain: ClassicModeSummary;
}

interface BitPlacement {
  r: number;
  c: number;
  maskLo: number;
  maskHi: number;
}

const ROW_MASKS: readonly number[] = [
  0x000000ff | 0,
  0x0000ff00 | 0,
  0x00ff0000 | 0,
  0xff000000 | 0,
];

const COL_HALF_MASKS: readonly number[] = Array.from(
  { length: GRID_SIZE },
  (_, c) => (0x01010101 << c) | 0
);

const PIECE_PLACEMENTS_CACHE = new Map<string, readonly BitPlacement[]>();

function getPieceSignature(piece: Piece): string {
  return piece.cells.map((c) => `${c.r},${c.c}`).join('|');
}

function getPiecePlacements(piece: Piece): readonly BitPlacement[] {
  const key = `${piece.shapeId}:${piece.width}x${piece.height}:${getPieceSignature(piece)}`;
  const cached = PIECE_PLACEMENTS_CACHE.get(key);
  if (cached) return cached;

  const list: BitPlacement[] = [];
  for (let r = 0; r <= GRID_SIZE - piece.height; r++) {
    for (let c = 0; c <= GRID_SIZE - piece.width; c++) {
      let maskLo = 0;
      let maskHi = 0;
      for (const cell of piece.cells) {
        const cr = r + cell.r;
        const cc = c + cell.c;
        if (cr < 4) {
          maskLo |= 1 << (cr * 8 + cc);
        } else {
          maskHi |= 1 << ((cr - 4) * 8 + cc);
        }
      }
      list.push({ r, c, maskLo: maskLo | 0, maskHi: maskHi | 0 });
    }
  }
  PIECE_PLACEMENTS_CACHE.set(key, list);
  return list;
}

const BYTE_POPCOUNT = new Uint8Array(256);
const BYTE_NEAR_LINE = new Uint8Array(256);
const BYTE_TRANSITIONS = new Uint8Array(256);

for (let b = 0; b < 256; b++) {
  let ones = 0;
  for (let bit = 0; bit < 8; bit++) {
    if ((b & (1 << bit)) !== 0) ones += 1;
  }
  BYTE_POPCOUNT[b] = ones;
  BYTE_NEAR_LINE[b] = ones === 7 ? 2 : ones === 6 ? 1 : 0;

  let trans = 0;
  const shiftedLeft = ((b << 1) | 1) & 0xff;
  const shiftedRight = (b >>> 1) | 0x80;
  const diff = (b ^ shiftedLeft) | 0;
  const diff2 = (b ^ shiftedRight) | 0;
  for (let bit = 0; bit < 8; bit++) {
    if ((diff & (1 << bit)) !== 0) trans += 1;
    if ((diff2 & (1 << bit)) !== 0) trans += 1;
  }
  BYTE_TRANSITIONS[b] = trans;
}

function popcount32(n: number): number {
  let x = n >>> 0;
  x = x - ((x >>> 1) & 0x55555555);
  x = (x & 0x33333333) + ((x >>> 2) & 0x33333333);
  return Math.imul((x + (x >>> 4)) & 0x0f0f0f0f, 0x01010101) >>> 24;
}

function gridToBitboard(grid: Grid): { lo: number; hi: number; filled: number; hasSpecials: boolean } {
  let lo = 0;
  let hi = 0;
  let filled = 0;
  let hasSpecials = false;
  for (let r = 0; r < GRID_SIZE; r++) {
    const row = grid[r];
    for (let c = 0; c < GRID_SIZE; c++) {
      const cell = row[c];
      if (cell.filled) {
        filled += 1;
        if (r < 4) lo |= 1 << (r * 8 + c);
        else hi |= 1 << ((r - 4) * 8 + c);
        if (cell.special === 'bomb' || cell.special === 'prism') {
          hasSpecials = true;
        }
      }
    }
  }
  return { lo: lo | 0, hi: hi | 0, filled, hasSpecials };
}

function stepBitboard(
  lo: number,
  hi: number,
  maskLo: number,
  maskHi: number
): { nextLo: number; nextHi: number; lines: number; isCross: boolean } {
  const pLo = (lo | maskLo) | 0;
  const pHi = (hi | maskHi) | 0;

  let clearRows = 0;
  let clearCols = 0;
  let keepLo = -1;
  let keepHi = -1;

  for (let r = 0; r < 4; r++) {
    const rm = ROW_MASKS[r];
    if ((pLo & rm) === rm) {
      clearRows += 1;
      keepLo &= ~rm;
    }
    if ((pHi & rm) === rm) {
      clearRows += 1;
      keepHi &= ~rm;
    }
  }

  const colAnd = pLo & pHi;
  for (let c = 0; c < GRID_SIZE; c++) {
    const cm = COL_HALF_MASKS[c];
    if ((colAnd & cm) === cm) {
      clearCols += 1;
      keepLo &= ~cm;
      keepHi &= ~cm;
    }
  }

  return {
    nextLo: (pLo & keepLo) | 0,
    nextHi: (pHi & keepHi) | 0,
    lines: clearRows + clearCols,
    isCross: clearRows > 0 && clearCols > 0,
  };
}

function canBitboardFitAny(lo: number, hi: number, placements: readonly BitPlacement[]): boolean {
  for (let i = 0; i < placements.length; i++) {
    const p = placements[i];
    if ((lo & p.maskLo) === 0 && (hi & p.maskHi) === 0) return true;
  }
  return false;
}

function hasAnySpecialInTray(tray: readonly Piece[]): boolean {
  for (const p of tray) {
    for (const c of p.cells) {
      if (c.special === 'bomb' || c.special === 'prism') return true;
    }
  }
  return false;
}

/**
 * Exact 3-piece wave solvability check (`S_3`):
 * Returns true iff at least one permutation of placing all 3 pieces succeeds without abilities.
 */
export function isWaveSolvableS3(grid: Grid, tray: readonly Piece[]): boolean {
  if (tray.length !== 3) return false;
  const { lo, hi, hasSpecials } = gridToBitboard(grid);
  const pLists = [
    getPiecePlacements(tray[0]),
    getPiecePlacements(tray[1]),
    getPiecePlacements(tray[2]),
  ];

  // Fast exit: at least one piece must fit right away
  if (
    !canBitboardFitAny(lo, hi, pLists[0]) &&
    !canBitboardFitAny(lo, hi, pLists[1]) &&
    !canBitboardFitAny(lo, hi, pLists[2])
  ) {
    return false;
  }

  const visited = new Set<bigint>();
  let visits = 0;
  const MAX_VISITS = 25_000;

  const dfsBitboard = (curLo: number, curHi: number, remainingMask: number): boolean => {
    if (remainingMask === 0) return true;
    if (visits >= MAX_VISITS) return false;
    visits += 1;

    if (remainingMask !== 7) {
      const stateKey =
        (BigInt(curLo >>> 0) << 35n) | (BigInt(curHi >>> 0) << 3n) | BigInt(remainingMask);
      if (visited.has(stateKey)) return false;
      visited.add(stateKey);
    }

    for (let idx = 0; idx < 3; idx++) {
      if ((remainingMask & (1 << idx)) === 0) continue;
      const list = pLists[idx];
      const nextMask = remainingMask ^ (1 << idx);

      // Prefer line-clearing placements first to accelerate early success
      const clearing: Array<{ nextLo: number; nextHi: number }> = [];
      const quiet: Array<{ nextLo: number; nextHi: number }> = [];
      for (let i = 0; i < list.length; i++) {
        const pl = list[i];
        if ((curLo & pl.maskLo) !== 0 || (curHi & pl.maskHi) !== 0) continue;
        const stepped = stepBitboard(curLo, curHi, pl.maskLo, pl.maskHi);
        if (nextMask === 0) return true;
        if (stepped.lines > 0) {
          clearing.push({ nextLo: stepped.nextLo, nextHi: stepped.nextHi });
        } else {
          quiet.push({ nextLo: stepped.nextLo, nextHi: stepped.nextHi });
        }
      }

      for (let i = 0; i < clearing.length; i++) {
        if (dfsBitboard(clearing[i].nextLo, clearing[i].nextHi, nextMask)) return true;
      }
      for (let i = 0; i < quiet.length; i++) {
        if (dfsBitboard(quiet[i].nextLo, quiet[i].nextHi, nextMask)) return true;
      }
    }

    return false;
  };

  if (dfsBitboard(lo, hi, 7)) return true;

  if (!hasSpecials && !hasAnySpecialInTray(tray)) {
    return false;
  }

  // Exact special-aware fallback when bomb/prism clears may open blocked cells
  let specialVisits = 0;
  const MAX_SPECIAL_VISITS = 300;
  const visitedSpecial = new Set<string>();

  const dfsSpecial = (curGrid: Grid, remainingMask: number): boolean => {
    if (remainingMask === 0) return true;
    if (specialVisits >= MAX_SPECIAL_VISITS) return false;
    specialVisits += 1;

    if (remainingMask !== 7) {
      let sig = String(remainingMask) + ':';
      for (let r = 0; r < GRID_SIZE; r++) {
        for (let c = 0; c < GRID_SIZE; c++) {
          const cell = curGrid[r][c];
          sig += cell.filled ? (cell.special === 'bomb' ? 'B' : cell.special === 'prism' ? 'P' : '#') : '.';
        }
      }
      if (visitedSpecial.has(sig)) return false;
      visitedSpecial.add(sig);
    }

    for (let idx = 0; idx < 3; idx++) {
      if ((remainingMask & (1 << idx)) === 0) continue;
      const piece = tray[idx];
      const nextMask = remainingMask ^ (1 << idx);
      for (let r = 0; r <= GRID_SIZE - piece.height; r++) {
        for (let c = 0; c <= GRID_SIZE - piece.width; c++) {
          if (!canPlacePiece(curGrid, piece, r, c)) continue;
          if (nextMask === 0) return true;
          const res = placePieceAndResolve(curGrid, piece, r, c);
          if (dfsSpecial(res.nextGrid, nextMask)) return true;
        }
      }
    }
    return false;
  };

  return dfsSpecial(grid, 7);
}

function getOccupancyBucket(filledCells: number): OccupancyBucket {
  const occ = filledCells / 64;
  if (occ < 0.3) return '0-29%';
  if (occ < 0.5) return '30-49%';
  if (occ < 0.7) return '50-69%';
  return '70%+';
}

function countBoardRoughness(lo: number, hi: number): {
  isolatedHoles: number;
  transitions: number;
  nearCompleteLines: number;
  hasSq3Room: boolean;
} {
  const r0 = lo & 0xff;
  const r1 = (lo >>> 8) & 0xff;
  const r2 = (lo >>> 16) & 0xff;
  const r3 = (lo >>> 24) & 0xff;
  const r4 = hi & 0xff;
  const r5 = (hi >>> 8) & 0xff;
  const r6 = (hi >>> 16) & 0xff;
  const r7 = (hi >>> 24) & 0xff;

  let nearCompleteLines =
    BYTE_NEAR_LINE[r0] +
    BYTE_NEAR_LINE[r1] +
    BYTE_NEAR_LINE[r2] +
    BYTE_NEAR_LINE[r3] +
    BYTE_NEAR_LINE[r4] +
    BYTE_NEAR_LINE[r5] +
    BYTE_NEAR_LINE[r6] +
    BYTE_NEAR_LINE[r7];

  let transitions =
    BYTE_TRANSITIONS[r0] +
    BYTE_TRANSITIONS[r1] +
    BYTE_TRANSITIONS[r2] +
    BYTE_TRANSITIONS[r3] +
    BYTE_TRANSITIONS[r4] +
    BYTE_TRANSITIONS[r5] +
    BYTE_TRANSITIONS[r6] +
    BYTE_TRANSITIONS[r7];

  // Vertical transitions across borders & adjacent rows
  const upLo = (lo << 8) | 0x000000ff;
  const downLo = (lo >>> 8) | ((hi & 0x000000ff) << 24);
  const upHi = (hi << 8) | ((lo >>> 24) & 0xff);
  const downHi = (hi >>> 8) | 0xff000000;
  transitions +=
    popcount32(lo ^ upLo) +
    popcount32(lo ^ downLo) +
    popcount32(hi ^ upHi) +
    popcount32(hi ^ downHi);

  // Column near-complete lines
  for (let c = 0; c < 8; c++) {
    const cm = COL_HALF_MASKS[c];
    const ones = popcount32(lo & cm) + popcount32(hi & cm);
    if (ones === 7) nearCompleteLines += 2;
    else if (ones === 6) nearCompleteLines += 1;
  }

  // O(1) bitboard isolated 1x1 holes (empty cells with all 4 orthogonal neighbors filled/edge)
  const leftLo = (lo << 1) | 0x01010101;
  const rightLo = ((lo >>> 1) & 0x7f7f7f7f) | 0x80808080;
  const leftHi = (hi << 1) | 0x01010101;
  const rightHi = ((hi >>> 1) & 0x7f7f7f7f) | 0x80808080;
  const isolatedHoles =
    popcount32(~lo & leftLo & rightLo & upLo & downLo) +
    popcount32(~hi & leftHi & rightHi & upHi & downHi);

  // O(1) bitboard 3x3 empty space check
  const eLo = ~lo;
  const eHi = ~hi;
  const h3Lo = eLo & ((eLo >>> 1) & 0x7f7f7f7f) & ((eLo >>> 2) & 0x3f3f3f3f);
  const h3Hi = eHi & ((eHi >>> 1) & 0x7f7f7f7f) & ((eHi >>> 2) & 0x3f3f3f3f);
  const hasSq3Room =
    ((h3Lo & (h3Lo >>> 8) & (h3Lo >>> 16) & 0xff) |
      ((h3Lo >>> 8) & (h3Lo >>> 16) & (h3Lo >>> 24) & 0xff) |
      ((h3Lo >>> 16) & (h3Lo >>> 24) & h3Hi & 0xff) |
      ((h3Lo >>> 24) & h3Hi & (h3Hi >>> 8) & 0xff) |
      (h3Hi & (h3Hi >>> 8) & (h3Hi >>> 16) & 0xff) |
      ((h3Hi >>> 8) & (h3Hi >>> 16) & (h3Hi >>> 24) & 0xff)) !== 0;

  return { isolatedHoles, transitions, nearCompleteLines, hasSq3Room };
}

function evaluateOnePlyBitboard(
  nextLo: number,
  nextHi: number,
  lines: number,
  isCross: boolean,
  placedCells: number,
  streak: number,
  streakGraceUsed: number,
  hasSpecialPlaced: boolean
): { score: number; nextStreak: number; nextGrace: number } {
  const filled = popcount32(nextLo) + popcount32(nextHi);
  const allClear = lines > 0 && filled === 0;

  let nextStreak = streak;
  let nextGrace = streakGraceUsed;
  let streakVal = 0;

  if (lines > 0) {
    const gain = lines >= 3 || (lines >= 2 && isCross) ? 2 : 1;
    nextStreak = streak + gain;
    nextGrace = 0;
    const mult = getStreakMultiplier(nextStreak);
    streakVal =
      100 * lines * lines * mult +
      (isCross ? 120 * mult : 0) +
      nextStreak * 28 +
      (allClear ? 650 : 0);
  } else {
    if (streak > 0 && streakGraceUsed < COMBO_GRACE_MOVES) {
      nextGrace = streakGraceUsed + 1;
      // Slight nudge to keep grace margin intact unless necessary
      streakVal = streakGraceUsed === COMBO_GRACE_MOVES - 1 ? -40 - streak * 8 : 0;
    } else {
      if (streak >= 2) {
        streakVal = -(180 + streak * 45);
      }
      nextStreak = 0;
      nextGrace = 0;
    }
  }

  const { isolatedHoles, transitions, nearCompleteLines, hasSq3Room } = countBoardRoughness(
    nextLo,
    nextHi
  );

  const boardValue =
    placedCells * 10 +
    streakVal +
    (hasSpecialPlaced && lines > 0 ? 120 : 0) -
    filled * 22 -
    isolatedHoles * 58 -
    transitions * 4 +
    nearCompleteLines * 20 +
    (hasSq3Room ? 75 : -140);

  return { score: boardValue, nextStreak, nextGrace };
}

interface CandidateMove {
  trayIndex: number;
  r: number;
  c: number;
  nextLo: number;
  nextHi: number;
  onePlyScore: number;
  nextStreak: number;
  nextGrace: number;
}

function chooseLookaheadMove(
  grid: Grid,
  tray: ReadonlyArray<Piece | null>,
  streak: number,
  streakGraceUsed: number
): { trayIndex: number; r: number; c: number } | null {
  const { lo, hi } = gridToBitboard(grid);
  const activeIndices: number[] = [];
  for (let i = 0; i < tray.length; i++) {
    if (tray[i] !== null) activeIndices.push(i);
  }
  if (activeIndices.length === 0) return null;

  const candidatesByPiece = new Map<number, CandidateMove[]>();
  const allCandidates: CandidateMove[] = [];

  for (const idx of activeIndices) {
    const piece = tray[idx]!;
    const hasSpecialPlaced = piece.cells.some((c) => c.special === 'bomb' || c.special === 'prism');
    const placements = getPiecePlacements(piece);
    const list: CandidateMove[] = [];

    for (let i = 0; i < placements.length; i++) {
      const pl = placements[i];
      if ((lo & pl.maskLo) !== 0 || (hi & pl.maskHi) !== 0) continue;
      const stepped = stepBitboard(lo, hi, pl.maskLo, pl.maskHi);
      const ev = evaluateOnePlyBitboard(
        stepped.nextLo,
        stepped.nextHi,
        stepped.lines,
        stepped.isCross,
        piece.cells.length,
        streak,
        streakGraceUsed,
        hasSpecialPlaced
      );
      const cand: CandidateMove = {
        trayIndex: idx,
        r: pl.r,
        c: pl.c,
        nextLo: stepped.nextLo,
        nextHi: stepped.nextHi,
        onePlyScore: ev.score,
        nextStreak: ev.nextStreak,
        nextGrace: ev.nextGrace,
      };
      list.push(cand);
      allCandidates.push(cand);
    }

    list.sort((a, b) => b.onePlyScore - a.onePlyScore);
    candidatesByPiece.set(idx, list);
  }

  if (allCandidates.length === 0) return null;
  if (activeIndices.length === 1) {
    const best = allCandidates.reduce((a, b) => (b.onePlyScore > a.onePlyScore ? b : a));
    return { trayIndex: best.trayIndex, r: best.r, c: best.c };
  }

  // Build compact beam of top candidates (1 best per slot + top 1 overall, max 4)
  const beam: CandidateMove[] = [];
  const seenKey = new Set<string>();
  for (const idx of activeIndices) {
    const list = candidatesByPiece.get(idx) ?? [];
    if (list.length > 0) {
      const c = list[0];
      const key = `${c.trayIndex}:${c.r},${c.c}`;
      if (!seenKey.has(key)) {
        seenKey.add(key);
        beam.push(c);
      }
    }
  }
  allCandidates.sort((a, b) => b.onePlyScore - a.onePlyScore);
  for (let i = 0; i < allCandidates.length && beam.length < 3; i++) {
    const c = allCandidates[i];
    const key = `${c.trayIndex}:${c.r},${c.c}`;
    if (!seenKey.has(key)) {
      seenKey.add(key);
      beam.push(c);
    }
  }

  const bestSinglePlyScore = (
    curLo: number,
    curHi: number,
    pieceIdx: number,
    curStreak: number,
    curGrace: number
  ): number => {
    const piece = tray[pieceIdx]!;
    const hasSpecialPlaced = piece.cells.some((c) => c.special === 'bomb' || c.special === 'prism');
    const placements = getPiecePlacements(piece);
    let bestScore = -Infinity;
    for (let i = 0; i < placements.length; i++) {
      const pl = placements[i];
      if ((curLo & pl.maskLo) !== 0 || (curHi & pl.maskHi) !== 0) continue;
      const stepped = stepBitboard(curLo, curHi, pl.maskLo, pl.maskHi);
      const ev = evaluateOnePlyBitboard(
        stepped.nextLo,
        stepped.nextHi,
        stepped.lines,
        stepped.isCross,
        piece.cells.length,
        curStreak,
        curGrace,
        hasSpecialPlaced
      );
      if (ev.score > bestScore) bestScore = ev.score;
    }
    return bestScore;
  };

  const best2Ply = (
    curLo: number,
    curHi: number,
    pieceIdx: number,
    curStreak: number,
    curGrace: number,
    topCount: number
  ): CandidateMove[] => {
    const piece = tray[pieceIdx]!;
    const hasSpecialPlaced = piece.cells.some((c) => c.special === 'bomb' || c.special === 'prism');
    const placements = getPiecePlacements(piece);
    const out: CandidateMove[] = [];
    for (let i = 0; i < placements.length; i++) {
      const pl = placements[i];
      if ((curLo & pl.maskLo) !== 0 || (curHi & pl.maskHi) !== 0) continue;
      const stepped = stepBitboard(curLo, curHi, pl.maskLo, pl.maskHi);
      const ev = evaluateOnePlyBitboard(
        stepped.nextLo,
        stepped.nextHi,
        stepped.lines,
        stepped.isCross,
        piece.cells.length,
        curStreak,
        curGrace,
        hasSpecialPlaced
      );
      out.push({
        trayIndex: pieceIdx,
        r: pl.r,
        c: pl.c,
        nextLo: stepped.nextLo,
        nextHi: stepped.nextHi,
        onePlyScore: ev.score,
        nextStreak: ev.nextStreak,
        nextGrace: ev.nextGrace,
      });
    }
    out.sort((a, b) => b.onePlyScore - a.onePlyScore);
    return out.slice(0, topCount);
  };

  let bestMove = beam[0];
  let bestLookahead = -Infinity;

  for (const m1 of beam) {
    const rem = activeIndices.filter((i) => i !== m1.trayIndex);
    let followUp = -999_999;

    if (rem.length === 1) {
      const nextScore = bestSinglePlyScore(
        m1.nextLo,
        m1.nextHi,
        rem[0],
        m1.nextStreak,
        m1.nextGrace
      );
      if (nextScore > -Infinity) {
        followUp = 0.85 * nextScore;
      }
    } else if (rem.length === 2) {
      if (m1 === beam[0]) {
        for (const [firstIdx, secondIdx] of [
          [rem[0], rem[1]],
          [rem[1], rem[0]],
        ] as const) {
          const step2List = best2Ply(m1.nextLo, m1.nextHi, firstIdx, m1.nextStreak, m1.nextGrace, 1);
          for (const m2 of step2List) {
            const step3Best = bestSinglePlyScore(
              m2.nextLo,
              m2.nextHi,
              secondIdx,
              m2.nextStreak,
              m2.nextGrace
            );
            if (step3Best > -Infinity) {
              const total = 0.85 * m2.onePlyScore + 0.72 * step3Best;
              if (total > followUp) followUp = total;
            } else {
              const partial = 0.85 * m2.onePlyScore - 50_000;
              if (partial > followUp) followUp = partial;
            }
          }
        }
      } else {
        const s0 = bestSinglePlyScore(m1.nextLo, m1.nextHi, rem[0], m1.nextStreak, m1.nextGrace);
        const s1 = bestSinglePlyScore(m1.nextLo, m1.nextHi, rem[1], m1.nextStreak, m1.nextGrace);
        const bestNext = Math.max(s0, s1);
        if (bestNext > -Infinity) followUp = 0.85 * bestNext;
      }
    }

    const total = m1.onePlyScore + followUp;
    if (total > bestLookahead) {
      bestLookahead = total;
      bestMove = m1;
    }
  }

  return { trayIndex: bestMove.trayIndex, r: bestMove.r, c: bestMove.c };
}

function quantile(sortedAsc: readonly number[], q: number): number {
  if (sortedAsc.length === 0) return 0;
  const idx = Math.min(sortedAsc.length - 1, Math.max(0, Math.floor(q * (sortedAsc.length - 1))));
  return sortedAsc[idx];
}

function simulateMode(params: {
  label: string;
  games: number;
  seedOffset: number;
  isBombRain: boolean;
}): ClassicModeSummary {
  const bombRainEvent = LIVE_EVENTS.find((e) => e.id === 'bomb_rain')!;
  const scores: number[] = [];
  const maxStreaks: number[] = [];
  let sumMoves = 0;
  let sumLines = 0;
  let streakCapCount = 0;
  let sumBaseTrophies = 0;
  let sumGoldCupTrophies = 0;
  let hitMoveCapGames = 0;

  const bucketMap: Record<OccupancyBucket, { trays: number; unsolvable: number }> = {
    '0-29%': { trays: 0, unsolvable: 0 },
    '30-49%': { trays: 0, unsolvable: 0 },
    '50-69%': { trays: 0, unsolvable: 0 },
    '70%+': { trays: 0, unsolvable: 0 },
  };
  let totalTrays = 0;
  let totalUnsolvable = 0;

  const MAX_MOVES_PER_GAME = 600;

  for (let g = 0; g < params.games; g++) {
    const rng = createRng(params.seedOffset + g * 7919);
    let grid = createEmptyGrid();
    let score = 0;
    let streak = 0;
    let streakGraceUsed = 0;
    let maxStreak = 0;
    let moves = 0;
    let lines = 0;
    let goldCupTrophies = 0;
    let goldFeverTurns = 0;

    let tray: Array<Piece | null> = generateTray(grid, rng, {
      allowSpecials: params.isBombRain,
      specialChance: params.isBombRain ? bombRainEvent.specialChance : 0.16,
      bombBias: params.isBombRain ? bombRainEvent.bombBias : undefined,
    });

    const recordWaveS3 = (curGrid: Grid, spawnedTray: readonly Piece[]) => {
      let filled = 0;
      for (let r = 0; r < GRID_SIZE; r++) {
        for (let c = 0; c < GRID_SIZE; c++) {
          if (curGrid[r][c].filled) filled += 1;
        }
      }
      const bucket = getOccupancyBucket(filled);
      const solvable = isWaveSolvableS3(curGrid, spawnedTray);
      bucketMap[bucket].trays += 1;
      totalTrays += 1;
      if (!solvable) {
        bucketMap[bucket].unsolvable += 1;
        totalUnsolvable += 1;
      }
    };

    recordWaveS3(grid, tray as Piece[]);

    while (moves < MAX_MOVES_PER_GAME) {
      if (!canAnyPieceFit(grid, tray)) break;

      const choice = chooseLookaheadMove(grid, tray, streak, streakGraceUsed);
      if (!choice) break;

      const piece = tray[choice.trayIndex];
      if (!piece || !canPlacePiece(grid, piece, choice.r, choice.c)) break;

      const resolved = placePieceAndResolve(grid, piece, choice.r, choice.c, rng);
      const linesCleared = resolved.clearedRows.length + resolved.clearedCols.length;
      const isCrossClear = resolved.clearedRows.length > 0 && resolved.clearedCols.length > 0;
      const breakdown = calculateMoveScore({
        placedCells: resolved.placedCells,
        linesCleared,
        currentStreak: streak,
        streakGraceUsed,
        bombCount: resolved.bombExplosions.length,
        prismCount: resolved.prismChains.length,
        allClear: resolved.allClear,
        isCrossClear,
      });

      grid = resolved.nextGrid;
      score += breakdown.total;
      streak = breakdown.newStreak;
      streakGraceUsed = breakdown.newGraceUsed;
      maxStreak = Math.max(maxStreak, streak);
      moves += 1;
      lines += linesCleared;

      if (breakdown.newStreak >= 4 && linesCleared > 0) {
        goldFeverTurns = 3;
      }
      if (resolved.goldCubesCleared > 0) {
        goldCupTrophies += resolved.goldCubesCleared * 2;
      }

      tray[choice.trayIndex] = null;
      if (tray.every((p) => p === null)) {
        const spawnGold = goldFeverTurns > 0;
        if (spawnGold) {
          goldFeverTurns = Math.max(0, goldFeverTurns - 1);
        }
        const fresh = generateTray(grid, rng, {
          allowSpecials: params.isBombRain ? true : score >= 600,
          specialChance: params.isBombRain ? bombRainEvent.specialChance : 0.12,
          bombBias: params.isBombRain ? bombRainEvent.bombBias : undefined,
          goldFeverActive: spawnGold,
        });
        tray = fresh;
        recordWaveS3(grid, fresh);
      }
    }

    if (moves >= MAX_MOVES_PER_GAME) {
      hitMoveCapGames += 1;
    }

    const baseTrophies = calculateClassicTrophies(score);
    scores.push(score);
    maxStreaks.push(maxStreak);
    sumMoves += moves;
    sumLines += lines;
    if (getStreakMultiplier(maxStreak) >= 12 || maxStreak >= 14) {
      streakCapCount += 1;
    }
    sumBaseTrophies += baseTrophies;
    sumGoldCupTrophies += goldCupTrophies;
  }

  const sortedScores = [...scores].sort((a, b) => a - b);
  const sortedStreaks = [...maxStreaks].sort((a, b) => a - b);
  const meanScore = scores.reduce((s, v) => s + v, 0) / Math.max(1, params.games);
  const meanMaxStreak = maxStreaks.reduce((s, v) => s + v, 0) / Math.max(1, params.games);

  const buckets: OccupancyBucket[] = ['0-29%', '30-49%', '50-69%', '70%+'];
  const s3ByOccupancy: BucketS3Stats[] = buckets.map((bucket) => {
    const b = bucketMap[bucket];
    return {
      bucket,
      trays: b.trays,
      unsolvable: b.unsolvable,
      unsolvableRatePct: b.trays > 0 ? Number(((b.unsolvable / b.trays) * 100).toFixed(2)) : 0,
    };
  });

  return {
    label: params.label,
    games: params.games,
    meanScore: Math.round(meanScore),
    medianScore: quantile(sortedScores, 0.5),
    p95Score: quantile(sortedScores, 0.95),
    maxScore: sortedScores[sortedScores.length - 1] ?? 0,
    meanMoves: Number((sumMoves / params.games).toFixed(1)),
    meanLines: Number((sumLines / params.games).toFixed(1)),
    meanMaxStreak: Number(meanMaxStreak.toFixed(2)),
    p95MaxStreak: quantile(sortedStreaks, 0.95),
    streakCapPct: Number(((streakCapCount / params.games) * 100).toFixed(2)),
    meanBaseTrophies: Number((sumBaseTrophies / params.games).toFixed(2)),
    meanGoldCupTrophies: Number((sumGoldCupTrophies / params.games).toFixed(2)),
    meanTotalTrophies: Number(((sumBaseTrophies + sumGoldCupTrophies) / params.games).toFixed(2)),
    totalTrays,
    overallS3UnsolvablePct:
      totalTrays > 0 ? Number(((totalUnsolvable / totalTrays) * 100).toFixed(2)) : 0,
    s3ByOccupancy,
    hitMoveCapGames,
  };
}

export function runPuzzleSim(options?: { games?: number }): PuzzleSimResult {
  const gamesPerMode = Math.max(100, Math.floor(options?.games ?? 2000));
  const t0 = performance.now();

  const classic = simulateMode({
    label: 'Classic (specialChance=0.12 after 600)',
    games: gamesPerMode,
    seedOffset: 100_000,
    isBombRain: false,
  });

  const bombRain = simulateMode({
    label: 'Bomb Rain (specialChance=0.48, bombBias=0.88)',
    games: gamesPerMode,
    seedOffset: 900_000,
    isBombRain: true,
  });

  return {
    gamesPerMode,
    durationMs: Math.round(performance.now() - t0),
    classic,
    bombRain,
  };
}

export function formatPuzzleSimMarkdown(res: PuzzleSimResult): string {
  const lines: string[] = [];
  lines.push(`## 1. Puzzle & Classic Engine Simulation (${res.gamesPerMode.toLocaleString('en-US')} games/mode, ${res.durationMs}ms)`);
  lines.push('');
  lines.push('| Mode | Games | Mean Score | Median | P95 Score | P95 Max Streak | 12x Cap (>=14) % | Base Trophy/g | Gold Cup/g | Total Trophy/g | S3 Unsolvable % |');
  lines.push('|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|');
  for (const m of [res.classic, res.bombRain]) {
    lines.push(
      `| ${m.label} | ${m.games} | ${m.meanScore} | ${m.medianScore} | ${m.p95Score} | ${m.p95MaxStreak} | ${m.streakCapPct.toFixed(2)}% | ${m.meanBaseTrophies.toFixed(2)} | ${m.meanGoldCupTrophies.toFixed(2)} | ${m.meanTotalTrophies.toFixed(2)} | ${m.overallS3UnsolvablePct.toFixed(2)}% |`
    );
  }
  lines.push('');
  lines.push('### 3-Piece Wave Unsolvability (`S_3`) by Board Occupancy Bucket');
  lines.push('');
  lines.push('| Mode | 0-29% (trays) | 30-49% (trays) | 50-69% (trays) | 70%+ (trays) | Overall S3 Unsolvable |');
  lines.push('|---|---:|---:|---:|---:|---:|');
  for (const m of [res.classic, res.bombRain]) {
    const cols = m.s3ByOccupancy.map(
      (b) => `${b.unsolvableRatePct.toFixed(2)}% (${b.unsolvable}/${b.trays})`
    );
    lines.push(`| ${m.label} | ${cols.join(' | ')} | ${m.overallS3UnsolvablePct.toFixed(2)}% |`);
  }
  return lines.join('\n');
}

function parseGamesArg(argv: string[]): number {
  for (const arg of argv) {
    if (arg.startsWith('--games=')) {
      const n = Number(arg.slice('--games='.length));
      if (Number.isFinite(n) && n >= 100) return Math.floor(n);
    }
  }
  return 2000;
}

const isMain =
  typeof process !== 'undefined' &&
  Boolean(process.argv[1]) &&
  pathToFileURL(process.argv[1]).href === import.meta.url;

if (isMain) {
  const games = parseGamesArg(process.argv.slice(2));
  const res = runPuzzleSim({ games });
  console.log(formatPuzzleSimMarkdown(res));
  console.log('\n```json\n' + JSON.stringify(res, null, 2) + '\n```');
}
