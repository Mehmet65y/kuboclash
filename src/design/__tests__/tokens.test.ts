import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  ANIMATION_TOKENS,
  applyDesignTokensToRoot,
  BLOCK_PALETTE_TOKENS,
  BOARD_GRID_TOKENS,
  CURATED_THEME_IDS,
  ELEVATION_SHADOW_TOKENS,
  FEVER_PHASE_TOKENS,
  getPraiseForClear,
  getStreakTierVisual,
  ICON_TOKENS,
  LIGHT_SOURCE,
  RADIUS_TOKENS,
  RESERVE_PAINTED_THEME_IDS,
  resolveCuratedThemeId,
  RETIRED_SVG_THEME_IDS,
  SHADOW_TOKENS,
  SPACING_TOKENS,
  SURFACE_TOKENS,
  THEME_MIGRATION_MAP,
  toCssTokenEntries,
  TYPOGRAPHY_TOKENS,
  VFX_BUDGET_TOKENS,
} from '../tokens';

function hexLuminance(hex: string): number {
  const clean = hex.replace('#', '');
  const r = parseInt(clean.slice(0, 2), 16) / 255;
  const g = parseInt(clean.slice(2, 4), 16) / 255;
  const b = parseInt(clean.slice(4, 6), 16) / 255;
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function assertNoPureBlack(values: readonly string[]): void {
  for (const val of values) {
    const lower = val.toLowerCase();
    expect(lower).not.toContain('#000000');
    expect(lower).not.toMatch(/rgba?\(\s*0\s*,\s*0\s*,\s*0\b/);
  }
}

describe('Studio Design Tokens & Art Bible invariants (GATE 2)', () => {
  it('defines 7 cohesive block colors with 4 valid hex tones, luminance hierarchy, and unique micro-emblems', () => {
    expect(BLOCK_PALETTE_TOKENS.length).toBe(7);
    const emblems = new Set(BLOCK_PALETTE_TOKENS.map((t) => t.emblem));
    expect(emblems.size).toBe(7);

    for (const token of BLOCK_PALETTE_TOKENS) {
      expect(token.surface).toMatch(/^#[0-9a-f]{6}$/i);
      expect(token.topHighlight).toMatch(/^#[0-9a-f]{6}$/i);
      expect(token.bottomShadow).toMatch(/^#[0-9a-f]{6}$/i);
      expect(token.clearGlow).toMatch(/^#[0-9a-f]{6}$/i);

      // 135-deg bevel contrast: highlight > surface > bottomShadow
      expect(hexLuminance(token.topHighlight)).toBeGreaterThan(hexLuminance(token.surface));
      expect(hexLuminance(token.surface)).toBeGreaterThan(hexLuminance(token.bottomShadow));
    }
  });

  it('uses unified 135-deg top-left key light and palette-tinted navy shadows (zero pure black everywhere)', () => {
    expect(LIGHT_SOURCE.angleDeg).toBe(135);
    expect(LIGHT_SOURCE.vectorX).toBeLessThan(0);
    expect(LIGHT_SOURCE.vectorY).toBeLessThan(0);

    assertNoPureBlack(Object.values(SHADOW_TOKENS));
    assertNoPureBlack(Object.values(SURFACE_TOKENS));
    assertNoPureBlack(Object.values(BOARD_GRID_TOKENS));
    assertNoPureBlack(Object.values(ELEVATION_SHADOW_TOKENS));
    assertNoPureBlack(toCssTokenEntries().map(([, v]) => v));
  });

  it('enforces Baloo 2 + Nunito only (no Plus Jakarta Sans / 3rd font) and tabular-nums', () => {
    expect(TYPOGRAPHY_TOKENS.allowedFontFamilies).toEqual(['Baloo 2', 'Nunito']);
    expect(TYPOGRAPHY_TOKENS.displayFont).toContain('Baloo 2');
    expect(TYPOGRAPHY_TOKENS.displayFont).toContain('Nunito');
    expect(TYPOGRAPHY_TOKENS.bodyFont).toContain('Nunito');
    expect(TYPOGRAPHY_TOKENS.displayFont).not.toContain('Plus Jakarta Sans');
    expect(TYPOGRAPHY_TOKENS.bodyFont).not.toContain('Plus Jakarta Sans');
    expect(TYPOGRAPHY_TOKENS.numericVariant).toBe('tabular-nums');

    const html = readFileSync(resolve(process.cwd(), 'index.html'), 'utf8');
    expect(html).toContain('/fonts/baloo-2-latin-700-normal.woff2');
    expect(html).toContain('/fonts/nunito-latin-700-normal.woff2');
    expect(html).not.toContain('fonts.googleapis.com');
    expect(html).not.toContain('Plus+Jakarta+Sans');

    const shellCss = readFileSync(resolve(process.cwd(), 'src/styles/mobile/shell.css'), 'utf8');
    expect(shellCss).toContain("font-family: 'Baloo 2'");
    expect(shellCss).toContain("font-family: 'Nunito'");
    expect(shellCss).toContain('font-display: swap');
  });

  it('enforces 80-400ms animation durations, 4/8px spacing, >=44dp touch targets, and differentiated radii', () => {
    for (const spec of Object.values(ANIMATION_TOKENS)) {
      expect(spec.durationMs).toBeGreaterThanOrEqual(80);
      expect(spec.durationMs).toBeLessThanOrEqual(400);
    }

    expect(SPACING_TOKENS.s4 % 4).toBe(0);
    expect(SPACING_TOKENS.s8 % 8).toBe(0);
    expect(SPACING_TOKENS.s16 % 8).toBe(0);
    expect(SPACING_TOKENS.s24 % 8).toBe(0);
    expect(SPACING_TOKENS.s32 % 8).toBe(0);
    expect(SPACING_TOKENS.s40 % 8).toBe(0);
    expect(SPACING_TOKENS.touchMin).toBeGreaterThanOrEqual(44);
    expect(SPACING_TOKENS.touchPreferred).toBeGreaterThanOrEqual(48);

    const uniqueRadii = new Set(Object.values(RADIUS_TOKENS));
    expect(uniqueRadii.size).toBe(Object.keys(RADIUS_TOKENS).length);
    expect(ICON_TOKENS.policy).toBe('custom-3d-vector-only');
  });

  it('keeps Fever phases in Royal Gold / Warm Amber / Sapphire (zero purple/pink neon) and scales praise', () => {
    const bannedNeon = ['#a855f7', '#e879f9', '#f472b6', '#f5d0fe', '#c084fc'];
    const feverValues = Object.values(FEVER_PHASE_TOKENS).flatMap((p) => [p.primary, p.secondary, p.aura]);
    for (const v of feverValues) {
      for (const banned of bannedNeon) {
        expect(v.toLowerCase()).not.toContain(banned);
      }
    }

    expect(VFX_BUDGET_TOKENS.maxParticles).toBeLessThanOrEqual(140);
    expect(getPraiseForClear(1, 1, false).headline).toBe('HARİKA!');
    expect(getPraiseForClear(2, 1, false).headline).toBe('MÜKEMMEL!');
    expect(getPraiseForClear(3, 3, false).headline).toBe('EFSANE!');
    expect(getPraiseForClear(1, 1, true).headline).toBe('TAM TEMİZLİK!');

    const t1 = getStreakTierVisual(1);
    const t2 = getStreakTierVisual(3);
    const t3 = getStreakTierVisual(6);
    const t4 = getStreakTierVisual(10);
    const t5 = getStreakTierVisual(15);
    expect(t1.tier).toBe(1);
    expect(t2.tier).toBe(2);
    expect(t3.tier).toBe(3);
    expect(t4.tier).toBe(4);
    expect(t5.tier).toBe(5);
    expect(t2.rayCount).toBeGreaterThan(t1.rayCount);
    expect(t5.sparklesPerCell).toBeGreaterThan(t2.sparklesPerCell);
    expect(t5.ringCount).toBeGreaterThanOrEqual(3);
    expect(new Set([t2.hudClass, t3.hudClass, t5.hudClass]).size).toBe(3);

    for (const tier of [t1, t2, t3, t4, t5]) {
      for (const banned of bannedNeon) {
        expect(tier.primary.toLowerCase()).not.toBe(banned);
        expect(tier.secondary.toLowerCase()).not.toBe(banned);
        for (const sc of tier.sparkleColors) {
          expect(sc.toLowerCase()).not.toBe(banned);
        }
      }
    }
  });

  it('defines 3B curated 8-theme showcase and valid migration mapping for all 7 retired SVG themes', () => {
    expect(CURATED_THEME_IDS.length).toBe(8);
    expect(RESERVE_PAINTED_THEME_IDS.length).toBe(3);
    expect(RETIRED_SVG_THEME_IDS.length).toBe(7);

    const curatedSet = new Set<string>(CURATED_THEME_IDS);
    for (const svgId of RETIRED_SVG_THEME_IDS) {
      const target = THEME_MIGRATION_MAP[svgId];
      expect(curatedSet.has(target)).toBe(true);
      expect(resolveCuratedThemeId(svgId)).toBe(target);
    }
    expect(resolveCuratedThemeId('classic-arena')).toBe('classic-arena');
  });

  it('injects all --kc-* CSS custom properties cleanly and keeps stylePreview.css 100% token-driven', () => {
    const entries = toCssTokenEntries();
    expect(entries.length).toBeGreaterThan(70);
    for (const [name, value] of entries) {
      expect(name.startsWith('--kc-')).toBe(true);
      expect(value.length).toBeGreaterThan(0);
    }

    const applied = new Map<string, string>();
    const fakeRoot = {
      style: {
        setProperty: (k: string, v: string) => {
          applied.set(k, v);
        },
      },
    } as unknown as HTMLElement;

    applyDesignTokensToRoot(fakeRoot);
    expect(applied.size).toBe(entries.length);
    expect(applied.get('--kc-font-body')).toContain('Nunito');

    const previewCss = readFileSync(resolve(process.cwd(), 'src/design/stylePreview.css'), 'utf8');
    expect(previewCss).not.toMatch(/#[0-9a-f]{3,8}\b/i);
    expect(previewCss.toLowerCase()).not.toContain('backdrop-filter');
    expect(previewCss.toLowerCase()).not.toContain('rgba(0');
  });
});
