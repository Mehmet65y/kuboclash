import { pathToFileURL } from 'node:url';
import { createRng } from '../../src/engine/rng';
import {
  calculateClassicTrophies,
  calculateVsReward,
  getLeagueForRating,
} from '../../src/engine/scoring';
import { AbilityType } from '../../src/engine/types';
import {
  claimClubChestReward,
  isClubChestReady,
  joinPresetClub,
  recordClubLines,
  syncClubState,
} from '../../src/systems/clubSystem';
import {
  claimDailyAllQuestsChest,
  claimDailyQuestReward,
  claimLoginStreakReward,
  createInitialDailyState,
  getQuestsForDay,
  recordDailyGameplayEvent,
  syncDailyState,
} from '../../src/systems/dailyQuests';
import {
  claimDailyTournamentReward,
  createInitialTournamentState,
  recordTournamentScore,
  syncDailyTournamentState,
} from '../../src/systems/dailyTournament';
import {
  ABILITY_CATALOG,
  createDefaultProfile,
  getVsSeasonId,
  getWeeklyPeriodId,
  PlayerProfile,
  settleVsSeason,
  settleWeeklyPeriod,
} from '../../src/systems/economy';
import {
  claimKuboPassTier,
  createInitialKuboPassState,
  getKuboPassLevel,
  KUBO_PASS_GOLD_COST,
  KUBO_PASS_TIERS,
  syncKuboPassState,
  unlockKuboPassGold,
  awardKuboPassXp,
} from '../../src/systems/kuboPass';
import {
  ADVENTURE_LEVELS,
  ADVENTURE_STAR_CHESTS,
  calculateAdventureStars,
  claimAdventureStarChest,
  getTotalAdventureStars,
} from '../../src/systems/levels';
import {
  createInitialLiveEventState,
  recordLiveEventResult,
  syncLiveEventState,
} from '../../src/systems/liveEvents';
import {
  applyLuckyWheelSpin,
  createInitialLuckyWheelState,
  getWheelDropRates,
  LUCKY_WHEEL_TROPHY_COST,
  pickWeightedWedgeIndex,
  WHEEL_WEDGES,
} from '../../src/systems/luckyWheel';
import {
  addPiggyBankTrophies,
  breakPiggyBank,
  createInitialPiggyBankState,
  PIGGY_BANK_CAPACITY,
  syncPiggyBankState,
} from '../../src/systems/piggyBank';
import {
  activatePotion,
  getActiveTrophyMultiplier,
  getPotionCount,
} from '../../src/systems/potions';
import { DAILY_REWARDED_AD_LIMIT } from '../../src/systems/rewardedAds';
import { FIRST_PURCHASE_BONUS, KUBO_PASS_GOLD_BUNDLE } from '../../src/systems/storeBundles';
import { BLOCK_SKINS, getShowcaseThemes } from '../../src/systems/themes';
import { getVsTierById } from '../../src/systems/vsModes';

export interface WheelWedgeEmpirical {
  id: string;
  label: string;
  weight: number;
  statedPct: number;
  uiRoundedPct: number;
  empiricalPct: number;
  absDeviationPct: number;
  spinsHit: number;
}

export interface LuckyWheelAudit {
  spins: number;
  trophyCostPerPaidSpin: number;
  empiricalTrophyEvPerSpin: number;
  paidSpinNetTrophyEv: number;
  empiricalBombEvPerSpin: number;
  empiricalPotionEvPerSpin: number;
  maxProbDeviationPct: number;
  wedges: WheelWedgeEmpirical[];
}

export interface KuboPassAudit {
  goldCostTrophies: number;
  freeTrackTrophies: number;
  freeTrackAbilities: number;
  goldTrackDirectTrophies: number;
  goldTrackAbilities: number;
  goldTrackCosmeticCatalogValue: number;
  goldTrackDuplicateConversionTrophies: number;
  season1NetTrophyDelta: number;
  repeatSeasonNetTrophyDelta: number;
}

export interface CatalogSummary {
  buyableShowcaseThemesCount: number;
  buyableShowcaseThemesCost: number;
  buyableSkinsCount: number;
  buyableSkinsCost: number;
  totalCatalogCost: number;
  passGoldSkinsCost: number;
  catalogCostExclPassGold: number;
}

export interface CohortReport {
  name: string;
  days: number;
  activeDays: number;
  startingTrophies: number;
  cumulativeEarnedTrophies: number;
  cumulativeSpentTrophies: number;
  endingUnspentTrophies: number;
  ledgerBalanceDelta: number;
  dailyMeanEarnedTrophies: number;
  steadyStateDailyNetTrophies: number;
  abilitiesEarned: number;
  abilitiesUsed: number;
  abilitiesPurchased: number;
  endingAbilitiesTotal: number;
  netAbilitiesSurplus: number;
  abilityStockouts: number;
  cosmeticsUnlocked: number;
  cosmeticsTotal: number;
  cosmeticsSpentTrophies: number;
  remainingCatalogTrophies: number;
  saturationDay: number | null;
  projectedSaturationDays: number | null;
  finalLeagueId: string;
  finalMmr: number;
  realMoneySpentTRY: number;
  piggyBankBreaks: number;
  kuboPassGoldUnlocks: number;
  earnedBySource: Record<string, number>;
}

export interface EconomySimResult {
  days: number;
  durationMs: number;
  catalog: CatalogSummary;
  luckyWheelAudit: LuckyWheelAudit;
  kuboPassAudit: KuboPassAudit;
  cohorts: CohortReport[];
}

interface CohortConfig {
  name: string;
  seed: number;
  playDaysPerWeek: 4 | 7;
  classicRunsPerActiveDay: number;
  classicScoreBase: number;
  classicScoreTop: number;
  vsMatchesPerActiveDay: number;
  vsWinrate: number;
  adventureLevelsPerActiveDay: number;
  dailyWheelAdSpins: number;
  joinsClub: boolean;
  playsLiveEvent: boolean;
  buysPassGoldWithTrophies: boolean;
  buysPassGoldIap: boolean;
  breaksPiggyBankIap: boolean;
  abilityConsumePerActiveDay: number;
}

