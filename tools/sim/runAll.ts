import { formatAdventureSimMarkdown, runAdventureSim } from './adventureSim';
import { formatEconomySimMarkdown, runEconomySim } from './economySim';
import { formatPuzzleSimMarkdown, runPuzzleSim } from './puzzleSim';
import { formatVsMmrSimMarkdown, runVsMmrSim } from './vsMmrSim';

function parseArg(argv: string[], name: string, fallback: number, min: number): number {
  const prefix = `--${name}=`;
  for (const arg of argv) {
    if (arg.startsWith(prefix)) {
      const n = Number(arg.slice(prefix.length));
      if (Number.isFinite(n) && n >= min) return Math.floor(n);
    }
  }
  return fallback;
}

function main() {
  const argv = process.argv.slice(2);
  const games = parseArg(argv, 'games', 500, 100);
  const attemptsPerLevel = parseArg(argv, 'attempts', 200, 50);
  const playersPerWinrate = parseArg(argv, 'players', 1000, 100);
  const seasons = parseArg(argv, 'seasons', 3, 2);
  const botGames = parseArg(argv, 'botGames', 500, 50);
  const days = parseArg(argv, 'days', 365, 30);
  const wheelSpins = parseArg(argv, 'spins', 100_000, 1000);

  const suiteStart = performance.now();

  const puzzle = runPuzzleSim({ games });
  const adventure = runAdventureSim({ attemptsPerLevel });
  const vsMmr = runVsMmrSim({ playersPerWinrate, seasons, botGames });
  const economy = runEconomySim({ days, wheelSpins });

  const totalDurationMs = Math.round(performance.now() - suiteStart);

  const summaryHeader = [
    '# KuboClash Systems Simulation Suite — Baseline Report',
    '',
    '| Simulator | Scope | Duration |',
    '|---|---|---:|',
    `| 1. Puzzle & Classic (\`puzzleSim.ts\`) | ${puzzle.gamesPerMode.toLocaleString('en-US')} Classic + ${puzzle.gamesPerMode.toLocaleString('en-US')} Bomb Rain games | ${puzzle.durationMs}ms |`,
    `| 2. Adventure (\`adventureSim.ts\`) | 20 levels × ${adventure.attemptsPerLevel.toLocaleString('en-US')} attempts × 2 modes (${(adventure.totalAttempts * 2).toLocaleString('en-US')} total) | ${adventure.durationMs}ms |`,
    `| 3. VS MMR & Bot (\`vsMmrSim.ts\`) | ${vsMmr.playersPerWinrate}/winrate × 6 cohorts × ${vsMmr.seasons} seasons + ${vsMmr.botGamesPerRating} bot runs/rating | ${vsMmr.durationMs}ms |`,
    `| 4. Economy (\`economySim.ts\`) | ${economy.days}d × 4 cohorts + ${economy.luckyWheelAudit.spins.toLocaleString('en-US')} wheel spins + Pass audit | ${economy.durationMs}ms |`,
    `| **Total Suite** | **All 4 simulators** | **${totalDurationMs}ms** |`,
  ].join('\n');

  const jsonPayload = {
    totalDurationMs,
    puzzle,
    adventure,
    vsMmr,
    economy,
  };

  console.log(summaryHeader);
  console.log('\n' + formatPuzzleSimMarkdown(puzzle));
  console.log('\n' + formatAdventureSimMarkdown(adventure));
  console.log('\n' + formatVsMmrSimMarkdown(vsMmr));
  console.log('\n' + formatEconomySimMarkdown(economy));
  console.log('\n## JSON Summary\n\n```json\n' + JSON.stringify(jsonPayload, null, 2) + '\n```');
}

main();
