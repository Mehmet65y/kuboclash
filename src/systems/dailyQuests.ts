import { AbilityType } from '../engine/types';
import type { PlayerProfile } from './economy';

const TR_OFFSET_MS = 3 * 60 * 60 * 1000;

export interface DailyProgressState {
  dayKey: string;
  /** Completed streak count (0..7). Next claimable day is (loginStreak % 7) + 1 */
  loginStreak: number;
  lastStreakClaimDay: string | null;
  questProgress: Record<string, number>;
  claimedQuestIds: string[];
  dailyChestClaimed: boolean;
  maxSeenDateKey?: string;
  claimedStreakDates?: string[];
}

export interface StreakDayReward {
  day: number;
  label: string;
  trophies: number;
  ability?: AbilityType;
  abilityCount?: number;
  abilityLabel?: string;
  isGrand?: boolean;
}

export const DAILY_STREAK_REWARDS: readonly StreakDayReward[] = [
  { day: 1, label: '1. Gün', trophies: 15 },
  { day: 2, label: '2. Gün', trophies: 20, ability: 'rotate', abilityCount: 1, abilityLabel: '1× Döndür' },
  { day: 3, label: '3. Gün', trophies: 25, ability: 'reroll', abilityCount: 1, abilityLabel: '1× Yenile' },
  { day: 4, label: '4. Gün', trophies: 35, ability: 'reroll', abilityCount: 1, abilityLabel: '1× Yenile' },
  { day: 5, label: '5. Gün', trophies: 45, ability: 'bomb', abilityCount: 1, abilityLabel: '1× Bomba' },
  { day: 6, label: '6. Gün', trophies: 60, ability: 'rotate', abilityCount: 2, abilityLabel: '2× Döndür' },
  {
    day: 7,
    label: '7. Gün',
    trophies: 120,
    ability: 'bomb',
    abilityCount: 2,
    abilityLabel: '2× Bomba',
    isGrand: true,
  },
];

export type DailyQuestMetric =
  | 'classic_points'
  | 'classic_single'
  | 'lines_cleared'
  | 'max_combo'
  | 'vs_matches'
  | 'vs_wins'
  | 'adventure_clears';

export interface DailyQuestSpec {
  id: string;
  title: string;
  subtitle: string;
  metric: DailyQuestMetric;
  target: number;
  rewardTrophies: number;
  rewardAbility?: AbilityType;
  rewardAbilityLabel?: string;
  actionTarget: 'classic' | 'vs' | 'adventure';
}

const POOL_SCORE: readonly DailyQuestSpec[] = [
  {
    id: 'q_classic_total_1800',
    title: 'Klasik Puan Avcısı',
    subtitle: 'Klasik modda toplam 1.800 puan topla',
    metric: 'classic_points',
    target: 1800,
    rewardTrophies: 20,
    actionTarget: 'classic',
  },
  {
    id: 'q_classic_single_1200',
    title: 'Tek Nefes Seri',
    subtitle: 'Klasik modda tek oyunda 1.200 puana ulaş',
    metric: 'classic_single',
    target: 1200,
    rewardTrophies: 24,
    actionTarget: 'classic',
  },
];

const POOL_TECHNIQUE: readonly DailyQuestSpec[] = [
  {
    id: 'q_lines_12',
    title: 'Satır Temizleyici',
    subtitle: 'Herhangi bir modda 12 satır veya sütun sil',
    metric: 'lines_cleared',
    target: 12,
    rewardTrophies: 18,
    rewardAbility: 'rotate',
    rewardAbilityLabel: '+1 Döndür',
    actionTarget: 'classic',
  },
  {
    id: 'q_combo_3',
    title: 'Alev Ustası',
    subtitle: 'Herhangi bir modda en az 3× Seri yakala',
    metric: 'max_combo',
    target: 3,
    rewardTrophies: 22,
    rewardAbility: 'reroll',
    rewardAbilityLabel: '+1 Yenile',
    actionTarget: 'classic',
  },
];

const POOL_MODES: readonly DailyQuestSpec[] = [
  {
    id: 'q_vs_play_2',
    title: 'Arena Meydan Okuması',
    subtitle: '1v1 VS Arenasında 2 düello tamamla',
    metric: 'vs_matches',
    target: 2,
    rewardTrophies: 25,
    actionTarget: 'vs',
  },
  {
    id: 'q_vs_win_1',
    title: 'Düello Galibi',
    subtitle: '1v1 VS Arenasında 1 zafer kazan',
    metric: 'vs_wins',
    target: 1,
    rewardTrophies: 28,
    rewardAbility: 'bomb',
    rewardAbilityLabel: '+1 Bomba',
    actionTarget: 'vs',
  },
  {
    id: 'q_adv_win_1',
    title: 'Macera Kaşifi',
    subtitle: 'Macera modunda 1 bölüm tamamla',
    metric: 'adventure_clears',
    target: 1,
    rewardTrophies: 22,
    rewardAbility: 'rotate',
    rewardAbilityLabel: '+1 Döndür',
    actionTarget: 'adventure',
  },
];

