import {
  BLOCK_PALETTE_TOKENS,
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
 * Subtle deterministic micro-emblem inside the block plateau so colorblind players
 * and small-screen users can distinguish colors effortlessly without hurting aesthetics.
 */
function drawMicroEmblem(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  bs: number,
  emblem: MicroEmblemKind
) {
  ctx.save();
  ctx.strokeStyle = 'rgba(248, 250, 252, 0.16)';
  ctx.fillStyle = 'rgba(248, 250, 252, 0.15)';
  ctx.lineWidth = Math.max(1.1, bs * 0.042);
  ctx.lineCap = 'round';
  const r = bs * 0.11;

  switch (emblem) {
    case 'dot':
      ctx.beginPath();
      ctx.arc(cx, cy, r * 0.58, 0, Math.PI * 2);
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
      drawRoundedRect(ctx, cx - r * 1.1, cy - r * 0.35, r * 2.2, r * 0.7, r * 0.35);
      ctx.fill();
      break;
    case 'ring':
      ctx.beginPath();
      ctx.arc(cx, cy, r * 0.85, 0, Math.PI * 2);
      ctx.stroke();
      break;
    case 'cross':
      ctx.beginPath();
      ctx.moveTo(cx - r * 0.8, cy);
      ctx.lineTo(cx + r * 0.8, cy);
      ctx.moveTo(cx, cy - r * 0.8);
      ctx.lineTo(cx, cy + r * 0.8);
      ctx.stroke();
      break;
    case 'chevron':
      ctx.beginPath();
      ctx.moveTo(cx - r * 0.85, cy + r * 0.35);
      ctx.lineTo(cx, cy - r * 0.45);
      ctx.lineTo(cx + r * 0.85, cy + r * 0.35);
      ctx.stroke();
      break;
    case 'twin':
      ctx.beginPath();
      ctx.arc(cx - r * 0.55, cy, r * 0.36, 0, Math.PI * 2);
      ctx.arc(cx + r * 0.55, cy, r * 0.36, 0, Math.PI * 2);
      ctx.fill();
      break;
  }
  ctx.restore();
}

/**
 * Adds ultra-subtle organic micro-grain onto baked block tiles so surfaces feel
 * tactile & crafted rather than sterile digital vector gradients.
 */
function applyMicroGrain(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, seed: number) {
  ctx.save();
  const step = Math.max(3, Math.floor(w / 10));
  for (let gy = 2; gy < h - 2; gy += step) {
    for (let gx = 2; gx < w - 2; gx += step) {
      const hash = ((gx * 73856093) ^ (gy * 19349663) ^ (seed * 83492791)) & 255;
      if ((hash & 3) === 0) {
        ctx.fillStyle = hash > 128 ? 'rgba(255, 255, 255, 0.032)' : 'rgba(9, 16, 42, 0.035)';
        ctx.fillRect(x + gx, y + gy, 1.4, 1.4);
      }
    }
  }
  ctx.restore();
}

// Offscreen sprite atlas cache for 60 FPS performance: key = `${skinId}:${colorIdx}:${pxSize}:${dpr}`
const tileSpriteCache = new Map<string, HTMLCanvasElement>();

export function clearBlockSpriteCache() {
  tileSpriteCache.clear();
}

function renderBaseTileToContext(
  ctx: CanvasRenderingContext2D,
  bx: number,
  by: number,
  bs: number,
  colorIndex: number,
  skin: BlockSkin
) {
  const idx = colorIndex % skin.palette.length;
  const token = BLOCK_PALETTE_TOKENS[idx % BLOCK_PALETTE_TOKENS.length];
  const baseColor = skin.palette[idx] ?? token.surface;
  const deepColor = skin.darkPalette[idx] ?? token.bottomShadow;

  const radius =
    skin.id === 'pixel'
      ? Math.min(2, bs * 0.25)
      : Math.min(bs / 2 - 0.5, Math.max(2.5, bs * SPACING_TOKENS.blockRadiusRatio));
  const bevel = Math.min(bs * 0.26, Math.max(1.8, bs * SPACING_TOKENS.blockBevelRatio));

  // Grounded palette-tinted drop shadow strictly within the cell margin (zero neighbor bleed)
  const shadowOffsetX = Math.min(0.6, bs * 0.02);
  const shadowOffsetY = Math.min(1.4, bs * 0.04);
  drawRoundedRect(ctx, bx + shadowOffsetX, by + shadowOffsetY, bs, bs, radius);
  ctx.fillStyle = SHADOW_TOKENS.blockCastShadow;
  ctx.fill();

  // Clip all 4 beveled facets cleanly inside the rounded tile silhouette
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

  // Single consistent top-left (135°) light direction across every skin
  const darkSurface = skin.id === 'magma' || skin.id === 'cyber' || skin.id === 'obsidian';
  const topColor =
    skin.id === 'magma'
      ? '#fdba74'
      : skin.id === 'gold' || skin.id === 'amber'
        ? '#fef9c3'
        : darkSurface
          ? shadeHex(baseColor, 18)
          : shadeHex(baseColor, 26);
  const leftColor = skin.id === 'magma' ? baseColor : shadeHex(baseColor, 11);
  const rightColor = skin.id === 'magma' ? '#7c2d12' : darkSurface ? deepColor : shadeHex(baseColor, -18);
  const bottomColor = skin.id === 'magma' ? '#431407' : deepColor;

  // 1) Top bright trapezoid facet
  ctx.beginPath();
  ctx.moveTo(x0, y0);
  ctx.lineTo(x1, y0);
  ctx.lineTo(ix1, iy0);
  ctx.lineTo(ix0, iy0);
  ctx.closePath();
  ctx.fillStyle = topColor;
  ctx.fill();

  // 2) Left sunlit trapezoid facet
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

  // 4) Bottom deep shadow trapezoid facet
  ctx.beginPath();
  ctx.moveTo(x0, y1);
  ctx.lineTo(ix0, iy1);
  ctx.lineTo(ix1, iy1);
  ctx.lineTo(x1, y1);
  ctx.closePath();
  ctx.fillStyle = bottomColor;
  ctx.fill();

  // 5) Raised central plateau face (top-left -> bottom-right directional gradient)
  const centerGrad = ctx.createLinearGradient(ix0, iy0, ix1, iy1);
  if (skin.id === 'magma') {
    centerGrad.addColorStop(0, '#36130d');
    centerGrad.addColorStop(1, '#1a0806');
  } else if (skin.id === 'cyber') {
    centerGrad.addColorStop(0, '#162447');
    centerGrad.addColorStop(1, '#091026');
  } else if (skin.id === 'obsidian') {
    centerGrad.addColorStop(0, '#1e1b38');
    centerGrad.addColorStop(1, '#0c0a1d');
  } else if (skin.id === 'galaxy') {
    centerGrad.addColorStop(0, '#2e1065');
    centerGrad.addColorStop(0.55, baseColor);
    centerGrad.addColorStop(1, '#1e1b4b');
  } else if (skin.id === 'gold' || skin.id === 'amber') {
    centerGrad.addColorStop(0, '#fef08a');
    centerGrad.addColorStop(0.5, baseColor);
    centerGrad.addColorStop(1, '#b45309');
  } else if (skin.id === 'pearl') {
    centerGrad.addColorStop(0, '#ffffff');
    centerGrad.addColorStop(0.45, baseColor);
    centerGrad.addColorStop(1, shadeHex(baseColor, -12));
  } else {
    centerGrad.addColorStop(0, shadeHex(baseColor, 9));
    centerGrad.addColorStop(1, shadeHex(baseColor, -9));
  }
  ctx.fillStyle = centerGrad;
  ctx.fillRect(ix0 - 0.5, iy0 - 0.5, ix1 - ix0 + 1, iy1 - iy0 + 1);

  // Subtle crafted micro-grain texture
  applyMicroGrain(ctx, ix0, iy0, ix1 - ix0, iy1 - iy0, idx + 1);

  // Skin-specific specular details on center plateau
  if (skin.id === 'classic') {
    ctx.fillStyle = 'rgba(255, 255, 255, 0.34)';
    ctx.beginPath();
    ctx.moveTo(ix0 + 1, iy0 + 1);
    ctx.lineTo(ix1 - 1, iy0 + 1);
    ctx.lineTo(ix1 - 1, iy0 + (iy1 - iy0) * 0.32);
    ctx.quadraticCurveTo(
      bx + bs * 0.5,
      iy0 + (iy1 - iy0) * 0.2,
      ix0 + 1,
      iy0 + (iy1 - iy0) * 0.42
    );
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = 'rgba(255,255,255,0.68)';
    ctx.beginPath();
    ctx.ellipse(
      ix0 + (ix1 - ix0) * 0.22,
      iy0 + (iy1 - iy0) * 0.22,
      bs * 0.08,
      bs * 0.04,
      -0.5,
      0,
      Math.PI * 2
    );
    ctx.fill();
  } else if (skin.id === 'crystal' || skin.id === 'emerald') {
    ctx.fillStyle = 'rgba(255,255,255,0.38)';
    ctx.beginPath();
    ctx.moveTo(x0, y0 + bs * 0.15);
    ctx.lineTo(x0 + bs * 0.55, y0);
    ctx.lineTo(x1, y0);
    ctx.lineTo(x0, y1);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = skin.id === 'emerald' ? '#fde047' : 'rgba(255,255,255,0.65)';
    ctx.lineWidth = 1.4;
    ctx.strokeRect(ix0 + 0.5, iy0 + 0.5, ix1 - ix0 - 1, iy1 - iy0 - 1);
  } else if (skin.id === 'magma') {
    ctx.strokeStyle = '#fde047';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(ix0 + 2, iy1 - 3);
    ctx.lineTo(bx + bs * 0.48, by + bs * 0.52);
    ctx.lineTo(ix1 - 2, iy0 + 3);
    ctx.stroke();
    ctx.strokeStyle = baseColor;
    ctx.lineWidth = 1.6;
    ctx.strokeRect(ix0, iy0, ix1 - ix0, iy1 - iy0);
  } else if (skin.id === 'pixel') {
    ctx.fillStyle = 'rgba(255,255,255,0.48)';
    const px = Math.max(2, Math.floor(bs * 0.1));
    ctx.fillRect(ix0 + 1, iy0 + 1, px * 2, px);
    ctx.fillRect(ix0 + 1, iy0 + 1, px, px * 2);
  } else if (skin.id === 'gold' || skin.id === 'sakura') {
    ctx.strokeStyle = skin.id === 'sakura' ? '#fde68a' : '#fef9c3';
    ctx.lineWidth = 1.4;
    ctx.strokeRect(ix0 + 0.5, iy0 + 0.5, ix1 - ix0 - 1, iy1 - iy0 - 1);
  } else if (skin.id === 'candy' || skin.id === 'pearl') {
    ctx.fillStyle = skin.id === 'pearl' ? 'rgba(255, 255, 255, 0.52)' : 'rgba(255, 255, 255, 0.44)';
    ctx.beginPath();
    ctx.ellipse(
      ix0 + (ix1 - ix0) * 0.34,
      iy0 + (iy1 - iy0) * 0.25,
      (ix1 - ix0) * 0.26,
      (iy1 - iy0) * 0.12,
      -0.38,
      0,
      Math.PI * 2
    );
    ctx.fill();
  } else if (skin.id === 'wood') {
    ctx.strokeStyle = 'rgba(67, 20, 7, 0.28)';
    ctx.lineWidth = 1.25;
    for (let row = 1; row <= 2; row++) {
      const gy = iy0 + ((iy1 - iy0) * row) / 3;
      ctx.beginPath();
      ctx.moveTo(ix0 + 1, gy);
      ctx.quadraticCurveTo(bx + bs * 0.5, gy - 2.2, ix1 - 1, gy + 1.2);
      ctx.stroke();
    }
  } else if (skin.id === 'cyber') {
    ctx.strokeStyle = baseColor;
    ctx.lineWidth = 1.45;
    ctx.beginPath();
    ctx.moveTo(ix0 + 2, iy0 + (iy1 - iy0) * 0.35);
    ctx.lineTo(ix0 + (ix1 - ix0) * 0.45, iy0 + (iy1 - iy0) * 0.35);
    ctx.lineTo(ix1 - 3, iy1 - (iy1 - iy0) * 0.28);
    ctx.stroke();
    ctx.fillStyle = '#fef9c3';
    ctx.beginPath();
    ctx.arc(ix1 - 3.5, iy1 - (iy1 - iy0) * 0.28, 1.8, 0, Math.PI * 2);
    ctx.fill();
  } else if (skin.id === 'amber') {
    ctx.fillStyle = 'rgba(254, 249, 195, 0.36)';
    ctx.beginPath();
    ctx.moveTo(ix0, iy0);
    ctx.lineTo(ix0 + (ix1 - ix0) * 0.6, iy0);
    ctx.lineTo(ix0, iy0 + (iy1 - iy0) * 0.6);
    ctx.closePath();
    ctx.fill();
  } else if (skin.id === 'obsidian') {
    ctx.strokeStyle = baseColor;
    ctx.lineWidth = 1.65;
    ctx.beginPath();
    ctx.moveTo(bx + bs * 0.5, iy0 + 2);
    ctx.lineTo(ix1 - 2.5, by + bs * 0.5);
    ctx.lineTo(bx + bs * 0.5, iy1 - 2);
    ctx.lineTo(ix0 + 2.5, by + bs * 0.5);
    ctx.closePath();
    ctx.stroke();
  }

  // Secondary colorblind micro-emblem in center plateau (skips busy line-art skins)
  if (skin.id !== 'magma' && skin.id !== 'cyber' && skin.id !== 'obsidian' && bs >= 18) {
    drawMicroEmblem(ctx, bx + bs / 2, by + bs / 2, bs, token.emblem);
  }

  // Crisp 2.5D inner top-left ridge glint & bottom-right bevel crease
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.30)';
  ctx.lineWidth = Math.max(1, bs * 0.032);
  ctx.beginPath();
  ctx.moveTo(ix0 + 1, iy1 - 1);
  ctx.lineTo(ix0 + 1, iy0 + 1);
  ctx.lineTo(ix1 - 1, iy0 + 1);
  ctx.stroke();

  ctx.restore(); // end rounded-rect clip

  // Crisp palette-navy outer stroke so adjacent blocks stay separated
  drawRoundedRect(ctx, bx + 0.5, by + 0.5, bs - 1, bs - 1, radius);
  ctx.strokeStyle = SHADOW_TOKENS.blockStroke;
  ctx.lineWidth = 1.35;
  ctx.stroke();
}

