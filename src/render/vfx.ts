import {
  BLOCK_PALETTE_TOKENS,
  getStreakTierVisual,
  getThemeVfxProfile,
  SHADOW_TOKENS,
  ThemeExplosionMotif,
  ThemeImpactStyle,
  TYPOGRAPHY_TOKENS,
  VFX_BUDGET_TOKENS,
} from '../design/tokens';
import { Coord, GRID_SIZE } from '../engine/types';
import { BlockSkin, GameTheme } from '../systems/themes';
import { drawRoundedRect, drawStyledBlock } from './drawBlock';

export interface BoardEffectEvent {
  id: number;
  placedCoords?: Coord[];
  clearedCoords: Coord[];
  bombExplosions: Coord[];
  prismChains: Array<{ from: Coord; to: Coord }>;
  floatingText?: string;
  floatingColor?: string;
  floatingSubtitle?: string;
  anchorCoord?: Coord;
  shake?: boolean;
  comboLevel?: number;
  streak?: number;
  streakMultiplier?: number;
  isCrossClear?: boolean;
  phaseShift?: boolean;
  recordCelebrate?: boolean;
}

interface CollectorMote {
  sx: number;
  sy: number;
  cx: number;
  cy: number;
  tx: number;
  ty: number;
  size: number;
  color: string;
  highlight: string;
  delay: number;
  life: number;
  maxLife: number;
}

type ParticleKind = ThemeExplosionMotif;

interface Particle {
  kind: ParticleKind;
  x: number;
  y: number;
  vx: number;
  vy: number;
  gravity: number;
  rot: number;
  vRot: number;
  size: number;
  color: string;
  highlight: string;
  life: number;
  maxLife: number;
  twinklePhase: number;
}

interface FloatingPopup {
  x: number;
  y: number;
  text: string;
  subtitle?: string;
  multiplierLabel?: string;
  multiplierColor: string;
  color: string;
  scale: number;
  life: number;
  maxLife: number;
}

interface Shockwave {
  x: number;
  y: number;
  radius: number;
  maxRadius: number;
  color: string;
  shape: 'circle' | 'square' | 'diamond';
  delay: number;
  life: number;
  maxLife: number;
}

interface BurstFlare {
  x: number;
  y: number;
  rayCount: number;
  maxLength: number;
  rot: number;
  vRot: number;
  primary: string;
  secondary: string;
  life: number;
  maxLife: number;
}

interface LightningBeam {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  life: number;
  maxLife: number;
}

interface ClearCellAnim {
  r: number;
  c: number;
  colorIndex: number;
  delay: number;
  flashLife: number;
  flashMax: number;
  life: number;
  maxLife: number;
}

interface LineSweep {
  axis: 'row' | 'col';
  index: number;
  color: string;
  life: number;
  maxLife: number;
}

/**
 * Draw a crisp 4-point sparkle star centered at (0, 0).
 */
function drawFourPointStar(ctx: CanvasRenderingContext2D, radius: number, innerRatio = 0.28) {
  const inner = radius * innerRatio;
  ctx.beginPath();
  ctx.moveTo(0, -radius);
  ctx.lineTo(inner, -inner);
  ctx.lineTo(radius, 0);
  ctx.lineTo(inner, inner);
  ctx.lineTo(0, radius);
  ctx.lineTo(-inner, inner);
  ctx.lineTo(-radius, 0);
  ctx.lineTo(-inner, -inner);
  ctx.closePath();
}

/**
 * Centralized 60 FPS VFX & Juice coordinator for the 8x8 board.
 * Scales sparkles, starburst flares, shockwaves, and outlined multiplier callouts
 * proportionally to the player's streak tier inside a strict particle budget.
 */
export class BoardVfxEngine {
  private particles: Particle[] = [];
  private popups: FloatingPopup[] = [];
  private shockwaves: Shockwave[] = [];
  private flares: BurstFlare[] = [];
  private beams: LightningBeam[] = [];
  private collectors: CollectorMote[] = [];
  private lineSweeps: LineSweep[] = [];
  private placeAnims = new Map<
    string,
    { life: number; maxLife: number; style: ThemeImpactStyle; squash: number }
  >();
  private clearAnims: ClearCellAnim[] = [];
  private shakeStrength = 0;
  private rimFlash = 0;
  private rimFlashColor = '#fde047';

  public reset() {
    this.particles = [];
    this.popups = [];
    this.shockwaves = [];
    this.flares = [];
    this.beams = [];
    this.collectors = [];
    this.lineSweeps = [];
    this.placeAnims.clear();
    this.clearAnims = [];
    this.shakeStrength = 0;
    this.rimFlash = 0;
  }

