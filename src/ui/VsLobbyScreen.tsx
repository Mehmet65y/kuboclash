import React, { useEffect, useState } from 'react';
import { AppLanguage, formatNumber, t } from '../systems/i18n';
import { getLocalizedLeagueName } from '../systems/locales/catalog';
import { getLeagueForRating, LEAGUE_TIERS } from '../engine/scoring';
import { PlayerProfile } from '../systems/economy';
import { multiplayer, PresenceSnapshot } from '../systems/multiplayer';
import {
  getMmrOptionById,
  getOnlineCountForTier,
  getVsTierById,
  MMR_RANGE_OPTIONS,
  MmrFilterMode,
  VS_ARENA_TIERS,
  VsArenaTier,
  VsMatchConfig,
  VsOpenRoom,
} from '../systems/vsModes';
import {
  ChainBand3D,
  CloseCrossIcon,
  GlobeWorldIcon,
  LeagueShieldArt,
  LockPadIcon,
  MaximizeWindowIcon,
  Padlock3DArt,
  PlusAddIcon,
  SwordsArt,
  TimerClockIcon,
  TrophyArt,
  UserAddIcon,
  UsersDuoIcon,
  VsTierEmblem3D,
} from './GameIcons';
import { ActiveRoomSession } from './RoomWaitingModal';
import { RankTagPill } from './components/StudioUI';

interface VsLobbyScreenProps {
  profile: PlayerProfile;
  language?: AppLanguage;
  activeRoom?: ActiveRoomSession | null;
  onOpenRoomModal?: () => void;
  onCancelActiveRoom?: () => void;
  onStartMatch: (config: VsMatchConfig) => void;
  onOpenFriends: () => void;
  onOpenRankRoadmap: () => void;
  onShowToast: (msg: string) => void;
}

