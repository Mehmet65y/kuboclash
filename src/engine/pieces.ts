import { Grid, Piece, ShapeCell, SpecialType } from './types';
import { SeededRng } from './rng';
import { canPlacePiece, findFirstPlacement, placePieceAndResolve } from './board';

interface ShapeDef {
  id: string;
  weight: number;
  cells: Array<[number, number]>;
}

export const SHAPE_CATALOG: readonly ShapeDef[] = [
  // Single & lines
  { id: 'dot', weight: 6, cells: [[0, 0]] },
  { id: 'h2', weight: 10, cells: [[0, 0], [0, 1]] },
  { id: 'v2', weight: 10, cells: [[0, 0], [1, 0]] },
  { id: 'h3', weight: 12, cells: [[0, 0], [0, 1], [0, 2]] },
  { id: 'v3', weight: 12, cells: [[0, 0], [1, 0], [2, 0]] },
  { id: 'h4', weight: 8, cells: [[0, 0], [0, 1], [0, 2], [0, 3]] },
  { id: 'v4', weight: 8, cells: [[0, 0], [1, 0], [2, 0], [3, 0]] },
  { id: 'h5', weight: 4, cells: [[0, 0], [0, 1], [0, 2], [0, 3], [0, 4]] },
  { id: 'v5', weight: 4, cells: [[0, 0], [1, 0], [2, 0], [3, 0], [4, 0]] },
  // Squares & rectangles
  { id: 'sq2', weight: 12, cells: [[0, 0], [0, 1], [1, 0], [1, 1]] },
  { id: 'rect2x3', weight: 5, cells: [[0, 0], [0, 1], [0, 2], [1, 0], [1, 1], [1, 2]] },
  { id: 'rect3x2', weight: 5, cells: [[0, 0], [0, 1], [1, 0], [1, 1], [2, 0], [2, 1]] },
  { id: 'sq3', weight: 4, cells: [[0, 0], [0, 1], [0, 2], [1, 0], [1, 1], [1, 2], [2, 0], [2, 1], [2, 2]] },
  // Small corners (3 cells)
  { id: 'c3_tl', weight: 8, cells: [[0, 0], [0, 1], [1, 0]] },
  { id: 'c3_tr', weight: 8, cells: [[0, 0], [0, 1], [1, 1]] },
  { id: 'c3_bl', weight: 8, cells: [[0, 0], [1, 0], [1, 1]] },
  { id: 'c3_br', weight: 8, cells: [[0, 1], [1, 0], [1, 1]] },
  // L & J (4 cells)
  { id: 'l4_a', weight: 6, cells: [[0, 0], [1, 0], [2, 0], [2, 1]] },
  { id: 'l4_b', weight: 6, cells: [[0, 1], [1, 1], [2, 1], [2, 0]] },
  { id: 'l4_c', weight: 6, cells: [[0, 0], [0, 1], [0, 2], [1, 0]] },
  { id: 'l4_d', weight: 6, cells: [[0, 0], [0, 1], [0, 2], [1, 2]] },
  // T shapes
  { id: 't_down', weight: 7, cells: [[0, 0], [0, 1], [0, 2], [1, 1]] },
  { id: 't_up', weight: 7, cells: [[0, 1], [1, 0], [1, 1], [1, 2]] },
  { id: 't_right', weight: 6, cells: [[0, 0], [1, 0], [2, 0], [1, 1]] },
  { id: 't_left', weight: 6, cells: [[0, 1], [1, 0], [1, 1], [2, 1]] },
  // S & Z shapes
  { id: 's_h', weight: 5, cells: [[0, 1], [0, 2], [1, 0], [1, 1]] },
  { id: 'z_h', weight: 5, cells: [[0, 0], [0, 1], [1, 1], [1, 2]] },
  // Big L (5 cells)
  { id: 'big_l1', weight: 3, cells: [[0, 0], [1, 0], [2, 0], [2, 1], [2, 2]] },
  { id: 'big_l2', weight: 3, cells: [[0, 0], [0, 1], [0, 2], [1, 2], [2, 2]] },
];

const TOTAL_WEIGHT = SHAPE_CATALOG.reduce((sum, s) => sum + s.weight, 0);

let pieceCounter = 0;

export function buildPiece(
  def: ShapeDef,
  colorIndex: number,
  special?: { cellIdx: number; type: SpecialType },
  idPrefix = 'p'
): Piece {
  pieceCounter += 1;
  const cells: ShapeCell[] = def.cells.map(([r, c], idx) => ({
    r,
    c,
    special: special && special.cellIdx === idx ? special.type : undefined,
  }));
  const width = Math.max(...cells.map((c) => c.c)) + 1;
  const height = Math.max(...cells.map((c) => c.r)) + 1;
  return {
    id: `${idPrefix}_${def.id}_${pieceCounter}`,
    shapeId: def.id,
    cells,
    colorIndex,
    width,
    height,
  };
}