function getBlockCellPadding(size: number): number {
  return size >= 26
    ? Math.max(2.0, size * SPACING_TOKENS.blockMarginRatio)
    : Math.max(1.0, size * SPACING_TOKENS.blockMarginRatio);
}

function getBakedTileSprite(size: number, colorIndex: number, skin: BlockSkin): HTMLCanvasElement | null {
  if (typeof document === 'undefined') return null;
  const quantSize = Math.max(10, Math.round(size));
  const dpr = typeof window !== 'undefined' ? Math.min(window.devicePixelRatio || 1, 2) : 1;
  const idx = colorIndex % skin.palette.length;
  const key = `${skin.id}:${idx}:${quantSize}:${dpr}`;
  const existing = tileSpriteCache.get(key);
  if (existing) return existing;

  const sprite = document.createElement('canvas');
  sprite.width = Math.round(quantSize * dpr);
  sprite.height = Math.round(quantSize * dpr);
  const sCtx = sprite.getContext('2d');
  if (!sCtx) return null;

  sCtx.save();
  sCtx.scale(dpr, dpr);
  const pad = getBlockCellPadding(quantSize);
  const bs = quantSize - pad * 2;
  renderBaseTileToContext(sCtx, pad, pad, bs, idx, skin);
  sCtx.restore();

  if (tileSpriteCache.size > 240) {
    tileSpriteCache.clear();
  }
  tileSpriteCache.set(key, sprite);
  return sprite;
}

