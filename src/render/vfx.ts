import {
  ANIMATION_TOKENS,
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

export type VfxQualityTier = 'high' | 'medium' | 'low';

interface QualityBudgetScale {
  maxParticles: number;
  particlesPerClearedCell: number;
  maxCollectors: number;
  sparkleCap: number;
  rayScale: number;
  ringCap: number;
}

const QUALITY_BUDGET_SCALES: Record<VfxQualityTier, QualityBudgetScale> = {
  high: {
    maxParticles: 48,
    particlesPerClearedCell: 3,
    maxCollectors: 8,
    sparkleCap: 2,
    rayScale: 0.8,
    ringCap: 2,
  },
  medium: {
    maxParticles: 32,
    particlesPerClearedCell: 2,
    maxCollectors: 6,
    sparkleCap: 1,
    rayScale: 0.6,
    ringCap: 1,
  },
  low: {
    maxParticles: 20,
    particlesPerClearedCell: 1,
    maxCollectors: 4,
    sparkleCap: 1,
    rayScale: 0.4,
    ringCap: 1,
  },
};

export function detectInitialQualityTier(): VfxQualityTier {
  if (typeof navigator === 'undefined') return 'high';
  const cores = typeof navigator.hardwareConcurrency === 'number' ? navigator.hardwareConcurrency : 8;
  const mem = typeof (navigator as Navigator & { deviceMemory?: number }).deviceMemory === 'number'
    ? (navigator as Navigator & { deviceMemory?: number }).deviceMemory!
    : 8;
  if (cores <= 4 || mem <= 4) {
    return 'low';
  }
  if (cores <= 6 || mem <= 6) {
    return 'medium';
  }
  return 'high';
}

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
  gameOver?: boolean;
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
  delayMs: number;
  elapsedMs: number;
  durationMs: number;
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
  delayMs: number;
  elapsedMs: number;
  durationMs: number;
  twinklePhase: number;
}

interface FloatingPopup {
  x: number;
  startY: number;
  y: number;
  text: string;
  subtitle?: string;
  color: string;
  scale: number;
  elapsedMs: number;
  durationMs: number;
}

interface Shockwave {
  x: number;
  y: number;
  radius: number;
  maxRadius: number;
  color: string;
  shape: 'circle' | 'square' | 'diamond';
  delayMs: number;
  elapsedMs: number;
  durationMs: number;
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
  elapsedMs: number;
  durationMs: number;
}

interface LightningBeam {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  elapsedMs: number;
  durationMs: number;
}

interface ClearCellAnim {
  r: number;
  c: number;
  colorIndex: number;
  delayMs: number;
  flashElapsedMs: number;
  flashDurationMs: number;
  breakElapsedMs: number;
  breakDurationMs: number;
}

interface LineSweep {
  axis: 'row' | 'col';
  index: number;
  color: string;
  elapsedMs: number;
  durationMs: number;
}

interface MicroFloat {
  x: number;
  startY: number;
  text: string;
  color: string;
  delayMs: number;
  elapsedMs: number;
  durationMs: number;
}

function clamp01(v: number): number {
  return Math.max(0, Math.min(1, v));
}

function easeOutQuad(t: number): number {
  const x = clamp01(t);
  return 1 - (1 - x) * (1 - x);
}

function easeOutCubic(t: number): number {
  const x = clamp01(t);
  return 1 - Math.pow(1 - x, 3);
}

function easeInCubic(t: number): number {
  const x = clamp01(t);
  return x * x * x;
}

function easeOutBack(t: number): number {
  const x = clamp01(t);
  const c1 = 1.70158;
  const c3 = c1 + 1;
  return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2);
}

function prefersReducedMotion(): boolean {
  return (
    typeof window !== 'undefined' &&
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  );
}

/**
 * In-place array compaction to eliminate per-frame .filter() GC allocations during 60 FPS VFX loops.
 */
