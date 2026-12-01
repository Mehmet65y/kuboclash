import { describe, expect, it } from 'vitest';
import {
  ANIMATION_TOKENS,
  BLOCK_PALETTE_TOKENS,
  getPraiseForClear,
  getStreakTierVisual,
  LIGHT_SOURCE,
  SHADOW_TOKENS,
  VFX_BUDGET_TOKENS,
} from '../tokens';

describe('Studio Design Tokens & Art Bible invariants', () => {
  it('defines 7 cohesive block colors with 4 tonal layers and unique colorblind micro-emblems', () => {
    expect(BLOCK_PALETTE_TOKENS.length).toBe(7);
    const emblems = new Set(BLOCK_PALETTE_TOKENS.map((t) => t.emblem));
    expect(emblems.size).toBe(7);

    for (const token of BLOCK_PALETTE_TOKENS) {
      expect(token.surface).toMatch(/^#[0-9a-f]{6}$/i);
      expect(token.topHighlight).toMatch(/^#[0-9a-f]{6}$/i);
      expect(token.bottomShadow).toMatch(/^#[0-9a-f]{6}$/i);
      expect(token.clearGlow).toMatch(/^#[0-9a-f]{6}$/i);
    }
  });

  it('uses unified top-left key light and palette-tinted navy shadows (zero pure black)', () => {
    expect(LIGHT_SOURCE.angleDeg).toBe(135);
    expect(LIGHT_SOURCE.vectorX).toBeLessThan(0);
    expect(LIGHT_SOURCE.vectorY).toBeLessThan(0);

    for (const shadowVal of Object.values(SHADOW_TOKENS)) {
      expect(shadowVal).not.toContain('0, 0, 0');
      expect(shadowVal.toLowerCase()).not.toBe('#000000');
    }
  });

  it('enforces 80-400ms animation durations, particle budget, and scaled praise callouts', () => {
    for (const spec of Object.values(ANIMATION_TOKENS)) {
      expect(spec.durationMs).toBeGreaterThanOrEqual(80);
      expect(spec.durationMs).toBeLessThanOrEqual(400);
    }
    expect(VFX_BUDGET_TOKENS.maxParticles).toBeLessThanOrEqual(140);

    expect(getPraiseForClear(1, 1, false).headline).toBe('HARİKA!');
    expect(getPraiseForClear(2, 1, false).headline).toBe('MÜKEMMEL!');
    expect(getPraiseForClear(3, 3, false).headline).toBe('EFSANE!');
    expect(getPraiseForClear(1, 1, true).headline).toBe('TAM TEMİZLİK!');

    // Escalating Fever Phases (1 -> 2 -> 3 -> 4 -> 5)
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
  });
});
