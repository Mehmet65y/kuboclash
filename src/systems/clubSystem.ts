import { AbilityType } from '../engine/types';
import { getWeeklyPeriodId, type PlayerProfile } from './economy';

export interface ClubMember {
  id: string;
  username: string;
  vsRating: number;
  weeklyLines: number;
  isPlayer: boolean;
  role: 'Başkan' | 'Üye';
}

export interface ClubState {
  id: string;
  code: string;
  name: string;
  motto?: string;
  emblemColor?: string;
  minTrophies?: number;
  joinPolicy?: 'open' | 'approval';
  weeklyPeriodId: string;
  weeklyTargetLines: number;
  rewardTrophies: number;
  rewardAbility: AbilityType;
  rewardAbilityCount: number;
  rewardAbilityLabel: string;
  members: ClubMember[];
  chestClaimed: boolean;
}

export interface CustomClubSettingsPatch {
  name?: string;
  motto?: string;
  emblemColor?: string;
  minTrophies?: number;
  joinPolicy?: 'open' | 'approval';
}

export interface PresetClubOption {
  id: string;
  code: string;
  name: string;
  motto: string;
  baseMembers: Array<{ id: string; username: string; vsRating: number; weeklyLines: number; role: 'Başkan' | 'Üye' }>;
}

export const CLUB_WEEKLY_TARGET_LINES = 140;
export const CLUB_CHEST_TROPHIES = 120;

export const PRESET_CLUBS: readonly PresetClubOption[] = [
  {
    id: 'club_anadolu',
    code: 'CLB-ANK1',
    name: 'Anadolu Küpleri',
    motto: 'Her akşam ortak sandık hedefi!',
    baseMembers: [
      { id: 'BOT-ANK1', username: 'YildirimKaan', vsRating: 1120, weeklyLines: 38, role: 'Başkan' },
      { id: 'BOT-ANK2', username: 'FirtinaEce', vsRating: 1280, weeklyLines: 34, role: 'Üye' },
      { id: 'BOT-ANK3', username: 'HizliMert', vsRating: 740, weeklyLines: 22, role: 'Üye' },
      { id: 'BOT-ANK4', username: 'BlitzYaren', vsRating: 890, weeklyLines: 19, role: 'Üye' },
    ],
  },
  {
    id: 'club_zumrut',
    code: 'CLB-ZMR2',
    name: 'Zümrüt Muhafızlar',
    motto: 'Kombo ustalarının buluşma noktası',
    baseMembers: [
      { id: 'BOT-ZMR1', username: 'SoraMatrix', vsRating: 1920, weeklyLines: 42, role: 'Başkan' },
      { id: 'BOT-ZMR2', username: 'KuboTitan', vsRating: 1510, weeklyLines: 31, role: 'Üye' },
      { id: 'BOT-ZMR3', username: 'NovaClara', vsRating: 980, weeklyLines: 24, role: 'Üye' },
      { id: 'BOT-ZMR4', username: 'ArdaVortex', vsRating: 860, weeklyLines: 18, role: 'Üye' },
    ],
  },
  {
    id: 'club_yildirim',
    code: 'CLB-YLD3',
    name: 'Yıldırım Takımı',
    motto: 'Hızlı 1v1 ve yüksek seri',
    baseMembers: [
      { id: 'BOT-YLD1', username: 'AtlasPeak', vsRating: 1440, weeklyLines: 35, role: 'Başkan' },
      { id: 'BOT-YLD2', username: 'DefneGold', vsRating: 1090, weeklyLines: 29, role: 'Üye' },
      { id: 'BOT-YLD3', username: 'EkinSpark', vsRating: 780, weeklyLines: 21, role: 'Üye' },
    ],
  },
];

