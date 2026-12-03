import { VsRoomMode } from '../engine/types';

export type MmrFilterMode = 'same_league' | 'any' | 'higher_challenge';

export type VsEmoteId = 'applause' | 'fire' | 'sweat' | 'gg';

export interface VsEmoteSpec {
  id: VsEmoteId;
  label: string;
  shortLabel: string;
  accent: string;
}

export const VS_EMOTES: readonly VsEmoteSpec[] = [
  { id: 'applause', label: 'İyi Hamle!', shortLabel: 'İyi!', accent: '#38bdf8' },
  { id: 'fire', label: 'Alev Aldı!', shortLabel: 'Alev!', accent: '#f59e0b' },
  { id: 'sweat', label: 'Az Kaldı!', shortLabel: 'Eyvah!', accent: '#fb7185' },
  { id: 'gg', label: 'GG!', shortLabel: 'GG', accent: '#4ade80' },
];

export function isValidVsEmoteId(raw: unknown): raw is VsEmoteId {
  return raw === 'applause' || raw === 'fire' || raw === 'sweat' || raw === 'gg';
}

export function getVsEmoteById(id: VsEmoteId): VsEmoteSpec {
  return VS_EMOTES.find((e) => e.id === id) ?? VS_EMOTES[0];
}

export interface VsArenaTier {
  id: 'blitz_1000' | 'standard_1500' | 'master_2500' | 'legend_4000';
  name: string;
  targetScore: number;
  durationSeconds: number;
  /** Minimum MMR required to unlock this arena bracket */
  minMmrRequired: number;
  baseWinTrophies: number;
  maxSpeedMultiplier: number;
  maxConsolationTrophies: number;
  mmrWinBase: number;
  mmrLoss: number;
  onlineBase: number; // Realistic online players count in this bracket
  accent: string;
  tag: string;
}

export const VS_ARENA_TIERS: readonly VsArenaTier[] = [
  {
    id: 'blitz_1000',
    name: 'Hızlı Düello',
    targetScore: 1000,
    durationSeconds: 60,
    minMmrRequired: 0,
    baseWinTrophies: 6,
    maxSpeedMultiplier: 1.8,
    maxConsolationTrophies: 2,
    mmrWinBase: 14,
    mmrLoss: -12,
    onlineBase: 46,
    accent: '#38bdf8',
    tag: 'Hızlı',
  },
  {
    id: 'standard_1500',
    name: 'Standart Arena',
    targetScore: 1500,
    durationSeconds: 90,
    minMmrRequired: 0,
    baseWinTrophies: 10,
    maxSpeedMultiplier: 2.2,
    maxConsolationTrophies: 4,
    mmrWinBase: 18,
    mmrLoss: -15,
    onlineBase: 23,
    accent: '#4ade80',
    tag: 'Popüler',
  },
  {
    id: 'master_2500',
    name: 'Usta Müsabaka',
    targetScore: 2500,
    durationSeconds: 120,
    minMmrRequired: 300,
    baseWinTrophies: 18,
    maxSpeedMultiplier: 2.6,
    maxConsolationTrophies: 6,
    mmrWinBase: 22,
    mmrLoss: -19,
    onlineBase: 14,
    accent: '#fb923c',
    tag: 'Gümüş+ (300 MMR)',
  },
  {
    id: 'legend_4000',
    name: 'Efsane Finali',
    targetScore: 4000,
    durationSeconds: 150,
    minMmrRequired: 700,
    baseWinTrophies: 30,
    maxSpeedMultiplier: 3.0,
    maxConsolationTrophies: 10,
    mmrWinBase: 28,
    mmrLoss: -24,
    onlineBase: 7,
    accent: '#facc15',
    tag: 'Altın+ (700 MMR)',
  },
];

export interface MmrRangeOption {
  id: MmrFilterMode;
  label: string;
  subtitle: string;
  bonusMultiplier: number; // e.g. 1.25 for challenging higher MMR players
  ratingOffsetRange: [number, number];
}

export const MMR_RANGE_OPTIONS: readonly MmrRangeOption[] = [
  {
    id: 'same_league',
    label: 'Kendi Ligim',
    subtitle: '±200 MMR dengeli eşleşme',
    bonusMultiplier: 1.0,
    ratingOffsetRange: [-160, 160],
  },
  {
    id: 'any',
    label: 'Tüm Oyuncular',
    subtitle: 'En hızlı eşleşme',
    bonusMultiplier: 1.0,
    ratingOffsetRange: [-280, 340],
  },
  {
    id: 'higher_challenge',
    label: 'Üst Lig Meydan Okuma',
    subtitle: '+300 MMR zorlu rakip • +%25 Kupa Bonusu',
    bonusMultiplier: 1.25,
    ratingOffsetRange: [240, 480],
  },
];

export interface VsOpenRoom {
  code: string;
  hostName: string;
  hostRating: number;
  tierId: VsArenaTier['id'];
  players: number; // 1 / 2
  maxPlayers: number;
  isFriend?: boolean;
}

export const INITIAL_OPEN_ROOMS: readonly VsOpenRoom[] = [
  { code: 'KC-4821', hostName: 'YildirimKaan', hostRating: 820, tierId: 'standard_1500', players: 1, maxPlayers: 2 },
  { code: 'KC-9034', hostName: 'FirtinaEce', hostRating: 1180, tierId: 'master_2500', players: 1, maxPlayers: 2 },
  { code: 'KC-1752', hostName: 'HizliMert', hostRating: 410, tierId: 'blitz_1000', players: 1, maxPlayers: 2 },
  { code: 'KC-7390', hostName: 'SoraMatrix', hostRating: 1960, tierId: 'legend_4000', players: 1, maxPlayers: 2 },
];

export interface LiveVsMatchMeta {
  matchId: string;
  seed: number;
  opponentName: string;
  opponentRating: number;
  opponentCountry: string;
  opponentCrown?: string;
}

export interface VsMatchConfig {
  tier: VsArenaTier;
  mmrFilter: MmrRangeOption;
  roomCode?: string;
  roomMode?: VsRoomMode;
  forcedOpponentName?: string;
  forcedOpponentRating?: number;
  liveMatch?: LiveVsMatchMeta;
}

export function getVsTierById(id: VsArenaTier['id']): VsArenaTier {
  return VS_ARENA_TIERS.find((t) => t.id === id) ?? VS_ARENA_TIERS[1];
}

export function getMmrOptionById(id: MmrFilterMode): MmrRangeOption {
  return MMR_RANGE_OPTIONS.find((m) => m.id === id) ?? MMR_RANGE_OPTIONS[0];
}

export function generateRoomCode(): string {
  const digits = Math.floor(1000 + Math.random() * 9000);
  return `KC-${digits}`;
}

/**
 * Returns gently fluctuating live online player counts per target-score bracket
 * (e.g. "1.500 puanda 24 oyuncu çevrimiçi") for Phase 1; Phase 2 replaces with WebSocket presence.
 */
export function getOnlineCountForTier(tier: VsArenaTier, tick = 0): number {
  const wave = Math.round(Math.sin(tick * 0.7 + tier.targetScore * 0.01) * 3);
  return Math.max(2, tier.onlineBase + wave);
}
