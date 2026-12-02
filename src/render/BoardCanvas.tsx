import React, { useEffect, useRef } from 'react';
import { getStreakTierVisual, SHADOW_TOKENS, SPACING_TOKENS } from '../design/tokens';
import { ClearPreview, Coord, GRID_SIZE, Grid, Piece } from '../engine/types';
import { BlockSkin, GameTheme } from '../systems/themes';
import { drawRoundedRect, drawStyledBlock } from './drawBlock';
import { BoardEffectEvent, BoardVfxEngine } from './vfx';

export type { BoardEffectEvent };

export interface BoardCanvasProps {
  grid: Grid;
  theme: GameTheme;
  skin: BlockSkin;
  hoverPiece: Piece | null;
  hoverCoord: Coord | null;
  clearPreview: ClearPreview | null;
  bombTargetMode: boolean;
  bombHoverCoord: Coord | null;
  effectEvent: BoardEffectEvent | null;
  activeStreak?: number;
  boardRef: React.RefObject<HTMLCanvasElement | null>;
  onBombCellClick?: (coord: Coord) => void;
  onBombHoverChange?: (coord: Coord | null) => void;
}

export const BoardCanvas: React.FC<BoardCanvasProps> = ({
  grid,
  theme,
  skin,
  hoverPiece,
  hoverCoord,
  clearPreview,
  bombTargetMode,
  bombHoverCoord,
  effectEvent,
  activeStreak = 0,
  boardRef,
  onBombCellClick,
  onBombHoverChange,
}) => {
  const vfxRef = useRef<BoardVfxEngine>(new BoardVfxEngine());
  const lastEffectIdRef = useRef<number>(0);

  const stateRef = useRef({
    grid,
    theme,
    skin,
    hoverPiece,
    hoverCoord,
    clearPreview,
    bombTargetMode,
    bombHoverCoord,
    activeStreak,
  });
  stateRef.current = {
    grid,
    theme,
    skin,
    hoverPiece,
    hoverCoord,
    clearPreview,
    bombTargetMode,
    bombHoverCoord,
    activeStreak,
  };

  useEffect(() => {
    if (!effectEvent || effectEvent.id === lastEffectIdRef.current) return;
    lastEffectIdRef.current = effectEvent.id;

    const canvas = boardRef.current;
    const size = canvas ? canvas.clientWidth : 340;
    vfxRef.current.trigger(effectEvent, size, SPACING_TOKENS.boardPaddingPx, skin, theme);
  }, [effectEvent, boardRef, skin, theme]);

  useEffect(() => {
    let rafId = 0;

    const render = (timeMs: number) => {
      const canvas = boardRef.current;
      if (canvas) {
        const rect = canvas.getBoundingClientRect();
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        const cssSize = Math.floor(rect.width);
        if (cssSize > 0) {
          const targetW = Math.floor(cssSize * dpr);
          const targetH = Math.floor(cssSize * dpr);
          if (canvas.width !== targetW || canvas.height !== targetH) {
            canvas.width = targetW;
            canvas.height = targetH;
          }

          const ctx = canvas.getContext('2d');
          if (ctx) {
            ctx.save();
            ctx.scale(dpr, dpr);
            ctx.clearRect(0, 0, cssSize, cssSize);

            const { dx, dy } = vfxRef.current.getAndDecayShake();
            if (dx !== 0 || dy !== 0) {
              ctx.translate(dx, dy);
            }

            const {
              grid: curGrid,
              theme: curTheme,
              skin: curSkin,
              hoverPiece: curPiece,
              hoverCoord: curCoord,
              clearPreview: curPreview,
              bombTargetMode: curBombMode,
              bombHoverCoord: curBombCoord,
              activeStreak: curStreak,
            } = stateRef.current;

            const pad = SPACING_TOKENS.boardPaddingPx;
            const boardInner = cssSize - pad * 2;
            const cellSize = boardInner / GRID_SIZE;
            const streakTier = getStreakTierVisual(curStreak);

            // Palette-tinted deep shadow under board (zero pure black)
            drawRoundedRect(ctx, 0, 3, cssSize, cssSize - 3, SPACING_TOKENS.boardCornerRadius);
            ctx.fillStyle = SHADOW_TOKENS.boardDropShadow;
            ctx.fill();

            // Sculpted physical 3D board frame with single top-left rim light & active Fever Phase aura
            drawRoundedRect(ctx, 0, 0, cssSize, cssSize - 3, SPACING_TOKENS.boardCornerRadius);
            ctx.fillStyle = curTheme.boardFrameOuter;
            ctx.fill();
            ctx.strokeStyle = curBombMode
              ? '#f97316'
              : curStreak >= 3
                ? streakTier.primary
                : curTheme.boardFrameBorder;
            ctx.lineWidth = curBombMode ? 3.2 : curStreak >= 3 ? 3.0 + streakTier.tier * 0.25 : 2.6;
            ctx.stroke();

            if (curStreak >= 3 && !curBombMode) {
              const pulse = 0.22 + 0.14 * Math.sin(timeMs * 0.008);
              ctx.save();
              ctx.globalAlpha = pulse;
              drawRoundedRect(ctx, 1.5, 1.5, cssSize - 3, cssSize - 6, SPACING_TOKENS.boardCornerRadius - 1);
              ctx.strokeStyle = streakTier.secondary;
              ctx.lineWidth = 4.5;
              ctx.stroke();
              ctx.restore();
            }

            // Top-left key-light highlight along upper board rim
            drawRoundedRect(ctx, 3, 3, cssSize - 6, 12, 18);
            ctx.fillStyle = 'rgba(248, 250, 252, 0.16)';
            ctx.fill();

            // Inner recessed tray well
            drawRoundedRect(ctx, 8, 8, cssSize - 16, cssSize - 19, 15);
            ctx.fillStyle = curTheme.boardBg;
            ctx.fill();

            // Subtle 4x4 quadrant divider
            ctx.strokeStyle = 'rgba(248, 250, 252, 0.055)';
            ctx.lineWidth = 1.2;
            const mid = pad + boardInner / 2;
            ctx.beginPath();
            ctx.moveTo(mid, pad);
            ctx.lineTo(mid, pad + boardInner);
            ctx.moveTo(pad, mid);
            ctx.lineTo(pad + boardInner, mid);
            ctx.stroke();

            const clearRowSet = new Set(curPreview?.valid ? curPreview.rows : []);
            const clearColSet = new Set(curPreview?.valid ? curPreview.cols : []);

            // Block Blast style pre-clear anticipation beam across full clearing lines
            if (curPreview?.valid && (clearRowSet.size > 0 || clearColSet.size > 0)) {
              const beamPulse = 0.14 + 0.12 * Math.sin(timeMs * 0.016);
              const beamColor = curPiece
                ? curSkin.palette[curPiece.colorIndex % curSkin.palette.length]
                : curTheme.accent;
              ctx.save();
              ctx.fillStyle = beamColor;
              ctx.globalAlpha = beamPulse;
              for (const rr of clearRowSet) {
                drawRoundedRect(ctx, pad + 2, pad + rr * cellSize + 3, boardInner - 4, cellSize - 6, 9);
                ctx.fill();
              }
              for (const cc of clearColSet) {
                drawRoundedRect(ctx, pad + cc * cellSize + 3, pad + 2, cellSize - 6, boardInner - 4, 9);
                ctx.fill();
              }
              ctx.restore();
            }

            for (let r = 0; r < GRID_SIZE; r++) {
              for (let c = 0; c < GRID_SIZE; c++) {
                const x = pad + c * cellSize;
                const y = pad + r * cellSize;
                const cell = curGrid[r][c];
                const willClear = clearRowSet.has(r) || clearColSet.has(c);

                // Recessed carved empty tile socket (sized cleanly around the inset 3D block)
                drawRoundedRect(ctx, x + 1.5, y + 1.5, cellSize - 3, cellSize - 3, SPACING_TOKENS.cellCornerRadius);
                ctx.fillStyle = curTheme.cellEmpty;
                ctx.fill();
                drawRoundedRect(ctx, x + 2.5, y + 3.8, cellSize - 5, cellSize - 5.3, 5.5);
                ctx.fillStyle = curTheme.cellEmptyInner;
                ctx.fill();

                if (cell.filled) {
                  const { sx, sy } = vfxRef.current.getPlacementSquash(r, c);
                  // KuboClash Resonance Preview: clearing lines adopt the held block's 3D gem hue
                  const previewColorIndex =
                    willClear && curPiece ? curPiece.colorIndex : cell.colorIndex;
                  drawStyledBlock(
                    ctx,
                    x,
                    y,
                    cellSize,
                    previewColorIndex,
                    curSkin,
                    cell.special,
                    cell.iceHp ?? 1,
                    1,
                    timeMs,
                    sx,
                    sy
                  );
                }

                if (willClear) {
                  const wavePhase = 0.5 + 0.5 * Math.sin(timeMs * 0.014 - (r + c) * 0.55);
                  const glowPulse = 0.18 + 0.24 * wavePhase;
                  drawRoundedRect(ctx, x + 1.5, y + 1.5, cellSize - 3, cellSize - 3, 7.5);
                  ctx.fillStyle = `rgba(254, 249, 195, ${glowPulse.toFixed(2)})`;
                  ctx.fill();
                  ctx.strokeStyle = wavePhase > 0.65 ? '#fef08a' : curTheme.accent;
                  ctx.lineWidth = 2;
                  ctx.stroke();
                }
              }
            }

            // Ghost Preview: Valid placement vs Invalid placement tactile indicator
            if (curPiece && curCoord) {
              if (curPreview?.valid) {
                for (const cell of curPiece.cells) {
                  const r = curCoord.r + cell.r;
                  const c = curCoord.c + cell.c;
                  if (r >= 0 && r < GRID_SIZE && c >= 0 && c < GRID_SIZE) {
                    const x = pad + c * cellSize;
                    const y = pad + r * cellSize;
                    drawStyledBlock(
                      ctx,
                      x,
                      y,
                      cellSize,
                      curPiece.colorIndex,
                      curSkin,
                      cell.special ?? 'none',
                      1,
                      0.54,
                      timeMs
                    );
                  }
                }
              } else {
                // Invalid hover feedback: subtle coral indicator on hovered board cells
                for (const cell of curPiece.cells) {
                  const r = curCoord.r + cell.r;
                  const c = curCoord.c + cell.c;
                  if (r >= 0 && r < GRID_SIZE && c >= 0 && c < GRID_SIZE) {
                    const x = pad + c * cellSize;
                    const y = pad + r * cellSize;
                    drawRoundedRect(ctx, x + 2, y + 2, cellSize - 4, cellSize - 4, SPACING_TOKENS.cellCornerRadius);
                    ctx.fillStyle = SHADOW_TOKENS.invalidTint;
                    ctx.fill();
                    ctx.strokeStyle = SHADOW_TOKENS.invalidStroke;
                    ctx.lineWidth = 1.8;
                    ctx.stroke();
                  }
                }
              }
            }

            // 3x3 Bomb targeting highlight
            if (curBombMode && curBombCoord) {
              const pulse = 0.34 + 0.2 * Math.sin(timeMs * 0.014);
              for (let dr = -1; dr <= 1; dr++) {
                for (let dc = -1; dc <= 1; dc++) {
                  const r = curBombCoord.r + dr;
                  const c = curBombCoord.c + dc;
                  if (r < 0 || r >= GRID_SIZE || c < 0 || c >= GRID_SIZE) continue;
                  const x = pad + c * cellSize;
                  const y = pad + r * cellSize;
                  drawRoundedRect(ctx, x + 2, y + 2, cellSize - 4, cellSize - 4, SPACING_TOKENS.cellCornerRadius);
                  ctx.fillStyle = `rgba(249, 115, 22, ${pulse.toFixed(2)})`;
                  ctx.fill();
                  ctx.strokeStyle = '#fb923c';
                  ctx.lineWidth = 2;
                  ctx.stroke();
                }
              }
            }

            // Centralized 60 FPS VFX overlay (wave clear, shards, shockwaves, outlined praise popups)
            vfxRef.current.renderOverlay(ctx, cssSize, pad, cellSize, curSkin, curTheme, timeMs);

            ctx.restore();
          }
        }
      }
      rafId = requestAnimationFrame(render);
    };

    rafId = requestAnimationFrame(render);
    return () => cancelAnimationFrame(rafId);
  }, [boardRef]);

  const getCoordFromEvent = (e: React.PointerEvent<HTMLCanvasElement>): Coord | null => {
    const canvas = boardRef.current;
    if (!canvas) return null;
    const rect = canvas.getBoundingClientRect();
    const pad = SPACING_TOKENS.boardPaddingPx;
    const cellSize = (rect.width - pad * 2) / GRID_SIZE;
    const c = Math.floor((e.clientX - rect.left - pad) / cellSize);
    const r = Math.floor((e.clientY - rect.top - pad) / cellSize);
    if (r < 0 || r >= GRID_SIZE || c < 0 || c >= GRID_SIZE) return null;
    return { r, c };
  };

  return (
    <canvas
      ref={boardRef}
      className={`board-canvas ${bombTargetMode ? 'bomb-cursor' : ''}`}
      onPointerMove={(e) => {
        if (!bombTargetMode || !onBombHoverChange) return;
        onBombHoverChange(getCoordFromEvent(e));
      }}
      onPointerLeave={() => {
        if (bombTargetMode && onBombHoverChange) onBombHoverChange(null);
      }}
      onPointerDown={(e) => {
        if (!bombTargetMode || !onBombCellClick) return;
        const coord = getCoordFromEvent(e);
        if (coord) onBombCellClick(coord);
      }}
    />
  );
};