export function rotatePiece90(piece: Piece): Piece {
  const rotated = piece.cells.map((cell) => ({
    r: cell.c,
    c: piece.height - 1 - cell.r,
    special: cell.special,
  }));
  const minR = Math.min(...rotated.map((c) => c.r));
  const minC = Math.min(...rotated.map((c) => c.c));
  const normalized = rotated.map((cell) => ({
    r: cell.r - minR,
    c: cell.c - minC,
    special: cell.special,
  }));
  const width = Math.max(...normalized.map((c) => c.c)) + 1;
  const height = Math.max(...normalized.map((c) => c.r)) + 1;
  return {
    ...piece,
    cells: normalized,
    width,
    height,
  };
}

function pickWeightedShape(rng: SeededRng, allowed: readonly ShapeDef[] = SHAPE_CATALOG): ShapeDef {
  const total = allowed === SHAPE_CATALOG ? TOTAL_WEIGHT : allowed.reduce((s, d) => s + d.weight, 0);
  let roll = rng.next() * total;
  for (const def of allowed) {
    roll -= def.weight;
    if (roll <= 0) return def;
  }
  return allowed[allowed.length - 1];
}

export interface TrayOptions {
  allowSpecials?: boolean;
  specialChance?: number; // 0..1 per piece
  /** Forces one piece in the generated tray to carry a Trophy-granting Gold Fever Cube */
  goldFeverActive?: boolean;
  /** Forces bomb special spawn rate boost (e.g. Bomb Rain live event) */
  bombBias?: number;
  /**
   * When true (VS mode), pieces are generated strictly from the shared RNG seed
   * independent of individual board state so both opponents ALWAYS receive the
   * exact same 3-piece tray sequence.
   */
  strictSeeded?: boolean;
}

function canDefFit(grid: Grid, def: ShapeDef): boolean {
  let maxR = 0;
  let maxC = 0;
  const cells: ShapeCell[] = def.cells.map(([r, c]) => {
    if (r > maxR) maxR = r;
    if (c > maxC) maxC = c;
    return { r, c };
  });
  const probe: Piece = {
    id: 'chk',
    shapeId: def.id,
    cells,
    colorIndex: 0,
    width: maxC + 1,
    height: maxR + 1,
  };
  return findFirstPlacement(grid, probe) !== null;
}

/**
 * Generates a 3-piece tray.
 *
 * Fairness Invariant:
 * - Classic/Adventure (`strictSeeded = false`): Whenever at least one shape in `SHAPE_CATALOG`
 *   can fit on `grid` (`fittingDefs.length > 0`), Slot 0 is guaranteed to be drawn from
 *   `fittingDefs` so `canAnyPieceFit(grid, tray)` is always `true` (no rigged/unwinnable waves).
 *   Crowded boards (`occupancy >= 0.45`) never lock out small pieces on Slots 1-2.
 * - All modes (`strictSeeded` true or false): At most one large (`>= 5` cells) piece is allowed
 *   per 3-piece tray (`largeCount >= 1` caps subsequent slots to `<= 4` cells).
 * - VS (`strictSeeded = true`): Uses pure seeded weighted draws independent of individual board
 *   state so both opponents always receive the exact same 3-piece sequence.
 */
