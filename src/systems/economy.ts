import { calculateSeasonSoftResetMmr, getLeagueForRating } from '../engine/scoring';
import { AbilityType, LeagueTier } from '../engine/types';
import {
  createInitialDailyState,
  DailyProgressState,
  syncDailyState,
} from './dailyQuests';
import { ClubState, syncClubState } from './clubSystem';
import {
  createInitialLiveEventState,
  LiveEventProgressState,
  syncLiveEventState,
} from './liveEvents';
import {
  createInitialTournamentState,
  DailyTournamentState,
  syncDailyTournamentState,
} from './dailyTournament';
import { createInitialKuboPassState, KuboPassState, syncKuboPassState } from './kuboPass';
import { LuckyWheelState } from './luckyWheel';
import { PiggyBankState } from './piggyBank';
import { PotionId } from './potions';
import { BlockSkinStyle, normalizeThemeId } from './themes';

export interface AbilityCatalogItem {
  id: AbilityType;
  name: string;
  description: string;
  price: number;
  icon: string;
}

// Tight ability pricing: meaningful trophy sink (Rotate normal, Reroll mid, 3x3 Bomb high-impact)
export const ABILITY_CATALOG: readonly AbilityCatalogItem[] = [
  {
    id: 'rotate',
    name: 'Döndür (90°)',
    description: 'Alttaki bir parçayı 90 derece çevirerek zorlu boşluklara sığdır.',
    price: 35,
    icon: '↻',
  },
  {
    id: 'reroll',
    name: 'Parça Yenile',
    description: 'Alttaki mevcut parçaları anında yeni adil setle değiştir.',
    price: 70,
    icon: '🎲',
  },
  {
    id: 'bomb',
    name: '3×3 Bomba',
    description: 'Tahtada seçtiğin 3×3 alanı anında patlatıp nefes al.',
    price: 100,
    icon: '💣',
  },
];

export interface FriendRecord {
  id: string;
  username: string;
  country: string;
  vsRating: number;
  addedAt: number;
}

export interface SeasonRankBadge {
  seasonId: string;
  seasonLabel: string;
  leagueId: LeagueTier['id'];
  leagueName: string;
  leagueColor: string;
  finalMmr: number;
  peakMmr: number;
  wins: number;
  rewardTrophies: number;
  awardedAt: number;
}

export interface PlayerProfile {
  id: string;
  username: string;
  country: 'TR' | 'GLOBAL';
  trophies: number;
  bestClassicScore: number;
  classicGamesPlayed?: number;
  weeklyBestScore: number;
  weeklyPeriodId: string;
  weeklyFirstCount: number;
  consecutiveWeeklyFirsts: number;
  bestWeeklyFirstStreak: number;
  vsRating: number;
  peakVsRating: number;
  vsSeasonId: string;
  vsWins: number;
  vsLosses: number;
  vsWinStreak: number;
  vsLossStreak: number;
  lightningWins: number;
  highStakeWins: number;
  unlockedThemes: string[];
  activeTheme: string;
  unlockedBlockSkins: BlockSkinStyle[];
  activeBlockSkin: BlockSkinStyle;
  abilities: Record<AbilityType, number>;
  potions?: Partial<Record<PotionId, number>>;
  activePotionBuffs?: Partial<Record<PotionId, number>>;
  completedLevels: number[];
  adventureStars?: Record<number, number>;
  claimedStarChests?: number[];
  dailyState?: DailyProgressState;
  dailyTournament?: DailyTournamentState;
  kuboPass?: KuboPassState;
  piggyBank?: PiggyBankState;
  luckyWheel?: LuckyWheelState;
  club?: ClubState | null;
  claimedClubChestPeriods?: string[];
  liveEventState?: LiveEventProgressState;
  tutorialCompleted?: boolean;
  ftueCompleted?: boolean;
  unlockedAchievements: string[];
  featuredAchievements: string[];
  unlockedCrowns: string[];
  equippedCrown: string | null;
  purchasedBundles: string[];
  noAdsUnlocked?: boolean;
  vipExpiresAt?: number;
  processedPurchaseTokens?: string[];
  lastDailyClaimEpochMs?: number;
  maxSeenDateKey?: string;
  friends: FriendRecord[];
  pastSeasonBadges: SeasonRankBadge[];
  soundEnabled: boolean;
  musicEnabled: boolean;
}

