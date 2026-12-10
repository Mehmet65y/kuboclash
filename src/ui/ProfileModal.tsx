import React, { useEffect, useState } from 'react';
import { getLeagueForRating } from '../engine/scoring';
import {
  ACHIEVEMENTS,
  COLLECTION_CROWNS,
  getAchievementById,
  getCrownById,
} from '../systems/achievements';
import { copyPlainText } from '../systems/clipboard';
import { PlayerProfile } from '../systems/economy';
import { LiveFriendInfo } from '../systems/multiplayer';
import { getShowcaseThemes } from '../systems/themes';
import { RankTagPill, StudioModalHeader } from './components/StudioUI';
import {
  AwardMedalIcon,
  CheckTickIcon,
  ChevronRightIcon,
  CopyScrollIcon,
  CrownArt,
  LeagueShieldArt,
  LockPadIcon,
  PinBadgeIcon,
  ShieldProtectIcon,
  TrophyArt,
  UserAddIcon,
  UserRemoveIcon,
} from './GameIcons';

export type ProfileTab = 'overview' | 'friends' | 'crowns' | 'achievements';

interface ProfileModalProps {
  profile: PlayerProfile;
  initialTab?: ProfileTab;
  onlinePlayerIds?: string[];
  inMatchPlayerIds?: string[];
  incomingFriendRequests?: LiveFriendInfo[];
  onClose: () => void;
  onSaveUsername: (name: string) => void;
  onEquipCrown: (crownId: string) => void;
  onToggleFeaturedAchievement: (achId: string) => void;
  onAddFriendById: (rawId: string) => void;
  onRemoveFriend: (friendId: string) => void;
  onShowToast?: (msg: string) => void;
}