export function generateTray(grid: Grid, rng: SeededRng, options: TrayOptions = {}): Piece[] {
  const allowSpecials = options.allowSpecials ?? false;
  const specialChance = options.specialChance ?? 0.14;
  const bombBias = options.bombBias ?? 0.55;
  const goldSlot = options.goldFeverActive ? rng.nextInt(3) : -1;

  const maybeAttachSpecial = (
    def: ShapeDef,
    slotIndex: number
  ): { cellIdx: number; type: SpecialType } | undefined => {
    if (slotIndex === goldSlot && def.cells.length >= 1) {
      return { cellIdx: rng.nextInt(def.cells.length), type: 'gold_cup' };
    }
    if (!allowSpecials || def.cells.length < 2) return undefined;
    if (rng.next() >= specialChance) return undefined;
    const type: SpecialType = rng.next() < bombBias ? 'bomb' : 'prism';
    const cellIdx = rng.nextInt(def.cells.length);
    return { cellIdx, type };
  };

  if (options.strictSeeded) {
    // Balanced 3-piece wave: at most one large (5+ cell) piece per wave, identical for both VS players
    const tray: Piece[] = [];
    let largeCount = 0;
    for (let i = 0; i < 3; i++) {
      const pool = largeCount >= 1
        ? SHAPE_CATALOG.filter((s) => s.cells.length <= 4)
        : SHAPE_CATALOG;
      const def = pickWeightedShape(rng, pool);
      if (def.cells.length >= 5) largeCount += 1;
      const colorIndex = rng.nextInt(7);
      tray.push(buildPiece(def, colorIndex, maybeAttachSpecial(def, i), 'vs'));
    }
    return tray;
  }

  // Authentic Classic & Adventure pacing:
  // Slot 0 ensures at least 1 playable piece exists when space allows (no rigged instant-brick),
  // while slots 1-2 draw naturally with rising challenge so planning & powerups truly matter.
  let filled = 0;
  for (let r = 0; r < grid.length; r++) {
    for (let c = 0; c < grid[r].length; c++) {
      if (grid[r][c]?.filled) filled += 1;
    }
  }
  const occupancy = filled / 64;

  const fittingDefs = SHAPE_CATALOG.filter((def) => canDefFit(grid, def));

  const tray: Piece[] = [];
  let largeCount = 0;
  for (let i = 0; i < 3; i++) {
    let pool: readonly ShapeDef[];
    if (i === 0 && fittingDefs.length > 0) {
      if (occupancy < 0.32) {
        const openers = fittingDefs.filter((d) => d.cells.length >= 3 && d.cells.length <= 5);
        pool = openers.length >= 4 ? openers : fittingDefs;
      } else {
        pool = fittingDefs;
      }
    } else {
      if (occupancy >= 0.65) {
        pool = SHAPE_CATALOG.filter((s) => s.cells.length <= 3);
      } else if (occupancy >= 0.45 || largeCount >= 1) {
        pool = SHAPE_CATALOG.filter((s) => s.cells.length <= 4);
      } else {
        pool = SHAPE_CATALOG;
      }
    }

    const chosenDef = pickWeightedShape(rng, pool);
    if (chosenDef.cells.length >= 5) largeCount += 1;

    const colorIndex = rng.nextInt(7);
    const piece = buildPiece(chosenDef, colorIndex, maybeAttachSpecial(chosenDef, i), 'p');
    tray.push(piece);
  }

  // S_3 3-piece wave solvability guard (Classic / Adventure only):
  // If no placement order can resolve all 3 pieces, refresh Slot 2 once toward a solvable compact shape.
  if (fittingDefs.length > 0 && !canTrayWaveBeSolved(grid, tray)) {
    const compactPool = SHAPE_CATALOG.filter((d) => d.cells.length <= 3);
    const orderedCandidates: ShapeDef[] = [];
    for (let k = 0; k < 3; k++) {
      orderedCandidates.push(pickWeightedShape(rng, compactPool));
    }
    const dotDef = SHAPE_CATALOG[0]; // 1x1 dot fallback
    if (!orderedCandidates.some((d) => d.id === dotDef.id)) {
      orderedCandidates.push(dotDef);
    }
    const slot2Special = tray[2].cells.find((c) => c.special)?.special;
    for (const candDef of orderedCandidates) {
      const candidatePiece = buildPiece(
        candDef,
        tray[2].colorIndex,
        slot2Special ? { cellIdx: 0, type: slot2Special } : maybeAttachSpecial(candDef, 2),
        'p'
      );
      const nextTray = [tray[0], tray[1], candidatePiece];
      if (canTrayWaveBeSolved(grid, nextTray)) {
        tray[2] = candidatePiece;
        break;
      }
    }
  }

  return tray;
}

/**
 * Checks if there exists at least one ordering and valid placement sequence (in S_3)
 * that places all pieces of the tray onto `grid` (accounting for line clears & bombs).
 */
export function canTrayWaveBeSolved(grid: Grid, tray: readonly Piece[], maxStates = 800): boolean {
  const remaining = tray.filter((p) => p !== null);
  if (remaining.length === 0) return true;

  let visited = 0;
  const search = (curGrid: Grid, piecesLeft: readonly Piece[]): boolean => {
    if (piecesLeft.length === 0) return true;
    if (visited >= maxStates) return false;

    for (let i = 0; i < piecesLeft.length; i++) {
      const piece = piecesLeft[i];
      const nextRemaining = piecesLeft.filter((_, idx) => idx !== i);
      const maxR = curGrid.length - piece.height;
      const maxC = curGrid[0].length - piece.width;

      for (let r = 0; r <= maxR; r++) {
        for (let c = 0; c <= maxC; c++) {
          if (!canPlacePiece(curGrid, piece, r, c)) continue;
          visited += 1;
          if (visited > maxStates) return false;
          if (nextRemaining.length === 0) return true;
          const res = placePieceAndResolve(curGrid, piece, r, c);
          if (search(res.nextGrid, nextRemaining)) return true;
        }
      }
    }
    return false;
  };

  return search(grid, remaining);
}
