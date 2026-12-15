import { describe, expect, it } from 'vitest';
import { createDefaultProfile } from '../economy';
import {
  ADVENTURE_LEVELS,
  ADVENTURE_WORLDS,
  calculateAdventureStars,
  claimAdventureStarChest,
  getAdventureLevel,
  getTotalAdventureStars,
} from '../levels';

describe('20-Level Adventure Worlds, Move Limits & 3-Star Chest System', () => {
  it('defines 20 contiguous levels across 3 themed worlds with valid 8x8 initial grids and ascending star targets', () => {
    expect(ADVENTURE_WORLDS.length).toBe(3);
    expect(ADVENTURE_LEVELS.length).toBe(20);

    ADVENTURE_LEVELS.forEach((lvl, idx) => {
      expect(lvl.id).toBe(idx + 1);
      expect(lvl.twoStarScore).toBeGreaterThan(lvl.targetScore);
      expect(lvl.threeStarScore).toBeGreaterThan(lvl.twoStarScore);
      const grid = lvl.buildInitialGrid();
      expect(grid.length).toBe(8);
      expect(grid.every((row) => row.length === 8)).toBe(true);
    });

    const moveLimitedCount = ADVENTURE_LEVELS.filter((l) => typeof l.maxMoves === 'number').length;
    expect(moveLimitedCount).toBeGreaterThanOrEqual(6);

    const lvl20 = getAdventureLevel(20);
    expect(lvl20.maxMoves).toBe(36);
    expect(lvl20.targetScore).toBe(2600);
    expect(lvl20.targetIceBreak).toBe(8);
  });

  it('calculates 1-3 stars accurately and unlocks milestone star chests', () => {
    const lvl5 = getAdventureLevel(5);
    expect(calculateAdventureStars(lvl5, lvl5.targetScore, 22)).toBe(1);
    expect(calculateAdventureStars(lvl5, lvl5.twoStarScore, 21)).toBe(2);
    expect(calculateAdventureStars(lvl5, lvl5.threeStarScore, 20)).toBe(3);

    let profile = createDefaultProfile();
    profile = {
      ...profile,
      completedLevels: [1, 2, 3, 4],
      adventureStars: { 1: 3, 2: 3, 3: 3, 4: 3 },
    };
    expect(getTotalAdventureStars(profile)).toBe(12);

    const chest12 = claimAdventureStarChest(profile, 12);
    expect(chest12?.chest.rewardTrophies).toBe(40);
    profile = chest12!.nextProfile;
    expect(claimAdventureStarChest(profile, 12)).toBeNull();
    expect(claimAdventureStarChest(profile, 25)).toBeNull();
  });
});
