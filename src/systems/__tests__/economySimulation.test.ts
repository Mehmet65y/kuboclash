import { describe, expect, it } from 'vitest';
import {
  calculateClassicTrophies,
  calculateVsReward,
  getLeagueForRating,
} from '../../engine/scoring';
import {
  ABILITY_CATALOG,
  createDefaultProfile,
  getVsSeasonId,
  PlayerProfile,
} from '../economy';
import {
  claimDailyAllQuestsChest,
  claimDailyQuestReward,
  claimLoginStreakReward,
  getQuestsForDay,
  recordDailyGameplayEvent,
  syncDailyState,
} from '../dailyQuests';
import {
  awardKuboPassXp,
  calculatePassXpGain,
  claimKuboPassTier,
  getKuboPassLevel,
  KUBO_PASS_GOLD_COST,
  KUBO_PASS_TIERS,
  unlockKuboPassGold,
} from '../kuboPass';
import {
  ADVENTURE_LEVELS,
  ADVENTURE_STAR_CHESTS,
  calculateAdventureStars,
  claimAdventureStarChest,
  getTotalAdventureStars,
} from '../levels';
import { BLOCK_SKINS, GAME_THEMES } from '../themes';
import { getVsTierById } from '../vsModes';

describe('7-day deterministic F2P economy simulation', () => {
  it('supports positive net progression across Classic, Adventure, Ranked VS, Daily Quests/Streak, and Kubo Pass without paywalls', () => {
    const baseEpoch = Date.UTC(2026, 3, 6, 12, 0, 0); // 2026-04-06T12:00:00Z (Monday)
    const seasonId = getVsSeasonId(new Date(baseEpoch));
    let profile: PlayerProfile = {
      ...createDefaultProfile(),
      vsSeasonId: seasonId,
    };

    let totalTrophiesEarned = profile.trophies;
    let totalTrophiesSpent = 0;
    const dayEndTrophies: number[] = [];

    const addTrophies = (amount: number) => {
      if (amount <= 0) return;
      profile = { ...profile, trophies: profile.trophies + amount };
      totalTrophiesEarned += amount;
    };

    const spendTrophies = (amount: number): boolean => {
      if (amount <= 0 || profile.trophies < amount) return false;
      profile = { ...profile, trophies: profile.trophies - amount };
      totalTrophiesSpent += amount;
      return true;
    };

    // Adventure pacing: ~3 levels per day across 7 days (20 levels total)
    let nextAdventureIdx = 0;
    const levelsPerDay = [3, 3, 3, 3, 3, 3, 2];

    for (let day = 0; day < 7; day++) {
      const now = new Date(baseEpoch + day * 86_400_000);
      profile = {
        ...profile,
        dailyState: syncDailyState(profile.dailyState, now),
      };

      // 1) Daily Login Streak (Days 1..7)
      const streakRes = claimLoginStreakReward(profile, now);
      expect(streakRes).not.toBeNull();
      profile = streakRes!.nextProfile;
      totalTrophiesEarned += streakRes!.reward.trophies;

      // Double-claim on same day must be rejected
      expect(claimLoginStreakReward(profile, now)).toBeNull();

      // 2) Classic runs (2 solid runs/day: ~1,600 and ~2,400 points)
      const classicScores = [1600 + day * 150, 2400 + day * 200];
      for (const score of classicScores) {
        const runTrophies = calculateClassicTrophies(score);
        addTrophies(runTrophies);
        profile = {
          ...profile,
          bestClassicScore: Math.max(profile.bestClassicScore, score),
        };

        const passRes = awardKuboPassXp(
          profile,
          { score, linesCleared: 10 + day, won: true },
          seasonId
        );
        profile = passRes.nextProfile;

        const questEv = recordDailyGameplayEvent(
          profile,
          { mode: 'classic', score, linesCleared: 10 + day, maxStreak: 4 },
          now
        );
        profile = questEv.nextProfile;
      }

      // 3) Adventure levels + Star Chests
      const todayLevelCount = levelsPerDay[day];
      for (let j = 0; j < todayLevelCount && nextAdventureIdx < ADVENTURE_LEVELS.length; j++) {
        const level = ADVENTURE_LEVELS[nextAdventureIdx++];
        const achievedScore = level.threeStarScore + 50;
        const stars = calculateAdventureStars(
          level,
          achievedScore,
          level.maxMoves ? Math.max(1, level.maxMoves - 6) : 12
        );
        expect(stars).toBe(3);

        addTrophies(level.rewardTrophies);
        profile = {
          ...profile,
          completedLevels: [...profile.completedLevels, level.id],
          adventureStars: {
            ...(profile.adventureStars ?? {}),
            [level.id]: stars,
          },
        };

        const passRes = awardKuboPassXp(
          profile,
          { score: achievedScore, linesCleared: level.targetLines, won: true },
          seasonId
        );
        profile = passRes.nextProfile;

        const questEv = recordDailyGameplayEvent(
          profile,
          { mode: 'adventure', score: achievedScore, linesCleared: level.targetLines, maxStreak: 3, won: true },
          now
        );
        profile = questEv.nextProfile;
      }

      // Claim any newly unlocked Adventure Star Chests
      const totalStars = getTotalAdventureStars(profile);
      for (const chest of ADVENTURE_STAR_CHESTS) {
        if (totalStars >= chest.starsRequired && !(profile.claimedStarChests ?? []).includes(chest.starsRequired)) {
          const chestRes = claimAdventureStarChest(profile, chest.starsRequired);
          expect(chestRes).not.toBeNull();
          profile = chestRes!.nextProfile;
          totalTrophiesEarned += chestRes!.chest.rewardTrophies;
        }
      }

      // 4) Ranked VS matches (3 matches/day: 2 wins, 1 close loss)
      const tier =
        profile.vsRating >= 300 ? getVsTierById('master_2500') : getVsTierById('standard_1500');
      const vsOutcomes = [
        { won: true, playerScore: tier.targetScore, remainingSeconds: Math.round(tier.durationSeconds * 0.45) },
        { won: true, playerScore: tier.targetScore, remainingSeconds: Math.round(tier.durationSeconds * 0.25) },
        { won: false, playerScore: Math.round(tier.targetScore * 0.8), remainingSeconds: 0 },
      ];

      for (const match of vsOutcomes) {
        const vsRes = calculateVsReward({
          won: match.won,
          draw: false,
          playerScore: match.playerScore,
          targetScore: tier.targetScore,
          remainingSeconds: match.remainingSeconds,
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

        addTrophies(vsRes.trophies);
        const nextRating = Math.max(0, profile.vsRating + vsRes.mmrDelta);
        profile = {
          ...profile,
          vsRating: nextRating,
          peakVsRating: Math.max(profile.peakVsRating, nextRating),
          vsWins: profile.vsWins + (match.won ? 1 : 0),
          vsLosses: profile.vsLosses + (match.won ? 0 : 1),
          vsWinStreak: match.won ? profile.vsWinStreak + 1 : 0,
          vsLossStreak: match.won ? 0 : profile.vsLossStreak + 1,
        };

        const passRes = awardKuboPassXp(
          profile,
          { score: match.playerScore, linesCleared: 8, won: match.won },
          seasonId
        );
        profile = passRes.nextProfile;

        const questEv = recordDailyGameplayEvent(
          profile,
          { mode: 'vs', score: match.playerScore, linesCleared: 8, maxStreak: 3, won: match.won },
          now
        );
        profile = questEv.nextProfile;
      }

      // 5) Claim completed Daily Quests & All-Quests Chest
      const todayQuests = getQuestsForDay(profile.dailyState!.dayKey);
      for (const q of todayQuests) {
        if ((profile.dailyState!.questProgress[q.id] ?? 0) >= q.target) {
          const claimed = claimDailyQuestReward(profile, q.id, now);
          if (claimed) {
            profile = claimed.nextProfile;
            totalTrophiesEarned += claimed.quest.rewardTrophies;
          }
        }
      }
      const chestClaim = claimDailyAllQuestsChest(profile, now);
      if (chestClaim) {
        profile = chestClaim.nextProfile;
        totalTrophiesEarned += chestClaim.trophies;
      }

      // 6) Kubo Pass Free & Gold Track
      // Unlock Gold Pass with earned F2P trophies as soon as affordable (no paywall)
      if (!profile.kuboPass?.goldUnlocked && profile.trophies >= KUBO_PASS_GOLD_COST) {
        const unlocked = unlockKuboPassGold(profile, seasonId);
        expect(unlocked).not.toBeNull();
        profile = unlocked!;
        totalTrophiesSpent += KUBO_PASS_GOLD_COST;
      }

      const passLevel = getKuboPassLevel(profile.kuboPass?.xp ?? 0);
      for (const spec of KUBO_PASS_TIERS) {
        if (spec.tier > passLevel) break;
        const freeClaim = claimKuboPassTier(profile, spec.tier, 'free', seasonId);
        if (freeClaim) {
          profile = freeClaim.nextProfile;
          if (freeClaim.reward.kind === 'trophies' && freeClaim.reward.trophies) {
            totalTrophiesEarned += freeClaim.reward.trophies;
          }
        }
        if (profile.kuboPass?.goldUnlocked) {
          const goldClaim = claimKuboPassTier(profile, spec.tier, 'gold', seasonId);
          if (goldClaim) {
            profile = goldClaim.nextProfile;
            if (goldClaim.reward.kind === 'trophies' && goldClaim.reward.trophies) {
              totalTrophiesEarned += goldClaim.reward.trophies;
            }
          }
        }
      }

      // 7) Occasional trophy spend on abilities (1 rotate on Day 2 & Day 5)
      if (day === 1 || day === 4) {
        const rotateCost = ABILITY_CATALOG.find((a) => a.id === 'rotate')!.price;
        if (spendTrophies(rotateCost)) {
          profile = {
            ...profile,
            abilities: { ...profile.abilities, rotate: profile.abilities.rotate + 1 },
          };
        }
      }

      // 8) Verify entry/mid-tier cosmetics are affordable in Days 1-3 without paywalls
      if (day === 2) {
        const entrySkin = BLOCK_SKINS.find((s) => s.id === 'crystal')!;
        const entryTheme = GAME_THEMES.find((t) => t.id === 'glacier-peak')!;
        expect(entrySkin.price).toBe(650);
        expect(entryTheme.price).toBe(750);
        expect(profile.trophies).toBeGreaterThanOrEqual(entrySkin.price);
        // Purchase entry skin with F2P trophies on Day 3
        expect(spendTrophies(entrySkin.price)).toBe(true);
        profile = {
          ...profile,
          unlockedBlockSkins: [...profile.unlockedBlockSkins, entrySkin.id],
        };
      }

      dayEndTrophies.push(profile.trophies);
    }

    // All 20 Adventure levels completed & all 4 Star Chests claimed
    expect(profile.completedLevels).toHaveLength(20);
    expect(getTotalAdventureStars(profile)).toBe(60);
    expect(profile.claimedStarChests).toEqual([12, 25, 40, 55]);

    // Positive net progression & healthy F2P trophy balance
    expect(totalTrophiesEarned).toBeGreaterThan(totalTrophiesSpent);
    expect(profile.trophies).toBeGreaterThan(500);
    expect(profile.kuboPass?.goldUnlocked).toBe(true);
    expect(getKuboPassLevel(profile.kuboPass?.xp ?? 0)).toBeGreaterThanOrEqual(10);

    // Mid-tier theme (e.g. crafted-wood @ 1100 or volcanic-core @ 1800) affordable by end of Week 1
    const midTheme = GAME_THEMES.find((t) => t.id === 'crafted-wood')!;
    expect(profile.trophies).toBeGreaterThanOrEqual(midTheme.price);

    // Ranked VS MMR climbed from 150 into Silver+
    expect(profile.vsRating).toBeGreaterThanOrEqual(300);
    expect(getLeagueForRating(profile.vsRating).id).not.toBe('bronze');
    expect(dayEndTrophies).toHaveLength(7);
  });

  it('enforces anti-farm caps across Classic, VS, and Kubo Pass XP', () => {
    // Classic: < 500 points = 0 trophies; max 25 trophies per run
    expect(calculateClassicTrophies(0)).toBe(0);
    expect(calculateClassicTrophies(499)).toBe(0);
    expect(calculateClassicTrophies(500)).toBe(1);
    expect(calculateClassicTrophies(10_000)).toBe(25);
    expect(calculateClassicTrophies(999_999)).toBe(25);

    // VS: anti-AFK <25% score on loss = 0 trophies
    const afkLoss = calculateVsReward({
      won: false,
      draw: false,
      playerScore: 300,
      targetScore: 1500,
      remainingSeconds: 0,
      totalSeconds: 90,
      baseWinTrophies: 10,
      maxConsolationTrophies: 4,
      roomMode: 'ranked',
    });
    expect(afkLoss.trophies).toBe(0);

    // VS: private & public rooms grant 0 MMR and scaled trophies
    const privateWin = calculateVsReward({
      won: true,
      draw: false,
      playerScore: 1500,
      targetScore: 1500,
      remainingSeconds: 60,
      totalSeconds: 90,
      baseWinTrophies: 10,
      maxSpeedMultiplier: 2.2,
      roomMode: 'private_room',
    });
    expect(privateWin.mmrDelta).toBe(0);

    const publicWin = calculateVsReward({
      won: true,
      draw: false,
      playerScore: 1500,
      targetScore: 1500,
      remainingSeconds: 60,
      totalSeconds: 90,
      baseWinTrophies: 10,
      maxSpeedMultiplier: 2.2,
      roomMode: 'public_room',
    });
    expect(publicWin.mmrDelta).toBe(0);

    // Kubo Pass XP per-match clamp [15, 240]
    expect(calculatePassXpGain({ score: 0, linesCleared: 0, won: false })).toBe(15);
    expect(calculatePassXpGain({ score: 100_000, linesCleared: 50, won: true })).toBe(240);
  });
});
