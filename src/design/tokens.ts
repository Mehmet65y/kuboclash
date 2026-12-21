/**
 * KuboClash Studio Design Tokens
 * Single source of truth for palette, lighting, spacing, radii, typography,
 * icons, animation curves, theme curation (3B), and 60 FPS VFX budgets.
 *
 * Visual Direction (GATE 1 Locked):
 *   Mat Stylized 3D ("Toy-Crafted Ceramic & Stone")
 *   Top-left 135 deg key light, palette-tinted navy shadows (zero #000000),
 *   Baloo 2 + Nunito typography, Gold/Amber Fever phases (zero neon purple/pink).
 */

export type MicroEmblemKind = 'dot' | 'diamond' | 'bar' | 'ring' | 'cross' | 'chevron' | 'twin';

export interface BlockColorToken {
  id: string;
  label: string;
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
 * 7 cohesive toy-crafted ceramic block colors from a unified saturation/luminance family.
 * Every color defines 4 tonal layers + a colorblind-safe micro-emblem.
 */
export const BLOCK_PALETTE_TOKENS: readonly BlockColorToken[] = [
  {
    id: 'sky',
    label: 'Gök Safir',
    surface: '#38bdf8',
    topHighlight: '#bae6fd',
    bottomShadow: '#0369a1',
    clearGlow: '#7dd3fc',
    emblem: 'dot',
  },
  {
    id: 'rose',
    label: 'Mercan Gül',
    surface: '#fb7185',
    topHighlight: '#fecdd3',
    bottomShadow: '#be123c',
    clearGlow: '#fda4af',
    emblem: 'diamond',
  },
  {
    id: 'amber',
    label: 'Kraliyet Altını',
    surface: '#fbbf24',
    topHighlight: '#fef08a',
    bottomShadow: '#b45309',
    clearGlow: '#fde047',
    emblem: 'bar',
  },
  {
    id: 'emerald',
    label: 'Zümrüt Yeşili',
    surface: '#34d399',
    topHighlight: '#a7f3d0',
    bottomShadow: '#047857',
    clearGlow: '#6ee7b7',
    emblem: 'ring',
  },
  {
    id: 'violet',
    label: 'Ametist Taşı',
    surface: '#a78bfa',
    topHighlight: '#ddd6fe',
    bottomShadow: '#6d28d9',
    clearGlow: '#c4b5fd',
    emblem: 'cross',
  },
  {
    id: 'orange',
    label: 'Kehribar Turuncu',
    surface: '#fb923c',
    topHighlight: '#fed7aa',
    bottomShadow: '#c2410c',
    clearGlow: '#fdba74',
    emblem: 'chevron',
  },
  {
    id: 'teal',
    label: 'Turkuaz Seramik',
    surface: '#2dd4bf',
    topHighlight: '#99f6e4',
    bottomShadow: '#0f766e',
    clearGlow: '#5eead4',
    emblem: 'twin',
  },
] as const;

/**
 * 8x8 carved board & grid contrast tokens.
 */
export const BOARD_GRID_TOKENS = {
  bezelTop: '#273c75',
  bezelBottom: '#182752',
  bezelBorder: '#60a5fa',
  bezelHighlight: 'rgba(186, 230, 253, 0.34)',
  recessBg: '#111c40',
  cellEmpty: '#1b2a59',
  cellEmptyInner: '#132047',
  cellInnerShadow: 'rgba(9, 16, 42, 0.48)',
  quadrantDivider: 'rgba(147, 197, 253, 0.08)',
  validPreviewFill: 'rgba(125, 211, 252, 0.45)',
  validPreviewStroke: 'rgba(224, 242, 254, 0.8)',
  invalidTint: 'rgba(244, 63, 94, 0.28)',
  invalidStroke: '#fb7185',
  preClearGlow: 'rgba(253, 224, 71, 0.36)',
  preClearStroke: '#fde047',
} as const;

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
  invalidTint: BOARD_GRID_TOKENS.invalidTint,
  invalidStroke: BOARD_GRID_TOKENS.invalidStroke,
  validFlash: 'rgba(248, 250, 252, 0.34)',
} as const;

/**
 * Warm Cream / Ivory UI surfaces, Royal-Sky stage, and tactile action palette.
 * Pure #000000 and pure #FFFFFF card fills are strictly avoided.
 */
