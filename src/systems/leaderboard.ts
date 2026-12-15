import { getLeagueForRating } from '../engine/scoring';
import { PlayerProfile } from './economy';
import {
  clearCachedSessionToken,
  getCachedSessionToken,
  getOrCreateSessionToken,
  requestSessionToken,
  SESSION_HEADER_NAME,
} from './sessionClient';

export type LeaderboardTab = 'weekly' | 'global' | 'vs';

export interface LeaderboardEntry {
  id: string;
  username: string;
  country: string;
  flag: string;
  score: number;
  isSelf?: boolean;
  leagueBadge?: string;
  wins?: number;
  rewardPreview?: string;
}

export interface WeeklyPrizeTier {
  rankLabel: string;
  trophies: number;
  accent: string;
}

export const WEEKLY_PRIZE_TIERS: readonly WeeklyPrizeTier[] = [
  { rankLabel: '1. Sıra 🥇', trophies: 300, accent: '#facc15' },
  { rankLabel: '2. Sıra 🥈', trophies: 180, accent: '#cbd5e1' },
  { rankLabel: '3. Sıra 🥉', trophies: 110, accent: '#fb923c' },
  { rankLabel: 'İlk 10', trophies: 45, accent: '#38bdf8' },
  { rankLabel: 'İlk 50', trophies: 15, accent: '#a78bfa' },
];

const WEEKLY_SEED_PLAYERS: readonly Omit<LeaderboardEntry, 'isSelf'>[] = [
  { id: 'w1', username: 'KaanBlok', country: 'TR', flag: '🇹🇷', score: 6840 },
  { id: 'w2', username: 'NeonZeynep', country: 'TR', flag: '🇹🇷', score: 5920 },
  { id: 'w3', username: 'MertVortex', country: 'TR', flag: '🇹🇷', score: 4850 },
  { id: 'w4', username: 'AylinGrid', country: 'TR', flag: '🇹🇷', score: 3910 },
  { id: 'w5', username: 'EmreKubo', country: 'TR', flag: '🇹🇷', score: 3240 },
  { id: 'w6', username: 'SelinRush', country: 'TR', flag: '🇹🇷', score: 2560 },
  { id: 'w7', username: 'BurakPulse', country: 'TR', flag: '🇹🇷', score: 1840 },
  { id: 'w8', username: 'DenizSpark', country: 'TR', flag: '🇹🇷', score: 1210 },
  { id: 'w9', username: 'ArdaNova', country: 'TR', flag: '🇹🇷', score: 740 },
];

const TR_ALLTIME_PLAYERS: readonly Omit<LeaderboardEntry, 'isSelf'>[] = [
  { id: 'tr1', username: 'AnadoluKral', country: 'TR', flag: '🇹🇷', score: 24850 },
  { id: 'tr2', username: 'BosphorusPRO', country: 'TR', flag: '🇹🇷', score: 21300 },
  { id: 'tr3', username: 'KaanBlok', country: 'TR', flag: '🇹🇷', score: 18420 },
  { id: 'tr4', username: 'NeonZeynep', country: 'TR', flag: '🇹🇷', score: 15190 },
  { id: 'tr5', username: 'EgeStrateji', country: 'TR', flag: '🇹🇷', score: 12600 },
  { id: 'tr6', username: 'MertVortex', country: 'TR', flag: '🇹🇷', score: 9850 },
  { id: 'tr7', username: 'AylinGrid', country: 'TR', flag: '🇹🇷', score: 7420 },
  { id: 'tr8', username: 'SelinRush', country: 'TR', flag: '🇹🇷', score: 4950 },
  { id: 'tr9', username: 'DenizSpark', country: 'TR', flag: '🇹🇷', score: 2150 },
];

const GLOBAL_ALLTIME_PLAYERS: readonly Omit<LeaderboardEntry, 'isSelf'>[] = [
  { id: 'g1', username: 'SoraMatrix', country: 'JP', flag: '🇯🇵', score: 42900 },
  { id: 'g2', username: 'MinhoBlocks', country: 'KR', flag: '🇰🇷', score: 38450 },
  { id: 'g3', username: 'NovaClara', country: 'DE', flag: '🇩🇪', score: 33120 },
  { id: 'g4', username: 'AnadoluKral', country: 'TR', flag: '🇹🇷', score: 24850 },
  { id: 'g5', username: 'PixelMateo', country: 'BR', flag: '🇧🇷', score: 22600 },
  { id: 'g6', username: 'VexHunter', country: 'US', flag: '🇺🇸', score: 19300 },
  { id: 'g7', username: 'LunaTile', country: 'FR', flag: '🇫🇷', score: 14780 },
  { id: 'g8', username: 'KaanBlok', country: 'TR', flag: '🇹🇷', score: 11200 },
  { id: 'g9', username: 'EchoGrid', country: 'GB', flag: '🇬🇧', score: 6300 },
];