  public trigger(event: BoardEffectEvent, boardCssSize: number, pad: number, skin: BlockSkin, theme: GameTheme) {
    const themeFx = getThemeVfxProfile(theme.id);
    const cellSize = (boardCssSize - pad * 2) / GRID_SIZE;
    const toPx = (c: Coord) => ({
      x: pad + (c.c + 0.5) * cellSize,
      y: pad + (c.r + 0.5) * cellSize,
    });

    const clearedSet = new Set(event.clearedCoords.map((c) => `${c.r},${c.c}`));
    if (event.placedCoords && event.placedCoords.length > 0) {
      let sumR = 0;
      let sumC = 0;
      for (const pc of event.placedCoords) {
        sumR += pc.r;
        sumC += pc.c;
        if (!clearedSet.has(`${pc.r},${pc.c}`)) {
          this.placeAnims.set(`${pc.r},${pc.c}`, {
            life: 0,
            maxLife: themeFx.impactFrames,
            style: themeFx.impactStyle,
            squash: themeFx.impactSquash,
          });
        }
        // Subtle theme-specific landing dust/ember/petal/splash sparks on block impact
        const center = toPx(pc);
        for (let i = 0; i < 2; i++) {
          if (this.particles.length >= VFX_BUDGET_TOKENS.maxParticles) break;
          const ang = Math.random() * Math.PI * 2;
          const spd = 0.65 + Math.random() * 1.45;
          this.particles.push({
            kind: themeFx.explosionMotif,
            x: center.x + (Math.random() - 0.5) * cellSize * 0.55,
            y: center.y + (Math.random() - 0.5) * cellSize * 0.55,
            vx: Math.cos(ang) * spd,
            vy: Math.sin(ang) * spd - 0.55,
            gravity: themeFx.explosionGravity * 0.7,
            rot: Math.random() * Math.PI,
            vRot: (Math.random() - 0.5) * 0.2,
            size: 3.6 + Math.random() * 2.5,
            color: themeFx.explosionColors[i % themeFx.explosionColors.length],
            highlight: '#ffffff',
            life: 0,
            maxLife: 16 + Math.random() * 7,
            twinklePhase: Math.random() * Math.PI * 2,
          });
        }
      }

      // Crisp localized landing ripple ("çarpma dalgası") styled by active theme
      const centerPx = toPx({
        r: sumR / event.placedCoords.length,
        c: sumC / event.placedCoords.length,
      });
      this.shockwaves.push({
        x: centerPx.x,
        y: centerPx.y,
        radius: cellSize * 0.22,
        maxRadius: cellSize * (event.clearedCoords.length > 0 ? 1.55 : 1.25),
        color: themeFx.impactColor,
        shape: themeFx.ringStyle,
        delay: 0,
        life: 0,
        maxLife: 13,
      });
    }

    const streak = Math.max(1, event.streak ?? 1);
    const comboLevel = Math.max(1, event.comboLevel ?? 1, streak);
    const streakTier = getStreakTierVisual(streak);

    // 0. Block Blast style horizontal/vertical energy sweep beams on full row/col clears
    if (event.clearedCoords.length >= GRID_SIZE) {
      const rowCounts = new Array<number>(GRID_SIZE).fill(0);
      const colCounts = new Array<number>(GRID_SIZE).fill(0);
      for (const c of event.clearedCoords) {
        if (c.r >= 0 && c.r < GRID_SIZE) rowCounts[c.r] += 1;
        if (c.c >= 0 && c.c < GRID_SIZE) colCounts[c.c] += 1;
      }
      const sweepColor = streak >= 2 ? streakTier.primary : theme.accentSecondary;
      rowCounts.forEach((cnt, r) => {
        if (cnt >= GRID_SIZE) {
          this.lineSweeps.push({ axis: 'row', index: r, color: sweepColor, life: 0, maxLife: 13 });
        }
      });
      colCounts.forEach((cnt, c) => {
        if (cnt >= GRID_SIZE) {
          this.lineSweeps.push({ axis: 'col', index: c, color: sweepColor, life: 0, maxLife: 13 });
        }
      });
    }

    const remainingBudget = Math.max(0, VFX_BUDGET_TOKENS.maxParticles - this.particles.length);
    const cellCount = Math.max(1, event.clearedCoords.length);
    const shardsPerCell = Math.max(
      2,
      Math.min(
        VFX_BUDGET_TOKENS.particlesPerClearedCell + (comboLevel >= 4 ? 1 : 0),
        Math.floor(remainingBudget / cellCount)
      )
    );

    // 1. Cell overflow swell ("kutucuktan taşma") -> flash -> wave shatter + shards + sparkles
    let collectorIdx = 0;
    const collectorStep = Math.max(1, Math.ceil(event.clearedCoords.length / 10));
    for (const coord of event.clearedCoords) {
      const colorIdx = (coord.r + coord.c) % skin.palette.length;
      const token = BLOCK_PALETTE_TOKENS[colorIdx % BLOCK_PALETTE_TOKENS.length];
      this.clearAnims.push({
        r: coord.r,
        c: coord.c,
        colorIndex: colorIdx,
        delay: Math.floor((coord.r + coord.c) * 0.65),
        flashLife: 0,
        flashMax: 5,
        life: 0,
        maxLife: 10,
      });

      const center = toPx(coord);
      const shardColor = skin.palette[colorIdx] ?? token.surface;

      // Spawn flying mini-block collector motes that arc upward toward Score & Streak HUD box
      if (collectorIdx % collectorStep === 0 && this.collectors.length < 18) {
        const tx = boardCssSize * 0.5 + (Math.random() - 0.5) * 34;
        const ty = -18;
        this.collectors.push({
          sx: center.x,
          sy: center.y,
          cx: (center.x + tx) * 0.5 + (center.x < boardCssSize * 0.5 ? -44 : 44),
          cy: Math.min(center.y, boardCssSize * 0.35) - 36,
          tx,
          ty,
          size: Math.max(6, cellSize * 0.22),
          color: streak >= 3 ? streakTier.primary : shardColor,
          highlight: token.topHighlight,
          delay: Math.floor((coord.r + coord.c) * 0.4),
          life: 0,
          maxLife: 24,
        });
      }
      collectorIdx += 1;

      for (let i = 0; i < shardsPerCell; i++) {
        if (this.particles.length >= VFX_BUDGET_TOKENS.maxParticles) break;
        const angle = (Math.PI * 2 * i) / Math.max(1, shardsPerCell) + (Math.random() - 0.5) * 0.55;
        const speed = 1.7 + Math.random() * (3.2 + Math.min(2.4, comboLevel * 0.48));
        const useThemeMotif = i % 2 === 1;
        const motifColor = themeFx.explosionColors[i % themeFx.explosionColors.length];
        this.particles.push({
          kind: useThemeMotif ? themeFx.explosionMotif : 'shard',
          x: center.x,
          y: center.y,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed - (themeFx.explosionGravity < 0 ? 1.65 : 1.1),
          gravity: useThemeMotif ? themeFx.explosionGravity : 0.15,
          rot: Math.random() * Math.PI,
          vRot: (Math.random() - 0.5) * 0.28,
          size: useThemeMotif ? 5 + Math.random() * 4.2 : 4 + Math.random() * 4.5,
          color: useThemeMotif ? motifColor : shardColor,
          highlight: token.topHighlight,
          life: 0,
          maxLife: 24 + Math.random() * 12,
          twinklePhase: Math.random() * Math.PI * 2,
        });
      }

      // Distinct twinkling 4-point star & orb sparkles scaled per streak tier
      const sparkleCount = streakTier.sparklesPerCell;
      for (let s = 0; s < sparkleCount; s++) {
        if (this.particles.length >= VFX_BUDGET_TOKENS.maxParticles) break;
        const angle = Math.random() * Math.PI * 2;
        const speed = 1.1 + Math.random() * (2.6 + streakTier.tier * 0.55);
        const palette = streakTier.sparkleColors;
        const sparkleColor = palette[(s + coord.r + coord.c) % palette.length];
        const isStar = s % 2 === 0;
        this.particles.push({
          kind: isStar ? 'star4' : 'orb',
          x: center.x + (Math.random() - 0.5) * cellSize * 0.45,
          y: center.y + (Math.random() - 0.5) * cellSize * 0.45,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed - 1.45,
          gravity: 0.04,
          rot: Math.random() * Math.PI,
          vRot: (Math.random() - 0.5) * 0.12,
          size: isStar ? 5.5 + streakTier.tier * 0.9 + Math.random() * 3.5 : 2.6 + Math.random() * 2.4,
          color: sparkleColor,
          highlight: '#ffffff',
          life: 0,
          maxLife: 28 + streakTier.tier * 3 + Math.random() * 10,
          twinklePhase: Math.random() * Math.PI * 2,
        });
      }
    }

    // 2. Bomb 3x3 shockwave rings & starburst
    for (const bomb of event.bombExplosions) {
      const center = toPx(bomb);
      this.shockwaves.push({
        x: center.x,
        y: center.y,
        radius: cellSize * 0.3,
        maxRadius: cellSize * 2.5,
        color: '#fb923c',
        shape: themeFx.ringStyle,
        delay: 0,
        life: 0,
        maxLife: 22,
      });
      this.flares.push({
        x: center.x,
        y: center.y,
        rayCount: 8,
        maxLength: cellSize * 1.9,
        rot: Math.random() * 0.5,
        vRot: 0.05,
        primary: '#fb923c',
        secondary: '#fef08a',
        life: 0,
        maxLife: 20,
      });
    }

    // 3. Prism lightning chains
    for (const chain of event.prismChains) {
      const p1 = toPx(chain.from);
      const p2 = toPx(chain.to);
      this.beams.push({ x1: p1.x, y1: p1.y, x2: p2.x, y2: p2.y, life: 0, maxLife: 20 });
    }

    const anchor = event.anchorCoord
      ? toPx(event.anchorCoord)
      : { x: boardCssSize / 2, y: boardCssSize / 2 };

    // 4. Tiered Streak Starburst Flares & Layered Shockwaves + Board Aura Rim Flash
    if (streakTier.rayCount > 0 || event.isCrossClear || comboLevel >= 2 || event.phaseShift) {
      const rayCount = Math.max(streakTier.rayCount, event.phaseShift ? 14 : event.isCrossClear ? 8 : 6);
      const ringCount = Math.max(streakTier.ringCount, event.phaseShift ? 3 : comboLevel >= 2 ? 1 : 0);

      this.flares.push({
        x: event.phaseShift ? boardCssSize / 2 : anchor.x,
        y: event.phaseShift ? boardCssSize / 2 : anchor.y,
        rayCount,
        maxLength: cellSize * ((event.phaseShift ? 2.5 : 1.75) + Math.min(2.6, streakTier.tier * 0.44)),
        rot: 0,
        vRot: streakTier.tier >= 4 ? 0.05 : 0.028,
        primary: streakTier.primary,
        secondary: streakTier.secondary,
        life: 0,
        maxLife: 24 + streakTier.tier * 2,
      });

      for (let rIdx = 0; rIdx < ringCount; rIdx++) {
        this.shockwaves.push({
          x: event.phaseShift ? boardCssSize / 2 : anchor.x,
          y: event.phaseShift ? boardCssSize / 2 : anchor.y,
          radius: cellSize * (0.35 + rIdx * 0.15),
          maxRadius: cellSize * ((event.phaseShift ? 2.8 : 2.2) + Math.min(2.6, comboLevel * 0.45) + rIdx * 0.55),
          color: rIdx % 2 === 0 ? (streak >= 2 ? streakTier.primary : themeFx.ringColor) : streakTier.secondary,
          shape: themeFx.ringStyle,
          delay: rIdx * 4,
          life: 0,
          maxLife: 24 + rIdx * 4,
        });
      }

      this.rimFlash = event.phaseShift || event.recordCelebrate ? 1.0 : Math.min(1, 0.4 + streakTier.tier * 0.13);
      this.rimFlashColor = event.recordCelebrate
        ? '#facc15'
        : streak >= 2
          ? streakTier.primary
          : theme.accentSecondary;
    }

    // 4b. Live High-Score Passed Confetti Shower
    if (event.recordCelebrate) {
      this.rimFlash = 1.0;
      this.rimFlashColor = '#facc15';
      const colors = ['#facc15', '#fef08a', '#38bdf8', '#f472b6', '#4ade80'];
      for (let i = 0; i < 24; i++) {
        if (this.particles.length >= VFX_BUDGET_TOKENS.maxParticles) break;
        const startX = boardCssSize * (0.15 + Math.random() * 0.7);
        const startY = boardCssSize * (0.18 + Math.random() * 0.25);
        this.particles.push({
          kind: i % 3 === 0 ? 'coin' : 'star4',
          x: startX,
          y: startY,
          vx: (Math.random() - 0.5) * 4.8,
          vy: -2.2 - Math.random() * 2.8,
          gravity: 0.11,
          rot: Math.random() * Math.PI,
          vRot: (Math.random() - 0.5) * 0.25,
          size: 6 + Math.random() * 4.5,
          color: colors[i % colors.length],
          highlight: '#ffffff',
          life: 0,
          maxLife: 42 + Math.random() * 14,
          twinklePhase: Math.random() * Math.PI * 2,
        });
      }
    }

    // 5. Outlined studio callout popup with dedicated multiplier pill
    if (event.floatingText) {
      if (this.popups.length >= VFX_BUDGET_TOKENS.maxPopupCount) {
        this.popups.shift();
      }
      const mult = event.streakMultiplier ?? 1;
      const multiplierLabel = mult > 1 ? `×${Number(mult.toFixed(2))}` : undefined;
      this.popups.push({
        x: Math.max(88, Math.min(boardCssSize - 88, anchor.x)),
        y: Math.max(58, Math.min(boardCssSize - 54, anchor.y)),
        text: event.floatingText,
        subtitle: event.floatingSubtitle,
        multiplierLabel,
        multiplierColor: streakTier.primary,
        color: event.floatingColor ?? theme.accentSecondary,
        scale: comboLevel >= 4 ? 1.28 : comboLevel === 3 ? 1.2 : comboLevel === 2 ? 1.1 : 1.0,
        life: 0,
        maxLife: comboLevel >= 3 ? 58 : 48,
      });
    }

    // 6. Scaled micro-shake proportional to combo intensity
    if (event.shake) {
      this.shakeStrength = Math.min(
        VFX_BUDGET_TOKENS.shakeMax,
        VFX_BUDGET_TOKENS.shakeBase + (comboLevel - 1) * VFX_BUDGET_TOKENS.shakePerCombo
      );
    }
  }