export const SURFACE_TOKENS = {
  slateTop: '#dce6f7',
  slateBottom: '#c7d6ee',
  slateInset: '#b6cae6',
  slateBorder: '#9db4d8',
  slateLip: '#829cc8',
  creamTop: '#FFFDF5',
  creamBottom: '#F3EAD8',
  creamInset: '#E8DEC8',
  creamBorder: '#D6C5A3',
  creamLip: '#B09B76',
  inkDark: '#1A2B5C',
  inkMid: '#52648E',
  inkSoft: '#52648E',
  inkOnDark: '#f8fafc',
  inkMutedOnDark: '#bfd4f7',
  royalTop: '#3B82F6',
  royalMid: '#2563EB',
  royalBottom: '#1D4ED8',
  royalDeep: '#091436',
  goldTop: '#fde047',
  goldBottom: '#f59e0b',
  goldLip: '#b45309',
  emeraldTop: '#4ade80',
  emeraldBottom: '#16a34a',
  emeraldLip: '#14532D',
  coralTop: '#fb923c',
  coralBottom: '#e11d48',
  coralLip: '#9f1239',
  blueTop: '#38bdf8',
  blueBottom: '#2563eb',
  blueLip: '#1d4ed8',
  scrimBackdrop: 'rgba(8, 14, 36, 0.78)',
  scrimTop: 'rgba(11, 20, 50, 0.32)',
  scrimBottom: 'rgba(9, 15, 38, 0.56)',
} as const;

/**
 * Layered elevation & 3D tactile lip shadows (zero pure black).
 */
export const ELEVATION_SHADOW_TOKENS = {
  cardResting: '0 4px 0 #D6C5A3, 0 10px 22px rgba(12, 24, 62, 0.24)',
  cardRaised: '0 6px 0 #B09B76, 0 16px 32px rgba(12, 24, 62, 0.34)',
  panelModal: '0 8px 0 #B09B76, 0 22px 44px rgba(12, 24, 62, 0.54)',
  boardFrame: '0 6px 0 #0b1433, 0 18px 34px rgba(7, 13, 34, 0.54)',
  buttonGold:
    'inset 0 2px 0 rgba(254, 249, 195, 0.8), 0 5px 0 #b45309, 0 10px 18px rgba(12, 24, 62, 0.36)',
  buttonRoyal:
    'inset 0 2px 0 rgba(186, 230, 253, 0.65), 0 5px 0 #1d4ed8, 0 10px 18px rgba(12, 24, 62, 0.36)',
  buttonEmerald:
    'inset 0 2px 0 rgba(187, 247, 208, 0.72), 0 5px 0 #14532D, 0 10px 18px rgba(12, 24, 62, 0.36)',
  buttonCoral:
    'inset 0 2px 0 rgba(254, 215, 170, 0.72), 0 5px 0 #9f1239, 0 10px 18px rgba(12, 24, 62, 0.36)',
  buttonPressed:
    'inset 0 2px 0 rgba(248, 250, 252, 0.42), 0 1px 0 rgba(12, 24, 62, 0.45), 0 3px 8px rgba(12, 24, 62, 0.26)',
  textStrokeShadow:
    '0 2.5px 0 rgba(12, 24, 62, 0.92), -1.2px -1.2px 0 rgba(12, 24, 62, 0.85), 1.2px -1.2px 0 rgba(12, 24, 62, 0.85), -1.2px 1.2px 0 rgba(12, 24, 62, 0.85), 1.2px 1.2px 0 rgba(12, 24, 62, 0.85)',
} as const;

export interface TypeScaleEntry {
  sizePx: number;
  lineHeight: number;
  weight: 500 | 600 | 700 | 800;
  font: 'display' | 'body';
}

export type TypeScaleKey = 'xs' | 'sm' | 'md' | 'lg' | 'xl' | '2xl' | 'hero';

export const TYPOGRAPHY_TOKENS = {
  displayFont: "'Baloo 2', 'Nunito', sans-serif",
  bodyFont: "'Nunito', system-ui, -apple-system, sans-serif",
  allowedFontFamilies: ['Baloo 2', 'Nunito'] as const,
  calloutStrokeWidth: 5.5,
  numericVariant: 'tabular-nums',
  scale: {
    xs: { sizePx: 12, lineHeight: 1.35, weight: 700, font: 'body' },
    sm: { sizePx: 14, lineHeight: 1.4, weight: 700, font: 'body' },
    md: { sizePx: 16, lineHeight: 1.45, weight: 700, font: 'body' },
    lg: { sizePx: 20, lineHeight: 1.25, weight: 600, font: 'display' },
    xl: { sizePx: 24, lineHeight: 1.18, weight: 700, font: 'display' },
    '2xl': { sizePx: 30, lineHeight: 1.12, weight: 700, font: 'display' },
    hero: { sizePx: 38, lineHeight: 1.05, weight: 700, font: 'display' },
  } satisfies Record<TypeScaleKey, TypeScaleEntry>,
} as const;

