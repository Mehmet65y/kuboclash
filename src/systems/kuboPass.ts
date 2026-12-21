import { AbilityType } from '../engine/types';
import { getVsSeasonId, type PlayerProfile } from './economy';
import type { BlockSkinStyle } from './themes';

export const KUBO_PASS_GOLD_COST = 450;
export const KUBO_PASS_XP_PER_TIER = 120;
export const KUBO_PASS_MAX_TIER = 20;

export interface KuboPassReward {
  kind: 'trophies' | 'ability' | 'skin' | 'crown' | 'theme';
  label: string;
  trophies?: number;
  ability?: AbilityType;
  abilityCount?: number;
  skinId?: BlockSkinStyle;
  crownId?: string;
  themeId?: string;
}

export interface KuboPassTierSpec {
  tier: number;
  xpRequired: number;
  freeReward: KuboPassReward;
  goldReward: KuboPassReward;
}

export interface KuboPassState {
  seasonId: string;
  xp: number;
  goldUnlocked: boolean;
  claimedFreeTiers: number[];
  claimedGoldTiers: number[];
  maxSeenSeasonId?: string;
}

export const KUBO_PASS_TIERS: readonly KuboPassTierSpec[] = Array.from(
  { length: KUBO_PASS_MAX_TIER },
  (_, idx) => {
    const tier = idx + 1;
    const xpRequired = tier * KUBO_PASS_XP_PER_TIER;

    const freeReward: KuboPassReward =
      tier === 20
        ? { kind: 'trophies', label: '150 Kupa', trophies: 150 }
        : tier % 5 === 0
          ? { kind: 'ability', label: '1× Bomba', ability: 'bomb', abilityCount: 1 }
          : tier % 3 === 0
            ? { kind: 'ability', label: '1× Döndür', ability: 'rotate', abilityCount: 1 }
            : { kind: 'trophies', label: `${10 + tier * 2} Kupa`, trophies: 10 + tier * 2 };

    let goldReward: KuboPassReward;
    if (tier === 5) {
      goldReward = { kind: 'skin', label: 'Kristal Bloklar', skinId: 'crystal' };
    } else if (tier === 10) {
      goldReward = { kind: 'skin', label: 'Zümrüt Bloklar', skinId: 'emerald' };
    } else if (tier === 15) {
      goldReward = { kind: 'skin', label: 'Altın Bloklar', skinId: 'gold' };
    } else if (tier === 20) {
      goldReward = { kind: 'theme', label: 'Aurora Demirhanesi', themeId: 'aurora-forge' };
    } else if (tier % 4 === 0) {
      goldReward = { kind: 'ability', label: '2× Bomba', ability: 'bomb', abilityCount: 2 };
    } else if (tier % 2 === 0) {
      goldReward = { kind: 'ability', label: '2× Yenile', ability: 'reroll', abilityCount: 2 };
    } else {
      goldReward = { kind: 'trophies', label: `${13 + tier * 2} Kupa`, trophies: 13 + tier * 2 };
    }

    return { tier, xpRequired, freeReward, goldReward };
  }
);

export function createInitialKuboPassState(seasonId = getVsSeasonId()): KuboPassState {
  return {
    seasonId,
    xp: 0,
    goldUnlocked: false,
    claimedFreeTiers: [],
    claimedGoldTiers: [],
  };
}

export function syncKuboPassState(
  state: KuboPassState | undefined,
  seasonId = getVsSeasonId()
): KuboPassState {
  if (!state) {
    return { ...createInitialKuboPassState(seasonId), maxSeenSeasonId: seasonId };
  }
  const maxSeen =
    typeof state.maxSeenSeasonId === 'string' && state.maxSeenSeasonId > state.seasonId
      ? state.maxSeenSeasonId
      : state.seasonId;
  // ADR-0003 / PROP-05: Block backward clock shift from resetting season track
  if (seasonId <= maxSeen) {
    return {
      seasonId: state.seasonId,
      xp: Math.max(0, Math.floor(state.xp || 0)),
      goldUnlocked: Boolean(state.goldUnlocked),
      claimedFreeTiers: Array.isArray(state.claimedFreeTiers) ? [...state.claimedFreeTiers] : [],
      claimedGoldTiers: Array.isArray(state.claimedGoldTiers) ? [...state.claimedGoldTiers] : [],
      maxSeenSeasonId: maxSeen,
    };
  }
  return { ...createInitialKuboPassState(seasonId), maxSeenSeasonId: seasonId };
}

export function getKuboPassLevel(xp: number): number {
  return Math.min(KUBO_PASS_MAX_TIER, Math.floor(Math.max(0, xp) / KUBO_PASS_XP_PER_TIER));
}

export function calculatePassXpGain(ev: {
  score: number;
  linesCleared: number;
  won?: boolean;
}): number {
  const raw = Math.floor(ev.linesCleared * 12 + ev.score / 85 + (ev.won ? 40 : 12));
  return Math.max(15, Math.min(240, raw));
}

