import {
  BLOCK_PALETTE_TOKENS,
  LIGHT_SOURCE,
  MicroEmblemKind,
  SHADOW_TOKENS,
  SPACING_TOKENS,
} from '../design/tokens';
import { SpecialType } from '../engine/types';
import { BlockSkin } from '../systems/themes';

export function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

function shadeHex(hex: string, percent: number): string {
  const clean = hex.replace('#', '');
  const num = parseInt(clean, 16);
  const r = Math.min(255, Math.max(0, ((num >> 16) & 0xff) + Math.round(2.55 * percent)));
  const g = Math.min(255, Math.max(0, ((num >> 8) & 0xff) + Math.round(2.55 * percent)));
  const b = Math.min(255, Math.max(0, (num & 0xff) + Math.round(2.55 * percent)));
  return `rgb(${r}, ${g}, ${b})`;
}

/**
 * Subtle deterministic micro-emblem (14%-16% opacity) inside the block plateau so
 * colorblind players and small-screen users distinguish hues effortlessly.
 */
function drawMicroEmblem(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  bs: number,
  emblem: MicroEmblemKind,
  scaleFactor = 1,
  highContrast = false
) {
  ctx.save();
  const isCompact = bs < 15;
  const lw = isCompact
    ? Math.max(1.1, bs * 0.072 * scaleFactor)
    : Math.max(1.05, bs * 0.042 * scaleFactor);
  const r = (isCompact ? bs * 0.2 : bs * 0.115) * scaleFactor;
  ctx.lineWidth = lw;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  const drawShape = () => {
    switch (emblem) {
      case 'dot':
        ctx.beginPath();
        ctx.arc(cx, cy, r * (isCompact ? 0.6 : 0.56), 0, Math.PI * 2);
        ctx.fill();
        break;
      case 'diamond':
        ctx.beginPath();
        ctx.moveTo(cx, cy - r);
        ctx.lineTo(cx + r, cy);
        ctx.lineTo(cx, cy + r);
        ctx.lineTo(cx - r, cy);
        ctx.closePath();
        ctx.stroke();
        break;
      case 'bar':
        drawRoundedRect(ctx, cx - r * 1.05, cy - r * 0.34, r * 2.1, r * 0.68, r * 0.34);
        ctx.fill();
        break;
      case 'ring':
        ctx.beginPath();
        ctx.arc(cx, cy, r * 0.82, 0, Math.PI * 2);
        ctx.stroke();
        break;
      case 'cross':
        ctx.beginPath();
        ctx.moveTo(cx - r * 0.78, cy);
        ctx.lineTo(cx + r * 0.78, cy);
        ctx.moveTo(cx, cy - r * 0.78);
        ctx.lineTo(cx, cy + r * 0.78);
        ctx.stroke();
        break;
      case 'chevron':
        ctx.beginPath();
        ctx.moveTo(cx - r * 0.82, cy + r * 0.32);
        ctx.lineTo(cx, cy - r * 0.44);
        ctx.lineTo(cx + r * 0.82, cy + r * 0.32);
        ctx.stroke();
        break;
      case 'twin':
        ctx.beginPath();
        ctx.arc(cx - r * 0.56, cy, r * (isCompact ? 0.38 : 0.35), 0, Math.PI * 2);
        ctx.arc(cx + r * 0.56, cy, r * (isCompact ? 0.38 : 0.35), 0, Math.PI * 2);
        ctx.fill();
        break;
    }
  };

  const shadowAlpha = isCompact || highContrast ? 0.2 : 0.14;
  const topStrokeAlpha = highContrast ? 0.28 : isCompact ? 0.24 : 0.155;
  const topFillAlpha = highContrast ? 0.26 : isCompact ? 0.23 : 0.15;

  // Debossed navy micro-shadow (135 deg offset) + soft ivory top emblem
  ctx.save();
  ctx.translate(isCompact ? 0.45 : 0.6, isCompact ? 0.55 : 0.7);
  ctx.strokeStyle = `rgba(9, 16, 42, ${shadowAlpha})`;
  ctx.fillStyle = `rgba(9, 16, 42, ${shadowAlpha})`;
  drawShape();
  ctx.restore();

  ctx.strokeStyle = `rgba(248, 250, 252, ${topStrokeAlpha})`;
  ctx.fillStyle = `rgba(248, 250, 252, ${topFillAlpha})`;
  drawShape();
  ctx.restore();
}

/**
 * Bakes organic ceramic / fine stone micro-texture (2.5% - 4% opacity) into the
 * offscreen sprite cache so tiles look tactile without any per-frame pixel loop.
 */