  public getAndDecayShake(): { dx: number; dy: number } {
    if (this.shakeStrength <= 0.2) {
      this.shakeStrength = 0;
      return { dx: 0, dy: 0 };
    }
    const dx = (Math.random() - 0.5) * this.shakeStrength;
    const dy = (Math.random() - 0.5) * this.shakeStrength;
    this.shakeStrength *= 0.8;
    return { dx, dy };
  }

  public getPlacementSquash(r: number, c: number): { sx: number; sy: number } {
    const key = `${r},${c}`;
    const pAnim = this.placeAnims.get(key);
    if (!pAnim) return { sx: 1, sy: 1 };
    pAnim.life += 1;
    const t = pAnim.life / pAnim.maxLife;
    if (t >= 1) {
      this.placeAnims.delete(key);
      return { sx: 1, sy: 1 };
    }

    const sq = pAnim.squash;
    if (pAnim.style === 'jelly_boing') {
      // Elastic multi-wobble bounce
      const damp = 1 - t;
      const wave = Math.sin(t * Math.PI * 2.6) * damp;
      return { sx: 1 + sq * wave, sy: 1 - sq * 0.9 * wave };
    }
    if (pAnim.style === 'cyber_pulse') {
      // Snappy digital micro-lock
      const k = Math.sin(t * Math.PI);
      return { sx: 1 + sq * k * 0.85, sy: 1 + sq * k * 0.85 };
    }
    if (pAnim.style === 'water_splash') {
      // Buoyant damped vertical bob
      const bob = Math.sin(t * Math.PI * 2) * (1 - t);
      return { sx: 1 + sq * 0.75 * bob, sy: 1 - sq * 0.85 * bob };
    }

    if (t < 0.38) {
      const k = Math.sin((t / 0.38) * Math.PI);
      return { sx: 1 + sq * k, sy: 1 - sq * 0.92 * k };
    }
    const k = Math.sin(((t - 0.38) / 0.62) * Math.PI);
    return { sx: 1 - sq * 0.35 * k, sy: 1 + sq * 0.45 * k };
  }

