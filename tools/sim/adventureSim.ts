import { pathToFileURL } from 'node:url';
import {
  canAnyPieceFit,
  canPlacePiece,
  countRemainingIce,
  placePieceAndResolve,
} from '../../src/engine/board';
import { generateTray, rotatePiece90 } from '../../src/engine/pieces';
import { createRng } from '../../src/engine/rng';
import {
  calculateMoveScore,
  COMBO_GRACE_MOVES,
  getStreakMultiplier,
} from '../../src/engine/scoring';
import { GRID_SIZE, Grid, Piece } from '../../src/engine/types';
import {
  ADVENTURE_LEVELS,
  AdventureLevel,
  calculateAdventureStars,
} from '../../src/systems/levels';

export interface AdventureLevelReport {
  id: number;
  name: string;
  worldId: string;
  maxMoves: number | null;
  targetScore: number;
  targetLines: number;
  targetIceBreak: number;
  attempts: number;
  clearRate0AbPct: number;
  clearRate1AbPct: number;
  flaggedBelow35Pct: boolean;
  star1Pct0Ab: number;
  star2Pct0Ab: number;
  star3Pct0Ab: number;
  star1Pct1Ab: number;
  star2Pct1Ab: number;
  star3Pct1Ab: number;
  topFailReason0Ab: 'none' | 'deadlock' | 'maxMoves';
  failDeadlock0Ab: number;
  failMaxMoves0Ab: number;
  topFailReason1Ab: 'none' | 'deadlock' | 'maxMoves';
  failDeadlock1Ab: number;
  failMaxMoves1Ab: number;
  meanMovesOnWin0Ab: number;
  meanScore0Ab: number;
  usedRotate1Ab: number;
  usedReroll1Ab: number;
}

export interface AdventureSimResult {
  attemptsPerLevel: number;
  totalAttempts: number;
  durationMs: number;
  flaggedLevelIds0Ab: number[];
  flaggedLevelIds1Ab: number[];
  levels: AdventureLevelReport[];
}

