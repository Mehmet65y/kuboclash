import { AbilityType } from '../engine/types';
import { getTodayDayKey } from './dailyQuests';
import type { PlayerProfile } from './economy';

const TR_OFFSET_MS = 3 * 60 * 60 * 1000;

export interface DailyTournamentPendingReward {
  dayKey: string;
  rank: number;
  trophies: number;
  ability?: AbilityType;
  abilityCount?: number;
  abilityLabel?: string;
}

export interface DailyTournamentState {
  dayKey: string;
  bestDayScore: number;
  matchesPlayed: number;
  pendingReward: DailyTournamentPendingReward | null;
}

export interface DailyTableEntry {
  id: string;
  username: string;
  countryFlag: string;
  vsRating: number;
  score: number;
  isPlayer: boolean;
}

export interface DailyTablePrize {
  rank: number;
  trophies: number;
  ability?: AbilityType;
  abilityCount?: number;
  abilityLabel?: string;
}

// PROP-04: Rebalanced Daily Tournament prizes toward Day 240-280 Core F2P saturation
export const DAILY_TABLE_PRIZES: readonly DailyTablePrize[] = [
  { rank: 1, trophies: 55, ability: 'bomb', abilityCount: 1, abilityLabel: '+1 Bomba' },
  { rank: 2, trophies: 35, ability: 'reroll', abilityCount: 1, abilityLabel: '+1 Yenile' },
  { rank: 3, trophies: 25 },
  { rank: 4, trophies: 15 },
  { rank: 5, trophies: 10 },
];

const RIVAL_POOL = [
  { name: 'BoraKüp', flag: '🇹🇷' },
  { name: 'DenizBlast', flag: '🇹🇷' },
  { name: 'EkinSpark', flag: '🇹🇷' },
  { name: 'MertPulse', flag: '🇹🇷' },
  { name: 'SudeNova', flag: '🇹🇷' },
  { name: 'KaanZen', flag: '🇹🇷' },
  { name: 'LinaPixel', flag: '🇩🇪' },
  { name: 'LeoPrism', flag: '🇫🇷' },
  { name: 'RenMatrix', flag: '🇯🇵' },
  { name: 'AtlasPeak', flag: '🇹🇷' },
  { name: 'DefneGold', flag: '🇹🇷' },
  { name: 'YigitAce', flag: '🇹🇷' },
] as const;

