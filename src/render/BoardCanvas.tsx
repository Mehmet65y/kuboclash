import React, { useEffect, useRef } from 'react';
import {
  ANIMATION_TOKENS,
  BOARD_GRID_TOKENS,
  getStreakTierVisual,
  RADIUS_TOKENS,
  SHADOW_TOKENS,
  SPACING_TOKENS,
} from '../design/tokens';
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
  vfxResetSignal?: number;
  activeStreak?: number;
  boardRef: React.RefObject<HTMLCanvasElement | null>;
  onBombCellClick?: (coord: Coord) => void;
  onBombHoverChange?: (coord: Coord | null) => void;
}

/**
 * Volume-preserving (sx * sy ≈ 1) squash-and-stretch spring aligned to
 * ANIMATION_TOKENS.placeSquash (180ms) regardless of display refresh rate.
 */
function evaluateVolumePreservingSquash(elapsedMs: number, durationMs: number): { sx: number; sy: number } {
  const t = Math.min(1, Math.max(0, elapsedMs / durationMs));
  if (t >= 1) return { sx: 1, sy: 1 };

  let sx = 1;
  if (t < 0.36) {
    // Impact compression: widens horizontally, squashes vertically
    const p = Math.sin((t / 0.36) * (Math.PI / 2));
    sx = 1 + 0.12 * p;
  } else if (t < 0.74) {
    // Spring overshoot rebound past rest pose
    const p = (t - 0.36) / 0.38;
    const smooth = 0.5 - 0.5 * Math.cos(p * Math.PI);
    sx = 1.12 - 0.16 * smooth; // 1.12 -> 0.96
  } else {
    // Damped settle back to exact 1.0
    const p = (t - 0.74) / 0.26;
    const smooth = 1 - Math.pow(1 - p, 2);
    sx = 0.96 + 0.04 * smooth;
  }

  return { sx, sy: 1 / sx };
}

function buildStaticBoardCache(
  cssSize: number,
  dpr: number,
  theme: GameTheme
): HTMLCanvasElement | null {
  if (typeof document === 'undefined') return null;
  const offscreen = document.createElement('canvas');
  offscreen.width = Math.max(1, Math.floor(cssSize * dpr));
  offscreen.height = Math.max(1, Math.floor(cssSize * dpr));
  const ctx = offscreen.getContext('2d');
  if (!ctx) return null;

  ctx.save();
  ctx.scale(dpr, dpr);

  const pad = SPACING_TOKENS.boardPaddingPx;
  const boardInner = cssSize - pad * 2;
  const cellSize = boardInner / GRID_SIZE;

  // Palette-tinted deep shadow under board (zero pure black)
  drawRoundedRect(ctx, 0, 3, cssSize, cssSize - 3, RADIUS_TOKENS.board);
  ctx.fillStyle = SHADOW_TOKENS.boardDropShadow;
  ctx.fill();

  // Sculpted physical 3D board frame with single 135-deg top-left rim light
  drawRoundedRect(ctx, 0, 0, cssSize, cssSize - 3, RADIUS_TOKENS.board);
  ctx.fillStyle = theme.boardFrameOuter;
  ctx.fill();
  ctx.strokeStyle = theme.boardFrameBorder;
  ctx.lineWidth = 2.6;
  ctx.stroke();

  // 135-deg top-left key-light highlight along upper board bezel
  drawRoundedRect(ctx, 3, 3, cssSize - 6, 12, RADIUS_TOKENS.card);
  ctx.fillStyle = BOARD_GRID_TOKENS.bezelHighlight;
  ctx.fill();

  // Inner recessed tray well
  drawRoundedRect(ctx, 8, 8, cssSize - 16, cssSize - 19, 15);
  ctx.fillStyle = theme.boardBg;
  ctx.fill();

  // Subtle 4x4 quadrant divider (8% opacity token)
  ctx.strokeStyle = BOARD_GRID_TOKENS.quadrantDivider;
  ctx.lineWidth = 1.25;
  const mid = pad + boardInner / 2;
  ctx.beginPath();
  ctx.moveTo(mid, pad);
  ctx.lineTo(mid, pad + boardInner);
  ctx.moveTo(pad, mid);
  ctx.lineTo(pad + boardInner, mid);
  ctx.stroke();

  // Pre-bake all 64 carved recessed sockets once per size/DPR/theme
  const socketRadius = RADIUS_TOKENS.cell;
  const bezelCatchColor = theme.cellBorder ?? 'rgba(186, 230, 253, 0.14)';

  for (let r = 0; r < GRID_SIZE; r++) {
    for (let c = 0; c < GRID_SIZE; c++) {
      const x = pad + c * cellSize;
      const y = pad + r * cellSize;
      const sx0 = x + 1.5;
      const sy0 = y + 1.5;
      const sw = cellSize - 3;
      const sh = cellSize - 3;

      drawRoundedRect(ctx, sx0, sy0, sw, sh, socketRadius);
      ctx.fillStyle = theme.cellEmpty;
      ctx.fill();

      drawRoundedRect(
        ctx,
        sx0 + 1.1,
        sy0 + 1.9,
        sw - 2.1,
        sh - 2.9,
        Math.max(4, socketRadius - 1.5)
      );
      ctx.fillStyle = theme.cellEmptyInner;
      ctx.fill();

      ctx.save();
      drawRoundedRect(ctx, sx0, sy0, sw, sh, socketRadius);
      ctx.clip();
      ctx.strokeStyle = BOARD_GRID_TOKENS.cellInnerShadow;
      ctx.lineWidth = 2.1;
      ctx.beginPath();
      ctx.moveTo(sx0 + 0.8, sy0 + sh - 1.5);
      ctx.lineTo(sx0 + 0.8, sy0 + 0.8);
      ctx.lineTo(sx0 + sw - 1.5, sy0 + 0.8);
      ctx.stroke();

      ctx.strokeStyle = bezelCatchColor;
      ctx.lineWidth = 1.05;
      ctx.beginPath();
      ctx.moveTo(sx0 + sw - 0.7, sy0 + 2.5);
      ctx.lineTo(sx0 + sw - 0.7, sy0 + sh - 0.7);
      ctx.lineTo(sx0 + 2.5, sy0 + sh - 0.7);
      ctx.stroke();
      ctx.restore();
    }
  }

  ctx.restore();
  return offscreen;
}

