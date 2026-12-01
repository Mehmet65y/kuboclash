/**
 * KuboClash Studio Design Tokens
 * Single source of truth for palette, lighting, spacing, typography,
 * animation curves, and 60 FPS VFX budgets.
 */

export type MicroEmblemKind = 'dot' | 'diamond' | 'bar' | 'ring' | 'cross' | 'chevron' | 'twin';

export interface BlockColorToken {
  id: string;
  surface: string;
  topHighlight: string;
  bottomShadow: string;
  clearGlow: string;
  emblem: MicroEmblemKind;
}

export const LIGHT_SOURCE = {
  angleDeg: 135, // Top-left key light
  vectorX: -0.707,
  vectorY: -0.707,
} as const;

/**
 * 7 cohesive jewel-arcade colors from a unified saturation/luminance family.
 * Every color defines 4 tonal layers + a subtle colorblind-safe micro-emblem.
 */
export const BLOCK_PALETTE_TOKENS: readonly BlockColorToken[] = [
  {
    id: 'sky',
    surface: '#38bdf8',
    topHighlight: '#bae6fd',
    bottomShadow: '#0369a1',
    clearGlow: '#7dd3fc',
    emblem: 'dot',
  },
  {
    id: 'rose',
    surface: '#fb7185',
    topHighlight: '#fecdd3',
    bottomShadow: '#be123c',
    clearGlow: '#fda4af',
    emblem: 'diamond',
  },
  {
    id: 'amber',
    surface: '#fbbf24',
    topHighlight: '#fef08a',
    bottomShadow: '#b45309',
    clearGlow: '#fde047',
    emblem: 'bar',
  },
  {
    id: 'emerald',
    surface: '#34d399',
    topHighlight: '#a7f3d0',
    bottomShadow: '#047857',
    clearGlow: '#6ee7b7',
    emblem: 'ring',
  },
  {
    id: 'violet',
    surface: '#a78bfa',
    topHighlight: '#ddd6fe',
    bottomShadow: '#6d28d9',
    clearGlow: '#c4b5fd',
    emblem: 'cross',
  },
  {
    id: 'orange',
    surface: '#fb923c',
    topHighlight: '#fed7aa',
    bottomShadow: '#c2410c',
    clearGlow: '#fdba74',
    emblem: 'chevron',
  },
  {
    id: 'teal',
    surface: '#2dd4bf',
    topHighlight: '#99f6e4',
    bottomShadow: '#0f766e',
    clearGlow: '#5eead4',
    emblem: 'twin',
  },
] as const;

/**
 * Palette-tinted shadow & outline tokens (never pure #000000).
 */
export const SHADOW_TOKENS = {
  navyOutline: 'rgba(9, 16, 42, 0.78)',
  blockStroke: 'rgba(11, 20, 50, 0.62)',
  blockCastShadow: 'rgba(9, 16, 42, 0.34)',
  boardDropShadow: 'rgba(7, 13, 34, 0.54)',
  popupStroke: '#0c183e',
  popupShadow: 'rgba(8, 15, 38, 0.72)',
  invalidTint: 'rgba(244, 63, 94, 0.28)',
  invalidStroke: '#fb7185',
  validFlash: 'rgba(248, 250, 252, 0.34)',
} as const;

export const SURFACE_TOKENS = {
  slateTop: '#dce6f7',
  slateBottom: '#c7d6ee',
  slateBorder: '#93add8',
  slateLip: '#6c89bd',
  inkDark: '#111e42',
  inkMid: '#3a4f7a',
  royalTop: '#1d4ed8',
  royalBottom: '#0e1e4d',
  goldTop: '#fde047',
  goldBottom: '#f59e0b',
  goldLip: '#b45309',
} as const;

export const TYPOGRAPHY_TOKENS = {
  displayFont: "'Fredoka', 'Plus Jakarta Sans', sans-serif",
  bodyFont: "'Plus Jakarta Sans', system-ui, -apple-system, sans-serif",
  calloutStrokeWidth: 5.5,
} as const;

/**
 * 4 / 8 px spatial scale & dynamic board proportions.
 */
export const SPACING_TOKENS = {
  unit4: 4,
  unit8: 8,
  unit12: 12,
  unit16: 16,
  unit24: 24,
  boardPaddingPx: 12,
  blockMarginRatio: 0.038,
  blockRadiusRatio: 0.22,
  blockBevelRatio: 0.165,
  boardCornerRadius: 22,
  cellCornerRadius: 7,
  touchLiftOffsetPx: 62,
} as const;

export interface AnimationSpec {
  durationMs: number;
  easing: string;
}

/**
 * Event-driven animation table (80–400ms, spring/overshoot curves).
 */
