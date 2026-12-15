import { pathToFileURL } from 'node:url';
import { createRng } from '../../src/engine/rng';
import {
  calculateSeasonSoftResetMmr,
  calculateVsReward,
  getLeagueForRating,
  LEAGUE_TIERS,
} from '../../src/engine/scoring';
import { LeagueId } from '../../src/engine/types';
import { matchOpponentForRating, VsBotRunner } from '../../src/systems/vsBot';
import { getVsTierById, VsArenaTier } from '../../src/systems/vsModes';

export interface WinrateCohortSummary {
  trueWinratePct: number;
  players: number;
  seasons: number;
  matchesPerSeason: number;
  s1EndMeanMmr: number;
  s1EndMedianMmr: number;
  s1EndP95Mmr: number;
  s1PostResetMeanMmr: number;
  s3EndMeanMmr: number;
  s3EndMedianMmr: number;
  s3EndP95Mmr: number;
  mmrDriftS1ToS3: number;
  meanTrophiesPerSeason: number;
  leagueDistPct: Record<LeagueId, number>;
}

export interface SoftResetJumpEntry {
  boundary: number;
  beforeMmr: number;
  resetBefore: number;
  resetAtBoundary: number;
  jumpDelta: number;
}

export interface BotRatingBenchmark {
  rating: number;
  leagueId: LeagueId;
  moveIntervalMs: number;
  games: number;
  reached1000Pct: number;
  meanTimeTo1000Sec: number;
  reached1500Pct: number;
  meanMovesTo1500: number;
  meanTimeTo1500Sec: number;
  within90sAt1500Pct: number;
  reached2500Pct: number;
  meanMovesTo2500: number;
  meanTimeTo2500Sec: number;
  within120sAt2500Pct: number;
  rescueUsedPct: number;
  stuckBefore1500Pct: number;
  stuckBefore2500Pct: number;
}

export interface VsMmrSimResult {
  playersPerWinrate: number;
  seasons: number;
  daysPerSeason: number;
  matchesPerDay: number;
  botGamesPerRating: number;
  durationMs: number;
  cohorts: WinrateCohortSummary[];
  softResetJumps: SoftResetJumpEntry[];
  botBenchmarks: BotRatingBenchmark[];
}

function quantile(sortedAsc: readonly number[], q: number): number {
  if (sortedAsc.length === 0) return 0;
  const idx = Math.min(sortedAsc.length - 1, Math.max(0, Math.floor(q * (sortedAsc.length - 1))));
  return sortedAsc[idx];
}

function pickArenaTierForRating(rating: number, roll: number): VsArenaTier {
  const std = getVsTierById('standard_1500');
  const master = getVsTierById('master_2500');
  const legend = getVsTierById('legend_4000');

  if (rating < master.minMmrRequired) {
    return std;
  }
  if (rating < legend.minMmrRequired) {
    return roll < 0.4 ? std : master;
  }
  if (roll < 0.2) return std;
  if (roll < 0.55) return master;
  return legend;
}