/**
 * Iconography standards (GATE 1: unify into GameIcons.tsx 3D vector language).
 */
export const ICON_TOKENS = {
  policy: 'custom-3d-vector-only',
  sizes: {
    xs: 16,
    sm: 20,
    md: 24,
    lg: 32,
    hero: 46,
  },
  strokeWidths: {
    outer: 1.8,
    inner: 1.4,
    accent: 2.6,
  },
  outlineColor: '#0c183e',
  specularOpacity: 0.55,
} as const;

/**
 * 4 / 8 px spatial scale, touch targets (>=48dp), and dynamic board proportions.
 */
export const SPACING_TOKENS = {
  s4: 4,
  s8: 8,
  s12: 12,
  s16: 16,
  s20: 20,
  s24: 24,
  s32: 32,
  s40: 40,
  unit4: 4,
  unit8: 8,
  unit12: 12,
  unit16: 16,
  unit24: 24,
  touchMin: 48,
  touchPreferred: 48,
  viewportMaxWidth: 440,
  boardPaddingPx: 12,
  blockMarginRatio: 0.055,
  blockRadiusRatio: 0.22,
  blockBevelRatio: 0.165,
  boardCornerRadius: 22,
  cellCornerRadius: 7,
  touchLiftOffsetPx: 62,
} as const;

/**
 * Differentiated corner radius hierarchy (never uniform across every element).
 */
export const RADIUS_TOKENS = {
  cell: 7,
  chip: 8,
  button: 14,
  card: 18,
  board: 22,
  panel: 24,
  pill: 999,
} as const;

export interface AnimationSpec {
  durationMs: number;
  easing: string;
  trigger: string;
  target: string;
  motionType: string;
}

export type AnimationEventKey =
  | 'buttonPress'
  | 'placeSquash'
  | 'cellFlash'
  | 'lineBreak'
  | 'traySpawn'
  | 'comboCallout'
  | 'modalEnter'
  | 'scoreTick';

/**
 * Event-driven animation table (80–400ms, spring/overshoot curves).
 */
export const ANIMATION_TOKENS: Record<AnimationEventKey, AnimationSpec> = {
  buttonPress: {
    durationMs: 85,
    easing: 'cubic-bezier(0.2, 0.8, 0.3, 1)',
    trigger: 'Buton basma (pointerdown)',
    target: '3D GameButton',
    motionType: 'translateY(3px) + lip sıkışması',
  },
  placeSquash: {
    durationMs: 180,
    easing: 'cubic-bezier(0.22, 1.4, 0.36, 1)',
    trigger: 'Parça tahtaya bırakıldı',
    target: 'Yerleşen bloklar',
    motionType: 'Squash-and-stretch (1.12x -> 1.0x)',
  },
  cellFlash: {
    durationMs: 90,
    easing: 'ease-out',
    trigger: 'Satır/sütun temizliği başlangıcı',
    target: 'Hedef hücreler',
    motionType: 'Sıcak beyaz/altın parıltı flash',
  },
  lineBreak: {
    durationMs: 220,
    easing: 'cubic-bezier(0.34, 1.56, 0.64, 1)',
    trigger: 'Hücre kırılma dalgası',
    target: 'Temizlenen satır/sütun',
    motionType: 'Sıralı ölçek daralması + parçacık',
  },
  traySpawn: {
    durationMs: 320,
    easing: 'cubic-bezier(0.22, 1.38, 0.36, 1)',
    trigger: 'Yeni 3lü tepsi geldi',
    target: 'Alt tepsi slotları',
    motionType: 'Staggered spring pop-in',
  },
  comboCallout: {
    durationMs: 380,
    easing: 'cubic-bezier(0.18, 1.48, 0.32, 1)',
    trigger: 'Kombo / Övgü tetiklendi',
    target: 'HARİKA / EFSANE rozeti',
    motionType: 'Overshoot pop + yukarı süzülme',
  },
  modalEnter: {
    durationMs: 260,
    easing: 'cubic-bezier(0.2, 1.25, 0.35, 1)',
    trigger: 'Modal / Diyalog açılışı',
    target: 'Mat Slate-Stone kart',
    motionType: '0.94 -> 1.0 spring girişi (blur yok)',
  },
  scoreTick: {
    durationMs: 240,
    easing: 'cubic-bezier(0.22, 1.25, 0.36, 1)',
    trigger: 'Skor / Kupa artışı',
    target: 'Tabular skor sayacı',
    motionType: 'Hafif dikey nabız (scale 1.08 -> 1.0)',
  },
};