export function syncClubState(
  club: ClubState | null | undefined,
  profile: PlayerProfile,
  now = new Date()
): ClubState | null {
  if (!club) return null;
  const periodId = getWeeklyPeriodId(now);
  const alreadyClaimedThisWeek = (profile.claimedClubChestPeriods ?? []).includes(periodId);
  const members = club.members.map((m) =>
    m.isPlayer
      ? { ...m, id: profile.id, username: profile.username, vsRating: profile.vsRating }
      : m
  );

  if (club.weeklyPeriodId !== periodId) {
    return {
      ...club,
      weeklyPeriodId: periodId,
      chestClaimed: alreadyClaimedThisWeek,
      members: members.map((m) => ({
        ...m,
        weeklyLines: m.isPlayer ? 0 : Math.max(8, Math.floor(m.weeklyLines * 0.4)),
      })),
    };
  }

  return {
    ...club,
    chestClaimed: club.chestClaimed || alreadyClaimedThisWeek,
    members,
  };
}

export function joinPresetClub(
  profile: PlayerProfile,
  clubId: string,
  now = new Date()
): ClubState | null {
  const preset = PRESET_CLUBS.find((c) => c.id === clubId);
  if (!preset) return null;

  const members: ClubMember[] = [
    ...preset.baseMembers.map((m) => ({ ...m, isPlayer: false })),
    {
      id: profile.id,
      username: profile.username,
      vsRating: profile.vsRating,
      weeklyLines: 0,
      isPlayer: true,
      role: 'Üye',
    },
  ];

  const periodId = getWeeklyPeriodId(now);
  const alreadyClaimed = (profile.claimedClubChestPeriods ?? []).includes(periodId);
  return {
    id: preset.id,
    code: preset.code,
    name: preset.name,
    weeklyPeriodId: periodId,
    weeklyTargetLines: CLUB_WEEKLY_TARGET_LINES,
    rewardTrophies: CLUB_CHEST_TROPHIES,
    rewardAbility: 'bomb',
    rewardAbilityCount: 1,
    rewardAbilityLabel: '+1 Bomba',
    members,
    chestClaimed: alreadyClaimed,
  };
}

export function createCustomClub(
  profile: PlayerProfile,
  rawName: string,
  now = new Date()
): ClubState | null {
  const cleanName = rawName.trim().slice(0, 24);
  if (cleanName.length < 3) return null;

  const codeSuffix = profile.id.replace('KC-', '').slice(0, 4) || '1001';
  const starterMembers: ClubMember[] = [
    {
      id: profile.id,
      username: profile.username,
      vsRating: profile.vsRating,
      weeklyLines: 0,
      isPlayer: true,
      role: 'Başkan',
    },
  ];

  return {
    id: `club_${Date.now()}`,
    code: `CLB-${codeSuffix}`,
    name: cleanName,
    weeklyPeriodId: getWeeklyPeriodId(now),
    weeklyTargetLines: CLUB_WEEKLY_TARGET_LINES,
    rewardTrophies: CLUB_CHEST_TROPHIES,
    rewardAbility: 'bomb',
    rewardAbilityCount: 1,
    rewardAbilityLabel: '+1 Bomba',
    members: starterMembers,
    chestClaimed: false,
  };
}

export function updateCustomClubSettings(
  club: ClubState | null | undefined,
  leaderProfileId: string,
  patch: CustomClubSettingsPatch
): ClubState | null {
  if (!club) return null;
  const isLeader = club.members.some(
    (m) => m.id === leaderProfileId && m.role === 'Başkan'
  );
  if (!isLeader) return null;

  let nextName = club.name;
  if (patch.name !== undefined) {
    const cleanName = patch.name.trim().slice(0, 24);
    if (cleanName.length >= 3) {
      nextName = cleanName;
    }
  }

  const nextMotto =
    patch.motto !== undefined ? patch.motto.trim().slice(0, 60) : club.motto;

  const nextEmblemColor =
    patch.emblemColor !== undefined && patch.emblemColor.trim().length > 0
      ? patch.emblemColor.trim()
      : club.emblemColor;

  const nextMinTrophies =
    patch.minTrophies !== undefined
      ? Math.max(0, Math.floor(Number(patch.minTrophies) || 0))
      : club.minTrophies;

  const nextJoinPolicy =
    patch.joinPolicy === 'open' || patch.joinPolicy === 'approval'
      ? patch.joinPolicy
      : club.joinPolicy;

  return {
    ...club,
    name: nextName,
    ...(nextMotto !== undefined ? { motto: nextMotto } : {}),
    ...(nextEmblemColor !== undefined ? { emblemColor: nextEmblemColor } : {}),
    ...(nextMinTrophies !== undefined ? { minTrophies: nextMinTrophies } : {}),
    ...(nextJoinPolicy !== undefined ? { joinPolicy: nextJoinPolicy } : {}),
  };
}

