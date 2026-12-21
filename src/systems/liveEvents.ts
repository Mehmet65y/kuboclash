import { AbilityType } from '../engine/types';
import { getTodayDayKey } from './dailyQuests';
import { getDailyResetDate } from './dailyTournament';
import type { PlayerProfile } from './economy';

export type LiveEventId = 'bomb_rain' | 'sprint_60';

export interface LiveEventSpec {
  id: LiveEventId;
  title: string;
  subtitle: string;
  badgeText: string;
  specialChance: number;
  bombBias: number;
  durationSeconds: number | null;
  milestoneScore: number;
  rewardTrophies: number;
  rewardAbility: AbilityType;
  rewardAbilityLabel: string;
  accent: string;
}

export interface LiveEventProgressState {
  dayKey: string;
  bestScore: number;
  milestoneClaimed: boolean;
  maxSeenDayKey?: string;
}

export const LIVE_EVENTS: readonly LiveEventSpec[] = [
  {
    id: 'bomb_rain',
    title: 'Bomba Yağmuru',
    subtitle: 'Her tepside yüksek oranlı 3×3 Bomba küpleri! 1.200 puanda özel ödül.',
    badgeText: 'BOMBA MODU',
    specialChance: 0.48,
    bombBias: 0.88,
    durationSeconds: null,
    milestoneScore: 1200,
    rewardTrophies: 45,
    rewardAbility: 'bomb',
    rewardAbilityLabel: '+1 Bomba',
    accent: '#fb923c',
  },
  {
    id: 'sprint_60',
    title: 'Hız Fırtınası',
    subtitle: '60 saniye içinde maksimum skor yap! 900 puanda özel ödül.',
    badgeText: '60SN SPRİNT',
    specialChance: 0.28,
    bombBias: 0.65,
    durationSeconds: 60,
    milestoneScore: 900,
    rewardTrophies: 50,
    rewardAbility: 'reroll',
    rewardAbilityLabel: '+1 Yenile',
    accent: '#38bdf8',
  },
];

export function getActiveLiveEvent(now = new Date()): LiveEventSpec {
  const dayKey = getTodayDayKey(now);
  const dayNum = Number(dayKey.replace(/-/g, '')) || 0;
  return LIVE_EVENTS[dayNum % LIVE_EVENTS.length];
}

export function getLiveEventResetDate(now = new Date()): Date {
  return getDailyResetDate(now);
}

export function createInitialLiveEventState(now = new Date()): LiveEventProgressState {
  return {
    dayKey: getTodayDayKey(now),
    bestScore: 0,
    milestoneClaimed: false,
  };
}

export function syncLiveEventState(
  state: LiveEventProgressState | undefined,
  now = new Date()
): LiveEventProgressState {
  const today = getTodayDayKey(now);
  if (!state) {
    return { ...createInitialLiveEventState(now), maxSeenDayKey: today };
  }
  const maxSeen =
    typeof state.maxSeenDayKey === 'string' && state.maxSeenDayKey > state.dayKey
      ? state.maxSeenDayKey
      : state.dayKey;

  const hasProgress = state.bestScore > 0 || Boolean(state.milestoneClaimed);

  // ADR-0003 / SEC-P1-07: Block backward clock toggle from resetting milestoneClaimed once played
  if (today === state.dayKey || (today < maxSeen && hasProgress)) {
    return {
      dayKey: state.dayKey,
      bestScore: Math.max(0, Math.floor(state.bestScore || 0)),
      milestoneClaimed: Boolean(state.milestoneClaimed),
      maxSeenDayKey: maxSeen,
    };
  }
  return { ...createInitialLiveEventState(now), maxSeenDayKey: today };
}

export function recordLiveEventResult(
  profile: PlayerProfile,
  score: number,
  now = new Date()
): {
  nextProfile: PlayerProfile;
  milestoneReachedNow: boolean;
  rewardTrophies: number;
  rewardAbilityLabel: string;
} {
  const event = getActiveLiveEvent(now);
  const synced = syncLiveEventState(profile.liveEventState, now);
  const cleanScore = Math.max(0, Math.floor(score));
  const nextBest = Math.max(synced.bestScore, cleanScore);
  const milestoneReachedNow = !synced.milestoneClaimed && cleanScore >= event.milestoneScore;

  const nextAbilities = { ...profile.abilities };
  let nextTrophies = profile.trophies;
  if (milestoneReachedNow) {
    nextTrophies += event.rewardTrophies;
    nextAbilities[event.rewardAbility] = (nextAbilities[event.rewardAbility] ?? 0) + 1;
  }

  return {
    milestoneReachedNow,
    rewardTrophies: milestoneReachedNow ? event.rewardTrophies : 0,
    rewardAbilityLabel: milestoneReachedNow ? event.rewardAbilityLabel : '',
    nextProfile: {
      ...profile,
      trophies: nextTrophies,
      abilities: nextAbilities,
      liveEventState: {
        dayKey: synced.dayKey,
        bestScore: nextBest,
        milestoneClaimed: synced.milestoneClaimed || milestoneReachedNow,
      },
    },
  };
}
