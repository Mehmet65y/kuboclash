import React, { useEffect, useState } from 'react';
import { resolveCuratedThemeId } from '../design/tokens';
import { getLeagueForRating } from '../engine/scoring';
import { formatCountdown, getWeeklyResetDate, PlayerProfile } from '../systems/economy';
import { countClaimableDailyRewards } from '../systems/dailyQuests';
import {
  ADVENTURE_LEVELS,
  ADVENTURE_STAR_CHESTS,
  ADVENTURE_WORLDS,
  AdventureWorldId,
  getAdventureLevel,
  getLevelStars,
  getTotalAdventureStars,
} from '../systems/levels';
import { getCuratedThemes, getThemeById } from '../systems/themes';
import {
  AdventureMapIcon,
  AwardMedalIcon,
  CalendarGiftIcon,
  CheckTickIcon,
  ChevronRightIcon,
  ClassicInfiniteIcon,
  FlameStreakIcon,
  KuboCrest,
  LeagueShieldArt,
  LockPadIcon,
  SparkleMagicIcon,
  StarRatingIcon,
  SwordsArt,
  TimerClockIcon,
  TreasureChestIcon,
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
  onOpenDailyHub: () => void;
  onClaimStarChest: (starsRequired: number) => void;
}

export const HomeScreen: React.FC<HomeScreenProps> = ({
  profile,
  onStartClassic,
  onStartVs,
  onStartLevel,
  onOpenLeaderboard,
  onOpenRankRoadmap,
  onOpenShop,
  onOpenDailyHub,
  onClaimStarChest,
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
  const [selectedWorld, setSelectedWorld] = useState<AdventureWorldId>(
    () => getAdventureLevel(highestUnlocked).worldId
  );
  const totalStars = getTotalAdventureStars(profile);
  const maxStars = ADVENTURE_LEVELS.length * 3;
  const claimedChests = profile.claimedStarChests ?? [];
  const hasReadyStarChest = ADVENTURE_STAR_CHESTS.some(
    (c) => totalStars >= c.starsRequired && !claimedChests.includes(c.starsRequired)
  );
  const worldLevels = ADVENTURE_LEVELS.filter((l) => l.worldId === selectedWorld);
  const claimableDaily = countClaimableDailyRewards(profile);

  return (
    <div className="home-stage">
      {/* Airy Royal Blue Top Lockup: Crest + Wordmark + Weekly & Daily Ribbons */}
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
        <div className="home-top-ribbons">
          <button type="button" className="weekly-ribbon" onClick={onOpenLeaderboard}>
            <TimerClockIcon size={14} color="#F59E0B" />
            <span>Haftalık</span>
            <strong>{countdown}</strong>
          </button>
          <button type="button" className="daily-hub-ribbon" onClick={onOpenDailyHub}>
            <CalendarGiftIcon size={15} color="#38BDF8" />
            <span>Günlük</span>
            {claimableDaily > 0 && <span className="daily-claim-badge tabular-nums">{claimableDaily}</span>}
          </button>
        </div>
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

      {/* Expandable 3-World Adventure Map & Star Chests */}
      {showLevels && (
        <div className="game-panel studio-panel adventure-map-panel">
          <div className="adventure-map-header">
            <span className="font-display" style={{ fontSize: 16, fontWeight: 700 }}>
              Macera Haritası
            </span>
            <span className="adventure-star-counter tabular-nums">
              <StarRatingIcon size={14} filled /> {totalStars}/{maxStars} Yıldız
            </span>
          </div>

          {/* Star Milestone Chest Strip */}
          <div className="star-chest-strip">
            {ADVENTURE_STAR_CHESTS.map((chest) => {
              const claimed = claimedChests.includes(chest.starsRequired);
              const ready = !claimed && totalStars >= chest.starsRequired;
              return (
                <button
                  key={chest.starsRequired}
                  type="button"
                  className={`star-chest-pill ${claimed ? 'claimed' : ready ? 'ready' : ''}`}
                  disabled={!ready}
                  title={`${chest.title}: +${chest.rewardTrophies} Kupa ${chest.rewardAbilityLabel}`}
                  onClick={() => onClaimStarChest(chest.starsRequired)}
                >
                  {claimed ? (
                    <CheckTickIcon size={15} color="#16A34A" />
                  ) : (
                    <TreasureChestIcon size={17} />
                  )}
                  <span className="tabular-nums">{chest.starsRequired}★</span>
                </button>
              );
            })}
          </div>

          {/* 3 Themed Worlds Selector */}
          <div className="tab-bar" style={{ marginBottom: 10 }}>
            {ADVENTURE_WORLDS.map((w) => (
              <button
                key={w.id}
                type="button"
                className={`tab-btn ${selectedWorld === w.id ? 'active' : ''}`}
                style={{ fontSize: 11.5, padding: '8px 6px' }}
                onClick={() => setSelectedWorld(w.id)}
              >
                {w.shortTitle}
              </button>
            ))}
          </div>

          <div key={selectedWorld} className="level-grid tab-stage">
            {worldLevels.map((lvl) => {
              const done = profile.completedLevels.includes(lvl.id);
              const unlocked = lvl.id <= highestUnlocked;
              const stars = getLevelStars(profile, lvl.id);
              return (
                <button
                  key={lvl.id}
                  type="button"
                  className={`level-node ${done ? 'done' : unlocked ? 'next' : 'locked'}`}
                  disabled={!unlocked}
                  onClick={() => onStartLevel(lvl.id)}
                >
                  {lvl.maxMoves && (
                    <span className="level-moves-chip tabular-nums">{lvl.maxMoves}H</span>
                  )}
                  <span
                    className="tabular-nums"
                    style={{
                      fontSize: 14.5,
                      fontWeight: 700,
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 3,
                    }}
                  >
                    {!unlocked && <LockPadIcon size={12} color="#64748B" />}
                    {lvl.id}
                  </span>
                  {done ? (
                    <span className="level-stars-row" aria-label={`${stars} yıldız`}>
                      {[1, 2, 3].map((i) => (
                        <StarRatingIcon key={i} size={10} filled={i <= stars} />
                      ))}
                    </span>
                  ) : (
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
                  )}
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
            {hasReadyStarChest && <span className="mode-tile-alert-dot" aria-hidden="true" />}
            <AdventureMapIcon size={22} color="#FEF08A" />
            <div className="mode-tile-title">MACERA</div>
            <div className="mode-tile-sub tabular-nums">
              Bölüm {highestUnlocked}/{ADVENTURE_LEVELS.length} • {totalStars}★
            </div>
          </button>
        </div>
      </div>
    </div>
  );
};
