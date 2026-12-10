import React, { useEffect, useState } from 'react';
import { calculateSeasonSoftResetMmr, getLeagueForRating, LEAGUE_TIERS } from '../engine/scoring';
import {
  formatCountdown,
  formatVsSeasonLabel,
  getVsSeasonEndDate,
  PlayerProfile,
} from '../systems/economy';
import {
  AwardMedalIcon,
  CheckTickIcon,
  LeagueShieldArt,
  LockPadIcon,
  ShieldProtectIcon,
  SparkleMagicIcon,
  SwordsArt,
  TimerClockIcon,
  TrendUpIcon,
  TrophyArt,
} from './GameIcons';
import { StudioModalHeader } from './components/StudioUI';

interface RankRoadmapModalProps {
  profile: PlayerProfile;
  onClose: () => void;
  onGoToVs?: () => void;
}

const LEAGUE_PERKS: Record<string, string> = {
  bronze: '1.000 & 1.500 Puan 1v1 Arenaları açık',
  silver: '2.500 Puan Usta Arenası (2.6× Çarpan) açılır',
  gold: '4.000 Puan Efsane Finali (3.0× Çarpan) açılır',
  diamond: 'Safir Elmas arması + yüksek haftalık kupa (+160)',
  master: 'Zümrüt Kanatlı Usta arması + prestij ödülleri (+240)',
  grandmaster: 'Yakut Büyük Usta arması • elit rekabet kademesi (+330)',
  legend: 'Altın Hâleli Efsane nişanı • dev sezon ödülü (+440)',
  emperor: 'Zirve Göksel İmparator tacı • en yüksek ödül (+600)',
};