export const ANIMATION_TOKENS: Record<
  'buttonPress' | 'placeSquash' | 'cellFlash' | 'lineBreak' | 'traySpawn' | 'comboCallout' | 'modalEnter',
  AnimationSpec
> = {
  buttonPress: { durationMs: 85, easing: 'cubic-bezier(0.2, 0.8, 0.3, 1)' },
  placeSquash: { durationMs: 180, easing: 'cubic-bezier(0.22, 1.4, 0.36, 1)' },
  cellFlash: { durationMs: 90, easing: 'ease-out' },
  lineBreak: { durationMs: 220, easing: 'cubic-bezier(0.34, 1.56, 0.64, 1)' },
  traySpawn: { durationMs: 320, easing: 'cubic-bezier(0.22, 1.38, 0.36, 1)' },
  comboCallout: { durationMs: 380, easing: 'cubic-bezier(0.18, 1.48, 0.32, 1)' },
  modalEnter: { durationMs: 260, easing: 'cubic-bezier(0.2, 1.25, 0.35, 1)' },
};

export const VFX_BUDGET_TOKENS = {
  maxParticles: 136,
  particlesPerClearedCell: 5,
  maxPopupCount: 4,
  shakeBase: 4.5,
  shakePerCombo: 2.2,
  shakeMax: 15,
  dragScaleMultiplier: 1.06,
} as const;

export interface StreakTierVisual {
  tier: 1 | 2 | 3 | 4 | 5;
  phaseName: string;
  phaseTag: string;
  nextThreshold: number;
  prevThreshold: number;
  primary: string;
  secondary: string;
  sparkleColors: readonly string[];
  rayCount: number;
  ringCount: number;
  sparklesPerCell: number;
  hudClass: string;
}

/**
 * 5 Escalating Block Blast-style Fever Phases:
 * Phase transitions warp the gameplay atmosphere and boost particles, rays, & board edge aura.
 */
export function getStreakTierVisual(streak: number): StreakTierVisual {
  if (streak >= 15) {
    return {
      tier: 5,
      phaseName: 'EFSANE SÜPERNOVA',
      phaseTag: 'FAZ 5 • 20K–30K MODU',
      prevThreshold: 15,
      nextThreshold: 25,
      primary: '#fb7185',
      secondary: '#fef08a',
      sparkleColors: ['#fef08a', '#f472b6', '#38bdf8', '#a78bfa'],
      rayCount: 16,
      ringCount: 3,
      sparklesPerCell: 3,
      hudClass: 'combo-tier-5',
    };
  }
  if (streak >= 10) {
    return {
      tier: 4,
      phaseName: 'KOZMİK GEÇİŞ',
      phaseTag: 'FAZ 4 • KOZMİK FIRTINA',
      prevThreshold: 10,
      nextThreshold: 15,
      primary: '#e879f9',
      secondary: '#67e8f9',
      sparkleColors: ['#f5d0fe', '#67e8f9', '#fde047'],
      rayCount: 12,
      ringCount: 3,
      sparklesPerCell: 2,
      hudClass: 'combo-tier-4',
    };
  }
  if (streak >= 6) {
    return {
      tier: 3,
      phaseName: 'HİPER PLAZMA',
      phaseTag: 'FAZ 3 • SÜPER SERİ',
      prevThreshold: 6,
      nextThreshold: 10,
      primary: '#a855f7',
      secondary: '#fde047',
      sparkleColors: ['#ddd6fe', '#fde047', '#f472b6'],
      rayCount: 10,
      ringCount: 2,
      sparklesPerCell: 2,
      hudClass: 'combo-tier-4',
    };
  }
  if (streak >= 3) {
    return {
      tier: 2,
      phaseName: 'ALEV AKIMI',
      phaseTag: 'FAZ 2 • ATEŞ MODU',
      prevThreshold: 3,
      nextThreshold: 6,
      primary: '#fbbf24',
      secondary: '#fef9c3',
      sparkleColors: ['#fef9c3', '#fbbf24', '#fb923c'],
      rayCount: 8,
      ringCount: 2,
      sparklesPerCell: 2,
      hudClass: 'combo-tier-3',
    };
  }
  return {
    tier: 1,
    phaseName: 'KLASİK RİTİM',
    phaseTag: 'FAZ 1',
    prevThreshold: 0,
    nextThreshold: 3,
    primary: '#38bdf8',
    secondary: '#e0f2fe',
    sparkleColors: ['#bae6fd', '#fde047'],
    rayCount: streak >= 2 ? 6 : 0,
    ringCount: streak >= 2 ? 1 : 0,
    sparklesPerCell: streak >= 2 ? 1 : 0,
    hudClass: 'combo-tier-2',
  };
}

export interface PraiseStyle {
  headline: string;
  fillTop: string;
  fillBottom: string;
  badgeBg: string;
}