function hashStr(str: string): number {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

export function getDailyResetDate(now = new Date()): Date {
  const trNow = new Date(now.getTime() + TR_OFFSET_MS);
  const endTr = new Date(
    Date.UTC(trNow.getUTCFullYear(), trNow.getUTCMonth(), trNow.getUTCDate(), 23, 59, 59, 999)
  );
  return new Date(endTr.getTime() - TR_OFFSET_MS);
}

export function getDayProgressRatio(now = new Date()): number {
  const trNow = new Date(now.getTime() + TR_OFFSET_MS);
  const minsToday = trNow.getUTCHours() * 60 + trNow.getUTCMinutes();
  // Smooth curve from 0.28 at 00:00 up to 1.0 by late evening
  return Math.min(1, Math.max(0.28, 0.28 + (minsToday / 1440) * 0.72));
}

export function createInitialTournamentState(now = new Date()): DailyTournamentState {
  return {
    dayKey: getTodayDayKey(now),
    bestDayScore: 0,
    matchesPlayed: 0,
    pendingReward: null,
  };
}

export function buildDailyTournamentTable(
  profile: PlayerProfile,
  dayKey = getTodayDayKey(),
  bestDayScoreOverride?: number,
  now = new Date(),
  progressOverride?: number
): { entries: DailyTableEntry[]; playerRank: number } {
  const bestDayScore = bestDayScoreOverride ?? profile.dailyTournament?.bestDayScore ?? 0;
  const seed = hashStr(`${dayKey}:${profile.id}`);
  const progress = progressOverride ?? getDayProgressRatio(now);

  // Scale rivals to player's skill band so the 10-person table always feels winnable & tight
  const skillAnchor = Math.max(950, Math.min(4800, Math.round(profile.bestClassicScore * 0.68 || 1350)));
  const rivals: DailyTableEntry[] = [];

  for (let i = 0; i < 9; i++) {
    const rivalInfo = RIVAL_POOL[(seed + i * 5) % RIVAL_POOL.length];
    const h = hashStr(`${seed}:rival:${i}`);
    const factor = 0.48 + ((h % 82) / 100); // 0.48 .. 1.29 of skillAnchor
    const targetEndScore = Math.round((skillAnchor * factor) / 10) * 10;
    const liveScore = Math.round((targetEndScore * progress) / 10) * 10;
    const mmrJitter = ((h >>> 5) % 280) - 140;

    rivals.push({
      id: `table_${dayKey}_${i}`,
      username: rivalInfo.name,
      countryFlag: rivalInfo.flag,
      vsRating: Math.max(80, profile.vsRating + mmrJitter),
      score: Math.max(180, liveScore),
      isPlayer: false,
    });
  }

  const playerEntry: DailyTableEntry = {
    id: profile.id,
    username: profile.username,
    countryFlag: profile.country === 'TR' ? '🇹🇷' : '🌍',
    vsRating: profile.vsRating,
    score: bestDayScore,
    isPlayer: true,
  };

  const entries = [...rivals, playerEntry].sort((a, b) => {
    if (b.score !== a.score) return b.score - a.score;
    return a.isPlayer ? -1 : 1;
  });

  const playerRank = entries.findIndex((e) => e.isPlayer) + 1;
  return { entries, playerRank };
}

export function syncDailyTournamentState(
  profile: PlayerProfile,
  now = new Date()
): DailyTournamentState {
  const today = getTodayDayKey(now);
  const current = profile.dailyTournament;
  if (!current) {
    return createInitialTournamentState(now);
  }
  const maxSeen =
    typeof (current as { maxSeenDayKey?: string }).maxSeenDayKey === 'string' &&
    (current as { maxSeenDayKey?: string }).maxSeenDayKey! > current.dayKey
      ? (current as { maxSeenDayKey?: string }).maxSeenDayKey!
      : current.dayKey;

  const hasProgress = current.bestDayScore > 0 || current.matchesPlayed > 0 || Boolean(current.pendingReward);

  // ADR-0003 / SEC-P1-07: Block backward clock toggle from regenerating pending rewards once played
  if (today === current.dayKey || (today < maxSeen && hasProgress)) {
    return {
      dayKey: current.dayKey,
      bestDayScore: Math.max(0, Math.floor(current.bestDayScore || 0)),
      matchesPlayed: Math.max(0, Math.floor(current.matchesPlayed || 0)),
      pendingReward: current.pendingReward ?? null,
      ...(maxSeen ? { maxSeenDayKey: maxSeen } : {}),
    } as DailyTournamentState;
  }

  let pendingReward = current.pendingReward ?? null;
  if (!pendingReward && current.bestDayScore > 0) {
    const { playerRank } = buildDailyTournamentTable(
      profile,
      current.dayKey,
      current.bestDayScore,
      now,
      1.0
    );
    const prize = DAILY_TABLE_PRIZES.find((p) => p.rank === playerRank);
    if (prize) {
      pendingReward = {
        dayKey: current.dayKey,
        rank: playerRank,
        trophies: prize.trophies,
        ability: prize.ability,
        abilityCount: prize.abilityCount,
        abilityLabel: prize.abilityLabel,
      };
    }
  }

  return {
    dayKey: today,
    bestDayScore: 0,
    matchesPlayed: 0,
    pendingReward,
    maxSeenDayKey: today,
  } as DailyTournamentState;
}

export function recordTournamentScore(
  profile: PlayerProfile,
  score: number,
  now = new Date()
): { nextProfile: PlayerProfile; newRank: number; improvedBest: boolean } {
  const synced = syncDailyTournamentState(profile, now);
  const cleanScore = Math.max(0, Math.floor(score));
  const improvedBest = cleanScore > synced.bestDayScore;
  const nextBest = Math.max(synced.bestDayScore, cleanScore);

  const nextState: DailyTournamentState = {
    ...synced,
    bestDayScore: nextBest,
    matchesPlayed: synced.matchesPlayed + 1,
  };

  const updatedProfile: PlayerProfile = {
    ...profile,
    dailyTournament: nextState,
  };

  const { playerRank } = buildDailyTournamentTable(updatedProfile, synced.dayKey, nextBest, now);
  return {
    nextProfile: updatedProfile,
    newRank: playerRank,
    improvedBest,
  };
}

export function claimDailyTournamentReward(
  profile: PlayerProfile,
  now = new Date()
): { nextProfile: PlayerProfile; claimed: DailyTournamentPendingReward } | null {
  const synced = syncDailyTournamentState(profile, now);
  if (!synced.pendingReward) return null;

  const claimed = synced.pendingReward;
  const nextAbilities = { ...profile.abilities };
  if (claimed.ability && claimed.abilityCount) {
    nextAbilities[claimed.ability] = (nextAbilities[claimed.ability] ?? 0) + claimed.abilityCount;
  }

  return {
    claimed,
    nextProfile: {
      ...profile,
      trophies: profile.trophies + claimed.trophies,
      abilities: nextAbilities,
      dailyTournament: {
        ...synced,
        pendingReward: null,
      },
    },
  };
}