export function kickClubMember(
  club: ClubState | null | undefined,
  leaderProfileId: string,
  targetMemberId: string
): ClubState | null {
  if (!club) return null;
  const isLeader = club.members.some(
    (m) => m.id === leaderProfileId && m.role === 'Başkan'
  );
  if (!isLeader) return null;

  const target = club.members.find((m) => m.id === targetMemberId);
  if (!target || target.id === leaderProfileId || target.isPlayer || target.role === 'Başkan') {
    return null;
  }

  return {
    ...club,
    members: club.members.filter((m) => m.id !== targetMemberId),
  };
}

export function getClubTotalLines(club: ClubState | null | undefined): number {
  if (!club) return 0;
  return club.members.reduce((sum, m) => sum + m.weeklyLines, 0);
}

export function isClubChestReady(club: ClubState | null | undefined): boolean {
  if (!club || club.chestClaimed) return false;
  return getClubTotalLines(club) >= club.weeklyTargetLines;
}

export function recordClubLines(
  profile: PlayerProfile,
  linesCleared: number,
  now = new Date()
): { nextProfile: PlayerProfile; chestJustUnlocked: boolean } {
  const synced = syncClubState(profile.club, profile, now);
  if (!synced || linesCleared <= 0) {
    return { nextProfile: profile, chestJustUnlocked: false };
  }

  const prevTotal = getClubTotalLines(synced);
  const nextMembers = synced.members.map((m, idx) => {
    if (m.isPlayer) {
      return { ...m, weeklyLines: m.weeklyLines + linesCleared };
    }
    // Simulate organic teammate contribution on player activity
    if (idx === 0 && linesCleared >= 2) {
      return { ...m, weeklyLines: m.weeklyLines + 1 };
    }
    return m;
  });

  const nextClub: ClubState = {
    ...synced,
    members: nextMembers,
  };
  const nextTotal = getClubTotalLines(nextClub);
  const chestJustUnlocked =
    !nextClub.chestClaimed &&
    prevTotal < nextClub.weeklyTargetLines &&
    nextTotal >= nextClub.weeklyTargetLines;

  return {
    chestJustUnlocked,
    nextProfile: {
      ...profile,
      club: nextClub,
    },
  };
}

export function claimClubChestReward(
  profile: PlayerProfile,
  now = new Date()
): { nextProfile: PlayerProfile; trophies: number; abilityLabel: string } | null {
  const synced = syncClubState(profile.club, profile, now);
  if (!synced || !isClubChestReady(synced)) return null;
  const periodId = synced.weeklyPeriodId;
  const claimedPeriods = profile.claimedClubChestPeriods ?? [];
  if (claimedPeriods.includes(periodId)) return null;

  const nextAbilities = {
    ...profile.abilities,
    [synced.rewardAbility]:
      (profile.abilities[synced.rewardAbility] ?? 0) + synced.rewardAbilityCount,
  };

  return {
    trophies: synced.rewardTrophies,
    abilityLabel: synced.rewardAbilityLabel,
    nextProfile: {
      ...profile,
      trophies: profile.trophies + synced.rewardTrophies,
      abilities: nextAbilities,
      claimedClubChestPeriods: [...claimedPeriods, periodId],
      club: {
        ...synced,
        chestClaimed: true,
      },
    },
  };
}
