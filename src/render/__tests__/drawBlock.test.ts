import { afterEach, describe, expect, it, vi } from 'vitest';
import { BLOCK_SKINS } from '../../systems/themes';
import {
  clearBlockSpriteCache,
  drawRoundedRect,
  drawStyledBlock,
} from '../drawBlock';

function createMockCtx(): CanvasRenderingContext2D {
  const grad = { addColorStop: vi.fn() };
  return {
    save: vi.fn(),
    restore: vi.fn(),
    scale: vi.fn(),
    translate: vi.fn(),
    clearRect: vi.fn(),
    fillRect: vi.fn(),
    strokeRect: vi.fn(),
    setLineDash: vi.fn(),
    beginPath: vi.fn(),
    closePath: vi.fn(),
    moveTo: vi.fn(),
    lineTo: vi.fn(),
    arcTo: vi.fn(),
    arc: vi.fn(),
    ellipse: vi.fn(),
    quadraticCurveTo: vi.fn(),
    fill: vi.fn(),
    stroke: vi.fn(),
    clip: vi.fn(),
    drawImage: vi.fn(),
    createLinearGradient: vi.fn(() => grad),
    createRadialGradient: vi.fn(() => grad),
    fillStyle: '',
    strokeStyle: '',
    lineWidth: 1,
    lineCap: 'round',
    lineJoin: 'round',
    globalAlpha: 1,
    imageSmoothingEnabled: true,
    imageSmoothingQuality: 'high',
  } as unknown as CanvasRenderingContext2D;
}

describe('drawBlock 2D procedural Canvas renderer', () => {
  afterEach(() => {
    clearBlockSpriteCache();
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  it('draws rounded rectangle paths cleanly for normal and clamped small radii', () => {
    const ctx = createMockCtx();
    expect(() => drawRoundedRect(ctx, 10, 20, 40, 40, 8)).not.toThrow();
    expect(ctx.beginPath).toHaveBeenCalledTimes(1);
    expect(ctx.arcTo).toHaveBeenCalledTimes(4);
    expect(ctx.closePath).toHaveBeenCalledTimes(1);

    // Zero or oversized radius is clamped safely without throwing
    expect(() => drawRoundedRect(ctx, 0, 0, 12, 8, 99)).not.toThrow();
    expect(() => drawRoundedRect(ctx, 0, 0, 12, 8, 0)).not.toThrow();
  });

  it('renders all 7 color indices across skins without triggering external image loads', () => {
    const imageSpy = vi.fn();
    vi.stubGlobal('Image', imageSpy);

    const ctx = createMockCtx();
    const skinIds = ['classic', 'crystal', 'pixel', 'emerald', 'magma', 'galaxy', 'obsidian'];

    for (const skinId of skinIds) {
      const skin = BLOCK_SKINS.find((s) => s.id === skinId);
      expect(skin, `missing skin ${skinId}`).toBeDefined();
      for (let color = 0; color < 7; color++) {
        expect(() => drawStyledBlock(ctx, 10, 10, 42, color, skin!, 'none', 1, 1, 500)).not.toThrow();
      }
    }

    expect(imageSpy).not.toHaveBeenCalled();
    expect(ctx.fill).toHaveBeenCalled();
  });

  it('renders all special tile types and alpha/scale transforms cleanly', () => {
    const ctx = createMockCtx();
    const classic = BLOCK_SKINS.find((s) => s.id === 'classic')!;

    expect(() => drawStyledBlock(ctx, 0, 0, 44, 0, classic, 'none', 1, 1, 500)).not.toThrow();
    expect(() => drawStyledBlock(ctx, 0, 0, 44, 0, classic, 'ice', 2, 1, 500)).not.toThrow();
    expect(() => drawStyledBlock(ctx, 0, 0, 44, 1, classic, 'bomb', 1, 1, 500)).not.toThrow();
    expect(() => drawStyledBlock(ctx, 0, 0, 44, 2, classic, 'prism', 1, 1, 500)).not.toThrow();
    expect(() => drawStyledBlock(ctx, 0, 0, 44, 3, classic, 'gold_cup', 1, 0.85, 500, 1.05, 0.95)).not.toThrow();
  });

  it('clears baked sprite cache cleanly via clearBlockSpriteCache', () => {
    const ctx = createMockCtx();
    const classic = BLOCK_SKINS.find((s) => s.id === 'classic')!;

    drawStyledBlock(ctx, 0, 0, 42, 0, classic, 'none');
    expect(() => clearBlockSpriteCache()).not.toThrow();
    expect(() => drawStyledBlock(ctx, 0, 0, 42, 0, classic, 'none')).not.toThrow();
  });
});