export function runVsMmrSim(options?: {
  playersPerWinrate?: number;
  seasons?: number;
  matchesPerDay?: number;
  botGames?: number;
}): VsMmrSimResult {
  const playersPerWinrate = Math.max(100, Math.floor(options?.playersPerWinrate ?? 1000));
  const seasons = Math.max(2, Math.floor(options?.seasons ?? 3));
  const daysPerSeason = 30;
  const matchesPerDay = Math.max(1, Math.floor(options?.matchesPerDay ?? 4));
  const matchesPerSeason = daysPerSeason * matchesPerDay;
  const botGames = Math.max(50, Math.floor(options?.botGames ?? 500));
  const t0 = performance.now();

  const winrates = [0.35, 0.45, 0.5, 0.55, 0.65, 0.75];
  const cohorts: WinrateCohortSummary[] = [];

  for (let wIdx = 0; wIdx < winrates.length; wIdx++) {
    const wr = winrates[wIdx];
    const s1Ends: number[] = [];
    const s1PostResets: number[] = [];
    const s3Ends: number[] = [];
    let totalTrophiesEarned = 0;

    const leagueCounts: Record<LeagueId, number> = {
      bronze: 0,
      silver: 0,
      gold: 0,
      diamond: 0,
      master: 0,
      grandmaster: 0,
      legend: 0,
      emperor: 0,
    };

    for (let p = 0; p < playersPerWinrate; p++) {
      const rng = createRng(5_000_000 + wIdx * 100_003 + p * 7919);
      let mmr = 150;
      let lossStreak = 0;

      for (let s = 0; s < seasons; s++) {
        for (let m = 0; m < matchesPerSeason; m++) {
          const tier = pickArenaTierForRating(mmr, rng.next());
          const won = rng.next() < wr;
          const remainingSeconds = won
            ? Math.round(tier.durationSeconds * (0.12 + rng.next() * 0.56))
            : 0;
          const playerScore = won
            ? tier.targetScore
            : Math.round(tier.targetScore * (0.4 + rng.next() * 0.55));

          const reward = calculateVsReward({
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
            currentRating: mmr,
            lossStreak,
            roomMode: 'ranked',
          });

          mmr = Math.max(0, mmr + reward.mmrDelta);
          lossStreak = won ? 0 : lossStreak + 1;
          totalTrophiesEarned += reward.trophies;
        }

        const endLeague = getLeagueForRating(mmr);
        totalTrophiesEarned += endLeague.weeklyRewardTrophies;

        if (s === 0) {
          s1Ends.push(mmr);
        }
        if (s < seasons - 1) {
          mmr = calculateSeasonSoftResetMmr(mmr);
          lossStreak = 0;
          if (s === 0) {
            s1PostResets.push(mmr);
          }
        } else {
          s3Ends.push(mmr);
          leagueCounts[endLeague.id] += 1;
        }
      }
    }

    const s1Sorted = [...s1Ends].sort((a, b) => a - b);
    const s3Sorted = [...s3Ends].sort((a, b) => a - b);
    const s1Mean = s1Ends.reduce((a, b) => a + b, 0) / playersPerWinrate;
    const s1PostMean = s1PostResets.reduce((a, b) => a + b, 0) / playersPerWinrate;
    const s3Mean = s3Ends.reduce((a, b) => a + b, 0) / playersPerWinrate;

    const leagueDistPct = {} as Record<LeagueId, number>;
    for (const tier of LEAGUE_TIERS) {
      leagueDistPct[tier.id] = Number(((leagueCounts[tier.id] / playersPerWinrate) * 100).toFixed(1));
    }

    cohorts.push({
      trueWinratePct: Math.round(wr * 100),
      players: playersPerWinrate,
      seasons,
      matchesPerSeason,
      s1EndMeanMmr: Math.round(s1Mean),
      s1EndMedianMmr: quantile(s1Sorted, 0.5),
      s1EndP95Mmr: quantile(s1Sorted, 0.95),
      s1PostResetMeanMmr: Math.round(s1PostMean),
      s3EndMeanMmr: Math.round(s3Mean),
      s3EndMedianMmr: quantile(s3Sorted, 0.5),
      s3EndP95Mmr: quantile(s3Sorted, 0.95),
      mmrDriftS1ToS3: Math.round(s3Mean - s1Mean),
      meanTrophiesPerSeason: Math.round(totalTrophiesEarned / (playersPerWinrate * seasons)),
      leagueDistPct,
    });
  }

  // Exact soft-reset boundary jump audit
  const boundaries = [300, 700, 1200, 1800, 2500, 3300];
  const softResetJumps: SoftResetJumpEntry[] = boundaries.map((boundary) => {
    const beforeMmr = boundary - 1;
    const resetBefore = calculateSeasonSoftResetMmr(beforeMmr);
    const resetAtBoundary = calculateSeasonSoftResetMmr(boundary);
    return {
      boundary,
      beforeMmr,
      resetBefore,
      resetAtBoundary,
      jumpDelta: resetAtBoundary - resetBefore,
    };
  });

  // Benchmark VsBotRunner across rating tiers (shared deterministic game seeds isolate moveIntervalMs)
  const rawRuns: Array<{
    stepsTo1000: number | null;
    stepsTo1500: number | null;
    stepsTo2500: number | null;
    rescued: boolean;
  }> = [];

  for (let i = 0; i < botGames; i++) {
    const bot = new VsBotRunner(880_000 + i * 7919);
    let steps = 0;
    let stepsTo1000: number | null = null;
    let stepsTo1500: number | null = null;
    let stepsTo2500: number | null = null;
    let rescued = false;

    while (!bot.stuck && steps < 400 && stepsTo2500 === null) {
      const res = bot.step();
      steps += 1;
      if (res.rescued) rescued = true;
      if (stepsTo1000 === null && res.score >= 1000) stepsTo1000 = steps;
      if (stepsTo1500 === null && res.score >= 1500) stepsTo1500 = steps;
      if (stepsTo2500 === null && res.score >= 2500) stepsTo2500 = steps;
    }

    rawRuns.push({ stepsTo1000, stepsTo1500, stepsTo2500, rescued });
  }

  const benchmarkRatings = [150, 450, 850, 1400, 2100, 2900, 3600];
  const botBenchmarks: BotRatingBenchmark[] = benchmarkRatings.map((rating) => {
    const opp = matchOpponentForRating(rating, { forcedRating: rating });
    const intervalSec = opp.moveIntervalMs / 1000;

    let count1000 = 0;
    let sumTime1000 = 0;
    let count1500 = 0;
    let sumSteps1500 = 0;
    let sumTime1500 = 0;
    let within90s = 0;
    let count2500 = 0;
    let sumSteps2500 = 0;
    let sumTime2500 = 0;
    let within120s = 0;
    let rescueCount = 0;
    let stuckBefore1500 = 0;
    let stuckBefore2500 = 0;

    for (const run of rawRuns) {
      if (run.rescued) rescueCount += 1;
      if (run.stepsTo1000 !== null) {
        count1000 += 1;
        sumTime1000 += run.stepsTo1000 * intervalSec;
      }
      if (run.stepsTo1500 !== null) {
        count1500 += 1;
        sumSteps1500 += run.stepsTo1500;
        const t = run.stepsTo1500 * intervalSec;
        sumTime1500 += t;
        if (t <= 90) within90s += 1;
      } else {
        stuckBefore1500 += 1;
      }
      if (run.stepsTo2500 !== null) {
        count2500 += 1;
        sumSteps2500 += run.stepsTo2500;
        const t = run.stepsTo2500 * intervalSec;
        sumTime2500 += t;
        if (t <= 120) within120s += 1;
      } else {
        stuckBefore2500 += 1;
      }
    }

    return {
      rating,
      leagueId: getLeagueForRating(rating).id,
      moveIntervalMs: opp.moveIntervalMs,
      games: botGames,
      reached1000Pct: Number(((count1000 / botGames) * 100).toFixed(1)),
      meanTimeTo1000Sec: count1000 > 0 ? Number((sumTime1000 / count1000).toFixed(1)) : 0,
      reached1500Pct: Number(((count1500 / botGames) * 100).toFixed(1)),
      meanMovesTo1500: count1500 > 0 ? Number((sumSteps1500 / count1500).toFixed(1)) : 0,
      meanTimeTo1500Sec: count1500 > 0 ? Number((sumTime1500 / count1500).toFixed(1)) : 0,
      within90sAt1500Pct: Number(((within90s / botGames) * 100).toFixed(1)),
      reached2500Pct: Number(((count2500 / botGames) * 100).toFixed(1)),
      meanMovesTo2500: count2500 > 0 ? Number((sumSteps2500 / count2500).toFixed(1)) : 0,
      meanTimeTo2500Sec: count2500 > 0 ? Number((sumTime2500 / count2500).toFixed(1)) : 0,
      within120sAt2500Pct: Number(((within120s / botGames) * 100).toFixed(1)),
      rescueUsedPct: Number(((rescueCount / botGames) * 100).toFixed(1)),
      stuckBefore1500Pct: Number(((stuckBefore1500 / botGames) * 100).toFixed(1)),
      stuckBefore2500Pct: Number(((stuckBefore2500 / botGames) * 100).toFixed(1)),
    };
  });

  return {
    playersPerWinrate,
    seasons,
    daysPerSeason,
    matchesPerDay,
    botGamesPerRating: botGames,
    durationMs: Math.round(performance.now() - t0),
    cohorts,
    softResetJumps,
    botBenchmarks,
  };
}

