import React, { memo, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AppLanguage, t } from '../systems/i18n';
import { createPortal } from 'react-dom';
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
import {
  buildLeaderboard,
  getWeeklyRewardForRank,
  LeaderboardEntry,
  LeaderboardTab,
  WEEKLY_PRIZE_TIERS,
} from '../systems/leaderboard';
import { getClubTotalLines, PRESET_CLUBS, syncClubState } from '../systems/clubSystem';
import { multiplayer, PublicLeaderboardProfile } from '../systems/multiplayer';
import { sound } from '../render/audio';
import { getBlockSkinById, getThemeById } from '../systems/themes';
import { RankTagPill, StudioModalHeader } from './components/StudioUI';
import {
  CheckTickIcon,
  CloseCrossIcon,
  ClubCrestArt,
  CrownArt,
  EyePreviewIcon,
  LeagueShieldArt,
  SwordsArt,
  TimerClockIcon,
  TrophyArt,
  UserAddIcon,
  UserRemoveIcon,
  UsersDuoIcon,
} from './GameIcons';

interface LeaderboardScreenProps {
  profile: PlayerProfile;
  language?: AppLanguage;
  onStartVs: () => void;
  onStartClassic?: () => void;
  onClaimDailyTournament?: () => void;
  onOpenRankRoadmap: () => void;
  onOpenClub?: () => void;
  onOpenProfileCrowns: () => void;
  onOpenSelfProfile: () => void;
  onAddFriend: (player: { id: string; username: string; country: string; vsRating: number }) => void;
  onRemoveFriend: (friendId: string) => void;
}

const FLAG_TO_CODE: Record<string, string> = {
  '🇹🇷': 'TR',
  '🇩🇪': 'DE',
  '🇫🇷': 'FR',
  '🇯🇵': 'JP',
  '🇺🇸': 'US',
  '🇬🇧': 'GB',
  '🇰🇷': 'KR',
  '🇧🇷': 'BR',
  '🇪🇸': 'ES',
  '🇮🇹': 'IT',
};

function resolveCountryCode(row: { countryCode?: string; countryFlag?: string }): string {
  if (row.countryCode) return row.countryCode;
  if (row.countryFlag && FLAG_TO_CODE[row.countryFlag]) return FLAG_TO_CODE[row.countryFlag];
  return 'TR';
}

interface SelectedLeaderboardPlayer {
  entry: LeaderboardEntry;
  tabRank: number;
  tab: LeaderboardTab;
  remote: PublicLeaderboardProfile | null;
  loading: boolean;
}

interface LeaderboardRowItemProps {
  entry: LeaderboardEntry;
  rank: number;
  isVs: boolean;
  isFriend: boolean;
  equippedCrownColor?: string;
  onInspect: (entry: LeaderboardEntry, rank: number) => void;
}

const LeaderboardRowItem = memo<LeaderboardRowItemProps>(
  ({ entry, rank, isVs, isFriend, equippedCrownColor, onInspect }) => {
    const vsLeague = isVs ? getLeagueForRating(entry.score) : null;
    return (
      <button
        type="button"
        className={`lb-row lb-row-btn ${entry.isSelf ? 'self' : ''}`}
        onClick={() => onInspect(entry, rank)}
        aria-label={`${entry.username} profilini aç`}
      >
        <div className="lb-rank-badge tabular-nums">{rank}</div>
        {vsLeague && <LeagueShieldArt size={22} color={vsLeague.color} tierId={vsLeague.id} />}
        <div className="lb-user">
          <div className="lb-name" style={{ display: 'inline-flex', alignItems: 'center', gap: 5, flexWrap: 'wrap' }}>
            <span>{entry.username}</span>
            {vsLeague && <RankTagPill league={vsLeague} compact />}
            {entry.isSelf && equippedCrownColor && <CrownArt size={14} color={equippedCrownColor} />}
            {entry.isSelf && <span className="self-tag-pill">Sen</span>}
            {isFriend && (
              <span className="friend-tag-pill">
                <CheckTickIcon size={10} color="#15803d" /> Arkadaş
              </span>
            )}
          </div>
          <div className="lb-sub">
            {isVs
              ? `${vsLeague?.name} • ${entry.wins ?? 0} Galibiyet`
              : entry.rewardPreview
                ? `Hafta sonu: ${entry.rewardPreview.replace('🏆', '').trim()} Kupa`
                : entry.country}
          </div>
        </div>
        <div className="lb-score tabular-nums">
          <div>{entry.score.toLocaleString('tr-TR')}</div>
          <div style={{ fontSize: 10.5, color: '#334e86', fontWeight: 800 }}>
            {isVs ? 'MMR' : 'PUAN'}
          </div>
        </div>
      </button>
    );
  }
);
LeaderboardRowItem.displayName = 'LeaderboardRowItem';

