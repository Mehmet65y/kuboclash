import React, { useState } from 'react';
import { getLeagueForRating } from '../engine/scoring';
import { copyPlainText } from '../systems/clipboard';
import { PlayerProfile } from '../systems/economy';
import { LiveOpponentInfo } from '../systems/multiplayer';
import { getVsTierById, VsOpenRoom } from '../systems/vsModes';
import { RankTagPill } from './components/StudioUI';
import {
  CheckTickIcon,
  CloseCrossIcon,
  CopyScrollIcon,
  GlobeWorldIcon,
  LeagueShieldArt,
  LockPadIcon,
  MinimizeWindowIcon,
  PlayArrowIcon,
  SendInviteIcon,
  SwordsArt,
  TimerClockIcon,
  UsersDuoIcon,
} from './GameIcons';

export interface ActiveRoomSession {
  room: VsOpenRoom;
  role: 'host' | 'guest';
  guest: LiveOpponentInfo | null;
}

interface RoomWaitingModalProps {
  session: ActiveRoomSession;
  profile: PlayerProfile;
  liveConnected: boolean;
  onlinePlayerIds: string[];
  inMatchPlayerIds: string[];
  invitedFriendIds: string[];
  onMinimize: () => void;
  onCancelRoom: () => void;
  onStartLiveMatch: () => void;
  onInviteFriend: (friendId: string) => void;
  onOpenFriends: () => void;
  onShowToast: (msg: string) => void;
}

