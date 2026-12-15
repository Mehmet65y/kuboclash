import React, { useEffect, useRef } from 'react';
import { BlockSkin, GameTheme } from '../systems/themes';
import { drawRoundedRect, drawStyledBlock, onBlenderSpritesReady } from './drawBlock';

interface ThemePreviewBoardProps {
  theme: GameTheme;
  skin: BlockSkin;
  size?: number;
}

// Curated attractive 6x6 puzzle snapshot so players see exact board & block look in Shop Preview
const SAMPLE_LAYOUT: Array<Array<{ c: number; s?: 'bomb' | 'ice' | 'prism' } | null>> = [
  [null, null, { c: 0 }, { c: 0 }, null, null],
  [null, { c: 4 }, { c: 4 }, { c: 2, s: 'ice' }, { c: 2 }, null],
  [{ c: 1 }, { c: 1 }, { c: 3, s: 'bomb' }, { c: 3 }, { c: 3 }, null],
  [{ c: 1 }, null, null, { c: 5 }, { c: 5 }, { c: 5 }],
  [{ c: 6 }, { c: 6 }, { c: 0, s: 'prism' }, { c: 0 }, null, { c: 4 }],
  [{ c: 6 }, { c: 2 }, { c: 2 }, null, { c: 4 }, { c: 4 }],
];

export const ThemePreviewBoard: React.FC<ThemePreviewBoardProps> = ({
  theme,
  skin,
  size = 216,
}) => {
  const ref = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const draw = () => {
      const canvas = ref.current;
      if (!canvas) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(size * dpr);
      canvas.height = Math.round(size * dpr);
      canvas.style.width = `${size}px`;
      canvas.style.height = `${size}px`;

      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      ctx.save();
      ctx.scale(dpr, dpr);
      ctx.clearRect(0, 0, size, size);

      const pad = 10;
      const inner = size - pad * 2;
      const cellSize = inner / 6;

      // Board frame
      drawRoundedRect(ctx, 0, 0, size, size, 16);
      ctx.fillStyle = theme.boardFrameOuter;
      ctx.fill();
      ctx.strokeStyle = theme.boardFrameBorder;
      ctx.lineWidth = 2;
      ctx.stroke();

      drawRoundedRect(ctx, 6, 6, size - 12, size - 12, 11);
      ctx.fillStyle = theme.boardBg;
      ctx.fill();

      for (let r = 0; r < 6; r++) {
        for (let c = 0; c < 6; c++) {
          const x = pad + c * cellSize;
          const y = pad + r * cellSize;
          drawRoundedRect(ctx, x + 2, y + 2, cellSize - 4, cellSize - 4, 5);
          ctx.fillStyle = theme.cellEmpty;
          ctx.fill();
          drawRoundedRect(ctx, x + 3, y + 4, cellSize - 6, cellSize - 6, 4);
          ctx.fillStyle = theme.cellEmptyInner;
          ctx.fill();

          const tile = SAMPLE_LAYOUT[r][c];
          if (tile) {
            drawStyledBlock(
              ctx,
              x,
              y,
              cellSize,
              tile.c,
              skin,
              tile.s ?? 'none',
              tile.s === 'ice' ? 2 : 1,
              1,
              1000
            );
          }
        }
      }

      ctx.restore();
    };

    draw();
    return onBlenderSpritesReady(draw);
  }, [theme, skin, size]);

  return <canvas ref={ref} style={{ display: 'block', borderRadius: 16 }} />;
};
