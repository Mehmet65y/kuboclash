import { LeagueTier, MoveScoreBreakdown, VsRewardResult, VsRoomMode } from './types';

export const LEAGUE_TIERS: readonly LeagueTier[] = [
  { id: 'bronze', name: 'Bronz Ligi', minRating: 0, color: '#cd7f32', weeklyRewardTrophies: 20, badge: '🥉' },
  { id: 'silver', name: 'Gümüş Ligi', minRating: 300, color: '#cbd5e1', weeklyRewardTrophies: 45, badge: '🥈' },
  { id: 'gold', name: 'Altın Ligi', minRating: 700, color: '#facc15', weeklyRewardTrophies: 90, badge: '🥇' },
  { id: 'diamond', name: 'Elmas Ligi', minRating: 1200, color: '#38bdf8', weeklyRewardTrophies: 160, badge: '💎' },
  { id: 'master', name: 'Usta Ligi', minRating: 1800, color: '#34d399', weeklyRewardTrophies: 240, badge: '⚜️' },
  { id: 'grandmaster', name: 'Büyük Usta', minRating: 2500, color: '#fb7185', weeklyRewardTrophies: 330, badge: '🔥' },
  { id: 'legend', name: 'Efsane Ligi', minRating: 3300, color: '#f59e0b', weeklyRewardTrophies: 440, badge: '⚔️' },
  { id: 'emperor', name: 'İmparator Ligi', minRating: 4200, color: '#fef08a', weeklyRewardTrophies: 600, badge: '👑' },
];

/**
 * Tight anti-farm Classic mode trophy formula:
 * - Below 500 points: 0 trophies (must play a real round)
 * - 1 trophy per 400 points, capped at 25 trophies per run
 */
export function calculateClassicTrophies(score: number): number {
  if (score < 500) return 0;
  return Math.min(25, Math.floor(score / 400));
}

export function getLeagueForRating(rating: number): LeagueTier {
  let current = LEAGUE_TIERS[0];
  for (const tier of LEAGUE_TIERS) {
    if (rating >= tier.minRating) current = tier;
  }
  return current;
}

/**
 * Seasonal MMR Soft Reset (runs at the start of every new monthly VS Season):
 * Keeps progression fair so top players start higher than beginners,
 * while everyone competes fresh for Elmas, Usta, Büyük Usta, Efsane & İmparator each season.
 */
export function calculateSeasonSoftResetMmr(finalMmr: number): number {
  const mmr = Math.max(0, Math.floor(finalMmr));
  if (mmr < 300) {
    return Math.min(mmr, 150);
  }
  if (mmr < 700) {
    return 150 + Math.round((mmr - 300) * 0.4);
  }
  if (mmr < 1200) {
    return 310 + Math.round((mmr - 700) * 0.45);
  }
  if (mmr < 1800) {
    return 535 + Math.round((mmr - 1200) * 0.5);
  }
  if (mmr < 2500) {
    return 835 + Math.round((mmr - 1800) * 0.45);
  }
  if (mmr < 3300) {
    return 1150 + Math.round((mmr - 2500) * 0.35);
  }
  return 1430 + Math.min(470, Math.round((mmr - 3300) * 0.25));
}

/** Number of non-clearing setup moves tolerated before an active streak resets (Block Blast 3-move cycle). */
export const COMBO_GRACE_MOVES = 2;

/**
 * Progressive Block Blast-inspired multiplier curve with KuboClash balance:
 * - Early streaks (1–3) stay paced for 1v1 duels (1.0x -> 1.35x -> 1.78x)
 * - Sustained streaks accelerate cleanly toward a 12.0x ceiling to curb runaway Classic inflation.
 */
export function getStreakMultiplier(streak: number): number {
  const s = Math.max(0, Math.floor(streak));
  if (s <= 1) return 1;
  const raw = 1 + 0.35 * (s - 1) + 0.04 * (s - 1) * (s - 2);
  return Math.min(12, Number(raw.toFixed(2)));
}