export const VsLobbyScreen: React.FC<VsLobbyScreenProps> = ({
  profile,
  language = 'en',
  activeRoom = null,
  onOpenRoomModal,
  onCancelActiveRoom,
  onStartMatch,
  onOpenFriends,
  onOpenRankRoadmap,
  onShowToast,
}) => {
  const [subTab, setSubTab] = useState<'match' | 'rooms' | 'create'>('match');
  const [selectedTierId, setSelectedTierId] = useState<VsArenaTier['id']>('standard_1500');
  const [mmrFilterId, setMmrFilterId] = useState<MmrFilterMode>('same_league');
  const [lockedShakeId, setLockedShakeId] = useState<string | null>(null);
  const [roomPrivacy, setRoomPrivacy] = useState<'public' | 'private'>('public');
  const [presenceTick, setPresenceTick] = useState(0);

  // Open rooms & private room creation (always backed by live WebSocket server)
  const [liveConnected, setLiveConnected] = useState(multiplayer.connected);
  const [livePresence, setLivePresence] = useState<PresenceSnapshot | null>(multiplayer.presence);
  const [rooms, setRooms] = useState<VsOpenRoom[]>(() =>
    multiplayer.connected && multiplayer.presence ? multiplayer.presence.rooms : []
  );
  const [joinCode, setJoinCode] = useState('');
  const createdRoom = activeRoom?.role === 'host' ? activeRoom.room : null;

  // Subtle live online count pulse every 5s + WebSocket presence/room sync
  useEffect(() => {
    const id = window.setInterval(() => setPresenceTick((t) => t + 1), 5000);
    const unsub = multiplayer.subscribe((ev) => {
      if (ev.type === 'connection') {
        setLiveConnected(ev.connected);
        if (!ev.connected) {
          setRooms([]);
        }
      } else if (ev.type === 'presence') {
        setLivePresence(ev.presence);
        setRooms(ev.presence.rooms);
      } else if (ev.type === 'vs:invite_sent') {
        onShowToast(`${ev.targetUsername} oyuncusuna oda daveti gönderildi!`);
      } else if (ev.type === 'vs:error') {
        onShowToast(ev.message);
      }
    });
    return () => {
      clearInterval(id);
      unsub();
    };
  }, [onShowToast]);

  const selectedTier = getVsTierById(selectedTierId);
  const selectedMmr = getMmrOptionById(mmrFilterId);
  const currentLeague = getLeagueForRating(profile.vsRating);
  const currentLeagueIdx = LEAGUE_TIERS.findIndex((t) => t.id === currentLeague.id);
  const nextLeague = currentLeagueIdx < LEAGUE_TIERS.length - 1 ? LEAGUE_TIERS[currentLeagueIdx + 1] : null;
  const rankPct = nextLeague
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
  const totalOnline = liveConnected && livePresence
    ? Math.max(1, livePresence.totalOnline)
    : VS_ARENA_TIERS.reduce((sum, t) => sum + getOnlineCountForTier(t, presenceTick), 0);

  const maxTrophiesPreview = Math.round(
    selectedTier.baseWinTrophies * selectedTier.maxSpeedMultiplier * selectedMmr.bonusMultiplier
  );

  const handleQuickStart = () => {
    onStartMatch({
      tier: selectedTier,
      mmrFilter: selectedMmr,
      roomMode: 'ranked',
    });
  };

  const ensureLiveServer = (actionLabel: string): boolean => {
    if (liveConnected || multiplayer.connected) return true;
    multiplayer.connect(profile);
    onShowToast(`${actionLabel} için çok oyunculu sunucuya bağlanılıyor, 1-2sn sonra tekrar dene.`);
    return false;
  };

  const handleJoinRoom = (room: VsOpenRoom) => {
    if (!ensureLiveServer('Odaya katılmak')) return;
    multiplayer.joinRoom(room.code);
  };

  const handleJoinByCode = () => {
    const normalized = joinCode.trim().toUpperCase();
    if (normalized.length < 4) {
      onShowToast('Geçerli bir oda kodu gir (ör. KC-4821)');
      return;
    }
    if (!ensureLiveServer('Odaya katılmak')) return;
    multiplayer.joinRoom(normalized);
  };

  const handleCreateRoom = () => {
    if (!ensureLiveServer('Oda kurmak')) return;
    const isPrivate = roomPrivacy === 'private';
    multiplayer.createRoom(selectedTierId, isPrivate);
  };

  const handleCloseRoom = () => {
    onCancelActiveRoom?.();
  };

  return (
    <div className="screen-body vs-lobby-body">
      {/* Compact Merged League + Friends + Online Header (~64px) */}
      <div
        className="vs-hero-header"
        style={{
          minHeight: 62,
          padding: '7px 9px',
          borderRadius: 16,
          gap: 8,
        }}
      >
        <button
          type="button"
          onClick={onOpenRankRoadmap}
          aria-label={
            nextLeague
              ? `${t(language, 'vs_rank_road')} — ${nextLeague.name} (${nextLeague.minRating} MMR)`
              : `${t(language, 'vs_rank_road')} — ${currentLeague.name}`
          }
          title={
            nextLeague
              ? `${nextLeague.name}: +${Math.max(0, nextLeague.minRating - profile.vsRating)} MMR`
              : currentLeague.name
          }
          style={{
            flex: 1,
            minWidth: 0,
            minHeight: 46,
            padding: 0,
            margin: 0,
            border: 'none',
            background: 'transparent',
            display: 'flex',
            alignItems: 'center',
            gap: 8,
            cursor: 'pointer',
            textAlign: 'left',
            fontFamily: 'inherit',
          }}
        >
          <div className="vs-rank-shield-wrap" style={{ width: 34, height: 34, borderRadius: 10 }}>
            <LeagueShieldArt size={25} color={currentLeague.color} tierId={currentLeague.id} />
          </div>
          <div style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', gap: 4 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 6, minWidth: 0 }}>
              <RankTagPill
                league={{ ...currentLeague, name: getLocalizedLeagueName(language, currentLeague.id, currentLeague.name) }}
                crownId={profile.equippedCrown}
                compact
              />
              <span
                className="font-display tabular-nums"
                style={{
                  fontSize: 13,
                  fontWeight: 700,
                  color: '#f8fafc',
                  whiteSpace: 'nowrap',
                  textShadow: '0 1.5px 0 #09102a',
                }}
              >
                {formatNumber(language, profile.vsRating)} MMR
              </span>
            </div>
            <div className="rank-progress-track light vs-rank-track" style={{ marginTop: 0, height: 7 }}>
              <div className="rank-progress-fill vs-rank-fill" style={{ width: `${rankPct}%` }} />
            </div>
          </div>
        </button>

        <div className="vs-hero-actions" style={{ gap: 5 }}>
          <button
            type="button"
            className="btn-game btn-slate vs-friends-btn"
            style={{ minWidth: 44, minHeight: 44, padding: '6px 9px' }}
            onClick={onOpenFriends}
            title={language === 'tr' ? 'Arkadaş Listesi' : 'Friends'}
            aria-label={language === 'tr' ? 'Arkadaş Listesi' : 'Friends'}
          >
            <UsersDuoIcon size={15} color="#3B82F6" />
            <span className="tabular-nums">{profile.friends.length}</span>
          </button>
          <span className="online-pill vs-online-pill tabular-nums" style={{ minHeight: 28, padding: '4px 8px' }}>
            <span className="online-dot" />
            {totalOnline}
          </span>
        </div>
      </div>

      {/* Sub-navigation: Quick Match / Open Rooms / Create & Invite */}
      <div className="tab-bar vs-tab-bar">
        <button className={`tab-btn ${subTab === 'match' ? 'active' : ''}`} onClick={() => setSubTab('match')}>
          {t(language, 'vs_tab_matchmaking')}
        </button>
        <button className={`tab-btn tabular-nums ${subTab === 'rooms' ? 'active' : ''}`} onClick={() => setSubTab('rooms')}>
          {t(language, 'vs_tab_rooms', rooms.length)}
        </button>
        <button className={`tab-btn ${subTab === 'create' ? 'active' : ''}`} onClick={() => setSubTab('create')}>
          {t(language, 'vs_tab_create')}
        </button>
      </div>

      <div key={subTab} className="tab-stage vs-tab-stage">
      {/* TAB 1: Target Score Tiers + MMR Range + Dynamic Trophy Preview */}
      {subTab === 'match' && (
        <>
          <div className="stage-section-header vs-section-header">
            <span className="stage-section-title">{t(language, 'vs_target_score_title')}</span>
            <span className="stage-section-sub">{t(language, 'vs_higher_mult')}</span>
          </div>

          <div className="vs-tier-grid">
            {VS_ARENA_TIERS.map((tier) => {
              const selected = tier.id === selectedTierId;
              const locked = profile.vsRating < tier.minMmrRequired;
              const online = getOnlineCountForTier(tier, presenceTick);
              const shaking = lockedShakeId === tier.id;
              return (
                <button
                  key={tier.id}
                  type="button"
                  className={`vs-tier-card vs-tier-3d ${selected ? 'selected' : ''} ${locked ? 'is-locked' : ''} ${shaking ? 'is-shaking' : ''}`}
                  style={{
                    ...(selected && !locked ? { borderColor: tier.accent } : undefined),
                    minHeight: 84,
                    padding: '7px 8px',
                    gap: 3,
                  }}
                  onClick={() => {
                    if (locked) {
                      setLockedShakeId(tier.id);
                      window.setTimeout(() => {
                        setLockedShakeId((prev) => (prev === tier.id ? null : prev));
                      }, 400);
                      onShowToast(`Bu arena ${tier.minMmrRequired} MMR ile açılır (Mevcut: ${profile.vsRating} MMR)`);
                      return;
                    }
                    setSelectedTierId(tier.id);
                  }}
                >
                  {locked ? (
                    <>
                      {/* Locked Top Row: Clean Score on Top-Left + Subtle Emblem on Top-Right */}
                      <div className="vs-tier-top-row vs-tier-top-locked">
                        <div className="vs-tier-score vs-tier-score-locked font-display tabular-nums">
                          {formatNumber(language, tier.targetScore)}
                          <span className="vs-tier-score-unit">{t(language, 'vs_points_unit')}</span>
                        </div>
                        <div className="vs-tier-emblem-badge vs-tier-emblem-locked">
                          <VsTierEmblem3D tierId={tier.id} locked size={20} />
                        </div>
                      </div>

                      {/* Bottom Trophy Payout Pill (Subtle behind chains) */}
                      <div className="vs-tier-bottom-row" style={{ justifyContent: 'flex-end' }}>
                        <span className="vs-tier-reward-pill tabular-nums">
                          <TrophyArt size={12} /> {tier.baseWinTrophies}
                        </span>
                      </div>

                      {/* 3D Chain & Padlock Overlay for Locked Tiers */}
                      <div className="vs-tier-chain-overlay" aria-hidden="true">
                        <div className="vs-chain-band diag-a">
                          <ChainBand3D className="vs-chain-svg" />
                        </div>
                        <div className="vs-chain-band diag-b">
                          <ChainBand3D className="vs-chain-svg" />
                        </div>
                        <div className="vs-lock-medallion">
                          <Padlock3DArt size={30} />
                          <span className="vs-lock-mmr-pill tabular-nums">{tier.minMmrRequired}+ MMR</span>
                        </div>
                      </div>
                    </>
                  ) : (
                    <>
                      {/* Card Top Row: 3D Emblem + High-Contrast Tag & Live Count */}
                      <div className="vs-tier-top-row">
                        <div className="vs-tier-emblem-badge" style={{ width: 28, height: 28, borderRadius: 9 }}>
                          <VsTierEmblem3D tierId={tier.id} locked={false} size={22} />
                        </div>
                        <div className="vs-tier-top-meta">
                          <span className={`vs-tier-tag vs-tier-tag-${tier.id} tabular-nums`}>
                            {tier.tag}
                          </span>
                          <span className="online-mini tabular-nums">
                            <span className="online-dot" /> {online}
                          </span>
                        </div>
                      </div>

                      {/* Center Target Score */}
                      <div className="vs-tier-score font-display tabular-nums" style={{ fontSize: 17.5 }}>
                        {formatNumber(language, tier.targetScore)}
                        <span className="vs-tier-score-unit">{t(language, 'vs_points_unit')}</span>
                      </div>

                      {/* Bottom Trophy Payout Pill */}
                      <div className="vs-tier-bottom-row" style={{ justifyContent: 'flex-end' }}>
                        <span className="vs-tier-reward-pill tabular-nums">
                          <TrophyArt size={12} /> {tier.baseWinTrophies}
                        </span>
                      </div>
                    </>
                  )}
                </button>
              );
            })}
          </div>

          {/* MMR / Opponent Strength Range Picker — Compact 3-Segment Pill Selector */}
          <div className="game-panel vs-mmr-panel" style={{ padding: '6px 8px', gap: 4 }}>
            <div className="vs-mmr-header">
              <span className="font-display vs-mmr-title">{t(language, 'vs_mmr_range')}</span>
              <span className="vs-mmr-sub">{selectedMmr.subtitle}</span>
            </div>
            <div className="vs-mmr-segmented">
              {MMR_RANGE_OPTIONS.map((opt) => {
                const active = opt.id === mmrFilterId;
                const shortLabel =
                  opt.id === 'same_league'
                    ? t(language, 'vs_mmr_equal')
                    : opt.id === 'any'
                      ? t(language, 'vs_mmr_wide')
                      : t(language, 'vs_mmr_hard');
                return (
                  <button
                    key={opt.id}
                    type="button"
                    className={`font-display vs-mmr-seg-btn ${active ? 'active' : ''}`}
                    style={{ minHeight: 40 }}
                    onClick={() => setMmrFilterId(opt.id)}
                  >
                    {shortLabel}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Compact 1-line Duration / Multiplier & Payout Summary + Primary Battle CTA */}
          <div className="vs-cta-stack" style={{ gap: 6 }}>
            <div
              className="tabular-nums"
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 6,
                padding: '5px 10px',
                borderRadius: 12,
                background: 'rgba(9, 16, 42, 0.56)',
                border: '1.5px solid rgba(147, 197, 253, 0.34)',
                fontSize: 11,
                fontWeight: 800,
                color: '#e0f2fe',
                whiteSpace: 'nowrap',
                overflow: 'hidden',
              }}
            >
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5, minWidth: 0 }}>
                <TimerClockIcon size={12} color="#38BDF8" />
                <span>
                  {selectedTier.durationSeconds}
                  {language === 'tr' ? 'sn' : 's'}
                </span>
                <span style={{ opacity: 0.45 }}>•</span>
                <span style={{ color: '#93c5fd' }}>Max ×{selectedTier.maxSpeedMultiplier.toFixed(1)}</span>
              </span>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, flexShrink: 0 }}>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 3, color: '#fde047' }}>
                  <TrophyArt size={12} />
                  {Math.round(selectedTier.baseWinTrophies * selectedMmr.bonusMultiplier)}–{maxTrophiesPreview}
                </span>
                <span style={{ opacity: 0.45 }}>•</span>
                <span style={{ color: '#bfdbfe' }}>
                  {t(language, 'vs_consolation')} 0–{selectedTier.maxConsolationTrophies}
                </span>
              </span>
            </div>

            <button
              className="btn-game btn-battle vs-cta-btn tabular-nums"
              onClick={handleQuickStart}
            >
              <SwordsArt size={20} />
              {t(language, 'vs_find_match', formatNumber(language, selectedTier.targetScore))}
            </button>
          </div>
        </>
      )}

      {/* TAB 2: Open Rooms Browser + Join by Code */}
      {subTab === 'rooms' && (
        <>
          <div className="game-panel" style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
            <input
              className="nick-input"
              style={{ flex: 1, textAlign: 'left', padding: '9px 12px', fontSize: 16 }}
              placeholder="Oda Kodu Gir (ör. KC-4821)"
              maxLength={10}
              inputMode="text"
              autoComplete="off"
              autoCorrect="off"
              autoCapitalize="characters"
              spellCheck={false}
              enterKeyHint="go"
              value={joinCode}
              onFocus={(e) => {
                const el = e.currentTarget;
                window.setTimeout(() => el.scrollIntoView({ behavior: 'smooth', block: 'center' }), 180);
              }}
              onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
              onKeyDown={(e) => {
                if (e.key === 'Enter') handleJoinByCode();
              }}
            />
            <button className="btn-game btn-blue" style={{ minHeight: 44, padding: '10px 14px', fontSize: 13, flexShrink: 0 }} onClick={handleJoinByCode}>
              Katıl
            </button>
          </div>

          {!liveConnected ? (
            <div className="game-panel" style={{ textAlign: 'center', padding: '18px 14px', display: 'flex', flexDirection: 'column', gap: 8, alignItems: 'center' }}>
              <div className="font-display" style={{ fontSize: 16, fontWeight: 700 }}>
                Canlı Sunucu Bağlantısı Bekleniyor
              </div>
              <div style={{ fontSize: 12, color: 'var(--ink-mid)', fontWeight: 700 }}>
                Açık odaları görmek ve gerçek oyuncularla odaya girmek için çok oyunculu sunucuya bağlanmalısın.
              </div>
              <button
                className="btn-game btn-blue"
                style={{ padding: '9px 14px', fontSize: 13 }}
                onClick={() => {
                  multiplayer.connect(profile);
                  onShowToast('Çok oyunculu sunucuya yeniden bağlanılıyor...');
                }}
              >
                Yeniden Bağlan
              </button>
            </div>
          ) : rooms.length === 0 ? (
            <div className="game-panel" style={{ textAlign: 'center', padding: '18px 14px', display: 'flex', flexDirection: 'column', gap: 8, alignItems: 'center' }}>
              <div className="font-display" style={{ fontSize: 16, fontWeight: 700 }}>
                Şu An Açık Oda Yok
              </div>
              <div style={{ fontSize: 12, color: 'var(--ink-mid)', fontWeight: 700 }}>
                Yukarıdan gizli oda kodu girebilir veya kendi Açık/Gizli odanı kurabilirsin.
              </div>
              <button
                className="btn-game btn-blue"
                style={{ padding: '9px 14px', fontSize: 13 }}
                onClick={() => setSubTab('create')}
              >
                <PlusAddIcon size={16} color="#4ADE80" /> Oda Kur
              </button>
            </div>
          ) : (
            <div className="lb-list">
              {rooms.map((room) => {
                const tier = getVsTierById(room.tierId);
                const league = getLeagueForRating(room.hostRating);
                return (
                  <div
                    key={room.code}
                    className="game-panel"
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: 10,
                      padding: '10px 12px',
                    }}
                  >
                    <div style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', gap: 6 }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 7, minWidth: 0 }}>
                        <LeagueShieldArt size={24} color={league.color} tierId={league.id} />
                        <span
                          className="font-display"
                          style={{
                            fontSize: 14.5,
                            fontWeight: 700,
                            color: 'var(--ink-dark)',
                            overflow: 'hidden',
                            textOverflow: 'ellipsis',
                            whiteSpace: 'nowrap',
                          }}
                        >
                          {room.hostName}
                        </span>
                        <RankTagPill league={league} compact />
                        <span className="room-code-pill tabular-nums">{room.code}</span>
                      </div>

                      <div
                        className="tabular-nums"
                        style={{ display: 'flex', alignItems: 'center', gap: 5, flexWrap: 'wrap' }}
                      >
                        <span className="arcade-chip" style={{ color: tier.accent, padding: '3px 7px', fontSize: 10.5 }}>
                          {tier.targetScore.toLocaleString('tr-TR')} Puan
                        </span>
                        <span className="arcade-chip" style={{ color: '#b45309', padding: '3px 7px', fontSize: 10.5 }}>
                          <TimerClockIcon size={11} color="#F59E0B" /> {tier.durationSeconds}sn
                        </span>
                        <span className="arcade-chip" style={{ color: '#15803d', padding: '3px 7px', fontSize: 10.5 }}>
                          <UsersDuoIcon size={11} color="#22C55E" /> {room.players}/{room.maxPlayers}
                        </span>
                      </div>
                    </div>

                    <button
                      className="btn-game btn-green"
                      style={{ minHeight: 44, padding: '8px 14px', fontSize: 13, flexShrink: 0 }}
                      onClick={() => handleJoinRoom(room)}
                    >
                      Katıl
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </>
      )}

      {/* TAB 3: Create Public or Private Room & Invite Friends */}
      {subTab === 'create' && (
        <div className="game-panel" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <UserAddIcon size={22} color="#3B82F6" />
            <div>
              <div className="font-display" style={{ fontSize: 17, fontWeight: 700 }}>
                Oda Kur &amp; Arkadaş Davet Et
              </div>
              <div style={{ fontSize: 12, color: 'var(--ink-mid)', fontWeight: 700 }}>
                Açık veya gizli oda seç, kodu paylaş ya da arkadaşını doğrudan davet et!
              </div>
            </div>
          </div>

          {/* Public vs Private Room Visibility Selector */}
          <div className="privacy-grid">
            <button
              className={`privacy-option-btn ${roomPrivacy === 'public' ? 'active' : ''}`}
              disabled={Boolean(createdRoom)}
              onClick={() => setRoomPrivacy('public')}
            >
              <GlobeWorldIcon size={18} color="#38BDF8" />
              <div style={{ textAlign: 'left' }}>
                <div className="font-display" style={{ fontSize: 13, fontWeight: 700 }}>
                  Açık Oda
                </div>
                <div style={{ fontSize: 10.5, fontWeight: 700 }}>
                  Listede görünür • %50 Kupa (0 MMR)
                </div>
              </div>
            </button>

            <button
              className={`privacy-option-btn ${roomPrivacy === 'private' ? 'active' : ''}`}
              disabled={Boolean(createdRoom)}
              onClick={() => setRoomPrivacy('private')}
            >
              <LockPadIcon size={18} color="#FBBF24" />
              <div style={{ textAlign: 'left' }}>
                <div className="font-display" style={{ fontSize: 13, fontWeight: 700 }}>
                  Gizli Oda
                </div>
                <div style={{ fontSize: 10.5, fontWeight: 700 }}>
                  Kod &amp; davet • %40 Kupa (0 MMR)
                </div>
              </div>
            </button>
          </div>

          <div className="vs-tier-grid">
            {VS_ARENA_TIERS.map((tier) => {
              const selected = tier.id === selectedTierId;
              return (
                <button
                  key={tier.id}
                  className={`vs-tier-card vs-tier-card-compact ${selected ? 'selected' : ''}`}
                  style={selected ? { borderColor: tier.accent } : undefined}
                  disabled={Boolean(createdRoom)}
                  onClick={() => setSelectedTierId(tier.id)}
                >
                  <div className="font-display tabular-nums" style={{ fontSize: 18, fontWeight: 700 }}>
                    {tier.targetScore.toLocaleString('tr-TR')} Puan
                  </div>
                  <div className="tabular-nums" style={{ fontSize: 11.5, color: '#334e86', fontWeight: 700 }}>
                    {tier.durationSeconds}sn • Max ×{tier.maxSpeedMultiplier.toFixed(1)}
                  </div>
                </button>
              );
            })}
          </div>

          {!createdRoom ? (
            <button className="btn-game btn-blue" style={{ width: '100%' }} onClick={handleCreateRoom}>
              <PlusAddIcon size={18} color="#4ADE80" />
              {roomPrivacy === 'private' ? 'Gizli Oda Oluştur' : 'Açık Oda Oluştur'}
            </button>
          ) : (
            <div className="vs-room-ticket">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 6 }}>
                <span className="tabular-nums" style={{ fontSize: 11, fontWeight: 800, color: '#86efac', display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                  {createdRoom.isFriend ? <LockPadIcon size={13} color="#FBBF24" /> : <GlobeWorldIcon size={13} color="#38BDF8" />}
                  {createdRoom.isFriend ? 'Gizli Oda' : 'Açık Oda'} • {activeRoom?.guest ? '2/2 Hazır!' : '1/2 Bekleniyor'}
                </span>
                <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                  <span className="tabular-nums" style={{ fontSize: 11, fontWeight: 800, color: '#dbeafe' }}>
                    {getVsTierById(createdRoom.tierId).targetScore.toLocaleString('tr-TR')} Puan
                  </span>
                  <button
                    className="room-close-mini"
                    onClick={handleCloseRoom}
                    title="Odayı Kapat"
                    aria-label="Odayı Kapat"
                  >
                    <CloseCrossIcon size={14} />
                  </button>
                </div>
              </div>

              <div className="vs-room-code-display tabular-nums" style={{ fontSize: 24, padding: '6px 10px' }}>
                {createdRoom.code}
              </div>

              <button
                className="btn-game btn-gold"
                style={{ width: '100%', padding: '11px 14px', fontSize: 14 }}
                onClick={() => onOpenRoomModal?.()}
              >
                <MaximizeWindowIcon size={16} color="#451a03" />
                {activeRoom?.guest
                  ? `Rakip Geldi (${activeRoom.guest.username}) — Başlat`
                  : 'Oda Bekleme Ekranını Aç'}
              </button>
            </div>
          )}
        </div>
      )}
      </div>
    </div>
  );
};