  public renderOverlay(
    ctx: CanvasRenderingContext2D,
    cssSize: number,
    pad: number,
    cellSize: number,
    skin: BlockSkin,
    theme: GameTheme,
    timeMs: number
  ) {
    // 1) Clear choreography: initial white-gold flash -> staggered pop & shrink
    this.clearAnims = this.clearAnims.filter((ca) => {
      if (ca.delay > 0) {
        ca.delay -= 1;
        return true;
      }
      const x = pad + ca.c * cellSize;
      const y = pad + ca.r * cellSize;

      if (ca.flashLife < ca.flashMax) {
        ca.flashLife += 1;
        const flashT = ca.flashLife / ca.flashMax;
        // Crisp luminous pop staying clean inside tile margins before shattering
        const swell = 1 + 0.05 * Math.sin(flashT * Math.PI * 0.8);
        const flashAlpha = 0.88 * (1 - flashT * 0.4);
        drawStyledBlock(ctx, x, y, cellSize, ca.colorIndex, skin, 'none', 1, 1, timeMs, swell, swell);
        const padOut = (cellSize * (swell - 1)) * 0.5;
        drawRoundedRect(
          ctx,
          x - padOut + 2,
          y - padOut + 2,
          cellSize * swell - 4,
          cellSize * swell - 4,
          Math.max(4, cellSize * 0.22)
        );
        ctx.fillStyle = `rgba(254, 249, 195, ${(flashAlpha * 0.72).toFixed(2)})`;
        ctx.fill();
        return true;
      }

      ca.life += 1;
      const t = ca.life / ca.maxLife;
      if (t >= 1) return false;
      const s = Math.max(0.06, 1 - t * 0.92);
      drawStyledBlock(ctx, x, y, cellSize, ca.colorIndex, skin, 'none', 1, 1 - t * 0.68, timeMs, s, s);
      return true;
    });

    // 1b) Line-clear luminous energy sweep bars
    const boardInner = cssSize - pad * 2;
    this.lineSweeps = this.lineSweeps.filter((sw) => {
      sw.life += 1;
      const t = sw.life / sw.maxLife;
      if (t >= 1) return false;
      const alpha = (1 - t) * 0.78;
      ctx.save();
      ctx.globalAlpha = alpha;
      const thickness = cellSize * (0.78 - t * 0.45);
      const offset = (cellSize - thickness) * 0.5;
      if (sw.axis === 'row') {
        const y = pad + sw.index * cellSize + offset;
        const grad = ctx.createLinearGradient(pad, y, pad + boardInner, y);
        grad.addColorStop(0, 'rgba(255,255,255,0)');
        grad.addColorStop(0.25, sw.color);
        grad.addColorStop(0.5, '#ffffff');
        grad.addColorStop(0.75, sw.color);
        grad.addColorStop(1, 'rgba(255,255,255,0)');
        ctx.fillStyle = grad;
        drawRoundedRect(ctx, pad, y, boardInner, thickness, thickness * 0.5);
        ctx.fill();
      } else {
        const x = pad + sw.index * cellSize + offset;
        const grad = ctx.createLinearGradient(x, pad, x, pad + boardInner);
        grad.addColorStop(0, 'rgba(255,255,255,0)');
        grad.addColorStop(0.25, sw.color);
        grad.addColorStop(0.5, '#ffffff');
        grad.addColorStop(0.75, sw.color);
        grad.addColorStop(1, 'rgba(255,255,255,0)');
        ctx.fillStyle = grad;
        drawRoundedRect(ctx, x, pad, thickness, boardInner, thickness * 0.5);
        ctx.fill();
      }
      ctx.restore();
      return true;
    });

    // 2) Expanding radial starburst flares
    this.flares = this.flares.filter((f) => {
      f.life += 1;
      f.rot += f.vRot;
      const t = f.life / f.maxLife;
      if (t >= 1) return false;

      const expand = 1 - Math.pow(1 - Math.min(1, t * 1.4), 2);
      const alpha = t < 0.25 ? t / 0.25 : 1 - (t - 0.25) / 0.75;
      ctx.save();
      ctx.translate(f.x, f.y);
      ctx.rotate(f.rot);
      ctx.globalAlpha = Math.max(0, alpha * 0.85);

      for (let i = 0; i < f.rayCount; i++) {
        const angle = (Math.PI * 2 * i) / f.rayCount;
        const len = f.maxLength * expand * (i % 2 === 0 ? 1 : 0.68);
        const width = (i % 2 === 0 ? 5.2 : 3.2) * (1 - t * 0.55);
        ctx.save();
        ctx.rotate(angle);
        const grad = ctx.createLinearGradient(6, 0, len, 0);
        grad.addColorStop(0, f.secondary);
        grad.addColorStop(0.55, f.primary);
        grad.addColorStop(1, 'rgba(254, 249, 195, 0)');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.moveTo(4, 0);
        ctx.lineTo(len * 0.38, -width);
        ctx.lineTo(len, 0);
        ctx.lineTo(len * 0.38, width);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      }

      // Luminous center star flash
      ctx.fillStyle = f.secondary;
      drawFourPointStar(ctx, 13 * (1 - t * 0.45), 0.26);
      ctx.fill();
      ctx.restore();
      return true;
    });

    // 3) Prism electric chains
    this.beams = this.beams.filter((b) => {
      b.life += 1;
      const alpha = 1 - b.life / b.maxLife;
      if (alpha <= 0) return false;
      ctx.save();
      ctx.strokeStyle = `rgba(248, 250, 252, ${alpha.toFixed(2)})`;
      ctx.lineWidth = 3.2;
      ctx.shadowColor = theme.accent;
      ctx.shadowBlur = 12;
      ctx.beginPath();
      ctx.moveTo(b.x1, b.y1);
      ctx.lineTo(
        (b.x1 + b.x2) / 2 + (Math.random() - 0.5) * 12,
        (b.y1 + b.y2) / 2 + (Math.random() - 0.5) * 12
      );
      ctx.lineTo(b.x2, b.y2);
      ctx.stroke();
      ctx.restore();
      return true;
    });

    // 4) Staggered multi-ring shockwaves (theme-shaped: circle, cyber square, or crystal diamond)
    this.shockwaves = this.shockwaves.filter((s) => {
      if (s.delay > 0) {
        s.delay -= 1;
        return true;
      }
      s.life += 1;
      const t = s.life / s.maxLife;
      if (t >= 1) return false;
      const eased = 1 - Math.pow(1 - t, 2);
      const rad = s.radius + (s.maxRadius - s.radius) * eased;
      ctx.save();
      ctx.strokeStyle = s.color;
      ctx.globalAlpha = 1 - t;
      ctx.lineWidth = 4.6 * (1 - t);
      if (s.shape === 'square') {
        drawRoundedRect(ctx, s.x - rad, s.y - rad, rad * 2, rad * 2, 6);
        ctx.stroke();
      } else if (s.shape === 'diamond') {
        ctx.beginPath();
        ctx.moveTo(s.x, s.y - rad);
        ctx.lineTo(s.x + rad, s.y);
        ctx.lineTo(s.x, s.y + rad);
        ctx.lineTo(s.x - rad, s.y);
        ctx.closePath();
        ctx.stroke();
      } else {
        ctx.beginPath();
        ctx.arc(s.x, s.y, rad, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.restore();
      return true;
    });

    // 5) Theme-crafted explosion & impact particles (petals, snowflakes, coins, bubbles, pixels, sprinkles, shards)
    this.particles = this.particles.filter((p) => {
      p.life += 1;
      p.x += p.vx;
      if (p.kind === 'petal' || p.kind === 'leaf') {
        p.x += Math.sin(p.life * 0.25 + p.twinklePhase) * 0.55;
      }
      p.y += p.vy;
      p.vy += p.gravity;
      p.vx *= 0.985;
      p.rot += p.vRot;
      const alpha = 1 - p.life / p.maxLife;
      if (alpha <= 0) return false;

      ctx.save();
      ctx.translate(p.x, p.y);

      if (p.kind === 'star4') {
        const twinkle = 0.72 + 0.28 * Math.sin(p.life * 0.45 + p.twinklePhase);
        ctx.globalAlpha = Math.min(1, alpha * twinkle * 1.15);
        ctx.rotate(p.rot);
        const rad = p.size * (0.55 + 0.45 * alpha);
        drawFourPointStar(ctx, rad, 0.24);
        ctx.fillStyle = p.color;
        ctx.fill();
        drawFourPointStar(ctx, rad * 0.48, 0.3);
        ctx.fillStyle = p.highlight;
        ctx.fill();
      } else if (p.kind === 'snowflake') {
        ctx.globalAlpha = alpha;
        ctx.rotate(p.rot);
        const rad = p.size * (0.65 + 0.35 * alpha);
        ctx.strokeStyle = p.color;
        ctx.lineWidth = Math.max(1.3, rad * 0.22);
        ctx.lineCap = 'round';
        for (let ax = 0; ax < 3; ax++) {
          const a = (Math.PI / 3) * ax;
          ctx.beginPath();
          ctx.moveTo(-Math.cos(a) * rad, -Math.sin(a) * rad);
          ctx.lineTo(Math.cos(a) * rad, Math.sin(a) * rad);
          ctx.stroke();
        }
      } else if (p.kind === 'bubble') {
        ctx.globalAlpha = alpha * 0.9;
        const rad = p.size * (0.7 + 0.35 * alpha);
        ctx.strokeStyle = p.color;
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.arc(0, 0, rad, 0, Math.PI * 2);
        ctx.stroke();
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(-rad * 0.32, -rad * 0.32, Math.max(0.9, rad * 0.25), 0, Math.PI * 2);
        ctx.fill();
      } else if (p.kind === 'petal' || p.kind === 'leaf') {
        ctx.globalAlpha = alpha;
        ctx.rotate(p.rot);
        const rad = p.size * (0.7 + 0.3 * alpha);
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.ellipse(0, 0, rad, rad * (p.kind === 'petal' ? 0.56 : 0.4), 0, 0, Math.PI * 2);
        ctx.fill();
      } else if (p.kind === 'coin') {
        ctx.globalAlpha = alpha;
        ctx.rotate(p.rot * 0.4);
        const rad = p.size * 0.78;
        const squeezeX = Math.max(0.25, Math.abs(Math.cos(p.life * 0.32 + p.twinklePhase)));
        ctx.scale(squeezeX, 1);
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(0, 0, rad, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#fef9c3';
        ctx.lineWidth = 1.3;
        ctx.stroke();
      } else if (p.kind === 'diamond') {
        ctx.globalAlpha = alpha;
        ctx.rotate(p.rot);
        const rad = p.size * (0.65 + 0.35 * alpha);
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.moveTo(0, -rad);
        ctx.lineTo(rad * 0.72, 0);
        ctx.lineTo(0, rad);
        ctx.lineTo(-rad * 0.72, 0);
        ctx.closePath();
        ctx.fill();
      } else if (p.kind === 'pixel') {
        ctx.globalAlpha = alpha;
        const s = p.size * 0.95;
        ctx.fillStyle = p.color;
        ctx.fillRect(-s / 2, -s / 2, s, s);
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(-s / 2, -s / 2, s * 0.35, s * 0.35);
      } else if (p.kind === 'sprinkle') {
        ctx.globalAlpha = alpha;
        ctx.rotate(p.rot);
        const len = p.size * 1.3;
        const thick = Math.max(2.4, p.size * 0.42);
        drawRoundedRect(ctx, -len / 2, -thick / 2, len, thick, thick / 2);
        ctx.fillStyle = p.color;
        ctx.fill();
      } else if (p.kind === 'orb') {
        ctx.globalAlpha = alpha * 0.92;
        const rad = p.size * (0.6 + 0.4 * alpha);
        ctx.beginPath();
        ctx.arc(0, 0, rad, 0, Math.PI * 2);
        ctx.fillStyle = p.color;
        ctx.fill();
        ctx.beginPath();
        ctx.arc(-rad * 0.28, -rad * 0.28, Math.max(0.8, rad * 0.35), 0, Math.PI * 2);
        ctx.fillStyle = '#ffffff';
        ctx.fill();
      } else {
        ctx.globalAlpha = alpha;
        ctx.rotate(p.rot);
        const s = p.size * (0.65 + 0.35 * alpha);
        drawRoundedRect(ctx, -s / 2, -s / 2, s, s, 2);
        ctx.fillStyle = p.color;
        ctx.fill();
        ctx.fillStyle = p.highlight;
        ctx.fillRect(-s / 2 + 1, -s / 2 + 1, Math.max(1.5, s - 2), Math.max(1.2, s * 0.28));
      }

      ctx.restore();
      return true;
    });

    // 5b) Flying collector mini-blocks racing up into HUD score & streak box
    this.collectors = this.collectors.filter((m) => {
      if (m.delay > 0) {
        m.delay -= 1;
        return true;
      }
      m.life += 1;
      const t = m.life / m.maxLife;
      if (t >= 1) return false;

      const inv = 1 - t;
      const eased = t * t * (3 - 2 * t);
      const px = inv * inv * m.sx + 2 * inv * t * m.cx + t * t * m.tx;
      const py = inv * inv * m.sy + 2 * inv * t * m.cy + t * t * m.ty;
      const s = m.size * (0.72 + 0.35 * Math.sin(eased * Math.PI));

      ctx.save();
      ctx.globalAlpha = t > 0.8 ? (1 - t) / 0.2 : 0.94;
      ctx.translate(px, py);
      ctx.rotate(t * Math.PI * 1.4);
      drawRoundedRect(ctx, -s / 2, -s / 2, s, s, 2.5);
      ctx.fillStyle = m.color;
      ctx.fill();
      ctx.strokeStyle = SHADOW_TOKENS.popupStroke;
      ctx.lineWidth = 1.2;
      ctx.stroke();
      ctx.fillStyle = m.highlight;
      ctx.fillRect(-s / 2 + 1.5, -s / 2 + 1.5, Math.max(2, s - 3), Math.max(1.5, s * 0.28));
      ctx.restore();
      return true;
    });

    // 6) Outlined praise callouts + glowing multiplier badge pill + score gain subtitle
    this.popups = this.popups.filter((pop) => {
      pop.life += 1;
      pop.y -= 0.82;
      const t = pop.life / pop.maxLife;
      if (t >= 1) return false;

      const alpha = t < 0.74 ? 1 : (1 - t) / 0.26;
      const spring =
        t < 0.16
          ? 0.62 + (t / 0.16) * 0.6
          : t < 0.3
            ? 1.22 - ((t - 0.16) / 0.14) * 0.22
            : 1.0;

      const fontSize = Math.round(23 * pop.scale * spring);
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';

      // Optional dedicated multiplier pill above main headline
      if (pop.multiplierLabel) {
        const pillText = pop.multiplierLabel;
        const pillFontSize = Math.round(13.5 * spring);
        ctx.font = `700 ${pillFontSize}px ${TYPOGRAPHY_TOKENS.displayFont}`;
        const pillW = Math.max(48, ctx.measureText(pillText).width + 18);
        const pillH = Math.round(21 * spring);
        const pillY = pop.y - fontSize * 0.85 - pillH * 0.5;
        drawRoundedRect(ctx, pop.x - pillW / 2, pillY, pillW, pillH, pillH / 2);
        ctx.fillStyle = pop.multiplierColor;
        ctx.fill();
        ctx.lineWidth = 2;
        ctx.strokeStyle = SHADOW_TOKENS.popupStroke;
        ctx.stroke();

        ctx.fillStyle = '#0c183e';
        ctx.fillText(pillText, pop.x, pillY + pillH / 2 + 0.5);
      }

      ctx.font = `700 ${fontSize}px ${TYPOGRAPHY_TOKENS.displayFont}`;
      ctx.lineJoin = 'round';
      ctx.lineWidth = TYPOGRAPHY_TOKENS.calloutStrokeWidth + 2;
      ctx.strokeStyle = SHADOW_TOKENS.popupShadow;
      ctx.strokeText(pop.text, pop.x, pop.y + 3);

      ctx.lineWidth = TYPOGRAPHY_TOKENS.calloutStrokeWidth;
      ctx.strokeStyle = SHADOW_TOKENS.popupStroke;
      ctx.strokeText(pop.text, pop.x, pop.y);

      const textGrad = ctx.createLinearGradient(0, pop.y - fontSize * 0.55, 0, pop.y + fontSize * 0.5);
      textGrad.addColorStop(0, '#fefce8');
      textGrad.addColorStop(0.45, pop.color);
      textGrad.addColorStop(1, pop.color);
      ctx.fillStyle = textGrad;
      ctx.fillText(pop.text, pop.x, pop.y);

      if (pop.subtitle) {
        const subSize = Math.round(12.5 * spring);
        ctx.font = `700 ${subSize}px ${TYPOGRAPHY_TOKENS.displayFont}`;
        ctx.lineWidth = 3.8;
        ctx.strokeStyle = SHADOW_TOKENS.popupStroke;
        ctx.strokeText(pop.subtitle, pop.x, pop.y + fontSize * 0.74);
        ctx.fillStyle = '#fef08a';
        ctx.fillText(pop.subtitle, pop.x, pop.y + fontSize * 0.74);
      }

      ctx.restore();
      return true;
    });

    // 7) Rim combo flash colored by active streak tier
    if (this.rimFlash > 0.02) {
      ctx.save();
      drawRoundedRect(ctx, 2, 2, cssSize - 4, cssSize - 7, 20);
      ctx.strokeStyle = this.rimFlashColor;
      ctx.globalAlpha = this.rimFlash * 0.78;
      ctx.lineWidth = 4.5;
      ctx.stroke();
      ctx.restore();
      this.rimFlash *= 0.87;
    } else {
      this.rimFlash = 0;
    }
  }
}
