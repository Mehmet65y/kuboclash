import React, { useEffect, useRef } from 'react';
import { Piece } from '../engine/types';
import { BlockSkin } from '../systems/themes';
import { drawStyledBlock, onBlenderSpritesReady } from './drawBlock';

interface PieceMiniProps {
  piece: Piece;
  skin: BlockSkin;
  cellSize?: number;
  dimmed?: boolean;
  timeMs?: number;
}

/**
 * Computes the largest block cellSize (in px) so that the full piece fits strictly
 * inside the given container dimensions without overflowing or clipping.
 */
export function fitPieceCellSize(
  piece: Pick<Piece, 'width' | 'height'>,
  maxWidthPx: number,
  maxHeightPx: number,
  maxCellSize = 19,
  minCellSize = 8
): number {
  const cols = Math.max(1, piece.width);
  const rows = Math.max(1, piece.height);
  const safeMaxW = Math.max(cols * minCellSize, maxWidthPx);
  const safeMaxH = Math.max(rows * minCellSize, maxHeightPx);
  const fitW = Math.floor(safeMaxW / cols);
  const fitH = Math.floor(safeMaxH / rows);
  return Math.max(minCellSize, Math.min(maxCellSize, fitW, fitH));
}

export const PieceMini: React.FC<PieceMiniProps> = ({
  piece,
  skin,
  cellSize = 20,
  dimmed = false,
  timeMs = 400,
}) => {
  const ref = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const draw = () => {
      const canvas = ref.current;
      if (!canvas) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const cssW = piece.width * cellSize;
      const cssH = piece.height * cellSize;
      canvas.width = Math.max(1, Math.round(cssW * dpr));
      canvas.height = Math.max(1, Math.round(cssH * dpr));
      canvas.style.width = `${cssW}px`;
      canvas.style.height = `${cssH}px`;

      const ctx = canvas.getContext('2d');
      if (!ctx) return;
      ctx.save();
      ctx.scale(dpr, dpr);
      ctx.clearRect(0, 0, cssW, cssH);

      for (const cell of piece.cells) {
        drawStyledBlock(
          ctx,
          cell.c * cellSize,
          cell.r * cellSize,
          cellSize,
          piece.colorIndex,
          skin,
          cell.special ?? 'none',
          1,
          dimmed ? 0.35 : 1,
          timeMs
        );
      }

      ctx.restore();
    };

    draw();
    return onBlenderSpritesReady(draw);
  }, [piece, skin, cellSize, dimmed, timeMs]);

  return <canvas ref={ref} className="tray-piece-canvas" style={{ display: 'block', pointerEvents: 'none' }} />;
};