export function auditLuckyWheel(spins = 100_000): LuckyWheelAudit {
  const rng = createRng(2026_04_06);
  const totalWeight = WHEEL_WEDGES.reduce((s, w) => s + w.weight, 0);
  const uiRates = getWheelDropRates();
  const counts = new Array<number>(WHEEL_WEDGES.length).fill(0);

  let totalTrophies = 0;
  let totalBombs = 0;
  let totalPotions = 0;

  for (let i = 0; i < spins; i++) {
    const idx = pickWeightedWedgeIndex(rng.next());
    counts[idx] += 1;
    const w = WHEEL_WEDGES[idx];
    if (w.trophies) totalTrophies += w.trophies;
    if (w.ability === 'bomb') totalBombs += w.abilityAmount ?? 1;
    if (w.potion) totalPotions += 1;
  }

  let maxProbDeviationPct = 0;
  const wedges: WheelWedgeEmpirical[] = WHEEL_WEDGES.map((w, i) => {
    const statedPct = (w.weight / totalWeight) * 100;
    const empiricalPct = (counts[i] / spins) * 100;
    const absDeviationPct = Math.abs(empiricalPct - statedPct);
    if (absDeviationPct > maxProbDeviationPct) maxProbDeviationPct = absDeviationPct;
    return {
      id: w.id,
      label: w.label,
      weight: w.weight,
      statedPct: Number(statedPct.toFixed(2)),
      uiRoundedPct: uiRates[i]?.percentage ?? Number(statedPct.toFixed(1)),
      empiricalPct: Number(empiricalPct.toFixed(3)),
      absDeviationPct: Number(absDeviationPct.toFixed(3)),
      spinsHit: counts[i],
    };
  });

  const empiricalTrophyEvPerSpin = Number((totalTrophies / spins).toFixed(3));
  return {
    spins,
    trophyCostPerPaidSpin: LUCKY_WHEEL_TROPHY_COST,
    empiricalTrophyEvPerSpin,
    paidSpinNetTrophyEv: Number((empiricalTrophyEvPerSpin - LUCKY_WHEEL_TROPHY_COST).toFixed(3)),
    empiricalBombEvPerSpin: Number((totalBombs / spins).toFixed(4)),
    empiricalPotionEvPerSpin: Number((totalPotions / spins).toFixed(4)),
    maxProbDeviationPct: Number(maxProbDeviationPct.toFixed(3)),
    wedges,
  };
}

export function auditKuboPass(): KuboPassAudit {
  let freeTrackTrophies = 0;
  let freeTrackAbilities = 0;
  let goldTrackDirectTrophies = 0;
  let goldTrackAbilities = 0;
  let goldTrackCosmeticCatalogValue = 0;
  let goldTrackDuplicateConversionTrophies = 0;

  for (const tier of KUBO_PASS_TIERS) {
    if (tier.freeReward.kind === 'trophies' && tier.freeReward.trophies) {
      freeTrackTrophies += tier.freeReward.trophies;
    } else if (tier.freeReward.kind === 'ability') {
      freeTrackAbilities += tier.freeReward.abilityCount ?? 1;
    }

    if (tier.goldReward.kind === 'trophies' && tier.goldReward.trophies) {
      goldTrackDirectTrophies += tier.goldReward.trophies;
    } else if (tier.goldReward.kind === 'ability') {
      goldTrackAbilities += tier.goldReward.abilityCount ?? 1;
    } else if (tier.goldReward.kind === 'skin' && tier.goldReward.skinId) {
      const skin = BLOCK_SKINS.find((s) => s.id === tier.goldReward.skinId);
      goldTrackCosmeticCatalogValue += skin?.price ?? 0;
      goldTrackDuplicateConversionTrophies += 40; // kuboPass.ts line 163
    } else if (tier.goldReward.kind === 'theme') {
      goldTrackDuplicateConversionTrophies += 120; // kuboPass.ts line 169
    }
  }

  return {
    goldCostTrophies: KUBO_PASS_GOLD_COST,
    freeTrackTrophies,
    freeTrackAbilities,
    goldTrackDirectTrophies,
    goldTrackAbilities,
    goldTrackCosmeticCatalogValue,
    goldTrackDuplicateConversionTrophies,
    season1NetTrophyDelta: goldTrackDirectTrophies - KUBO_PASS_GOLD_COST,
    repeatSeasonNetTrophyDelta:
      goldTrackDirectTrophies + goldTrackDuplicateConversionTrophies - KUBO_PASS_GOLD_COST,
  };
}

export function auditCatalog(): CatalogSummary {
  const buyableThemes = getShowcaseThemes(true).filter((t) => t.price > 0 && !t.exclusiveReward);
  const buyableSkins = BLOCK_SKINS.filter((s) => s.price > 0);
  const passGoldSkinIds = new Set(
    KUBO_PASS_TIERS.map((t) => t.goldReward.skinId).filter((id): id is NonNullable<typeof id> =>
      Boolean(id)
    )
  );

  const buyableShowcaseThemesCost = buyableThemes.reduce((s, t) => s + t.price, 0);
  const buyableSkinsCost = buyableSkins.reduce((s, sk) => s + sk.price, 0);
  const passGoldSkinsCost = buyableSkins
    .filter((sk) => passGoldSkinIds.has(sk.id))
    .reduce((s, sk) => s + sk.price, 0);
  const totalCatalogCost = buyableShowcaseThemesCost + buyableSkinsCost;

  return {
    buyableShowcaseThemesCount: buyableThemes.length,
    buyableShowcaseThemesCost,
    buyableSkinsCount: buyableSkins.length,
    buyableSkinsCost,
    totalCatalogCost,
    passGoldSkinsCost,
    catalogCostExclPassGold: totalCatalogCost - passGoldSkinsCost,
  };
}

function sumAbilities(abilities: Record<AbilityType, number>): number {
  return (abilities.rotate ?? 0) + (abilities.hold ?? 0) + (abilities.reroll ?? 0) + (abilities.bomb ?? 0);
}