export function formatVsMmrSimMarkdown(res: VsMmrSimResult): string {
  const lines: string[] = [];
  lines.push(
    `## 3. VS MMR, Season Soft Reset & Bot Pace Simulation (${res.playersPerWinrate}/winrate × ${res.seasons} seasons × ${res.daysPerSeason * res.matchesPerDay} matches/season, ${res.durationMs}ms)`
  );
  lines.push('');
  lines.push(
    '| Winrate | S1 End Mean (Med/P95) | S1 Post-Reset Mean | S3 End Mean (Med/P95) | Drift (S3-S1) | Bronze% | Silver% | Gold% | Diamond% | Master% | GM% | Legend% | Emperor% |'
  );
  lines.push('|---:|---|---:|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|');
  for (const c of res.cohorts) {
    const ld = c.leagueDistPct;
    lines.push(
      `| ${c.trueWinratePct}% | ${c.s1EndMeanMmr} (${c.s1EndMedianMmr}/${c.s1EndP95Mmr}) | ${c.s1PostResetMeanMmr} | ${c.s3EndMeanMmr} (${c.s3EndMedianMmr}/${c.s3EndP95Mmr}) | ${c.mmrDriftS1ToS3 >= 0 ? '+' : ''}${c.mmrDriftS1ToS3} | ${ld.bronze}% | ${ld.silver}% | ${ld.gold}% | ${ld.diamond}% | ${ld.master}% | ${ld.grandmaster}% | ${ld.legend}% | ${ld.emperor}% |`
    );
  }

  lines.push('');
  lines.push('### Season Soft-Reset Boundary Jumps (`calculateSeasonSoftResetMmr`)');
  lines.push('');
  lines.push('| Boundary | `reset(b-1)` | `reset(b)` | Jump Delta |');
  lines.push('|---:|---:|---:|---:|');
  for (const j of res.softResetJumps) {
    lines.push(
      `| ${j.boundary} (${j.beforeMmr}->${j.boundary}) | ${j.resetBefore} | ${j.resetAtBoundary} | ${j.jumpDelta >= 0 ? '+' : ''}${j.jumpDelta} |`
    );
  }

  lines.push('');
  lines.push(`### VsBotRunner Pace Benchmark (${res.botGamesPerRating} games/rating)`);
  lines.push('');
  lines.push(
    '| Rating | League | MOVE_INTERVAL_MS | Reach 1500% | Time->1500 (s) | <=90s % | Reach 2500% | Time->2500 (s) | <=120s % | Rescue % |'
  );
  lines.push('|---:|---|---:|---:|---:|---:|---:|---:|---:|---:|');
  for (const b of res.botBenchmarks) {
    lines.push(
      `| ${b.rating} | ${b.leagueId} | ${b.moveIntervalMs}ms | ${b.reached1500Pct.toFixed(1)}% | ${b.meanTimeTo1500Sec.toFixed(1)}s | ${b.within90sAt1500Pct.toFixed(1)}% | ${b.reached2500Pct.toFixed(1)}% | ${b.meanTimeTo2500Sec.toFixed(1)}s | ${b.within120sAt2500Pct.toFixed(1)}% | ${b.rescueUsedPct.toFixed(1)}% |`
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
  const res = runVsMmrSim({
    playersPerWinrate: parseNumericArg(argv, 'players', 1000, 100),
    seasons: parseNumericArg(argv, 'seasons', 3, 2),
    botGames: parseNumericArg(argv, 'botGames', 500, 50),
  });
  console.log(formatVsMmrSimMarkdown(res));
  console.log('\n```json\n' + JSON.stringify(res, null, 2) + '\n```');
}
