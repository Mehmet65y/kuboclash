import React, { useEffect, useRef } from 'react';
import { Grid } from '../../engine/types';
import { BlockSkin } from '../../systems/themes';
import { BLOCK_PALETTE_TOKENS } from '../../design/tokens';

interface OppMiniBoardCanvasProps {
  grid: Grid;
  skin: BlockSkin;
  size?: number;
  className?: string;
  title?: string;
}

const MINI_CANVAS_STYLE: React.CSSProperties = {
  display: 'block',
  width: '100%',
  height: '100%',
  borderRadius: 6,
};

/**
 * Lightweight 1.5x DPR <canvas> replacing 64 DOM <div> .mini-cell nodes in 1v1 VS.
 * Eliminates 64-node DOM reconciliation per opponent tick while rendering subtle
 * colorblind-safe luminance/emblem markers per ADR-0001 & accessibility-requirements.md.
 */
export const OppMiniBoardCanvas: React.FC<OppMiniBoardCanvasProps> = React.memo(({
  grid,
  skin,
  size = 56,
  className,
  title,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    const px = Math.round(size * dpr);
    if (canvas.width !== px || canvas.height !== px) {
      canvas.width = px;
      canvas.height = px;
    }

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.save();
    ctx.scale(dpr, dpr);
    ctx.clearRect(0, 0, size, size);

    const rows = grid.length || 8;
    const cols = grid[0]?.length || 8;
    const pad = 2;
    const gap = 1;
    const cellSize = (size - pad * 2 - gap * (cols - 1)) / cols;

    for (let r = 0; r < rows; r++) {
      const row = grid[r];
      if (!row) continue;
      for (let c = 0; c < cols; c++) {
        const cell = row[c];
        const x = pad + c * (cellSize + gap);
        const y = pad + r * (cellSize + gap);

        if (cell?.filled) {
          const colorIdx = cell.colorIndex % skin.palette.length;
          ctx.fillStyle = skin.palette[colorIdx] || '#38bdf8';
          ctx.fillRect(x, y, cellSize, cellSize);

          // Colorblind-safe micro-mark (subtle ivory dot/bar/cross indicator scaled for mini cell)
          const emblem = BLOCK_PALETTE_TOKENS[cell.colorIndex % BLOCK_PALETTE_TOKENS.length]?.emblem;
          ctx.fillStyle = 'rgba(248, 250, 252, 0.55)';
          const cx = x + cellSize * 0.5;
          const cy = y + cellSize * 0.5;
          if (emblem === 'bar') {
            ctx.fillRect(x + cellSize * 0.2, cy - 0.6, cellSize * 0.6, 1.2);
          } else if (emblem === 'twin') {
            ctx.fillRect(cx - 1.6, cy - 0.7, 1.2, 1.4);
            ctx.fillRect(cx + 0.4, cy - 0.7, 1.2, 1.4);
          } else {
            ctx.fillRect(cx - 0.8, cy - 0.8, 1.6, 1.6);
          }
        } else {
          ctx.fillStyle = 'rgba(27, 42, 89, 0.65)';
          ctx.fillRect(x, y, cellSize, cellSize);
        }
      }
    }

    ctx.restore();
  }, [grid, skin, size]);

  return (
    <div className={className} title={title}>
      <canvas ref={canvasRef} style={MINI_CANVAS_STYLE} aria-hidden="true" />
    </div>
  );
});
