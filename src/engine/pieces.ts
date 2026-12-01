import { Grid, Piece, ShapeCell, SpecialType } from './types';
import { SeededRng } from './rng';
import { findFirstPlacement, placePieceAndResolve } from './board';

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
  /**
   * When true (VS mode), pieces are generated strictly from the shared RNG seed
   * independent of individual board state so both opponents ALWAYS receive the
   * exact same 3-piece tray sequence.
   */
  strictSeeded?: boolean;
}

/**
 * Generates a 3-piece tray.
 * - In Classic/Adventure mode (strictSeeded=false): uses a fair-play solver
 *   that ensures the player gets solvable waves whenever space exists (no rigged death!).
 * - In VS mode (strictSeeded=true): uses pure seeded weighted draws with controlled
 *   piece size balance so both players get identical trays on every turn.
 */
export function generateTray(grid: Grid, rng: SeededRng, options: TrayOptions = {}): Piece[] {
  const allowSpecials = options.allowSpecials ?? false;
  const specialChance = options.specialChance ?? 0.14;

  const maybeAttachSpecial = (def: ShapeDef): { cellIdx: number; type: SpecialType } | undefined => {
    if (!allowSpecials || def.cells.length < 2) return undefined;
    if (rng.next() >= specialChance) return undefined;
    const type: SpecialType = rng.next() < 0.55 ? 'bomb' : 'prism';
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
      tray.push(buildPiece(def, colorIndex, maybeAttachSpecial(def), 'vs'));
    }
    return tray;
  }

  // Fair-play sequential generation for Classic & Adventure
  let simGrid = grid;
  const tray: Piece[] = [];
  for (let i = 0; i < 3; i++) {
    // Filter catalog to shapes that actually fit on simGrid
    const fittingDefs = SHAPE_CATALOG.filter((def) => {
      const testPiece = buildPiece(def, 0, undefined, 'chk');
      return findFirstPlacement(simGrid, testPiece) !== null;
    });

    const chosenDef =
      fittingDefs.length > 0
        ? pickWeightedShape(rng, fittingDefs)
        : pickWeightedShape(rng, SHAPE_CATALOG.filter((s) => s.cells.length <= 3));

    const colorIndex = rng.nextInt(7);
    const piece = buildPiece(chosenDef, colorIndex, maybeAttachSpecial(chosenDef), 'p');
    tray.push(piece);

    // Advance simulated board so the next piece in the 3-pack also tends to remain solvable
    const placement = findFirstPlacement(simGrid, piece);
    if (placement) {
      simGrid = placePieceAndResolve(simGrid, piece, placement.r, placement.c, rng).nextGrid;
    }
  }

  return tray;
}
