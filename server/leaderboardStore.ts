import fs from 'node:fs';
import path from 'node:path';
import { calculateSeasonSoftResetMmr, getLeagueForRating } from '../src/engine/scoring';
import { getVsSeasonId, getWeeklyPeriodId } from '../src/systems/economy';
import { getWeeklyRewardForRank, LeaderboardEntry, LeaderboardTab } from '../src/systems/leaderboard';
import { CloudKvConfig, cloudKvGet, cloudKvSet, isCloudKvConfigured } from './cloudKv';
import { isValidPlayerId, normalizePlayerIdKey } from './sessionAuth';

export const MAX_CLASSIC_SCORE = 2_000_000;

function sanitizeUsername(raw: unknown): string {
  if (typeof raw !== 'string') return 'Oyuncu';
  return raw.replace(/[\u0000-\u001f\u007f<>]/g, '').trim().slice(0, 20) || 'Oyuncu';
}

function sanitizeCountry(raw: unknown): string {
  if (typeof raw !== 'string') return 'TR';
  const cleaned = raw.trim().toUpperCase().replace(/[^A-Z]/g, '').slice(0, 6);
  return cleaned || 'TR';
}

interface PersistedData {
  periodId: string;
  vsSeasonId: string;
  weekly: LeaderboardEntry[];
  global: LeaderboardEntry[];
  vs: LeaderboardEntry[];
}

const DATA_DIR = path.resolve(process.cwd(), 'server', 'data');
const DEFAULT_DATA_FILE = path.join(DATA_DIR, 'leaderboard.json');