export const DAILY_ALL_QUESTS_CHEST = {
  trophies: 50,
  ability: 'bomb' as AbilityType,
  abilityCount: 1,
  abilityLabel: '1× Bomba',
};

export function getTodayDayKey(now = new Date()): string {
  const tr = new Date(now.getTime() + TR_OFFSET_MS);
  const y = tr.getUTCFullYear();
  const m = String(tr.getUTCMonth() + 1).padStart(2, '0');
  const d = String(tr.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getYesterdayDayKey(now = new Date()): string {
  return getTodayDayKey(new Date(now.getTime() - 86_400_000));
}

function getPreviousDayKey(dayKey: string): string {
  const [y, m, d] = dayKey.split('-').map((part) => Number(part));
  if (!y || !m || !d) return dayKey;
  const prev = new Date(Date.UTC(y, m - 1, d) - 86_400_000);
  const py = prev.getUTCFullYear();
  const pm = String(prev.getUTCMonth() + 1).padStart(2, '0');
  const pd = String(prev.getUTCDate()).padStart(2, '0');
  return `${py}-${pm}-${pd}`;
}

function hashDayKey(dayKey: string): number {
  let h = 2166136261;
  for (let i = 0; i < dayKey.length; i++) {
    h ^= dayKey.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

export function getQuestsForDay(dayKey: string): [DailyQuestSpec, DailyQuestSpec, DailyQuestSpec] {
  const h = hashDayKey(dayKey);
  const q1 = POOL_SCORE[h % POOL_SCORE.length];
  const q2 = POOL_TECHNIQUE[(h >>> 4) % POOL_TECHNIQUE.length];
  const q3 = POOL_MODES[(h >>> 8) % POOL_MODES.length];
  return [q1, q2, q3];
}

export function createInitialDailyState(now = new Date()): DailyProgressState {
  return {
    dayKey: getTodayDayKey(now),
    loginStreak: 0,
    lastStreakClaimDay: null,
    questProgress: {},
    claimedQuestIds: [],
    dailyChestClaimed: false,
    claimedStreakDates: [],
  };
}

export function syncDailyState(
  state: DailyProgressState | undefined,
  now = new Date()
): DailyProgressState {
  const rawToday = getTodayDayKey(now);
  if (!state) {
    return createInitialDailyState(now);
  }

  const claimedDates = Array.isArray(state.claimedStreakDates)
    ? state.claimedStreakDates.filter((d): d is string => typeof d === 'string' && d.length > 0)
    : [];
  const hasActivity = Boolean(
    state.maxSeenDateKey ||
      state.lastStreakClaimDay ||
      claimedDates.length > 0 ||
      state.dailyChestClaimed ||
      (Array.isArray(state.claimedQuestIds) && state.claimedQuestIds.length > 0) ||
      (state.questProgress && Object.keys(state.questProgress).length > 0)
  );

  const candidates = [state.maxSeenDateKey, state.lastStreakClaimDay, ...claimedDates];
  if (hasActivity && state.dayKey) {
    candidates.push(state.dayKey);
  }
  const maxSeen = candidates.filter((d): d is string => Boolean(d)).sort().pop();
  // Guard against backward clock tampering: never regress dayKey before maxSeenDateKey
  const today = maxSeen && rawToday < maxSeen ? maxSeen : rawToday;
  const yesterday = getPreviousDayKey(today);
  const nextMaxSeen = hasActivity
    ? maxSeen && maxSeen > today
      ? maxSeen
      : today
    : state.maxSeenDateKey;

  let loginStreak = Math.max(0, Math.min(7, Math.floor(state.loginStreak || 0)));
  const lastClaim = state.lastStreakClaimDay ?? null;

  // Reset streak if player missed yesterday and hasn't claimed today
  if (lastClaim && lastClaim !== today && lastClaim !== yesterday) {
    loginStreak = 0;
  }

  if (state.dayKey !== today) {
    // If player completed Day 7 yesterday, wrap cleanly to 0 so Day 1 is next!
    if (lastClaim === yesterday && loginStreak >= 7) {
      loginStreak = 0;
    }
    return {
      dayKey: today,
      loginStreak,
      lastStreakClaimDay: lastClaim,
      questProgress: {},
      claimedQuestIds: [],
      dailyChestClaimed: false,
      maxSeenDateKey: nextMaxSeen,
      claimedStreakDates: claimedDates.slice(-30),
    };
  }

  return {
    dayKey: today,
    loginStreak,
    lastStreakClaimDay: lastClaim,
    questProgress: { ...(state.questProgress ?? {}) },
    claimedQuestIds: Array.isArray(state.claimedQuestIds) ? [...state.claimedQuestIds] : [],
    dailyChestClaimed: Boolean(state.dailyChestClaimed),
    maxSeenDateKey: nextMaxSeen,
    claimedStreakDates: claimedDates.slice(-30),
  };
}

export function canClaimStreakToday(state: DailyProgressState, now = new Date()): boolean {
  const synced = syncDailyState(state, now);
  const claimedDates = synced.claimedStreakDates ?? [];
  return synced.lastStreakClaimDay !== synced.dayKey && !claimedDates.includes(synced.dayKey);
}

export function getNextStreakDayNumber(state: DailyProgressState, now = new Date()): number {
  const synced = syncDailyState(state, now);
  if (synced.lastStreakClaimDay === synced.dayKey) {
    return Math.max(1, synced.loginStreak);
  }
  return (synced.loginStreak % 7) + 1;
}

export function claimLoginStreakReward(
  profile: PlayerProfile,
  now = new Date()
): { nextProfile: PlayerProfile; reward: StreakDayReward } | null {
  if (
    typeof profile.lastDailyClaimEpochMs === 'number' &&
    Number.isFinite(profile.lastDailyClaimEpochMs) &&
    now.getTime() < profile.lastDailyClaimEpochMs
  ) {
    return null;
  }
  const synced = syncDailyState(profile.dailyState, now);
  const claimedDates = synced.claimedStreakDates ?? [];
  if (synced.lastStreakClaimDay === synced.dayKey || claimedDates.includes(synced.dayKey)) {
    return null;
  }

  const dayNumber = (synced.loginStreak % 7) + 1;
  const reward = DAILY_STREAK_REWARDS[dayNumber - 1];
  const nextAbilities = { ...profile.abilities };
  if (reward.ability && reward.abilityCount) {
    nextAbilities[reward.ability] = (nextAbilities[reward.ability] ?? 0) + reward.abilityCount;
  }

  const nextMaxSeen =
    synced.maxSeenDateKey && synced.maxSeenDateKey > synced.dayKey
      ? synced.maxSeenDateKey
      : synced.dayKey;
  const nextClaimedDates = Array.from(new Set([...claimedDates, synced.dayKey])).slice(-30);

  const nextDaily: DailyProgressState = {
    ...synced,
    loginStreak: dayNumber,
    lastStreakClaimDay: synced.dayKey,
    maxSeenDateKey: nextMaxSeen,
    claimedStreakDates: nextClaimedDates,
  };

  return {
    reward,
    nextProfile: {
      ...profile,
      trophies: profile.trophies + reward.trophies,
      abilities: nextAbilities,
      lastDailyClaimEpochMs: Math.max(profile.lastDailyClaimEpochMs ?? 0, now.getTime()),
      maxSeenDateKey: nextMaxSeen,
      dailyState: nextDaily,
    },
  };
}

export interface DailyGameplayEvent {
  mode: 'classic' | 'adventure' | 'vs';
  score: number;
  linesCleared: number;
  maxStreak: number;
  won?: boolean;
}

export function recordDailyGameplayEvent(
  profile: PlayerProfile,
  ev: DailyGameplayEvent,
  now = new Date()
): { nextProfile: PlayerProfile; newlyCompletedQuests: DailyQuestSpec[] } {
  const synced = syncDailyState(profile.dailyState, now);
  const quests = getQuestsForDay(synced.dayKey);
  const nextProgress = { ...synced.questProgress };
  const newlyCompletedQuests: DailyQuestSpec[] = [];

  for (const q of quests) {
    const prevVal = nextProgress[q.id] ?? 0;
    let nextVal = prevVal;

    switch (q.metric) {
      case 'classic_points':
        if (ev.mode === 'classic') nextVal = prevVal + Math.max(0, Math.floor(ev.score));
        break;
      case 'classic_single':
        if (ev.mode === 'classic') nextVal = Math.max(prevVal, Math.floor(ev.score));
        break;
      case 'lines_cleared':
        nextVal = prevVal + Math.max(0, Math.floor(ev.linesCleared));
        break;
      case 'max_combo':
        nextVal = Math.max(prevVal, Math.floor(ev.maxStreak));
        break;
      case 'vs_matches':
        if (ev.mode === 'vs') nextVal = prevVal + 1;
        break;
      case 'vs_wins':
        if (ev.mode === 'vs' && ev.won) nextVal = prevVal + 1;
        break;
      case 'adventure_clears':
        if (ev.mode === 'adventure' && ev.won) nextVal = prevVal + 1;
        break;
    }

    const clamped = Math.min(q.target, nextVal);
    nextProgress[q.id] = clamped;
    if (prevVal < q.target && clamped >= q.target) {
      newlyCompletedQuests.push(q);
    }
  }

  const nextMaxSeen =
    synced.maxSeenDateKey && synced.maxSeenDateKey > synced.dayKey
      ? synced.maxSeenDateKey
      : synced.dayKey;

  return {
    newlyCompletedQuests,
    nextProfile: {
      ...profile,
      maxSeenDateKey: nextMaxSeen,
      dailyState: {
        ...synced,
        maxSeenDateKey: nextMaxSeen,
        questProgress: nextProgress,
      },
    },
  };
}

export function claimDailyQuestReward(
  profile: PlayerProfile,
  questId: string,
  now = new Date()
): { nextProfile: PlayerProfile; quest: DailyQuestSpec } | null {
  const synced = syncDailyState(profile.dailyState, now);
  if (synced.claimedQuestIds.includes(questId)) return null;

  const quest = getQuestsForDay(synced.dayKey).find((q) => q.id === questId);
  if (!quest) return null;

  const progress = synced.questProgress[quest.id] ?? 0;
  if (progress < quest.target) return null;

  const nextAbilities = { ...profile.abilities };
  if (quest.rewardAbility) {
    nextAbilities[quest.rewardAbility] = (nextAbilities[quest.rewardAbility] ?? 0) + 1;
  }

  const nextMaxSeen =
    synced.maxSeenDateKey && synced.maxSeenDateKey > synced.dayKey
      ? synced.maxSeenDateKey
      : synced.dayKey;

  return {
    quest,
    nextProfile: {
      ...profile,
      trophies: profile.trophies + quest.rewardTrophies,
      abilities: nextAbilities,
      maxSeenDateKey: nextMaxSeen,
      dailyState: {
        ...synced,
        maxSeenDateKey: nextMaxSeen,
        claimedQuestIds: [...synced.claimedQuestIds, quest.id],
      },
    },
  };
}

export function canClaimDailyAllQuestsChest(state: DailyProgressState | undefined, now = new Date()): boolean {
  const synced = syncDailyState(state, now);
  if (synced.dailyChestClaimed) return false;
  const quests = getQuestsForDay(synced.dayKey);
  return quests.every((q) => (synced.questProgress[q.id] ?? 0) >= q.target);
}

export function claimDailyAllQuestsChest(
  profile: PlayerProfile,
  now = new Date()
): { nextProfile: PlayerProfile; trophies: number; ability: AbilityType } | null {
  const synced = syncDailyState(profile.dailyState, now);
  if (!canClaimDailyAllQuestsChest(synced, now)) return null;

  const nextAbilities = {
    ...profile.abilities,
    [DAILY_ALL_QUESTS_CHEST.ability]:
      (profile.abilities[DAILY_ALL_QUESTS_CHEST.ability] ?? 0) + DAILY_ALL_QUESTS_CHEST.abilityCount,
  };

  const nextMaxSeen =
    synced.maxSeenDateKey && synced.maxSeenDateKey > synced.dayKey
      ? synced.maxSeenDateKey
      : synced.dayKey;

  return {
    trophies: DAILY_ALL_QUESTS_CHEST.trophies,
    ability: DAILY_ALL_QUESTS_CHEST.ability,
    nextProfile: {
      ...profile,
      trophies: profile.trophies + DAILY_ALL_QUESTS_CHEST.trophies,
      abilities: nextAbilities,
      maxSeenDateKey: nextMaxSeen,
      dailyState: {
        ...synced,
        maxSeenDateKey: nextMaxSeen,
        dailyChestClaimed: true,
      },
    },
  };
}

export function countClaimableDailyRewards(profile: PlayerProfile, now = new Date()): number {
  const synced = syncDailyState(profile.dailyState, now);
  let count = 0;
  if (synced.lastStreakClaimDay !== synced.dayKey) {
    count += 1;
  }
  const quests = getQuestsForDay(synced.dayKey);
  for (const q of quests) {
    if ((synced.questProgress[q.id] ?? 0) >= q.target && !synced.claimedQuestIds.includes(q.id)) {
      count += 1;
    }
  }
  if (canClaimDailyAllQuestsChest(synced, now)) {
    count += 1;
  }
  return count;
}