function getWeeklyLeaderboardPayout(weeklyBestScore: number): {
  finishedFirst: boolean;
  payout: number;
} {
  // Exact thresholds from src/systems/economy.ts loadProfile (lines 506-510)
  const finishedFirst = weeklyBestScore > 6840;
  if (finishedFirst) return { finishedFirst, payout: 300 };
  if (weeklyBestScore >= 4850) return { finishedFirst: false, payout: 180 };
  if (weeklyBestScore >= 2500) return { finishedFirst: false, payout: 110 };
  if (weeklyBestScore >= 800) return { finishedFirst: false, payout: 45 };
  return { finishedFirst: false, payout: 0 };
}

function simulateCohort(cfg: CohortConfig, days: number, catalog: CatalogSummary): CohortReport {
  const rng = createRng(cfg.seed);
  const baseEpoch = Date.UTC(2026, 0, 1, 12, 0, 0); // 2026-01-01T12:00:00Z
  const baseDate = new Date(baseEpoch);
  const baseSeasonId = getVsSeasonId(baseDate);

  let profile: PlayerProfile = {
    ...createDefaultProfile(),
    weeklyPeriodId: getWeeklyPeriodId(baseDate),
    vsSeasonId: baseSeasonId,
    dailyState: createInitialDailyState(baseDate),
    dailyTournament: createInitialTournamentState(baseDate),
    kuboPass: createInitialKuboPassState(baseSeasonId),
    piggyBank: createInitialPiggyBankState(),
    luckyWheel: createInitialLuckyWheelState(),
    liveEventState: createInitialLiveEventState(baseDate),
  };

  if (cfg.joinsClub) {
    profile = {
      ...profile,
      club: joinPresetClub(profile, 'club_anadolu', baseDate),
    };
  }

  const startingTrophies = profile.trophies;
  const startingAbilities = sumAbilities(profile.abilities);

  let cumulativeEarnedTrophies = 0;
  let cumulativeSpentTrophies = 0;
  let abilitiesEarned = 0;
  let abilitiesUsed = 0;
  let abilitiesPurchased = 0;
  let abilityStockouts = 0;
  let activeDays = 0;
  let cosmeticsSpentTrophies = 0;
  let saturationDay: number | null = null;
  let realMoneySpentTRY = 0;
  let piggyBankBreaks = 0;
  let kuboPassGoldUnlocks = 0;
  let firstIapDone = false;

  const earnedBySource: Record<string, number> = {
    classic: 0,
    adventure: 0,
    vsMatches: 0,
    vsSeason: 0,
    dailyQuestsAndStreak: 0,
    dailyTournament: 0,
    liveEvents: 0,
    clubChest: 0,
    weeklyLeaderboard: 0,
    kuboPass: 0,
    luckyWheel: 0,
    iapAndPiggy: 0,
  };

  const creditDiff = (source: keyof typeof earnedBySource, prevTrophies: number, nextTrophies: number) => {
    const diff = nextTrophies - prevTrophies;
    if (diff > 0) {
      cumulativeEarnedTrophies += diff;
      earnedBySource[source] += diff;
    } else if (diff < 0) {
      cumulativeSpentTrophies += -diff;
    }
  };

  const creditAbilitiesDiff = (prevAb: number, nextAb: number) => {
    const diff = nextAb - prevAb;
    if (diff > 0) abilitiesEarned += diff;
    else if (diff < 0) abilitiesUsed += -diff;
  };

  const buyableThemes = getShowcaseThemes(true)
    .filter((t) => t.price > 0 && !t.exclusiveReward)
    .sort((a, b) => a.price - b.price);
  const buyableSkins = [...BLOCK_SKINS]
    .filter((s) => s.price > 0)
    .sort((a, b) => a.price - b.price);
  const passGoldSkinIds = new Set(
    KUBO_PASS_TIERS.map((t) => t.goldReward.skinId).filter((id): id is NonNullable<typeof id> =>
      Boolean(id)
    )
  );
  const totalBuyableCosmetics = buyableThemes.length + buyableSkins.length;

  const isCatalogSaturated = (p: PlayerProfile): boolean => {
    const allThemes = buyableThemes.every((t) => p.unlockedThemes.includes(t.id));
    const allSkins = buyableSkins.every((s) => p.unlockedBlockSkins.includes(s.id));
    return allThemes && allSkins;
  };

  const steadyStart = Math.min(90, Math.floor(days / 3));
  let nextAdventureIdx = 0;
  let abilityUseAccumulator = 0;
  let earnedDaysSteady = 0;
  let nonCosmeticSpentSteady = 0;

  for (let day = 0; day < days; day++) {
    const now = new Date(baseEpoch + day * 86_400_000);
    const nowMs = now.getTime();
    const seasonId = getVsSeasonId(now);
    const weekId = getWeeklyPeriodId(now);
    const earnedBeforeToday = cumulativeEarnedTrophies;
    const nonCosmeticSpentBeforeToday = cumulativeSpentTrophies - cosmeticsSpentTrophies;

    // 1. Weekly reset settlement
    if (weekId !== profile.weeklyPeriodId) {
      const { finishedFirst, payout } = getWeeklyLeaderboardPayout(profile.weeklyBestScore);
      const prevT = profile.trophies;
      profile = {
        ...settleWeeklyPeriod(profile, finishedFirst, payout),
        weeklyPeriodId: weekId,
      };
      creditDiff('weeklyLeaderboard', prevT, profile.trophies);
    }

    // 2. Monthly VS season & Kubo Pass reset
    if (seasonId !== profile.vsSeasonId) {
      const prevT = profile.trophies;
      const settled = settleVsSeason(profile, seasonId);
      profile = settled.nextProfile;
      creditDiff('vsSeason', prevT, profile.trophies);
    }

    // 3. Sync daily systems & claim yesterday's pending tournament prize
    profile = {
      ...profile,
      dailyState: syncDailyState(profile.dailyState, now),
      dailyTournament: syncDailyTournamentState(profile, now),
      club: syncClubState(profile.club, profile, now),
      kuboPass: syncKuboPassState(profile.kuboPass, seasonId),
      liveEventState: syncLiveEventState(profile.liveEventState, now),
    };

    const tournClaim = claimDailyTournamentReward(profile, now);
    if (tournClaim) {
      const prevT = profile.trophies;
      const prevAb = sumAbilities(profile.abilities);
      profile = tournClaim.nextProfile;
      creditDiff('dailyTournament', prevT, profile.trophies);
      creditAbilitiesDiff(prevAb, sumAbilities(profile.abilities));
    }

    const isActiveDay =
      cfg.playDaysPerWeek === 7 || [0, 1, 3, 5].includes(day % 7);

    if (isActiveDay) {
      activeDays += 1;

      // 4. Daily login streak
      const streakRes = claimLoginStreakReward(profile, now);
      if (streakRes) {
        const prevT = profile.trophies;
        const prevAb = sumAbilities(profile.abilities);
        profile = streakRes.nextProfile;
        creditDiff('dailyQuestsAndStreak', prevT, profile.trophies);
        creditAbilitiesDiff(prevAb, sumAbilities(profile.abilities));
      }

      // 5. Lucky Wheel: 1 free + optional rewarded ad spins
      const freeSpin = applyLuckyWheelSpin(profile, 'free', now, rng.next());
      if (freeSpin) {
        const prevT = profile.trophies;
        const prevAb = sumAbilities(profile.abilities);
        profile = freeSpin.nextProfile;
        creditDiff('luckyWheel', prevT, profile.trophies);
        creditAbilitiesDiff(prevAb, sumAbilities(profile.abilities));
      }
      const adSpins = Math.min(DAILY_REWARDED_AD_LIMIT, cfg.dailyWheelAdSpins);
      for (let a = 0; a < adSpins; a++) {
        const adSpin = applyLuckyWheelSpin(profile, 'ad', now, rng.next());
        if (adSpin) {
          const prevT = profile.trophies;
          const prevAb = sumAbilities(profile.abilities);
          profile = adSpin.nextProfile;
          creditDiff('luckyWheel', prevT, profile.trophies);
          creditAbilitiesDiff(prevAb, sumAbilities(profile.abilities));
        }
      }

      // Activate potions won from Lucky Wheel
      while (getPotionCount(profile, 'lucky_charm') > 0) {
        const res = activatePotion(profile, 'lucky_charm', nowMs);
        if (!res) break;
        const prevAb = sumAbilities(profile.abilities);
        profile = res.nextProfile;
        creditAbilitiesDiff(prevAb, sumAbilities(profile.abilities));
      }
      if (getPotionCount(profile, 'trophy_boost_50') > 0) {
        const res = activatePotion(profile, 'trophy_boost_50', nowMs);
        if (res) profile = res.nextProfile;
      } else if (getPotionCount(profile, 'trophy_boost_20') > 0) {
        const res = activatePotion(profile, 'trophy_boost_20', nowMs);
        if (res) profile = res.nextProfile;
      }

      const trophyMult = getActiveTrophyMultiplier(profile, nowMs);

      // 6. Kubo Pass Gold IAP (start of season for Spender)
      if (cfg.buysPassGoldIap && !profile.kuboPass?.goldUnlocked) {
        const syncedPass = syncKuboPassState(profile.kuboPass, seasonId);
        const instantBonus = KUBO_PASS_GOLD_BUNDLE.contents.trophies ?? 50;
        const firstBonusTrophies = !firstIapDone ? FIRST_PURCHASE_BONUS.trophies : 0;
        const firstBonusBombs = !firstIapDone ? FIRST_PURCHASE_BONUS.bomb : 0;
        firstIapDone = true;
        realMoneySpentTRY += KUBO_PASS_GOLD_BUNDLE.priceTRY;
        kuboPassGoldUnlocks += 1;
        const prevT = profile.trophies;
        const prevAb = sumAbilities(profile.abilities);
        profile = {
          ...profile,
          trophies: profile.trophies + instantBonus + firstBonusTrophies,
          abilities: {
            ...profile.abilities,
            bomb: (profile.abilities.bomb ?? 0) + firstBonusBombs,
          },
          kuboPass: { ...syncedPass, goldUnlocked: true },
        };
        creditDiff('iapAndPiggy', prevT, profile.trophies);
        creditAbilitiesDiff(prevAb, sumAbilities(profile.abilities));
      }

      // 7. Classic runs
      for (let cRun = 0; cRun < cfg.classicRunsPerActiveDay; cRun++) {
        const rawScore =
          cRun === 0
            ? Math.round(cfg.classicScoreBase + rng.next() * 450)
            : Math.round(cfg.classicScoreTop + rng.next() * 750);
        const linesCleared = Math.max(6, Math.round(rawScore / 135));
        const maxStreak = rawScore >= 2400 ? 6 : rawScore >= 1600 ? 4 : 3;
        const baseT = calculateClassicTrophies(rawScore);
        const goldCubesT = maxStreak >= 4 ? (rng.next() < 0.7 ? 2 : 0) : 0;
        const gained = Math.round((baseT + goldCubesT) * trophyMult);

        const prevT = profile.trophies;
        profile = {
          ...profile,
          trophies: profile.trophies + gained,
          bestClassicScore: Math.max(profile.bestClassicScore, rawScore),
          weeklyBestScore: Math.max(profile.weeklyBestScore, rawScore),
          classicGamesPlayed: (profile.classicGamesPlayed ?? 0) + 1,
        };
        creditDiff('classic', prevT, profile.trophies);

        profile = addPiggyBankTrophies(profile, rawScore >= 500 ? 18 : 10).nextProfile;
        profile = awardKuboPassXp(
          profile,
          { score: rawScore, linesCleared, won: true },
          seasonId
        ).nextProfile;
        profile = recordDailyGameplayEvent(
          profile,
          { mode: 'classic', score: rawScore, linesCleared, maxStreak },
          now
        ).nextProfile;
        profile = recordClubLines(profile, linesCleared, now).nextProfile;
        profile = recordTournamentScore(profile, rawScore, now).nextProfile;
      }

      // 8. Live Event milestone run (Bomb Rain / 60s Sprint)
      if (cfg.playsLiveEvent) {
        const eventScore = 1350;
        const prevT = profile.trophies;
        const prevAb = sumAbilities(profile.abilities);
        const evRes = recordLiveEventResult(profile, eventScore, now);
        profile = evRes.nextProfile;
        creditDiff('liveEvents', prevT, profile.trophies);
        creditAbilitiesDiff(prevAb, sumAbilities(profile.abilities));
        profile = recordClubLines(profile, 10, now).nextProfile;
      }

      // 9. Adventure progression (until all 20 chapters cleared)
      if (nextAdventureIdx < ADVENTURE_LEVELS.length) {
        const count =
          cfg.adventureLevelsPerActiveDay >= 1
            ? Math.floor(cfg.adventureLevelsPerActiveDay)
            : day % 2 === 0
              ? 1
              : 0;
        for (let j = 0; j < count && nextAdventureIdx < ADVENTURE_LEVELS.length; j++) {
          const level = ADVENTURE_LEVELS[nextAdventureIdx++];
          const achievedScore = level.twoStarScore + Math.round(rng.next() * 450);
          const stars = calculateAdventureStars(
            level,
            achievedScore,
            level.maxMoves ? Math.max(1, level.maxMoves - 3) : 14
          );
          const starBonus = stars === 3 ? 10 : stars === 2 ? 4 : 0;
          const payout = Math.round((level.rewardTrophies + starBonus) * trophyMult);

          const prevT = profile.trophies;
          profile = {
            ...profile,
            trophies: profile.trophies + payout,
            completedLevels: [...profile.completedLevels, level.id],
            adventureStars: {
              ...(profile.adventureStars ?? {}),
              [level.id]: stars,
            },
          };
          creditDiff('adventure', prevT, profile.trophies);

          profile = addPiggyBankTrophies(profile, 20).nextProfile;
          profile = awardKuboPassXp(
            profile,
            { score: achievedScore, linesCleared: level.targetLines, won: true },
            seasonId
          ).nextProfile;
          profile = recordDailyGameplayEvent(
            profile,
            { mode: 'adventure', score: achievedScore, linesCleared: level.targetLines, maxStreak: 3, won: true },
            now
          ).nextProfile;
          profile = recordClubLines(profile, level.targetLines, now).nextProfile;
        }

        // Claim newly unlocked Adventure Star Chests
        const totalStars = getTotalAdventureStars(profile);
        for (const chest of ADVENTURE_STAR_CHESTS) {
          if (
            totalStars >= chest.starsRequired &&
            !(profile.claimedStarChests ?? []).includes(chest.starsRequired)
          ) {
            const chestRes = claimAdventureStarChest(profile, chest.starsRequired);
            if (chestRes) {
              const prevT = profile.trophies;
              const prevAb = sumAbilities(profile.abilities);
              profile = chestRes.nextProfile;
              creditDiff('adventure', prevT, profile.trophies);
              creditAbilitiesDiff(prevAb, sumAbilities(profile.abilities));
            }
          }
        }
      }

      // 10. Ranked VS matches
      for (let v = 0; v < cfg.vsMatchesPerActiveDay; v++) {
        const tier =
          profile.vsRating >= 700
            ? getVsTierById('legend_4000')
            : profile.vsRating >= 300
              ? getVsTierById('master_2500')
              : getVsTierById('standard_1500');
        const won = rng.next() < cfg.vsWinrate;
        const remainingSeconds = won
          ? Math.round(tier.durationSeconds * (0.15 + rng.next() * 0.5))
          : 0;
        const playerScore = won
          ? tier.targetScore
          : Math.round(tier.targetScore * (0.45 + rng.next() * 0.5));

        const vsRes = calculateVsReward({
          won,
          draw: false,
          playerScore,
          targetScore: tier.targetScore,
          remainingSeconds,
          totalSeconds: tier.durationSeconds,
          baseWinTrophies: tier.baseWinTrophies,
          maxConsolationTrophies: tier.maxConsolationTrophies,
          maxSpeedMultiplier: tier.maxSpeedMultiplier,
          mmrWinBase: tier.mmrWinBase,
          mmrLoss: tier.mmrLoss,
          currentRating: profile.vsRating,
          lossStreak: profile.vsLossStreak,
          roomMode: 'ranked',
        });

        const boostedT = Math.round(vsRes.trophies * trophyMult);
        const nextRating = Math.max(0, profile.vsRating + vsRes.mmrDelta);
        const prevT = profile.trophies;
        profile = {
          ...profile,
          trophies: profile.trophies + boostedT,
          vsRating: nextRating,
          peakVsRating: Math.max(profile.peakVsRating, nextRating),
          vsWins: profile.vsWins + (won ? 1 : 0),
          vsLosses: profile.vsLosses + (won ? 0 : 1),
          vsWinStreak: won ? profile.vsWinStreak + 1 : 0,
          vsLossStreak: won ? 0 : profile.vsLossStreak + 1,
        };
        creditDiff('vsMatches', prevT, profile.trophies);

        profile = addPiggyBankTrophies(profile, won ? 25 : 10).nextProfile;
        profile = awardKuboPassXp(
          profile,
          { score: playerScore, linesCleared: 8, won },
          seasonId
        ).nextProfile;
        profile = recordDailyGameplayEvent(
          profile,
          { mode: 'vs', score: playerScore, linesCleared: 8, maxStreak: 3, won },
          now
        ).nextProfile;
        profile = recordClubLines(profile, 8, now).nextProfile;
      }

      // 11. Claim Daily Quests & All-Quests Chest
      const todayQuests = getQuestsForDay(profile.dailyState!.dayKey);
      for (const q of todayQuests) {
        if ((profile.dailyState!.questProgress[q.id] ?? 0) >= q.target) {
          const claimed = claimDailyQuestReward(profile, q.id, now);
          if (claimed) {
            const prevT = profile.trophies;
            const prevAb = sumAbilities(profile.abilities);
            profile = claimed.nextProfile;
            creditDiff('dailyQuestsAndStreak', prevT, profile.trophies);
            creditAbilitiesDiff(prevAb, sumAbilities(profile.abilities));
          }
        }
      }
      const dailyChest = claimDailyAllQuestsChest(profile, now);
      if (dailyChest) {
        const prevT = profile.trophies;
        const prevAb = sumAbilities(profile.abilities);
        profile = dailyChest.nextProfile;
        creditDiff('dailyQuestsAndStreak', prevT, profile.trophies);
        creditAbilitiesDiff(prevAb, sumAbilities(profile.abilities));
      }

      // 12. Claim Club Chest if ready
      if (profile.club && isClubChestReady(profile.club)) {
        const clubClaim = claimClubChestReward(profile, now);
        if (clubClaim) {
          const prevT = profile.trophies;
          const prevAb = sumAbilities(profile.abilities);
          profile = clubClaim.nextProfile;
          creditDiff('clubChest', prevT, profile.trophies);
          creditAbilitiesDiff(prevAb, sumAbilities(profile.abilities));
        }
      }

      // 13. F2P Kubo Pass Gold unlock (if active enough to profit) & tier claims
      if (
        cfg.buysPassGoldWithTrophies &&
        !profile.kuboPass?.goldUnlocked &&
        profile.trophies >= KUBO_PASS_GOLD_COST
      ) {
        const unlocked = unlockKuboPassGold(profile, seasonId);
        if (unlocked) {
          const prevT = profile.trophies;
          profile = unlocked;
          creditDiff('kuboPass', prevT, profile.trophies);
          kuboPassGoldUnlocks += 1;
        }
      }

      const passLvl = getKuboPassLevel(profile.kuboPass?.xp ?? 0);
      for (const spec of KUBO_PASS_TIERS) {
        if (spec.tier > passLvl) break;
        const freeClaim = claimKuboPassTier(profile, spec.tier, 'free', seasonId);
        if (freeClaim) {
          const prevT = profile.trophies;
          const prevAb = sumAbilities(profile.abilities);
          profile = freeClaim.nextProfile;
          creditDiff('kuboPass', prevT, profile.trophies);
          creditAbilitiesDiff(prevAb, sumAbilities(profile.abilities));
        }
        if (profile.kuboPass?.goldUnlocked) {
          const goldClaim = claimKuboPassTier(profile, spec.tier, 'gold', seasonId);
          if (goldClaim) {
            const prevT = profile.trophies;
            const prevAb = sumAbilities(profile.abilities);
            profile = goldClaim.nextProfile;
            creditDiff('kuboPass', prevT, profile.trophies);
            creditAbilitiesDiff(prevAb, sumAbilities(profile.abilities));
          }
        }
      }

      // 14. Piggy Bank break when full (600 trophies)
      if (
        cfg.breaksPiggyBankIap &&
        syncPiggyBankState(profile.piggyBank).storedTrophies >= PIGGY_BANK_CAPACITY
      ) {
        const broken = breakPiggyBank(profile);
        if (broken) {
          const prevT = profile.trophies;
          profile = broken.nextProfile;
          creditDiff('iapAndPiggy', prevT, profile.trophies);
          piggyBankBreaks += 1;
          realMoneySpentTRY += 29.99;
        }
      }

      // 15. Ability usage & ability restocking on stockout
      abilityUseAccumulator += cfg.abilityConsumePerActiveDay;
      while (abilityUseAccumulator >= 1) {
        abilityUseAccumulator -= 1;
        const abOrder: AbilityType[] = ['rotate', 'reroll', 'bomb'];
        const pickType = abOrder[rng.nextInt(abOrder.length)];
        if ((profile.abilities[pickType] ?? 0) > 0) {
          profile = {
            ...profile,
            abilities: {
              ...profile.abilities,
              [pickType]: profile.abilities[pickType] - 1,
            },
          };
          abilitiesUsed += 1;
        } else {
          // Try another owned ability or buy from ABILITY_CATALOG
          const fallback = abOrder.find((a) => (profile.abilities[a] ?? 0) > 0);
          if (fallback) {
            profile = {
              ...profile,
              abilities: {
                ...profile.abilities,
                [fallback]: profile.abilities[fallback] - 1,
              },
            };
            abilitiesUsed += 1;
          } else {
            abilityStockouts += 1;
            const item = ABILITY_CATALOG.find((a) => a.id === pickType)!;
            if (profile.trophies >= item.price) {
              profile = {
                ...profile,
                trophies: profile.trophies - item.price,
              };
              cumulativeSpentTrophies += item.price;
              abilitiesPurchased += 1;
              abilitiesUsed += 1;
            }
          }
        }
      }

      // 16. Cosmetic Catalog Purchasing (greedy cheapest-first, reserving 250 for Pass Gold if applicable)
      const reserve =
        cfg.buysPassGoldWithTrophies && !profile.kuboPass?.goldUnlocked ? KUBO_PASS_GOLD_COST : 0;
      const skipPassSkins = cfg.buysPassGoldWithTrophies || cfg.buysPassGoldIap;

      let boughtSomething = true;
      while (boughtSomething) {
        boughtSomething = false;
        const lockedThemes = buyableThemes.filter((t) => !profile.unlockedThemes.includes(t.id));
        const lockedSkins = buyableSkins.filter(
          (s) =>
            !profile.unlockedBlockSkins.includes(s.id) &&
            !(skipPassSkins && passGoldSkinIds.has(s.id) && day < 30)
        );
        const candidates: Array<{ kind: 'theme' | 'skin'; id: string; price: number }> = [
          ...lockedThemes.map((t) => ({ kind: 'theme' as const, id: t.id, price: t.price })),
          ...lockedSkins.map((s) => ({ kind: 'skin' as const, id: s.id, price: s.price })),
        ].sort((a, b) => a.price - b.price);

        const nextBuy = candidates[0];
        if (nextBuy && profile.trophies - reserve >= nextBuy.price) {
          profile = {
            ...profile,
            trophies: profile.trophies - nextBuy.price,
            unlockedThemes:
              nextBuy.kind === 'theme'
                ? [...profile.unlockedThemes, nextBuy.id]
                : profile.unlockedThemes,
            unlockedBlockSkins:
              nextBuy.kind === 'skin'
                ? [...profile.unlockedBlockSkins, nextBuy.id as (typeof buyableSkins)[number]['id']]
                : profile.unlockedBlockSkins,
          };
          cumulativeSpentTrophies += nextBuy.price;
          cosmeticsSpentTrophies += nextBuy.price;
          boughtSomething = true;
        }
      }

      if (saturationDay === null && isCatalogSaturated(profile)) {
        saturationDay = day + 1;
      }
    }

    if (day >= steadyStart) {
      earnedDaysSteady += cumulativeEarnedTrophies - earnedBeforeToday;
      nonCosmeticSpentSteady +=
        cumulativeSpentTrophies - cosmeticsSpentTrophies - nonCosmeticSpentBeforeToday;
    }
  }

  const remainingThemesCost = buyableThemes
    .filter((t) => !profile.unlockedThemes.includes(t.id))
    .reduce((s, t) => s + t.price, 0);
  const remainingSkinsCost = buyableSkins
    .filter((s) => !profile.unlockedBlockSkins.includes(s.id))
    .reduce((s, sk) => s + sk.price, 0);
  const remainingCatalogTrophies = remainingThemesCost + remainingSkinsCost;

  const cosmeticsUnlocked =
    buyableThemes.filter((t) => profile.unlockedThemes.includes(t.id)).length +
    buyableSkins.filter((s) => profile.unlockedBlockSkins.includes(s.id)).length;

  const steadyStateDailyNetTrophies = Number(
    ((earnedDaysSteady - nonCosmeticSpentSteady) / Math.max(1, days - steadyStart)).toFixed(2)
  );
  const effectiveCatalogCost =
    cfg.buysPassGoldWithTrophies || cfg.buysPassGoldIap
      ? catalog.catalogCostExclPassGold
      : catalog.totalCatalogCost;
  const projectedSaturationDays =
    saturationDay !== null
      ? saturationDay
      : steadyStateDailyNetTrophies > 0
        ? Math.ceil(
            days + Math.max(0, remainingCatalogTrophies - profile.trophies) / steadyStateDailyNetTrophies
          )
        : null;

  const endingAbilitiesTotal = sumAbilities(profile.abilities);
  const ledgerBalanceDelta =
    startingTrophies + cumulativeEarnedTrophies - cumulativeSpentTrophies - profile.trophies;

  // Reference effectiveCatalogCost to document catalog baseline used
  void effectiveCatalogCost;

  return {
    name: cfg.name,
    days,
    activeDays,
    startingTrophies,
    cumulativeEarnedTrophies,
    cumulativeSpentTrophies,
    endingUnspentTrophies: profile.trophies,
    ledgerBalanceDelta,
    dailyMeanEarnedTrophies: Number((cumulativeEarnedTrophies / days).toFixed(2)),
    steadyStateDailyNetTrophies,
    abilitiesEarned,
    abilitiesUsed,
    abilitiesPurchased,
    endingAbilitiesTotal,
    netAbilitiesSurplus: endingAbilitiesTotal - startingAbilities,
    abilityStockouts,
    cosmeticsUnlocked,
    cosmeticsTotal: totalBuyableCosmetics,
    cosmeticsSpentTrophies,
    remainingCatalogTrophies,
    saturationDay,
    projectedSaturationDays,
    finalLeagueId: getLeagueForRating(profile.vsRating).id,
    finalMmr: profile.vsRating,
    realMoneySpentTRY: Number(realMoneySpentTRY.toFixed(2)),
    piggyBankBreaks,
    kuboPassGoldUnlocks,
    earnedBySource,
  };
}