export function calculateMoveScore(params: {
  placedCells: number;
  linesCleared: number;
  currentStreak: number;
  /** How many non-clearing setup placements have already occurred since the last line clear (0..COMBO_GRACE_MOVES) */
  streakGraceUsed?: number;
  bombCount: number;
  prismCount: number;
  allClear: boolean;
  isCrossClear?: boolean;
}): MoveScoreBreakdown {
  const basePlacement = params.placedCells * 10;
  const lines = params.linesCleared;
  const graceUsed = Math.max(0, Math.floor(params.streakGraceUsed ?? 0));

  if (lines === 0) {
    if (params.currentStreak > 0 && graceUsed < COMBO_GRACE_MOVES) {
      // Fever placement surge applies only while preserving an active streak inside grace window
      const feverBonus =
        params.currentStreak >= 6
          ? Math.round(basePlacement * Math.min(1.5, (params.currentStreak - 4) * 0.15))
          : 0;
      const placementPoints = basePlacement + feverBonus;
      return {
        total: placementPoints,
        placementPoints,
        linePoints: 0,
        crossBonus: 0,
        comboBonus: 0,
        specialBonus: 0,
        allClearBonus: 0,
        linesCleared: 0,
        newStreak: params.currentStreak,
        newGraceUsed: graceUsed + 1,
        streakBroken: false,
        streakMultiplier: getStreakMultiplier(params.currentStreak),
      };
    }

    return {
      total: basePlacement,
      placementPoints: basePlacement,
      linePoints: 0,
      crossBonus: 0,
      comboBonus: 0,
      specialBonus: 0,
      allClearBonus: 0,
      linesCleared: 0,
      newStreak: 0,
      newGraceUsed: 0,
      streakBroken: params.currentStreak >= 2,
      streakMultiplier: 1,
    };
  }

  // Clearing 3+ lines or simultaneous row+col gives extra momentum toward high phases
  const streakGain = lines >= 3 || (lines >= 2 && params.isCrossClear) ? 2 : 1;
  const newStreak = params.currentStreak + streakGain;
  const streakMultiplier = getStreakMultiplier(newStreak);
  // Quadratic multi-line scaling: 100 -> 400 -> 900 -> 1600 -> 2500
  const baseLinePoints = 100 * lines * lines;
  const crossBonus = params.isCrossClear ? 120 : 0;
  const combinedClearBase = baseLinePoints + crossBonus;
  const totalWithStreak = Math.round(combinedClearBase * streakMultiplier);
  const comboBonus = totalWithStreak - combinedClearBase;

  const specialBase = params.bombCount * 140 + params.prismCount * 110;
  const specialBonus =
    newStreak >= 2 ? Math.round(specialBase * (1 + (streakMultiplier - 1) * 0.45)) : specialBase;
  const allClearBonus = params.allClear ? Math.round(600 * Math.max(1, streakMultiplier * 0.7)) : 0;

  return {
    total: basePlacement + combinedClearBase + comboBonus + specialBonus + allClearBonus,
    placementPoints: basePlacement,
    linePoints: baseLinePoints,
    crossBonus,
    comboBonus,
    specialBonus,
    allClearBonus,
    linesCleared: lines,
    newStreak,
    newGraceUsed: 0,
    streakBroken: false,
    streakMultiplier,
  };
}

/**
 * Scales speed multiplier cleanly between 1.0x and the selected VS arena's maxSpeedMultiplier
 * (1.8x for 1.000 pts, 2.2x for 1.500 pts, 2.6x for 2.500 pts, 3.0x for 4.000 pts)
 * plus optional challengeBonusMultiplier (1.25x when challenging higher MMR opponents).
 */
