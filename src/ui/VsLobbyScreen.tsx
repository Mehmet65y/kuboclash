import React, { useEffect, useState } from 'react';
import {
  Check,
  Copy,
  Globe,
  Lock,
  PlusCircle,
  Send,
  ShieldCheck,
  Timer,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import { getLeagueForRating, LEAGUE_TIERS } from '../engine/scoring';
import { copyPlainText } from '../systems/clipboard';
import { PlayerProfile } from '../systems/economy';
import { multiplayer, PresenceSnapshot } from '../systems/multiplayer';
import {
  generateRoomCode,
  getMmrOptionById,
  getOnlineCountForTier,
  getVsTierById,
  INITIAL_OPEN_ROOMS,
  MMR_RANGE_OPTIONS,
  MmrFilterMode,
  VS_ARENA_TIERS,
  VsArenaTier,
  VsMatchConfig,
  VsOpenRoom,
} from '../systems/vsModes';
import { LeagueShieldArt, SwordsArt, TrophyArt } from './GameIcons';

interface VsLobbyScreenProps {
  profile: PlayerProfile;
  onStartMatch: (config: VsMatchConfig) => void;
  onOpenFriends: () => void;
  onOpenRankRoadmap: () => void;
  onShowToast: (msg: string) => void;
}

export const VsLobbyScreen: React.FC<VsLobbyScreenProps> = ({
  profile,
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

  // Open rooms & private room creation
  const [liveConnected, setLiveConnected] = useState(multiplayer.connected);
  const [livePresence, setLivePresence] = useState<PresenceSnapshot | null>(multiplayer.presence);
  const [rooms, setRooms] = useState<VsOpenRoom[]>(() =>
    multiplayer.connected && multiplayer.presence
      ? multiplayer.presence.rooms
      : [...INITIAL_OPEN_ROOMS]
  );
  const [joinCode, setJoinCode] = useState('');
  const [createdRoom, setCreatedRoom] = useState<VsOpenRoom | null>(null);
  const [copied, setCopied] = useState(false);
  const [invitedFriendIds, setInvitedFriendIds] = useState<string[]>([]);

  // Subtle live online count pulse every 5s + WebSocket presence/room sync
  useEffect(() => {
    const id = window.setInterval(() => setPresenceTick((t) => t + 1), 5000);
    const unsub = multiplayer.subscribe((ev) => {
      if (ev.type === 'connection') {
        setLiveConnected(ev.connected);
        if (!ev.connected) {
          setRooms([...INITIAL_OPEN_ROOMS]);
        }
      } else if (ev.type === 'presence') {
        setLivePresence(ev.presence);
        setRooms(ev.presence.rooms);
      } else if (ev.type === 'vs:room_created') {
        setCreatedRoom(ev.room);
        setInvitedFriendIds([]);
        onShowToast(
          ev.room.isFriend
            ? `Gizli Oda ${ev.room.code} oluşturuldu!`
            : `Açık Oda ${ev.room.code} oluşturuldu!`
        );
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

  const handleJoinRoom = (room: VsOpenRoom) => {
    if (liveConnected) {
      multiplayer.joinRoom(room.code);
      return;
    }
    const tier = getVsTierById(room.tierId);
    onStartMatch({
      tier,
      mmrFilter: getMmrOptionById('any'),
      roomCode: room.code,
      roomMode: room.isFriend ? 'private_room' : 'public_room',
      forcedOpponentName: room.hostName,
      forcedOpponentRating: room.hostRating,
    });
  };

  const handleJoinByCode = () => {
    const normalized = joinCode.trim().toUpperCase();
    if (normalized.length < 4) {
      onShowToast('Geçerli bir oda kodu gir (ör. KC-4821)');
      return;
    }
    if (liveConnected) {
      multiplayer.joinRoom(normalized);
      return;
    }
    const existing = rooms.find((r) => r.code === normalized);
    if (existing) {
      handleJoinRoom(existing);
      return;
    }
    // Friend private room code fallback
    onStartMatch({
      tier: selectedTier,
      mmrFilter: getMmrOptionById('same_league'),
      roomCode: normalized,
      roomMode: 'private_room',
      forcedOpponentName: `Arkadaş (${normalized})`,
      forcedOpponentRating: profile.vsRating + 40,
    });
  };

  const handleCreateRoom = () => {
    const isPrivate = roomPrivacy === 'private';
    if (liveConnected) {
      multiplayer.createRoom(selectedTierId, isPrivate);
      return;
    }
    const code = generateRoomCode();
    const newRoom: VsOpenRoom = {
      code,
      hostName: profile.username,
      hostRating: profile.vsRating,
      tierId: selectedTierId,
      players: 1,
      maxPlayers: 2,
      isFriend: isPrivate,
    };
    setCreatedRoom(newRoom);
    setInvitedFriendIds([]);
    if (!isPrivate) {
      setRooms((prev) => [newRoom, ...prev]);
    }
    onShowToast(isPrivate ? `Gizli Oda ${code} oluşturuldu!` : `Açık Oda ${code} oluşturuldu!`);
  };

  const handleCloseRoom = () => {
    if (liveConnected) {
      multiplayer.leaveRoom();
    } else if (createdRoom) {
      setRooms((prev) => prev.filter((r) => r.code !== createdRoom.code));
    }
    setCreatedRoom(null);
    setInvitedFriendIds([]);
  };

  const handleCopyInvite = async () => {
    if (!createdRoom) return;
    await copyPlainText(createdRoom.code);
    setCopied(true);
    onShowToast(`Oda kodu kopyalandı: ${createdRoom.code}`);
    window.setTimeout(() => setCopied(false), 2000);
  };

  const onlineIdSet = new Set((livePresence?.onlinePlayerIds ?? []).map((id) => id.toUpperCase()));
  const inMatchIdSet = new Set((livePresence?.inMatchPlayerIds ?? []).map((id) => id.toUpperCase()));

  const handleInviteFriend = (friendId: string) => {
    if (!createdRoom) return;
    if (!liveConnected) {
      onShowToast('Canlı davet için çok oyunculu sunucuya bağlı olmalısın.');
      return;
    }
    multiplayer.inviteFriendToRoom(friendId, createdRoom.code);
    setInvitedFriendIds((prev) => (prev.includes(friendId) ? prev : [...prev, friendId]));
  };

  return (
    <div className="screen-body">
      {/* Live Online Status Header */}
      <div className="game-panel" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '11px 13px', gap: 8 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 9 }}>
          <SwordsArt size={24} />
          <div>
            <div className="font-display" style={{ fontSize: 17, fontWeight: 700 }}>
              1v1 VS Arenası
            </div>
            <div style={{ fontSize: 11, color: 'var(--ink-mid)', fontWeight: 700, display: 'inline-flex', alignItems: 'center', gap: 5 }}>
              <ShieldCheck size={12} color="#15803d" /> Aynı Seed • Yetenek Kapalı
            </div>
          </div>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          <button
            className="btn-game btn-slate"
            style={{ padding: '6px 9px', fontSize: 11, borderRadius: 12 }}
            onClick={onOpenFriends}
            title="Arkadaş Listesi"
          >
            <Users size={13} />
            <span>{profile.friends.length}</span>
          </button>
          <span className="online-pill">
            <span className="online-dot" />
            {totalOnline}
          </span>
        </div>
      </div>

      {/* Interactive Rank Progress Bar -> Opens Full 5-League Roadmap */}
      <button className="rank-strip-btn" onClick={onOpenRankRoadmap}>
        <LeagueShieldArt size={32} color={currentLeague.color} />
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 6 }}>
            <span className="font-display" style={{ fontSize: 14, fontWeight: 700 }}>
              {currentLeague.name} • {profile.vsRating} MMR
            </span>
            <span style={{ fontSize: 11, fontWeight: 800, color: '#1d4ed8' }}>
              Lig Yolu →
            </span>
          </div>
          <div className="rank-progress-track light" style={{ marginTop: 4 }}>
            <div className="rank-progress-fill" style={{ width: `${rankPct}%` }} />
          </div>
          <div style={{ fontSize: 10.5, fontWeight: 700, color: 'var(--ink-mid)', marginTop: 3 }}>
            {nextLeague
              ? `${nextLeague.name} için +${Math.max(0, nextLeague.minRating - profile.vsRating)} MMR kaldı (${nextLeague.minRating} MMR)`
              : 'En yüksek ligdesin — Efsane Ligi!'}
          </div>
        </div>
      </button>

      {/* Sub-navigation: Quick Match / Open Rooms / Create & Invite */}
      <div className="tab-bar">
        <button className={`tab-btn ${subTab === 'match' ? 'active' : ''}`} onClick={() => setSubTab('match')}>
          Eşleşme
        </button>
        <button className={`tab-btn ${subTab === 'rooms' ? 'active' : ''}`} onClick={() => setSubTab('rooms')}>
          Odalar ({rooms.length})
        </button>
        <button className={`tab-btn ${subTab === 'create' ? 'active' : ''}`} onClick={() => setSubTab('create')}>
          Oda Kur / Davet
        </button>
      </div>

      {/* TAB 1: Target Score Tiers + MMR Range + Dynamic Trophy Preview */}
      {subTab === 'match' && (
        <>
          <div className="stage-section-header">
            <span className="stage-section-title">Hedef Puan Seç</span>
            <span className="stage-section-sub">Yüksek hedef = daha yüksek çarpan</span>
          </div>

          <div className="vs-tier-grid">
            {VS_ARENA_TIERS.map((tier) => {
              const selected = tier.id === selectedTierId;
              const locked = profile.vsRating < tier.minMmrRequired;
              const online = getOnlineCountForTier(tier, presenceTick);
              return (
                <button
                  key={tier.id}
                  className={`vs-tier-card ${selected ? 'selected' : ''}`}
                  style={{
                    ...(selected ? { borderColor: tier.accent } : {}),
                    ...(locked ? { opacity: 0.62 } : {}),
                  }}
                  onClick={() => {
                    if (locked) {
                      onShowToast(`Bu arena ${tier.minMmrRequired} MMR ile açılır (Mevcut: ${profile.vsRating} MMR)`);
                      return;
                    }
                    setSelectedTierId(tier.id);
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', width: '100%' }}>
                    <span className="vs-tier-tag" style={{ color: locked ? '#475569' : tier.accent }}>
                      {locked ? `${tier.minMmrRequired}+ MMR` : tier.tag}
                    </span>
                    {locked ? (
                      <Lock size={13} color="#475569" />
                    ) : (
                      <span className="online-mini">
                        <span className="online-dot" /> {online}
                      </span>
                    )}
                  </div>

                  <div className="font-display" style={{ fontSize: 22, fontWeight: 700, marginTop: 2 }}>
                    {tier.targetScore.toLocaleString('tr-TR')}
                    <span style={{ fontSize: 11, fontWeight: 700, color: 'var(--ink-mid)', marginLeft: 4 }}>
                      Puan
                    </span>
                  </div>

                  <div style={{ fontSize: 11, color: 'var(--ink-mid)', fontWeight: 700 }}>
                    {locked ? `Kilitli • ${tier.durationSeconds}sn` : `${online} çevrimiçi • ${tier.durationSeconds}sn`}
                  </div>

                  <div className="vs-tier-payout">
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 3, color: '#b45309' }}>
                      <TrophyArt size={13} /> {tier.baseWinTrophies}
                    </span>
                    <span style={{ color: '#1d4ed8' }}>×{tier.maxSpeedMultiplier.toFixed(1)}</span>
                  </div>
                </button>
              );
            })}
          </div>

          {/* MMR / Opponent Strength Range Picker */}
          <div className="game-panel" style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            <div className="font-display" style={{ fontSize: 14, fontWeight: 700 }}>
              Rakip Puan (MMR) Aralığı
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
              {MMR_RANGE_OPTIONS.map((opt) => {
                const active = opt.id === mmrFilterId;
                return (
                  <button
                    key={opt.id}
                    className={`mmr-option-btn ${active ? 'active' : ''}`}
                    onClick={() => setMmrFilterId(opt.id)}
                  >
                    <div style={{ textAlign: 'left' }}>
                      <div style={{ fontWeight: 800, fontSize: 13 }}>{opt.label}</div>
                      <div style={{ fontSize: 11, color: 'var(--muted)', fontWeight: 600 }}>
                        {opt.subtitle}
                      </div>
                    </div>
                    {opt.bonusMultiplier > 1 && (
                      <span className="bonus-chip">+%25 Kupa</span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Calculated Reward Summary + Launch CTA */}
          <div className="game-panel" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, fontWeight: 800 }}>
              <span style={{ color: 'var(--ink-mid)' }}>Zafer Kupa Aralığı:</span>
              <span style={{ color: '#b45309', display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                <TrophyArt size={14} /> {Math.round(selectedTier.baseWinTrophies * selectedMmr.bonusMultiplier)} – {maxTrophiesPreview}
              </span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, fontWeight: 800 }}>
              <span style={{ color: 'var(--ink-mid)' }}>Kaybeden Teselli (puanına göre):</span>
              <span style={{ color: '#1d4ed8' }}>0 – {selectedTier.maxConsolationTrophies} Kupa</span>
            </div>

            <button className="btn-game btn-battle" style={{ width: '100%' }} onClick={handleQuickStart}>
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

          {rooms.length === 0 ? (
            <div className="game-panel" style={{ textAlign: 'center', padding: '18px 14px', display: 'flex', flexDirection: 'column', gap: 8, alignItems: 'center' }}>
              <div className="font-display" style={{ fontSize: 16, fontWeight: 700 }}>
                Şu An Açık Oda Yok
              </div>
              <div style={{ fontSize: 12, color: 'var(--ink-mid)', fontWeight: 600 }}>
                Yukarıdan gizli oda kodu girebilir veya kendi Açık/Gizli odanı kurabilirsin.
              </div>
              <button
                className="btn-game btn-blue"
                style={{ padding: '9px 14px', fontSize: 13 }}
                onClick={() => setSubTab('create')}
              >
                <PlusCircle size={15} /> Oda Kur
              </button>
            </div>
          ) : (
            <div className="lb-list">
              {rooms.map((room) => {
                const tier = getVsTierById(room.tierId);
                const league = getLeagueForRating(room.hostRating);
                return (
                  <div key={room.code} className="lb-row">
                    <LeagueShieldArt size={26} color={league.color} />
                    <div className="lb-user">
                      <div className="lb-name" style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                        <span>{room.hostName}</span>
                        <span className="room-code-pill">{room.code}</span>
                      </div>
                      <div className="lb-sub" style={{ display: 'flex', alignItems: 'center', gap: 8, marginTop: 2 }}>
                        <span style={{ color: tier.accent, fontWeight: 800 }}>
                          {tier.targetScore.toLocaleString('tr-TR')} Puan
                        </span>
                        <span>
                          <Timer size={11} style={{ verticalAlign: -1 }} /> {tier.durationSeconds}sn
                        </span>
                        <span style={{ color: '#15803d', fontWeight: 800 }}>
                          <Users size={11} style={{ verticalAlign: -1 }} /> {room.players}/{room.maxPlayers} Oyuncu
                        </span>
                        <span style={{ color: '#64748b', fontWeight: 800 }}>
                          • %50 Kupa (0 MMR)
                        </span>
                      </div>
                    </div>
                    <button
                      className="btn-game btn-green"
                      style={{ padding: '8px 13px', fontSize: 13 }}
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
            <UserPlus size={20} color="#1d4ed8" />
            <div>
              <div className="font-display" style={{ fontSize: 17, fontWeight: 700 }}>
                Oda Kur &amp; Arkadaş Davet Et
              </div>
              <div style={{ fontSize: 12, color: 'var(--ink-mid)', fontWeight: 600 }}>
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
              <Globe size={16} />
              <div style={{ textAlign: 'left' }}>
                <div className="font-display" style={{ fontSize: 13, fontWeight: 700 }}>
                  Açık Oda
                </div>
                <div style={{ fontSize: 10, opacity: 0.85, fontWeight: 700 }}>
                  Listede görünür • %50 Kupa (0 MMR)
                </div>
              </div>
            </button>

            <button
              className={`privacy-option-btn ${roomPrivacy === 'private' ? 'active' : ''}`}
              disabled={Boolean(createdRoom)}
              onClick={() => setRoomPrivacy('private')}
            >
              <Lock size={16} />
              <div style={{ textAlign: 'left' }}>
                <div className="font-display" style={{ fontSize: 13, fontWeight: 700 }}>
                  Gizli Oda
                </div>
                <div style={{ fontSize: 10, opacity: 0.85, fontWeight: 700 }}>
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
                  className={`vs-tier-card ${selected ? 'selected' : ''}`}
                  style={{ padding: 10, ...(selected ? { borderColor: tier.accent } : {}) }}
                  disabled={Boolean(createdRoom)}
                  onClick={() => setSelectedTierId(tier.id)}
                >
                  <div className="font-display" style={{ fontSize: 18, fontWeight: 700 }}>
                    {tier.targetScore.toLocaleString('tr-TR')} Puan
                  </div>
                  <div style={{ fontSize: 11, color: 'var(--ink-mid)', fontWeight: 700 }}>
                    {tier.durationSeconds}sn • Max ×{tier.maxSpeedMultiplier.toFixed(1)}
                  </div>
                </button>
              );
            })}
          </div>

          {!createdRoom ? (
            <button className="btn-game btn-blue" style={{ width: '100%' }} onClick={handleCreateRoom}>
              <PlusCircle size={18} />
              {roomPrivacy === 'private' ? 'Gizli Oda Oluştur' : 'Açık Oda Oluştur'}
            </button>
          ) : (
            <div className="vs-room-ticket">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 6 }}>
                <span style={{ fontSize: 11, fontWeight: 800, color: '#86efac', display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                  {createdRoom.isFriend ? <Lock size={12} /> : <Globe size={12} />}
                  {createdRoom.isFriend ? 'Gizli Oda • 1/2' : 'Açık Oda • 1/2'}
                </span>
                <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                  <span style={{ fontSize: 11, fontWeight: 800, color: '#dbeafe' }}>
                    {getVsTierById(createdRoom.tierId).targetScore.toLocaleString('tr-TR')} Puan
                  </span>
                  <button
                    className="room-close-mini"
                    onClick={handleCloseRoom}
                    title="Odayı Kapat"
                    aria-label="Odayı Kapat"
                  >
                    <X size={13} />
                  </button>
                </div>
              </div>

              <button
                className="vs-room-code-display"
                onClick={handleCopyInvite}
                title="Oda kodunu kopyala"
                style={{ cursor: 'pointer', width: '100%' }}
              >
                {createdRoom.code}
              </button>

              <div style={{ display: 'flex', gap: 8 }}>
                <button className="btn-game btn-slate" style={{ flex: 1 }} onClick={handleCopyInvite}>
                  {copied ? <Check size={15} color="#15803d" /> : <Copy size={15} />}
                  {copied ? 'Kopyalandı' : 'Kodu Kopyala'}
                </button>
                <button
                  className="btn-game btn-battle"
                  style={{ flex: 1.2, padding: '10px 12px', fontSize: 14 }}
                  onClick={() =>
                    onStartMatch({
                      tier: getVsTierById(createdRoom.tierId),
                      mmrFilter: getMmrOptionById('same_league'),
                      roomCode: createdRoom.code,
                      roomMode: createdRoom.isFriend ? 'private_room' : 'public_room',
                      forcedOpponentName: 'Davetli Rakip',
                      forcedOpponentRating: profile.vsRating + 25,
                    })
                  }
                >
                  <SwordsArt size={16} /> Botla Başlat
                </button>
              </div>

              {/* Quick Invite from Friends List */}
              <div className="room-friends-invite-box">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span style={{ fontSize: 11, fontWeight: 800, color: '#fef08a' }}>
                    Arkadaşlarını Odaya Davet Et
                  </span>
                  <button
                    className="mini-link-btn"
                    onClick={onOpenFriends}
                  >
                    + Arkadaş Ekle
                  </button>
                </div>

                {profile.friends.length === 0 ? (
                  <div style={{ fontSize: 11, color: '#bfdbfe', fontWeight: 600, textAlign: 'left' }}>
                    Henüz arkadaş eklemedin. Profilden veya yukarıdaki butondan arkadaş ID&apos;si ile ekleyebilirsin.
                  </div>
                ) : (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                    {profile.friends.map((fr) => {
                      const upperId = fr.id.toUpperCase();
                      const isInMatch = inMatchIdSet.has(upperId);
                      const isOnline = onlineIdSet.has(upperId);
                      const invited = invitedFriendIds.includes(fr.id);
                      return (
                        <div key={fr.id} className="room-friend-row">
                          <div style={{ display: 'flex', alignItems: 'center', gap: 7, minWidth: 0 }}>
                            <span
                              className="status-dot"
                              style={{
                                background: isInMatch ? '#f59e0b' : isOnline ? '#22c55e' : '#64748b',
                              }}
                            />
                            <div style={{ textAlign: 'left', minWidth: 0 }}>
                              <div style={{ fontSize: 12, fontWeight: 800, color: '#ffffff', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                                {fr.username}
                              </div>
                              <div style={{ fontSize: 10, color: '#bfdbfe', fontWeight: 700 }}>
                                {isInMatch ? 'Maçta' : isOnline ? 'Çevrimiçi' : 'Çevrimdışı'} • {fr.id}
                              </div>
                            </div>
                          </div>
                          <button
                            className="btn-game btn-gold"
                            style={{ padding: '5px 10px', fontSize: 11, borderRadius: 10 }}
                            disabled={!isOnline || isInMatch || invited}
                            onClick={() => handleInviteFriend(fr.id)}
                          >
                            <Send size={11} />
                            {invited ? 'Gönderildi' : 'Davet Et'}
                          </button>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