function applyCeramicMicroTexture(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  seed: number,
  skinId: BlockSkin['id']
) {
  if (w < 6 || h < 6) return;
  ctx.save();

  // Warm 135-deg matte ceramic center glow (softens flat digital vector fill)
  const keyX = x + w * (0.5 + LIGHT_SOURCE.vectorX * 0.25);
  const keyY = y + h * (0.5 + LIGHT_SOURCE.vectorY * 0.25);
  const glow = ctx.createRadialGradient(keyX, keyY, w * 0.08, x + w * 0.5, y + h * 0.5, w * 0.85);
  glow.addColorStop(0, 'rgba(248, 250, 252, 0.08)');
  glow.addColorStop(0.6, 'rgba(248, 250, 252, 0.015)');
  glow.addColorStop(1, 'rgba(9, 16, 42, 0.06)');
  ctx.fillStyle = glow;
  ctx.fillRect(x, y, w, h);

  // Subtle horizontal / diagonal ceramic wheel brush striations (skip crisp pixel skin)
  if (skinId !== 'pixel') {
    const lineCount = Math.max(3, Math.min(7, Math.floor(h / 4.5)));
    for (let i = 0; i < lineCount; i++) {
      const ly = y + ((i + 0.5) * h) / lineCount;
      const hash = ((i * 2654435761) ^ (seed * 83492791)) & 255;
      ctx.strokeStyle =
        hash > 128 ? 'rgba(248, 250, 252, 0.028)' : 'rgba(9, 16, 42, 0.026)';
      ctx.lineWidth = 0.85;
      ctx.beginPath();
      ctx.moveTo(x + 1, ly);
      ctx.quadraticCurveTo(x + w * 0.5, ly + ((hash & 7) - 3.5) * 0.25, x + w - 1, ly);
      ctx.stroke();
    }
  }

  // Deterministic organic mineral stipples (ceramic sand & glaze pores at 2.8% - 3.8%)
  const step = Math.max(2.6, w / 9);
  for (let gy = 1.5; gy < h - 1.5; gy += step) {
    for (let gx = 1.5; gx < w - 1.5; gx += step) {
      const ix = Math.round(gx * 10);
      const iy = Math.round(gy * 10);
      const hash = ((ix * 73856093) ^ (iy * 19349663) ^ (seed * 83492791)) & 255;
      if ((hash & 3) === 0) {
        const rx = 0.65 + ((hash >> 2) & 3) * 0.24;
        const ry = 0.55 + ((hash >> 4) & 3) * 0.2;
        const jx = ((hash & 15) - 7.5) * 0.14;
        const jy = (((hash >> 4) & 15) - 7.5) * 0.14;
        ctx.fillStyle =
          hash > 136 ? 'rgba(248, 250, 252, 0.038)' : 'rgba(9, 16, 42, 0.034)';
        ctx.beginPath();
        ctx.ellipse(x + gx + jx, y + gy + jy, rx, ry, (hash & 7) * 0.4, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }
  ctx.restore();
}

// Offscreen sprite atlas cache for 60 FPS performance: key = `${skinId}:${colorIdx}:${pxSize}:${dpr}`
// Strictly bounded with LRU eviction to prevent WebView bitmap memory growth across skin/size changes.
const MAX_TILE_SPRITES = 256;
const tileSpriteCache = new Map<string, HTMLCanvasElement>();

const BLENDER_TILE_URL_MAP: Record<string, string> = {
  sky: '/assets/3d/block-tile-sky.webp',
  rose: '/assets/3d/block-tile-rose.webp',
  amber: '/assets/3d/block-tile-amber.webp',
  emerald: '/assets/3d/block-tile-emerald.webp',
  violet: '/assets/3d/block-tile-violet.webp',
  orange: '/assets/3d/block-tile-orange.webp',
  teal: '/assets/3d/block-tile-teal.webp',
};

const BLENDER_SPECIAL_URL_MAP: Partial<Record<SpecialType, string>> = {
  bomb: '/assets/3d/powerup-bomb.webp',
  ice: '/assets/3d/powerup-ice.webp',
  prism: '/assets/3d/powerup-prism.webp',
  gold_cup: '/assets/3d/trophy-royal.webp',
};

const blenderSpriteImages = new Map<string, HTMLImageElement>();
const spriteReadyListeners = new Set<() => void>();
let spritesPreloaded = false;

function evictBakedSkinSprites(skinPrefix: string) {
  const prefix = `${skinPrefix}:`;
  for (const [key, sprite] of tileSpriteCache.entries()) {
    if (key.startsWith(prefix)) {
      sprite.width = 0;
      sprite.height = 0;
      tileSpriteCache.delete(key);
    }
  }
}

function notifySpritesReady() {
  for (const listener of spriteReadyListeners) {
    try {
      listener();
    } catch {
      // Ignore individual subscriber errors so other canvases still refresh
    }
  }
}

/**
 * Subscribe to asynchronous Blender 3D WebP sprite load completions.
 * Returns an unsubscribe cleanup callback.
 */
export function onBlenderSpritesReady(listener: () => void): () => void {
  spriteReadyListeners.add(listener);
  return () => {
    spriteReadyListeners.delete(listener);
  };
}

/**
 * Preload all Blender-rendered 3D ceramic tile WebPs and special powerup WebPs once.
 * Safe no-op in SSR/headless environments lacking global `Image`.
 */
export function preloadBlenderBlockSprites(): void {
  if (spritesPreloaded || typeof Image === 'undefined') return;
  spritesPreloaded = true;

  const loadEntry = (cacheKey: string, url: string, skinToInvalidate: string | null) => {
    const img = new Image();
    img.decoding = 'async';
    img.onload = () => {
      if (skinToInvalidate) {
        evictBakedSkinSprites(skinToInvalidate);
      }
      notifySpritesReady();
    };
    img.src = url;
    blenderSpriteImages.set(cacheKey, img);
  };

  for (const [colorId, url] of Object.entries(BLENDER_TILE_URL_MAP)) {
    loadEntry(`tile:${colorId}`, url, 'classic');
  }
  for (const [special, url] of Object.entries(BLENDER_SPECIAL_URL_MAP)) {
    if (url) {
      loadEntry(`special:${special}`, url, null);
    }
  }
}

export function getBlenderTileSprite(colorId: string): HTMLImageElement | null {
  preloadBlenderBlockSprites();
  const img = blenderSpriteImages.get(`tile:${colorId}`);
  if (img && img.complete && img.naturalWidth > 0) {
    return img;
  }
  return null;
}

export function getBlenderSpecialSprite(special: SpecialType): HTMLImageElement | null {
  if (special === 'none') return null;
  preloadBlenderBlockSprites();
  const img = blenderSpriteImages.get(`special:${special}`);
  if (img && img.complete && img.naturalWidth > 0) {
    return img;
  }
  return null;
}

function drawCenteredSpecialSprite(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  cx: number,
  cy: number,
  spriteSize: number
) {
  ctx.save();
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(img, cx - spriteSize / 2, cy - spriteSize / 2, spriteSize, spriteSize);
  ctx.restore();
}

export function clearBlockSpriteCache() {
  for (const sprite of tileSpriteCache.values()) {
    sprite.width = 0;
    sprite.height = 0;
  }
  tileSpriteCache.clear();
}

function renderBaseTileToContext(
  ctx: CanvasRenderingContext2D,
  bx: number,
  by: number,
  bs: number,
  colorIndex: number,
  skin: BlockSkin,
  cellSize: number
) {
  const idx = colorIndex % skin.palette.length;
  const token = BLOCK_PALETTE_TOKENS[idx % BLOCK_PALETTE_TOKENS.length];
  const baseColor = skin.palette[idx] ?? token.surface;
  const deepColor = skin.darkPalette[idx] ?? token.bottomShadow;

  const radius =
    skin.id === 'pixel'
      ? Math.min(2, bs * 0.14)
      : Math.min(bs / 2 - 0.5, Math.max(2.5, bs * SPACING_TOKENS.blockRadiusRatio));
  const bevel = Math.min(bs * 0.26, Math.max(1.8, bs * SPACING_TOKENS.blockBevelRatio));

  // Grounded palette-tinted drop shadow strictly clamped inside cell bounds (zero neighbor bleed)
  const maxRightRoom = Math.max(0, cellSize - (bx + bs) - 0.25);
  const maxBottomRoom = Math.max(0, cellSize - (by + bs) - 0.25);
  const shadowDirX = -LIGHT_SOURCE.vectorX; // +0.707 right
  const shadowDirY = -LIGHT_SOURCE.vectorY; // +0.707 down
  const shadowOffsetX = Math.min(maxRightRoom, Math.max(0.25, bs * 0.024 * shadowDirX));
  const shadowOffsetY = Math.min(maxBottomRoom, Math.max(0.45, bs * 0.048 * shadowDirY));

  drawRoundedRect(ctx, bx + shadowOffsetX, by + shadowOffsetY, bs, bs, radius);
  ctx.fillStyle = skin.shadow || SHADOW_TOKENS.blockCastShadow;
  ctx.fill();

  // Bake AAA Blender 3D ceramic tile into offscreen cache for the classic studio skin when loaded
  if (skin.id === 'classic') {
    const blenderTile = getBlenderTileSprite(token.id);
    if (blenderTile) {
      ctx.save();
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';
      ctx.drawImage(blenderTile, bx, by, bs, bs);
      ctx.restore();
      return;
    }
  }

  // Clip all 4 beveled facets + plateau + micro-texture cleanly inside rounded silhouette
  ctx.save();
  drawRoundedRect(ctx, bx, by, bs, bs, radius);
  ctx.clip();

  const x0 = bx;
  const y0 = by;
  const x1 = bx + bs;
  const y1 = by + bs;
  const ix0 = bx + bevel;
  const iy0 = by + bevel;
  const ix1 = bx + bs - bevel;
  const iy1 = by + bs - bevel;

  // Layer 1 & 2 & 3: Single unified 135-deg top-left key light across every skin
  const darkSurface = skin.id === 'magma' || skin.id === 'cyber' || skin.id === 'obsidian';
  const topColor =
    skin.id === 'magma'
      ? '#fdba74'
      : skin.id === 'gold' || skin.id === 'amber'
        ? '#fef9c3'
        : skin.id === 'classic'
          ? shadeHex(baseColor, 34)
          : darkSurface
            ? shadeHex(baseColor, 20)
            : shadeHex(baseColor, 26);
  const leftColor =
    skin.id === 'magma'
      ? baseColor
      : skin.id === 'gold'
        ? '#fde047'
        : skin.id === 'classic'
          ? shadeHex(baseColor, 16)
          : shadeHex(baseColor, 12);
  const rightColor =
    skin.id === 'magma'
      ? '#7c2d12'
      : skin.id === 'gold'
        ? '#d97706'
        : skin.id === 'classic'
          ? shadeHex(baseColor, -22)
          : darkSurface
            ? deepColor
            : shadeHex(baseColor, -17);
  const bottomColor =
    skin.id === 'magma'
      ? '#431407'
      : skin.id === 'gold'
        ? '#92400e'
        : skin.id === 'classic'
          ? shadeHex(baseColor, -30)
          : deepColor;

  // Base fill behind facets to prevent subpixel seam hairlines
  ctx.fillStyle = baseColor;
  ctx.fillRect(x0, y0, bs, bs);

  // 1) Top bright trapezoid facet (135 deg primary catch)
  ctx.beginPath();
  ctx.moveTo(x0, y0);
  ctx.lineTo(x1, y0);
  ctx.lineTo(ix1, iy0);
  ctx.lineTo(ix0, iy0);
  ctx.closePath();
  ctx.fillStyle = topColor;
  ctx.fill();

  // 2) Left sunlit trapezoid facet (135 deg secondary catch)
  ctx.beginPath();
  ctx.moveTo(x0, y0);
  ctx.lineTo(ix0, iy0);
  ctx.lineTo(ix0, iy1);
  ctx.lineTo(x0, y1);
  ctx.closePath();
  ctx.fillStyle = leftColor;
  ctx.fill();

  // 3) Right shaded trapezoid facet
  ctx.beginPath();
  ctx.moveTo(x1, y0);
  ctx.lineTo(x1, y1);
  ctx.lineTo(ix1, iy1);
  ctx.lineTo(ix1, iy0);
  ctx.closePath();
  ctx.fillStyle = rightColor;
  ctx.fill();

  // 4) Bottom deep shadow trapezoid facet (palette bottomShadow)
  ctx.beginPath();
  ctx.moveTo(x0, y1);
  ctx.lineTo(ix0, iy1);
  ctx.lineTo(ix1, iy1);
  ctx.lineTo(x1, y1);
  ctx.closePath();
  ctx.fillStyle = bottomColor;
  ctx.fill();

  // 5) Layer 4: Raised central plateau (135 deg directional matte-ceramic gradient)
  const centerGrad = ctx.createLinearGradient(ix0, iy0, ix1, iy1);
  if (skin.id === 'magma') {
    centerGrad.addColorStop(0, '#36130d');
    centerGrad.addColorStop(1, '#1a0806');
  } else if (skin.id === 'cyber') {
    centerGrad.addColorStop(0, '#162447');
    centerGrad.addColorStop(1, '#091026');
  } else if (skin.id === 'obsidian') {
    centerGrad.addColorStop(0, '#201c3d');
    centerGrad.addColorStop(1, '#0d0b21');
  } else if (skin.id === 'galaxy') {
    centerGrad.addColorStop(0, '#312e81');
    centerGrad.addColorStop(0.5, baseColor);
    centerGrad.addColorStop(1, '#1e1b4b');
  } else if (skin.id === 'gold') {
    // Rich gilded bevel framing high-contrast jewel fill (legible even at 13-16px)
    centerGrad.addColorStop(0, shadeHex(baseColor, 14));
    centerGrad.addColorStop(0.55, baseColor);
    centerGrad.addColorStop(1, deepColor);
  } else if (skin.id === 'amber') {
    centerGrad.addColorStop(0, '#fef08a');
    centerGrad.addColorStop(0.48, baseColor);
    centerGrad.addColorStop(1, '#b45309');
  } else if (skin.id === 'pearl') {
    centerGrad.addColorStop(0, '#f8fafc');
    centerGrad.addColorStop(0.45, baseColor);
    centerGrad.addColorStop(1, shadeHex(baseColor, -12));
  } else if (skin.id === 'wood') {
    centerGrad.addColorStop(0, shadeHex(baseColor, 10));
    centerGrad.addColorStop(0.6, baseColor);
    centerGrad.addColorStop(1, shadeHex(baseColor, -14));
  } else if (skin.id === 'classic') {
    centerGrad.addColorStop(0, shadeHex(baseColor, 12));
    centerGrad.addColorStop(0.5, baseColor);
    centerGrad.addColorStop(1, shadeHex(baseColor, -6));
  } else {
    centerGrad.addColorStop(0, shadeHex(baseColor, 8));
    centerGrad.addColorStop(0.55, baseColor);
    centerGrad.addColorStop(1, shadeHex(baseColor, -8));
  }
  ctx.fillStyle = centerGrad;
  ctx.fillRect(ix0 - 0.5, iy0 - 0.5, ix1 - ix0 + 1, iy1 - iy0 + 1);

  // Baked organic ceramic / sand micro-texture (zero per-frame cost)
  applyCeramicMicroTexture(ctx, ix0, iy0, ix1 - ix0, iy1 - iy0, idx + 1, skin.id);

  // Skin-specific material craft (strictly obeying 135-deg top-left lighting)
  const iw = ix1 - ix0;
  const ih = iy1 - iy0;
  if (skin.id === 'classic') {
    // Soft matte-satin ceramic rim reflection from top-left 135 deg
    const satinGrad = ctx.createLinearGradient(ix0, iy0, ix0 + iw * 0.65, iy0 + ih * 0.65);
    satinGrad.addColorStop(0, 'rgba(248, 250, 252, 0.28)');
    satinGrad.addColorStop(0.55, 'rgba(248, 250, 252, 0.08)');
    satinGrad.addColorStop(1, 'rgba(248, 250, 252, 0)');
    ctx.fillStyle = satinGrad;
    ctx.beginPath();
    ctx.moveTo(ix0 + 0.5, iy0 + 0.5);
    ctx.lineTo(ix1 - 0.5, iy0 + 0.5);
    ctx.lineTo(ix1 - 0.5, iy0 + ih * 0.34);
    ctx.quadraticCurveTo(bx + bs * 0.45, iy0 + ih * 0.22, ix0 + 0.5, iy0 + ih * 0.52);
    ctx.closePath();
    ctx.fill();

    // Gentle toy-crafted satin corner dot (muted ceramic, not harsh plastic glare)
    ctx.fillStyle = 'rgba(248, 250, 252, 0.42)';
    ctx.beginPath();
    ctx.ellipse(
      ix0 + iw * 0.21,
      iy0 + ih * 0.2,
      Math.max(1.2, bs * 0.072),
      Math.max(0.7, bs * 0.034),
      -0.65,
      0,
      Math.PI * 2
    );
    ctx.fill();
  } else if (skin.id === 'crystal' || skin.id === 'emerald') {
    // Crisp faceted gem cut radiating from 135 deg top-left
    ctx.fillStyle = 'rgba(248, 250, 252, 0.34)';
    ctx.beginPath();
    ctx.moveTo(x0, y0 + bs * 0.14);
    ctx.lineTo(x0 + bs * 0.62, y0);
    ctx.lineTo(x1, y0);
    ctx.lineTo(x0, y1);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = 'rgba(248, 250, 252, 0.28)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(ix0, iy1);
    ctx.lineTo(ix1, iy0);
    ctx.stroke();

    ctx.strokeStyle = skin.id === 'emerald' ? '#fde047' : 'rgba(248, 250, 252, 0.65)';
    ctx.lineWidth = 1.35;
    ctx.strokeRect(ix0 + 0.5, iy0 + 0.5, iw - 1, ih - 1);
  } else if (skin.id === 'magma') {
    ctx.strokeStyle = '#fde047';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(ix0 + 2, iy1 - 2.5);
    ctx.lineTo(bx + bs * 0.48, by + bs * 0.5);
    ctx.lineTo(ix1 - 2, iy0 + 2.5);
    ctx.stroke();
    ctx.strokeStyle = baseColor;
    ctx.lineWidth = 1.5;
    ctx.strokeRect(ix0, iy0, iw, ih);
  } else if (skin.id === 'pixel') {
    const px = Math.max(2, Math.floor(bs * 0.1));
    ctx.fillStyle = 'rgba(248, 250, 252, 0.5)';
    ctx.fillRect(ix0 + 1, iy0 + 1, px * 2, px);
    ctx.fillRect(ix0 + 1, iy0 + 1, px, px * 2);
    // Stepped bottom-right shadow pixel notch
    ctx.fillStyle = 'rgba(9, 16, 42, 0.22)';
    ctx.fillRect(ix1 - px - 1, iy1 - px - 1, px, px);
  } else if (skin.id === 'gold' || skin.id === 'sakura') {
    // 135 deg brushed sheen band for gold / porcelain sheen for sakura
    ctx.fillStyle = skin.id === 'gold' ? 'rgba(254, 249, 195, 0.28)' : 'rgba(248, 250, 252, 0.24)';
    ctx.beginPath();
    ctx.moveTo(ix0, iy0);
    ctx.lineTo(ix0 + iw * 0.62, iy0);
    ctx.lineTo(ix0, iy0 + ih * 0.62);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = skin.id === 'sakura' ? '#fde68a' : '#fef9c3';
    ctx.lineWidth = 1.35;
    ctx.strokeRect(ix0 + 0.5, iy0 + 0.5, iw - 1, ih - 1);
  } else if (skin.id === 'candy' || skin.id === 'pearl') {
    // Smooth glazed dome highlight strictly anchored at 135 deg top-left
    ctx.fillStyle = skin.id === 'pearl' ? 'rgba(248, 250, 252, 0.48)' : 'rgba(248, 250, 252, 0.42)';
    ctx.beginPath();
    ctx.ellipse(
      ix0 + iw * 0.3,
      iy0 + ih * 0.24,
      iw * 0.24,
      ih * 0.11,
      -0.48,
      0,
      Math.PI * 2
    );
    ctx.fill();
  } else if (skin.id === 'wood') {
    // Hand-carved wood grain waves + warm 135 deg chisel catch
    ctx.strokeStyle = 'rgba(67, 20, 7, 0.30)';
    ctx.lineWidth = 1.2;
    for (let row = 1; row <= 2; row++) {
      const gy = iy0 + (ih * row) / 3;
      ctx.beginPath();
      ctx.moveTo(ix0 + 1, gy);
      ctx.quadraticCurveTo(bx + bs * 0.48, gy - 2.1, ix1 - 1, gy + 1.1);
      ctx.stroke();
    }
    ctx.strokeStyle = 'rgba(254, 243, 199, 0.22)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(ix0 + 1, iy0 + ih * 0.2);
    ctx.quadraticCurveTo(bx + bs * 0.5, iy0 + ih * 0.15, ix1 - 2, iy0 + ih * 0.22);
    ctx.stroke();
  } else if (skin.id === 'cyber') {
    ctx.strokeStyle = baseColor;
    ctx.lineWidth = 1.45;
    ctx.beginPath();
    ctx.moveTo(ix0 + 2, iy0 + ih * 0.35);
    ctx.lineTo(ix0 + iw * 0.45, iy0 + ih * 0.35);
    ctx.lineTo(ix1 - 3, iy1 - ih * 0.28);
    ctx.stroke();
    ctx.fillStyle = '#fef9c3';
    ctx.beginPath();
    ctx.arc(ix1 - 3.5, iy1 - ih * 0.28, 1.8, 0, Math.PI * 2);
    ctx.fill();
  } else if (skin.id === 'amber') {
    ctx.fillStyle = 'rgba(254, 249, 195, 0.34)';
    ctx.beginPath();
    ctx.moveTo(ix0, iy0);
    ctx.lineTo(ix0 + iw * 0.62, iy0);
    ctx.lineTo(ix0, iy0 + ih * 0.62);
    ctx.closePath();
    ctx.fill();
  } else if (skin.id === 'obsidian') {
    ctx.strokeStyle = baseColor;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(bx + bs * 0.5, iy0 + 2);
    ctx.lineTo(ix1 - 2.5, by + bs * 0.5);
    ctx.lineTo(bx + bs * 0.5, iy1 - 2);
    ctx.lineTo(ix0 + 2.5, by + bs * 0.5);
    ctx.closePath();
    ctx.stroke();
  } else if (skin.id === 'starlight') {
    // Celestial 4-point star flare + brass bevel accent
    ctx.fillStyle = 'rgba(254, 240, 138, 0.44)';
    const cx = bx + bs * 0.5;
    const cy = by + bs * 0.5;
    const arm = bs * 0.25;
    ctx.beginPath();
    ctx.moveTo(cx, cy - arm);
    ctx.lineTo(cx + arm * 0.28, cy - arm * 0.28);
    ctx.lineTo(cx + arm, cy);
    ctx.lineTo(cx + arm * 0.28, cy + arm * 0.28);
    ctx.lineTo(cx, cy + arm);
    ctx.lineTo(cx - arm * 0.28, cy + arm * 0.28);
    ctx.lineTo(cx - arm, cy);
    ctx.lineTo(cx - arm * 0.28, cy - arm * 0.28);
    ctx.closePath();
    ctx.fill();
  } else if (skin.id === 'titanium') {
    // Forged brushed steel diagonal sheen + corner rivets
    ctx.fillStyle = 'rgba(226, 232, 240, 0.24)';
    ctx.beginPath();
    ctx.moveTo(ix0, iy0 + ih * 0.22);
    ctx.lineTo(ix0 + iw * 0.22, iy0);
    ctx.lineTo(ix1, iy1 - ih * 0.22);
    ctx.lineTo(ix1 - iw * 0.22, iy1);
    ctx.closePath();
    ctx.fill();
    if (bs >= 18) {
      ctx.fillStyle = 'rgba(251, 191, 36, 0.55)';
      const r = Math.max(1.2, bs * 0.045);
      for (const [rx, ry] of [
        [ix0 + bs * 0.12, iy0 + bs * 0.12],
        [ix1 - bs * 0.12, iy0 + bs * 0.12],
        [ix0 + bs * 0.12, iy1 - bs * 0.12],
        [ix1 - bs * 0.12, iy1 - bs * 0.12],
      ]) {
        ctx.beginPath();
        ctx.arc(rx, ry, r, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  // Colorblind micro-emblems across all sizes (bs >= 10) and every skin (including line-art skins)
  if (bs >= 10) {
    const isLineArtSkin = skin.id === 'magma' || skin.id === 'cyber' || skin.id === 'obsidian';
    if (!isLineArtSkin) {
      drawMicroEmblem(ctx, bx + bs / 2, by + bs / 2, bs, token.emblem, 1, false);
    } else if (bs >= 24) {
      drawMicroEmblem(ctx, ix0 + iw * 0.24, iy0 + ih * 0.24, bs, token.emblem, 0.62, true);
    } else {
      drawMicroEmblem(ctx, bx + bs / 2, by + bs / 2, bs, token.emblem, 0.9, true);
    }
  }

  // Crisp 135-deg top-left inner rim catch + bottom-right bevel crease
  ctx.strokeStyle = skin.id === 'classic' ? 'rgba(255, 255, 255, 0.28)' : 'rgba(248, 250, 252, 0.30)';
  ctx.lineWidth = Math.max(0.95, bs * 0.032);
  ctx.beginPath();
  ctx.moveTo(ix0 + 0.8, iy1 - 0.8);
  ctx.lineTo(ix0 + 0.8, iy0 + 0.8);
  ctx.lineTo(ix1 - 0.8, iy0 + 0.8);
  ctx.stroke();

  ctx.strokeStyle = skin.id === 'classic' ? 'rgba(10, 15, 35, 0.28)' : 'rgba(9, 16, 42, 0.22)';
  ctx.lineWidth = Math.max(0.9, bs * 0.028);
  ctx.beginPath();
  ctx.moveTo(ix1 - 0.8, iy0 + 1.2);
  ctx.lineTo(ix1 - 0.8, iy1 - 0.8);
  ctx.lineTo(ix0 + 1.2, iy1 - 0.8);
  ctx.stroke();

  ctx.restore(); // end rounded-rect clip

  // Crisp 1px dark hairline border separating neighboring same-color blocks cleanly
  drawRoundedRect(ctx, bx + 0.5, by + 0.5, bs - 1, bs - 1, radius);
  ctx.strokeStyle = skin.id === 'classic' ? 'rgba(10, 15, 35, 0.38)' : SHADOW_TOKENS.blockStroke;
  ctx.lineWidth = skin.id === 'classic' ? 1.0 : 1.35;
  ctx.stroke();
}

function getBlockCellPadding(size: number): number {
  return size >= 26
    ? Math.max(0.85, size * 0.025)
    : Math.max(0.55, size * 0.025);
}

function getBakedTileSprite(size: number, colorIndex: number, skin: BlockSkin): HTMLCanvasElement | null {
  if (typeof document === 'undefined') return null;
  const quantSize = Math.max(10, Math.round(size));
  const dpr = typeof window !== 'undefined' ? Math.min(window.devicePixelRatio || 1, 2) : 1;
  const idx = colorIndex % skin.palette.length;
  const key = `${skin.id}:${idx}:${quantSize}:${dpr}`;
  const existing = tileSpriteCache.get(key);
  if (existing) {
    // Refresh recency for O(1) Map-order LRU eviction
    tileSpriteCache.delete(key);
    tileSpriteCache.set(key, existing);
    return existing;
  }

  const sprite = document.createElement('canvas');
  sprite.width = Math.round(quantSize * dpr);
  sprite.height = Math.round(quantSize * dpr);
  const sCtx = sprite.getContext('2d');
  if (!sCtx) return null;

  sCtx.save();
  sCtx.scale(dpr, dpr);
  const pad = getBlockCellPadding(quantSize);
  const bs = quantSize - pad * 2;
  renderBaseTileToContext(sCtx, pad, pad, bs, idx, skin, quantSize);
  sCtx.restore();

  while (tileSpriteCache.size >= MAX_TILE_SPRITES) {
    const oldestKey = tileSpriteCache.keys().next().value;
    if (oldestKey === undefined) break;
    const evicted = tileSpriteCache.get(oldestKey);
    if (evicted) {
      evicted.width = 0;
      evicted.height = 0;
    }
    tileSpriteCache.delete(oldestKey);
  }
  tileSpriteCache.set(key, sprite);
  return sprite;
}

/**
 * Studio 60 FPS 4-sided beveled block renderer with offscreen sprite caching,
 * single 135-deg top-left key light, organic ceramic micro-texture, and colorblind micro-emblems.
 */
export function drawStyledBlock(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  size: number,
  colorIndex: number,
  skin: BlockSkin,
  special: SpecialType = 'none',
  iceHp = 1,
  alpha = 1,
  timeMs = 0,
  scaleX = 1,
  scaleY = 1
) {
  const sprite = getBakedTileSprite(size, colorIndex, skin);
  const needsSpecialOverlay =
    skin.id === 'galaxy' ||
    (special === 'ice' && iceHp > 1) ||
    special === 'bomb' ||
    special === 'prism' ||
    special === 'gold_cup';

  // Fast path: plain cached block with no scale/alpha/special avoids ctx.save/restore stack churn
  if (sprite && alpha === 1 && scaleX === 1 && scaleY === 1 && !needsSpecialOverlay) {
    ctx.drawImage(sprite, x, y, size, size);
    return;
  }

  ctx.save();
  if (alpha !== 1) {
    ctx.globalAlpha = alpha;
  }
  if (scaleX !== 1 || scaleY !== 1) {
    const cx = x + size / 2;
    const cy = y + size / 2;
    ctx.translate(cx, cy);
    ctx.scale(scaleX, scaleY);
    ctx.translate(-cx, -cy);
  }

  const pad = getBlockCellPadding(size);
  const bx = x + pad;
  const by = y + pad;
  const bs = size - pad * 2;
  const radius =
    skin.id === 'pixel'
      ? Math.min(2, bs * 0.14)
      : Math.min(bs / 2 - 0.5, Math.max(2.5, bs * SPACING_TOKENS.blockRadiusRatio));

  // Blit cached base tile sprite for silky 60 FPS frame budget
  if (sprite) {
    ctx.drawImage(sprite, x, y, size, size);
  } else {
    renderBaseTileToContext(ctx, bx, by, bs, colorIndex, skin, size);
  }

  // Animated galaxy twinkle overlay
  if (skin.id === 'galaxy') {
    const bevel = Math.max(3, bs * SPACING_TOKENS.blockBevelRatio);
    const ix0 = bx + bevel;
    const iy0 = by + bevel;
    const iw = bs - bevel * 2;
    const pulse = 0.45 + 0.5 * Math.sin(timeMs * 0.005 + colorIndex * 1.7);
    ctx.fillStyle = `rgba(248, 250, 252, ${pulse.toFixed(2)})`;
    ctx.beginPath();
    ctx.arc(ix0 + iw * 0.28, iy0 + iw * 0.3, Math.max(1.3, bs * 0.06), 0, Math.PI * 2);
    ctx.arc(ix0 + iw * 0.74, iy0 + iw * 0.68, Math.max(1.1, bs * 0.05), 0, Math.PI * 2);
    ctx.fill();
  }

  // SPECIAL TILE VECTOR ARTWORK (<200ms readability at game speed)
  const cx = bx + bs / 2;
  const cy = by + bs / 2;

  if (special === 'ice' && iceHp > 1) {
    // Frosted translucent ice glaze + high-contrast crystalline rim + embossed snow crystal
    drawRoundedRect(ctx, bx, by, bs, bs, radius);
    const frostGrad = ctx.createLinearGradient(bx, by, bx + bs, by + bs);
    frostGrad.addColorStop(0, 'rgba(224, 242, 254, 0.90)');
    frostGrad.addColorStop(0.5, 'rgba(125, 211, 252, 0.66)');
    frostGrad.addColorStop(1, 'rgba(56, 189, 248, 0.80)');
    ctx.fillStyle = frostGrad;
    ctx.fill();

    // 135-deg frozen sheen facet
    ctx.save();
    drawRoundedRect(ctx, bx, by, bs, bs, radius);
    ctx.clip();
    ctx.fillStyle = 'rgba(248, 250, 252, 0.38)';
    ctx.beginPath();
    ctx.moveTo(bx, by);
    ctx.lineTo(bx + bs * 0.68, by);
    ctx.lineTo(bx, by + bs * 0.68);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    drawRoundedRect(ctx, bx + 0.75, by + 0.75, bs - 1.5, bs - 1.5, radius);
    ctx.strokeStyle = '#f8fafc';
    ctx.lineWidth = 2;
    ctx.stroke();

    const ice3d = getBlenderSpecialSprite('ice');
    if (ice3d) {
      drawCenteredSpecialSprite(ctx, ice3d, cx, cy, bs * 0.80);
    } else {
      const arm = bs * 0.26;
      ctx.lineCap = 'round';
      // Deep arctic navy backing stroke for instant contrast
      ctx.strokeStyle = '#0c4a6e';
      ctx.lineWidth = Math.max(2.1, bs * 0.085);
      for (let i = 0; i < 3; i++) {
        const ang = (Math.PI / 3) * i;
        ctx.beginPath();
        ctx.moveTo(cx - Math.cos(ang) * arm, cy - Math.sin(ang) * arm);
        ctx.lineTo(cx + Math.cos(ang) * arm, cy + Math.sin(ang) * arm);
        ctx.stroke();
      }
      // Crisp frost white crystal arms
      ctx.strokeStyle = '#f8fafc';
      ctx.lineWidth = Math.max(1.1, bs * 0.042);
      for (let i = 0; i < 3; i++) {
        const ang = (Math.PI / 3) * i;
        ctx.beginPath();
        ctx.moveTo(cx - Math.cos(ang) * (arm * 0.9), cy - Math.sin(ang) * (arm * 0.9));
        ctx.lineTo(cx + Math.cos(ang) * (arm * 0.9), cy + Math.sin(ang) * (arm * 0.9));
        ctx.stroke();
      }
      ctx.fillStyle = '#f8fafc';
      ctx.strokeStyle = '#0c4a6e';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.arc(cx, cy, bs * 0.08, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
  } else if (special === 'bomb') {
    const pulse = 0.7 + 0.3 * Math.sin(timeMs * 0.011);
    drawRoundedRect(ctx, bx + 1, by + 1, bs - 2, bs - 2, radius);
    ctx.strokeStyle = `rgba(251, 146, 60, ${pulse.toFixed(2)})`;
    ctx.lineWidth = 2.4;
    ctx.stroke();

    const bomb3d = getBlenderSpecialSprite('bomb');
    if (bomb3d) {
      drawCenteredSpecialSprite(ctx, bomb3d, cx, cy, bs * 0.84);
    } else {
      // High-contrast deep navy-slate bomb core (zero #000000)
      const r = bs * 0.27;
      ctx.fillStyle = '#111e42';
      ctx.beginPath();
      ctx.arc(cx - 1, cy + 2, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#fb923c';
      ctx.lineWidth = 1.65;
      ctx.stroke();

      // 135-deg top-left highlight crescent on bomb sphere
      ctx.fillStyle = 'rgba(248, 250, 252, 0.56)';
      ctx.beginPath();
      ctx.arc(cx - r * 0.42, cy + 2 - r * 0.38, r * 0.27, 0, Math.PI * 2);
      ctx.fill();

      // Fuse & live pulsing ember spark
      ctx.strokeStyle = '#fde047';
      ctx.lineWidth = 1.9;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(cx + r * 0.4, cy + 2 - r * 0.8);
      ctx.quadraticCurveTo(cx + r * 0.9, cy - r * 1.2, cx + r * 1.15, cy - r * 0.85);
      ctx.stroke();

      ctx.fillStyle = '#fb923c';
      ctx.beginPath();
      ctx.arc(cx + r * 1.15, cy - r * 0.85, bs * (0.085 + 0.03 * pulse), 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fef9c3';
      ctx.beginPath();
      ctx.arc(cx + r * 1.15, cy - r * 0.85, bs * 0.044, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (special === 'prism') {
    const pulse = 0.72 + 0.28 * Math.sin(timeMs * 0.009);
    // Multi-faceted crystalline cut overlay
    ctx.save();
    drawRoundedRect(ctx, bx, by, bs, bs, radius);
    ctx.clip();
    ctx.fillStyle = 'rgba(248, 250, 252, 0.26)';
    ctx.beginPath();
    ctx.moveTo(bx, by);
    ctx.lineTo(bx + bs, by);
    ctx.lineTo(cx, cy);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = 'rgba(186, 230, 253, 0.22)';
    ctx.beginPath();
    ctx.moveTo(bx, by);
    ctx.lineTo(cx, cy);
    ctx.lineTo(bx, by + bs);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = 'rgba(253, 224, 71, 0.18)';
    ctx.beginPath();
    ctx.moveTo(bx + bs, by + bs);
    ctx.lineTo(cx, cy);
    ctx.lineTo(bx, by + bs);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    drawRoundedRect(ctx, bx + 1, by + 1, bs - 2, bs - 2, radius);
    ctx.strokeStyle = `rgba(248, 250, 252, ${pulse.toFixed(2)})`;
    ctx.lineWidth = 2;
    ctx.stroke();

    const prism3d = getBlenderSpecialSprite('prism');
    if (prism3d) {
      drawCenteredSpecialSprite(ctx, prism3d, cx, cy, bs * 0.86);
    } else {
      // High-contrast 8-point prism star with navy outline so it pops on bright blocks too
      const outer = bs * 0.31;
      const inner = bs * 0.105;
      ctx.beginPath();
      for (let i = 0; i < 8; i++) {
        const rad = i % 2 === 0 ? outer : inner;
        const ang = (Math.PI / 4) * i - Math.PI / 2;
        const px = cx + Math.cos(ang) * rad;
        const py = cy + Math.sin(ang) * rad;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.strokeStyle = SHADOW_TOKENS.popupStroke;
      ctx.lineWidth = Math.max(1.5, bs * 0.055);
      ctx.stroke();
      ctx.fillStyle = '#f8fafc';
      ctx.fill();
    }
  } else if (special === 'gold_cup') {
    const pulse = 0.72 + 0.28 * Math.sin(timeMs * 0.01);
    drawRoundedRect(ctx, bx + 1, by + 1, bs - 2, bs - 2, radius);
    ctx.strokeStyle = `rgba(253, 224, 71, ${pulse.toFixed(2)})`;
    ctx.lineWidth = 2.6;
    ctx.stroke();

    const cup3d = getBlenderSpecialSprite('gold_cup');
    if (cup3d) {
      drawCenteredSpecialSprite(ctx, cup3d, cx, cy, bs * 0.84);
    } else {
      // Sculpted Gold Cup / Trophy Crest inside block
      const r = bs * 0.25;
      ctx.fillStyle = '#fef08a';
      ctx.strokeStyle = SHADOW_TOKENS.popupStroke;
      ctx.lineWidth = Math.max(1.4, bs * 0.05);
      ctx.beginPath();
      ctx.moveTo(cx - r, cy - r * 0.8);
      ctx.lineTo(cx + r, cy - r * 0.8);
      ctx.lineTo(cx + r * 0.65, cy + r * 0.25);
      ctx.lineTo(cx - r * 0.65, cy + r * 0.25);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.fillRect(cx - r * 0.22, cy + r * 0.25, r * 0.44, r * 0.5);
      ctx.fillRect(cx - r * 0.6, cy + r * 0.72, r * 1.2, r * 0.28);
    }
  }

  ctx.restore();
}