function hasAnimatedBoardTiles(grid: Grid, skin: BlockSkin): boolean {
  if (skin.id === 'galaxy') {
    for (let r = 0; r < GRID_SIZE; r++) {
      for (let c = 0; c < GRID_SIZE; c++) {
        if (grid[r][c].filled) return true;
      }
    }
    return false;
  }
  for (let r = 0; r < GRID_SIZE; r++) {
    for (let c = 0; c < GRID_SIZE; c++) {
      const cell = grid[r][c];
      if (cell.filled && (cell.special === 'bomb' || cell.special === 'prism')) {
        return true;
      }
    }
  }
  return false;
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
  vfxResetSignal = 0,
  activeStreak = 0,
  boardRef,
  onBombCellClick,
  onBombHoverChange,
}) => {
  const vfxRef = useRef<BoardVfxEngine>(new BoardVfxEngine());
  const lastEffectIdRef = useRef<number>(0);
  const placeSquashRef = useRef<Map<string, number>>(new Map());
  const boardBaseCacheRef = useRef<{ key: string; canvas: HTMLCanvasElement } | null>(null);
  const requestRenderRef = useRef<() => void>(() => {});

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
    requestRenderRef.current();
  }, [
    grid,
    theme,
    skin,
    hoverPiece,
    hoverCoord,
    clearPreview,
    bombTargetMode,
    bombHoverCoord,
    activeStreak,
  ]);

  useEffect(() => {
    if (vfxResetSignal === 0) return;
    vfxRef.current.reset();
    placeSquashRef.current.clear();
    lastEffectIdRef.current = 0;
    requestRenderRef.current();
  }, [vfxResetSignal]);

  useEffect(() => {
    if (!effectEvent || effectEvent.id === lastEffectIdRef.current) return;
    lastEffectIdRef.current = effectEvent.id;

    const canvas = boardRef.current;
    const size = canvas?.clientWidth || 340;
    vfxRef.current.trigger(effectEvent, size, SPACING_TOKENS.boardPaddingPx, skin, theme);

    const reducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (!reducedMotion && effectEvent.placedCoords && effectEvent.placedCoords.length > 0) {
      const now = performance.now();
      const clearedSet = new Set(effectEvent.clearedCoords.map((c) => `${c.r},${c.c}`));
      for (const pc of effectEvent.placedCoords) {
        const key = `${pc.r},${pc.c}`;
        if (!clearedSet.has(key)) {
          placeSquashRef.current.set(key, now);
        }
      }
    }
    requestRenderRef.current();
  }, [effectEvent, boardRef, skin, theme]);

  useEffect(() => {
    let rafId = 0;
    let destroyed = false;
    let dirty = true;
    let lastPassiveFrameMs = 0;
    let lastHighFreqFrameMs = 0;
    let lastObservedW = 0;
    let lastObservedH = 0;
    let resizeThrottleTimer: number | null = null;

    const scheduleFrame = () => {
      if (!destroyed && rafId === 0) {
        rafId = requestAnimationFrame(render);
      }
    };

    const requestRender = () => {
      dirty = true;
      scheduleFrame();
    };
    requestRenderRef.current = requestRender;

    const needsHighFreqAnimation = () => {
      const s = stateRef.current;
      return (
        vfxRef.current.hasActiveEffects() ||
        placeSquashRef.current.size > 0 ||
        (s.hoverPiece !== null && s.hoverCoord !== null) ||
        (s.bombTargetMode && s.bombHoverCoord !== null)
      );
    };

    const needsPassivePulse = () => {
      if (
        typeof window !== 'undefined' &&
        window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
      ) {
        return false;
      }
      const s = stateRef.current;
      if (s.activeStreak >= 3 && !s.bombTargetMode) return true;
      return hasAnimatedBoardTiles(s.grid, s.skin);
    };

    const render = (timeMs: number) => {
      rafId = 0;
      if (destroyed) return;

      const highFreq = needsHighFreqAnimation();
      const passive = !highFreq && needsPassivePulse();

      if (!dirty && !highFreq && !passive) {
        vfxRef.current.resetFrameClock();
        return;
      }

      // Throttle passive idle pulses (bomb/prism/galaxy/streak rim) to ~30 FPS to conserve Android battery
      if (!dirty && !highFreq && passive && lastPassiveFrameMs > 0 && timeMs - lastPassiveFrameMs < 32) {
        scheduleFrame();
        return;
      }

      dirty = false;
      lastPassiveFrameMs = timeMs;
      const frameStartMs = performance.now();
      const frameDeltaMs = highFreq && lastHighFreqFrameMs > 0 ? timeMs - lastHighFreqFrameMs : 16.67;
      if (highFreq) {
        lastHighFreqFrameMs = timeMs;
      } else {
        lastHighFreqFrameMs = 0;
      }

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
            const nowMs = performance.now();
            const squashDuration = ANIMATION_TOKENS.placeSquash.durationMs;

            // Blit cached static board layer (outer bezel + quadrant divider + 64 carved sockets) in 1 drawImage
            const cacheKey = `${cssSize}:${dpr}:${curTheme.id}`;
            if (!boardBaseCacheRef.current || boardBaseCacheRef.current.key !== cacheKey) {
              if (boardBaseCacheRef.current) {
                boardBaseCacheRef.current.canvas.width = 0;
                boardBaseCacheRef.current.canvas.height = 0;
              }
              const built = buildStaticBoardCache(cssSize, dpr, curTheme);
              boardBaseCacheRef.current = built ? { key: cacheKey, canvas: built } : null;
            }
            if (boardBaseCacheRef.current) {
              ctx.drawImage(boardBaseCacheRef.current.canvas, 0, 0, cssSize, cssSize);
            }

            // Dynamic Fever / Bomb outer border overlay
            if (curBombMode || curStreak >= 3) {
              drawRoundedRect(ctx, 0, 0, cssSize, cssSize - 3, RADIUS_TOKENS.board);
              ctx.strokeStyle = curBombMode ? '#f97316' : streakTier.primary;
              ctx.lineWidth = curBombMode ? 3.2 : 3.0 + streakTier.tier * 0.25;
              ctx.stroke();

              if (curStreak >= 3 && !curBombMode) {
                const pulse = 0.22 + 0.14 * Math.sin(timeMs * 0.008);
                ctx.save();
                ctx.globalAlpha = pulse;
                drawRoundedRect(ctx, 1.5, 1.5, cssSize - 3, cssSize - 6, RADIUS_TOKENS.board - 1);
                ctx.strokeStyle = streakTier.secondary;
                ctx.lineWidth = 4.5;
                ctx.stroke();
                ctx.restore();
              }
            }

            let clearRowMask = 0;
            let clearColMask = 0;
            if (curPreview?.valid) {
              for (let i = 0; i < curPreview.rows.length; i++) {
                clearRowMask |= 1 << curPreview.rows[i];
              }
              for (let i = 0; i < curPreview.cols.length; i++) {
                clearColMask |= 1 << curPreview.cols[i];
              }
            }

            // Golden pre-clear anticipation beam across full clearing lines
            if (clearRowMask !== 0 || clearColMask !== 0) {
              const beamPulse = 0.72 + 0.28 * Math.sin(timeMs * 0.016);
              ctx.save();
              ctx.fillStyle = BOARD_GRID_TOKENS.preClearGlow;
              ctx.strokeStyle = BOARD_GRID_TOKENS.preClearStroke;
              ctx.lineWidth = 1.6;
              ctx.globalAlpha = beamPulse;
              for (let rr = 0; rr < GRID_SIZE; rr++) {
                if ((clearRowMask & (1 << rr)) === 0) continue;
                drawRoundedRect(
                  ctx,
                  pad + 2,
                  pad + rr * cellSize + 2.5,
                  boardInner - 4,
                  cellSize - 5,
                  RADIUS_TOKENS.chip
                );
                ctx.fill();
                ctx.stroke();
              }
              for (let cc = 0; cc < GRID_SIZE; cc++) {
                if ((clearColMask & (1 << cc)) === 0) continue;
                drawRoundedRect(
                  ctx,
                  pad + cc * cellSize + 2.5,
                  pad + 2,
                  cellSize - 5,
                  boardInner - 4,
                  RADIUS_TOKENS.chip
                );
                ctx.fill();
                ctx.stroke();
              }
              ctx.restore();
            }

            const socketRadius = RADIUS_TOKENS.cell;

            for (let r = 0; r < GRID_SIZE; r++) {
              const rowClearing = (clearRowMask & (1 << r)) !== 0;
              for (let c = 0; c < GRID_SIZE; c++) {
                const cell = curGrid[r][c];
                const willClear = rowClearing || (clearColMask & (1 << c)) !== 0;
                if (!cell.filled && !willClear) continue;

                const x = pad + c * cellSize;
                const y = pad + r * cellSize;

                if (cell.filled) {
                  // Advance legacy vfx tracker so its map cleans up, while driving deterministic 180ms squash
                  vfxRef.current.getPlacementSquash(r, c);
                  const key = `${r},${c}`;
                  const startMs = placeSquashRef.current.get(key);
                  let sx = 1;
                  let sy = 1;
                  if (startMs !== undefined) {
                    const elapsed = nowMs - startMs;
                    if (elapsed >= squashDuration) {
                      placeSquashRef.current.delete(key);
                    } else {
                      ({ sx, sy } = evaluateVolumePreservingSquash(elapsed, squashDuration));
                    }
                  }

                  // KuboClash Resonance Preview: clearing lines adopt the held block's 3D ceramic hue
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
                  const glowAlpha = 0.2 + 0.24 * wavePhase;
                  drawRoundedRect(ctx, x + 1.5, y + 1.5, cellSize - 3, cellSize - 3, socketRadius);
                  ctx.fillStyle = `rgba(253, 224, 71, ${glowAlpha.toFixed(2)})`;
                  ctx.fill();
                  ctx.strokeStyle = BOARD_GRID_TOKENS.preClearStroke;
                  ctx.lineWidth = 2;
                  ctx.stroke();
                }
              }
            }

            // Drag Ghost Preview: Valid placement vs Invalid coral warning
            if (curPiece && curCoord) {
              if (curPreview?.valid) {
                for (const cell of curPiece.cells) {
                  const r = curCoord.r + cell.r;
                  const c = curCoord.c + cell.c;
                  if (r >= 0 && r < GRID_SIZE && c >= 0 && c < GRID_SIZE) {
                    const x = pad + c * cellSize;
                    const y = pad + r * cellSize;

                    // Crisp valid socket halo under the translucent ghost tile
                    drawRoundedRect(
                      ctx,
                      x + 2,
                      y + 2,
                      cellSize - 4,
                      cellSize - 4,
                      RADIUS_TOKENS.cell
                    );
                    ctx.fillStyle = BOARD_GRID_TOKENS.validPreviewFill;
                    ctx.fill();
                    ctx.strokeStyle = BOARD_GRID_TOKENS.validPreviewStroke;
                    ctx.lineWidth = 1.4;
                    ctx.stroke();

                    drawStyledBlock(
                      ctx,
                      x,
                      y,
                      cellSize,
                      curPiece.colorIndex,
                      curSkin,
                      cell.special ?? 'none',
                      1,
                      0.5,
                      timeMs
                    );
                  }
                }
              } else {
                // Invalid hover feedback: high-clarity coral warning frame on hovered board cells
                for (const cell of curPiece.cells) {
                  const r = curCoord.r + cell.r;
                  const c = curCoord.c + cell.c;
                  if (r >= 0 && r < GRID_SIZE && c >= 0 && c < GRID_SIZE) {
                    const x = pad + c * cellSize;
                    const y = pad + r * cellSize;
                    drawRoundedRect(
                      ctx,
                      x + 2,
                      y + 2,
                      cellSize - 4,
                      cellSize - 4,
                      RADIUS_TOKENS.cell
                    );
                    ctx.fillStyle = BOARD_GRID_TOKENS.invalidTint;
                    ctx.fill();
                    ctx.strokeStyle = BOARD_GRID_TOKENS.invalidStroke;
                    ctx.lineWidth = 2;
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
                  drawRoundedRect(
                    ctx,
                    x + 2,
                    y + 2,
                    cellSize - 4,
                    cellSize - 4,
                    RADIUS_TOKENS.cell
                  );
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

      if (highFreq) {
        const renderWorkMs = performance.now() - frameStartMs;
        vfxRef.current.reportFramePerformance(renderWorkMs, frameDeltaMs);
      }

      if (needsHighFreqAnimation() || needsPassivePulse()) {
        scheduleFrame();
      } else {
        // Enter idle sleep until next user interaction, prop update, or resize
        vfxRef.current.resetFrameClock();
      }
    };

    const canvasEl = boardRef.current;
    const scheduleThrottledResize = () => {
      if (destroyed || resizeThrottleTimer !== null) return;
      resizeThrottleTimer = window.setTimeout(() => {
        resizeThrottleTimer = null;
        if (!destroyed) requestRender();
      }, 90);
    };

    let resizeObserver: ResizeObserver | null = null;
    if (canvasEl && typeof ResizeObserver !== 'undefined') {
      resizeObserver = new ResizeObserver((entries) => {
        const entry = entries[0];
        if (entry) {
          const w = Math.round(entry.contentRect.width);
          const h = Math.round(entry.contentRect.height);
          if (w === lastObservedW && h === lastObservedH) return;
          lastObservedW = w;
          lastObservedH = h;
        }
        scheduleThrottledResize();
      });
      resizeObserver.observe(canvasEl);
    }
    const onResize = () => scheduleThrottledResize();
    window.addEventListener('resize', onResize);

    const onVisibility = () => {
      if (document.hidden) {
        if (rafId !== 0) {
          cancelAnimationFrame(rafId);
          rafId = 0;
        }
        vfxRef.current.resetFrameClock();
      } else {
        requestRender();
      }
    };
    document.addEventListener('visibilitychange', onVisibility);

    requestRender();

    return () => {
      destroyed = true;
      if (rafId !== 0) {
        cancelAnimationFrame(rafId);
      }
      if (resizeThrottleTimer !== null) {
        window.clearTimeout(resizeThrottleTimer);
      }
      resizeObserver?.disconnect();
      window.removeEventListener('resize', onResize);
      document.removeEventListener('visibilitychange', onVisibility);
      if (boardBaseCacheRef.current) {
        boardBaseCacheRef.current.canvas.width = 0;
        boardBaseCacheRef.current.canvas.height = 0;
        boardBaseCacheRef.current = null;
      }
    };
  }, [boardRef]);

  const getCoordFromEvent = (e: React.PointerEvent<HTMLCanvasElement>): Coord | null => {
    const canvas = boardRef.current;
    if (!canvas) return null;
    const rect = canvas.getBoundingClientRect();
    const pad = SPACING_TOKENS.boardPaddingPx;
    const cellSize = (rect.width - pad * 2) / GRID_SIZE;
    if (cellSize <= 0 || !Number.isFinite(cellSize)) return null;
    const c = Math.floor((e.clientX - rect.left - pad) / cellSize);
    const r = Math.floor((e.clientY - rect.top - pad) / cellSize);
    if (!Number.isInteger(r) || !Number.isInteger(c)) return null;
    if (r < 0 || r >= GRID_SIZE || c < 0 || c >= GRID_SIZE) return null;
    return { r, c };
  };

  return (
    <canvas
      ref={boardRef}
      className={`board-canvas ${bombTargetMode ? 'bomb-cursor' : ''}`}
      style={{ touchAction: 'none' }}
      onPointerMove={(e) => {
        if (!bombTargetMode || !onBombHoverChange) return;
        onBombHoverChange(getCoordFromEvent(e));
      }}
      onPointerLeave={() => {
        if (bombTargetMode && onBombHoverChange) onBombHoverChange(null);
      }}
      onPointerCancel={() => {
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