let cachedLeaderboardsPlayerId: string | null = null;
let cachedLeaderboardsByTab: Partial<Record<LeaderboardTab, LeaderboardEntry[]>> = {};

/**
 * Ensures the current player always remains present and accurately ranked when
 * server leaderboard responses omit the player (unsubmitted score, >top-50 slice,
 * or case mismatch) so rank never falls back to -1 / #0.
 */
export function reconcileLeaderboardEntries(
  tab: LeaderboardTab,
  remoteEntries: LeaderboardEntry[] | undefined,
  localEntries: LeaderboardEntry[],
  profile: PlayerProfile
): LeaderboardEntry[] {
  if (!remoteEntries || remoteEntries.length === 0) {
    return localEntries;
  }

  const selfIdUpper = profile.id.trim().toUpperCase();
  const localSelf = localEntries.find((e) => e.isSelf);
  let foundSelf = false;

  const merged: LeaderboardEntry[] = remoteEntries.map((entry) => {
    const matchesSelf = Boolean(entry.isSelf) || entry.id.trim().toUpperCase() === selfIdUpper;
    if (!matchesSelf) {
      return entry.isSelf ? { ...entry, isSelf: false } : entry;
    }
    foundSelf = true;
    const localScore = localSelf?.score ?? entry.score;
    return {
      ...entry,
      username: profile.username,
      country: profile.country,
      score: Math.max(entry.score, localScore),
      wins: tab === 'vs' ? Math.max(entry.wins ?? 0, profile.vsWins) : entry.wins,
      isSelf: true,
    };
  });

  if (!foundSelf && localSelf) {
    merged.push(localSelf);
  }

  merged.sort((a, b) => b.score - a.score);

  if (tab === 'weekly') {
    return merged.map((entry, idx) => ({
      ...entry,
      rewardPreview: entry.isSelf
        ? `+${getWeeklyRewardForRank(idx + 1)} 🏆`
        : entry.rewardPreview ?? `+${getWeeklyRewardForRank(idx + 1)} 🏆`,
    }));
  }

  return merged;
}