const SEED_WEEKLY: LeaderboardEntry[] = [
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

const SEED_GLOBAL: LeaderboardEntry[] = [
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

const SEED_VS: LeaderboardEntry[] = [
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

function flagForCountry(country: string): string {
  return country === 'TR' ? '🇹🇷' : '🌍';
}

export class LeaderboardStore {
  private data: PersistedData;
  private dataFile: string;
  private cloudKey: string;
  private cloudConfig?: Partial<CloudKvConfig>;

  constructor(
    dataFile = DEFAULT_DATA_FILE,
    options?: { cloudKey?: string; cloudConfig?: Partial<CloudKvConfig> }
  ) {
    this.dataFile = dataFile;
    this.cloudKey = options?.cloudKey ?? 'kuboclash:leaderboard:v1';
    this.cloudConfig = options?.cloudConfig;
    this.data = this.load();
    this.ensureWeeklyPeriod();
    this.ensureVsSeason();
  }

  public async syncFromCloud(): Promise<boolean> {
    if (!isCloudKvConfigured(this.cloudConfig)) return false;
    const remote = await cloudKvGet<Partial<PersistedData>>(this.cloudKey, this.cloudConfig);
    if (remote && remote.weekly && remote.global && remote.vs && remote.periodId) {
      this.data = {
        periodId: remote.periodId,
        vsSeasonId: remote.vsSeasonId ?? getVsSeasonId(),
        weekly: remote.weekly,
        global: remote.global,
        vs: remote.vs,
      };
      this.ensureWeeklyPeriod();
      this.ensureVsSeason();
      this.writeLocalFile();
      return true;
    }
    // Seed cloud on first-ever startup
    await cloudKvSet(this.cloudKey, this.data, this.cloudConfig);
    return true;
  }

  private load(): PersistedData {
    try {
      if (fs.existsSync(this.dataFile)) {
        const raw = fs.readFileSync(this.dataFile, 'utf8');
        const parsed = JSON.parse(raw) as Partial<PersistedData>;
        if (parsed.weekly && parsed.global && parsed.vs && parsed.periodId) {
          return {
            periodId: parsed.periodId,
            vsSeasonId: parsed.vsSeasonId ?? getVsSeasonId(),
            weekly: parsed.weekly,
            global: parsed.global,
            vs: parsed.vs,
          };
        }
      }
    } catch {
      // Fall back to defaults on corrupt file
    }
    return {
      periodId: getWeeklyPeriodId(),
      vsSeasonId: getVsSeasonId(),
      weekly: [...SEED_WEEKLY],
      global: [...SEED_GLOBAL],
      vs: [...SEED_VS],
    };
  }

  private writeLocalFile() {
    try {
      fs.mkdirSync(path.dirname(this.dataFile), { recursive: true });
      const serialized = JSON.stringify(this.data, null, 2);
      const tmpFile = `${this.dataFile}.${process.pid}.${Date.now()}.tmp`;
      fs.writeFileSync(tmpFile, serialized, 'utf8');
      try {
        fs.renameSync(tmpFile, this.dataFile);
      } catch {
        fs.writeFileSync(this.dataFile, serialized, 'utf8');
        try {
          fs.unlinkSync(tmpFile);
        } catch {
          // Ignore cleanup errors
        }
      }
    } catch {
      // Ignore write failures in read-only environments
    }
  }

  private save() {
    this.writeLocalFile();
    if (isCloudKvConfigured(this.cloudConfig)) {
      void cloudKvSet(this.cloudKey, this.data, this.cloudConfig);
    }
  }

  private ensureWeeklyPeriod() {
    const current = getWeeklyPeriodId();
    if (this.data.periodId !== current) {
      this.data.periodId = current;
      this.data.weekly = [...SEED_WEEKLY];
      this.save();
    }
  }

  private ensureVsSeason(targetSeasonId = getVsSeasonId()) {
    if (this.data.vsSeasonId < targetSeasonId) {
      this.data.vsSeasonId = targetSeasonId;
      this.data.vs = this.data.vs
        .map((entry) => ({
          ...entry,
          score: calculateSeasonSoftResetMmr(entry.score),
          wins: 0,
        }))
        .sort((a, b) => b.score - a.score);
      this.save();
    }
  }

  public rolloverVsSeason(nextSeasonId: string) {
    this.ensureVsSeason(nextSeasonId);
  }

  private upsertEntry(
    list: LeaderboardEntry[],
    playerId: string,
    username: string,
    country: string,
    score: number,
    takeMax: boolean,
    wins?: number
  ) {
    const cleanName = sanitizeUsername(username);
    const cleanCountry = sanitizeCountry(country);
    const flag = flagForCountry(cleanCountry);
    const targetKey = normalizePlayerIdKey(playerId);
    const existing = list.find((e) => normalizePlayerIdKey(e.id) === targetKey);
    if (existing) {
      existing.username = cleanName;
      existing.country = cleanCountry;
      existing.flag = flag;
      existing.score = takeMax ? Math.max(existing.score, score) : score;
      if (wins !== undefined) existing.wins = wins;
    } else {
      list.push({
        id: playerId,
        username: cleanName,
        country: cleanCountry,
        flag,
        score,
        ...(wins !== undefined ? { wins } : {}),
      });
    }
    list.sort((a, b) => b.score - a.score);
  }

  public submitClassicScore(input: {
    playerId: string;
    username: string;
    country: string;
    score: number;
  }): { ok: boolean; weeklyRank: number; globalRank: number; error?: string } {
    this.ensureWeeklyPeriod();
    if (!isValidPlayerId(input.playerId)) {
      return { ok: false, weeklyRank: -1, globalRank: -1, error: 'Invalid playerId' };
    }
    if (
      typeof input.score !== 'number' ||
      !Number.isFinite(input.score) ||
      !Number.isInteger(input.score) ||
      input.score < 0 ||
      input.score > MAX_CLASSIC_SCORE
    ) {
      return { ok: false, weeklyRank: -1, globalRank: -1, error: 'Invalid score range' };
    }

    const playerId = input.playerId.trim();
    const targetKey = normalizePlayerIdKey(playerId);

    this.upsertEntry(this.data.weekly, playerId, input.username, input.country, input.score, true);
    this.upsertEntry(this.data.global, playerId, input.username, input.country, input.score, true);
    this.save();

    const weeklyRank = this.data.weekly.findIndex((e) => normalizePlayerIdKey(e.id) === targetKey) + 1;
    const globalRank = this.data.global.findIndex((e) => normalizePlayerIdKey(e.id) === targetKey) + 1;
    return { ok: true, weeklyRank, globalRank };
  }

  public getVsPlayer(playerId: string): {
    id: string;
    username: string;
    country: string;
    vsRating: number;
    vsWins: number;
  } | null {
    this.ensureVsSeason();
    const cleanId = playerId.trim();
    if (!cleanId) return null;
    const targetKey = isValidPlayerId(cleanId)
      ? normalizePlayerIdKey(cleanId)
      : cleanId.toUpperCase();
    const hit = this.data.vs.find((e) => {
      const entryKey = isValidPlayerId(e.id)
        ? normalizePlayerIdKey(e.id)
        : e.id.trim().toUpperCase();
      return entryKey === targetKey;
    });
    if (!hit) return null;
    return {
      id: hit.id,
      username: hit.username,
      country: hit.country,
      vsRating: hit.score,
      vsWins: hit.wins ?? 0,
    };
  }

  public submitVsRating(input: {
    playerId: string;
    username: string;
    country: string;
    vsRating: number;
    vsWins: number;
  }) {
    this.ensureVsSeason();
    if (!isValidPlayerId(input.playerId)) return;
    const rawRating = Number(input.vsRating);
    const rawWins = Number(input.vsWins);
    const rating = Number.isFinite(rawRating) ? Math.max(0, Math.floor(rawRating)) : 0;
    const wins = Number.isFinite(rawWins) ? Math.max(0, Math.floor(rawWins)) : 0;
    this.upsertEntry(
      this.data.vs,
      input.playerId.trim(),
      input.username,
      input.country,
      rating,
      false,
      wins
    );
    this.save();
  }

  public getPlayerLeaderboardSummary(playerId: string): {
    id: string;
    username: string;
    country: string;
    flag: string;
    weeklyScore: number | null;
    weeklyRank: number | null;
    globalBestScore: number | null;
    globalRank: number | null;
    vsRating: number | null;
    vsRank: number | null;
    vsWins: number;
  } | null {
    this.ensureWeeklyPeriod();
    this.ensureVsSeason();
    const target = playerId.trim().toUpperCase();
    const findRanked = (list: LeaderboardEntry[]) => {
      const sorted = [...list].sort((a, b) => b.score - a.score);
      const idx = sorted.findIndex((e) => e.id.trim().toUpperCase() === target);
      return idx >= 0 ? { entry: sorted[idx], rank: idx + 1 } : null;
    };

    const weeklyHit = findRanked(this.data.weekly);
    const globalHit = findRanked(this.data.global);
    const vsHit = findRanked(this.data.vs);
    const sample = vsHit?.entry ?? weeklyHit?.entry ?? globalHit?.entry;
    if (!sample) return null;

    return {
      id: sample.id,
      username: sample.username,
      country: sample.country,
      flag: sample.flag,
      weeklyScore: weeklyHit ? weeklyHit.entry.score : null,
      weeklyRank: weeklyHit ? weeklyHit.rank : null,
      globalBestScore: globalHit ? globalHit.entry.score : null,
      globalRank: globalHit ? globalHit.rank : null,
      vsRating: vsHit ? vsHit.entry.score : null,
      vsRank: vsHit ? vsHit.rank : null,
      vsWins: vsHit?.entry.wins ?? 0,
    };
  }

  public getLeaderboard(
    tab: LeaderboardTab,
    selfPlayerId?: string
  ): { periodId: string; vsSeasonId: string; entries: LeaderboardEntry[] } {
    this.ensureWeeklyPeriod();
    this.ensureVsSeason();

    const selfKey = selfPlayerId && isValidPlayerId(selfPlayerId)
      ? normalizePlayerIdKey(selfPlayerId)
      : selfPlayerId?.trim().toUpperCase();

    if (tab === 'weekly') {
      const sorted = [...this.data.weekly].sort((a, b) => b.score - a.score).slice(0, 50);
      return {
        periodId: this.data.periodId,
        vsSeasonId: this.data.vsSeasonId,
        entries: sorted.map((e, idx) => ({
          ...e,
          isSelf: selfKey ? normalizePlayerIdKey(e.id) === selfKey : false,
          rewardPreview: `+${getWeeklyRewardForRank(idx + 1)} 🏆`,
        })),
      };
    }

    if (tab === 'global') {
      const sorted = [...this.data.global].sort((a, b) => b.score - a.score).slice(0, 50);
      return {
        periodId: this.data.periodId,
        vsSeasonId: this.data.vsSeasonId,
        entries: sorted.map((e) => ({
          ...e,
          isSelf: selfKey ? normalizePlayerIdKey(e.id) === selfKey : false,
        })),
      };
    }

    const sorted = [...this.data.vs].sort((a, b) => b.score - a.score).slice(0, 50);
    return {
      periodId: this.data.periodId,
      vsSeasonId: this.data.vsSeasonId,
      entries: sorted.map((e) => {
        const league = getLeagueForRating(e.score);
        return {
          ...e,
          isSelf: selfKey ? normalizePlayerIdKey(e.id) === selfKey : false,
          leagueBadge: `${league.badge} ${league.name.replace(' Ligi', '')}`,
          rewardPreview: `+${league.weeklyRewardTrophies} 🏆`,
        };
      }),
    };
  }
}