export function awardKuboPassXp(
  profile: PlayerProfile,
  ev: { score: number; linesCleared: number; won?: boolean },
  seasonId = getVsSeasonId()
): { nextProfile: PlayerProfile; xpGained: number; newLevel: number; leveledUp: boolean } {
  const synced = syncKuboPassState(profile.kuboPass, seasonId);
  const prevLevel = getKuboPassLevel(synced.xp);
  const xpGained = calculatePassXpGain(ev);
  const nextXp = Math.min(KUBO_PASS_MAX_TIER * KUBO_PASS_XP_PER_TIER + 120, synced.xp + xpGained);
  const newLevel = getKuboPassLevel(nextXp);

  return {
    xpGained,
    newLevel,
    leveledUp: newLevel > prevLevel,
    nextProfile: {
      ...profile,
      kuboPass: {
        ...synced,
        xp: nextXp,
      },
    },
  };
}

export function unlockKuboPassGold(
  profile: PlayerProfile,
  seasonId = getVsSeasonId()
): PlayerProfile | null {
  const synced = syncKuboPassState(profile.kuboPass, seasonId);
  if (synced.goldUnlocked || profile.trophies < KUBO_PASS_GOLD_COST) return null;
  return {
    ...profile,
    trophies: profile.trophies - KUBO_PASS_GOLD_COST,
    kuboPass: {
      ...synced,
      goldUnlocked: true,
    },
  };
}

function applyPassReward(profile: PlayerProfile, reward: KuboPassReward): PlayerProfile {
  let nextTrophies = profile.trophies;
  const nextAbilities = { ...profile.abilities };
  let nextSkins = profile.unlockedBlockSkins;
  let nextThemes = profile.unlockedThemes;

  if (reward.kind === 'trophies' && reward.trophies) {
    nextTrophies += reward.trophies;
  } else if (reward.kind === 'ability' && reward.ability && reward.abilityCount) {
    nextAbilities[reward.ability] = (nextAbilities[reward.ability] ?? 0) + reward.abilityCount;
  } else if (reward.kind === 'skin' && reward.skinId) {
    if (nextSkins.includes(reward.skinId)) {
      // PROP-05: Lower repeat-season duplicate skin rebate (40 -> 25) to close +54 infinite profit loop
      nextTrophies += 25;
    } else {
      nextSkins = [...nextSkins, reward.skinId];
    }
  } else if (reward.kind === 'theme' && reward.themeId) {
    if (nextThemes.includes(reward.themeId)) {
      // PROP-05: Lower repeat-season duplicate theme rebate (120 -> 85) -> -26 net sink vs 450 Gold cost
      nextTrophies += 85;
    } else {
      nextThemes = [...nextThemes, reward.themeId];
    }
  }

  return {
    ...profile,
    trophies: nextTrophies,
    abilities: nextAbilities,
    unlockedBlockSkins: nextSkins,
    unlockedThemes: nextThemes,
  };
}

export function claimKuboPassTier(
  profile: PlayerProfile,
  tier: number,
  track: 'free' | 'gold',
  seasonId = getVsSeasonId()
): { nextProfile: PlayerProfile; reward: KuboPassReward } | null {
  const synced = syncKuboPassState(profile.kuboPass, seasonId);
  const spec = KUBO_PASS_TIERS.find((t) => t.tier === tier);
  if (!spec || synced.xp < spec.xpRequired) return null;

  if (track === 'free') {
    if (synced.claimedFreeTiers.includes(tier)) return null;
    const rewarded = applyPassReward(profile, spec.freeReward);
    return {
      reward: spec.freeReward,
      nextProfile: {
        ...rewarded,
        kuboPass: {
          ...synced,
          claimedFreeTiers: [...synced.claimedFreeTiers, tier],
        },
      },
    };
  }

  if (!synced.goldUnlocked || synced.claimedGoldTiers.includes(tier)) return null;
  const rewarded = applyPassReward(profile, spec.goldReward);
  return {
    reward: spec.goldReward,
    nextProfile: {
      ...rewarded,
      kuboPass: {
        ...synced,
        claimedGoldTiers: [...synced.claimedGoldTiers, tier],
      },
    },
  };
}

export function countClaimableKuboPassRewards(
  profile: PlayerProfile,
  seasonId = getVsSeasonId()
): number {
  const synced = syncKuboPassState(profile.kuboPass, seasonId);
  let count = 0;
  for (const spec of KUBO_PASS_TIERS) {
    if (synced.xp < spec.xpRequired) break;
    if (!synced.claimedFreeTiers.includes(spec.tier)) count += 1;
    if (synced.goldUnlocked && !synced.claimedGoldTiers.includes(spec.tier)) count += 1;
  }
  return count;
}