export const VFX_BUDGET_TOKENS = {
  maxParticles: 48,
  particlesPerClearedCell: 3,
  maxPopupCount: 2,
  shakeBase: 4.5,
  shakePerCombo: 2.2,
  shakeMax: 15,
  dragScaleMultiplier: 1.06,
  waveStepDelayMs: 19,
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
 * GATE 1 Fever Energy Palette: Royal Gold, Warm Amber & Sapphire/Coral accents.
 * Zero purple/pink neon glow.
 */
export const FEVER_PHASE_TOKENS = {
  phase1: { primary: '#38bdf8', secondary: '#e0f2fe', aura: 'rgba(56, 189, 248, 0.28)' },
  phase2: { primary: '#fbbf24', secondary: '#fef9c3', aura: 'rgba(251, 191, 36, 0.34)' },
  phase3: { primary: '#f59e0b', secondary: '#fde047', aura: 'rgba(245, 158, 11, 0.42)' },
  phase4: { primary: '#fb923c', secondary: '#fef08a', aura: 'rgba(251, 146, 60, 0.48)' },
  phase5: { primary: '#facc15', secondary: '#fef9c3', aura: 'rgba(250, 204, 21, 0.56)' },
} as const;

/**
 * 5 Escalating Block Blast-style Fever Phases (Gold / Amber / Warm Sapphire palette).
 */
export function getStreakTierVisual(streak: number): StreakTierVisual {
  if (streak >= 15) {
    return {
      tier: 5,
      phaseName: 'Altın Fırtına',
      phaseTag: 'SERİ 5 • ALTIN FIRTINA',
      prevThreshold: 15,
      nextThreshold: 25,
      primary: FEVER_PHASE_TOKENS.phase5.primary,
      secondary: FEVER_PHASE_TOKENS.phase5.secondary,
      sparkleColors: ['#fef9c3', '#facc15', '#fb923c', '#38bdf8'],
      rayCount: 16,
      ringCount: 3,
      sparklesPerCell: 3,
      hudClass: 'combo-tier-5',
    };
  }
  if (streak >= 10) {
    return {
      tier: 4,
      phaseName: 'Yüksek Ateş',
      phaseTag: 'SERİ 4 • YÜKSEK ATEŞ',
      prevThreshold: 10,
      nextThreshold: 15,
      primary: FEVER_PHASE_TOKENS.phase4.primary,
      secondary: FEVER_PHASE_TOKENS.phase4.secondary,
      sparkleColors: ['#fef08a', '#fb923c', '#f59e0b'],
      rayCount: 12,
      ringCount: 3,
      sparklesPerCell: 2,
      hudClass: 'combo-tier-4',
    };
  }
  if (streak >= 6) {
    return {
      tier: 3,
      phaseName: 'Süper Seri',
      phaseTag: 'SERİ 3 • SÜPER ATEŞ',
      prevThreshold: 6,
      nextThreshold: 10,
      primary: FEVER_PHASE_TOKENS.phase3.primary,
      secondary: FEVER_PHASE_TOKENS.phase3.secondary,
      sparkleColors: ['#fef9c3', '#fde047', '#fb923c'],
      rayCount: 10,
      ringCount: 2,
      sparklesPerCell: 2,
      hudClass: 'combo-tier-4',
    };
  }
  if (streak >= 3) {
    return {
      tier: 2,
      phaseName: 'Alev Modu',
      phaseTag: 'SERİ 2 • ALEV MODU',
      prevThreshold: 3,
      nextThreshold: 6,
      primary: FEVER_PHASE_TOKENS.phase2.primary,
      secondary: FEVER_PHASE_TOKENS.phase2.secondary,
      sparkleColors: ['#fef9c3', '#fbbf24', '#fb923c'],
      rayCount: 8,
      ringCount: 2,
      sparklesPerCell: 2,
      hudClass: 'combo-tier-3',
    };
  }
  return {
    tier: 1,
    phaseName: 'Kombo Aktif',
    phaseTag: 'SERİ 1',
    prevThreshold: 0,
    nextThreshold: 3,
    primary: FEVER_PHASE_TOKENS.phase1.primary,
    secondary: FEVER_PHASE_TOKENS.phase1.secondary,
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
      fillTop: '#fef08a',
      fillBottom: '#fb923c',
      badgeBg: '#7c2d12',
    };
  }
  if (intensity >= 4) {
    return {
      headline: 'MUHTEŞEM!',
      fillTop: '#a7f3d0',
      fillBottom: '#34d399',
      badgeBg: '#064e3b',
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

/**
 * GATE 1 Theme Scope Decision (3 -> 3B): Focused Signature Showcase.
 * 8 high-craft painted .jpg themes form the primary storefront showcase.
 * 3 remaining painted .jpg themes sit in seasonal reserve.
 * 7 primitive .svg themes are retired and mapped cleanly to signature equivalents.
 */
export const CURATED_THEME_IDS = [
  'classic-arena',
  'crafted-wood',
  'candy-kingdom',
  'emerald-palace',
  'ocean-reef',
  'glacier-peak',
  'sky-citadel',
  'golden-empire',
] as const;

export type CuratedThemeId = (typeof CURATED_THEME_IDS)[number];

export const RESERVE_PAINTED_THEME_IDS = [
  'volcanic-core',
  'desert-mirage',
  'cyber-tokyo',
] as const;

export type ReservePaintedThemeId = (typeof RESERVE_PAINTED_THEME_IDS)[number];

export const PREMIUM_FX_THEME_IDS = [
  'royal-observatory',
  'aurora-forge',
  'crimson-citadel',
  'celestial-harbor',
  'jade-dynasty',
] as const;

export type PremiumFxThemeId = (typeof PREMIUM_FX_THEME_IDS)[number];

export const RETIRED_SVG_THEME_IDS = [
  'sakura-shrine',
  'bamboo-zen',
  'pirate-cove',
  'pharaoh-tomb',
  'viking-fjord',
  'moonlit-witch',
  'galactic-core',
] as const;

export type RetiredSvgThemeId = (typeof RETIRED_SVG_THEME_IDS)[number];

export const THEME_MIGRATION_MAP: Record<RetiredSvgThemeId, CuratedThemeId> = {
  'sakura-shrine': 'candy-kingdom',
  'bamboo-zen': 'emerald-palace',
  'pirate-cove': 'ocean-reef',
  'pharaoh-tomb': 'golden-empire',
  'viking-fjord': 'glacier-peak',
  'moonlit-witch': 'sky-citadel',
  'galactic-core': 'sky-citadel',
};

export function resolveCuratedThemeId(themeId: string): string {
  if (themeId in THEME_MIGRATION_MAP) {
    return THEME_MIGRATION_MAP[themeId as RetiredSvgThemeId];
  }
  return themeId;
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
    impactColor: '#fbbf24',
    impactSquash: 0.16,
    impactFrames: 14,
    explosionMotif: 'star4',
    explosionColors: ['#fef08a', '#bae6fd', '#fde047'],
    explosionGravity: -0.02,
    ringColor: '#fde047',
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
    impactColor: '#fb7185',
    impactSquash: 0.18,
    impactFrames: 15,
    explosionMotif: 'petal',
    explosionColors: ['#fecdd3', '#fb7185', '#fda4af'],
    explosionGravity: 0.03,
    ringColor: '#fda4af',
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
    impactColor: '#fb7185',
    impactSquash: 0.24,
    impactFrames: 16,
    explosionMotif: 'sprinkle',
    explosionColors: ['#fb7185', '#38bdf8', '#fde047', '#4ade80'],
    explosionGravity: 0.12,
    ringColor: '#fda4af',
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
    impactColor: '#fbbf24',
    impactSquash: 0.18,
    impactFrames: 14,
    explosionMotif: 'bubble',
    explosionColors: ['#fef08a', '#34d399', '#7dd3fc'],
    explosionGravity: -0.05,
    ringColor: '#fbbf24',
    ringStyle: 'circle',
  },
  'galactic-core': {
    impactStyle: 'cyber_pulse',
    impactColor: '#818cf8',
    impactSquash: 0.13,
    impactFrames: 11,
    explosionMotif: 'star4',
    explosionColors: ['#c7d2fe', '#38bdf8', '#fef08a'],
    explosionGravity: -0.02,
    ringColor: '#818cf8',
    ringStyle: 'diamond',
  },
  'royal-observatory': {
    impactStyle: 'magic_chime',
    impactColor: '#fde047',
    impactSquash: 0.17,
    impactFrames: 13,
    explosionMotif: 'star4',
    explosionColors: ['#fde047', '#38bdf8', '#fef08a'],
    explosionGravity: -0.03,
    ringColor: '#fde047',
    ringStyle: 'diamond',
  },
  'aurora-forge': {
    impactStyle: 'ember_thump',
    impactColor: '#34d399',
    impactSquash: 0.16,
    impactFrames: 12,
    explosionMotif: 'diamond',
    explosionColors: ['#fb923c', '#34d399', '#fde047'],
    explosionGravity: 0.06,
    ringColor: '#34d399',
    ringStyle: 'circle',
  },
  'crimson-citadel': {
    impactStyle: 'ember_thump',
    impactColor: '#fb7185',
    impactSquash: 0.17,
    impactFrames: 12,
    explosionMotif: 'shard',
    explosionColors: ['#fb7185', '#fbbf24', '#fb923c'],
    explosionGravity: 0.07,
    ringColor: '#fb7185',
    ringStyle: 'diamond',
  },
  'celestial-harbor': {
    impactStyle: 'magic_chime',
    impactColor: '#7dd3fc',
    impactSquash: 0.15,
    impactFrames: 11,
    explosionMotif: 'star4',
    explosionColors: ['#7dd3fc', '#fde047', '#e0f2fe'],
    explosionGravity: 0.04,
    ringColor: '#7dd3fc',
    ringStyle: 'circle',
  },
  'jade-dynasty': {
    impactStyle: 'magic_chime',
    impactColor: '#34d399',
    impactSquash: 0.16,
    impactFrames: 12,
    explosionMotif: 'diamond',
    explosionColors: ['#34d399', '#fde047', '#2dd4bf'],
    explosionGravity: 0.05,
    ringColor: '#fde047',
    ringStyle: 'diamond',
  },
};

export function getThemeVfxProfile(themeId: string): ThemeVfxProfile {
  return THEME_VFX_PROFILES[themeId] ?? THEME_VFX_PROFILES['classic-arena'];
}

/**
 * Generates deterministic `--kc-*` CSS Custom Properties from the single source of truth.
 */
export function toCssTokenEntries(): ReadonlyArray<readonly [string, string]> {
  const entries: Array<readonly [string, string]> = [
    // Surfaces & Inks
    ['--kc-surface-slate-top', SURFACE_TOKENS.slateTop],
    ['--kc-surface-slate-bottom', SURFACE_TOKENS.slateBottom],
    ['--kc-surface-slate-inset', SURFACE_TOKENS.slateInset],
    ['--kc-surface-slate-border', SURFACE_TOKENS.slateBorder],
    ['--kc-surface-slate-lip', SURFACE_TOKENS.slateLip],
    ['--kc-surface-cream-top', SURFACE_TOKENS.creamTop],
    ['--kc-surface-cream-bottom', SURFACE_TOKENS.creamBottom],
    ['--kc-surface-cream-inset', SURFACE_TOKENS.creamInset],
    ['--kc-surface-cream-border', SURFACE_TOKENS.creamBorder],
    ['--kc-surface-cream-lip', SURFACE_TOKENS.creamLip],
    ['--kc-ink-dark', SURFACE_TOKENS.inkDark],
    ['--kc-ink-mid', SURFACE_TOKENS.inkMid],
    ['--kc-ink-soft', SURFACE_TOKENS.inkSoft],
    ['--kc-ink-on-dark', SURFACE_TOKENS.inkOnDark],
    ['--kc-ink-muted-on-dark', SURFACE_TOKENS.inkMutedOnDark],
    ['--kc-royal-top', SURFACE_TOKENS.royalTop],
    ['--kc-royal-mid', SURFACE_TOKENS.royalMid],
    ['--kc-royal-bottom', SURFACE_TOKENS.royalBottom],
    ['--kc-royal-deep', SURFACE_TOKENS.royalDeep],
    ['--kc-gold-top', SURFACE_TOKENS.goldTop],
    ['--kc-gold-bottom', SURFACE_TOKENS.goldBottom],
    ['--kc-gold-lip', SURFACE_TOKENS.goldLip],
    ['--kc-emerald-top', SURFACE_TOKENS.emeraldTop],
    ['--kc-emerald-bottom', SURFACE_TOKENS.emeraldBottom],
    ['--kc-emerald-lip', SURFACE_TOKENS.emeraldLip],
    ['--kc-coral-top', SURFACE_TOKENS.coralTop],
    ['--kc-coral-bottom', SURFACE_TOKENS.coralBottom],
    ['--kc-coral-lip', SURFACE_TOKENS.coralLip],
    ['--kc-blue-top', SURFACE_TOKENS.blueTop],
    ['--kc-blue-bottom', SURFACE_TOKENS.blueBottom],
    ['--kc-blue-lip', SURFACE_TOKENS.blueLip],
    ['--kc-scrim-backdrop', SURFACE_TOKENS.scrimBackdrop],
    ['--kc-scrim-top', SURFACE_TOKENS.scrimTop],
    ['--kc-scrim-bottom', SURFACE_TOKENS.scrimBottom],

    // Board Grid
    ['--kc-board-bezel-top', BOARD_GRID_TOKENS.bezelTop],
    ['--kc-board-bezel-bottom', BOARD_GRID_TOKENS.bezelBottom],
    ['--kc-board-bezel-border', BOARD_GRID_TOKENS.bezelBorder],
    ['--kc-board-bezel-highlight', BOARD_GRID_TOKENS.bezelHighlight],
    ['--kc-board-recess', BOARD_GRID_TOKENS.recessBg],
    ['--kc-cell-empty', BOARD_GRID_TOKENS.cellEmpty],
    ['--kc-cell-empty-inner', BOARD_GRID_TOKENS.cellEmptyInner],
    ['--kc-cell-inner-shadow', BOARD_GRID_TOKENS.cellInnerShadow],
    ['--kc-quadrant-divider', BOARD_GRID_TOKENS.quadrantDivider],
    ['--kc-preview-valid-fill', BOARD_GRID_TOKENS.validPreviewFill],
    ['--kc-preview-valid-stroke', BOARD_GRID_TOKENS.validPreviewStroke],
    ['--kc-preview-invalid-fill', BOARD_GRID_TOKENS.invalidTint],
    ['--kc-preview-invalid-stroke', BOARD_GRID_TOKENS.invalidStroke],
    ['--kc-preclear-glow', BOARD_GRID_TOKENS.preClearGlow],
    ['--kc-preclear-stroke', BOARD_GRID_TOKENS.preClearStroke],

    // Shadows & Elevation
    ['--kc-shadow-outline', SHADOW_TOKENS.navyOutline],
    ['--kc-shadow-block-stroke', SHADOW_TOKENS.blockStroke],
    ['--kc-shadow-block-cast', SHADOW_TOKENS.blockCastShadow],
    ['--kc-shadow-board-drop', SHADOW_TOKENS.boardDropShadow],
    ['--kc-shadow-popup-stroke', SHADOW_TOKENS.popupStroke],
    ['--kc-shadow-card-resting', ELEVATION_SHADOW_TOKENS.cardResting],
    ['--kc-shadow-card-raised', ELEVATION_SHADOW_TOKENS.cardRaised],
    ['--kc-shadow-panel-modal', ELEVATION_SHADOW_TOKENS.panelModal],
    ['--kc-shadow-board-frame', ELEVATION_SHADOW_TOKENS.boardFrame],
    ['--kc-shadow-btn-gold', ELEVATION_SHADOW_TOKENS.buttonGold],
    ['--kc-shadow-btn-royal', ELEVATION_SHADOW_TOKENS.buttonRoyal],
    ['--kc-shadow-btn-emerald', ELEVATION_SHADOW_TOKENS.buttonEmerald],
    ['--kc-shadow-btn-coral', ELEVATION_SHADOW_TOKENS.buttonCoral],
    ['--kc-shadow-btn-pressed', ELEVATION_SHADOW_TOKENS.buttonPressed],
    ['--kc-text-stroke-shadow', ELEVATION_SHADOW_TOKENS.textStrokeShadow],

    // Fever Gold/Amber tokens
    ['--kc-fever-1-primary', FEVER_PHASE_TOKENS.phase1.primary],
    ['--kc-fever-1-secondary', FEVER_PHASE_TOKENS.phase1.secondary],
    ['--kc-fever-2-primary', FEVER_PHASE_TOKENS.phase2.primary],
    ['--kc-fever-2-secondary', FEVER_PHASE_TOKENS.phase2.secondary],
    ['--kc-fever-3-primary', FEVER_PHASE_TOKENS.phase3.primary],
    ['--kc-fever-3-secondary', FEVER_PHASE_TOKENS.phase3.secondary],
    ['--kc-fever-4-primary', FEVER_PHASE_TOKENS.phase4.primary],
    ['--kc-fever-4-secondary', FEVER_PHASE_TOKENS.phase4.secondary],
    ['--kc-fever-5-primary', FEVER_PHASE_TOKENS.phase5.primary],
    ['--kc-fever-5-secondary', FEVER_PHASE_TOKENS.phase5.secondary],

    // Typography
    ['--kc-font-display', TYPOGRAPHY_TOKENS.displayFont],
    ['--kc-font-body', TYPOGRAPHY_TOKENS.bodyFont],

    // Spacing & Touch Targets
    ['--kc-space-4', `${SPACING_TOKENS.s4}px`],
    ['--kc-space-8', `${SPACING_TOKENS.s8}px`],
    ['--kc-space-12', `${SPACING_TOKENS.s12}px`],
    ['--kc-space-16', `${SPACING_TOKENS.s16}px`],
    ['--kc-space-20', `${SPACING_TOKENS.s20}px`],
    ['--kc-space-24', `${SPACING_TOKENS.s24}px`],
    ['--kc-space-32', `${SPACING_TOKENS.s32}px`],
    ['--kc-space-40', `${SPACING_TOKENS.s40}px`],
    ['--kc-touch-min', `${SPACING_TOKENS.touchMin}px`],
    ['--kc-touch-preferred', `${SPACING_TOKENS.touchPreferred}px`],
    ['--kc-viewport-max-width', `${SPACING_TOKENS.viewportMaxWidth}px`],

    // Radii
    ['--kc-radius-cell', `${RADIUS_TOKENS.cell}px`],
    ['--kc-radius-chip', `${RADIUS_TOKENS.chip}px`],
    ['--kc-radius-button', `${RADIUS_TOKENS.button}px`],
    ['--kc-radius-card', `${RADIUS_TOKENS.card}px`],
    ['--kc-radius-board', `${RADIUS_TOKENS.board}px`],
    ['--kc-radius-panel', `${RADIUS_TOKENS.panel}px`],
    ['--kc-radius-pill', `${RADIUS_TOKENS.pill}px`],

    // Iconography
    ['--kc-icon-xs', `${ICON_TOKENS.sizes.xs}px`],
    ['--kc-icon-sm', `${ICON_TOKENS.sizes.sm}px`],
    ['--kc-icon-md', `${ICON_TOKENS.sizes.md}px`],
    ['--kc-icon-lg', `${ICON_TOKENS.sizes.lg}px`],
    ['--kc-icon-hero', `${ICON_TOKENS.sizes.hero}px`],
    ['--kc-icon-outline', ICON_TOKENS.outlineColor],
  ];

  // Type Scale
  for (const [key, spec] of Object.entries(TYPOGRAPHY_TOKENS.scale)) {
    entries.push([`--kc-text-${key}-size`, `${spec.sizePx}px`]);
    entries.push([`--kc-text-${key}-lh`, String(spec.lineHeight)]);
    entries.push([`--kc-text-${key}-weight`, String(spec.weight)]);
  }

  // Block Palette (7 colors x 4 tones)
  for (const block of BLOCK_PALETTE_TOKENS) {
    entries.push([`--kc-block-${block.id}-surface`, block.surface]);
    entries.push([`--kc-block-${block.id}-highlight`, block.topHighlight]);
    entries.push([`--kc-block-${block.id}-shadow`, block.bottomShadow]);
    entries.push([`--kc-block-${block.id}-glow`, block.clearGlow]);
  }

  // Event-driven Animation Tokens
  for (const [key, spec] of Object.entries(ANIMATION_TOKENS)) {
    const kebab = key.replace(/[A-Z]/g, (m) => `-${m.toLowerCase()}`);
    entries.push([`--kc-anim-${kebab}-duration`, `${spec.durationMs}ms`]);
    entries.push([`--kc-anim-${kebab}-easing`, spec.easing]);
  }

  return entries;
}

/**
 * Injects all `--kc-*` CSS custom properties into `:root` (or the provided element).
 * Must be invoked once during app bootstrap (`src/main.tsx`).
 */
export function applyDesignTokensToRoot(target?: HTMLElement): void {
  const rootEl =
    target ?? (typeof document !== 'undefined' ? document.documentElement : undefined);
  if (!rootEl) return;

  for (const [name, value] of toCssTokenEntries()) {
    rootEl.style.setProperty(name, value);
  }
}