export const RankRoadmapModal: React.FC<RankRoadmapModalProps> = ({
  profile,
  onClose,
  onGoToVs,
}) => {
  const [seasonCountdown, setSeasonCountdown] = useState(() =>
    formatCountdown(getVsSeasonEndDate().getTime() - Date.now())
  );

  useEffect(() => {
    const id = window.setInterval(() => {
      setSeasonCountdown(formatCountdown(getVsSeasonEndDate().getTime() - Date.now()));
    }, 1000);
    return () => clearInterval(id);
  }, []);

  const rating = profile.vsRating;
  const currentLeague = getLeagueForRating(rating);
  const currentIdx = LEAGUE_TIERS.findIndex((t) => t.id === currentLeague.id);
  const nextLeague = currentIdx < LEAGUE_TIERS.length - 1 ? LEAGUE_TIERS[currentIdx + 1] : null;
  const predictedResetMmr = calculateSeasonSoftResetMmr(rating);

  const progressPct = nextLeague
    ? Math.min(
        100,
        Math.max(
          0,
          Math.round(
            ((rating - currentLeague.minRating) / (nextLeague.minRating - currentLeague.minRating)) * 100
          )
        )
      )
    : 100;

  const neededForNext = nextLeague ? Math.max(0, nextLeague.minRating - rating) : 0;

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-card profile-sheet" onClick={(e) => e.stopPropagation()}>
        <StudioModalHeader
          title={
            <>
              <TrendUpIcon size={19} color="#4ADE80" /> Lig &amp; Rütbe Yolu
            </>
          }
          onClose={onClose}
        />

        {/* Hero Current Rank + Progress Bar to Next Tier */}
        <div className="profile-hero-card">
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <div className="profile-crest-badge">
              <LeagueShieldArt size={44} color={currentLeague.color} tierId={currentLeague.id} />
            </div>
            <div style={{ flex: 1, textAlign: 'left' }}>
              <div style={{ fontSize: 11, fontWeight: 800, color: '#fde047', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                Mevcut Ligin
              </div>
              <div className="font-display" style={{ fontSize: 22, fontWeight: 700, color: 'var(--kc-ink-on-dark, #f8fafc)', lineHeight: 1.1 }}>
                {currentLeague.name}
              </div>
              <div className="tabular-nums" style={{ fontSize: 12, fontWeight: 800, color: '#dbeafe', marginTop: 2 }}>
                {rating.toLocaleString('tr-TR')} MMR • {profile.vsWins}G / {profile.vsLosses}M
              </div>
            </div>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11, fontWeight: 800, color: '#e0f2fe' }}>
              <span>
                {nextLeague ? `Sonraki: ${nextLeague.name}` : 'En Yüksek Ligdesin!'}
              </span>
              <span className="tabular-nums" style={{ color: '#fde047' }}>
                {nextLeague
                  ? `+${neededForNext.toLocaleString('tr-TR')} MMR kaldı`
                  : 'ZİRVE'}
              </span>
            </div>
            <div className="rank-progress-track">
              <div
                className="rank-progress-fill"
                style={{ width: `${progressPct}%` }}
              />
            </div>
            {nextLeague && (
              <div className="tabular-nums" style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11, fontWeight: 700, color: '#e0f2fe' }}>
                <span>{currentLeague.minRating.toLocaleString('tr-TR')} MMR</span>
                <span>{progressPct}%</span>
                <span>{nextLeague.minRating.toLocaleString('tr-TR')} MMR</span>
              </div>
            )}
          </div>
        </div>

        {/* Active Season Reset Countdown + Soft-Reset Forecast */}
        <div className="modal-stat-box" style={{ width: '100%', textAlign: 'left', display: 'flex', flexDirection: 'column', gap: 6 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 6 }}>
            <span style={{ fontSize: 11, fontWeight: 800, color: '#1d4ed8', display: 'inline-flex', alignItems: 'center', gap: 4 }}>
              <TimerClockIcon size={14} color="#F59E0B" /> {formatVsSeasonLabel(profile.vsSeasonId)} Sezonu
            </span>
            <span className="font-display tabular-nums" style={{ fontSize: 13, fontWeight: 700, color: '#b45309' }}>
              {seasonCountdown}
            </span>
          </div>
          <div className="tabular-nums" style={{ fontSize: 11.5, fontWeight: 700, color: '#334e86', lineHeight: 1.45 }}>
            Sezon bugün biterse: <strong>{currentLeague.name} Rozeti</strong> +{' '}
            <strong style={{ color: '#b45309' }}>+{currentLeague.weeklyRewardTrophies} Kupa</strong> kazanır, yeni sezona{' '}
            <strong style={{ color: '#1d4ed8' }}>{predictedResetMmr.toLocaleString('tr-TR')} MMR</strong> ile başlarsın.
          </div>
        </div>

        {/* Full 8-League Ladder */}
        <div style={{ width: '100%', display: 'flex', flexDirection: 'column', gap: 8 }}>
          {LEAGUE_TIERS.map((tier, idx) => {
            const nextTier = LEAGUE_TIERS[idx + 1];
            const rangeLabel = nextTier
              ? `${tier.minRating.toLocaleString('tr-TR')} – ${(nextTier.minRating - 1).toLocaleString('tr-TR')} MMR`
              : `${tier.minRating.toLocaleString('tr-TR')}+ MMR`;
            const isCurrent = tier.id === currentLeague.id;
            const isPassed = rating >= tier.minRating && !isCurrent;
            const remaining = Math.max(0, tier.minRating - rating);

            return (
              <div
                key={tier.id}
                className={`rank-tier-row ${isCurrent ? 'current' : isPassed ? 'passed' : 'locked'}`}
                style={
                  isCurrent
                    ? {
                        borderWidth: 3,
                        borderColor: '#f59e0b',
                        boxShadow: 'inset 0 2px 0 rgba(254, 249, 195, 0.85), 0 4px 0 #b45309, 0 0 0 3px rgba(251, 191, 36, 0.35)',
                        transform: 'scale(1.015)',
                      }
                    : undefined
                }
              >
                <div className="rank-shield-well">
                  <LeagueShieldArt size={32} color={tier.color} tierId={tier.id} />
                </div>

                <div style={{ flex: 1, textAlign: 'left', minWidth: 0 }}>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 6 }}>
                    <span className="font-display" style={{ fontSize: 15, fontWeight: 700 }}>
                      {tier.name}
                    </span>
                    <span className={`rank-status-pill tabular-nums ${isCurrent ? 'current' : isPassed ? 'passed' : ''}`}>
                      {isCurrent ? (
                        'Buradasın'
                      ) : isPassed ? (
                        <>
                          <CheckTickIcon size={12} color="#22C55E" /> Geçildi
                        </>
                      ) : (
                        <>
                          <LockPadIcon size={11} color="#334e86" /> +{remaining.toLocaleString('tr-TR')}
                        </>
                      )}
                    </span>
                  </div>

                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 6, marginTop: 2 }}>
                    <span className="tabular-nums" style={{ fontSize: 11, fontWeight: 800, color: '#1d4ed8' }}>{rangeLabel}</span>
                    <span className="tabular-nums" style={{ fontSize: 11, fontWeight: 800, color: '#b45309', display: 'inline-flex', alignItems: 'center', gap: 3 }}>
                      Haftalık +{tier.weeklyRewardTrophies} <TrophyArt size={12} />
                    </span>
                  </div>

                  <div style={{ fontSize: 11, fontWeight: 700, color: '#334e86', marginTop: 3 }}>
                    {LEAGUE_PERKS[tier.id]}
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {/* Past Season Rank Badges Gallery */}
        <div style={{ width: '100%', display: 'flex', flexDirection: 'column', gap: 7 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span className="tabular-nums" style={{ fontSize: 11, fontWeight: 800, color: '#1d4ed8', display: 'inline-flex', alignItems: 'center', gap: 4, textTransform: 'uppercase' }}>
              <AwardMedalIcon size={14} color="#FBBF24" /> Geçmiş Sezon Rank Rozetlerin ({profile.pastSeasonBadges.length})
            </span>
          </div>
          {profile.pastSeasonBadges.length === 0 ? (
            <div className="modal-stat-box" style={{ fontSize: 11.5, fontWeight: 700, color: '#334e86', textAlign: 'left', lineHeight: 1.45 }}>
              İlk sezonun devam ediyor! Ay sonunda ulaştığın ligin kalıcı rozeti burada ve profil kartında ömür boyu sergilenecek.
            </div>
          ) : (
            <div className="season-badge-grid">
              {profile.pastSeasonBadges.map((b) => (
                <div key={b.seasonId} className="season-badge-card" style={{ borderColor: b.leagueColor }}>
                  <LeagueShieldArt size={28} color={b.leagueColor} tierId={b.leagueId} />
                  <div className="font-display" style={{ fontSize: 12, fontWeight: 700, lineHeight: 1.1 }}>
                    {b.leagueName.replace(' Ligi', '')}
                  </div>
                  <div className="tabular-nums" style={{ fontSize: 11, fontWeight: 800, color: '#1d4ed8' }}>{b.seasonLabel}</div>
                  <div className="tabular-nums" style={{ fontSize: 11, fontWeight: 700, color: '#334e86' }}>
                    {b.finalMmr.toLocaleString('tr-TR')} MMR
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Concise MMR Rules Info — 3 Scannable Icon-Badge Chips */}
        <div className="modal-stat-box" style={{ width: '100%', textAlign: 'left', display: 'flex', flexDirection: 'column', gap: 7 }}>
          <div style={{ fontSize: 11, fontWeight: 800, color: '#1d4ed8', display: 'inline-flex', alignItems: 'center', gap: 4 }}>
            <SparkleMagicIcon size={14} color="#34D399" /> Dengeli MMR &amp; Lig Koruma Kuralları
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 8 }}>
            <div
              style={{
                padding: '9px 8px',
                borderRadius: 11,
                background: 'rgba(34, 197, 94, 0.14)',
                border: '1.5px solid rgba(22, 163, 74, 0.38)',
                display: 'flex',
                flexDirection: 'column',
                gap: 3,
              }}
            >
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4, fontSize: 11, fontWeight: 800, color: '#15803d' }}>
                <TrendUpIcon size={13} color="#16a34a" /> Galibiyet
              </span>
              <span className="tabular-nums" style={{ fontSize: 11, fontWeight: 700, color: '#334e86', lineHeight: 1.3 }}>
                +14 ile +40 MMR kazan
              </span>
            </div>

            <div
              style={{
                padding: '9px 8px',
                borderRadius: 11,
                background: 'rgba(59, 130, 246, 0.12)',
                border: '1.5px solid rgba(37, 99, 235, 0.35)',
                display: 'flex',
                flexDirection: 'column',
                gap: 3,
              }}
            >
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4, fontSize: 11, fontWeight: 800, color: '#1d4ed8' }}>
                <ShieldProtectIcon size={13} color="#2563eb" /> Koruma
              </span>
              <span className="tabular-nums" style={{ fontSize: 11, fontWeight: 700, color: '#334e86', lineHeight: 1.3 }}>
                %75 hedef &amp; seri kayıp hafifler
              </span>
            </div>

            <div
              style={{
                padding: '9px 8px',
                borderRadius: 11,
                background: 'rgba(245, 158, 11, 0.14)',
                border: '1.5px solid rgba(217, 119, 6, 0.38)',
                display: 'flex',
                flexDirection: 'column',
                gap: 3,
              }}
            >
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4, fontSize: 11, fontWeight: 800, color: '#b45309' }}>
                <SparkleMagicIcon size={13} color="#d97706" /> Düşme Yastığı
              </span>
              <span className="tabular-nums" style={{ fontSize: 11, fontWeight: 700, color: '#334e86', lineHeight: 1.3 }}>
                İlk kayıpta sınırda kalırsın
              </span>
            </div>
          </div>
        </div>

        {onGoToVs && (
          <div className="modal-sticky-footer slate">
            <button
              className="btn-game btn-battle"
              style={{ width: '100%', minHeight: 48, padding: '12px 16px', fontSize: 16 }}
              onClick={() => {
                onClose();
                onGoToVs();
              }}
            >
              <SwordsArt size={18} /> 1v1 VS ile Lig Yüksel
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