export function getPraiseForClear(linesCleared: number, streak: number, allClear: boolean): PraiseStyle {
  if (allClear) {
    return {
      headline: 'TAM TEMİZLİK!',
      fillTop: '#fef9c3',
      fillBottom: '#f59e0b',
      badgeBg: '#78350f',
    };
  }
  const intensity = linesCleared + Math.max(0, streak - 1);
  if (intensity >= 5) {
    return {
      headline: 'EFSANE!',
      fillTop: '#fecdd3',
      fillBottom: '#fb7185',
      badgeBg: '#881337',
    };
  }
  if (intensity >= 4) {
    return {
      headline: 'MUHTEŞEM!',
      fillTop: '#ddd6fe',
      fillBottom: '#a78bfa',
      badgeBg: '#4c1d95',
    };
  }
  if (intensity >= 3 || linesCleared >= 2) {
    return {
      headline: 'MÜKEMMEL!',
      fillTop: '#fef08a',
      fillBottom: '#fbbf24',
      badgeBg: '#78350f',
    };
  }
  return {
    headline: 'HARİKA!',
    fillTop: '#bae6fd',
    fillBottom: '#38bdf8',
    badgeBg: '#0c4a6e',
  };
}

export type ThemeImpactStyle =
  | 'stone_slam'
  | 'wood_knock'
  | 'ice_crunch'
  | 'jelly_boing'
  | 'ember_thump'
  | 'cyber_pulse'
  | 'water_splash'
  | 'magic_chime';

export type ThemeExplosionMotif =
  | 'diamond'
  | 'snowflake'
  | 'shard'
  | 'orb'
  | 'bubble'
  | 'petal'
  | 'leaf'
  | 'pixel'
  | 'sprinkle'
  | 'coin'
  | 'star4';

export interface ThemeVfxProfile {
  impactStyle: ThemeImpactStyle;
  impactColor: string;
  impactSquash: number;
  impactFrames: number;
  explosionMotif: ThemeExplosionMotif;
  explosionColors: readonly string[];
  explosionGravity: number;
  ringColor: string;
  ringStyle: 'circle' | 'square' | 'diamond';
}

