import { PlayerProfile } from './economy';

export type PotionId = 'trophy_boost_20' | 'trophy_boost_50' | 'score_surge_25' | 'lucky_charm';
export type PotionRarity = 'rare' | 'epic' | 'legendary';

export interface PotionCatalogItem {
  id: PotionId;
  name: string;
  description: string;
  rarity: PotionRarity;
  durationMinutes: number;
  durationMs: number;
  trophyMultiplier: number;
  scoreMultiplier: number;
  accentColor: string;
  liquidColor: string;
}

export interface ActivePotionBuff {
  potion: PotionCatalogItem;
  expiresAt: number;
  remainingMs: number;
}

export const POTION_CATALOG: readonly PotionCatalogItem[] = [
  {
    id: 'trophy_boost_20',
    name: 'Altın Kupa İksiri (+%20)',
    description: '30 dk boyunca tüm maçlardan +%20 fazla Kupa kazan.',
    rarity: 'rare',
    durationMinutes: 30,
    durationMs: 30 * 60_000,
    trophyMultiplier: 1.2,
    scoreMultiplier: 1,
    accentColor: '#38bdf8',
    liquidColor: '#0ea5e9',
  },
  {
    id: 'trophy_boost_50',
    name: 'İmparator İksiri (+%50)',
    description: '20 dk boyunca tüm maçlardan +%50 fazla Kupa kazan.',
    rarity: 'legendary',
    durationMinutes: 20,
    durationMs: 20 * 60_000,
    trophyMultiplier: 1.5,
    scoreMultiplier: 1,
    accentColor: '#facc15',
    liquidColor: '#f59e0b',
  },
  {
    id: 'score_surge_25',
    name: 'Zümrüt Skor İksiri (+%25)',
    description: '30 dk boyunca Klasik ve Macera skorlarına +%25 bonus ekler.',
    rarity: 'epic',
    durationMinutes: 30,
    durationMs: 30 * 60_000,
    trophyMultiplier: 1,
    scoreMultiplier: 1.25,
    accentColor: '#34d399',
    liquidColor: '#10b981',
  },
  {
    id: 'lucky_charm',
    name: 'Kraliyet Cephanelik İksiri',
    description: 'Anında +1 Bomba, +1 Döndür ve +1 Yenile yeteneği kazandırır.',
    rarity: 'epic',
    durationMinutes: 0,
    durationMs: 0,
    trophyMultiplier: 1,
    scoreMultiplier: 1,
    accentColor: '#c084fc',
    liquidColor: '#a855f7',
  },
];

const POTION_BY_ID: Record<PotionId, PotionCatalogItem> = POTION_CATALOG.reduce(
  (acc, item) => {
    acc[item.id] = item;
    return acc;
  },
  {} as Record<PotionId, PotionCatalogItem>
);

export function getPotionById(id: PotionId): PotionCatalogItem {
  return POTION_BY_ID[id];
}

export function getPotionCount(profile: PlayerProfile, id: PotionId): number {
  const raw = profile.potions?.[id];
  if (typeof raw !== 'number' || !Number.isFinite(raw)) return 0;
  return Math.max(0, Math.floor(raw));
}

export function getTotalPotionCount(profile: PlayerProfile): number {
  return POTION_CATALOG.reduce((sum, item) => sum + getPotionCount(profile, item.id), 0);
}

export function getPotionRemainingMs(
  profileOrExpiresAt: PlayerProfile | number | undefined,
  id: PotionId,
  now = Date.now()
): number {
  const potion = getPotionById(id);
  if (!potion || potion.durationMs <= 0) return 0;
  const expiresAt =
    typeof profileOrExpiresAt === 'number' || profileOrExpiresAt === undefined
      ? profileOrExpiresAt
      : profileOrExpiresAt.activePotionBuffs?.[id];
  if (typeof expiresAt !== 'number' || !Number.isFinite(expiresAt)) return 0;
  // Clamp against fixed potion.durationMs so backward clock tampering cannot extend active buffs
  return Math.min(potion.durationMs, Math.max(0, expiresAt - now));
}