const STORAGE_KEY = 'kuboclash_profile_v1';
export const CORRUPT_BACKUP_KEY = 'kuboclash_profile_corrupt_backup_v1';
const TR_OFFSET_MS = 3 * 60 * 60 * 1000;
const PLAYER_ID_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

const MAX_PROCESSED_PURCHASE_TOKENS = 100;

export function hasProcessedPurchaseToken(
  profile: Pick<PlayerProfile, 'processedPurchaseTokens'>,
  token: string | undefined | null
): boolean {
  if (!token) return false;
  return Array.isArray(profile.processedPurchaseTokens) && profile.processedPurchaseTokens.includes(token);
}

export function appendProcessedPurchaseToken(
  profile: PlayerProfile,
  token: string | undefined | null
): PlayerProfile {
  if (!token) return profile;
  const existing = Array.isArray(profile.processedPurchaseTokens) ? profile.processedPurchaseTokens : [];
  const next = [...existing.filter((t) => t !== token), token].slice(-MAX_PROCESSED_PURCHASE_TOKENS);
  return {
    ...profile,
    processedPurchaseTokens: next,
  };
}

/** Generates a human-friendly unique player ID such as "KC-7F4A29" */
export function generatePlayerId(): string {
  let code = '';
  const cryptoObj = typeof globalThis !== 'undefined' ? globalThis.crypto : undefined;
  if (cryptoObj && typeof cryptoObj.getRandomValues === 'function') {
    const bytes = new Uint8Array(6);
    cryptoObj.getRandomValues(bytes);
    for (let i = 0; i < 6; i++) {
      code += PLAYER_ID_ALPHABET[bytes[i] % PLAYER_ID_ALPHABET.length];
    }
  } else {
    for (let i = 0; i < 6; i++) {
      code += PLAYER_ID_ALPHABET[Math.floor(Math.random() * PLAYER_ID_ALPHABET.length)];
    }
  }
  return `KC-${code}`;
}

export function normalizePlayerId(raw: string): string {
  const cleaned = raw.trim().toUpperCase().replace(/[^A-Z0-9-]/g, '');
  if (!cleaned) return '';
  if (cleaned.startsWith('KC-')) return cleaned;
  if (cleaned.startsWith('KC') && cleaned.length >= 6) {
    return `KC-${cleaned.slice(2)}`;
  }
  return `KC-${cleaned}`;
}

export function getWeeklyResetDate(now = new Date()): Date {
  const trNow = new Date(now.getTime() + TR_OFFSET_MS);
  const day = trNow.getUTCDay();
  const daysUntilSunday = day === 0 ? 0 : 7 - day;

  const resetTr = new Date(
    Date.UTC(
      trNow.getUTCFullYear(),
      trNow.getUTCMonth(),
      trNow.getUTCDate() + daysUntilSunday,
      23,
      59,
      59,
      999
    )
  );

  if (resetTr.getTime() <= trNow.getTime()) {
    resetTr.setUTCDate(resetTr.getUTCDate() + 7);
  }

  return new Date(resetTr.getTime() - TR_OFFSET_MS);
}

