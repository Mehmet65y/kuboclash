import React, { useEffect, useState } from 'react';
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
  CloseCrossIcon,
  GlobeWorldIcon,
  LeagueShieldArt,
  LockPadIcon,
  MaximizeWindowIcon,
  PlusAddIcon,
  ShieldProtectIcon,
  SwordsArt,
  TimerClockIcon,
  TrophyArt,
  UserAddIcon,
  UsersDuoIcon,
} from './GameIcons';
import { ActiveRoomSession } from './RoomWaitingModal';
import { RankTagPill } from './components/StudioUI';

interface VsLobbyScreenProps {
  profile: PlayerProfile;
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
    <div className="screen-body" style={{ gap: 8 }}>
      {/* Live Online Status Header */}
      <div className="game-panel" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '8px 11px', gap: 8 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <SwordsArt size={22} />
          <div>
            <div
              className="font-display"
              style={{
                fontSize: 16,
                fontWeight: 700,
                display: 'inline-flex',
                alignItems: 'center',
                gap: 6,
                wordSpacing: '0.14em',
              }}
            >
              <span>1v1</span>
              <span>VS Arenası</span>
            </div>
            <div style={{ fontSize: 10.5, color: 'var(--ink-mid)', fontWeight: 700, display: 'inline-flex', alignItems: 'center', gap: 4 }}>
              <ShieldProtectIcon size={13} color="#22C55E" /> Aynı Seed • Yetenek Kapalı
            </div>
          </div>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          <button
            className="btn-game btn-slate"
            style={{ padding: '6px 10px', fontSize: 12, borderRadius: 12, minHeight: 44 }}
            onClick={onOpenFriends}
            title="Arkadaş Listesi"
          >
            <UsersDuoIcon size={15} color="#3B82F6" />
            <span className="tabular-nums">{profile.friends.length}</span>
          </button>
          <span className="online-pill tabular-nums">
            <span className="online-dot" />
            {totalOnline}
          </span>
        </div>
      </div>

