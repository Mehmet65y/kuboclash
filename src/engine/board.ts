import { ClearPreview, Coord, GRID_SIZE, Grid, Piece, ResolveResult } from './types';
import { SeededRng } from './rng';

export function createEmptyGrid(): Grid {
  return Array.from({ length: GRID_SIZE }, () =>
    Array.from({ length: GRID_SIZE }, () => ({
      filled: false,
      colorIndex: 0,
      special: 'none' as const,
    }))
  );
}

export function cloneGrid(grid: Grid): Grid {
  return grid.map((row) => row.map((cell) => ({ ...cell })));
}

export function canPlacePiece(grid: Grid, piece: Piece, row: number, col: number): boolean {
  for (const cell of piece.cells) {
    const r = row + cell.r;
    const c = col + cell.c;
    if (r < 0 || r >= GRID_SIZE || c < 0 || c >= GRID_SIZE) return false;
    if (grid[r][c].filled) return false;
  }
  return true;
}

export function findFirstPlacement(grid: Grid, piece: Piece): Coord | null {
  for (let r = 0; r <= GRID_SIZE - piece.height; r++) {
    for (let c = 0; c <= GRID_SIZE - piece.width; c++) {
      if (canPlacePiece(grid, piece, r, c)) {
        return { r, c };
      }
    }
  }
  return null;
}

export function canAnyPieceFit(grid: Grid, pieces: Array<Piece | null>): boolean {
  for (const piece of pieces) {
    if (piece && findFirstPlacement(grid, piece) !== null) {
      return true;
    }
  }
  return false;
}

export function previewClear(grid: Grid, piece: Piece, row: number, col: number): ClearPreview {
  if (!canPlacePiece(grid, piece, row, col)) {
    return { valid: false, rows: [], cols: [] };
  }

  const placedSet = new Set<string>();
  for (const cell of piece.cells) {
    placedSet.add(`${row + cell.r},${col + cell.c}`);
  }

  const rows: number[] = [];
  const cols: number[] = [];

  for (let r = 0; r < GRID_SIZE; r++) {
    let full = true;
    for (let c = 0; c < GRID_SIZE; c++) {
      if (!grid[r][c].filled && !placedSet.has(`${r},${c}`)) {
        full = false;
        break;
      }
    }
    if (full) rows.push(r);
  }

  for (let c = 0; c < GRID_SIZE; c++) {
    let full = true;
    for (let r = 0; r < GRID_SIZE; r++) {
      if (!grid[r][c].filled && !placedSet.has(`${r},${c}`)) {
        full = false;
        break;
      }
    }
    if (full) cols.push(c);
  }

  return { valid: true, rows, cols };
}

export function placePieceAndResolve(
  grid: Grid,
  piece: Piece,
  row: number,
  col: number,
  rng?: SeededRng
): ResolveResult {
  if (!canPlacePiece(grid, piece, row, col)) {
    return {
      nextGrid: cloneGrid(grid),
      placedCells: 0,
      clearedRows: [],
      clearedCols: [],
      clearedCoords: [],
      bombExplosions: [],
      prismChains: [],
      iceBroken: 0,
      goldCubesCleared: 0,
      allClear: false,
    };
  }

  const next = cloneGrid(grid);

  for (const cell of piece.cells) {
    const r = row + cell.r;
    const c = col + cell.c;
    next[r][c] = {
      filled: true,
      colorIndex: piece.colorIndex,
      special: cell.special ?? 'none',
      iceHp: cell.special === 'ice' ? 2 : undefined,
    };
  }

  const clearedRows: number[] = [];
  const clearedCols: number[] = [];

  for (let r = 0; r < GRID_SIZE; r++) {
    if (next[r].every((cell) => cell.filled)) {
      clearedRows.push(r);
    }
  }

  for (let c = 0; c < GRID_SIZE; c++) {
    let full = true;
    for (let r = 0; r < GRID_SIZE; r++) {
      if (!next[r][c].filled) {
        full = false;
        break;
      }
    }
    if (full) clearedCols.push(c);
  }

  const toStrike = new Map<string, Coord>();
  for (const r of clearedRows) {
    for (let c = 0; c < GRID_SIZE; c++) toStrike.set(`${r},${c}`, { r, c });
  }
  for (const c of clearedCols) {
    for (let r = 0; r < GRID_SIZE; r++) toStrike.set(`${r},${c}`, { r, c });
  }

  const bombExplosions: Coord[] = [];
  const prismSources: Array<{ coord: Coord; colorIndex: number }> = [];

  // Detect special triggers inside cleared lines
  for (const coord of toStrike.values()) {
    const cell = next[coord.r][coord.c];
    if (cell.special === 'bomb') {
      bombExplosions.push(coord);
    } else if (cell.special === 'prism') {
      prismSources.push({ coord, colorIndex: cell.colorIndex });
    }
  }

  // Expand 3x3 blast for every triggered bomb
  for (const center of bombExplosions) {
    for (let dr = -1; dr <= 1; dr++) {
      for (let dc = -1; dc <= 1; dc++) {
        const nr = center.r + dr;
        const nc = center.c + dc;
        if (nr >= 0 && nr < GRID_SIZE && nc >= 0 && nc < GRID_SIZE && next[nr][nc].filled) {
          toStrike.set(`${nr},${nc}`, { r: nr, c: nc });
        }
      }
    }
  }

  // Prism chains: clear up to 2 matching-color cells outside current strike zone
  const prismChains: Array<{ from: Coord; to: Coord }> = [];
  for (const src of prismSources) {
    const candidates: Coord[] = [];
    for (let r = 0; r < GRID_SIZE; r++) {
      for (let c = 0; c < GRID_SIZE; c++) {
        const key = `${r},${c}`;
        if (!toStrike.has(key) && next[r][c].filled && next[r][c].colorIndex === src.colorIndex) {
          candidates.push({ r, c });
        }
      }
    }
    for (let pickCount = 0; pickCount < 2 && candidates.length > 0; pickCount++) {
      const idx = rng ? rng.nextInt(candidates.length) : 0;
      const chosen = candidates.splice(idx, 1)[0];
      toStrike.set(`${chosen.r},${chosen.c}`, chosen);
      prismChains.push({ from: src.coord, to: chosen });
    }
  }

  const clearedCoords: Coord[] = [];
  let iceBroken = 0;
  let goldCubesCleared = 0;

  for (const coord of toStrike.values()) {
    const cell = next[coord.r][coord.c];
    if (!cell.filled) continue;

    if (cell.special === 'gold_cup') {
      goldCubesCleared += 1;
    }

    if (cell.special === 'ice' && (cell.iceHp ?? 2) > 1) {
      // Thaw ice to normal block
      next[coord.r][coord.c] = {
        filled: true,
        colorIndex: cell.colorIndex,
        special: 'none',
        iceHp: 1,
      };
      iceBroken += 1;
      clearedCoords.push(coord);
    } else {
      next[coord.r][coord.c] = {
        filled: false,
        colorIndex: 0,
        special: 'none',
      };
      clearedCoords.push(coord);
    }
  }

  const hasAnyFilled = next.some((r) => r.some((c) => c.filled));
  const allClear = (clearedRows.length > 0 || clearedCols.length > 0) && !hasAnyFilled;

  return {
    nextGrid: next,
    placedCells: piece.cells.length,
    clearedRows,
    clearedCols,
    clearedCoords,
    bombExplosions,
    prismChains,
    iceBroken,
    goldCubesCleared,
    allClear,
  };
}

