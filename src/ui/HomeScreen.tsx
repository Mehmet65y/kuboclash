import React, { useEffect, useState } from 'react';
import { resolveCuratedThemeId } from '../design/tokens';
import { getLeagueForRating } from '../engine/scoring';
import { formatCountdown, getWeeklyResetDate, PlayerProfile } from '../systems/economy';
import { ADVENTURE_LEVELS } from '../systems/levels';
import { getCuratedThemes, getThemeById } from '../systems/themes';
import {
  AdventureMapIcon,
  AwardMedalIcon,
  CheckTickIcon,
  ChevronRightIcon,
  ClassicInfiniteIcon,
  FlameStreakIcon,
  KuboCrest,
  LeagueShieldArt,
  LockPadIcon,
  SparkleMagicIcon,
  SwordsArt,
  TimerClockIcon,
  TrophyArt,
} from './GameIcons';

interface HomeScreenProps {
  profile: PlayerProfile;
  onStartClassic: () => void;
  onStartVs: () => void;
  onStartLevel: (levelId: number) => void;
  onOpenLeaderboard: () => void;
  onOpenRankRoadmap: () => void;
  onOpenShop: () => void;
}

export const HomeScreen: React.FC<HomeScreenProps> = ({
  profile,
  onStartClassic,
  onStartVs,
  onStartLevel,
  onOpenLeaderboard,
  onOpenRankRoadmap,
  onOpenShop,
}) => {
  const [countdown, setCountdown] = useState(() =>
    formatCountdown(getWeeklyResetDate().getTime() - Date.now())
  );
  const [showLevels, setShowLevels] = useState(false);

  useEffect(() => {
    const id = window.setInterval(() => {
      setCountdown(formatCountdown(getWeeklyResetDate().getTime() - Date.now()));
    }, 1000);
    return () => clearInterval(id);
  }, []);

  const league = getLeagueForRating(profile.vsRating);
  const curatedThemes = getCuratedThemes();
  const curatedThemeId = resolveCuratedThemeId(profile.activeTheme);
  const resolvedTheme = getThemeById(curatedThemeId);
  const activeTheme = resolvedTheme.imageUrl.endsWith('.jpg')
    ? resolvedTheme
    : curatedThemes[0] ?? resolvedTheme;

  const highestUnlocked = Math.min(
    ADVENTURE_LEVELS.length,
    Math.max(1, ...profile.completedLevels.map((n) => n + 1))
  );

  return (
    <div className="home-stage">
      {/* Airy Royal Blue Top Lockup: Crest + Wordmark + Single Weekly League Pill */}
      <div className="home-logo-lockup">
        <div className="home-crest-stage">
          <span className="home-float-cube cube-sky" aria-hidden="true" />
          <span className="home-float-cube cube-amber" aria-hidden="true" />
          <span className="home-float-cube cube-rose" aria-hidden="true" />
          <span className="home-float-cube cube-emerald" aria-hidden="true" />
          <div className="home-crest-glow" aria-hidden="true" />
          <KuboCrest size={62} />
        </div>
        <h1 className="home-wordmark">
          <span className="kubo">KUBO</span>
          <span className="clash">CLASH</span>
        </h1>
        <button type="button" className="weekly-ribbon" onClick={onOpenLeaderboard}>
          <TimerClockIcon size={15} color="#F59E0B" />
          <span>Haftalık Lig</span>
          <strong>{countdown}</strong>
        </button>
      </div>

      {/* Unified 2-Region Center Hub: Sibling Showcase Controls + Curated .jpg Arena Window + Docked Stats */}
      <div className="arena-showcase-pedestal">
        <div className="arena-showcase-header">
          <button
            type="button"
            className="arena-league-pill arena-league-trigger"
            title="Lig & Rank Yolu"
            onClick={onOpenRankRoadmap}
          >
            <LeagueShieldArt size={16} color={league.color} />
            <span className="tabular-nums">{league.name} • {profile.vsRating} MMR</span>
          </button>
          <button
            type="button"
            className="arena-swap-pill arena-swap-trigger"
            onClick={onOpenShop}
          >
            <span>Temalar</span>
            <ChevronRightIcon size={13} color="#1d4ed8" />
          </button>
        </div>

        <button
          type="button"
          className="arena-showcase-window"
          style={{ backgroundImage: `url('${activeTheme.imageUrl}')` }}
          aria-label={`Temalar: ${activeTheme.name}`}
          onClick={onOpenShop}
        >
          <div className="arena-showcase-bottom">
            <div className="font-display game-stroke" style={{ fontSize: 21, fontWeight: 700, lineHeight: 1.08 }}>
              {activeTheme.name}
            </div>
          </div>
        </button>

        <div className="home-stats-dock">
          <div className="home-stat-cell">
            <span className="home-stat-label">
              <AwardMedalIcon size={13} color="#F59E0B" /> En İyi
            </span>
            <span className="home-stat-val tabular-nums" style={{ color: '#b45309' }}>
              {profile.bestClassicScore.toLocaleString('tr-TR')}
            </span>
          </div>
          <div className="home-stat-cell home-stat-divider">
            <span className="home-stat-label">
              <FlameStreakIcon size={13} color="#FB923C" /> Haftalık
            </span>
            <span className="home-stat-val tabular-nums" style={{ color: '#1d4ed8' }}>
              {profile.weeklyBestScore.toLocaleString('tr-TR')}
            </span>
          </div>
          <div className="home-stat-cell">
            <span className="home-stat-label">
              <SparkleMagicIcon size={13} color="#34D399" /> Macera
            </span>
            <span className="home-stat-val tabular-nums" style={{ color: '#15803d' }}>
              {profile.completedLevels.length}/{ADVENTURE_LEVELS.length}
            </span>
          </div>
        </div>
      </div>

      {/* Expandable Adventure Level Map (Mat Slate-Stone Panel) */}
      {showLevels && (
        <div className="game-panel studio-panel">
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              marginBottom: 10,
            }}
          >
            <span className="font-display" style={{ fontSize: 16, fontWeight: 700 }}>
              Bölüm Seç
            </span>
            <span className="tabular-nums" style={{ fontSize: 11, color: 'var(--ink-mid)', fontWeight: 800 }}>
              {profile.completedLevels.length}/{ADVENTURE_LEVELS.length} Tamamlandı
            </span>
          </div>
          <div className="level-grid">
            {ADVENTURE_LEVELS.map((lvl) => {
              const done = profile.completedLevels.includes(lvl.id);
              const unlocked = lvl.id <= highestUnlocked;
              return (
                <button
                  key={lvl.id}
                  type="button"
                  className={`level-node ${done ? 'done' : unlocked ? 'next' : 'locked'}`}
                  disabled={!unlocked}
                  onClick={() => onStartLevel(lvl.id)}
                >
                  <span style={{ fontSize: 16, fontWeight: 700 }}>
                    {done ? (
                      <CheckTickIcon size={17} color="#22C55E" />
                    ) : unlocked ? (
                      lvl.id
                    ) : (
                      <LockPadIcon size={15} color="#94A3B8" />
                    )}
                  </span>
                  <span
                    className="tabular-nums"
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 2,
                      fontSize: 10,
                      color: '#b45309',
                      fontWeight: 800,
                    }}
                  >
                    +{lvl.rewardTrophies}
                    <TrophyArt size={11} />
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Thumb-Zone Studio Play Deck: Dominant Royal Gold Hero CTA + Secondary Mode Pair */}
      <div className="home-action-deck">
        <button type="button" className="btn-game btn-play-hero btn-shine-sweep" onClick={onStartClassic}>
          <ClassicInfiniteIcon size={25} color="#FEF9C3" />
          KLASİK OYNA
        </button>

        <div className="mode-row">
          <button type="button" className="mode-tile-vs" onClick={onStartVs}>
            <SwordsArt size={22} />
            <div className="mode-tile-title">1v1 VS</div>
            <div className="mode-tile-sub">{league.name}</div>
          </button>

          <button type="button" className="mode-tile-adventure" onClick={() => setShowLevels((v) => !v)}>
            <AdventureMapIcon size={22} color="#FEF08A" />
            <div className="mode-tile-title">MACERA</div>
            <div className="mode-tile-sub tabular-nums">Bölüm {highestUnlocked}/{ADVENTURE_LEVELS.length}</div>
          </button>
        </div>
      </div>
    </div>
  );
};
