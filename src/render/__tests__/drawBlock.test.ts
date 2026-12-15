import { afterEach, describe, expect, it, vi } from 'vitest';
import { BLOCK_SKINS } from '../../systems/themes';
import {
  clearBlockSpriteCache,
  drawStyledBlock,
  getBlenderSpecialSprite,
  getBlenderTileSprite,
  onBlenderSpritesReady,
  preloadBlenderBlockSprites,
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

describe('drawBlock Blender 3D sprite integration', () => {
  afterEach(() => {
    clearBlockSpriteCache();
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  it('safely skips preloading when Image is undefined (SSR/node)', () => {
    vi.stubGlobal('Image', undefined);
    expect(() => preloadBlenderBlockSprites()).not.toThrow();
    expect(getBlenderTileSprite('sky')).toBeNull();
    expect(getBlenderSpecialSprite('bomb')).toBeNull();
  });

  it('preloads Blender WebP tiles/specials and notifies subscribers when images finish loading', async () => {
    vi.resetModules();
    const createdImages: Array<{ src: string; complete: boolean; naturalWidth: number; onload: (() => void) | null }> = [];
    class MockImage {
      src = '';
      decoding = '';
      complete = false;
      naturalWidth = 0;
      onload: (() => void) | null = null;
      constructor() {
        createdImages.push(this);
      }
    }
    vi.stubGlobal('Image', MockImage);

    const mod = await import('../drawBlock');
    const listener = vi.fn();
    const unsub = mod.onBlenderSpritesReady(listener);

    mod.preloadBlenderBlockSprites();
    expect(createdImages.length).toBe(11); // 7 block tiles + 4 special sprites

    for (const img of createdImages) {
      img.complete = true;
      img.naturalWidth = 256;
      img.onload?.();
    }

    expect(listener).toHaveBeenCalledTimes(11);
    expect(mod.getBlenderTileSprite('sky')).not.toBeNull();
    expect(mod.getBlenderSpecialSprite('gold_cup')).not.toBeNull();

    const ctx = createMockCtx();
    const classic = BLOCK_SKINS.find((s) => s.id === 'classic')!;
    mod.drawStyledBlock(ctx, 4, 4, 42, 0, classic, 'none');
    expect(ctx.drawImage).toHaveBeenCalled();

    unsub();
  });

  it('renders classic, alternate skins, and all special overlays cleanly on mock canvas', () => {
    const ctx = createMockCtx();
    const classic = BLOCK_SKINS.find((s) => s.id === 'classic')!;
    const magma = BLOCK_SKINS.find((s) => s.id === 'magma')!;

    for (let color = 0; color < 7; color++) {
      expect(() => drawStyledBlock(ctx, 10, 10, 42, color, classic, 'none')).not.toThrow();
      expect(() => drawStyledBlock(ctx, 10, 10, 42, color, magma, 'none')).not.toThrow();
    }

    expect(() => drawStyledBlock(ctx, 0, 0, 44, 0, classic, 'ice', 2, 1, 500)).not.toThrow();
    expect(() => drawStyledBlock(ctx, 0, 0, 44, 1, classic, 'bomb', 1, 1, 500)).not.toThrow();
    expect(() => drawStyledBlock(ctx, 0, 0, 44, 2, classic, 'prism', 1, 1, 500)).not.toThrow();
    expect(() => drawStyledBlock(ctx, 0, 0, 44, 3, classic, 'gold_cup', 1, 1, 500)).not.toThrow();
  });

  it('supports onBlenderSpritesReady subscribe and unsubscribe lifecycle', () => {
    const listener = vi.fn();
    const unsub = onBlenderSpritesReady(listener);
    expect(typeof unsub).toBe('function');
    unsub();
  });
});
