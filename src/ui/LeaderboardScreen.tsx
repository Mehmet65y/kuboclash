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
import { multiplayer, PublicLeaderboardProfile } from '../systems/multiplayer';
import { sound } from '../render/audio';
import { getBlockSkinById, getThemeById } from '../systems/themes';
import { RankTagPill } from './components/StudioUI';
import {
  CheckTickIcon,
  CloseCrossIcon,
  CrownArt,
  EyePreviewIcon,
  LeagueShieldArt,
  SwordsArt,
  TimerClockIcon,
  TrophyArt,
  UserAddIcon,
  UserRemoveIcon,
} from './GameIcons';

interface LeaderboardScreenProps {
  profile: PlayerProfile;
  onStartVs: () => void;
  onOpenRankRoadmap: () => void;
  onOpenProfileCrowns: () => void;
  onOpenSelfProfile: () => void;
  onAddFriend: (player: { id: string; username: string; country: string; vsRating: number }) => void;
  onRemoveFriend: (friendId: string) => void;
}

interface SelectedLeaderboardPlayer {
  entry: LeaderboardEntry;
  tabRank: number;
  tab: LeaderboardTab;
  remote: PublicLeaderboardProfile | null;
  loading: boolean;
}

export const LeaderboardScreen: React.FC<LeaderboardScreenProps> = ({
  profile,
  onStartVs,
  onOpenRankRoadmap,
  onOpenProfileCrowns,
  onOpenSelfProfile,
  onAddFriend,
  onRemoveFriend,
}) => {
  const [tab, setTab] = useState<LeaderboardTab>('weekly');
  const [previewImperial, setPreviewImperial] = useState(false);
  const [selectedPlayer, setSelectedPlayer] = useState<SelectedLeaderboardPlayer | null>(null);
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

  const friendIdSet = useMemo(
    () => new Set(profile.friends.map((f) => f.id.trim().toUpperCase())),
    [profile.friends]
  );

  const seededFriendNames = useMemo(
    () =>
      new Set(
        profile.friends
          .filter((f) => !f.id.trim().toUpperCase().startsWith('KC-'))
          .map((f) => f.username.trim().toLowerCase())
      ),
    [profile.friends]
  );

  const findStoredFriend = (entry: { id: string; username: string }) => {
    const upperId = entry.id.trim().toUpperCase();
    const byId = profile.friends.find((f) => f.id.trim().toUpperCase() === upperId);
    if (byId) return byId;
    if (!upperId.startsWith('KC-')) {
      const lowerName = entry.username.trim().toLowerCase();
      return profile.friends.find(
        (f) => !f.id.trim().toUpperCase().startsWith('KC-') && f.username.trim().toLowerCase() === lowerName
      );
    }
    return undefined;
  };

  const isLeaderboardEntryFriend = (entry: LeaderboardEntry) => {
    if (entry.isSelf) return false;
    const upperId = entry.id.trim().toUpperCase();
    if (friendIdSet.has(upperId)) return true;
    return !upperId.startsWith('KC-') && seededFriendNames.has(entry.username.trim().toLowerCase());
  };

  const handleInspectPlayer = (entry: LeaderboardEntry, tabRank: number) => {
    sound.playClick();
    if (entry.isSelf || entry.id.trim().toUpperCase() === profile.id.trim().toUpperCase()) {
      onOpenSelfProfile();
      return;
    }
    const targetId = entry.id;
    setSelectedPlayer({
      entry,
      tabRank,
      tab,
      remote: null,
      loading: true,
    });
    void multiplayer.fetchPlayerProfile(targetId).then((res) => {
      setSelectedPlayer((prev) => {
        if (!prev || prev.entry.id !== targetId) return prev;
        return {
          ...prev,
          remote: res,
          loading: false,
        };
      });
    });
  };

  // Resolve combined public stats (live server summary + local seeded cross-tab lookup fallback)
  const resolvedSelectedSummary = useMemo(() => {
    if (!selectedPlayer) return null;
    const { entry, tab: sourceTab, tabRank, remote } = selectedPlayer;
    const matchEntry = (list: LeaderboardEntry[]) => {
      const idx = list.findIndex(
        (e) => e.id.trim().toUpperCase() === entry.id.trim().toUpperCase() || e.username === entry.username
      );
      return idx >= 0 ? { score: list[idx].score, wins: list[idx].wins, rank: idx + 1 } : null;
    };

    const weeklyFallback =
      sourceTab === 'weekly'
        ? { score: entry.score, rank: tabRank }
        : matchEntry(buildLeaderboard('weekly', profile));
    const globalFallback =
      sourceTab === 'global'
        ? { score: entry.score, rank: tabRank }
        : matchEntry(buildLeaderboard('global', profile));
    const vsFallback =
      sourceTab === 'vs'
        ? { score: entry.score, wins: entry.wins ?? 0, rank: tabRank }
        : matchEntry(buildLeaderboard('vs', profile));

    const vsRating = remote?.vsRating ?? vsFallback?.score ?? 0;
    const league = getLeagueForRating(vsRating);
    const isSeedBot = remote?.isSeedBot ?? !entry.id.trim().toUpperCase().startsWith('KC-');
    const status = remote?.status ?? 'offline';
    const matchedFriend = findStoredFriend({ id: entry.id, username: entry.username });
    const isFriend = Boolean(matchedFriend);

    return {
      id: remote?.id ?? entry.id,
      storedFriendId: matchedFriend?.id ?? entry.id,
      username: remote?.username ?? entry.username,
      country: remote?.country ?? entry.country ?? 'TR',
      vsRating,
      vsWins: remote?.vsWins ?? vsFallback?.wins ?? entry.wins ?? 0,
      weeklyScore: remote?.weeklyScore ?? weeklyFallback?.score ?? null,
      weeklyRank: remote?.weeklyRank ?? weeklyFallback?.rank ?? null,
      globalBestScore: remote?.globalBestScore ?? globalFallback?.score ?? null,
      globalRank: remote?.globalRank ?? globalFallback?.rank ?? null,
      vsRank: remote?.vsRank ?? vsFallback?.rank ?? null,
      tabRank,
      sourceTab,
      league,
      isSeedBot,
      status,
      isFriend,
    };
  }, [selectedPlayer, profile, friendIdSet, seededFriendNames]);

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
                <LeagueShieldArt
                  size={28}
                  color={getLeagueForRating(profile.vsRating).color}
                  tierId={getLeagueForRating(profile.vsRating).id}
                />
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
            <button
              type="button"
              className="podium-col podium-col-btn"
              onClick={() => handleInspectPlayer(top2, 2)}
              aria-label={`${top2.username} profilini aç`}
            >
              <div className="podium-avatar second">{initials(top2.username)}</div>
              <div className="podium-name">{top2.username}</div>
              {tab === 'vs' && <RankTagPill league={getLeagueForRating(top2.score)} compact />}
              {isLeaderboardEntryFriend(top2) && (
                <span className="podium-friend-pill">
                  <CheckTickIcon size={10} color="#86efac" /> Arkadaş
                </span>
              )}
              <div className="podium-pedestal p2">
                <div className="podium-rank-num">2</div>
                <div className="podium-score tabular-nums">{top2.score.toLocaleString('tr-TR')}</div>
              </div>
            </button>

            <button
              type="button"
              className="podium-col podium-col-btn"
              onClick={() => handleInspectPlayer(top1, 1)}
              aria-label={`${top1.username} profilini aç`}
            >
              <CrownArt size={26} color="#FACC15" />
              <div className="podium-avatar first">{initials(top1.username)}</div>
              <div className="podium-name" style={{ color: '#fef08a' }}>
                {top1.username}
              </div>
              {tab === 'vs' && <RankTagPill league={getLeagueForRating(top1.score)} compact />}
              {isLeaderboardEntryFriend(top1) && (
                <span className="podium-friend-pill">
                  <CheckTickIcon size={10} color="#86efac" /> Arkadaş
                </span>
              )}
              <div className="podium-pedestal p1">
                <div className="podium-rank-num">1</div>
                <div className="podium-score tabular-nums">{top1.score.toLocaleString('tr-TR')}</div>
              </div>
            </button>

            <button
              type="button"
              className="podium-col podium-col-btn"
              onClick={() => handleInspectPlayer(top3, 3)}
              aria-label={`${top3.username} profilini aç`}
            >
              <div className="podium-avatar third">{initials(top3.username)}</div>
              <div className="podium-name">{top3.username}</div>
              {tab === 'vs' && <RankTagPill league={getLeagueForRating(top3.score)} compact />}
              {isLeaderboardEntryFriend(top3) && (
                <span className="podium-friend-pill">
                  <CheckTickIcon size={10} color="#86efac" /> Arkadaş
                </span>
              )}
              <div className="podium-pedestal p3">
                <div className="podium-rank-num">3</div>
                <div className="podium-score tabular-nums">{top3.score.toLocaleString('tr-TR')}</div>
              </div>
            </button>
          </div>

          <div className="lb-list" style={selfEntry && selfIndex >= 3 ? { paddingBottom: 62 } : undefined}>
            {rest.map((entry, i) => {
              const rank = i + 4;
              const vsLeague = tab === 'vs' ? getLeagueForRating(entry.score) : null;
              const isFriend = isLeaderboardEntryFriend(entry);
              return (
                <button
                  type="button"
                  key={entry.id}
                  className={`lb-row lb-row-btn ${entry.isSelf ? 'self' : ''}`}
                  onClick={() => handleInspectPlayer(entry, rank)}
                  aria-label={`${entry.username} profilini aç`}
                >
                  <div className="lb-rank-badge tabular-nums">{rank}</div>
                  {vsLeague && <LeagueShieldArt size={22} color={vsLeague.color} tierId={vsLeague.id} />}
                  <div className="lb-user">
                    <div className="lb-name" style={{ display: 'inline-flex', alignItems: 'center', gap: 5, flexWrap: 'wrap' }}>
                      <span>{entry.username}</span>
                      {vsLeague && <RankTagPill league={vsLeague} compact />}
                      {entry.isSelf && equippedCrown && <CrownArt size={14} color={equippedCrown.color} />}
                      {entry.isSelf && <span className="self-tag-pill">Sen</span>}
                      {isFriend && (
                        <span className="friend-tag-pill">
                          <CheckTickIcon size={10} color="#15803d" /> Arkadaş
                        </span>
                      )}
                    </div>
                    <div className="lb-sub">
                      {tab === 'vs'
                        ? `${vsLeague?.name} • ${entry.wins ?? 0} Galibiyet`
                        : entry.rewardPreview
                          ? `Hafta sonu: ${entry.rewardPreview.replace('🏆', '').trim()} Kupa`
                          : entry.country}
                    </div>
                  </div>
                  <div className="lb-score tabular-nums">
                    <div>{entry.score.toLocaleString('tr-TR')}</div>
                    <div style={{ fontSize: 10, color: 'var(--ink-mid)', fontWeight: 800 }}>
                      {tab === 'vs' ? 'MMR' : 'PUAN'}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>

          {selfEntry && selfIndex >= 3 && (
            <button
              type="button"
              className="lb-row lb-row-btn self lb-sticky-self"
              onClick={() => handleInspectPlayer(selfEntry, selfIndex + 1)}
              aria-label="Kendi profilini aç"
            >
              <div className="lb-rank-badge self-rank tabular-nums">#{selfIndex + 1}</div>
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
              <div className="lb-score tabular-nums" style={{ color: '#78350f' }}>
                {selfEntry.score.toLocaleString('tr-TR')}
              </div>
            </button>
          )}
        </>
      )}
      </div>

      {/* PUBLIC LEADERBOARD PLAYER PROFILE MODAL */}
      {selectedPlayer && resolvedSelectedSummary && (
        <div className="modal-backdrop" onClick={() => setSelectedPlayer(null)}>
          <div className="modal-card profile-sheet" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header-row">
              <span className="font-display" style={{ fontSize: 18, fontWeight: 700 }}>
                Oyuncu Profili
              </span>
              <button
                type="button"
                className="modal-inline-close"
                onClick={() => setSelectedPlayer(null)}
                aria-label="Kapat"
              >
                <CloseCrossIcon size={18} />
              </button>
            </div>

            <div className="profile-hero-card">
              <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                <div className="profile-crest-badge">
                  <LeagueShieldArt
                    size={44}
                    color={resolvedSelectedSummary.league.color}
                    tierId={resolvedSelectedSummary.league.id}
                  />
                </div>
                <div style={{ textAlign: 'left', flex: 1, minWidth: 0 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                    <span className="font-display" style={{ fontSize: 20, fontWeight: 700 }}>
                      {resolvedSelectedSummary.username}
                    </span>
                    <RankTagPill league={resolvedSelectedSummary.league} />
                    <span className="lb-country-pill">{resolvedSelectedSummary.country}</span>
                  </div>
                  <div style={{ fontSize: 12, fontWeight: 700, color: resolvedSelectedSummary.league.color, marginTop: 2 }}>
                    {resolvedSelectedSummary.league.name} • {resolvedSelectedSummary.vsRating.toLocaleString('tr-TR')} MMR
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginTop: 5, flexWrap: 'wrap' }}>
                    <span className="lb-public-id-pill tabular-nums">
                      {resolvedSelectedSummary.isSeedBot ? 'Sıralama Oyuncusu' : `ID: ${resolvedSelectedSummary.id}`}
                    </span>
                    {!resolvedSelectedSummary.isSeedBot && (
                      <span
                        className="lb-status-pill"
                        style={{
                          color:
                            resolvedSelectedSummary.status === 'in_match'
                              ? '#fde047'
                              : resolvedSelectedSummary.status === 'online'
                                ? '#86efac'
                                : '#cbd5e1',
                        }}
                      >
                        {resolvedSelectedSummary.status === 'in_match'
                          ? '• Maçta'
                          : resolvedSelectedSummary.status === 'online'
                            ? '• Çevrimiçi'
                            : '• Çevrimdışı'}
                      </span>
                    )}
                  </div>
                </div>
              </div>
            </div>

            <div className="modal-stats">
              <div className="modal-stat-box">
                <div className="score-label">HAFTALIK</div>
                <div className="font-display tabular-nums" style={{ fontSize: 19, marginTop: 3 }}>
                  {resolvedSelectedSummary.weeklyScore !== null
                    ? resolvedSelectedSummary.weeklyScore.toLocaleString('tr-TR')
                    : '—'}
                </div>
                {resolvedSelectedSummary.weeklyRank !== null && (
                  <div style={{ fontSize: 10, color: 'var(--ink-mid)', fontWeight: 800 }}>
                    #{resolvedSelectedSummary.weeklyRank} Sıra
                  </div>
                )}
              </div>

              <div className="modal-stat-box">
                <div className="score-label">GLOBAL REKOR</div>
                <div className="font-display tabular-nums" style={{ fontSize: 19, marginTop: 3, color: '#1d4ed8' }}>
                  {resolvedSelectedSummary.globalBestScore !== null
                    ? resolvedSelectedSummary.globalBestScore.toLocaleString('tr-TR')
                    : '—'}
                </div>
                {resolvedSelectedSummary.globalRank !== null && (
                  <div style={{ fontSize: 10, color: 'var(--ink-mid)', fontWeight: 800 }}>
                    #{resolvedSelectedSummary.globalRank} Sıra
                  </div>
                )}
              </div>

              <div className="modal-stat-box">
                <div className="score-label">VS GALİBİYET</div>
                <div className="font-display tabular-nums" style={{ fontSize: 19, marginTop: 3, color: '#15803d' }}>
                  {resolvedSelectedSummary.vsWins.toLocaleString('tr-TR')}
                </div>
                {resolvedSelectedSummary.vsRank !== null && (
                  <div style={{ fontSize: 10, color: 'var(--ink-mid)', fontWeight: 800 }}>
                    #{resolvedSelectedSummary.vsRank} Lig Sırası
                  </div>
                )}
              </div>

              <div className="modal-stat-box">
                <div className="score-label">AKTİF SIRA</div>
                <div className="font-display tabular-nums" style={{ fontSize: 19, marginTop: 3, color: '#b45309' }}>
                  #{resolvedSelectedSummary.tabRank}
                </div>
                <div style={{ fontSize: 10, color: 'var(--ink-mid)', fontWeight: 800 }}>
                  {resolvedSelectedSummary.sourceTab === 'weekly'
                    ? 'Haftalık'
                    : resolvedSelectedSummary.sourceTab === 'global'
                      ? 'Global'
                      : 'VS Ligi'}
                </div>
              </div>
            </div>

            {selectedPlayer.loading && (
              <div style={{ fontSize: 11, color: 'var(--ink-mid)', fontWeight: 700 }}>
                Profil istatistikleri güncelleniyor...
              </div>
            )}

            <div style={{ width: '100%', display: 'flex', flexDirection: 'column', gap: 8 }}>
              {resolvedSelectedSummary.isFriend ? (
                <>
                  <div className="lb-friend-confirmed">
                    <CheckTickIcon size={16} color="#15803d" />
                    <span>{resolvedSelectedSummary.username} arkadaş listende</span>
                  </div>
                  <button
                    type="button"
                    className="btn-game btn-slate"
                    style={{ width: '100%' }}
                    onClick={() => onRemoveFriend(resolvedSelectedSummary.storedFriendId)}
                  >
                    <UserRemoveIcon size={17} color="#e11d48" />
                    Arkadaşlıktan Çıkar
                  </button>
                </>
              ) : (
                <button
                  type="button"
                  className="btn-game btn-green"
                  style={{ width: '100%' }}
                  onClick={() =>
                    onAddFriend({
                      id: resolvedSelectedSummary.id,
                      username: resolvedSelectedSummary.username,
                      country: resolvedSelectedSummary.country,
                      vsRating: resolvedSelectedSummary.vsRating,
                    })
                  }
                >
                  <UserAddIcon size={18} color="#064e3b" />
                  Arkadaş Ekle
                </button>
              )}
            </div>
          </div>
        </div>
      )}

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