/**
 * Ability: 3x3 Bomb Blast at target cell (used in Adventure/Classic mode).
 */
export function applyAbilityBomb(grid: Grid, centerRow: number, centerCol: number): {
  nextGrid: Grid;
  clearedCoords: Coord[];
  iceBroken: number;
  goldCubesCleared: number;
} {
  const next = cloneGrid(grid);
  const clearedCoords: Coord[] = [];
  let iceBroken = 0;
  let goldCubesCleared = 0;

  for (let dr = -1; dr <= 1; dr++) {
    for (let dc = -1; dc <= 1; dc++) {
      const r = centerRow + dr;
      const c = centerCol + dc;
      if (r < 0 || r >= GRID_SIZE || c < 0 || c >= GRID_SIZE) continue;
      const cell = next[r][c];
      if (!cell.filled) continue;
      if (cell.special === 'gold_cup') {
        goldCubesCleared += 1;
      }
      if (cell.special === 'ice' && (cell.iceHp ?? 2) > 1) {
        iceBroken += 1;
      }
      next[r][c] = { filled: false, colorIndex: 0, special: 'none' };
      clearedCoords.push({ r, c });
    }
  }

  return { nextGrid: next, clearedCoords, iceBroken, goldCubesCleared };
}

export function countRemainingIce(grid: Grid): number {
  let count = 0;
  for (let r = 0; r < GRID_SIZE; r++) {
    for (let c = 0; c < GRID_SIZE; c++) {
      if (grid[r][c].filled && grid[r][c].special === 'ice' && (grid[r][c].iceHp ?? 2) > 1) {
        count += 1;
      }
    }
  }
  return count;
}

/**
 * KuboClash Classic Revive ("Altın Şok Kurtarma"):
 * Clears the central 4x4 core (rows 2..5, cols 2..5) so a stuck Classic board opens up
 * cleanly for a fresh playable 3-piece tray without wiping score or streak.
 */
export function applyRoyalShockRevive(grid: Grid): {
  nextGrid: Grid;
  clearedCoords: Coord[];
} {
  const next = cloneGrid(grid);
  const clearedCoords: Coord[] = [];
  for (let r = 2; r <= 5; r++) {
    for (let c = 2; c <= 5; c++) {
      if (next[r][c].filled) {
        next[r][c] = { filled: false, colorIndex: 0, special: 'none' };
        clearedCoords.push({ r, c });
      }
    }
  }
  return { nextGrid: next, clearedCoords };
}

/**
 * Encodes an 8x8 Grid into a compact 64-character string ('.' for empty, '0'..'6' for palette color index)
 * for low-latency live opponent mini-board updates over WebSocket.
 */
export function encodeMiniBoard(grid: Grid): string {
  let out = '';
  for (let r = 0; r < GRID_SIZE; r++) {
    for (let c = 0; c < GRID_SIZE; c++) {
      const cell = grid[r]?.[c];
      if (!cell || !cell.filled) {
        out += '.';
      } else {
        out += String(Math.abs(Math.floor(cell.colorIndex)) % 7);
      }
    }
  }
  return out;
}

/**
 * Decodes a 64-character mini-board string back into an 8x8 Grid for display.
 */
export function decodeMiniBoard(encoded: string): Grid | null {
  if (typeof encoded !== 'string' || encoded.length !== GRID_SIZE * GRID_SIZE) {
    return null;
  }
  const grid = createEmptyGrid();
  for (let r = 0; r < GRID_SIZE; r++) {
    for (let c = 0; c < GRID_SIZE; c++) {
      const ch = encoded[r * GRID_SIZE + c];
      if (ch >= '0' && ch <= '6') {
        grid[r][c] = {
          filled: true,
          colorIndex: Number(ch),
          special: 'none',
        };
      }
    }
  }
  return grid;
}
