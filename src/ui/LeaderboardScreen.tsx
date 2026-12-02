import React, { useEffect, useMemo, useState } from 'react';
import { getLeagueForRating, LEAGUE_TIERS } from '../engine/scoring';
import { ThemePreviewBoard } from '../render/ThemePreviewBoard';
import { getCrownById } from '../systems/achievements';
import {
  formatCountdown,
  formatVsSeasonLabel,
  getVsSeasonEndDate,
  getWeeklyResetDate,
  PlayerProfile,
} from '../systems/economy';
import { buildLeaderboard, LeaderboardEntry, LeaderboardTab, WEEKLY_PRIZE_TIERS } from '../systems/leaderboard';
import { multiplayer } from '../systems/multiplayer';
import { getBlockSkinById, getThemeById } from '../systems/themes';
import {
  CloseCrossIcon,
  CrownArt,
  EyePreviewIcon,
  LeagueShieldArt,
  SwordsArt,
  TimerClockIcon,
  TrophyArt,
} from './GameIcons';

interface LeaderboardScreenProps {
  profile: PlayerProfile;
  onStartVs: () => void;
  onOpenRankRoadmap: () => void;
  onOpenProfileCrowns: () => void;
}

export const LeaderboardScreen: React.FC<LeaderboardScreenProps> = ({
  profile,
  onStartVs,
  onOpenRankRoadmap,
  onOpenProfileCrowns,
}) => {
  const [tab, setTab] = useState<LeaderboardTab>('weekly');
  const [previewImperial, setPreviewImperial] = useState(false);
  const [countdown, setCountdown] = useState(() =>
    formatCountdown(getWeeklyResetDate().getTime() - Date.now())
  );
  const [seasonCountdown, setSeasonCountdown] = useState(() =>
    formatCountdown(getVsSeasonEndDate().getTime() - Date.now())
  );

  useEffect(() => {
    const id = window.setInterval(() => {
      const now = Date.now();
      setCountdown(formatCountdown(getWeeklyResetDate().getTime() - now));
      setSeasonCountdown(formatCountdown(getVsSeasonEndDate().getTime() - now));
    }, 1000);
    return () => clearInterval(id);
  }, []);

  const imperialTheme = getThemeById('golden-empire');
  const activeSkin = getBlockSkinById(profile.activeBlockSkin);
  const equippedCrown = getCrownById(profile.equippedCrown);

  const localEntries = useMemo(() => buildLeaderboard(tab, profile), [tab, profile]);
  const [serverEntries, setServerEntries] = useState<LeaderboardEntry[] | null>(null);

  useEffect(() => {
    let active = true;
    setServerEntries(null);
    void multiplayer.fetchLeaderboard(tab, profile.id).then((res) => {
      if (active && res && res.length > 0) {
        setServerEntries(res);
      }
    });
    return () => {
      active = false;
    };
  }, [tab, profile.id, profile.bestClassicScore, profile.weeklyBestScore, profile.vsRating]);

  const entries = serverEntries ?? localEntries;
  const selfIndex = entries.findIndex((e) => e.isSelf);
  const selfEntry = selfIndex >= 0 ? entries[selfIndex] : null;
  const top1 = entries[0];
  const top2 = entries[1];
  const top3 = entries[2];
  const rest = entries.slice(3);

  const initials = (name: string) => name.slice(0, 2).toUpperCase();

  return (
    <div className="screen-body">
      {/* Clean 3-Tab Leaderboard: Haftalık | Global | VS Ligi (TR removed) */}
      <div className="tab-bar">
        <button className={`tab-btn ${tab === 'weekly' ? 'active' : ''}`} onClick={() => setTab('weekly')}>
          Haftalık
        </button>
        <button className={`tab-btn ${tab === 'global' ? 'active' : ''}`} onClick={() => setTab('global')}>
          Global
        </button>
        <button className={`tab-btn ${tab === 'vs' ? 'active' : ''}`} onClick={() => setTab('vs')}>
          VS Ligi
        </button>
      </div>

      <div key={tab} className="tab-stage">
      {/* WEEKLY TAB: Exclusive Champion Theme Reward Showcase + Countdown */}
      {tab === 'weekly' && (
        <>
          <div
            className="champ-showcase-card"
            style={{
              backgroundImage: `linear-gradient(135deg, rgba(24,10,2,0.88) 45%, rgba(24,10,2,0.38) 100%), url('${imperialTheme.imageUrl}')`,
            }}
          >
            <div style={{ flex: 1 }}>
              <div
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 5,
                  fontSize: 10,
                  fontWeight: 800,
                  color: '#fde047',
                  textTransform: 'uppercase',
                  letterSpacing: '0.06em',
                }}
              >
                <CrownArt size={14} color="#facc15" /> Haftalık 1. Şampiyon Ödülü
              </div>
              <div className="font-display" style={{ fontSize: 19, fontWeight: 700, marginTop: 2 }}>
                Altın İmparatorluk Teması
              </div>
              <div style={{ fontSize: 11, color: '#fde68a', fontWeight: 600, marginTop: 2, lineHeight: 1.35 }}>
                +300 Kupa + Şampiyon Tacı • <strong>Art arda 2 hafta 1. ol</strong> → Çifte Altın Koleksiyon Tacı!
              </div>
              <div style={{ display: 'flex', gap: 8, marginTop: 9 }}>
                <button
                  className="btn-game btn-gold"
                  style={{ padding: '7px 12px', fontSize: 12 }}
                  onClick={() => setPreviewImperial(true)}
                >
                  <EyePreviewIcon size={14} /> Temayı Önizle
                </button>
                <button
                  className="btn-game btn-slate"
                  style={{ padding: '7px 12px', fontSize: 12 }}
                  onClick={onOpenProfileCrowns}
                >
                  Taçlar &amp; Başarımlar
                </button>
              </div>
            </div>
          </div>

          <div className="game-panel" style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div>
                <div
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 5,
                    fontSize: 11,
                    fontWeight: 800,
                    color: 'var(--accent)',
                    textTransform: 'uppercase',
                  }}
                >
                  <TimerClockIcon size={14} /> Pazar 23:59 Sıfırlanır
                </div>
                <div className="font-display tabular-nums" style={{ fontSize: 20, fontWeight: 700, marginTop: 1 }}>
                  {countdown}
                </div>
              </div>
              <div style={{ textAlign: 'right' }}>
                <div style={{ fontSize: 11, color: 'var(--muted)', fontWeight: 700 }}>
                  Seri 1.lik: {profile.consecutiveWeeklyFirsts}×
                </div>
                <div className="font-display tabular-nums" style={{ fontSize: 22, fontWeight: 700, color: '#d97706' }}>
                  #{selfIndex + 1}
                </div>
              </div>
            </div>

            <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
              {WEEKLY_PRIZE_TIERS.slice(0, 4).map((tier) => (
                <span
                  key={tier.rankLabel}
                  className="arcade-chip"
                  style={{ color: tier.accent }}
                >
                  {tier.rankLabel.replace(/[^\w\s.ğüşöçıİĞÜŞÖÇ]/g, '').trim()}: +{tier.trophies}
                  <TrophyArt size={11} />
                </span>
              ))}
            </div>
          </div>
        </>
      )}

      {tab === 'global' && (
        <div
          className="game-panel"
          style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '12px 14px' }}
        >
          <div>
            <div className="font-display" style={{ fontSize: 17, fontWeight: 700 }}>
              Global Kalıcı Liderlik
            </div>
            <div style={{ fontSize: 12, color: 'var(--muted)', fontWeight: 600 }}>
              Hiç sıfırlanmaz • Tüm zamanların en yüksek Klasik rekorları
            </div>
          </div>
          <div className="font-display" style={{ fontSize: 22, fontWeight: 700, color: '#d97706' }}>
            #{selfIndex + 1}
          </div>
        </div>
      )}

      {tab === 'vs' && (
        <div className="game-panel" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 9 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <LeagueShieldArt size={28} color={getLeagueForRating(profile.vsRating).color} />
                <div className="font-display" style={{ fontSize: 16, fontWeight: 700, lineHeight: 1.15 }}>
                  MMR • {formatVsSeasonLabel(profile.vsSeasonId)}
                </div>
              </div>
              <div style={{ fontSize: 11, color: '#1d4ed8', fontWeight: 800, display: 'inline-flex', alignItems: 'center', gap: 4, whiteSpace: 'nowrap' }}>
                <TimerClockIcon size={13} /> <span className="tabular-nums">{seasonCountdown}</span>
              </div>
            </div>
            <div style={{ display: 'flex', gap: 8 }}>
              <button
                type="button"
                className="btn-game btn-slate"
                style={{ flex: 1, padding: '8px 10px', fontSize: 12, whiteSpace: 'nowrap' }}
                onClick={onOpenRankRoadmap}
              >
                Lig Yolu
              </button>
              <button
                type="button"
                className="btn-game btn-battle"
                style={{ flex: 1, padding: '8px 12px', fontSize: 13, whiteSpace: 'nowrap' }}
                onClick={onStartVs}
              >
                <SwordsArt size={15} /> Lobi
              </button>
            </div>
          </div>

          <div className="season-reset-strip">
            <div>
              <div style={{ fontSize: 10, fontWeight: 800, color: 'var(--ink-mid)', textTransform: 'uppercase' }}>
                Sezon Sıran &amp; MMR
              </div>
              <div className="font-display" style={{ fontSize: 16, fontWeight: 700, color: '#1d4ed8' }}>
                {selfIndex >= 0 ? `#${selfIndex + 1}` : '—'} • {profile.vsRating.toLocaleString('tr-TR')} MMR
              </div>
            </div>
            <div style={{ textAlign: 'right' }}>
              <div style={{ fontSize: 10, fontWeight: 800, color: 'var(--ink-mid)', textTransform: 'uppercase' }}>
                Tüm Zamanlar Zirve
              </div>
              <div className="font-display" style={{ fontSize: 16, fontWeight: 700, color: '#b45309' }}>
                {Math.max(profile.peakVsRating || 0, profile.vsRating).toLocaleString('tr-TR')} MMR
              </div>
            </div>
          </div>

          <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
            {LEAGUE_TIERS.map((tier) => (
              <span
                key={tier.id}
                className="arcade-chip"
                style={{ color: tier.color }}
              >
                {tier.name.replace(' Ligi', '')} ({tier.minRating}+): +{tier.weeklyRewardTrophies}
                <TrophyArt size={11} />
              </span>
            ))}
          </div>

          <div style={{ fontSize: 11, color: 'var(--ink-mid)', fontWeight: 700, lineHeight: 1.35 }}>
            Ay sonunda MMR yumuşak sıfırlanır ve bitirdiğin ligin kalıcı <strong>Sezon Rank Rozeti</strong> profiline işlenir.
            {profile.pastSeasonBadges.length > 0 && (
              <> ({profile.pastSeasonBadges.length} geçmiş sezon rozetin var)</>
            )}
          </div>
        </div>
      )}

      {/* TOP 3 ELEVATED PODIUM + RANKED LIST */}
      {top1 && top2 && top3 && (
        <>
          <div className="podium-wrap">
            <div className="podium-col">
              <div className="podium-avatar second">{initials(top2.username)}</div>
              <div className="podium-name">{top2.username}</div>
              <div className="podium-pedestal p2">
                <div className="podium-rank-num">2</div>
                <div className="podium-score">{top2.score.toLocaleString('tr-TR')}</div>
              </div>
            </div>

            <div className="podium-col">
              <CrownArt size={26} color="#FACC15" />
              <div className="podium-avatar first">{initials(top1.username)}</div>
              <div className="podium-name" style={{ color: '#fef08a' }}>
                {top1.username}
              </div>
              <div className="podium-pedestal p1">
                <div className="podium-rank-num">1</div>
                <div className="podium-score">{top1.score.toLocaleString('tr-TR')}</div>
              </div>
            </div>

            <div className="podium-col">
              <div className="podium-avatar third">{initials(top3.username)}</div>
              <div className="podium-name">{top3.username}</div>
              <div className="podium-pedestal p3">
                <div className="podium-rank-num">3</div>
                <div className="podium-score">{top3.score.toLocaleString('tr-TR')}</div>
              </div>
            </div>
          </div>

          <div className="lb-list" style={selfEntry && selfIndex >= 3 ? { paddingBottom: 62 } : undefined}>
            {rest.map((entry, i) => {
              const rank = i + 4;
              const vsLeague = tab === 'vs' ? getLeagueForRating(entry.score) : null;
              return (
                <div key={entry.id} className={`lb-row ${entry.isSelf ? 'self' : ''}`}>
                  <div className="lb-rank-badge">{rank}</div>
                  {vsLeague && <LeagueShieldArt size={22} color={vsLeague.color} />}
                  <div className="lb-user">
                    <div className="lb-name" style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                      <span>{entry.username}</span>
                      {entry.isSelf && equippedCrown && <CrownArt size={14} color={equippedCrown.color} />}
                      {entry.isSelf && <span className="self-tag-pill">Sen</span>}
                    </div>
                    <div className="lb-sub">
                      {tab === 'vs'
                        ? `${vsLeague?.name} • ${entry.wins ?? 0} Galibiyet`
                        : entry.rewardPreview
                          ? `Hafta sonu: ${entry.rewardPreview.replace('🏆', '').trim()} Kupa`
                          : entry.country}
                    </div>
                  </div>
                  <div className="lb-score">
                    <div>{entry.score.toLocaleString('tr-TR')}</div>
                    <div style={{ fontSize: 10, color: 'var(--ink-mid)', fontWeight: 800 }}>
                      {tab === 'vs' ? 'MMR' : 'PUAN'}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {selfEntry && selfIndex >= 3 && (
            <div className="lb-row self lb-sticky-self">
              <div className="lb-rank-badge self-rank">#{selfIndex + 1}</div>
              <div className="lb-user">
                <div className="lb-name" style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                  <span>{selfEntry.username}</span>
                  {equippedCrown && <CrownArt size={14} color={equippedCrown.color} />}
                  <span className="self-tag-pill">Senin Sıran</span>
                </div>
                <div className="lb-sub">
                  {tab === 'weekly'
                    ? 'Pazar 23:59 ödül sıralaması'
                    : tab === 'vs'
                      ? `${getLeagueForRating(selfEntry.score).name}`
                      : 'Global kalıcı rekor'}
                </div>
              </div>
              <div className="lb-score" style={{ color: '#78350f' }}>
                {selfEntry.score.toLocaleString('tr-TR')}
              </div>
            </div>
          )}
        </>
      )}
      </div>

      {/* EXCLUSIVE WEEKLY #1 THEME PREVIEW MODAL */}
      {previewImperial && (
        <div className="modal-backdrop" onClick={() => setPreviewImperial(false)}>
          <div
            className="preview-modal-card"
            style={{ backgroundImage: `url('${imperialTheme.imageUrl}')` }}
            onClick={(e) => e.stopPropagation()}
          >
            <button className="preview-close-btn" onClick={() => setPreviewImperial(false)} aria-label="Kapat">
              <CloseCrossIcon size={18} />
            </button>
            <div className="preview-modal-inner">
              <div style={{ textAlign: 'center', marginTop: 4 }}>
                <div style={{ fontSize: 11, fontWeight: 800, textTransform: 'uppercase', letterSpacing: '0.07em', color: '#fde047' }}>
                  Haftalık 1. Özel Ödülü
                </div>
                <h2 className="font-display" style={{ margin: '2px 0 0', fontSize: 26 }}>
                  {imperialTheme.name}
                </h2>
              </div>

              <div style={{ filter: 'drop-shadow(0 14px 26px rgba(9, 16, 42, 0.65))' }}>
                <ThemePreviewBoard theme={imperialTheme} skin={activeSkin} size={220} />
              </div>

              <div className="pack-feature-pills">
                {imperialTheme.includedItems.map((item) => (
                  <span key={item} className="pack-feature-pill">
                    {item}
                  </span>
                ))}
              </div>

              <p style={{ margin: 0, fontSize: 12, color: '#fef3c7', textAlign: 'center', lineHeight: 1.4 }}>
                {imperialTheme.description}
              </p>

              <button className="btn-game btn-gold" style={{ width: '100%' }} onClick={() => setPreviewImperial(false)}>
                <CrownArt size={18} color="#3f1d00" /> Haftalık 1. Ol &amp; Kazan!
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
