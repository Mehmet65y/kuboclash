import React, { useEffect, useState } from 'react';
import { Award, Check, Flame, Infinity as InfinityIcon, Lock, Map, Sparkles, Timer } from 'lucide-react';
import { getLeagueForRating } from '../engine/scoring';
import { formatCountdown, getWeeklyResetDate, PlayerProfile } from '../systems/economy';
import { ADVENTURE_LEVELS } from '../systems/levels';
import { getThemeById } from '../systems/themes';
import { KuboCrest, LeagueShieldArt, SwordsArt, TrophyArt } from './GameIcons';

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
  const activeTheme = getThemeById(profile.activeTheme);
  const highestUnlocked = Math.min(
    ADVENTURE_LEVELS.length,
    Math.max(1, ...profile.completedLevels.map((n) => n + 1))
  );

  return (
    <div className="home-stage">
      {/* Bold Extruded Arcade Logo + Floating 2.5D Jewel Cubes + Golden Weekly Ribbon */}
      <div className="home-logo-lockup">
        <div className="home-crest-stage">
          <span className="home-float-cube cube-sky" aria-hidden="true" />
          <span className="home-float-cube cube-amber" aria-hidden="true" />
          <span className="home-float-cube cube-rose" aria-hidden="true" />
          <span className="home-float-cube cube-emerald" aria-hidden="true" />
          <div className="home-crest-glow" aria-hidden="true" />
          <KuboCrest size={68} />
        </div>
        <h1 className="home-wordmark">
          <span className="kubo">KUBO</span>
          <span className="clash">CLASH</span>
        </h1>
        <button className="weekly-ribbon" onClick={onOpenLeaderboard}>
          <Timer size={14} color="#d97706" />
          <span>Haftalık Lig:</span>
          <strong>{countdown}</strong>
        </button>
      </div>

      {/* Clash Royale Style Framed Center Arena Pedestal (Tap to switch Theme Packs!) */}
      <div className="arena-showcase-pedestal">
        <div
          className="arena-showcase-window"
          style={{ backgroundImage: `url('${activeTheme.imageUrl}')` }}
        >
          <button
            type="button"
            className="arena-showcase-hit"
            aria-label={`Temalar: ${activeTheme.name}`}
            onClick={onOpenShop}
          />
          <div className="arena-showcase-top">
            <button
              type="button"
              className="arena-league-pill arena-league-trigger"
              title="Lig & Rank Yolu"
              onClick={onOpenRankRoadmap}
            >
              <LeagueShieldArt size={16} color={league.color} />
              {league.name} • {profile.vsRating} MMR ▾
            </button>
            <span className="arena-swap-pill">Temalar →</span>
          </div>

          <div className="arena-showcase-bottom">
            <div>
              <div style={{ fontSize: 10, fontWeight: 800, color: '#fde047', textTransform: 'uppercase', letterSpacing: '0.06em' }}>
                Aktif Arena
              </div>
              <div className="font-display game-stroke" style={{ fontSize: 22, fontWeight: 700, lineHeight: 1.05 }}>
                {activeTheme.name}
              </div>
            </div>
            <span className="arena-league-pill" style={{ background: 'rgba(234, 88, 12, 0.9)', borderColor: '#fde68a' }}>
              {profile.vsWins}G / {profile.vsLosses}M
            </span>
          </div>
        </div>
      </div>

      {/* Sculpted Ceramic Stats Bar */}
      <div className="home-stats-strip">
        <div className="home-stat-cell">
          <span className="home-stat-label">
            <Award size={11} color="#d97706" /> En İyi
          </span>
          <span className="home-stat-val" style={{ color: '#b45309' }}>
            {profile.bestClassicScore.toLocaleString('tr-TR')}
          </span>
        </div>
        <div className="home-stat-cell home-stat-divider">
          <span className="home-stat-label">
            <Flame size={11} color="#ea580c" /> Haftalık
          </span>
          <span className="home-stat-val" style={{ color: '#1d4ed8' }}>
            {profile.weeklyBestScore.toLocaleString('tr-TR')}
          </span>
        </div>
        <div className="home-stat-cell">
          <span className="home-stat-label">
            <Sparkles size={11} color="#16a34a" /> Macera
          </span>
          <span className="home-stat-val" style={{ color: '#15803d' }}>
            {profile.completedLevels.length}/{ADVENTURE_LEVELS.length}
          </span>
        </div>
      </div>

      {/* Expandable Adventure Level Map (Mat Slate-Stone Panel) */}
      {showLevels && (
        <div className="game-panel">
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
            <span style={{ fontSize: 11, color: 'var(--ink-mid)', fontWeight: 800 }}>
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
                  className={`level-node ${done ? 'done' : unlocked ? 'next' : 'locked'}`}
                  disabled={!unlocked}
                  onClick={() => onStartLevel(lvl.id)}
                >
                  <span style={{ fontSize: 16, fontWeight: 700 }}>
                    {done ? <Check size={16} color="#15803d" /> : unlocked ? lvl.id : <Lock size={14} />}
                  </span>
                  <span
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

      {/* Thumb-Zone Glossy 3D Play Buttons: Classic Hero + Adventure & 1v1 VS */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 11 }}>
        <button className="btn-game btn-play-hero btn-shine-sweep" style={{ width: '100%' }} onClick={onStartClassic}>
          <InfinityIcon size={24} color="#ffffff" />
          KLASİK OYNA
        </button>

        <div className="mode-row">
          <button className="mode-tile-adventure" onClick={() => setShowLevels((v) => !v)}>
            <Map size={22} color="#ffffff" />
            <div className="mode-tile-title">MACERA</div>
            <div className="mode-tile-sub">Bölüm {highestUnlocked}/{ADVENTURE_LEVELS.length}</div>
          </button>

          <button className="mode-tile-vs" onClick={onStartVs}>
            <SwordsArt size={22} />
            <div className="mode-tile-title">1v1 VS</div>
            <div className="mode-tile-sub">{league.name}</div>
          </button>
        </div>
      </div>
    </div>
  );
};