export const RoomWaitingModal: React.FC<RoomWaitingModalProps> = ({
  session,
  profile,
  liveConnected,
  onlinePlayerIds,
  inMatchPlayerIds,
  invitedFriendIds,
  onMinimize,
  onCancelRoom,
  onStartLiveMatch,
  onInviteFriend,
  onOpenFriends,
  onShowToast,
}) => {
  const [copied, setCopied] = useState(false);
  const { room, role, guest } = session;
  const tier = getVsTierById(room.tierId);
  const isHost = role === 'host';
  const hasGuest = Boolean(guest);
  const guestLeague = guest ? getLeagueForRating(guest.vsRating) : null;
  const hostLeague = getLeagueForRating(room.hostRating);
  const isGuestBot = Boolean((guest as (LiveOpponentInfo & { isBot?: boolean }) | null)?.isBot || (guest && !liveConnected));
  const isHostBot = Boolean((room as VsOpenRoom & { isBot?: boolean }).isBot || !liveConnected);

  const onlineSet = new Set(onlinePlayerIds.map((id) => id.toUpperCase()));
  const inMatchSet = new Set(inMatchPlayerIds.map((id) => id.toUpperCase()));

  const handleCopyCode = async () => {
    await copyPlainText(room.code);
    setCopied(true);
    onShowToast(`Oda kodu kopyalandı: ${room.code}`);
    window.setTimeout(() => setCopied(false), 1800);
  };

  return (
    <div className="modal-backdrop" onClick={onMinimize}>
      <div className="modal-card modal-enter vault-modal club-vault-modal" onClick={(e) => e.stopPropagation()}>
        {/* AAA Dark Sapphire Vault Header */}
        <div className="vault-header">
          <div className="vault-title-cluster">
            <div className="vault-emblem-badge blue">
              {room.isFriend ? (
                <LockPadIcon size={22} color="#FBBF24" />
              ) : (
                <GlobeWorldIcon size={22} color="#38BDF8" />
              )}
            </div>
            <div style={{ minWidth: 0 }}>
              <div className="vault-eyebrow tabular-nums" style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                <span className={`room-radar-dot ${hasGuest ? 'ready' : ''}`} />
                {room.isFriend ? 'GİZLİ ODA' : 'AÇIK ODA'} • {tier.targetScore.toLocaleString('tr-TR')} PUAN
              </div>
              <h2 className="vault-title font-display tabular-nums">
                ODA: {room.code}
              </h2>
            </div>
          </div>
          <button
            type="button"
            className="vault-close-btn"
            onClick={onMinimize}
            title="Ekranı Kapat (Üstte Küçült)"
            aria-label="Ekranı Kapat"
          >
            <MinimizeWindowIcon size={18} />
          </button>
        </div>

        {/* Status / Player Slots Banner */}
        {isHost ? (
          <div className={`room-status-card ${hasGuest ? 'ready' : 'waiting'}`}>
            {hasGuest && guest && guestLeague ? (
              <>
                <div className="room-status-title" style={{ color: '#bbf7d0' }}>
                  Rakip Odaya Katıldı!
                </div>
                <div className="room-player-versus">
                  <div className="room-player-pill">
                    <LeagueShieldArt
                      size={24}
                      color={getLeagueForRating(profile.vsRating).color}
                      tierId={getLeagueForRating(profile.vsRating).id}
                    />
                    <div style={{ textAlign: 'left', minWidth: 0 }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 4, flexWrap: 'wrap' }}>
                        <span className="room-player-name">{profile.username}</span>
                        <RankTagPill league={getLeagueForRating(profile.vsRating)} crownId={profile.equippedCrown} compact />
                      </div>
                      <div className="room-player-sub tabular-nums">Kurucu • {profile.vsRating} MMR</div>
                    </div>
                  </div>
                  <span className="font-display" style={{ fontSize: 14, fontWeight: 700, color: '#fde047' }}>
                    VS
                  </span>
                  <div className="room-player-pill guest">
                    <LeagueShieldArt size={24} color={guestLeague.color} tierId={guestLeague.id} />
                    <div style={{ textAlign: 'left', minWidth: 0 }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 4, flexWrap: 'wrap' }}>
                        <span className="room-player-name">{guest.username}</span>
                        {isGuestBot && (
                          <span
                            className="rank-tag-pill"
                            style={{
                              background: 'rgba(245, 158, 11, 0.22)',
                              border: '1px solid rgba(251, 191, 36, 0.7)',
                              color: '#fde68a',
                              fontSize: 9.5,
                              fontWeight: 900,
                              padding: '1px 5px',
                            }}
                            title="Bot Rakip"
                          >
                            BOT
                          </span>
                        )}
                        <RankTagPill league={guestLeague} crownId={guest.equippedCrown} compact />
                      </div>
                      <div className="room-player-sub tabular-nums">{guestLeague.name} • {guest.vsRating} MMR</div>
                    </div>
                  </div>
                </div>
              </>
            ) : (
              <>
                <div className="room-waiting-spinner-row">
                  <UsersDuoIcon size={20} color="#60A5FA" />
                  <span className="font-display" style={{ fontSize: 18, fontWeight: 700, color: 'var(--kc-ink-on-dark, #f8fafc)' }}>
                    Oyuncu Bekleniyor...
                  </span>
                </div>
                <div style={{ fontSize: 11.5, color: '#e0f2fe', fontWeight: 700 }}>
                  {room.isFriend
                    ? 'Oda kodunu paylaş veya arkadaş davet et • %40 Kupa (0 MMR)'
                    : 'Açık odalar listesinde yayınlandı • %50 Kupa (0 MMR)'}
                </div>
              </>
            )}

            <div className="room-meta-chips tabular-nums">
              <span><SwordsArt size={12} /> {tier.targetScore.toLocaleString('tr-TR')} Puan</span>
              <span><TimerClockIcon size={13} color="#FBBF24" /> {tier.durationSeconds}sn</span>
              <span>{hasGuest ? '2/2 Hazır' : '1/2 Oyuncu'}</span>
            </div>
          </div>
        ) : (
          <div className="room-status-card waiting">
            <div className="room-waiting-spinner-row">
              <UsersDuoIcon size={20} color="#60A5FA" />
              <span className="font-display" style={{ fontSize: 17, fontWeight: 700, color: 'var(--kc-ink-on-dark, #f8fafc)' }}>
                Kurucunun Başlatması Bekleniyor...
              </span>
            </div>
            <div className="room-player-pill" style={{ width: '100%', justifyContent: 'center' }}>
              <LeagueShieldArt size={24} color={hostLeague.color} tierId={hostLeague.id} />
              <div style={{ textAlign: 'left' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 5, flexWrap: 'wrap' }}>
                  <span className="room-player-name">{room.hostName}</span>
                  {isHostBot && (
                    <span
                      className="rank-tag-pill"
                      style={{
                        background: 'rgba(245, 158, 11, 0.22)',
                        border: '1px solid rgba(251, 191, 36, 0.7)',
                        color: '#fde68a',
                        fontSize: 9.5,
                        fontWeight: 900,
                        padding: '1px 5px',
                      }}
                      title="Bot Rakip"
                    >
                      BOT
                    </span>
                  )}
                  <RankTagPill league={hostLeague} compact />
                </div>
                <div className="room-player-sub tabular-nums">Oda Kurucusu • {room.hostRating} MMR</div>
              </div>
            </div>
            <div className="room-meta-chips tabular-nums">
              <span><SwordsArt size={12} /> {tier.targetScore.toLocaleString('tr-TR')} Puan</span>
              <span><TimerClockIcon size={13} color="#FBBF24" /> {tier.durationSeconds}sn</span>
              <span>{room.isFriend ? '%40 Kupa • 0 MMR' : '%50 Kupa • 0 MMR'}</span>
            </div>
          </div>
        )}

        {/* Host Controls */}
        {isHost && (
          <>
            {!hasGuest && (
              <div style={{ display: 'flex', gap: 8, width: '100%', alignItems: 'center' }}>
                <button
                  type="button"
                  className="vs-room-code-display tabular-nums"
                  onClick={handleCopyCode}
                  title="Oda kodunu kopyala"
                  style={{ cursor: 'pointer', flex: 1, fontSize: 22, padding: '6px 10px', minHeight: 44 }}
                >
                  {room.code}
                </button>
                <button
                  className="btn-game btn-slate"
                  style={{ minHeight: 44, padding: '8px 14px', fontSize: 12 }}
                  onClick={handleCopyCode}
                >
                  {copied ? <CheckTickIcon size={15} color="#22C55E" /> : <CopyScrollIcon size={15} />}
                  {copied ? 'Kopyalandı' : 'Kopyala'}
                </button>
              </div>
            )}

            <button
              className={`btn-game ${hasGuest ? 'btn-green' : 'btn-slate'}`}
              disabled={!hasGuest}
              style={{
                width: '100%',
                padding: '13px 16px',
                fontSize: hasGuest ? 17 : 14,
                opacity: hasGuest ? 1 : 0.65,
              }}
              onClick={onStartLiveMatch}
            >
              <PlayArrowIcon size={18} color={hasGuest ? '#FEF08A' : '#334e86'} />
              {hasGuest ? 'OYUNU BAŞLAT' : 'OYUNU BAŞLAT (Oyuncu Bekleniyor)'}
            </button>

            {/* Quick Invite Friends */}
            {!hasGuest && (
              <div className="room-friends-invite-box" style={{ width: '100%', borderTopColor: 'rgba(147, 197, 253, 0.35)' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span style={{ fontSize: 11.5, fontWeight: 800, color: '#e0f2fe' }}>
                    Arkadaşlarını Odaya Davet Et
                  </span>
                  <button
                    type="button"
                    className="mini-link-btn"
                    style={{ minHeight: 44, background: '#1d4ed8', borderColor: '#60a5fa', color: '#f8fafc' }}
                    onClick={onOpenFriends}
                  >
                    + Arkadaş Ekle
                  </button>
                </div>

                {profile.friends.length === 0 ? (
                  <div style={{ fontSize: 11.5, color: '#cbd5e1', fontWeight: 700, textAlign: 'left' }}>
                    Arkadaş listesi boş; kodu kopyalayıp paylaşabilir veya arkadaş ekleyebilirsin.
                  </div>
                ) : (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 5, maxHeight: 130, overflowY: 'auto' }}>
                    {profile.friends.map((fr) => {
                      const upperId = fr.id.toUpperCase();
                      const isInMatch = inMatchSet.has(upperId);
                      const isOnline = liveConnected && onlineSet.has(upperId);
                      const invited = invitedFriendIds.includes(fr.id);
                      return (
                        <div key={fr.id} className="room-friend-row" style={{ background: '#172554' }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 7, minWidth: 0 }}>
                            <span
                              className="status-dot"
                              style={{ background: isInMatch ? '#f59e0b' : isOnline ? '#22c55e' : '#64748b' }}
                            />
                            <div style={{ textAlign: 'left', minWidth: 0 }}>
                              <div style={{ fontSize: 12, fontWeight: 800, color: 'var(--kc-ink-on-dark, #f8fafc)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                                {fr.username}
                              </div>
                              <div style={{ fontSize: 11, color: '#cbd5e1', fontWeight: 700 }}>
                                {isInMatch ? 'Maçta' : isOnline ? 'Çevrimiçi' : 'Çevrimdışı'}
                              </div>
                            </div>
                          </div>
                          <button
                            className="btn-game btn-gold"
                            style={{ minHeight: 44, padding: '6px 12px', fontSize: 11.5, borderRadius: 10 }}
                            disabled={!isOnline || isInMatch || invited}
                            onClick={() => onInviteFriend(fr.id)}
                          >
                            <SendInviteIcon size={13} color="#451a03" />
                            {invited ? 'Gönderildi' : 'Davet Et'}
                          </button>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            )}
          </>
        )}

        {/* Footer Minimize + Cancel */}
        <div className="modal-sticky-footer">
          <div style={{ display: 'flex', gap: 8, width: '100%' }}>
            <button className="btn-game btn-slate" style={{ flex: 1, minHeight: 44, fontSize: 12, padding: '9px 10px' }} onClick={onMinimize}>
              <MinimizeWindowIcon size={14} color="#111e42" /> Küçült &amp; Gezin
            </button>
            <button className="btn-game btn-danger" style={{ flex: 1, minHeight: 44, fontSize: 12, padding: '9px 10px' }} onClick={onCancelRoom}>
              <CloseCrossIcon size={14} /> {isHost ? 'Odayı İptal Et' : 'Odadan Ayrıl'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