export const LeaderboardScreen: React.FC<LeaderboardScreenProps> = ({
  profile,
  language = 'en',
  onStartVs,
  onClaimDailyTournament,
  onOpenRankRoadmap,
  onOpenClub,
  onOpenProfileCrowns,
  onOpenSelfProfile,
  onAddFriend,
  onRemoveFriend,
}) => {
  const rootRef = useRef<HTMLDivElement | null>(null);
  const [tab, setTab] = useState<LeaderboardTab | 'clubs'>('weekly');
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

  useEffect(() => {
    const onCloseLocalModal = (e: Event) => {
      if (previewImperial) {
        e.preventDefault();
        setPreviewImperial(false);
        return;
      }
      if (selectedPlayer) {
        e.preventDefault();
        setSelectedPlayer(null);
      }
    };
    window.addEventListener('kuboclash:close-local-modal', onCloseLocalModal);
    return () => window.removeEventListener('kuboclash:close-local-modal', onCloseLocalModal);
  }, [previewImperial, selectedPlayer]);

  const imperialTheme = getThemeById('golden-empire');
  const activeSkin = getBlockSkinById(profile.activeBlockSkin);
  const equippedCrown = getCrownById(profile.equippedCrown);

  const pendingTableReward = profile.dailyTournament?.pendingReward ?? null;
  const activeClub = useMemo(() => syncClubState(profile.club, profile), [profile]);
  const clubRankings = useMemo(() => {
    const rows = PRESET_CLUBS.map((preset) => {
      const isSelf = activeClub?.id === preset.id;
      const lines = isSelf && activeClub
        ? getClubTotalLines(activeClub)
        : preset.baseMembers.reduce((s, m) => s + m.weeklyLines, 0);
      const memberCount = isSelf && activeClub ? activeClub.members.length : preset.baseMembers.length;
      return {
        id: preset.id,
        name: preset.name,
        code: preset.code,
        motto: preset.motto,
        lines,
        memberCount,
        isSelf,
      };
    });
    if (activeClub && !rows.some((r) => r.id === activeClub.id)) {
      rows.push({
        id: activeClub.id,
        name: activeClub.name,
        code: activeClub.code,
        motto: 'Haftalık Kulüp Sandığı',
        lines: getClubTotalLines(activeClub),
        memberCount: activeClub.members.length,
        isSelf: true,
      });
    }
    return rows.sort((a, b) => b.lines - a.lines);
  }, [activeClub]);

  const localEntries = useMemo(
    () => (tab === 'clubs' ? [] : buildLeaderboard(tab, profile)),
    [tab, profile]
  );
  const [serverEntriesByTab, setServerEntriesByTab] = useState<
    Partial<Record<LeaderboardTab, LeaderboardEntry[]>>
  >(() => {
    if (cachedLeaderboardsPlayerId === profile.id) {
      return { ...cachedLeaderboardsByTab };
    }
    cachedLeaderboardsPlayerId = profile.id;
    cachedLeaderboardsByTab = {};
    return {};
  });

  useEffect(() => {
    if (cachedLeaderboardsPlayerId !== profile.id) {
      cachedLeaderboardsPlayerId = profile.id;
      cachedLeaderboardsByTab = {};
      setServerEntriesByTab({});
    }
  }, [profile.id]);

  useEffect(() => {
    const stage = rootRef.current?.closest('.screen-stage');
    if (stage) {
      stage.scrollTo({ top: 0, behavior: 'auto' });
    }
  }, [tab]);

  useEffect(() => {
    if (tab === 'clubs') {
      return;
    }
    let active = true;
    void multiplayer.fetchLeaderboard(tab, profile.id).then((res) => {
      if (active && res && res.length > 0) {
        cachedLeaderboardsPlayerId = profile.id;
        cachedLeaderboardsByTab = { ...cachedLeaderboardsByTab, [tab]: res };
        setServerEntriesByTab((prev) => ({ ...prev, [tab]: res }));
      }
    });
    return () => {
      active = false;
    };
  }, [tab, profile.id, profile.bestClassicScore, profile.weeklyBestScore, profile.vsRating]);

  const entries = useMemo(() => {
    if (tab === 'clubs') return [];
    return reconcileLeaderboardEntries(tab, serverEntriesByTab[tab], localEntries, profile);
  }, [tab, serverEntriesByTab, localEntries, profile]);
  const selfIndex = useMemo(
    () => entries.findIndex((e) => e.isSelf || e.id.trim().toUpperCase() === profile.id.trim().toUpperCase()),
    [entries, profile.id]
  );
  const selfEntry = selfIndex >= 0 ? entries[selfIndex] : null;
  const selfRank = selfIndex >= 0 ? selfIndex + 1 : null;
  const top1 = entries[0];
  const top2 = entries[1];
  const top3 = entries[2];
  const rest = useMemo(() => entries.slice(3), [entries]);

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

  const isLeaderboardEntryFriend = useCallback(
    (entry: LeaderboardEntry) => {
      if (entry.isSelf) return false;
      const upperId = entry.id.trim().toUpperCase();
      if (friendIdSet.has(upperId)) return true;
      return !upperId.startsWith('KC-') && seededFriendNames.has(entry.username.trim().toLowerCase());
    },
    [friendIdSet, seededFriendNames]
  );

  const handleInspectPlayer = useCallback(
    (entry: LeaderboardEntry, tabRank: number) => {
      sound.playClick();
      if (entry.isSelf || entry.id.trim().toUpperCase() === profile.id.trim().toUpperCase()) {
        onOpenSelfProfile();
        return;
      }
      const targetId = entry.id;
      setSelectedPlayer({
        entry,
        tabRank,
        tab: tab === 'clubs' ? 'weekly' : tab,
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
    },
    [onOpenSelfProfile, profile.id, tab]
  );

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
    <div ref={rootRef} className="screen-body">
      {/* Clean 4-Tab Leaderboard: Haftalık | Global | VS Ligi | Kulüp */}
      <div className="tab-bar">
        <button className={`tab-btn ${tab === 'weekly' ? 'active' : ''}`} onClick={() => setTab('weekly')}>
          {t(language, 'lb_tab_weekly')}
        </button>
        <button className={`tab-btn ${tab === 'global' ? 'active' : ''}`} onClick={() => setTab('global')}>
          {t(language, 'lb_tab_global')}
        </button>
        <button className={`tab-btn ${tab === 'vs' ? 'active' : ''}`} onClick={() => setTab('vs')}>
          {t(language, 'lb_tab_vs')}
        </button>
        <button
          className={`tab-btn ${tab === 'clubs' ? 'active' : ''}`}
          style={{ position: 'relative' }}
          onClick={() => setTab('clubs')}
        >
          {t(language, 'lb_tab_clubs')}
          {pendingTableReward && <span className="daily-inline-dot" aria-hidden="true" />}
        </button>
      </div>

      <div className="tab-stage lb-tab-stage">
      {tab === 'clubs' && (
        <div className="game-panel" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
            <div>
              <div className="font-display" style={{ fontSize: 17, fontWeight: 700 }}>
                {t(language, 'lb_club_title')}
              </div>
              <div style={{ fontSize: 11.5, color: 'var(--ink-mid)', fontWeight: 700 }}>
                {t(language, 'lb_club_sub')}
              </div>
            </div>
            <div style={{ textAlign: 'right', flexShrink: 0 }}>
              <div className="font-display tabular-nums" style={{ fontSize: 16, fontWeight: 700, color: '#1d4ed8' }}>
                {clubRankings.length} Kulüp
              </div>
              <div className="tabular-nums" style={{ fontSize: 11, fontWeight: 800, color: '#b45309' }}>
                {countdown}
              </div>
            </div>
          </div>

          {pendingTableReward && onClaimDailyTournament && (
            <div className="daily-chest-banner ready">
              <div style={{ minWidth: 0 }}>
                <div className="font-display" style={{ fontSize: 14, fontWeight: 700, color: '#451a03' }}>
                  Ödülün Hazır! (#{pendingTableReward.rank})
                </div>
                <div style={{ fontSize: 11.5, fontWeight: 800, color: '#78350f' }}>
                  +{pendingTableReward.trophies} Kupa {pendingTableReward.abilityLabel ?? ''}
                </div>
              </div>
              <button
                type="button"
                className="btn-game btn-green btn-compact"
                style={{ flexShrink: 0 }}
                onClick={onClaimDailyTournament}
              >
                {t(language, 'lb_claim_reward')}
              </button>
            </div>
          )}

          <div style={{ display: 'flex', flexDirection: 'column', gap: 7 }}>
            {clubRankings.map((c, idx) => (
              <div
                key={c.id}
                className={`lb-row ${c.isSelf ? 'self' : ''}`}
                style={{ padding: '9px 11px', minHeight: 54 }}
              >
                <span className="lb-rank tabular-nums">#{idx + 1}</span>
                <ClubCrestArt size={34} clubId={c.id} />
                <div style={{ flex: 1, minWidth: 0, textAlign: 'left' }}>
                  <div className="font-display" style={{ fontSize: 14, fontWeight: 700, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                    {c.name} {c.isSelf ? '(Kulübün)' : ''}
                  </div>
                  <div className="tabular-nums" style={{ display: 'inline-flex', alignItems: 'center', gap: 4, fontSize: 11, fontWeight: 800, color: 'var(--ink-mid)' }}>
                    <UsersDuoIcon size={12} color="#1d4ed8" />
                    <span>{c.memberCount}/20 Üye</span>
                    <span>•</span>
                    <span>{c.code}</span>
                  </div>
                </div>
                <div style={{ textAlign: 'right', flexShrink: 0 }}>
                  <div className="font-display tabular-nums" style={{ fontSize: 15, fontWeight: 700, color: '#1d4ed8' }}>
                    {c.lines.toLocaleString('tr-TR')}
                  </div>
                  <div style={{ fontSize: 10.5, fontWeight: 800, color: '#b45309' }}>
                    İlerleme
                  </div>
                </div>
              </div>
            ))}
          </div>

          {onOpenClub && (
            <button
              type="button"
              className="btn-game btn-gold"
              style={{ width: '100%', minHeight: 46, padding: '11px 14px', fontSize: 14 }}
              onClick={onOpenClub}
            >
              {activeClub ? 'Kulübümü & Sandığı Aç' : 'Kulübe Katıl / Kulüp Kur'}
            </button>
          )}
        </div>
      )}
      {/* WEEKLY TAB: Compact Champion Theme Reward Showcase + Countdown */}
      {tab === 'weekly' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 7 }}>
          <div
            className="champ-showcase-card"
            style={{
              padding: '10px 12px',
              backgroundImage: `linear-gradient(135deg, rgba(24,10,2,0.9) 48%, rgba(24,10,2,0.42) 100%), url('${imperialTheme.imageUrl}')`,
            }}
          >
            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 6 }}>
                <span
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 4,
                    fontSize: 10,
                    fontWeight: 800,
                    color: '#fde047',
                    textTransform: 'uppercase',
                    letterSpacing: '0.05em',
                  }}
                >
                  <CrownArt size={13} color="#facc15" /> Haftalık 1. Ödülü
                </span>
                <span className="tabular-nums" style={{ fontSize: 10.5, fontWeight: 800, color: '#fef08a', whiteSpace: 'nowrap' }}>
                  +300 Kupa • 2× Seri = Çifte Taç
                </span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, marginTop: 4 }}>
                <div className="font-display" style={{ fontSize: 16.5, fontWeight: 700, lineHeight: 1.1 }}>
                  Altın İmparatorluk
                </div>
                <div style={{ display: 'flex', gap: 6, flexShrink: 0 }}>
                  <button
                    className="btn-game btn-gold"
                    style={{ minHeight: 36, padding: '6px 10px', fontSize: 11.5 }}
                    onClick={() => setPreviewImperial(true)}
                  >
                    <EyePreviewIcon size={13} /> Önizle
                  </button>
                  <button
                    className="btn-game btn-slate"
                    style={{ minHeight: 36, padding: '6px 10px', fontSize: 11.5 }}
                    onClick={onOpenProfileCrowns}
                  >
                    Taçlar
                  </button>
                </div>
              </div>
            </div>
          </div>

          <div className="game-panel" style={{ display: 'flex', flexDirection: 'column', gap: 6, padding: '8px 11px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
                <TimerClockIcon size={15} color="#F59E0B" />
                <div>
                  <div style={{ fontSize: 9.5, fontWeight: 800, color: 'var(--accent)', textTransform: 'uppercase' }}>
                    Pazar 23:59 Sıfırlanır
                  </div>
                  <div className="font-display tabular-nums" style={{ fontSize: 17, fontWeight: 700, lineHeight: 1.1 }}>
                    {countdown}
                  </div>
                </div>
              </div>
              <div style={{ textAlign: 'right' }}>
                <div className="tabular-nums" style={{ fontSize: 10.5, color: '#334e86', fontWeight: 800 }}>
                  Seri 1.lik: {profile.consecutiveWeeklyFirsts}×
                </div>
                <div className="font-display tabular-nums" style={{ fontSize: 18, fontWeight: 700, color: '#b45309', lineHeight: 1.1 }}>
                  {selfRank !== null ? `#${selfRank}` : '—'}
                </div>
              </div>
            </div>

            <div className="lb-prize-grid">
              {WEEKLY_PRIZE_TIERS.slice(0, 4).map((tier) => (
                <span
                  key={tier.rankLabel}
                  className="arcade-chip lb-prize-chip tabular-nums"
                  style={{ color: tier.accent }}
                >
                  <span className="lb-prize-label">
                    {tier.rankLabel.replace(/[^\w\s.ğüşöçıİĞÜŞÖÇ]/g, '').trim()}:
                  </span>
                  <span className="lb-prize-val">+{tier.trophies}</span>
                  <TrophyArt size={11} />
                </span>
              ))}
            </div>
          </div>
        </div>
      )}

      {tab === 'global' && (
        <div
          className="game-panel"
          style={{ display: 'flex', flexDirection: 'column', gap: 8, padding: '11px 14px' }}
        >
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10 }}>
            <div>
              <div className="font-display" style={{ fontSize: 17, fontWeight: 700, color: '#0f172a' }}>
                Global Kalıcı Liderlik
              </div>
              <div style={{ fontSize: 12, color: '#334e86', fontWeight: 700, lineHeight: 1.35 }}>
                Sıralama Ölçütü: <strong>En Yüksek Tek Oyun Rekoru</strong> (Klasik) • Birikimli puan değil, tek oyundaki en iyi skorun yarışır.
              </div>
            </div>
            <div className="font-display tabular-nums" style={{ fontSize: 22, fontWeight: 700, color: '#b45309', flexShrink: 0 }}>
              {selfRank !== null ? `#${selfRank}` : '—'}
            </div>
          </div>

          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              padding: '7px 10px',
              borderRadius: 10,
              background: 'rgba(15, 23, 42, 0.05)',
              border: '1px solid rgba(15, 23, 42, 0.08)',
            }}
          >
            <span style={{ fontSize: 11.5, fontWeight: 800, color: '#334e86' }}>
              Senin Tek Oyun Rekorun
            </span>
            <span className="font-display tabular-nums" style={{ fontSize: 15.5, fontWeight: 700, color: '#0f172a' }}>
              {profile.bestClassicScore.toLocaleString('tr-TR')} Puan
            </span>
          </div>
        </div>
      )}

      {tab === 'vs' && (() => {
        const currentLeague = getLeagueForRating(profile.vsRating);
        const currentIdx = LEAGUE_TIERS.findIndex((t) => t.id === currentLeague.id);
        const nextLeague = currentIdx < LEAGUE_TIERS.length - 1 ? LEAGUE_TIERS[currentIdx + 1] : null;
        const leaguePct = nextLeague
          ? Math.min(
              100,
              Math.max(
                0,
                Math.round(
                  ((profile.vsRating - currentLeague.minRating) / (nextLeague.minRating - currentLeague.minRating)) * 100
                )
              )
            )
          : 100;
        const mmrNeeded = nextLeague ? Math.max(0, nextLeague.minRating - profile.vsRating) : 0;

        return (
          <div className="game-panel" style={{ display: 'flex', flexDirection: 'column', gap: 9, padding: '10px 12px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <LeagueShieldArt
                  size={28}
                  color={currentLeague.color}
                  tierId={currentLeague.id}
                />
                <div className="font-display" style={{ fontSize: 16, fontWeight: 700, lineHeight: 1.15 }}>
                  MMR • {formatVsSeasonLabel(profile.vsSeasonId)}
                </div>
              </div>
              <div style={{ fontSize: 11, color: '#1d4ed8', fontWeight: 800, display: 'inline-flex', alignItems: 'center', gap: 4, whiteSpace: 'nowrap' }}>
                <TimerClockIcon size={13} /> <span className="tabular-nums">{seasonCountdown}</span>
              </div>
            </div>

            <div className="season-reset-strip">
              <div>
                <div style={{ fontSize: 10, fontWeight: 800, color: 'var(--ink-mid)', textTransform: 'uppercase' }}>
                  Sezon Sıran &amp; MMR
                </div>
                <div className="font-display tabular-nums" style={{ fontSize: 15.5, fontWeight: 700, color: '#1d4ed8' }}>
                  {selfRank !== null ? `#${selfRank}` : '—'} • {profile.vsRating.toLocaleString('tr-TR')} MMR
                </div>
              </div>
              <div style={{ textAlign: 'right' }}>
                <div style={{ fontSize: 10, fontWeight: 800, color: 'var(--ink-mid)', textTransform: 'uppercase' }}>
                  Tüm Zamanlar Zirve
                </div>
                <div className="font-display tabular-nums" style={{ fontSize: 15.5, fontWeight: 700, color: '#b45309' }}>
                  {Math.max(profile.peakVsRating || 0, profile.vsRating).toLocaleString('tr-TR')} MMR
                </div>
              </div>
            </div>

            {/* Sleek Senin Ligin + Sonraki Lig Progress Bar */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 6, fontSize: 11.5, fontWeight: 800 }}>
                <span style={{ color: 'var(--ink-dark)' }}>
                  Senin Ligin: <strong style={{ color: '#1e3a8a', fontWeight: 900 }}>{currentLeague.name}</strong>
                </span>
                <span className="tabular-nums" style={{ color: '#1d4ed8' }}>
                  {nextLeague
                    ? `Sonraki: ${nextLeague.name} (+${mmrNeeded})`
                    : 'Zirve Lig!'}
                </span>
              </div>
              <div className="rank-progress-track light">
                <div className="rank-progress-fill" style={{ width: `${leaguePct}%` }} />
              </div>
            </div>

            <div style={{ display: 'flex', gap: 8 }}>
              <button
                type="button"
                className="btn-game btn-slate"
                style={{ flex: 1, minHeight: 44, padding: '8px 10px', fontSize: 12, whiteSpace: 'nowrap' }}
                onClick={onOpenRankRoadmap}
              >
                Tüm Ligleri Gör
              </button>
              <button
                type="button"
                className="btn-game btn-battle"
                style={{ flex: 1, minHeight: 44, padding: '8px 12px', fontSize: 13, whiteSpace: 'nowrap' }}
                onClick={onStartVs}
              >
                <SwordsArt size={15} /> Lobi
              </button>
            </div>
          </div>
        );
      })()}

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

          <div className="lb-list" style={selfEntry && selfIndex >= 3 ? { paddingBottom: 92 } : undefined}>
            {rest.map((entry, i) => (
              <LeaderboardRowItem
                key={entry.id}
                entry={entry}
                rank={i + 4}
                isVs={tab === 'vs'}
                isFriend={isLeaderboardEntryFriend(entry)}
                equippedCrownColor={equippedCrown?.color}
                onInspect={handleInspectPlayer}
              />
            ))}
          </div>

          {selfEntry && selfIndex >= 3 && selfRank !== null && (
            <button
              type="button"
              className="lb-row lb-row-btn self lb-sticky-self"
              onClick={() => handleInspectPlayer(selfEntry, selfRank)}
              aria-label="Kendi profilini aç"
            >
              <div className="lb-rank-badge self-rank tabular-nums">#{selfRank}</div>
              <div className="lb-user" style={{ minWidth: 0 }}>
                <div className="lb-name" style={{ display: 'inline-flex', alignItems: 'center', gap: 5, flexWrap: 'wrap' }}>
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
      {selectedPlayer && resolvedSelectedSummary && createPortal(
        <div className="modal-backdrop" onClick={() => setSelectedPlayer(null)}>
          <div className="modal-card profile-sheet" onClick={(e) => e.stopPropagation()}>
            <StudioModalHeader title="Oyuncu Profili" onClose={() => setSelectedPlayer(null)} />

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
        </div>,
        document.body
      )}

      {/* EXCLUSIVE WEEKLY #1 THEME PREVIEW MODAL */}
      {previewImperial && createPortal(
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

              <p style={{ margin: 0, fontSize: 12, fontWeight: 700, color: '#fef3c7', textAlign: 'center', lineHeight: 1.4 }}>
                {imperialTheme.description}
              </p>

              <button className="btn-game btn-gold" style={{ width: '100%' }} onClick={() => setPreviewImperial(false)}>
                <CrownArt size={18} color="#3f1d00" /> Haftalık 1. Ol &amp; Kazan!
              </button>
            </div>
          </div>
        </div>,
        document.body
      )}
    </div>
  );
};