export function getWeeklyPeriodId(now = new Date()): string {
  const reset = getWeeklyResetDate(now);
  const y = reset.getUTCFullYear();
  const m = String(reset.getUTCMonth() + 1).padStart(2, '0');
  const d = String(reset.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

const TURKISH_MONTHS = [
  'Ocak',
  'Şubat',
  'Mart',
  'Nisan',
  'Mayıs',
  'Haziran',
  'Temmuz',
  'Ağustos',
  'Eylül',
  'Ekim',
  'Kasım',
  'Aralık',
] as const;

/** Returns current monthly VS Season ID in Turkey time (UTC+3), e.g. "2026-11" */
export function getVsSeasonId(now = new Date()): string {
  const trNow = new Date(now.getTime() + TR_OFFSET_MS);
  const y = trNow.getUTCFullYear();
  const m = String(trNow.getUTCMonth() + 1).padStart(2, '0');
  return `${y}-${m}`;
}

/** Returns exact end timestamp of the current monthly VS Season (last day of month 23:59:59 UTC+3) */
export function getVsSeasonEndDate(now = new Date()): Date {
  const trNow = new Date(now.getTime() + TR_OFFSET_MS);
  const year = trNow.getUTCFullYear();
  const month = trNow.getUTCMonth();
  // Day 0 of next month = last day of current month
  const endTr = new Date(Date.UTC(year, month + 1, 0, 23, 59, 59, 999));
  return new Date(endTr.getTime() - TR_OFFSET_MS);
}

export function formatVsSeasonLabel(seasonId: string): string {
  const [yStr, mStr] = seasonId.split('-');
  const mIdx = Math.max(0, Math.min(11, (Number(mStr) || 1) - 1));
  return `${TURKISH_MONTHS[mIdx]} ${yStr}`;
}

export function formatCountdown(ms: number): string {
  const totalSec = Math.max(0, Math.floor(ms / 1000));
  const days = Math.floor(totalSec / 86400);
  const hours = Math.floor((totalSec % 86400) / 3600);
  const mins = Math.floor((totalSec % 3600) / 60);
  const secs = totalSec % 60;
  const pad = (n: number) => String(n).padStart(2, '0');
  if (days > 0) {
    return `${days}g ${pad(hours)}s ${pad(mins)}d ${pad(secs)}sn`;
  }
  return `${pad(hours)}:${pad(mins)}:${pad(secs)}`;
}

export function createDefaultProfile(): PlayerProfile {
  const uniqueId = generatePlayerId();
  return {
    id: uniqueId,
    username: `Oyuncu_${uniqueId.slice(-4)}`,
    country: 'TR',
    trophies: 30,
    bestClassicScore: 0,
    weeklyBestScore: 0,
    weeklyPeriodId: getWeeklyPeriodId(),
    weeklyFirstCount: 0,
    consecutiveWeeklyFirsts: 0,
    bestWeeklyFirstStreak: 0,
    vsRating: 150,
    peakVsRating: 150,
    vsSeasonId: getVsSeasonId(),
    vsWins: 0,
    vsLosses: 0,
    vsWinStreak: 0,
    vsLossStreak: 0,
    lightningWins: 0,
    highStakeWins: 0,
    unlockedThemes: ['classic-arena'],
    activeTheme: 'classic-arena',
    unlockedBlockSkins: ['classic'],
    activeBlockSkin: 'classic',
    abilities: {
      rotate: 2,
      hold: 0,
      reroll: 1,
      bomb: 1,
    },
    potions: {},
    activePotionBuffs: {},
    completedLevels: [],
    adventureStars: {},
    claimedStarChests: [],
    dailyState: createInitialDailyState(),
    dailyTournament: createInitialTournamentState(),
    kuboPass: createInitialKuboPassState(),
    club: null,
    claimedClubChestPeriods: [],
    liveEventState: createInitialLiveEventState(),
    tutorialCompleted: false,
    ftueCompleted: false,
    unlockedAchievements: [],
    featuredAchievements: [],
    unlockedCrowns: [],
    equippedCrown: null,
    purchasedBundles: [],
    friends: [],
    pastSeasonBadges: [],
    soundEnabled: true,
    musicEnabled: true,
  };
}

/**
 * Applies a weekly reset settlement: if the player finished #1 (>= 6850 weekly score
 * in Phase 1 or server-confirmed #1 in Phase 2), increments consecutive 1st-place streak
 * and awards the exclusive Altın İmparatorluk theme + Collection Crowns!
 */
export function settleWeeklyPeriod(profile: PlayerProfile, finishedFirst: boolean, trophyPayout: number): PlayerProfile {
  const nextConsecutive = finishedFirst ? profile.consecutiveWeeklyFirsts + 1 : 0;
  const nextBestStreak = Math.max(profile.bestWeeklyFirstStreak, nextConsecutive);
  const nextFirstCount = finishedFirst ? profile.weeklyFirstCount + 1 : profile.weeklyFirstCount;

  const unlockedThemes =
    finishedFirst && !profile.unlockedThemes.includes('golden-empire')
      ? [...profile.unlockedThemes, 'golden-empire']
      : profile.unlockedThemes;

  return {
    ...profile,
    trophies: profile.trophies + trophyPayout,
    weeklyBestScore: 0,
    weeklyPeriodId: getWeeklyPeriodId(),
    weeklyFirstCount: nextFirstCount,
    consecutiveWeeklyFirsts: nextConsecutive,
    bestWeeklyFirstStreak: nextBestStreak,
    unlockedThemes,
  };
}

/**
 * Archives the finished VS Season as a permanent Past Season Rank Badge,
 * awards the league's season trophy payout, and performs a fair MMR soft-reset
 * for the new season.
 */
export function settleVsSeason(
  profile: PlayerProfile,
  nextSeasonId = getVsSeasonId()
): { nextProfile: PlayerProfile; badge: SeasonRankBadge; trophyPayout: number } {
  const endedSeasonId = profile.vsSeasonId || nextSeasonId;
  const finalMmr = Math.max(0, Math.floor(profile.vsRating));
  const peakMmr = Math.max(finalMmr, Math.floor(profile.peakVsRating || finalMmr));
  const league = getLeagueForRating(finalMmr);
  const trophyPayout = league.weeklyRewardTrophies;

  const badge: SeasonRankBadge = {
    seasonId: endedSeasonId,
    seasonLabel: formatVsSeasonLabel(endedSeasonId),
    leagueId: league.id,
    leagueName: league.name,
    leagueColor: league.color,
    finalMmr,
    peakMmr,
    wins: profile.vsWins,
    rewardTrophies: trophyPayout,
    awardedAt: Date.now(),
  };

  const resetMmr = calculateSeasonSoftResetMmr(finalMmr);
  const dedupedBadges = [
    badge,
    ...profile.pastSeasonBadges.filter((b) => b.seasonId !== endedSeasonId),
  ].slice(0, 24);

  return {
    trophyPayout,
    badge,
    nextProfile: {
      ...profile,
      trophies: profile.trophies + trophyPayout,
      vsRating: resetMmr,
      peakVsRating: Math.max(peakMmr, resetMmr),
      vsSeasonId: nextSeasonId,
      vsWins: 0,
      vsLosses: 0,
      vsWinStreak: 0,
      vsLossStreak: 0,
      pastSeasonBadges: dedupedBadges,
    },
  };
}

export function loadProfile(): {
  profile: PlayerProfile;
  weeklyRewardClaimed: number;
  seasonBadgeAwarded: SeasonRankBadge | null;
  corruptBackupSaved?: boolean;
} {
  const currentPeriod = getWeeklyPeriodId();
  const currentVsSeason = getVsSeasonId();
  let raw: string | null = null;
  try {
    raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      const fresh = createDefaultProfile();
      saveProfile(fresh);
      return { profile: fresh, weeklyRewardClaimed: 0, seasonBadgeAwarded: null };
    }
    const parsed = JSON.parse(raw) as Partial<PlayerProfile>;
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      throw new Error('Invalid profile root object');
    }
    const defaults = createDefaultProfile();
    const needsUniqueId = !parsed.id || parsed.id === 'local_player';
    const clampNonNeg = (v: unknown, fallback: number, max = 10_000_000): number =>
      typeof v === 'number' && Number.isFinite(v) ? Math.max(0, Math.min(max, Math.floor(v))) : fallback;
    let merged: PlayerProfile = {
      ...defaults,
      ...parsed,
      trophies: clampNonNeg(parsed.trophies, defaults.trophies),
      bestClassicScore: clampNonNeg(parsed.bestClassicScore, defaults.bestClassicScore, 2_000_000),
      weeklyBestScore: clampNonNeg(parsed.weeklyBestScore, defaults.weeklyBestScore, 2_000_000),
      vsRating: clampNonNeg(parsed.vsRating, defaults.vsRating, 10_000),
      vsWins: clampNonNeg(parsed.vsWins, defaults.vsWins, 100_000),
      id: needsUniqueId ? defaults.id : parsed.id!,
      peakVsRating: Math.max(parsed.peakVsRating ?? 0, parsed.vsRating ?? defaults.vsRating),
      vsSeasonId: parsed.vsSeasonId ?? currentVsSeason,
      friends: Array.isArray(parsed.friends) ? parsed.friends : [],
      pastSeasonBadges: Array.isArray(parsed.pastSeasonBadges) ? parsed.pastSeasonBadges : [],
      adventureStars: parsed.adventureStars && typeof parsed.adventureStars === 'object' ? parsed.adventureStars : {},
      claimedStarChests: Array.isArray(parsed.claimedStarChests) ? parsed.claimedStarChests : [],
      dailyState: syncDailyState(parsed.dailyState),
      dailyTournament: syncDailyTournamentState({
        ...defaults,
        ...parsed,
        id: needsUniqueId ? defaults.id : parsed.id!,
      }),
      kuboPass: syncKuboPassState(parsed.kuboPass, currentVsSeason),
      club: syncClubState(parsed.club, {
        ...defaults,
        ...parsed,
        id: needsUniqueId ? defaults.id : parsed.id!,
      }),
      claimedClubChestPeriods: Array.isArray(parsed.claimedClubChestPeriods)
        ? parsed.claimedClubChestPeriods
        : [],
      liveEventState: syncLiveEventState(parsed.liveEventState),
      tutorialCompleted: Boolean(
        parsed.tutorialCompleted ?? ((parsed.bestClassicScore ?? 0) > 0 || (parsed.vsWins ?? 0) > 0)
      ),
      ftueCompleted: Boolean(
        parsed.ftueCompleted ??
          (((parsed as { totalGamesPlayed?: number }).totalGamesPlayed ?? 0) > 0 ||
            (parsed.bestClassicScore ?? 0) > 0)
      ),
      activeTheme: normalizeThemeId(parsed.activeTheme ?? 'classic-arena'),
      unlockedThemes: Array.from(
        new Set([
          'classic-arena',
          ...(Array.isArray(parsed.unlockedThemes) ? parsed.unlockedThemes : []).map(normalizeThemeId),
        ])
      ),
      unlockedBlockSkins: Array.isArray(parsed.unlockedBlockSkins)
        ? parsed.unlockedBlockSkins
        : defaults.unlockedBlockSkins,
      completedLevels: Array.isArray(parsed.completedLevels) ? parsed.completedLevels : [],
      unlockedCrowns: Array.isArray(parsed.unlockedCrowns) ? parsed.unlockedCrowns : [],
      purchasedBundles: Array.isArray(parsed.purchasedBundles) ? parsed.purchasedBundles : [],
      processedPurchaseTokens: Array.isArray(parsed.processedPurchaseTokens)
        ? parsed.processedPurchaseTokens
            .filter((t): t is string => typeof t === 'string' && t.length > 0)
            .slice(-MAX_PROCESSED_PURCHASE_TOKENS)
        : undefined,
      lastDailyClaimEpochMs:
        typeof parsed.lastDailyClaimEpochMs === 'number' && Number.isFinite(parsed.lastDailyClaimEpochMs)
          ? parsed.lastDailyClaimEpochMs
          : undefined,
      maxSeenDateKey: typeof parsed.maxSeenDateKey === 'string' ? parsed.maxSeenDateKey : undefined,
      classicGamesPlayed:
        typeof parsed.classicGamesPlayed === 'number' &&
        Number.isFinite(parsed.classicGamesPlayed) &&
        parsed.classicGamesPlayed >= 0
          ? Math.floor(parsed.classicGamesPlayed)
          : undefined,
      abilities: {
        ...defaults.abilities,
        ...(parsed.abilities ?? {}),
      },
      potions:
        parsed.potions && typeof parsed.potions === 'object' ? parsed.potions : {},
      activePotionBuffs:
        parsed.activePotionBuffs && typeof parsed.activePotionBuffs === 'object'
          ? parsed.activePotionBuffs
          : {},
    };
    if (needsUniqueId) {
      saveProfile(merged);
    }

    let weeklyRewardClaimed = 0;
    if (merged.weeklyPeriodId < currentPeriod) {
      const finishedFirst = merged.weeklyBestScore > 6840;
      if (finishedFirst) weeklyRewardClaimed = 300;
      else if (merged.weeklyBestScore >= 4850) weeklyRewardClaimed = 180;
      else if (merged.weeklyBestScore >= 2500) weeklyRewardClaimed = 110;
      else if (merged.weeklyBestScore >= 800) weeklyRewardClaimed = 45;

      merged = settleWeeklyPeriod(merged, finishedFirst, weeklyRewardClaimed);
      saveProfile(merged);
    }

    let seasonBadgeAwarded: SeasonRankBadge | null = null;
    if (merged.vsSeasonId < currentVsSeason) {
      const settled = settleVsSeason(merged, currentVsSeason);
      merged = settled.nextProfile;
      seasonBadgeAwarded = settled.badge;
      saveProfile(merged);
    }

    return { profile: merged, weeklyRewardClaimed, seasonBadgeAwarded };
  } catch {
    // ADR-0003 / SEC-P0-03: Quarantine corrupt raw payload without silently overwriting STORAGE_KEY
    let corruptBackupSaved = false;
    if (raw) {
      try {
        localStorage.setItem(CORRUPT_BACKUP_KEY, raw);
        corruptBackupSaved = true;
      } catch {
        // Ignore storage quota errors
      }
    }
    const fresh = createDefaultProfile();
    return { profile: fresh, weeklyRewardClaimed: 0, seasonBadgeAwarded: null, corruptBackupSaved };
  }
}

export function saveProfile(profile: PlayerProfile): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(profile));
  } catch {
    // Ignore storage quota errors
  }
}