export function syncPotionsState(
  profile: PlayerProfile,
  now = Date.now()
): PlayerProfile {
  const buffs = profile.activePotionBuffs;
  if (!buffs) return profile;

  const nextActiveBuffs: Partial<Record<PotionId, number>> = {};
  for (const potion of POTION_CATALOG) {
    if (potion.durationMs <= 0) continue;
    const rawExpiresAt = buffs[potion.id];
    const remainingMs = getPotionRemainingMs(rawExpiresAt, potion.id, now);
    if (remainingMs > 0 && typeof rawExpiresAt === 'number') {
      nextActiveBuffs[potion.id] = Math.min(rawExpiresAt, now + potion.durationMs);
    }
  }

  return {
    ...profile,
    activePotionBuffs: nextActiveBuffs,
  };
}

export function getActivePotionBuffs(
  profile: PlayerProfile,
  now = Date.now()
): ActivePotionBuff[] {
  const buffs = profile.activePotionBuffs;
  if (!buffs) return [];

  const active: ActivePotionBuff[] = [];
  for (const potion of POTION_CATALOG) {
    if (potion.durationMs <= 0) continue;
    const rawExpiresAt = buffs[potion.id];
    const remainingMs = getPotionRemainingMs(rawExpiresAt, potion.id, now);
    if (remainingMs > 0 && typeof rawExpiresAt === 'number') {
      active.push({
        potion,
        expiresAt: Math.min(rawExpiresAt, now + potion.durationMs),
        remainingMs,
      });
    }
  }
  return active;
}

export function getActiveTrophyMultiplier(profile: PlayerProfile, now = Date.now()): number {
  let maxMultiplier = 1;
  for (const buff of getActivePotionBuffs(profile, now)) {
    if (buff.potion.trophyMultiplier > maxMultiplier) {
      maxMultiplier = buff.potion.trophyMultiplier;
    }
  }
  return maxMultiplier;
}

export function getActiveScoreMultiplier(profile: PlayerProfile, now = Date.now()): number {
  let maxMultiplier = 1;
  for (const buff of getActivePotionBuffs(profile, now)) {
    if (buff.potion.scoreMultiplier > maxMultiplier) {
      maxMultiplier = buff.potion.scoreMultiplier;
    }
  }
  return maxMultiplier;
}

export function activatePotion(
  profile: PlayerProfile,
  id: PotionId,
  now = Date.now()
): { nextProfile: PlayerProfile; message: string } | null {
  const currentCount = getPotionCount(profile, id);
  if (currentCount <= 0) return null;

  const potion = getPotionById(id);
  const nextPotions: Partial<Record<PotionId, number>> = {
    ...(profile.potions ?? {}),
    [id]: currentCount - 1,
  };

  if (id === 'lucky_charm') {
    const nextAbilities = {
      ...profile.abilities,
      bomb: (profile.abilities.bomb ?? 0) + 1,
      rotate: (profile.abilities.rotate ?? 0) + 1,
      reroll: (profile.abilities.reroll ?? 0) + 1,
    };
    return {
      nextProfile: {
        ...profile,
        potions: nextPotions,
        abilities: nextAbilities,
      },
      message: `${potion.name} kullanıldı: +1 Bomba, +1 Döndür ve +1 Yenile eklendi!`,
    };
  }

  const expiresAt = now + potion.durationMs;
  const nextActiveBuffs: Partial<Record<PotionId, number>> = {
    ...(profile.activePotionBuffs ?? {}),
    [id]: expiresAt,
  };

  return {
    nextProfile: {
      ...profile,
      potions: nextPotions,
      activePotionBuffs: nextActiveBuffs,
    },
    message: `${potion.name} ${potion.durationMinutes} dk boyunca aktif!`,
  };
}

export function formatRemainingBuff(remainingMs: number): string {
  const totalSeconds = Math.max(0, Math.floor(remainingMs / 1000));
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  if (minutes > 0) {
    return `${minutes}dk ${seconds}sn`;
  }
  return `${seconds}sn`;
}