export const THEME_VFX_PROFILES: Record<string, ThemeVfxProfile> = {
  'classic-arena': {
    impactStyle: 'stone_slam',
    impactColor: '#60a5fa',
    impactSquash: 0.15,
    impactFrames: 12,
    explosionMotif: 'diamond',
    explosionColors: ['#60a5fa', '#fbbf24', '#fef9c3'],
    explosionGravity: 0.14,
    ringColor: '#60a5fa',
    ringStyle: 'circle',
  },
  'glacier-peak': {
    impactStyle: 'ice_crunch',
    impactColor: '#7dd3fc',
    impactSquash: 0.11,
    impactFrames: 10,
    explosionMotif: 'snowflake',
    explosionColors: ['#e0f2fe', '#7dd3fc', '#38bdf8'],
    explosionGravity: 0.06,
    ringColor: '#bae6fd',
    ringStyle: 'diamond',
  },
  'crafted-wood': {
    impactStyle: 'wood_knock',
    impactColor: '#e2a96b',
    impactSquash: 0.13,
    impactFrames: 11,
    explosionMotif: 'shard',
    explosionColors: ['#e2a96b', '#fbbf24', '#a16207'],
    explosionGravity: 0.17,
    ringColor: '#fde68a',
    ringStyle: 'circle',
  },
  'volcanic-core': {
    impactStyle: 'ember_thump',
    impactColor: '#f97316',
    impactSquash: 0.17,
    impactFrames: 13,
    explosionMotif: 'orb',
    explosionColors: ['#fef08a', '#fb923c', '#ef4444'],
    explosionGravity: -0.05,
    ringColor: '#fb923c',
    ringStyle: 'circle',
  },
  'ocean-reef': {
    impactStyle: 'water_splash',
    impactColor: '#2dd4bf',
    impactSquash: 0.19,
    impactFrames: 15,
    explosionMotif: 'bubble',
    explosionColors: ['#99f6e4', '#2dd4bf', '#38bdf8'],
    explosionGravity: -0.06,
    ringColor: '#5eead4',
    ringStyle: 'circle',
  },
  'emerald-palace': {
    impactStyle: 'magic_chime',
    impactColor: '#34d399',
    impactSquash: 0.14,
    impactFrames: 13,
    explosionMotif: 'diamond',
    explosionColors: ['#6ee7b7', '#facc15', '#34d399'],
    explosionGravity: 0.09,
    ringColor: '#facc15',
    ringStyle: 'diamond',
  },
  'sky-citadel': {
    impactStyle: 'magic_chime',
    impactColor: '#e879f9',
    impactSquash: 0.16,
    impactFrames: 14,
    explosionMotif: 'star4',
    explosionColors: ['#f5d0fe', '#fde047', '#c084fc'],
    explosionGravity: -0.02,
    ringColor: '#f0abfc',
    ringStyle: 'circle',
  },
  'golden-empire': {
    impactStyle: 'magic_chime',
    impactColor: '#facc15',
    impactSquash: 0.16,
    impactFrames: 14,
    explosionMotif: 'coin',
    explosionColors: ['#fef9c3', '#facc15', '#f59e0b'],
    explosionGravity: 0.12,
    ringColor: '#fef08a',
    ringStyle: 'circle',
  },
  'sakura-shrine': {
    impactStyle: 'jelly_boing',
    impactColor: '#f472b6',
    impactSquash: 0.18,
    impactFrames: 15,
    explosionMotif: 'petal',
    explosionColors: ['#fbcfe8', '#f472b6', '#fda4af'],
    explosionGravity: 0.03,
    ringColor: '#f9a8d4',
    ringStyle: 'circle',
  },
  'desert-mirage': {
    impactStyle: 'ember_thump',
    impactColor: '#fbbf24',
    impactSquash: 0.14,
    impactFrames: 12,
    explosionMotif: 'diamond',
    explosionColors: ['#fef08a', '#fbbf24', '#fb923c'],
    explosionGravity: 0.05,
    ringColor: '#fde047',
    ringStyle: 'diamond',
  },
  'bamboo-zen': {
    impactStyle: 'wood_knock',
    impactColor: '#34d399',
    impactSquash: 0.14,
    impactFrames: 13,
    explosionMotif: 'leaf',
    explosionColors: ['#a7f3d0', '#4ade80', '#2dd4bf'],
    explosionGravity: 0.035,
    ringColor: '#6ee7b7',
    ringStyle: 'circle',
  },
  'cyber-tokyo': {
    impactStyle: 'cyber_pulse',
    impactColor: '#22d3ee',
    impactSquash: 0.1,
    impactFrames: 9,
    explosionMotif: 'pixel',
    explosionColors: ['#67e8f9', '#f43f5e', '#fef08a'],
    explosionGravity: 0.11,
    ringColor: '#22d3ee',
    ringStyle: 'square',
  },
  'candy-kingdom': {
    impactStyle: 'jelly_boing',
    impactColor: '#f9a8d4',
    impactSquash: 0.24,
    impactFrames: 16,
    explosionMotif: 'sprinkle',
    explosionColors: ['#f472b6', '#38bdf8', '#fde047', '#4ade80'],
    explosionGravity: 0.12,
    ringColor: '#f472b6',
    ringStyle: 'circle',
  },
  'pirate-cove': {
    impactStyle: 'stone_slam',
    impactColor: '#fbbf24',
    impactSquash: 0.16,
    impactFrames: 13,
    explosionMotif: 'coin',
    explosionColors: ['#fde047', '#fbbf24', '#38bdf8'],
    explosionGravity: 0.13,
    ringColor: '#fbbf24',
    ringStyle: 'circle',
  },
  'pharaoh-tomb': {
    impactStyle: 'ember_thump',
    impactColor: '#facc15',
    impactSquash: 0.15,
    impactFrames: 12,
    explosionMotif: 'diamond',
    explosionColors: ['#fef08a', '#3b82f6', '#fb923c'],
    explosionGravity: 0.08,
    ringColor: '#facc15',
    ringStyle: 'diamond',
  },
  'viking-fjord': {
    impactStyle: 'ice_crunch',
    impactColor: '#34d399',
    impactSquash: 0.14,
    impactFrames: 11,
    explosionMotif: 'snowflake',
    explosionColors: ['#a7f3d0', '#38bdf8', '#e0f2fe'],
    explosionGravity: 0.08,
    ringColor: '#34d399',
    ringStyle: 'diamond',
  },
  'moonlit-witch': {
    impactStyle: 'magic_chime',
    impactColor: '#e879f9',
    impactSquash: 0.18,
    impactFrames: 14,
    explosionMotif: 'bubble',
    explosionColors: ['#f5d0fe', '#34d399', '#c084fc'],
    explosionGravity: -0.05,
    ringColor: '#e879f9',
    ringStyle: 'circle',
  },
  'galactic-core': {
    impactStyle: 'cyber_pulse',
    impactColor: '#818cf8',
    impactSquash: 0.13,
    impactFrames: 11,
    explosionMotif: 'star4',
    explosionColors: ['#c7d2fe', '#f472b6', '#38bdf8', '#fef08a'],
    explosionGravity: -0.02,
    ringColor: '#818cf8',
    ringStyle: 'diamond',
  },
};

export function getThemeVfxProfile(themeId: string): ThemeVfxProfile {
  return THEME_VFX_PROFILES[themeId] ?? THEME_VFX_PROFILES['classic-arena'];
}