export function calculateVsReward(params: {
  won: boolean;
  draw: boolean;
  playerScore: number;
  targetScore: number;
  remainingSeconds: number;
  totalSeconds: number;
  baseWinTrophies?: number;
  maxConsolationTrophies?: number;
  maxSpeedMultiplier?: number;
  challengeBonusMultiplier?: number;
  mmrWinBase?: number;
  mmrLoss?: number;
  /** Player's current MMR before this match (used for league difficulty & demotion cushion) */
  currentRating?: number;
  /** Consecutive VS losses before this match (softens tilt streaks while still allowing demotion) */
  lossStreak?: number;
  /** Private friend rooms pay reduced trophies (0.4x) and 0 MMR to prevent win-trading */
  isPrivateRoom?: boolean;
  /** Competitive scope: 'ranked' grants full MMR+Trophies; 'public_room' grants 0.5x Trophies (0 MMR); 'private_room' grants 0.4x Trophies (0 MMR) */
  roomMode?: VsRoomMode;
}): VsRewardResult {
  const effectiveRoomMode: VsRoomMode =
    params.roomMode ?? (params.isPrivateRoom ? 'private_room' : 'ranked');
  const isRoomMatch = effectiveRoomMode !== 'ranked';
  const roomScale =
    effectiveRoomMode === 'private_room' ? 0.4 : effectiveRoomMode === 'public_room' ? 0.5 : 1.0;
  const roomPrefix =
    effectiveRoomMode === 'private_room'
      ? 'Özel Oda'
      : effectiveRoomMode === 'public_room'
        ? 'Açık Oda'
        : null;

  const baseWin = params.baseWinTrophies ?? 10;
  const maxConsolation = params.maxConsolationTrophies ?? 4;
  const maxMult = params.maxSpeedMultiplier ?? 2.2;
  const challengeMult = isRoomMatch ? 1.0 : (params.challengeBonusMultiplier ?? 1.0);
  const mmrWinBase = params.mmrWinBase ?? 18;
  const mmrLoss = params.mmrLoss ?? -15;
  const currentRating = Math.max(0, Math.floor(params.currentRating ?? 150));
  const lossStreak = Math.max(0, Math.floor(params.lossStreak ?? 0));

  if (params.draw) {
    const drawTrophies = Math.max(2, Math.round(baseWin * 0.45 * roomScale));
    return {
      trophies: drawTrophies,
      multiplier: 1.0,
      label: roomPrefix ? `${roomPrefix} • Berabere` : 'Berabere',
      mmrDelta: isRoomMatch ? 0 : 4,
      won: false,
      draw: true,
    };
  }

  if (params.won) {
    const ratio = params.totalSeconds > 0 ? Math.max(0, params.remainingSeconds) / params.totalSeconds : 0;
    const span = Math.max(0, maxMult - 1.0);
    let speedMult = 1.0;
    let label = 'Zafer';
    let mmrBonus = 0;

    if (ratio >= 0.6) {
      speedMult = Number(maxMult.toFixed(2));
      label = 'Yıldırım Zafer';
      mmrBonus = 9;
    } else if (ratio >= 0.4) {
      speedMult = Number((1.0 + span * 0.6).toFixed(2));
      label = 'Hızlı Zafer';
      mmrBonus = 5;
    } else if (ratio >= 0.2) {
      speedMult = Number((1.0 + span * 0.3).toFixed(2));
      label = 'Seri Zafer';
      mmrBonus = 2;
    }

    // Slightly harder MMR climb in higher leagues so Usta, Büyük Usta, Efsane & İmparator stay prestigious
    const leagueClimbScale =
      currentRating >= 3300
        ? 0.68
        : currentRating >= 2500
          ? 0.74
          : currentRating >= 1800
            ? 0.8
            : currentRating >= 1200
              ? 0.86
              : currentRating >= 700
                ? 0.92
                : 1.0;

    const combinedMult = Number((speedMult * challengeMult).toFixed(2));
    const rawMmrGain = (mmrWinBase + mmrBonus) * (challengeMult > 1 ? 1.15 : 1.0) * leagueClimbScale;

    return {
      trophies: Math.max(1, Math.round(baseWin * combinedMult * roomScale)),
      multiplier: combinedMult,
      label: roomPrefix ? `${roomPrefix} • ${label}` : label,
      mmrDelta: isRoomMatch ? 0 : Math.max(8, Math.round(rawMmrGain)),
      won: true,
      draw: false,
    };
  }

  // Loser earns consolation trophies proportional to achieved score, requiring >=25% progress (anti-AFK)
  const scoreRatio = params.targetScore > 0 ? Math.min(1, Math.max(0, params.playerScore / params.targetScore)) : 0;
  const consolation = scoreRatio < 0.25 ? 0 : Math.round(scoreRatio * maxConsolation * roomScale);

  // Retention-friendly balanced MMR loss:
  // 1) Consecutive losses soften drop (1st: 1.0x, 2nd: 0.80x, 3rd+: 0.65x) — can still demote, avoids tilt spiral
  // 2) Close match (>=75% of target score) softens loss by 20%
  // 3) 1-match league floor cushion: dropping from above floor stops cleanly at floor; losing AT floor demotes!
  let finalMmrDelta = 0;
  let lossLabel = roomPrefix ? `${roomPrefix} • Teselli` : 'Teselli Kupası';

  if (!isRoomMatch) {
    const streakScale = lossStreak >= 2 ? 0.65 : lossStreak === 1 ? 0.8 : 1.0;
    const effortScale = scoreRatio >= 0.75 ? 0.8 : 1.0;
    const rawLoss = -Math.max(5, Math.round(Math.abs(mmrLoss) * streakScale * effortScale));

    const currentLeague = getLeagueForRating(currentRating);
    const floor = currentLeague.minRating;

    if (floor > 0 && currentRating > floor && currentRating + rawLoss < floor) {
      // Stop right at the league floor for 1 warning match; next loss at the floor will demote
      finalMmrDelta = floor - currentRating;
      lossLabel = 'Lig Koruması';
    } else {
      finalMmrDelta = Math.max(-currentRating, rawLoss);
      if (lossStreak >= 1) {
        lossLabel = 'Hafifletilmiş Kayıp';
      }
    }
  }

  return {
    trophies: consolation,
    multiplier: 1.0,
    label: lossLabel,
    mmrDelta: finalMmrDelta,
    won: false,
    draw: false,
  };
}