export function runEconomySim(options?: { days?: number; wheelSpins?: number }): EconomySimResult {
  const days = Math.max(30, Math.floor(options?.days ?? 365));
  const wheelSpins = Math.max(1000, Math.floor(options?.wheelSpins ?? 100_000));
  const t0 = performance.now();

  const catalog = auditCatalog();
  const luckyWheelAudit = auditLuckyWheel(wheelSpins);
  const kuboPassAudit = auditKuboPass();

  const cohortConfigs: CohortConfig[] = [
    {
      name: 'Casual F2P',
      seed: 101_001,
      playDaysPerWeek: 4,
      classicRunsPerActiveDay: 1,
      classicScoreBase: 1050,
      classicScoreTop: 1250,
      vsMatchesPerActiveDay: 1,
      vsWinrate: 0.5,
      adventureLevelsPerActiveDay: 0.5,
      dailyWheelAdSpins: 0,
      joinsClub: false,
      playsLiveEvent: false,
      buysPassGoldWithTrophies: false,
      buysPassGoldIap: false,
      breaksPiggyBankIap: false,
      abilityConsumePerActiveDay: 0.25,
    },
    {
      name: 'Core F2P',
      seed: 202_002,
      playDaysPerWeek: 7,
      classicRunsPerActiveDay: 2,
      classicScoreBase: 1750,
      classicScoreTop: 2650,
      vsMatchesPerActiveDay: 3,
      vsWinrate: 0.55,
      adventureLevelsPerActiveDay: 2,
      dailyWheelAdSpins: 0,
      joinsClub: true,
      playsLiveEvent: true,
      buysPassGoldWithTrophies: true,
      buysPassGoldIap: false,
      breaksPiggyBankIap: false,
      abilityConsumePerActiveDay: 0.75,
    },
    {
      name: 'Ad-Max F2P (1 Wheel Ad/d cap)',
      seed: 303_003,
      playDaysPerWeek: 7,
      classicRunsPerActiveDay: 2,
      classicScoreBase: 1750,
      classicScoreTop: 2650,
      vsMatchesPerActiveDay: 3,
      vsWinrate: 0.55,
      adventureLevelsPerActiveDay: 2,
      dailyWheelAdSpins: 3,
      joinsClub: true,
      playsLiveEvent: true,
      buysPassGoldWithTrophies: true,
      buysPassGoldIap: false,
      breaksPiggyBankIap: false,
      abilityConsumePerActiveDay: 0.75,
    },
    {
      name: 'Pass + Piggy Spender',
      seed: 404_004,
      playDaysPerWeek: 7,
      classicRunsPerActiveDay: 2,
      classicScoreBase: 1750,
      classicScoreTop: 2650,
      vsMatchesPerActiveDay: 3,
      vsWinrate: 0.55,
      adventureLevelsPerActiveDay: 2,
      dailyWheelAdSpins: 0,
      joinsClub: true,
      playsLiveEvent: true,
      buysPassGoldWithTrophies: false,
      buysPassGoldIap: true,
      breaksPiggyBankIap: true,
      abilityConsumePerActiveDay: 0.75,
    },
  ];

  const cohorts = cohortConfigs.map((cfg) => simulateCohort(cfg, days, catalog));

  return {
    days,
    durationMs: Math.round(performance.now() - t0),
    catalog,
    luckyWheelAudit,
    kuboPassAudit,
    cohorts,
  };
}