const VS_LEAGUE_PLAYERS: readonly Omit<LeaderboardEntry, 'isSelf'>[] = [
  { id: 'v1', username: 'YildirimKaan', country: 'TR', flag: '🇹🇷', score: 4380, wins: 142 },
  { id: 'v2', username: 'SoraMatrix', country: 'JP', flag: '🇯🇵', score: 3520, wins: 114 },
  { id: 'v3', username: 'FirtinaEce', country: 'TR', flag: '🇹🇷', score: 2680, wins: 86 },
  { id: 'v4', username: 'KuboTitan', country: 'DE', flag: '🇩🇪', score: 1940, wins: 61 },
  { id: 'v5', username: 'HizliMert', country: 'TR', flag: '🇹🇷', score: 1320, wins: 44 },
  { id: 'v6', username: 'BlitzYaren', country: 'TR', flag: '🇹🇷', score: 860, wins: 27 },
  { id: 'v7', username: 'CemDuel', country: 'TR', flag: '🇹🇷', score: 490, wins: 16 },
  { id: 'v8', username: 'KuzeyGrid', country: 'TR', flag: '🇹🇷', score: 220, wins: 7 },
  { id: 'v9', username: 'TunaBlok', country: 'TR', flag: '🇹🇷', score: 110, wins: 3 },
];

export function getWeeklyRewardForRank(rank: number): number {
  if (rank === 1) return 300;
  if (rank === 2) return 180;
  if (rank === 3) return 110;
  if (rank <= 10) return 45;
  if (rank <= 50) return 15;
  return 0;
}

export function buildLeaderboard(tab: LeaderboardTab, profile: PlayerProfile): LeaderboardEntry[] {
  const selfFlag = profile.country === 'TR' ? '🇹🇷' : '🌍';

  if (tab === 'weekly') {
    const entries: LeaderboardEntry[] = [
      ...WEEKLY_SEED_PLAYERS,
      {
        id: profile.id,
        username: profile.username,
        country: profile.country,
        flag: selfFlag,
        score: profile.weeklyBestScore,
        isSelf: true,
      },
    ];
    entries.sort((a, b) => b.score - a.score);
    return entries.map((e, idx) => ({
      ...e,
      rewardPreview: `+${getWeeklyRewardForRank(idx + 1)} 🏆`,
    }));
  }

  if (tab === 'global') {
    const entries: LeaderboardEntry[] = [
      ...GLOBAL_ALLTIME_PLAYERS,
      {
        id: profile.id,
        username: profile.username,
        country: profile.country,
        flag: selfFlag,
        score: profile.bestClassicScore,
        isSelf: true,
      },
    ];
    entries.sort((a, b) => b.score - a.score);
    return entries;
  }

  // VS League Leaderboard
  const entries: LeaderboardEntry[] = [
    ...VS_LEAGUE_PLAYERS,
    {
      id: profile.id,
      username: profile.username,
      country: profile.country,
      flag: selfFlag,
      score: profile.vsRating,
      wins: profile.vsWins,
      isSelf: true,
    },
  ];
  entries.sort((a, b) => b.score - a.score);
  return entries.map((e) => {
    const league = getLeagueForRating(e.score);
    return {
      ...e,
      leagueBadge: `${league.badge} ${league.name.replace(' Ligi', '')}`,
      rewardPreview: `+${league.weeklyRewardTrophies} 🏆`,
    };
  });
}

export async function getLeaderboardSessionToken(
  playerId: string,
  apiBase = '',
  options?: { forceRefresh?: boolean; signal?: AbortSignal }
): Promise<string | null> {
  return getOrCreateSessionToken(apiBase, playerId, options);
}

export async function submitLeaderboardScoreWithSession(params: {
  apiBase?: string;
  profile: Pick<PlayerProfile, 'id' | 'username' | 'country'>;
  score: number;
  signal?: AbortSignal;
}): Promise<{ ok: boolean; status: number }> {
  if (typeof fetch !== 'function') {
    return { ok: false, status: 0 };
  }
  const base = (params.apiBase ?? '').trim().replace(/\/$/, '');
  const postScore = async (sessionToken: string | null) => {
    const headers: Record<string, string> = { 'Content-Type': 'application/json' };
    if (sessionToken) {
      headers[SESSION_HEADER_NAME] = sessionToken;
    }
    return fetch(`${base}/api/leaderboard/submit`, {
      method: 'POST',
      headers,
      body: JSON.stringify({
        playerId: params.profile.id,
        username: params.profile.username,
        country: params.profile.country,
        score: params.score,
      }),
      signal: params.signal,
    });
  };

  let token = getCachedSessionToken(params.profile.id);
  if (!token) {
    token = await requestSessionToken(base, params.profile.id, params.signal);
  }
  let res = await postScore(token);
  if (res.status === 401) {
    clearCachedSessionToken(params.profile.id);
    const freshToken = await requestSessionToken(base, params.profile.id, params.signal);
    if (freshToken) {
      res = await postScore(freshToken);
    }
  }
  return { ok: res.ok, status: res.status };
}