      {/* Interactive Rank Progress Bar -> Opens Full 8-League Roadmap */}
      <button className="rank-strip-btn" style={{ padding: '8px 11px', gap: 9 }} onClick={onOpenRankRoadmap}>
        <LeagueShieldArt size={28} color={currentLeague.color} tierId={currentLeague.id} />
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 6 }}>
            <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
              <RankTagPill league={currentLeague} crownId={profile.equippedCrown} compact />
              <span className="font-display tabular-nums" style={{ fontSize: 13.5, fontWeight: 700 }}>
                {profile.vsRating.toLocaleString('tr-TR')} MMR
              </span>
            </div>
            <span style={{ fontSize: 11, fontWeight: 800, color: '#1d4ed8', whiteSpace: 'nowrap' }}>
              Lig Yolu →
            </span>
          </div>
          <div className="rank-progress-track light" style={{ marginTop: 3 }}>
            <div className="rank-progress-fill" style={{ width: `${rankPct}%` }} />
          </div>
          <div className="tabular-nums" style={{ fontSize: 10, fontWeight: 700, color: 'var(--ink-mid)', marginTop: 2 }}>
            {nextLeague
              ? `${nextLeague.name} için +${Math.max(0, nextLeague.minRating - profile.vsRating)} MMR kaldı (${nextLeague.minRating} MMR)`
              : `En yüksek ligdesin — ${currentLeague.name}!`}
          </div>
        </div>
      </button>

      {/* Sub-navigation: Quick Match / Open Rooms / Create & Invite */}
      <div className="tab-bar">
        <button className={`tab-btn ${subTab === 'match' ? 'active' : ''}`} onClick={() => setSubTab('match')}>
          Eşleşme
        </button>
        <button className={`tab-btn tabular-nums ${subTab === 'rooms' ? 'active' : ''}`} onClick={() => setSubTab('rooms')}>
          Odalar ({rooms.length})
        </button>
        <button className={`tab-btn ${subTab === 'create' ? 'active' : ''}`} onClick={() => setSubTab('create')}>
          Oda Kur / Davet
        </button>
      </div>

      <div key={subTab} className="tab-stage" style={{ gap: 8 }}>
      {/* TAB 1: Target Score Tiers + MMR Range + Dynamic Trophy Preview */}
      {subTab === 'match' && (
        <>
          <div className="stage-section-header" style={{ marginBottom: 0 }}>
            <span className="stage-section-title">Hedef Puan Seç</span>
            <span className="stage-section-sub">Yüksek hedef = daha yüksek çarpan</span>
          </div>

          <div className="vs-tier-grid" style={{ gap: 8 }}>
            {VS_ARENA_TIERS.map((tier) => {
              const selected = tier.id === selectedTierId;
              const locked = profile.vsRating < tier.minMmrRequired;
              const online = getOnlineCountForTier(tier, presenceTick);
              return (
                <button
                  key={tier.id}
                  className={`vs-tier-card ${selected ? 'selected' : ''}`}
                  style={{
                    minHeight: 94,
                    padding: '8px 10px',
                    gap: 2,
                    ...(selected ? { borderColor: tier.accent } : {}),
                    ...(locked ? { opacity: 0.85 } : {}),
                  }}
                  onClick={() => {
                    if (locked) {
                      onShowToast(`Bu arena ${tier.minMmrRequired} MMR ile açılır (Mevcut: ${profile.vsRating} MMR)`);
                      return;
                    }
                    setSelectedTierId(tier.id);
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 4, width: '100%' }}>
                    <span className="vs-tier-tag tabular-nums" style={{ color: locked ? '#475569' : tier.accent }}>
                      {locked ? `${tier.minMmrRequired}+ MMR` : tier.tag}
                    </span>
                    {locked ? (
                      <LockPadIcon size={13} color="#64748b" />
                    ) : (
                      <span className="online-mini tabular-nums">
                        <span className="online-dot" /> {online}
                      </span>
                    )}
                  </div>

                  <div className="font-display tabular-nums" style={{ fontSize: 19, fontWeight: 700, lineHeight: 1.1 }}>
                    {tier.targetScore.toLocaleString('tr-TR')}
                    <span style={{ fontSize: 10.5, fontWeight: 700, color: 'var(--ink-mid)', marginLeft: 3 }}>
                      Puan
                    </span>
                  </div>

                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', width: '100%', gap: 4, marginTop: 2 }}>
                    <span className="tabular-nums" style={{ fontSize: 10.5, color: 'var(--ink-mid)', fontWeight: 700 }}>
                      {locked ? `Kilitli • ${tier.durationSeconds}sn` : `${tier.durationSeconds}sn`}
                    </span>
                    <span className="tabular-nums" style={{ display: 'inline-flex', alignItems: 'center', gap: 5, fontSize: 11, fontWeight: 800 }}>
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: 2, color: '#b45309' }}>
                        <TrophyArt size={12} /> {tier.baseWinTrophies}
                      </span>
                      <span style={{ color: '#1d4ed8' }}>×{tier.maxSpeedMultiplier.toFixed(1)}</span>
                    </span>
                  </div>
                </button>
              );
            })}
          </div>

          {/* MMR / Opponent Strength Range Picker — Compact 3-Segment Pill Selector */}
          <div className="game-panel" style={{ display: 'flex', flexDirection: 'column', gap: 6, padding: '8px 10px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 6 }}>
              <span className="font-display" style={{ fontSize: 12.5, fontWeight: 700, color: '#111e42' }}>
                Rakip MMR Aralığı
              </span>
              <span style={{ fontSize: 11.5, fontWeight: 800, color: '#1d4ed8' }}>
                {selectedMmr.subtitle}
              </span>
            </div>
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(3, 1fr)',
                gap: 5,
                padding: 3,
                borderRadius: 12,
                background: 'var(--kc-surface-slate-inset, #bfd0ec)',
                border: '1.5px solid var(--kc-surface-slate-border, #93add8)',
              }}
            >
              {MMR_RANGE_OPTIONS.map((opt) => {
                const active = opt.id === mmrFilterId;
                const shortLabel =
                  opt.id === 'same_league'
                    ? 'Eşit'
                    : opt.id === 'any'
                      ? 'Geniş'
                      : 'Zorlu +25%';
                return (
                  <button
                    key={opt.id}
                    type="button"
                    className="font-display"
                    onClick={() => setMmrFilterId(opt.id)}
                    style={{
                      minHeight: 44,
                      padding: '6px 4px',
                      borderRadius: 9,
                      border: active ? '2px solid #1d4ed8' : '2px solid transparent',
                      background: active
                        ? 'linear-gradient(180deg, #38bdf8 0%, #2563eb 100%)'
                        : 'transparent',
                      color: active ? '#f8fafc' : 'var(--ink-dark)',
                      boxShadow: active ? '0 2px 0 #1e40af' : 'none',
                      fontSize: 12,
                      fontWeight: 700,
                      cursor: 'pointer',
                      whiteSpace: 'nowrap',
                      display: 'inline-flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}
                  >
                    {shortLabel}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Compact 1-Line Trophy Payout Preview + Primary Battle CTA */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 7 }}>
            <div style={{ display: 'flex', gap: 6, width: '100%' }}>
              <span
                className="arcade-chip tabular-nums"
                style={{
                  flex: 1,
                  justifyContent: 'center',
                  color: '#b45309',
                  padding: '5px 8px',
                  fontSize: 11.5,
                }}
              >
                <TrophyArt size={13} /> Zafer: {Math.round(selectedTier.baseWinTrophies * selectedMmr.bonusMultiplier)}–{maxTrophiesPreview}
              </span>
              <span
                className="arcade-chip tabular-nums"
                style={{
                  flex: 1,
                  justifyContent: 'center',
                  color: '#1d4ed8',
                  padding: '5px 8px',
                  fontSize: 11.5,
                }}
              >
                Teselli: 0–{selectedTier.maxConsolationTrophies} Kupa
              </span>
            </div>

            <button
              className="btn-game btn-battle tabular-nums"
              style={{ width: '100%', minHeight: 50, padding: '12px 16px' }}
              onClick={handleQuickStart}
            >
              <SwordsArt size={20} />
              {selectedTier.targetScore.toLocaleString('tr-TR')} PUAN DÜELLOSUNA GİR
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
              style={{ flex: 1, textAlign: 'left', padding: '9px 12px', fontSize: 13 }}
              placeholder="Oda Kodu Gir (ör. KC-4821)"
              maxLength={10}
              value={joinCode}
              onChange={(e) => setJoinCode(e.target.value)}
            />
            <button className="btn-game btn-blue" style={{ padding: '10px 14px', fontSize: 13 }} onClick={handleJoinByCode}>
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
                  <div className="tabular-nums" style={{ fontSize: 11, color: 'var(--ink-mid)', fontWeight: 700 }}>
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
