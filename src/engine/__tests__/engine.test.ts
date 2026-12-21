import { describe, expect, it } from 'vitest';
import {
  applyAbilityBomb,
  applyRoyalShockRevive,
  canAnyPieceFit,
  canPlacePiece,
  createEmptyGrid,
  decodeMiniBoard,
  encodeMiniBoard,
  placePieceAndResolve,
} from '../board';
import { buildPiece, canTrayWaveBeSolved, generateTray, rotatePiece90, SHAPE_CATALOG } from '../pieces';
import { fitPieceCellSize } from '../../render/PieceMini';
import { createRng } from '../rng';
import {
  calculateClassicTrophies,
  calculateMoveScore,
  calculateSeasonSoftResetMmr,
  calculateVsReward,
  getLeagueForRating,
  getStreakMultiplier,
} from '../scoring';
import { evaluateAchievements } from '../../systems/achievements';
import { createDefaultProfile, settleVsSeason, settleWeeklyPeriod } from '../../systems/economy';
import { matchOpponentForRating, VsBotRunner } from '../../systems/vsBot';
import { getVsTierById } from '../../systems/vsModes';

describe('KuboClash core engine', () => {
  it('generates identical 1v1 VS piece sequences for the same shared seed', () => {
    const g1 = createEmptyGrid();
    const g2 = createEmptyGrid();
    const rng1 = createRng(987654);
    const rng2 = createRng(987654);

    const tray1 = generateTray(g1, rng1, { strictSeeded: true });
    const tray2 = generateTray(g2, rng2, { strictSeeded: true });

    expect(tray1.map((p) => p.shapeId)).toEqual(tray2.map((p) => p.shapeId));
    expect(tray1.map((p) => p.colorIndex)).toEqual(tray2.map((p) => p.colorIndex));
  });

  it('guarantees fair solvable trays in Classic mode on crowded boards', () => {
    const grid = createEmptyGrid();
    // Fill almost entire board leaving a 2x2 pocket at (0,0)-(1,1)
    for (let r = 0; r < 8; r++) {
      for (let c = 0; c < 8; c++) {
        if (r < 2 && c < 2) continue;
        grid[r][c] = { filled: true, colorIndex: 1, special: 'none' };
      }
    }
    const rng = createRng(42);
    const tray = generateTray(grid, rng, { strictSeeded: false });
    expect(canAnyPieceFit(grid, tray)).toBe(true);
  });

  it('rotates L-piece 90 degrees cleanly and preserves special cell', () => {
    const lDef = SHAPE_CATALOG.find((s) => s.id === 'l4_a')!;
    const piece = buildPiece(lDef, 2, { cellIdx: 0, type: 'bomb' });
    const rotated = rotatePiece90(piece);

    expect(rotated.width).toBe(piece.height);
    expect(rotated.height).toBe(piece.width);
    expect(rotated.cells.some((c) => c.special === 'bomb')).toBe(true);
  });

  it('clears simultaneous row + column and triggers bomb 3x3 + ice thaw', () => {
    const grid = createEmptyGrid();
    // Fill row 0 cols 0..6 (with col 2 as ice, col 4 as bomb)
    for (let c = 0; c < 7; c++) {
      grid[0][c] = {
        filled: true,
        colorIndex: 0,
        special: c === 2 ? 'ice' : c === 4 ? 'bomb' : 'none',
        iceHp: c === 2 ? 2 : 1,
      };
    }
    // Put a block below the bomb at (1,4) so 3x3 explosion hits it
    grid[1][4] = { filled: true, colorIndex: 3, special: 'none' };

    const dotDef = SHAPE_CATALOG.find((s) => s.id === 'dot')!;
    const dot = buildPiece(dotDef, 0);
    expect(canPlacePiece(grid, dot, 0, 7)).toBe(true);

    const res = placePieceAndResolve(grid, dot, 0, 7, createRng(1));
    expect(res.clearedRows).toEqual([0]);
    expect(res.bombExplosions).toEqual([{ r: 0, c: 4 }]);
    expect(res.iceBroken).toBe(1);
    // Ice cell thawed to normal filled block (iceHp=1)
    expect(res.nextGrid[0][2].filled).toBe(true);
    expect(res.nextGrid[0][2].special).toBe('none');
    // Neighbor below bomb was destroyed by 3x3 blast
    expect(res.nextGrid[1][4].filled).toBe(false);
  });

  it('applies 3x3 ability bomb cleanly including ice and gold_cup cells', () => {
    const grid = createEmptyGrid();
    grid[3][3] = { filled: true, colorIndex: 1, special: 'ice', iceHp: 2 };
    grid[4][4] = { filled: true, colorIndex: 2, special: 'gold_cup' };
    const res = applyAbilityBomb(grid, 3, 3);
    expect(res.clearedCoords.length).toBe(2);
    expect(res.iceBroken).toBe(1);
    expect(res.goldCubesCleared).toBe(1);
    expect(res.nextGrid[3][3].filled).toBe(false);
    expect(res.nextGrid[4][4].filled).toBe(false);
  });

  it('computes Block Blast combo grace, quadratic 1-4-9x line scaling, 12x streak ceiling, L=0 break guard, and Royal Shock Revive', () => {
    expect(getStreakMultiplier(1)).toBe(1);
    expect(getStreakMultiplier(2)).toBe(1.35);
    expect(getStreakMultiplier(3)).toBe(1.78);
    expect(getStreakMultiplier(6)).toBe(3.55);
    expect(getStreakMultiplier(10)).toBe(7.03);
    expect(getStreakMultiplier(15)).toBe(12);
    expect(getStreakMultiplier(30)).toBe(12);

    // 2-line cross clear from streak 1 gains +2 streak momentum -> streak 3 (1.78x)
    const crossScore = calculateMoveScore({
      placedCells: 3,
      linesCleared: 2,
      currentStreak: 1,
      bombCount: 1,
      prismCount: 0,
      allClear: true,
      isCrossClear: true,
    });
    expect(crossScore.newStreak).toBe(3);
    expect(crossScore.newGraceUsed).toBe(0);
    expect(crossScore.streakMultiplier).toBe(1.78);
    expect(crossScore.placementPoints).toBe(30);
    expect(crossScore.linePoints).toBe(400);
    expect(crossScore.crossBonus).toBe(120);
    expect(crossScore.comboBonus).toBe(406);
    expect(crossScore.specialBonus).toBe(189);
    expect(crossScore.allClearBonus).toBe(748);
    expect(crossScore.total).toBe(30 + 400 + 120 + 406 + 189 + 748);

    // Setup placements preserve active streak for 2 grace moves before resetting on the 3rd
    const grace1 = calculateMoveScore({
      placedCells: 4,
      linesCleared: 0,
      currentStreak: 4,
      streakGraceUsed: 0,
      bombCount: 0,
      prismCount: 0,
      allClear: false,
    });
    expect(grace1.newStreak).toBe(4);
    expect(grace1.newGraceUsed).toBe(1);
    expect(grace1.streakBroken).toBe(false);

    const grace3 = calculateMoveScore({
      placedCells: 4,
      linesCleared: 0,
      currentStreak: 4,
      streakGraceUsed: 2,
      bombCount: 0,
      prismCount: 0,
      allClear: false,
    });
    expect(grace3.newStreak).toBe(0);
    expect(grace3.newGraceUsed).toBe(0);
    expect(grace3.streakBroken).toBe(true);

    // Sustained 22-clear run exceeds 20k–30k+ with quadratic scaling
    let totalScore = 0;
    let streak = 0;
    for (let i = 0; i < 22; i++) {
      const m = calculateMoveScore({
        placedCells: 4,
        linesCleared: i % 4 === 0 ? 2 : 1,
        currentStreak: streak,
        streakGraceUsed: 0,
        bombCount: 0,
        prismCount: 0,
        allClear: false,
      });
      totalScore += m.total;
      streak = m.newStreak;
    }
    expect(totalScore).toBeGreaterThanOrEqual(25000);

    // Royal Shock Revive clears central 4x4 (rows 2..5, cols 2..5) while keeping outer rim
    const crowded = createEmptyGrid();
    for (let r = 0; r < 8; r++) {
      for (let c = 0; c < 8; c++) {
        crowded[r][c] = { filled: true, colorIndex: 2, special: 'none' };
      }
    }
    const reviveRes = applyRoyalShockRevive(crowded);
    expect(reviveRes.clearedCoords.length).toBe(16);
    expect(reviveRes.nextGrid[3][3].filled).toBe(false);
    expect(reviveRes.nextGrid[0][0].filled).toBe(true);
  });

  it('awards tier-scaled speed-multiplied trophies to VS winner and proportional trophies to loser', () => {
    const standardTier = getVsTierById('standard_1500');
    const legendTier = getVsTierById('legend_4000');

    const fastStandard = calculateVsReward({
      won: true,
      draw: false,
      playerScore: 1500,
      targetScore: standardTier.targetScore,
      remainingSeconds: 60,
      totalSeconds: standardTier.durationSeconds,
      baseWinTrophies: standardTier.baseWinTrophies,
      maxSpeedMultiplier: standardTier.maxSpeedMultiplier,
    });
    expect(fastStandard.multiplier).toBe(2.2);
    expect(fastStandard.trophies).toBe(Math.round(standardTier.baseWinTrophies * 2.2));

    const legendChallengeWin = calculateVsReward({
      won: true,
      draw: false,
      playerScore: 4000,
      targetScore: legendTier.targetScore,
      remainingSeconds: 100,
      totalSeconds: legendTier.durationSeconds,
      baseWinTrophies: legendTier.baseWinTrophies,
      maxSpeedMultiplier: legendTier.maxSpeedMultiplier,
      challengeBonusMultiplier: 1.25,
    });
    expect(legendChallengeWin.multiplier).toBe(3.75);
    expect(legendChallengeWin.trophies).toBe(Math.round(legendTier.baseWinTrophies * 3.75));

    const loser = calculateVsReward({
      won: false,
      draw: false,
      playerScore: 1200,
      targetScore: 1500,
      remainingSeconds: 10,
      totalSeconds: 90,
      maxConsolationTrophies: 4,
    });
    expect(loser.trophies).toBe(3);
    expect(loser.mmrDelta).toBeLessThan(0);

    // Private room anti-boost: reduced trophies (0.4x) and 0 MMR
    const privateWin = calculateVsReward({
      won: true,
      draw: false,
      playerScore: 1500,
      targetScore: standardTier.targetScore,
      remainingSeconds: 60,
      totalSeconds: standardTier.durationSeconds,
      baseWinTrophies: standardTier.baseWinTrophies,
      maxSpeedMultiplier: standardTier.maxSpeedMultiplier,
      isPrivateRoom: true,
    });
    expect(privateWin.mmrDelta).toBe(0);
    expect(privateWin.trophies).toBe(Math.round(fastStandard.trophies * 0.4));
    expect(privateWin.label.startsWith('Özel Oda')).toBe(true);

    // Public room Option A: ranked integrity (0 MMR) with 50% trophies
    const publicWin = calculateVsReward({
      won: true,
      draw: false,
      playerScore: 1500,
      targetScore: standardTier.targetScore,
      remainingSeconds: 60,
      totalSeconds: standardTier.durationSeconds,
      baseWinTrophies: standardTier.baseWinTrophies,
      maxSpeedMultiplier: standardTier.maxSpeedMultiplier,
      challengeBonusMultiplier: 1.25,
      roomMode: 'public_room',
    });
    expect(publicWin.mmrDelta).toBe(0);
    expect(publicWin.trophies).toBe(Math.round(standardTier.baseWinTrophies * 2.2 * 0.5));
    expect(publicWin.label.startsWith('Açık Oda')).toBe(true);

    const publicLoss = calculateVsReward({
      won: false,
      draw: false,
      playerScore: 1200,
      targetScore: 1500,
      remainingSeconds: 10,
      totalSeconds: 90,
      maxConsolationTrophies: 4,
      roomMode: 'public_room',
    });
    expect(publicLoss.mmrDelta).toBe(0);
    expect(publicLoss.trophies).toBe(2);

    // Anti-AFK consolation guard (< 25% of target earns 0 trophies)
    const afkLoser = calculateVsReward({
      won: false,
      draw: false,
      playerScore: 200,
      targetScore: 1500,
      remainingSeconds: 10,
      totalSeconds: 90,
      maxConsolationTrophies: 4,
    });
    expect(afkLoser.trophies).toBe(0);

    // Tight anti-farm Classic trophy formula
    expect(calculateClassicTrophies(450)).toBe(0);
    expect(calculateClassicTrophies(1200)).toBe(3);
    expect(calculateClassicTrophies(50000)).toBe(25);

    expect(getLeagueForRating(1350).id).toBe('diamond');
    expect(getLeagueForRating(1800).id).toBe('master');
    expect(getLeagueForRating(2500).id).toBe('grandmaster');
    expect(getLeagueForRating(3300).id).toBe('legend');
    expect(getLeagueForRating(4200).id).toBe('emperor');
  });

  it('unlocks Golden Empire theme on 1st weekly win and Double Emperor Crown on 2 consecutive weekly #1s', () => {
    let p = createDefaultProfile();
    p = settleWeeklyPeriod(p, true, 750);
    let eval1 = evaluateAchievements(p);
    expect(eval1.nextProfile.unlockedThemes).toContain('golden-empire');
    expect(eval1.nextProfile.unlockedCrowns).toContain('crown_weekly_champ');
    expect(eval1.nextProfile.unlockedCrowns).not.toContain('crown_double_emperor');

    // Second consecutive weekly #1!
    p = settleWeeklyPeriod(eval1.nextProfile, true, 750);
    let eval2 = evaluateAchievements(p);
    expect(eval2.nextProfile.consecutiveWeeklyFirsts).toBe(2);
    expect(eval2.nextProfile.unlockedCrowns).toContain('crown_double_emperor');
  });

  it('runs VS Bot smoothly on shared seed and accumulates score', () => {
    const bot = new VsBotRunner(12345);
    let lastScore = 0;
    for (let i = 0; i < 6; i++) {
      const res = bot.step();
      expect(res.stuck).toBe(false);
      expect(res.score).toBeGreaterThan(lastScore);
      lastScore = res.score;
    }
  });

  it('performs continuous monotone seasonal MMR soft-reset with zero threshold jumps and archives badges', () => {
    expect(calculateSeasonSoftResetMmr(120)).toBe(120);
    expect(calculateSeasonSoftResetMmr(500)).toBe(230);
    expect(calculateSeasonSoftResetMmr(1400)).toBe(635);
    expect(calculateSeasonSoftResetMmr(2400)).toBe(1105);

    for (let mmr = 0; mmr < 4500; mmr++) {
      const curr = calculateSeasonSoftResetMmr(mmr);
      const next = calculateSeasonSoftResetMmr(mmr + 1);
      expect(next).toBeGreaterThanOrEqual(curr);
      expect(next - curr).toBeLessThanOrEqual(1);
    }

    const p = {
      ...createDefaultProfile(),
      vsRating: 1450,
      peakVsRating: 1520,
      vsSeasonId: '2026-11',
      vsWins: 24,
      vsLosses: 8,
    };

    const { nextProfile, badge, trophyPayout } = settleVsSeason(p, '2026-12');
    expect(badge.leagueId).toBe('diamond');
    expect(badge.seasonLabel).toBe('Kasım 2026');
    expect(badge.finalMmr).toBe(1450);
    expect(trophyPayout).toBe(160);
    expect(nextProfile.vsSeasonId).toBe('2026-12');
    expect(nextProfile.vsRating).toBe(calculateSeasonSoftResetMmr(1450));
    expect(nextProfile.peakVsRating).toBe(1520);
    expect(nextProfile.vsWins).toBe(0);
    expect(nextProfile.pastSeasonBadges.length).toBe(1);
    expect(nextProfile.pastSeasonBadges[0].leagueId).toBe('diamond');
  });

  it('balances MMR gain/loss, softens consecutive losses, and applies 1-match league demotion cushion', () => {
    // Higher leagues slightly dampen win MMR gain
    const bronzeWin = calculateVsReward({
      won: true,
      draw: false,
      playerScore: 1500,
      targetScore: 1500,
      remainingSeconds: 30,
      totalSeconds: 90,
      mmrWinBase: 18,
      currentRating: 200,
    });
    const diamondWin = calculateVsReward({
      won: true,
      draw: false,
      playerScore: 1500,
      targetScore: 1500,
      remainingSeconds: 30,
      totalSeconds: 90,
      mmrWinBase: 18,
      currentRating: 1400,
    });
    expect(diamondWin.mmrDelta).toBeLessThan(bronzeWin.mmrDelta);

    // Consecutive losses soften MMR drop (lossStreak 0 -> 1 -> 2)
    const loss1 = calculateVsReward({
      won: false,
      draw: false,
      playerScore: 600,
      targetScore: 1500,
      remainingSeconds: 0,
      totalSeconds: 90,
      mmrLoss: -15,
      currentRating: 500,
      lossStreak: 0,
    });
    const loss3 = calculateVsReward({
      won: false,
      draw: false,
      playerScore: 600,
      targetScore: 1500,
      remainingSeconds: 0,
      totalSeconds: 90,
      mmrLoss: -15,
      currentRating: 500,
      lossStreak: 2,
    });
    expect(loss1.mmrDelta).toBe(-15);
    expect(Math.abs(loss3.mmrDelta)).toBeLessThan(Math.abs(loss1.mmrDelta));

    // Demotion cushion: 305 MMR (Silver, floor 300) stops at 300 on 1st loss; losing AT 300 demotes to Bronze!
    const cushioned = calculateVsReward({
      won: false,
      draw: false,
      playerScore: 600,
      targetScore: 1500,
      remainingSeconds: 0,
      totalSeconds: 90,
      mmrLoss: -15,
      currentRating: 305,
      lossStreak: 0,
    });
    expect(cushioned.mmrDelta).toBe(-5); // stops cleanly at 300
    expect(cushioned.label).toBe('Lig Koruması');

    const demoted = calculateVsReward({
      won: false,
      draw: false,
      playerScore: 600,
      targetScore: 1500,
      remainingSeconds: 0,
      totalSeconds: 90,
      mmrLoss: -15,
      currentRating: 300,
      lossStreak: 1,
    });
    expect(300 + demoted.mmrDelta).toBeLessThan(300); // actually demotes below 300!
  });

  it('scales preview block cellSize so 5-cell lines and 3x3 blocks stay inside tray & hold slots', () => {
    const h5Cell = fitPieceCellSize({ width: 5, height: 1 }, 68, 68, 19, 9);
    expect(h5Cell * 5).toBeLessThanOrEqual(68);
    expect(h5Cell).toBe(13);

    const v5Hold = fitPieceCellSize({ width: 1, height: 5 }, 48, 46, 14, 7);
    expect(v5Hold * 5).toBeLessThanOrEqual(46);
    expect(v5Hold).toBe(9);

    const sq2Tray = fitPieceCellSize({ width: 2, height: 2 }, 68, 68, 19, 9);
    expect(sq2Tray).toBe(19);
  });

  it('encodes and decodes 8x8 live VS mini-board snapshots cleanly in 64 chars', () => {
    const g = createEmptyGrid();
    g[0][0] = { filled: true, colorIndex: 2, special: 'none' };
    g[7][7] = { filled: true, colorIndex: 5, special: 'bomb' };

    const encoded = encodeMiniBoard(g);
    expect(encoded.length).toBe(64);
    expect(encoded[0]).toBe('2');
    expect(encoded[63]).toBe('5');
    expect(encoded[1]).toBe('.');

    const decoded = decodeMiniBoard(encoded);
    expect(decoded).not.toBeNull();
    expect(decoded?.[0][0].filled).toBe(true);
    expect(decoded?.[0][0].colorIndex).toBe(2);
    expect(decoded?.[7][7].filled).toBe(true);
    expect(decoded?.[7][7].colorIndex).toBe(5);
    expect(decoded?.[0][1].filled).toBe(false);
    expect(decodeMiniBoard('bad')).toBeNull();
  });

  it('spawns gold_cup special block when goldFeverActive is enabled and counts goldCubesCleared', () => {
    const g = createEmptyGrid();
    const rng = createRng(998877);
    const tray = generateTray(g, rng, { goldFeverActive: true });
    const hasGoldCup = tray.some((p) => p.cells.some((c) => c.special === 'gold_cup'));
    expect(hasGoldCup).toBe(true);

    // Fill row 0 cols 0..6 and place a 1x1 gold_cup block at (0,7)
    for (let c = 0; c < 7; c++) {
      g[0][c] = { filled: true, colorIndex: 1, special: 'none' };
    }
    const goldPiece = {
      id: 'gold-test',
      shapeId: 'dot',
      cells: [{ r: 0, c: 0, special: 'gold_cup' as const }],
      colorIndex: 2,
      width: 1,
      height: 1,
    };
    const resolved = placePieceAndResolve(g, goldPiece, 0, 7, rng);
    expect(resolved.clearedRows).toEqual([0]);
    expect(resolved.goldCubesCleared).toBe(1);
  });

  it('returns safely without mutating grid when placePieceAndResolve is called with invalid placement', () => {
    const g = createEmptyGrid();
    g[0][0] = { filled: true, colorIndex: 3, special: 'none' };
    const piece = {
      id: 'invalid-test',
      shapeId: 'dot',
      cells: [{ r: 0, c: 0 }],
      colorIndex: 1,
      width: 1,
      height: 1,
    };

    const overlapRes = placePieceAndResolve(g, piece, 0, 0);
    expect(overlapRes.placedCells).toBe(0);
    expect(overlapRes.nextGrid[0][0].colorIndex).toBe(3);

    const oobRes = placePieceAndResolve(g, piece, -1, 0);
    expect(oobRes.placedCells).toBe(0);
    expect(oobRes.nextGrid[0][0].filled).toBe(true);
  });

  it('maintains tray fairness across 150 randomized board states from 1/64 to 63/64 occupancy', () => {
    const rng = createRng(20260414);

    for (let i = 0; i < 150; i++) {
      const grid = createEmptyGrid();
      const targetFilled = 1 + (i % 63); // 1/64 .. 63/64 occupancy

      // Deterministic Fisher-Yates shuffle of all 64 board coordinates
      const coords: Array<[number, number]> = [];
      for (let r = 0; r < 8; r++) {
        for (let c = 0; c < 8; c++) {
          coords.push([r, c]);
        }
      }
      for (let idx = coords.length - 1; idx > 0; idx--) {
        const swapIdx = rng.nextInt(idx + 1);
        const tmp = coords[idx];
        coords[idx] = coords[swapIdx];
        coords[swapIdx] = tmp;
      }

      for (let k = 0; k < targetFilled; k++) {
        const [r, c] = coords[k];
        grid[r][c] = { filled: true, colorIndex: k % 7, special: 'none' };
      }

      const tray = generateTray(grid, rng, { strictSeeded: false, allowSpecials: true });
      expect(tray).toHaveLength(3);
      expect(canAnyPieceFit(grid, tray)).toBe(true);
      const largeCount = tray.filter((p) => p.cells.length >= 5).length;
      expect(largeCount).toBeLessThanOrEqual(1);
    }
  });

  it('prevents fever placement surge on streak-breaking L=0 moves, improves S3 wave solvability, and scales upper-tier VS bot pacing', () => {
    const breakMove = calculateMoveScore({
      placedCells: 4,
      linesCleared: 0,
      currentStreak: 10,
      streakGraceUsed: 2,
      bombCount: 0,
      prismCount: 0,
      allClear: false,
    });
    expect(breakMove.newStreak).toBe(0);
    expect(breakMove.streakBroken).toBe(true);
    expect(breakMove.placementPoints).toBe(40);
    expect(breakMove.total).toBe(40);

    // S_3 wave solvability: on moderate occupancy Classic boards, Slot 2 guard resolves waves cleanly
    const rng = createRng(77777);
    let solvedCount = 0;
    for (let i = 0; i < 40; i++) {
      const grid = createEmptyGrid();
      for (let r = 0; r < 8; r++) {
        for (let c = 0; c < 8; c++) {
          if ((r + c) % 3 === 0 && r < 6) {
            grid[r][c] = { filled: true, colorIndex: 1, special: 'none' };
          }
        }
      }
      const tray = generateTray(grid, rng, { strictSeeded: false });
      if (canTrayWaveBeSolved(grid, tray)) solvedCount += 1;
    }
    expect(solvedCount).toBeGreaterThanOrEqual(36);

    const masterBot = matchOpponentForRating(2100, { forcedRating: 2100 });
    const gmBot = matchOpponentForRating(2900, { forcedRating: 2900 });
    const legendBot = matchOpponentForRating(3600, { forcedRating: 3600 });
    expect(masterBot.moveIntervalMs).toBe(1320);
    expect(gmBot.moveIntervalMs).toBe(1150);
    expect(legendBot.moveIntervalMs).toBe(1000);
  });

  it('enforces occupancy >= 0.45 guard and keeps maxStates=800 S3 solver P99 within budget on dense boards (ADR-0001)', () => {
    const rng = createRng(20261221);
    const durations: number[] = [];

    for (let i = 0; i < 200; i++) {
      const grid = createEmptyGrid();
      const targetFilled = 29 + (i % 20); // 45.3%..75.0% occupancy
      const coords: Array<[number, number]> = [];
      for (let r = 0; r < 8; r++) {
        for (let c = 0; c < 8; c++) coords.push([r, c]);
      }
      for (let idx = coords.length - 1; idx > 0; idx--) {
        const swapIdx = rng.nextInt(idx + 1);
        const tmp = coords[idx];
        coords[idx] = coords[swapIdx];
        coords[swapIdx] = tmp;
      }
      for (let k = 0; k < targetFilled; k++) {
        const [r, c] = coords[k];
        grid[r][c] = { filled: true, colorIndex: k % 7, special: 'none' };
      }

      const t0 = performance.now();
      const tray = generateTray(grid, rng, { strictSeeded: false, allowSpecials: true });
      const elapsed = performance.now() - t0;
      durations.push(elapsed);

      // Slots 1-2 must never draw 5+ cell pieces when occupancy >= 0.45
      expect(tray[1].cells.length).toBeLessThanOrEqual(4);
      expect(tray[2].cells.length).toBeLessThanOrEqual(4);
    }

    durations.sort((a, b) => a - b);
    const p99 = durations[Math.floor(durations.length * 0.99)];
    expect(p99).toBeLessThanOrEqual(15); // Generous CI ceiling; real P99 is < 2ms
  });
});