export function formatEconomySimMarkdown(res: EconomySimResult): string {
  const lines: string[] = [];
  lines.push(`## 4. 365-Day Economy, Lucky Wheel & Kubo Pass Simulation (${res.days}d, ${res.durationMs}ms)`);
  lines.push('');
  lines.push(
    `**Catalog Costs:** ${res.catalog.buyableShowcaseThemesCount} buyable showcase themes (${res.catalog.buyableShowcaseThemesCost.toLocaleString('en-US')}🏆) + ${res.catalog.buyableSkinsCount} skins (${res.catalog.buyableSkinsCost.toLocaleString('en-US')}🏆) = **${res.catalog.totalCatalogCost.toLocaleString('en-US')}🏆** | Excl. Pass Gold skins (-${res.catalog.passGoldSkinsCost.toLocaleString('en-US')}🏆) = **${res.catalog.catalogCostExclPassGold.toLocaleString('en-US')}🏆**`
  );
  lines.push('');
  lines.push('| Cohort | Earned 🏆 | Spent 🏆 | Unspent 🏆 | Daily Avg 🏆 | Net Abilities Surplus | Cosmetics | Saturation Day | Proj. Days | TRY Spent |');
  lines.push('|---|---:|---:|---:|---:|---:|---|---:|---:|---:|');
  for (const c of res.cohorts) {
    const sat = c.saturationDay !== null ? `Day ${c.saturationDay}` : '>365d';
    const proj = c.projectedSaturationDays !== null ? `${c.projectedSaturationDays}d` : 'n/a';
    lines.push(
      `| ${c.name} | ${c.cumulativeEarnedTrophies.toLocaleString('en-US')} | ${c.cumulativeSpentTrophies.toLocaleString('en-US')} | ${c.endingUnspentTrophies.toLocaleString('en-US')} | ${c.dailyMeanEarnedTrophies.toFixed(1)} | ${c.netAbilitiesSurplus >= 0 ? '+' : ''}${c.netAbilitiesSurplus} (end ${c.endingAbilitiesTotal}) | ${c.cosmeticsUnlocked}/${c.cosmeticsTotal} | ${sat} | ${proj} | ₺${c.realMoneySpentTRY.toFixed(2)} |`
    );
  }

  lines.push('');
  lines.push(
    `### Kubo Pass Gold Trophy Audit (20 Tiers, Cost: ${res.kuboPassAudit.goldCostTrophies}🏆)`
  );
  lines.push(
    `- Free Track: **+${res.kuboPassAudit.freeTrackTrophies}🏆**, +${res.kuboPassAudit.freeTrackAbilities} abilities`
  );
  lines.push(
    `- Gold Track Direct: **+${res.kuboPassAudit.goldTrackDirectTrophies}🏆** - ${res.kuboPassAudit.goldCostTrophies}🏆 cost = **${res.kuboPassAudit.season1NetTrophyDelta >= 0 ? '+' : ''}${res.kuboPassAudit.season1NetTrophyDelta}🏆 net** (Season 1) + ${res.kuboPassAudit.goldTrackAbilities} abilities + 3 skins (${res.kuboPassAudit.goldTrackCosmeticCatalogValue.toLocaleString('en-US')}🏆 catalog value) + \`${KUBO_PASS_TIERS[KUBO_PASS_TIERS.length - 1]?.goldReward.themeId ?? 'aurora-forge'}\``
  );
  lines.push(
    `- Gold Track Repeat Season (duplicate skin/theme conversions +${res.kuboPassAudit.goldTrackDuplicateConversionTrophies}🏆): **+${res.kuboPassAudit.repeatSeasonNetTrophyDelta}🏆 net**`
  );

  lines.push('');
  lines.push(
    `### Lucky Wheel Audit (${res.luckyWheelAudit.spins.toLocaleString('en-US')} spins) — Trophy EV: ${res.luckyWheelAudit.empiricalTrophyEvPerSpin}🏆/spin | Paid Net EV (@${res.luckyWheelAudit.trophyCostPerPaidSpin}🏆): ${res.luckyWheelAudit.paidSpinNetTrophyEv}🏆 | Max Prob Dev: ${res.luckyWheelAudit.maxProbDeviationPct}%`
  );
  lines.push('');
  lines.push('| Wedge | Weight | Stated % | UI % | Empirical % | |Dev| % |');
  lines.push('|---|---:|---:|---:|---:|---:|');
  for (const w of res.luckyWheelAudit.wedges) {
    lines.push(
      `| ${w.label} | ${w.weight} | ${w.statedPct.toFixed(2)}% | ${w.uiRoundedPct.toFixed(1)}% | ${w.empiricalPct.toFixed(3)}% | ${w.absDeviationPct.toFixed(3)}% |`
    );
  }

  return lines.join('\n');
}

function parseNumericArg(argv: string[], name: string, fallback: number, min: number): number {
  const prefix = `--${name}=`;
  for (const arg of argv) {
    if (arg.startsWith(prefix)) {
      const n = Number(arg.slice(prefix.length));
      if (Number.isFinite(n) && n >= min) return Math.floor(n);
    }
  }
  return fallback;
}

const isMain =
  typeof process !== 'undefined' &&
  Boolean(process.argv[1]) &&
  pathToFileURL(process.argv[1]).href === import.meta.url;

if (isMain) {
  const argv = process.argv.slice(2);
  const res = runEconomySim({
    days: parseNumericArg(argv, 'days', 365, 30),
    wheelSpins: parseNumericArg(argv, 'spins', 100_000, 1000),
  });
  console.log(formatEconomySimMarkdown(res));
  console.log('\n```json\n' + JSON.stringify(res, null, 2) + '\n```');
}