export const ProfileModal: React.FC<ProfileModalProps> = ({
  profile,
  initialTab = 'overview',
  onlinePlayerIds = [],
  inMatchPlayerIds = [],
  incomingFriendRequests = [],
  onClose,
  onSaveUsername,
  onEquipCrown,
  onToggleFeaturedAchievement,
  onAddFriendById,
  onRemoveFriend,
  onShowToast,
}) => {
  const [tab, setTab] = useState<ProfileTab>(initialTab);
  const [nameDraft, setNameDraft] = useState(profile.username);
  const [friendIdInput, setFriendIdInput] = useState('');
  const [copiedId, setCopiedId] = useState(false);

  useEffect(() => {
    setTab(initialTab);
  }, [initialTab]);

  const league = getLeagueForRating(profile.vsRating);
  const equippedCrown = getCrownById(profile.equippedCrown);
  const showcased = profile.featuredAchievements
    .map((id) => getAchievementById(id))
    .filter((a): a is NonNullable<typeof a> => a !== null);

  const onlineSet = new Set(onlinePlayerIds.map((id) => id.toUpperCase()));
  const inMatchSet = new Set(inMatchPlayerIds.map((id) => id.toUpperCase()));
  const privacyPolicyUrl =
    // @ts-expect-error Vite injects import.meta.env at build time
    (import.meta.env?.VITE_PRIVACY_POLICY_URL as string | undefined) ||
    'https://mehmet65y.github.io/kuboclash/privacy';

  const handleCopyMyId = async () => {
    await copyPlainText(profile.id);
    setCopiedId(true);
    onShowToast?.(`Oyuncu ID kopyalandı: ${profile.id}`);
    window.setTimeout(() => setCopiedId(false), 1800);
  };

  const handleSubmitFriend = () => {
    if (!friendIdInput.trim()) return;
    onAddFriendById(friendIdInput);
    setFriendIdInput('');
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-card profile-sheet" onClick={(e) => e.stopPropagation()}>
        <StudioModalHeader title="Oyuncu Profili" onClose={onClose} />

        {/* Public Player Showcase Header Card */}
        <div className="profile-hero-card">
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <div className="profile-crest-badge">
              <LeagueShieldArt size={44} color={league.color} tierId={league.id} />
            </div>
            <div style={{ textAlign: 'left', flex: 1 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                <span className="font-display" style={{ fontSize: 21, fontWeight: 700 }}>
                  {profile.username}
                </span>
                <RankTagPill league={league} crownId={profile.equippedCrown} />
              </div>
              <div className="tabular-nums" style={{ fontSize: 12.5, fontWeight: 800, color: '#e0f2fe', marginTop: 2 }}>
                {league.name} • {profile.vsRating} MMR
              </div>
              <button type="button" className="player-id-chip tabular-nums" onClick={handleCopyMyId} title="Oyuncu ID'ni kopyala">
                <span>ID: {profile.id}</span>
                {copiedId ? <CheckTickIcon size={13} color="#4ADE80" /> : <CopyScrollIcon size={13} />}
              </button>
              {equippedCrown && (
                <div style={{ fontSize: 11, color: '#fde68a', fontWeight: 700, marginTop: 2 }}>
                  {equippedCrown.name}
                </div>
              )}
            </div>
          </div>

          {/* 3-Slot Showcased Achievement Badges on Profile */}
          <div className="profile-showcase-strip">
            {showcased.length > 0 ? (
              showcased.map((ach) => (
                <span
                  key={ach.id}
                  className="showcase-badge-pill"
                  style={{ borderColor: ach.badgeColor, color: ach.badgeColor }}
                >
                  <AwardMedalIcon size={13} color={ach.badgeColor} /> {ach.badgeShort}
                </span>
              ))
            ) : (
              <span style={{ fontSize: 11.5, color: '#e0f2fe', fontWeight: 700 }}>
                Başarımlar sekmesinden 3 özel rozet seçip burada sergileyebilirsin
              </span>
            )}
          </div>
        </div>

        {/* Profile Sub-Tabs: Profil | Arkadaşlar | Taçlar | Başarımlar */}
        <div className="tab-bar" style={{ width: '100%' }}>
          <button
            className={`tab-btn ${tab === 'overview' ? 'active' : ''}`}
            style={{ fontSize: 11.5, padding: '8px 6px', whiteSpace: 'nowrap' }}
            onClick={() => setTab('overview')}
          >
            Profil
          </button>
          <button
            className={`tab-btn tabular-nums ${tab === 'friends' ? 'active' : ''}`}
            style={{ fontSize: 11.5, padding: '8px 6px', whiteSpace: 'nowrap' }}
            onClick={() => setTab('friends')}
          >
            Arkadaş ({profile.friends.length})
          </button>
          <button
            className={`tab-btn tabular-nums ${tab === 'crowns' ? 'active' : ''}`}
            style={{ fontSize: 11.5, padding: '8px 6px', whiteSpace: 'nowrap' }}
            onClick={() => setTab('crowns')}
          >
            Taç ({profile.unlockedCrowns.length})
          </button>
          <button
            className={`tab-btn tabular-nums ${tab === 'achievements' ? 'active' : ''}`}
            style={{ fontSize: 11.5, padding: '8px 6px', whiteSpace: 'nowrap' }}
            onClick={() => setTab('achievements')}
          >
            Rozet ({profile.unlockedAchievements.length})
          </button>
        </div>

        <div key={tab} className="tab-stage" style={{ width: '100%', display: 'flex', flexDirection: 'column', gap: 10 }}>
        {/* TAB: Friends List & Add Friend by Unique Player ID */}
        {tab === 'friends' && (
          <div style={{ width: '100%', display: 'flex', flexDirection: 'column', gap: 10 }}>
            <div className="modal-stat-box" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8, textAlign: 'left' }}>
              <div>
                <div className="score-label">SENİN OYUNCU ID&apos;N</div>
                <div className="font-display tabular-nums" style={{ fontSize: 19, color: '#1d4ed8', letterSpacing: '0.04em' }}>
                  {profile.id}
                </div>
              </div>
              <button className="btn-game btn-blue" style={{ minHeight: 44, padding: '8px 12px', fontSize: 12 }} onClick={handleCopyMyId}>
                {copiedId ? <CheckTickIcon size={15} color="#4ADE80" /> : <CopyScrollIcon size={15} />}
                {copiedId ? 'Kopyalandı' : 'ID Kopyala'}
              </button>
            </div>

            <div style={{ display: 'flex', gap: 7 }}>
              <input
                className="nick-input"
                style={{ flex: 1, textAlign: 'left', padding: '9px 11px', fontSize: 16 }}
                placeholder="Arkadaş ID Gir (ör. KC-7F4A29)"
                maxLength={14}
                inputMode="text"
                autoComplete="off"
                autoCorrect="off"
                autoCapitalize="characters"
                spellCheck={false}
                enterKeyHint="done"
                value={friendIdInput}
                onFocus={(e) => {
                  const el = e.currentTarget;
                  window.setTimeout(() => el.scrollIntoView({ behavior: 'smooth', block: 'center' }), 180);
                }}
                onChange={(e) => setFriendIdInput(e.target.value.toUpperCase())}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') handleSubmitFriend();
                }}
              />
              <button
                className="btn-game btn-green"
                style={{ minHeight: 44, padding: '9px 13px', fontSize: 13, flexShrink: 0 }}
                onClick={handleSubmitFriend}
              >
                <UserAddIcon size={16} /> Ekle
              </button>
            </div>

            {incomingFriendRequests.length > 0 && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                <div className="score-label" style={{ textAlign: 'left' }}>
                  SENİ EKLEYENLER
                </div>
                {incomingFriendRequests.map((req) => (
                  <div key={req.id} className="friend-row-card">
                    <LeagueShieldArt size={24} color={getLeagueForRating(req.vsRating).color} />
                    <div style={{ flex: 1, textAlign: 'left', minWidth: 0 }}>
                      <div style={{ fontWeight: 800, fontSize: 13 }}>{req.username}</div>
                      <div className="tabular-nums" style={{ fontSize: 11, color: '#334e86', fontWeight: 700 }}>
                        {req.id} • {req.vsRating} MMR
                      </div>
                    </div>
                    <button
                      className="btn-game btn-green"
                      style={{ minHeight: 44, padding: '8px 12px', fontSize: 12, flexShrink: 0 }}
                      onClick={() => onAddFriendById(req.id)}
                    >
                      Geri Ekle
                    </button>
                  </div>
                ))}
              </div>
            )}

            <div style={{ display: 'flex', flexDirection: 'column', gap: 7 }}>
              <div className="score-label tabular-nums" style={{ textAlign: 'left' }}>
                ARKADAŞ LİSTEN ({profile.friends.length})
              </div>
              {profile.friends.length === 0 ? (
                <div className="modal-stat-box" style={{ fontSize: 12, color: 'var(--ink-mid)', fontWeight: 700 }}>
                  Arkadaşlarının ID&apos;sini yukarıya yazıp ekleyebilir, sonra 1v1 VS odalarına tek dokunuşla davet edebilirsin.
                </div>
              ) : (
                profile.friends.map((fr) => {
                  const upper = fr.id.toUpperCase();
                  const isInMatch = inMatchSet.has(upper);
                  const isOnline = onlineSet.has(upper);
                  const frLeague = getLeagueForRating(fr.vsRating);
                  return (
                    <div key={fr.id} className="friend-row-card">
                      <div style={{ position: 'relative' }}>
                        <LeagueShieldArt size={26} color={frLeague.color} />
                        <span
                          className="status-dot"
                          style={{
                            position: 'absolute',
                            right: -2,
                            bottom: -1,
                            border: '2px solid #d2dff4',
                            background: isInMatch ? '#f59e0b' : isOnline ? '#22c55e' : '#64748b',
                          }}
                        />
                      </div>
                      <div style={{ flex: 1, textAlign: 'left', minWidth: 0 }}>
                        <div style={{ fontWeight: 800, fontSize: 13, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                          {fr.username}
                        </div>
                        <div className="tabular-nums" style={{ fontSize: 11, color: '#334e86', fontWeight: 700 }}>
                          {fr.id} • {frLeague.name} ({fr.vsRating} MMR) •{' '}
                          <span style={{ color: isInMatch ? '#b45309' : isOnline ? '#15803d' : '#475569' }}>
                            {isInMatch ? 'Maçta' : isOnline ? 'Çevrimiçi' : 'Çevrimdışı'}
                          </span>
                        </div>
                      </div>
                      <button
                        className="btn-game btn-slate"
                        style={{ minWidth: 44, minHeight: 44, padding: '8px 10px', borderRadius: 10 }}
                        title="Arkadaşlıktan çıkar"
                        aria-label="Arkadaşlıktan çıkar"
                        onClick={() => onRemoveFriend(fr.id)}
                      >
                        <UserRemoveIcon size={16} color="#FB7185" />
                      </button>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        )}

        {/* TAB 1: Overview Stats & Nickname */}
        {tab === 'overview' && (
          <div style={{ width: '100%', display: 'flex', flexDirection: 'column', gap: 12 }}>
            <div className="modal-stats">
              <div className="modal-stat-box">
                <div className="score-label">KLASİK REKOR</div>
                <div className="font-display tabular-nums" style={{ fontSize: 20, marginTop: 3 }}>
                  {profile.bestClassicScore.toLocaleString('tr-TR')}
                </div>
              </div>
              <div className="modal-stat-box">
                <div className="score-label">1v1 VS GALİBİYET</div>
                <div className="font-display tabular-nums" style={{ fontSize: 20, marginTop: 3, color: '#15803d' }}>
                  {profile.vsWins}G / {profile.vsLosses}M
                </div>
              </div>
              <div className="modal-stat-box">
                <div className="score-label">ZİRVE MMR</div>
                <div className="font-display tabular-nums" style={{ fontSize: 20, marginTop: 3, color: '#b45309' }}>
                  {Math.max(profile.peakVsRating || 0, profile.vsRating).toLocaleString('tr-TR')}
                </div>
              </div>
              <div className="modal-stat-box">
                <div className="score-label">AÇILAN TEMA</div>
                <div className="font-display tabular-nums" style={{ fontSize: 20, marginTop: 3, color: '#1d4ed8' }}>
                  {profile.unlockedThemes.length} / {getShowcaseThemes(true).length}
                </div>
              </div>
            </div>

            {/* Past Season Rank Badges on Player Profile */}
            <div style={{ width: '100%', display: 'flex', flexDirection: 'column', gap: 6 }}>
              <div className="score-label tabular-nums" style={{ textAlign: 'left' }}>
                GEÇMİŞ SEZON LİG ROZETLERİ ({profile.pastSeasonBadges.length})
              </div>
              {profile.pastSeasonBadges.length === 0 ? (
                <div className="modal-stat-box" style={{ fontSize: 11.5, color: '#334e86', fontWeight: 700, textAlign: 'left' }}>
                  Her ay sonu VS sezonu sıfırlandığında bitirdiğin ligin kalıcı rozeti burada birikir.
                </div>
              ) : (
                <div className="season-badge-grid">
                  {profile.pastSeasonBadges.map((b) => (
                    <div key={b.seasonId} className="season-badge-card" style={{ borderColor: b.leagueColor }}>
                      <LeagueShieldArt size={26} color={b.leagueColor} />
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

            <div style={{ width: '100%' }}>
              <div className="score-label" style={{ marginBottom: 6 }}>
                OYUNCU ADINI DEĞİŞTİR
              </div>
              <div style={{ display: 'flex', gap: 8 }}>
                <input
                  className="nick-input"
                  style={{ flex: 1, textAlign: 'left', padding: '9px 12px', fontSize: 16 }}
                  maxLength={16}
                  inputMode="text"
                  autoComplete="off"
                  autoCorrect="off"
                  autoCapitalize="words"
                  enterKeyHint="done"
                  value={nameDraft}
                  onFocus={(e) => {
                    const el = e.currentTarget;
                    window.setTimeout(() => el.scrollIntoView({ behavior: 'smooth', block: 'center' }), 180);
                  }}
                  onChange={(e) => setNameDraft(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      const trimmed = nameDraft.trim();
                      if (trimmed.length >= 2) {
                        onSaveUsername(trimmed);
                      } else {
                        onShowToast?.('Oyuncu adı en az 2 karakter olmalıdır.');
                      }
                    }
                  }}
                />
                <button
                  className="btn-game btn-green"
                  style={{ minHeight: 44, padding: '9px 16px', fontSize: 14, flexShrink: 0 }}
                  disabled={nameDraft.trim().length < 2}
                  onClick={() => {
                    const trimmed = nameDraft.trim();
                    if (trimmed.length >= 2) {
                      onSaveUsername(trimmed);
                    } else {
                      onShowToast?.('Oyuncu adı en az 2 karakter olmalıdır.');
                    }
                  }}
                >
                  Kaydet
                </button>
              </div>
            </div>

            <div style={{ width: '100%', display: 'flex', flexDirection: 'column', gap: 6 }}>
              <a
                href={privacyPolicyUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="modal-stat-box"
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: 10,
                  minHeight: 48,
                  padding: '10px 14px',
                  textDecoration: 'none',
                  color: '#1e3a8a',
                  fontWeight: 800,
                  fontSize: 13,
                }}
              >
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8, textAlign: 'left' }}>
                  <ShieldProtectIcon size={18} color="#2563EB" />
                  <span>Gizlilik Politikası &amp; Veri Güvenliği</span>
                </span>
                <ChevronRightIcon size={16} color="#1d4ed8" />
              </a>
              <p
                style={{
                  margin: 0,
                  fontSize: 11.5,
                  color: '#334e86',
                  fontWeight: 700,
                  textAlign: 'left',
                  lineHeight: 1.45,
                }}
              >
                Oyun ilerlemen cihazında saklanır; 1v1 sıralama ve mağaza makbuzları güvenli sunucuda işlenir.
              </p>
            </div>
          </div>
        )}

        {/* TAB 2: Collectible Crowns Showcase */}
        {tab === 'crowns' && (
          <div style={{ width: '100%', display: 'flex', flexDirection: 'column', gap: 8 }}>
            <div style={{ fontSize: 11.5, color: '#334e86', textAlign: 'left', fontWeight: 700 }}>
              Kazandığın taçlardan birini takarak hem profilinde hem sıralamada adının yanında sergileyebilirsin.
            </div>
            <div className="crown-grid">
              {COLLECTION_CROWNS.map((crown) => {
                const owned = profile.unlockedCrowns.includes(crown.id);
                const equipped = profile.equippedCrown === crown.id;
                return (
                  <button
                    key={crown.id}
                    className={`crown-card ${owned ? 'owned' : ''} ${equipped ? 'equipped' : ''}`}
                    disabled={!owned}
                    onClick={() => onEquipCrown(crown.id)}
                  >
                    <span
                      style={{
                        fontSize: 11,
                        fontWeight: 800,
                        textTransform: 'uppercase',
                        color: owned ? '#1e3a8a' : '#334e86',
                        letterSpacing: '0.04em',
                      }}
                    >
                      {crown.rarity}
                    </span>
                    <CrownArt size={34} color={owned ? crown.color : '#64748b'} />
                    <div className="font-display" style={{ fontSize: 13, fontWeight: 700, lineHeight: 1.15 }}>
                      {crown.name}
                    </div>
                    <div style={{ fontSize: 11, color: '#334e86', fontWeight: 700 }}>
                      {crown.requirementLabel}
                    </div>
                    {equipped ? (
                      <span
                        style={{
                          marginTop: 2,
                          padding: '4px 10px',
                          borderRadius: 999,
                          background: '#dcfce7',
                          border: '1.5px solid #22c55e',
                          color: '#15803d',
                          fontSize: 11,
                          fontWeight: 800,
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: 4,
                        }}
                      >
                        <CheckTickIcon size={12} color="#16A34A" /> Takılı
                      </span>
                    ) : owned ? (
                      <span
                        style={{
                          marginTop: 2,
                          padding: '4px 12px',
                          borderRadius: 999,
                          background: '#dbeafe',
                          border: '1.5px solid #3b82f6',
                          color: '#1d4ed8',
                          fontSize: 11,
                          fontWeight: 800,
                          display: 'inline-flex',
                          alignItems: 'center',
                        }}
                      >
                        Seç
                      </span>
                    ) : (
                      <span
                        style={{
                          marginTop: 2,
                          padding: '4px 10px',
                          borderRadius: 999,
                          background: '#e2e8f0',
                          border: '1.5px solid #64748b',
                          color: '#1e3a8a',
                          fontSize: 11,
                          fontWeight: 800,
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: 4,
                        }}
                      >
                        <LockPadIcon size={11} color="#334e86" /> Kilitli
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* TAB 3: Special Achievements + Pin to Profile Showcase */}
        {tab === 'achievements' && (
          <div style={{ width: '100%', display: 'flex', flexDirection: 'column', gap: 8 }}>
            <div className="tabular-nums" style={{ fontSize: 11.5, color: '#334e86', textAlign: 'left', fontWeight: 700 }}>
              Açtığın başarımları <strong>Vitrinde Göster</strong> ile profil kartına sabitleyebilirsin ({profile.featuredAchievements.length}/3).
            </div>

            {ACHIEVEMENTS.map((ach) => {
              const done = profile.unlockedAchievements.includes(ach.id);
              const pinned = profile.featuredAchievements.includes(ach.id);
              const { current, target } = ach.progress(profile);
              const pct = Math.min(100, Math.round((current / target) * 100));

              return (
                <div key={ach.id} className={`ach-row ${done ? 'done' : ''}`} style={{ textAlign: 'left' }}>
                  <div style={{ flex: 1 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 6 }}>
                      <strong className="font-display" style={{ fontSize: 13, fontWeight: 700 }}>{ach.title}</strong>
                      <span className="tabular-nums" style={{ fontSize: 11, fontWeight: 800, color: '#b45309', display: 'inline-flex', alignItems: 'center', gap: 3 }}>
                        +{ach.rewardTrophies} <TrophyArt size={12} />
                        {ach.rewardCrownId && <CrownArt size={13} color="#f59e0b" />}
                      </span>
                    </div>
                    <div style={{ fontSize: 11.5, color: '#334e86', fontWeight: 700, marginTop: 2 }}>{ach.description}</div>
                    <div className="ach-bar-wrap">
                      <div className="ach-bar-fill" style={{ width: `${pct}%` }} />
                    </div>
                  </div>

                  {done ? (
                    <button
                      className={`pin-btn ${pinned ? 'pinned' : ''}`}
                      onClick={() => onToggleFeaturedAchievement(ach.id)}
                      title={pinned ? 'Vitrinden Kaldır' : 'Profilde Göster'}
                    >
                      <PinBadgeIcon size={13} color={pinned ? '#FEF08A' : '#FBBF24'} />
                      <span>{pinned ? 'Vitrinde' : 'Göster'}</span>
                    </button>
                  ) : (
                    <div className="tabular-nums" style={{ fontSize: 11, fontWeight: 800, color: '#1e3a8a', minWidth: 34, textAlign: 'right' }}>
                      {current}/{target}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
        </div>
      </div>
    </div>
  );
};