/**
 * Studio 60 FPS 4-sided beveled block renderer with offscreen sprite caching,
 * single top-left key light, organic micro-grain, and colorblind micro-emblems.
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
  ctx.save();
  ctx.globalAlpha = alpha;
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
      ? Math.min(2, bs * 0.25)
      : Math.min(bs / 2 - 0.5, Math.max(2.5, bs * SPACING_TOKENS.blockRadiusRatio));

  // Blit cached base tile sprite for silky 60 FPS frame budget
  const sprite = getBakedTileSprite(size, colorIndex, skin);
  if (sprite) {
    ctx.drawImage(sprite, x, y, size, size);
  } else {
    renderBaseTileToContext(ctx, bx, by, bs, colorIndex, skin);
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

  // SPECIAL TILE VECTOR ARTWORK
  const cx = bx + bs / 2;
  const cy = by + bs / 2;

  if (special === 'ice' && iceHp > 1) {
    drawRoundedRect(ctx, bx, by, bs, bs, radius);
    const frostGrad = ctx.createLinearGradient(bx, by, bx + bs, by + bs);
    frostGrad.addColorStop(0, 'rgba(224, 242, 254, 0.88)');
    frostGrad.addColorStop(0.5, 'rgba(125, 211, 252, 0.65)');
    frostGrad.addColorStop(1, 'rgba(56, 189, 248, 0.78)');
    ctx.fillStyle = frostGrad;
    ctx.fill();
    ctx.strokeStyle = '#f8fafc';
    ctx.lineWidth = 2;
    ctx.stroke();

    const arm = bs * 0.25;
    ctx.strokeStyle = '#0c4a6e';
    ctx.lineWidth = Math.max(1.6, bs * 0.065);
    ctx.lineCap = 'round';
    for (let i = 0; i < 3; i++) {
      const ang = (Math.PI / 3) * i;
      ctx.beginPath();
      ctx.moveTo(cx - Math.cos(ang) * arm, cy - Math.sin(ang) * arm);
      ctx.lineTo(cx + Math.cos(ang) * arm, cy + Math.sin(ang) * arm);
      ctx.stroke();
    }
    ctx.fillStyle = '#f8fafc';
    ctx.beginPath();
    ctx.arc(cx, cy, bs * 0.075, 0, Math.PI * 2);
    ctx.fill();
  } else if (special === 'bomb') {
    const pulse = 0.7 + 0.3 * Math.sin(timeMs * 0.011);
    drawRoundedRect(ctx, bx + 1, by + 1, bs - 2, bs - 2, radius);
    ctx.strokeStyle = `rgba(251, 146, 60, ${pulse.toFixed(2)})`;
    ctx.lineWidth = 2.4;
    ctx.stroke();

    const r = bs * 0.27;
    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.arc(cx - 1, cy + 2, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#fb923c';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    ctx.fillStyle = 'rgba(248, 250, 252, 0.5)';
    ctx.beginPath();
    ctx.arc(cx - r * 0.42, cy + 2 - r * 0.38, r * 0.26, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = '#fde047';
    ctx.lineWidth = 1.9;
    ctx.beginPath();
    ctx.moveTo(cx + r * 0.4, cy + 2 - r * 0.8);
    ctx.quadraticCurveTo(cx + r * 0.9, cy - r * 1.2, cx + r * 1.15, cy - r * 0.85);
    ctx.stroke();

    ctx.fillStyle = '#fb923c';
    ctx.beginPath();
    ctx.arc(cx + r * 1.15, cy - r * 0.85, bs * (0.08 + 0.03 * pulse), 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fef9c3';
    ctx.beginPath();
    ctx.arc(cx + r * 1.15, cy - r * 0.85, bs * 0.04, 0, Math.PI * 2);
    ctx.fill();
  } else if (special === 'prism') {
    const pulse = 0.72 + 0.28 * Math.sin(timeMs * 0.009);
    drawRoundedRect(ctx, bx + 1, by + 1, bs - 2, bs - 2, radius);
    ctx.strokeStyle = `rgba(248, 250, 252, ${pulse.toFixed(2)})`;
    ctx.lineWidth = 2;
    ctx.stroke();

    const outer = bs * 0.3;
    const inner = bs * 0.1;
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
    ctx.fillStyle = '#f8fafc';
    ctx.fill();
  }

  ctx.restore();
}