function compactInPlace<T>(arr: T[], keep: (item: T) => boolean): void {
  let write = 0;
  for (let i = 0; i < arr.length; i++) {
    const item = arr[i];
    if (keep(item)) {
      if (write !== i) arr[write] = item;
      write += 1;
    }
  }
  arr.length = write;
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
 * Centralized 60/120 FPS time-synced VFX & Juice coordinator for the 8x8 board.
 * Coordinates cellFlash (90ms) -> staggered row/col wave break (lineBreak 220ms) ->
 * non-linear particle/ring bursts -> outlined Fredoka praise popups inside VFX_BUDGET_TOKENS.
 */
export class BoardVfxEngine {
  private particles: Particle[] = [];
  private popups: FloatingPopup[] = [];
  private shockwaves: Shockwave[] = [];
  private flares: BurstFlare[] = [];
  private beams: LightningBeam[] = [];
  private collectors: CollectorMote[] = [];
  private lineSweeps: LineSweep[] = [];
  private microFloats: MicroFloat[] = [];
  private placeAnims = new Map<
    string,
    { elapsedMs: number; durationMs: number; style: ThemeImpactStyle; squash: number }
  >();
  private clearAnims: ClearCellAnim[] = [];
  private shakeStrength = 0;
  private shakePhase = 0;
  private lastShakeMs = 0;
  private lastRenderTimeMs = 0;
  private rimFlash = 0;
  private rimFlashColor = '#fde047';
  private gameOverPulseMs = 0;
  private gameOverPulseDurationMs = 720;
  private qualityTier: VfxQualityTier = detectInitialQualityTier();
  private slowFrameStreak = 0;

  public getQualityTier(): VfxQualityTier {
    return this.qualityTier;
  }

  public reportFramePerformance(renderWorkMs: number, frameDeltaMs = 16.67) {
    if (this.qualityTier === 'low') return;
    const isSlow = renderWorkMs > 12 || (frameDeltaMs > 28 && frameDeltaMs < 200);
    if (isSlow) {
      this.slowFrameStreak += 1;
      if (this.slowFrameStreak >= 6) {
        this.slowFrameStreak = 0;
        this.qualityTier = this.qualityTier === 'high' ? 'medium' : 'low';
      }
    } else if (this.slowFrameStreak > 0) {
      this.slowFrameStreak -= 1;
    }
  }

  public resetFrameClock() {
    this.lastRenderTimeMs = 0;
    this.lastShakeMs = 0;
  }

  public hasActiveEffects(): boolean {
    return (
      this.particles.length > 0 ||
      this.popups.length > 0 ||
      this.shockwaves.length > 0 ||
      this.flares.length > 0 ||
      this.beams.length > 0 ||
      this.collectors.length > 0 ||
      this.lineSweeps.length > 0 ||
      this.microFloats.length > 0 ||
      this.clearAnims.length > 0 ||
      this.placeAnims.size > 0 ||
      this.shakeStrength > 0.15 ||
      this.rimFlash > 0.02 ||
      this.gameOverPulseMs > 0
    );
  }

  public reset() {
    this.particles = [];
    this.popups = [];
    this.shockwaves = [];
    this.flares = [];
    this.beams = [];
    this.collectors = [];
    this.lineSweeps = [];
    this.microFloats = [];
    this.placeAnims.clear();
    this.clearAnims = [];
    this.shakeStrength = 0;
    this.shakePhase = 0;
    this.lastShakeMs = 0;
    this.lastRenderTimeMs = 0;
    this.rimFlash = 0;
    this.gameOverPulseMs = 0;
  }

  public triggerGameOverVfx(boardCssSize: number) {
    const center = boardCssSize * 0.5;
    this.gameOverPulseMs = this.gameOverPulseDurationMs;
    this.rimFlash = 0.9;
    this.rimFlashColor = '#fb923c';

    this.shockwaves.push({
      x: center,
      y: center,
      radius: boardCssSize * 0.14,
      maxRadius: boardCssSize * 0.56,
      color: '#fb923c',
      shape: 'diamond',
      delayMs: 0,
      elapsedMs: 0,
      durationMs: 420,
    });

    if (!prefersReducedMotion()) {
      this.shakeStrength = Math.min(VFX_BUDGET_TOKENS.shakeMax, VFX_BUDGET_TOKENS.shakeBase * 1.15);
    }
  }

  public trigger(event: BoardEffectEvent, boardCssSize: number, pad: number, skin: BlockSkin, theme: GameTheme) {
    if (event.gameOver) {
      this.triggerGameOverVfx(boardCssSize);
      return;
    }

    const reducedMotion = prefersReducedMotion();
    const tierScale = QUALITY_BUDGET_SCALES[this.qualityTier];
    const maxParticles = reducedMotion ? Math.min(40, tierScale.maxParticles) : tierScale.maxParticles;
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
            elapsedMs: 0,
            durationMs: ANIMATION_TOKENS.placeSquash.durationMs,
            style: themeFx.impactStyle,
            squash: themeFx.impactSquash,
          });
        }
        // Subtle theme-specific landing dust/ember/petal/splash sparks on block impact
        const center = toPx(pc);
        const landingSparkCap = reducedMotion ? 1 : this.qualityTier === 'low' ? 1 : 2;
        for (let i = 0; i < landingSparkCap; i++) {
          if (this.particles.length >= maxParticles) break;
          const ang = Math.random() * Math.PI * 2;
          const spd = 0.65 + Math.random() * 1.4;
          this.particles.push({
            kind: themeFx.explosionMotif,
            x: center.x + (Math.random() - 0.5) * cellSize * 0.55,
            y: center.y + (Math.random() - 0.5) * cellSize * 0.55,
            vx: Math.cos(ang) * spd,
            vy: Math.sin(ang) * spd - 0.55,
            gravity: themeFx.explosionGravity * 0.7,
            rot: Math.random() * Math.PI,
            vRot: (Math.random() - 0.5) * 0.2,
            size: 3.6 + Math.random() * 2.4,
            color: themeFx.explosionColors[i % themeFx.explosionColors.length],
            highlight: '#fefce8',
            delayMs: 0,
            elapsedMs: 0,
            durationMs: 260 + Math.random() * 110,
            twinklePhase: Math.random() * Math.PI * 2,
          });
        }
      }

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
        delayMs: 0,
        elapsedMs: 0,
        durationMs: 210,
      });
    }

    const streak = Math.max(1, event.streak ?? 1);
    const comboLevel = Math.max(1, event.comboLevel ?? 1, streak);
    const streakTier = getStreakTierVisual(streak);

    // Detect full cleared rows & columns for directional wave stagger (left->right, top->bottom)
    const rowCounts = new Array<number>(GRID_SIZE).fill(0);
    const colCounts = new Array<number>(GRID_SIZE).fill(0);
    for (const c of event.clearedCoords) {
      if (c.r >= 0 && c.r < GRID_SIZE) rowCounts[c.r] += 1;
      if (c.c >= 0 && c.c < GRID_SIZE) colCounts[c.c] += 1;
    }
    const fullRows = new Set<number>();
    const fullCols = new Set<number>();
    rowCounts.forEach((cnt, r) => {
      if (cnt >= GRID_SIZE) fullRows.add(r);
    });
    colCounts.forEach((cnt, c) => {
      if (cnt >= GRID_SIZE) fullCols.add(c);
    });
    const linesClearedCount = fullRows.size + fullCols.size;

    // 0. Directional luminous energy sweep beams synced to cleared rows/cols
    if (linesClearedCount > 0) {
      const sampleCoord = event.clearedCoords[0];
      const dominantPaletteColor = sampleCoord
        ? skin.palette[(sampleCoord.r + sampleCoord.c) % skin.palette.length] ?? theme.accentSecondary
        : theme.accentSecondary;
      const sweepColor = streak >= 2 ? streakTier.primary : dominantPaletteColor;
      fullRows.forEach((r) => {
        this.lineSweeps.push({ axis: 'row', index: r, color: sweepColor, elapsedMs: 0, durationMs: 270 });
      });
      fullCols.forEach((c) => {
        this.lineSweeps.push({ axis: 'col', index: c, color: sweepColor, elapsedMs: 0, durationMs: 270 });
      });
    }

    const anchor = event.anchorCoord
      ? toPx(event.anchorCoord)
      : { x: boardCssSize / 2, y: boardCssSize / 2 };
    const anchorGrid = event.anchorCoord ?? { r: 3.5, c: 3.5 };

    const remainingBudget = Math.max(0, maxParticles - this.particles.length);
    const cellCount = Math.max(1, event.clearedCoords.length);
    const basePerCell = reducedMotion
      ? 1
      : tierScale.particlesPerClearedCell + (comboLevel >= 3 && this.qualityTier === 'high' ? 1 : 0);
    const shardsPerCell = Math.max(
      1,
      Math.min(basePerCell, Math.floor(remainingBudget / cellCount))
    );

    // 1. Staggered Clear Choreography:
    //    waveDelayMs (19ms/cell along row L->R or col T->B) -> 90ms cellFlash -> 220ms non-linear lineBreak + burst
    let collectorIdx = 0;
    let shardEmitIdx = 0;
    const collectorStep = Math.max(1, Math.ceil(event.clearedCoords.length / 10));
    const waveStepMs = VFX_BUDGET_TOKENS.waveStepDelayMs;
    const flashMs = ANIMATION_TOKENS.cellFlash.durationMs;
    const breakMs = ANIMATION_TOKENS.lineBreak.durationMs;

    for (const coord of event.clearedCoords) {
      const inFullRow = fullRows.has(coord.r);
      const inFullCol = fullCols.has(coord.c);
      let waveStepIdx: number;
      if (inFullRow && inFullCol) {
        waveStepIdx = Math.min(coord.c, coord.r);
      } else if (inFullRow) {
        waveStepIdx = coord.c;
      } else if (inFullCol) {
        waveStepIdx = coord.r;
      } else {
        waveStepIdx = Math.min(
          7,
          Math.round(Math.hypot(coord.r - anchorGrid.r, coord.c - anchorGrid.c))
        );
      }

      const waveDelayMs = reducedMotion ? 0 : waveStepIdx * waveStepMs;
      const colorIdx = (coord.r + coord.c) % skin.palette.length;
      const token = BLOCK_PALETTE_TOKENS[colorIdx % BLOCK_PALETTE_TOKENS.length];

      this.clearAnims.push({
        r: coord.r,
        c: coord.c,
        colorIndex: colorIdx,
        delayMs: waveDelayMs,
        flashElapsedMs: 0,
        flashDurationMs: flashMs,
        breakElapsedMs: 0,
        breakDurationMs: breakMs,
      });

      const center = toPx(coord);
      const shardColor = skin.palette[colorIdx] ?? token.surface;
      const particleReleaseDelayMs = waveDelayMs + flashMs * 0.55;

      // Flying mini-block collector motes arcing upward toward HUD Score box
      if (!reducedMotion && collectorIdx % collectorStep === 0 && this.collectors.length < tierScale.maxCollectors) {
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
          delayMs: particleReleaseDelayMs,
          elapsedMs: 0,
          durationMs: 390,
        });
      }
      collectorIdx += 1;

      if (!reducedMotion && collectorIdx % collectorStep === 1 && this.microFloats.length < 8) {
        this.microFloats.push({
          x: center.x,
          startY: center.y - cellSize * 0.12,
          text: '+1',
          color: shardColor,
          delayMs: particleReleaseDelayMs,
          elapsedMs: 0,
          durationMs: 520,
        });
      }

      for (let i = 0; i < shardsPerCell; i++) {
        if (this.particles.length >= maxParticles) break;
        const angle = (Math.PI * 2 * i) / Math.max(1, shardsPerCell) + (Math.random() - 0.5) * 0.55;
        const speed = 2.1 + Math.random() * 3.4;
        const useThemeMotif = linesClearedCount >= 2 && shardEmitIdx % 3 === 2;
        const motifColor = themeFx.explosionColors[shardEmitIdx % themeFx.explosionColors.length];
        shardEmitIdx += 1;
        this.particles.push({
          kind: useThemeMotif ? themeFx.explosionMotif : 'shard',
          x: center.x,
          y: center.y,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed - (useThemeMotif && themeFx.explosionGravity < 0 ? 1.5 : 1.05),
          gravity: useThemeMotif ? themeFx.explosionGravity : 0.165,
          rot: Math.random() * Math.PI,
          vRot: (Math.random() - 0.5) * 0.28,
          size: useThemeMotif ? 4.8 + Math.random() * 3.6 : 4.4 + Math.random() * 4.0,
          color: useThemeMotif ? motifColor : shardColor,
          highlight: token.topHighlight,
          delayMs: particleReleaseDelayMs,
          elapsedMs: 0,
          durationMs: 380 + Math.random() * 180,
          twinklePhase: Math.random() * Math.PI * 2,
        });
      }

      // Crisp twinkling 4-point star & orb sparkles scaled per streak tier (strictly inside budget)
      const sparkleCount = reducedMotion ? 0 : Math.min(tierScale.sparkleCap, streakTier.sparklesPerCell);
      for (let s = 0; s < sparkleCount; s++) {
        if (this.particles.length >= maxParticles) break;
        const angle = Math.random() * Math.PI * 2;
        const speed = 1.1 + Math.random() * (2.4 + streakTier.tier * 0.5);
        const palette = streakTier.sparkleColors;
        const sparkleColor = palette[(s + coord.r + coord.c) % palette.length];
        const isStar = s % 2 === 0;
        this.particles.push({
          kind: isStar ? 'star4' : 'orb',
          x: center.x + (Math.random() - 0.5) * cellSize * 0.42,
          y: center.y + (Math.random() - 0.5) * cellSize * 0.42,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed - 1.35,
          gravity: 0.04,
          rot: Math.random() * Math.PI,
          vRot: (Math.random() - 0.5) * 0.12,
          size: isStar ? 5.2 + streakTier.tier * 0.8 + Math.random() * 3.2 : 2.6 + Math.random() * 2.2,
          color: sparkleColor,
          highlight: '#fefce8',
          delayMs: particleReleaseDelayMs,
          elapsedMs: 0,
          durationMs: 440 + streakTier.tier * 45 + Math.random() * 150,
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
        maxRadius: cellSize * 2.6,
        color: '#fb923c',
        shape: themeFx.ringStyle,
        delayMs: 0,
        elapsedMs: 0,
        durationMs: 360,
      });
      this.flares.push({
        x: center.x,
        y: center.y,
        rayCount: 8,
        maxLength: cellSize * 1.9,
        rot: Math.random() * 0.5,
        vRot: 0.045,
        primary: '#fb923c',
        secondary: '#fef08a',
        elapsedMs: 0,
        durationMs: 330,
      });
    }

    // 3. Prism lightning chains
    for (const chain of event.prismChains) {
      const p1 = toPx(chain.from);
      const p2 = toPx(chain.to);
      this.beams.push({ x1: p1.x, y1: p1.y, x2: p2.x, y2: p2.y, elapsedMs: 0, durationMs: 320 });
    }

    // 4. Tiered Streak Starburst Flares & Multi-Line Gold/Theme Ring Waves
    const isMultiCombo = linesClearedCount >= 3 || comboLevel >= 3;
    if (streakTier.rayCount > 0 || event.isCrossClear || comboLevel >= 2 || event.phaseShift || isMultiCombo) {
      const rawRayCount = Math.max(
        streakTier.rayCount,
        event.phaseShift ? 14 : event.isCrossClear ? 8 : 6
      );
      const rayCount = Math.max(4, Math.round(rawRayCount * tierScale.rayScale));
      const rawRingCount = Math.max(
        streakTier.ringCount,
        event.phaseShift ? 3 : isMultiCombo ? 2 : comboLevel >= 2 ? 1 : 0
      );
      const ringCount = Math.min(tierScale.ringCap, rawRingCount);

      this.flares.push({
        x: event.phaseShift ? boardCssSize / 2 : anchor.x,
        y: event.phaseShift ? boardCssSize / 2 : anchor.y,
        rayCount,
        maxLength: cellSize * ((event.phaseShift ? 2.5 : 1.75) + Math.min(2.6, streakTier.tier * 0.44)),
        rot: 0,
        vRot: streakTier.tier >= 4 ? 0.045 : 0.026,
        primary: streakTier.primary,
        secondary: streakTier.secondary,
        elapsedMs: 0,
        durationMs: 390 + streakTier.tier * 30,
      });

      for (let rIdx = 0; rIdx < ringCount; rIdx++) {
        const multiBoost = isMultiCombo ? 0.85 : 0;
        this.shockwaves.push({
          x: event.phaseShift ? boardCssSize / 2 : anchor.x,
          y: event.phaseShift ? boardCssSize / 2 : anchor.y,
          radius: cellSize * (0.35 + rIdx * 0.16),
          maxRadius:
            cellSize *
            ((event.phaseShift ? 2.8 : 2.25) + multiBoost + Math.min(2.4, comboLevel * 0.42) + rIdx * 0.55),
          color:
            rIdx % 2 === 0
              ? streak >= 2 || isMultiCombo
                ? streakTier.primary
                : themeFx.ringColor
              : streakTier.secondary,
          shape: themeFx.ringStyle,
          delayMs: rIdx * 65,
          elapsedMs: 0,
          durationMs: 390 + rIdx * 65,
        });
      }

      this.rimFlash =
        event.phaseShift || event.recordCelebrate
          ? 1.0
          : Math.min(1, 0.42 + streakTier.tier * 0.13);
      this.rimFlashColor = event.recordCelebrate
        ? '#facc15'
        : streak >= 2
          ? streakTier.primary
          : theme.accentSecondary;
    }

    // 4b. Live High-Score Passed Confetti Shower (Royal Gold / Sapphire / Coral / Emerald — zero pink neon)
    if (event.recordCelebrate && !reducedMotion) {
      this.rimFlash = 1.0;
      this.rimFlashColor = '#facc15';
      const colors = ['#facc15', '#fef08a', '#38bdf8', '#fb923c', '#4ade80'];
      for (let i = 0; i < 22; i++) {
        if (this.particles.length >= VFX_BUDGET_TOKENS.maxParticles) break;
        const startX = boardCssSize * (0.15 + Math.random() * 0.7);
        const startY = boardCssSize * (0.18 + Math.random() * 0.25);
        this.particles.push({
          kind: i % 3 === 0 ? 'coin' : 'star4',
          x: startX,
          y: startY,
          vx: (Math.random() - 0.5) * 4.6,
          vy: -2.2 - Math.random() * 2.6,
          gravity: 0.11,
          rot: Math.random() * Math.PI,
          vRot: (Math.random() - 0.5) * 0.24,
          size: 6 + Math.random() * 4.2,
          color: colors[i % colors.length],
          highlight: '#fefce8',
          delayMs: i * 12,
          elapsedMs: 0,
          durationMs: 680 + Math.random() * 220,
          twinklePhase: Math.random() * Math.PI * 2,
        });
      }
    }

    // 5. Native glossy arcade callout popup (cleanly centered, no top multiplier pill)
    if (event.floatingText) {
      if (this.popups.length >= VFX_BUDGET_TOKENS.maxPopupCount) {
        this.popups.shift();
      }
      const safePadX = Math.min(boardCssSize * 0.34, 110);
      const minStartY = Math.min(boardCssSize * 0.48, 76);
      const maxStartY = Math.max(minStartY, boardCssSize - 46);
      const clampedX = Math.max(safePadX, Math.min(boardCssSize - safePadX, anchor.x));
      const clampedY = Math.max(minStartY, Math.min(maxStartY, anchor.y));
      this.popups.push({
        x: clampedX,
        startY: clampedY,
        y: clampedY,
        text: event.floatingText,
        subtitle: event.floatingSubtitle,
        color: event.floatingColor ?? theme.accentSecondary ?? '#7dd3fc',
        scale: comboLevel >= 4 ? 1.22 : comboLevel === 3 ? 1.14 : comboLevel === 2 ? 1.06 : 1.0,
        elapsedMs: 0,
        durationMs: 750,
      });
    }

    // 6. Scaled micro-shake proportional to combo intensity (disabled under reduced motion)
    if (event.shake && !reducedMotion) {
      this.shakeStrength = Math.min(
        VFX_BUDGET_TOKENS.shakeMax,
        VFX_BUDGET_TOKENS.shakeBase + (comboLevel - 1) * VFX_BUDGET_TOKENS.shakePerCombo
      );
    }
  }

  public getAndDecayShake(): { dx: number; dy: number } {
    if (this.shakeStrength <= 0.15) {
      this.shakeStrength = 0;
      this.lastShakeMs = 0;
      return { dx: 0, dy: 0 };
    }
    const now = typeof performance !== 'undefined' ? performance.now() : Date.now();
    const dtMs = this.lastShakeMs > 0 ? Math.min(48, Math.max(4, now - this.lastShakeMs)) : 16.67;
    this.lastShakeMs = now;
    const frameScale = dtMs / 16.6667;

    this.shakePhase += dtMs * 0.055;
    // Summed sines at irrational ratios for organic physical rattle (no noisy frame buzz)
    const dx = Math.sin(this.shakePhase * 1.7) * this.shakeStrength * 0.55;
    const dy = Math.sin(this.shakePhase * 2.3 + 0.9) * this.shakeStrength * 0.55;
    this.shakeStrength *= Math.pow(0.8, frameScale);
    return { dx, dy };
  }

  public getPlacementSquash(r: number, c: number): { sx: number; sy: number } {
    const key = `${r},${c}`;
    const pAnim = this.placeAnims.get(key);
    if (!pAnim) return { sx: 1, sy: 1 };
    pAnim.elapsedMs += 16.67;
    const t = pAnim.elapsedMs / pAnim.durationMs;
    if (t >= 1) {
      this.placeAnims.delete(key);
      return { sx: 1, sy: 1 };
    }

    const sq = pAnim.squash;
    if (pAnim.style === 'jelly_boing') {
      const damp = 1 - t;
      const wave = Math.sin(t * Math.PI * 2.6) * damp;
      return { sx: 1 + sq * wave, sy: 1 - sq * 0.9 * wave };
    }
    if (pAnim.style === 'cyber_pulse') {
      const k = Math.sin(t * Math.PI);
      return { sx: 1 + sq * k * 0.85, sy: 1 + sq * k * 0.85 };
    }
    if (pAnim.style === 'water_splash') {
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
    const rawDt = this.lastRenderTimeMs > 0 ? timeMs - this.lastRenderTimeMs : 16.67;
    this.lastRenderTimeMs = timeMs;
    const dtMs = Math.min(48, Math.max(4, rawDt));
    const frameScale = dtMs / 16.6667;

    // 0) Game Over brief board lockdown veil
    if (this.gameOverPulseMs > 0) {
      this.gameOverPulseMs = Math.max(0, this.gameOverPulseMs - dtMs);
      const t = 1 - this.gameOverPulseMs / this.gameOverPulseDurationMs;
      const veilAlpha = (1 - easeOutCubic(t)) * 0.42;
      if (veilAlpha > 0.01) {
        ctx.save();
        drawRoundedRect(ctx, 8, 8, cssSize - 16, cssSize - 19, 15);
        ctx.fillStyle = `rgba(9, 16, 42, ${veilAlpha.toFixed(3)})`;
        ctx.fill();
        ctx.strokeStyle = `rgba(251, 146, 60, ${(veilAlpha * 1.4).toFixed(3)})`;
        ctx.lineWidth = 3;
        ctx.stroke();
        ctx.restore();
      }
    }

    // 1) Clear choreography: waveDelayMs -> 90ms cellFlash -> 220ms non-linear shrink
    compactInPlace(this.clearAnims, (ca) => {
      if (ca.delayMs > 0) {
        ca.delayMs = Math.max(0, ca.delayMs - dtMs);
        // Keep tile visible inside socket until its wave turn starts
        const x = pad + ca.c * cellSize;
        const y = pad + ca.r * cellSize;
        drawStyledBlock(ctx, x, y, cellSize, ca.colorIndex, skin, 'none', 1, 1, timeMs, 1, 1);
        return true;
      }

      const x = pad + ca.c * cellSize;
      const y = pad + ca.r * cellSize;

      if (ca.flashElapsedMs < ca.flashDurationMs) {
        ca.flashElapsedMs += dtMs;
        const flashT = clamp01(ca.flashElapsedMs / ca.flashDurationMs);
        const swell = 1 + 0.075 * easeOutCubic(Math.sin(flashT * Math.PI));
        const flashAlpha = 0.86 * (1 - flashT * 0.35);
        drawStyledBlock(ctx, x, y, cellSize, ca.colorIndex, skin, 'none', 1, 1, timeMs, swell, swell);
        const padOut = cellSize * (swell - 1) * 0.5;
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

      ca.breakElapsedMs += dtMs;
      const t = clamp01(ca.breakElapsedMs / ca.breakDurationMs);
      if (t >= 1) return false;

      // Non-linear scale contraction (easeInCubic with crisp alpha ease-out)
      const shrinkProgress = easeInCubic(t);
      const scale = Math.max(0.04, 1 - shrinkProgress * 0.94);
      const alpha = Math.max(0, 1 - easeOutQuad(t) * 0.78);
      drawStyledBlock(ctx, x, y, cellSize, ca.colorIndex, skin, 'none', 1, alpha, timeMs, scale, scale);
      return true;
    });

    // 1b) Directional luminous line-clear sweep beams (easeOutCubic travel)
    const boardInner = cssSize - pad * 2;
    compactInPlace(this.lineSweeps, (sw) => {
      sw.elapsedMs += dtMs;
      const t = clamp01(sw.elapsedMs / sw.durationMs);
      if (t >= 1) return false;

      const travel = easeOutCubic(Math.min(1, t * 1.25));
      const alpha = (1 - easeInCubic(t)) * 0.82;
      const thickness = cellSize * (0.76 - easeOutCubic(t) * 0.44);
      const offset = (cellSize - thickness) * 0.5;
      const span = Math.max(cellSize, boardInner * travel);

      ctx.save();
      ctx.globalAlpha = alpha;
      if (sw.axis === 'row') {
        const y = pad + sw.index * cellSize + offset;
        const grad = ctx.createLinearGradient(pad, y, pad + span, y);
        grad.addColorStop(0, 'rgba(254, 249, 195, 0)');
        grad.addColorStop(0.35, sw.color);
        grad.addColorStop(0.75, '#fefce8');
        grad.addColorStop(1, 'rgba(254, 249, 195, 0)');
        ctx.fillStyle = grad;
        drawRoundedRect(ctx, pad, y, span, thickness, thickness * 0.5);
        ctx.fill();

        // Crisp white inner energy core
        const coreH = thickness * 0.42;
        const coreY = y + (thickness - coreH) * 0.5;
        ctx.fillStyle = 'rgba(255, 255, 255, 0.72)';
        drawRoundedRect(ctx, pad + span * 0.08, coreY, span * 0.84, coreH, coreH * 0.5);
        ctx.fill();
      } else {
        const x = pad + sw.index * cellSize + offset;
        const grad = ctx.createLinearGradient(x, pad, x, pad + span);
        grad.addColorStop(0, 'rgba(254, 249, 195, 0)');
        grad.addColorStop(0.35, sw.color);
        grad.addColorStop(0.75, '#fefce8');
        grad.addColorStop(1, 'rgba(254, 249, 195, 0)');
        ctx.fillStyle = grad;
        drawRoundedRect(ctx, x, pad, thickness, span, thickness * 0.5);
        ctx.fill();

        // Crisp white inner energy core
        const coreW = thickness * 0.42;
        const coreX = x + (thickness - coreW) * 0.5;
        ctx.fillStyle = 'rgba(255, 255, 255, 0.72)';
        drawRoundedRect(ctx, coreX, pad + span * 0.08, coreW, span * 0.84, coreW * 0.5);
        ctx.fill();
      }
      ctx.restore();
      return true;
    });

    // 2) Expanding radial starburst flares (easeOutCubic)
    compactInPlace(this.flares, (f) => {
      f.elapsedMs += dtMs;
      f.rot += f.vRot * frameScale;
      const t = clamp01(f.elapsedMs / f.durationMs);
      if (t >= 1) return false;

      const expand = easeOutCubic(Math.min(1, t * 1.35));
      const alpha = t < 0.22 ? easeOutQuad(t / 0.22) : 1 - easeOutQuad((t - 0.22) / 0.78);
      ctx.save();
      ctx.translate(f.x, f.y);
      ctx.rotate(f.rot);
      ctx.globalAlpha = Math.max(0, alpha * 0.85);

      for (let i = 0; i < f.rayCount; i++) {
        const angle = (Math.PI * 2 * i) / f.rayCount;
        const len = f.maxLength * expand * (i % 2 === 0 ? 1 : 0.68);
        const width = (i % 2 === 0 ? 5.2 : 3.2) * (1 - easeOutQuad(t) * 0.58);
        ctx.save();
        ctx.rotate(angle);
        // 2-pass solid polygon fills avoid per-frame CanvasGradient allocations
        ctx.fillStyle = f.primary;
        ctx.beginPath();
        ctx.moveTo(4, 0);
        ctx.lineTo(len * 0.38, -width);
        ctx.lineTo(len, 0);
        ctx.lineTo(len * 0.38, width);
        ctx.closePath();
        ctx.fill();

        ctx.fillStyle = f.secondary;
        ctx.beginPath();
        ctx.moveTo(5, 0);
        ctx.lineTo(len * 0.34, -width * 0.45);
        ctx.lineTo(len * 0.64, 0);
        ctx.lineTo(len * 0.34, width * 0.45);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      }

      ctx.fillStyle = f.secondary;
      drawFourPointStar(ctx, 13 * (1 - easeOutQuad(t) * 0.45), 0.26);
      ctx.fill();
      ctx.restore();
      return true;
    });

    // 3) Prism electric chains (layered halo strokes replace costly WebView shadowBlur)
    compactInPlace(this.beams, (b) => {
      b.elapsedMs += dtMs;
      const t = clamp01(b.elapsedMs / b.durationMs);
      if (t >= 1) return false;
      const alpha = 1 - easeOutQuad(t);
      const decay = 1 - t * 0.35;
      ctx.save();
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.beginPath();
      ctx.moveTo(b.x1, b.y1);
      ctx.lineTo(
        (b.x1 + b.x2) / 2 + (Math.random() - 0.5) * 10,
        (b.y1 + b.y2) / 2 + (Math.random() - 0.5) * 10
      );
      ctx.lineTo(b.x2, b.y2);

      // Outer theme-tinted glow halo (zero Gaussian shadowBlur cost)
      ctx.strokeStyle = theme.accent;
      ctx.globalAlpha = alpha * 0.32;
      ctx.lineWidth = 9.5 * decay;
      ctx.stroke();

      ctx.globalAlpha = alpha * 0.58;
      ctx.lineWidth = 5.4 * decay;
      ctx.stroke();

      // Crisp electric white core
      ctx.strokeStyle = '#f8fafc';
      ctx.globalAlpha = alpha;
      ctx.lineWidth = 2.6 * decay;
      ctx.stroke();
      ctx.restore();
      return true;
    });

    // 4) Staggered multi-ring shockwaves (easeOutCubic expansion)
    compactInPlace(this.shockwaves, (s) => {
      if (s.delayMs > 0) {
        s.delayMs = Math.max(0, s.delayMs - dtMs);
        return true;
      }
      s.elapsedMs += dtMs;
      const t = clamp01(s.elapsedMs / s.durationMs);
      if (t >= 1) return false;

      const eased = easeOutCubic(t);
      const rad = s.radius + (s.maxRadius - s.radius) * eased;
      const alpha = 1 - easeOutQuad(t);
      ctx.save();
      ctx.strokeStyle = s.color;
      ctx.globalAlpha = alpha;
      ctx.lineWidth = 4.6 * (1 - eased * 0.85);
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

    // 5) Theme-crafted explosion & impact particles (exponential drag + gravity, synced to wave break)
    const drag = Math.pow(0.955, frameScale);
    compactInPlace(this.particles, (p) => {
      if (p.delayMs > 0) {
        p.delayMs = Math.max(0, p.delayMs - dtMs);
        return true;
      }
      p.elapsedMs += dtMs;
      const t = clamp01(p.elapsedMs / p.durationMs);
      if (t >= 1) return false;

      p.x += p.vx * frameScale;
      if (p.kind === 'petal' || p.kind === 'leaf') {
        p.x += Math.sin(p.elapsedMs * 0.015 + p.twinklePhase) * 0.52 * frameScale;
      }
      p.y += p.vy * frameScale;
      p.vy = p.vy * drag + p.gravity * frameScale;
      p.vx *= drag;
      p.rot += p.vRot * frameScale;

      const alpha = 1 - easeInCubic(t);
      const sizeCurve = 0.55 + 0.45 * (1 - easeOutQuad(t));

      ctx.save();
      ctx.translate(p.x, p.y);

      if (p.kind === 'star4') {
        const twinkle = 0.72 + 0.28 * Math.sin(p.elapsedMs * 0.028 + p.twinklePhase);
        ctx.globalAlpha = Math.min(1, alpha * twinkle * 1.12);
        ctx.rotate(p.rot);
        const rad = p.size * sizeCurve;
        drawFourPointStar(ctx, rad, 0.24);
        ctx.fillStyle = p.color;
        ctx.fill();
        drawFourPointStar(ctx, rad * 0.48, 0.3);
        ctx.fillStyle = p.highlight;
        ctx.fill();
      } else if (p.kind === 'snowflake') {
        ctx.globalAlpha = alpha;
        ctx.rotate(p.rot);
        const rad = p.size * (0.65 + 0.35 * (1 - t));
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
        const rad = p.size * (0.7 + 0.35 * (1 - t));
        ctx.strokeStyle = p.color;
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.arc(0, 0, rad, 0, Math.PI * 2);
        ctx.stroke();
        ctx.fillStyle = '#f8fafc';
        ctx.beginPath();
        ctx.arc(-rad * 0.32, -rad * 0.32, Math.max(0.9, rad * 0.25), 0, Math.PI * 2);
        ctx.fill();
      } else if (p.kind === 'petal' || p.kind === 'leaf') {
        ctx.globalAlpha = alpha;
        ctx.rotate(p.rot);
        const rad = p.size * (0.7 + 0.3 * (1 - t));
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.ellipse(0, 0, rad, rad * (p.kind === 'petal' ? 0.56 : 0.4), 0, 0, Math.PI * 2);
        ctx.fill();
      } else if (p.kind === 'coin') {
        ctx.globalAlpha = alpha;
        ctx.rotate(p.rot * 0.4);
        const rad = p.size * 0.78;
        const squeezeX = Math.max(0.25, Math.abs(Math.cos(p.elapsedMs * 0.02 + p.twinklePhase)));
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
        const rad = p.size * (0.65 + 0.35 * (1 - t));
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
        ctx.fillStyle = '#f8fafc';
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
        const rad = p.size * sizeCurve;
        ctx.beginPath();
        ctx.arc(0, 0, rad, 0, Math.PI * 2);
        ctx.fillStyle = p.color;
        ctx.fill();
        ctx.beginPath();
        ctx.arc(-rad * 0.28, -rad * 0.28, Math.max(0.8, rad * 0.35), 0, Math.PI * 2);
        ctx.fillStyle = '#fefce8';
        ctx.fill();
      } else {
        ctx.globalAlpha = alpha;
        ctx.rotate(p.rot);
        const s = p.size * (0.7 + 0.3 * (1 - t));
        drawRoundedRect(ctx, -s / 2, -s / 2, s, s, 2.5);
        ctx.fillStyle = p.color;
        ctx.fill();
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.65)';
        ctx.lineWidth = 1.0;
        ctx.stroke();
        ctx.fillStyle = p.highlight;
        ctx.fillRect(-s / 2 + 1.2, -s / 2 + 1.2, Math.max(1.8, s - 2.4), Math.max(1.2, s * 0.32));
      }

      ctx.restore();
      return true;
    });

    // 5b) Flying collector mini-blocks racing up into HUD score & streak box (easeOutCubic along bezier)
    compactInPlace(this.collectors, (m) => {
      if (m.delayMs > 0) {
        m.delayMs = Math.max(0, m.delayMs - dtMs);
        return true;
      }
      m.elapsedMs += dtMs;
      const t = clamp01(m.elapsedMs / m.durationMs);
      if (t >= 1) return false;

      const eased = easeOutCubic(t);
      const inv = 1 - eased;
      const px = inv * inv * m.sx + 2 * inv * eased * m.cx + eased * eased * m.tx;
      const py = inv * inv * m.sy + 2 * inv * eased * m.cy + eased * eased * m.ty;
      const s = m.size * (0.72 + 0.35 * Math.sin(eased * Math.PI));

      ctx.save();
      ctx.globalAlpha = t > 0.78 ? (1 - t) / 0.22 : 0.94;
      ctx.translate(px, py);
      ctx.rotate(eased * Math.PI * 1.4);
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

    // 6) Lightweight +1 micro-pops rising from cleared cells (capped <= 8)
    compactInPlace(this.microFloats, (mf) => {
      if (mf.delayMs > 0) {
        mf.delayMs = Math.max(0, mf.delayMs - dtMs);
        return true;
      }
      mf.elapsedMs += dtMs;
      const t = clamp01(mf.elapsedMs / mf.durationMs);
      if (t >= 1) return false;

      const rise = easeOutCubic(t) * 20;
      const alpha = t < 0.55 ? 1 : 1 - easeOutQuad((t - 0.55) / 0.45);
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.font = `800 13px ${TYPOGRAPHY_TOKENS.displayFont}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.lineJoin = 'round';
      ctx.lineWidth = 3;
      ctx.strokeStyle = SHADOW_TOKENS.popupStroke;
      ctx.strokeText(mf.text, mf.x, mf.startY - rise);
      ctx.fillStyle = '#fefce8';
      ctx.fillText(mf.text, mf.x, mf.startY - rise);
      ctx.restore();
      return true;
    });

    // 7) Outlined praise callouts: 380ms easeOutBack overshoot entry -> crisp hold -> easeOutCubic drift
    const entryDurationMs = ANIMATION_TOKENS.comboCallout.durationMs;
    compactInPlace(this.popups, (pop) => {
      pop.elapsedMs += dtMs;
      const t = clamp01(pop.elapsedMs / pop.durationMs);
      if (t >= 1) return false;

      const entryT = clamp01(pop.elapsedMs / entryDurationMs);
      const spring = entryT < 1 ? 0.55 + 0.45 * easeOutBack(entryT) : 1.0;
      const driftProgress = easeOutCubic(t);
      pop.y = pop.startY - 38 * driftProgress;
      const alpha = t < 0.65 ? 1 : 1 - easeOutQuad((t - 0.65) / 0.35);

      const fontSize = Math.round(22 * pop.scale * spring);
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';

      // Measure headline width first and clamp X/Y strictly inside the board canvas so callouts never clip at edges
      ctx.font = `700 ${fontSize}px ${TYPOGRAPHY_TOKENS.displayFont}`;
      const headlineHalfW = ctx.measureText(pop.text).width * 0.5 + 14;
      const drawX = Math.max(headlineHalfW, Math.min(cssSize - headlineHalfW, pop.x));
      const minDrawY = 26;
      const maxDrawY = cssSize - (pop.subtitle ? 26 : 16);
      const drawY = Math.max(minDrawY, Math.min(maxDrawY, pop.y));

      // Subtle drop shadow + clean dark-navy contour for maximum legibility over bright blocks
      ctx.lineJoin = 'round';
      ctx.lineWidth = TYPOGRAPHY_TOKENS.calloutStrokeWidth + 1.4;
      ctx.strokeStyle = SHADOW_TOKENS.popupShadow;
      ctx.strokeText(pop.text, drawX, drawY + 2.5);

      ctx.lineWidth = TYPOGRAPHY_TOKENS.calloutStrokeWidth;
      ctx.strokeStyle = SHADOW_TOKENS.popupStroke;
      ctx.strokeText(pop.text, drawX, drawY);

      const textGrad = ctx.createLinearGradient(0, drawY - fontSize * 0.52, 0, drawY + fontSize * 0.5);
      textGrad.addColorStop(0, '#ffffff');
      textGrad.addColorStop(0.35, '#ffffff');
      textGrad.addColorStop(1, pop.color || '#7dd3fc');
      ctx.fillStyle = textGrad;
      ctx.fillText(pop.text, drawX, drawY);

      if (pop.subtitle) {
        const subSize = Math.round(12.5 * spring);
        ctx.font = `700 ${subSize}px ${TYPOGRAPHY_TOKENS.displayFont}`;
        const subHalfW = ctx.measureText(pop.subtitle).width * 0.5 + 10;
        const subX = Math.max(subHalfW, Math.min(cssSize - subHalfW, drawX));
        const subY = Math.min(cssSize - 12, drawY + fontSize * 0.74);
        ctx.lineWidth = 3.8;
        ctx.strokeStyle = SHADOW_TOKENS.popupStroke;
        ctx.strokeText(pop.subtitle, subX, subY);
        ctx.fillStyle = '#fef08a';
        ctx.fillText(pop.subtitle, subX, subY);
      }

      ctx.restore();
      return true;
    });

    // 7) Rim combo flash colored by active streak tier (time-based decay)
    if (this.rimFlash > 0.02) {
      ctx.save();
      drawRoundedRect(ctx, 2, 2, cssSize - 4, cssSize - 7, 20);
      ctx.strokeStyle = this.rimFlashColor;
      ctx.globalAlpha = this.rimFlash * 0.78;
      ctx.lineWidth = 4.5;
      ctx.stroke();
      ctx.restore();
      this.rimFlash *= Math.pow(0.87, frameScale);
    } else {
      this.rimFlash = 0;
    }
  }
}