interface BitPlacement {
  r: number;
  c: number;
  maskLo: number;
  maskHi: number;
  bombOffsets: Array<{ dr: number; dc: number }>;
  hasPrism: boolean;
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

// Precompute 3x3 blast masks for every cell (0..63)
const BLAST_3X3_LO: number[] = new Array(64).fill(0);
const BLAST_3X3_HI: number[] = new Array(64).fill(0);
for (let r = 0; r < 8; r++) {
  for (let c = 0; c < 8; c++) {
    let bLo = 0;
    let bHi = 0;
    for (let dr = -1; dr <= 1; dr++) {
      for (let dc = -1; dc <= 1; dc++) {
        const nr = r + dr;
        const nc = c + dc;
        if (nr >= 0 && nr < 8 && nc >= 0 && nc < 8) {
          if (nr < 4) bLo |= 1 << (nr * 8 + nc);
          else bHi |= 1 << ((nr - 4) * 8 + nc);
        }
      }
    }
    BLAST_3X3_LO[r * 8 + c] = bLo | 0;
    BLAST_3X3_HI[r * 8 + c] = bHi | 0;
  }
}

const PLACEMENTS_CACHE = new Map<string, readonly BitPlacement[]>();

function getPiecePlacements(piece: Piece): readonly BitPlacement[] {
  const sig = piece.cells.map((c) => `${c.r},${c.c}:${c.special ?? 'n'}`).join('|');
  const key = `${piece.shapeId}:${piece.width}x${piece.height}:${sig}`;
  const cached = PLACEMENTS_CACHE.get(key);
  if (cached) return cached;

  const bombOffsets: Array<{ dr: number; dc: number }> = [];
  let hasPrism = false;
  for (const cell of piece.cells) {
    if (cell.special === 'bomb') bombOffsets.push({ dr: cell.r, dc: cell.c });
    if (cell.special === 'prism') hasPrism = true;
  }

  const list: BitPlacement[] = [];
  for (let r = 0; r <= GRID_SIZE - piece.height; r++) {
    for (let c = 0; c <= GRID_SIZE - piece.width; c++) {
      let maskLo = 0;
      let maskHi = 0;
      for (const cell of piece.cells) {
        const cr = r + cell.r;
        const cc = c + cell.c;
        if (cr < 4) maskLo |= 1 << (cr * 8 + cc);
        else maskHi |= 1 << ((cr - 4) * 8 + cc);
      }
      list.push({ r, c, maskLo: maskLo | 0, maskHi: maskHi | 0, bombOffsets, hasPrism });
    }
  }
  PLACEMENTS_CACHE.set(key, list);
  return list;
}

function popcount32(n: number): number {
  let x = n >>> 0;
  x = x - ((x >>> 1) & 0x55555555);
  x = (x & 0x33333333) + ((x >>> 2) & 0x33333333);
  return Math.imul((x + (x >>> 4)) & 0x0f0f0f0f, 0x01010101) >>> 24;
}

interface BoardMasks {
  lo: number;
  hi: number;
  iceLo: number;
  iceHi: number;
  bombLo: number;
  bombHi: number;
  prismLo: number;
  prismHi: number;
}

function extractBoardMasks(grid: Grid): BoardMasks {
  let lo = 0;
  let hi = 0;
  let iceLo = 0;
  let iceHi = 0;
  let bombLo = 0;
  let bombHi = 0;
  let prismLo = 0;
  let prismHi = 0;

  for (let r = 0; r < GRID_SIZE; r++) {
    const row = grid[r];
    for (let c = 0; c < GRID_SIZE; c++) {
      const cell = row[c];
      if (!cell.filled) continue;
      if (r < 4) {
        const bit = 1 << (r * 8 + c);
        lo |= bit;
        if (cell.special === 'ice' && (cell.iceHp ?? 2) > 1) iceLo |= bit;
        else if (cell.special === 'bomb') bombLo |= bit;
        else if (cell.special === 'prism') prismLo |= bit;
      } else {
        const bit = 1 << ((r - 4) * 8 + c);
        hi |= bit;
        if (cell.special === 'ice' && (cell.iceHp ?? 2) > 1) iceHi |= bit;
        else if (cell.special === 'bomb') bombHi |= bit;
        else if (cell.special === 'prism') prismHi |= bit;
      }
    }
  }

  return {
    lo: lo | 0,
    hi: hi | 0,
    iceLo: iceLo | 0,
    iceHi: iceHi | 0,
    bombLo: bombLo | 0,
    bombHi: bombHi | 0,
    prismLo: prismLo | 0,
    prismHi: prismHi | 0,
  };
}

interface MoveEval {
  trayIndex: number;
  r: number;
  c: number;
  score: number;
  clearsLine: boolean;
  iceHit: number;
  immediateWin: boolean;
  nextLo: number;
  nextHi: number;
  nextIceLo: number;
  nextIceHi: number;
}

function evaluateAdventureMove(
  masks: BoardMasks,
  piece: Piece,
  trayIndex: number,
  pl: BitPlacement,
  otherPieces: readonly Piece[],
  level: AdventureLevel,
  curScore: number,
  curLines: number,
  curIceBroken: number,
  streak: number,
  streakGraceUsed: number,
  movesUsed: number
): MoveEval {
  const pLo = (masks.lo | pl.maskLo) | 0;
  const pHi = (masks.hi | pl.maskHi) | 0;

  let curBombLo = masks.bombLo;
  let curBombHi = masks.bombHi;
  for (const bo of pl.bombOffsets) {
    const br = pl.r + bo.dr;
    const bc = pl.c + bo.dc;
    if (br < 4) curBombLo |= 1 << (br * 8 + bc);
    else curBombHi |= 1 << ((br - 4) * 8 + bc);
  }

  let clearRows = 0;
  let clearCols = 0;
  let strikeLo = 0;
  let strikeHi = 0;

  for (let r = 0; r < 4; r++) {
    const rm = ROW_MASKS[r];
    if ((pLo & rm) === rm) {
      clearRows += 1;
      strikeLo |= rm;
    }
    if ((pHi & rm) === rm) {
      clearRows += 1;
      strikeHi |= rm;
    }
  }

  const colAnd = pLo & pHi;
  for (let c = 0; c < GRID_SIZE; c++) {
    const cm = COL_HALF_MASKS[c];
    if ((colAnd & cm) === cm) {
      clearCols += 1;
      strikeLo |= cm;
      strikeHi |= cm;
    }
  }

  const linesCleared = clearRows + clearCols;
  const isCrossClear = clearRows > 0 && clearCols > 0;

  // Triggered bombs inside cleared lines
  let bombCount = 0;
  const triggeredBombsLo = strikeLo & curBombLo;
  const triggeredBombsHi = strikeHi & curBombHi;
  if (triggeredBombsLo !== 0) {
    for (let bit = 0; bit < 32; bit++) {
      if ((triggeredBombsLo & (1 << bit)) !== 0) {
        bombCount += 1;
        strikeLo |= BLAST_3X3_LO[bit];
        strikeHi |= BLAST_3X3_HI[bit];
      }
    }
  }
  if (triggeredBombsHi !== 0) {
    for (let bit = 0; bit < 32; bit++) {
      if ((triggeredBombsHi & (1 << bit)) !== 0) {
        bombCount += 1;
        strikeLo |= BLAST_3X3_LO[32 + bit];
        strikeHi |= BLAST_3X3_HI[32 + bit];
      }
    }
  }

  const triggeredPrisms =
    linesCleared > 0
      ? popcount32(strikeLo & masks.prismLo) +
        popcount32(strikeHi & masks.prismHi) +
        (pl.hasPrism ? 1 : 0)
      : 0;

  // Ice hit by lines or bombs (note: ice with HP=2 thaws to filled normal block on 1st hit!)
  const iceHitLo = strikeLo & masks.iceLo;
  const iceHitHi = strikeHi & masks.iceHi;
  const iceHit = popcount32(iceHitLo) + popcount32(iceHitHi);

  const nextIceLo = (masks.iceLo & ~iceHitLo) | 0;
  const nextIceHi = (masks.iceHi & ~iceHitHi) | 0;

  // Thawed ice stays filled; all other struck cells empty out
  const clearedCellsLo = strikeLo & ~masks.iceLo;
  const clearedCellsHi = strikeHi & ~masks.iceHi;
  const nextLo = (pLo & ~clearedCellsLo) | 0;
  const nextHi = (pHi & ~clearedCellsHi) | 0;
  const filled = popcount32(nextLo) + popcount32(nextHi);
  const allClear = linesCleared > 0 && filled === 0;

  const breakdown = calculateMoveScore({
    placedCells: piece.cells.length,
    linesCleared,
    currentStreak: streak,
    streakGraceUsed,
    bombCount,
    prismCount: triggeredPrisms * 2,
    allClear,
    isCrossClear,
  });

  const nextScore = curScore + breakdown.total;
  const nextLines = curLines + linesCleared;
  const nextIceBroken = curIceBroken + iceHit;
  const remIceCount = popcount32(nextIceLo) + popcount32(nextIceHi);

  const immediateWin =
    nextScore >= level.targetScore &&
    nextLines >= level.targetLines &&
    (level.targetIceBreak === 0 || nextIceBroken >= level.targetIceBreak || remIceCount === 0);

  if (immediateWin) {
    return {
      trayIndex,
      r: pl.r,
      c: pl.c,
      score: 1_000_000 + nextScore,
      clearsLine: linesCleared > 0,
      iceHit,
      immediateWin: true,
      nextLo,
      nextHi,
      nextIceLo,
      nextIceHi,
    };
  }

  const needScore = Math.max(0, level.targetScore - curScore);
  const needLines = Math.max(0, level.targetLines - curLines);
  const needIce = Math.max(0, level.targetIceBreak - curIceBroken);
  const movesLeft = level.maxMoves ? Math.max(1, level.maxMoves - movesUsed) : 99;
  const urgency = level.maxMoves ? Math.max(1, 14 / movesLeft) : 1;

  // Reward filling lines that already hold ice or bombs when ice still needed
  let iceSetupBonus = 0;
  let lineSetupBonus = 0;
  for (let r = 0; r < 8; r++) {
    const rowMask = r < 4 ? (nextLo >>> (r * 8)) & 0xff : (nextHi >>> ((r - 4) * 8)) & 0xff;
    const iceRowMask = r < 4 ? (nextIceLo >>> (r * 8)) & 0xff : (nextIceHi >>> ((r - 4) * 8)) & 0xff;
    const cnt = popcount32(rowMask);
    if (cnt >= 6) lineSetupBonus += cnt === 7 ? 38 : 16;
    if (needIce > 0 && iceRowMask !== 0 && cnt >= 4) {
      iceSetupBonus += cnt * 8;
    }
  }
  for (let c = 0; c < 8; c++) {
    const cm = COL_HALF_MASKS[c];
    const cnt = popcount32(nextLo & cm) + popcount32(nextHi & cm);
    const hasIce = ((nextIceLo & cm) | (nextIceHi & cm)) !== 0;
    if (cnt >= 6) lineSetupBonus += cnt === 7 ? 38 : 16;
    if (needIce > 0 && hasIce && cnt >= 4) {
      iceSetupBonus += cnt * 8;
    }
  }

  // Anti-deadlock check for remaining tray pieces
  let remainingFitCount = 0;
  for (const op of otherPieces) {
    const ops = getPiecePlacements(op);
    for (let i = 0; i < ops.length; i++) {
      const opl = ops[i];
      if ((nextLo & opl.maskLo) === 0 && (nextHi & opl.maskHi) === 0) {
        remainingFitCount += 1;
        break;
      }
    }
  }
  const deadlockPenalty =
    otherPieces.length > 0 && remainingFitCount === 0
      ? -120_000
      : (otherPieces.length - remainingFitCount) * -600;

  let streakPenalty = 0;
  if (linesCleared === 0 && streak > 0) {
    if (streakGraceUsed >= COMBO_GRACE_MOVES) {
      streakPenalty = -(220 + streak * 55) * (needScore > 0 ? urgency : 1);
    } else if (streakGraceUsed === COMBO_GRACE_MOVES - 1) {
      streakPenalty = -(60 + streak * 14);
    }
  }

  const scoreWeight = needScore > 0 ? 0.55 * urgency : 0.15;
  const lineWeight = needLines > 0 ? 180 * urgency : 65;
  const iceWeight = needIce > 0 ? 480 : 30;
  const nextMult = linesCleared > 0 ? getStreakMultiplier(breakdown.newStreak) : 1;

  const h =
    breakdown.total * scoreWeight +
    linesCleared * lineWeight +
    (linesCleared >= 2 ? 120 * linesCleared * (needScore > 0 ? 1.4 : 1) : 0) +
    (isCrossClear ? 140 : 0) +
    (linesCleared > 0 ? nextMult * 18 : 0) +
    Math.min(needIce, iceHit) * iceWeight +
    bombCount * 220 +
    triggeredPrisms * 130 +
    iceSetupBonus +
    lineSetupBonus +
    streakPenalty +
    deadlockPenalty -
    filled * (level.maxMoves ? 14 : 20);

  return {
    trayIndex,
    r: pl.r,
    c: pl.c,
    score: h,
    clearsLine: linesCleared > 0,
    iceHit,
    immediateWin: false,
    nextLo,
    nextHi,
    nextIceLo,
    nextIceHi,
  };
}

function findBestMoveForTray(
  grid: Grid,
  tray: ReadonlyArray<Piece | null>,
  level: AdventureLevel,
  score: number,
  linesTotal: number,
  iceBrokenTotal: number,
  streak: number,
  streakGraceUsed: number,
  movesUsed: number
): MoveEval | null {
  const masks = extractBoardMasks(grid);
  const activeIndices: number[] = [];
  for (let i = 0; i < tray.length; i++) {
    if (tray[i] !== null) activeIndices.push(i);
  }
  if (activeIndices.length === 0) return null;

  let best: MoveEval | null = null;
  for (const idx of activeIndices) {
    const piece = tray[idx]!;
    const otherPieces: Piece[] = [];
    for (const j of activeIndices) {
      if (j !== idx) otherPieces.push(tray[j]!);
    }
    const placements = getPiecePlacements(piece);
    for (let i = 0; i < placements.length; i++) {
      const pl = placements[i];
      if ((masks.lo & pl.maskLo) !== 0 || (masks.hi & pl.maskHi) !== 0) continue;
      const ev = evaluateAdventureMove(
        masks,
        piece,
        idx,
        pl,
        otherPieces,
        level,
        score,
        linesTotal,
        iceBrokenTotal,
        streak,
        streakGraceUsed,
        movesUsed
      );
      if (!best || ev.score > best.score) {
        best = ev;
        if (best.immediateWin) return best;
      }
    }
  }
  return best;
}

function isSymmetricShape(piece: Piece): boolean {
  if (piece.shapeId === 'dot' || piece.shapeId === 'sq2' || piece.shapeId === 'sq3') return true;
  const rotated = rotatePiece90(piece);
  const sig = (p: Piece) =>
    p.cells
      .map((c) => `${c.r},${c.c}`)
      .sort()
      .join('|');
  return sig(piece) === sig(rotated);
}

function runSingleAttempt(
  level: AdventureLevel,
  seed: number,
  allowEmergencyAbility: boolean
): {
  won: boolean;
  stars: 0 | 1 | 2 | 3;
  score: number;
  movesUsed: number;
  failReason: 'none' | 'deadlock' | 'maxMoves';
  usedRotate: boolean;
  usedReroll: boolean;
} {
  const rng = createRng(seed);
  let grid = level.buildInitialGrid();
  let score = 0;
  let linesTotal = 0;
  let iceBrokenTotal = 0;
  let streak = 0;
  let streakGraceUsed = 0;
  let movesUsed = 0;
  let goldFeverTurns = 0;
  let abilityLeft = allowEmergencyAbility ? 1 : 0;
  let usedRotate = false;
  let usedReroll = false;

  let tray: Array<Piece | null> = generateTray(grid, rng, {
    allowSpecials: level.allowSpecials,
    specialChance: 0.16,
  });

  const tryUseRotate = (requireClearOrWin = false): boolean => {
    let bestIdx = -1;
    let bestRotatedPiece: Piece | null = null;
    let bestScore = -Infinity;

    for (let i = 0; i < tray.length; i++) {
      const p = tray[i];
      if (!p || isSymmetricShape(p)) continue;
      const rot = rotatePiece90(p);
      const testTray = tray.map((item, idx) => (idx === i ? rot : item));
      const ev = findBestMoveForTray(
        grid,
        testTray,
        level,
        score,
        linesTotal,
        iceBrokenTotal,
        streak,
        streakGraceUsed,
        movesUsed
      );
      if (!ev) continue;
      if (requireClearOrWin && !ev.immediateWin && !ev.clearsLine && ev.iceHit === 0) {
        continue;
      }
      if (ev.score > bestScore) {
        bestScore = ev.score;
        bestIdx = i;
        bestRotatedPiece = rot;
      }
    }

    if (bestIdx >= 0 && bestRotatedPiece) {
      tray[bestIdx] = bestRotatedPiece;
      abilityLeft = 0;
      usedRotate = true;
      return true;
    }
    return false;
  };

  const triggerReroll = () => {
    const spawnGold = goldFeverTurns > 0;
    if (spawnGold) {
      goldFeverTurns = Math.max(0, goldFeverTurns - 1);
    }
    tray = generateTray(grid, rng, {
      allowSpecials: level.allowSpecials,
      specialChance: 0.18,
      goldFeverActive: spawnGold,
    });
    abilityLeft = 0;
    usedReroll = true;
  };

  while (true) {
    if (!canAnyPieceFit(grid, tray)) {
      if (abilityLeft > 0) {
        if (!tryUseRotate()) {
          triggerReroll();
        }
        if (!canAnyPieceFit(grid, tray)) {
          return {
            won: false,
            stars: 0,
            score,
            movesUsed,
            failReason: 'deadlock',
            usedRotate,
            usedReroll,
          };
        }
      } else {
        return {
          won: false,
          stars: 0,
          score,
          movesUsed,
          failReason: 'deadlock',
          usedRotate,
          usedReroll,
        };
      }
    }

    let choice = findBestMoveForTray(
      grid,
      tray,
      level,
      score,
      linesTotal,
      iceBrokenTotal,
      streak,
      streakGraceUsed,
      movesUsed
    );

    if (!choice) {
      return {
        won: false,
        stars: 0,
        score,
        movesUsed,
        failReason: 'deadlock',
        usedRotate,
        usedReroll,
      };
    }

    // Tactical emergency use near maxMoves when current options cannot win or break stall
    if (abilityLeft > 0 && level.maxMoves && !choice.immediateWin) {
      const movesLeft = level.maxMoves - movesUsed;
      const unmetNeed =
        score < level.targetScore ||
        linesTotal < level.targetLines ||
        (level.targetIceBreak > 0 && iceBrokenTotal < level.targetIceBreak && countRemainingIce(grid) > 0);
      if (unmetNeed && ((movesLeft === 1) || (movesLeft <= 3 && !choice.clearsLine))) {
        if (!tryUseRotate(true)) {
          triggerReroll();
        }
        if (!canAnyPieceFit(grid, tray)) {
          return {
            won: false,
            stars: 0,
            score,
            movesUsed,
            failReason: 'deadlock',
            usedRotate,
            usedReroll,
          };
        }
        choice = findBestMoveForTray(
          grid,
          tray,
          level,
          score,
          linesTotal,
          iceBrokenTotal,
          streak,
          streakGraceUsed,
          movesUsed
        );
        if (!choice) {
          return {
            won: false,
            stars: 0,
            score,
            movesUsed,
            failReason: 'deadlock',
            usedRotate,
            usedReroll,
          };
        }
      }
    }

    const piece = tray[choice.trayIndex];
    if (!piece || !canPlacePiece(grid, piece, choice.r, choice.c)) {
      return {
        won: false,
        stars: 0,
        score,
        movesUsed,
        failReason: 'deadlock',
        usedRotate,
        usedReroll,
      };
    }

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
    linesTotal += linesCleared;
    iceBrokenTotal += resolved.iceBroken;
    movesUsed += 1;
    streak = breakdown.newStreak;
    streakGraceUsed = breakdown.newGraceUsed;

    if (breakdown.newStreak >= 4 && linesCleared > 0) {
      goldFeverTurns = 3;
    }

    const iceMet =
      level.targetIceBreak === 0 ||
      iceBrokenTotal >= level.targetIceBreak ||
      countRemainingIce(grid) === 0;
    if (score >= level.targetScore && linesTotal >= level.targetLines && iceMet) {
      const stars = calculateAdventureStars(level, score, movesUsed);
      return {
        won: true,
        stars,
        score,
        movesUsed,
        failReason: 'none',
        usedRotate,
        usedReroll,
      };
    }

    if (level.maxMoves && movesUsed >= level.maxMoves) {
      return {
        won: false,
        stars: 0,
        score,
        movesUsed,
        failReason: 'maxMoves',
        usedRotate,
        usedReroll,
      };
    }

    tray[choice.trayIndex] = null;
    if (tray.every((p) => p === null)) {
      const spawnGold = goldFeverTurns > 0;
      if (spawnGold) {
        goldFeverTurns = Math.max(0, goldFeverTurns - 1);
      }
      tray = generateTray(grid, rng, {
        allowSpecials: level.allowSpecials,
        specialChance: 0.18,
        goldFeverActive: spawnGold,
      });
    }
  }
}

export function runAdventureSim(options?: { attemptsPerLevel?: number }): AdventureSimResult {
  const attemptsPerLevel = Math.max(50, Math.floor(options?.attemptsPerLevel ?? 1000));
  const t0 = performance.now();

  const reports: AdventureLevelReport[] = [];
  const flaggedLevelIds0Ab: number[] = [];
  const flaggedLevelIds1Ab: number[] = [];

  for (const level of ADVENTURE_LEVELS) {
    let wins0 = 0;
    let stars0 = [0, 0, 0];
    let failDeadlock0 = 0;
    let failMaxMoves0 = 0;
    let winMovesSum0 = 0;
    let scoreSum0 = 0;

    let wins1 = 0;
    let stars1 = [0, 0, 0];
    let failDeadlock1 = 0;
    let failMaxMoves1 = 0;
    let usedRotate1 = 0;
    let usedReroll1 = 0;

    for (let i = 0; i < attemptsPerLevel; i++) {
      const seed = level.id * 100_003 + i * 7919 + 42;
      const r0 = runSingleAttempt(level, seed, false);
      scoreSum0 += r0.score;
      if (r0.won) {
        wins0 += 1;
        winMovesSum0 += r0.movesUsed;
        stars0[r0.stars - 1] += 1;
      } else if (r0.failReason === 'maxMoves') {
        failMaxMoves0 += 1;
      } else {
        failDeadlock0 += 1;
      }

      const r1 = runSingleAttempt(level, seed, true);
      if (r1.usedRotate) usedRotate1 += 1;
      if (r1.usedReroll) usedReroll1 += 1;
      if (r1.won) {
        wins1 += 1;
        stars1[r1.stars - 1] += 1;
      } else if (r1.failReason === 'maxMoves') {
        failMaxMoves1 += 1;
      } else {
        failDeadlock1 += 1;
      }
    }

    const clearRate0AbPct = Number(((wins0 / attemptsPerLevel) * 100).toFixed(1));
    const clearRate1AbPct = Number(((wins1 / attemptsPerLevel) * 100).toFixed(1));
    const flaggedBelow35Pct = clearRate0AbPct < 35;
    if (flaggedBelow35Pct) flaggedLevelIds0Ab.push(level.id);
    if (clearRate1AbPct < 35) flaggedLevelIds1Ab.push(level.id);

    const starPct = (arr: number[], wins: number, idx: number) =>
      wins > 0 ? Number(((arr[idx] / wins) * 100).toFixed(1)) : 0;

    const topFailReason0Ab: 'none' | 'deadlock' | 'maxMoves' =
      failDeadlock0 === 0 && failMaxMoves0 === 0
        ? 'none'
        : failMaxMoves0 >= failDeadlock0
          ? 'maxMoves'
          : 'deadlock';

    const topFailReason1Ab: 'none' | 'deadlock' | 'maxMoves' =
      failDeadlock1 === 0 && failMaxMoves1 === 0
        ? 'none'
        : failMaxMoves1 >= failDeadlock1
          ? 'maxMoves'
          : 'deadlock';

    reports.push({
      id: level.id,
      name: level.title,
      worldId: level.worldId,
      maxMoves: level.maxMoves ?? null,
      targetScore: level.targetScore,
      targetLines: level.targetLines,
      targetIceBreak: level.targetIceBreak,
      attempts: attemptsPerLevel,
      clearRate0AbPct,
      clearRate1AbPct,
      flaggedBelow35Pct,
      star1Pct0Ab: starPct(stars0, wins0, 0),
      star2Pct0Ab: starPct(stars0, wins0, 1),
      star3Pct0Ab: starPct(stars0, wins0, 2),
      star1Pct1Ab: starPct(stars1, wins1, 0),
      star2Pct1Ab: starPct(stars1, wins1, 1),
      star3Pct1Ab: starPct(stars1, wins1, 2),
      topFailReason0Ab,
      failDeadlock0Ab: failDeadlock0,
      failMaxMoves0Ab: failMaxMoves0,
      topFailReason1Ab,
      failDeadlock1Ab: failDeadlock1,
      failMaxMoves1Ab: failMaxMoves1,
      meanMovesOnWin0Ab: wins0 > 0 ? Number((winMovesSum0 / wins0).toFixed(1)) : 0,
      meanScore0Ab: Math.round(scoreSum0 / attemptsPerLevel),
      usedRotate1Ab: usedRotate1,
      usedReroll1Ab: usedReroll1,
    });
  }

  return {
    attemptsPerLevel,
    totalAttempts: attemptsPerLevel * ADVENTURE_LEVELS.length,
    durationMs: Math.round(performance.now() - t0),
    flaggedLevelIds0Ab,
    flaggedLevelIds1Ab,
    levels: reports,
  };
}

export function formatAdventureSimMarkdown(res: AdventureSimResult): string {
  const lines: string[] = [];
  lines.push(
    `## 2. Adventure 20-Level Simulation (${res.attemptsPerLevel.toLocaleString('en-US')} attempts/level = ${res.totalAttempts.toLocaleString('en-US')} attempts/mode, ${res.durationMs}ms)`
  );
  lines.push('');
  lines.push(
    '| Lv | Name | MaxMoves | Target (Score/Lines/Ice) | Clear 0Ab% | Clear 1Ab% | 1★/2★/3★ (0Ab) | Top Fail (0Ab) | Flag |'
  );
  lines.push('|---:|---|---:|---|---:|---:|---|---|---|');

  for (const lv of res.levels) {
    const mm = lv.maxMoves !== null ? String(lv.maxMoves) : '∞';
    const tgt = `${lv.targetScore}/${lv.targetLines}/${lv.targetIceBreak}`;
    const stars = `${lv.star1Pct0Ab.toFixed(0)}/${lv.star2Pct0Ab.toFixed(0)}/${lv.star3Pct0Ab.toFixed(0)}%`;
    const fail =
      lv.topFailReason0Ab === 'none'
        ? 'none'
        : `${lv.topFailReason0Ab} (DL:${lv.failDeadlock0Ab}, MM:${lv.failMaxMoves0Ab})`;
    const flag = lv.flaggedBelow35Pct ? 'FLAG <35%' : '';
    lines.push(
      `| ${lv.id} | ${lv.name} | ${mm} | ${tgt} | ${lv.clearRate0AbPct.toFixed(1)}% | ${lv.clearRate1AbPct.toFixed(1)}% | ${stars} | ${fail} | ${flag} |`
    );
  }

  lines.push('');
  lines.push(
    `Flagged <35% (0Ab): [${res.flaggedLevelIds0Ab.join(', ') || 'none'}] | Flagged <35% (1Ab): [${res.flaggedLevelIds1Ab.join(', ') || 'none'}]`
  );
  return lines.join('\n');
}

function parseAttemptsArg(argv: string[]): number {
  for (const arg of argv) {
    if (arg.startsWith('--attempts=')) {
      const n = Number(arg.slice('--attempts='.length));
      if (Number.isFinite(n) && n >= 50) return Math.floor(n);
    }
  }
  return 1000;
}

const isMain =
  typeof process !== 'undefined' &&
  Boolean(process.argv[1]) &&
  pathToFileURL(process.argv[1]).href === import.meta.url;

if (isMain) {
  const attemptsPerLevel = parseAttemptsArg(process.argv.slice(2));
  const res = runAdventureSim({ attemptsPerLevel });
  console.log(formatAdventureSimMarkdown(res));
  console.log('\n```json\n' + JSON.stringify(res, null, 2) + '\n```');
}
