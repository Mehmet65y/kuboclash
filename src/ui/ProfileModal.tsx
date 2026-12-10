import React, { useEffect, useMemo, useState } from 'react';
import { getLeagueForRating } from '../engine/scoring';
import {
  ACHIEVEMENTS,
  AchievementDifficulty,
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
  GemStone3D,
  LeagueShieldArt,
  LockPadIcon,
  PinBadgeIcon,
  ShieldProtectIcon,
  TrophyArt,
  UserAddIcon,
  UserRemoveIcon,
} from './GameIcons';

export type ProfileTab = 'overview' | 'friends' | 'crowns' | 'achievements';

type AchievementFilter = 'all' | 'hard' | 'done';

const HARD_DIFFICULTIES = new Set<AchievementDifficulty>(['Zor', 'Usta', 'Efsane']);

const RARITY_CLASS_MAP: Record<string, string> = {
  Nadir: 'rarity-nadir',
  Destansı: 'rarity-destansi',
  Efsanevi: 'rarity-efsanevi',
  Mitik: 'rarity-mitik',
};

const DIFFICULTY_CLASS_MAP: Record<AchievementDifficulty, string> = {
  Normal: 'diff-normal',
  Zor: 'diff-zor',
  Usta: 'diff-usta',
  Efsane: 'diff-efsane',
};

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
  const [achFilter, setAchFilter] = useState<AchievementFilter>('all');
  const [nameDraft, setNameDraft] = useState(profile.username);
  const [friendIdInput, setFriendIdInput] = useState('');
  const [copiedId, setCopiedId] = useState(false);

  useEffect(() => {
    setTab(initialTab);
  }, [initialTab]);

  useEffect(() => {
    setNameDraft(profile.username);
  }, [profile.username]);

  const league = getLeagueForRating(profile.vsRating);
  const equippedCrown = getCrownById(profile.equippedCrown);
  const showcased = profile.featuredAchievements
    .map((id) => getAchievementById(id))
    .filter((a): a is NonNullable<typeof a> => a !== null)
    .slice(0, 3);

  const onlineSet = new Set(onlinePlayerIds.map((id) => id.toUpperCase()));
  const inMatchSet = new Set(inMatchPlayerIds.map((id) => id.toUpperCase()));
  const privacyPolicyUrl =
    // @ts-expect-error Vite injects import.meta.env at build time
    (import.meta.env?.VITE_PRIVACY_POLICY_URL as string | undefined) ||
    'https://mehmet65y.github.io/kuboclash/privacy';

  const totalVsGames = profile.vsWins + profile.vsLosses;
  const vsWinRate = totalVsGames > 0 ? Math.round((profile.vsWins / totalVsGames) * 100) : 0;

  const filteredAchievements = useMemo(() => {
    return ACHIEVEMENTS.filter((ach) => {
      if (achFilter === 'hard') return HARD_DIFFICULTIES.has(ach.difficulty);
      if (achFilter === 'done') return profile.unlockedAchievements.includes(ach.id);
      return true;
    });
  }, [achFilter, profile.unlockedAchievements]);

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

  const handleSaveName = () => {
    const trimmed = nameDraft.trim();
    if (trimmed.length >= 2) {
      onSaveUsername(trimmed);
    } else {
      onShowToast?.('Oyuncu adı en az 2 karakter olmalıdır.');
    }
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-card profile-sheet" onClick={(e) => e.stopPropagation()}>
        <StudioModalHeader title="Oyuncu Profili" onClose={onClose} />

        {/* Hero Showcase Header */}
        <div className="profile-hero-card">
          <div className="profile-hero-top">
            <div className="profile-crest-badge">
              <LeagueShieldArt size={46} color={league.color} tierId={league.id} />
            </div>
            <div className="profile-hero-identity">
              <div className="profile-hero-name-row">
                <span className="font-display profile-hero-username">{profile.username}</span>
                <RankTagPill league={league} crownId={profile.equippedCrown} />
              </div>
              <div className="tabular-nums profile-hero-mmr">
                {league.name} • {profile.vsRating.toLocaleString('tr-TR')} MMR
              </div>
              <div className="profile-hero-meta-row">
                <button
                  type="button"
                  className="player-id-chip tabular-nums"
                  onClick={handleCopyMyId}
                  title="Oyuncu ID'ni kopyala"
                >
                  <span>ID: {profile.id}</span>
                  {copiedId ? <CheckTickIcon size={13} color="#4ADE80" /> : <CopyScrollIcon size={13} />}
                </button>
                {equippedCrown && (
                  <span className="profile-equipped-relic-badge" title={equippedCrown.name}>
                    <GemStone3D
                      shape={equippedCrown.gemShape}
                      color={equippedCrown.color}
                      accent={equippedCrown.accent}
                      size={20}
                    />
                    <span>{equippedCrown.name}</span>
                  </span>
                )}
              </div>
            </div>
          </div>

          {/* 3-Slot Vitrin Pedestal */}
          <div className="profile-vitrin-section">
            <div className="profile-vitrin-header tabular-nums">
              <span>Vitrin: {showcased.length}/3</span>
              <span className="profile-vitrin-hint">
                {showcased.length > 0 ? 'Kaldırmak için rozete dokun' : 'Başarımlarından 3 rozet sergile'}
              </span>
            </div>
            <div className="profile-vitrin-grid">
              {[0, 1, 2].map((slotIdx) => {
                const ach = showcased[slotIdx];
                if (!ach) {
                  return (
                    <button
                      key={`empty-${slotIdx}`}
                      type="button"
                      className="profile-vitrin-slot empty"
                      onClick={() => setTab('achievements')}
                      title="Başarımlar sekmesinden rozet ekle"
                    >
                      <span className="vitrin-empty-plus">+</span>
                      <span className="vitrin-empty-label">Vitrine Ekle</span>
                    </button>
                  );
                }

                const rewardCrown = ach.rewardCrownId ? getCrownById(ach.rewardCrownId) : null;
                return (
                  <button
                    key={ach.id}
                    type="button"
                    className="profile-vitrin-slot filled"
                    onClick={() => onToggleFeaturedAchievement(ach.id)}
                    title={`${ach.title} — Vitrinden kaldırmak için dokun`}
                  >
                    <span className={`ach-diff-pill ${DIFFICULTY_CLASS_MAP[ach.difficulty]}`}>
                      {ach.difficulty}
                    </span>
                    <div className="vitrin-slot-art">
                      {rewardCrown ? (
                        <GemStone3D
                          shape={rewardCrown.gemShape}
                          color={rewardCrown.color}
                          accent={rewardCrown.accent}
                          size={28}
                        />
                      ) : (
                        <AwardMedalIcon size={26} color={ach.badgeColor} />
                      )}
                    </div>
                    <span className="vitrin-slot-short">{ach.badgeShort}</span>
                    <span className="vitrin-slot-title">{ach.title}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* 4 Clean Profile Sub-Tabs */}
        <div className="tab-bar profile-tab-bar">
          <button
            type="button"
            className={`tab-btn ${tab === 'overview' ? 'active' : ''}`}
            onClick={() => setTab('overview')}
          >
            Genel
          </button>
          <button
            type="button"
            className={`tab-btn tabular-nums ${tab === 'crowns' ? 'active' : ''}`}
            onClick={() => setTab('crowns')}
          >
            Taşlar &amp; Taçlar ({profile.unlockedCrowns.length})
          </button>
          <button
            type="button"
            className={`tab-btn tabular-nums ${tab === 'achievements' ? 'active' : ''}`}
            onClick={() => setTab('achievements')}
          >
            Başarımlar ({profile.unlockedAchievements.length})
          </button>
          <button
            type="button"
            className={`tab-btn tabular-nums ${tab === 'friends' ? 'active' : ''}`}
            onClick={() => setTab('friends')}
          >
            Arkadaşlar ({profile.friends.length})
          </button>
        </div>

        <div key={tab} className="tab-stage profile-tab-stage">
          {/* TAB 1: Genel (Overview Stats, Season Badges, Username, Privacy) */}
          {tab === 'overview' && (
            <div className="profile-section-stack">
              <div className="modal-stats">
                <div className="modal-stat-box">
                  <div className="score-label">KLASİK REKOR</div>
                  <div className="font-display tabular-nums profile-stat-val">
                    {profile.bestClassicScore.toLocaleString('tr-TR')}
                  </div>
                </div>
                <div className="modal-stat-box">
                  <div className="score-label">HAFTALIK REKOR</div>
                  <div className="font-display tabular-nums profile-stat-val" style={{ color: '#93c5fd' }}>
                    {profile.weeklyBestScore.toLocaleString('tr-TR')}
                  </div>
                </div>
                <div className="modal-stat-box">
                  <div className="score-label">1v1 VS GALİBİYET</div>
                  <div className="font-display tabular-nums profile-stat-val" style={{ color: '#4ade80' }}>
                    {profile.vsWins}G / {profile.vsLosses}M
                  </div>
                  <div className="tabular-nums profile-stat-sub">
                    %{vsWinRate} Kazanma • {profile.vsWinStreak} Seri
                  </div>
                </div>
                <div className="modal-stat-box">
                  <div className="score-label">ZİRVE MMR</div>
                  <div className="font-display tabular-nums profile-stat-val" style={{ color: '#fde047' }}>
                    {Math.max(profile.peakVsRating || 0, profile.vsRating).toLocaleString('tr-TR')}
                  </div>
                </div>
                <div className="modal-stat-box">
                  <div className="score-label">MACERA BÖLÜMLERİ</div>
                  <div className="font-display tabular-nums profile-stat-val" style={{ color: '#c084fc' }}>
                    {profile.completedLevels.length} Bölüm
                  </div>
                </div>
                <div className="modal-stat-box">
                  <div className="score-label">TEMA &amp; BLOK</div>
                  <div className="font-display tabular-nums profile-stat-val" style={{ color: '#38bdf8' }}>
                    {profile.unlockedThemes.length}/{getShowcaseThemes(true).length} Tema
                  </div>
                  <div className="tabular-nums profile-stat-sub">
                    {profile.unlockedBlockSkins.length} Blok Stili
                  </div>
                </div>
              </div>

              {/* Past Season Rank Badges */}
              <div className="profile-subsection">
                <div className="score-label tabular-nums" style={{ textAlign: 'left' }}>
                  GEÇMİŞ SEZON LİG ROZETLERİ ({profile.pastSeasonBadges.length})
                </div>
                {profile.pastSeasonBadges.length === 0 ? (
                  <div className="modal-stat-box profile-empty-note">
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
                        <div className="tabular-nums" style={{ fontSize: 11, fontWeight: 800, color: '#93c5fd' }}>
                          {b.seasonLabel}
                        </div>
                        <div className="tabular-nums" style={{ fontSize: 11, fontWeight: 700, color: '#cbd5e1' }}>
                          {b.finalMmr.toLocaleString('tr-TR')} MMR
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Username Editor */}
              <div className="profile-subsection">
                <div className="score-label" style={{ textAlign: 'left' }}>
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
                      if (e.key === 'Enter') handleSaveName();
                    }}
                  />
                  <button
                    type="button"
                    className="btn-game btn-green"
                    style={{ minHeight: 48, padding: '9px 16px', fontSize: 14, flexShrink: 0 }}
                    disabled={nameDraft.trim().length < 2}
                    onClick={handleSaveName}
                  >
                    Kaydet
                  </button>
                </div>
              </div>

              {/* Privacy Policy */}
              <div className="profile-subsection">
                <a
                  href={privacyPolicyUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="modal-stat-box profile-privacy-link"
                >
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8, textAlign: 'left' }}>
                    <ShieldProtectIcon size={18} color="#60A5FA" />
                    <span>Gizlilik Politikası &amp; Veri Güvenliği</span>
                  </span>
                  <ChevronRightIcon size={16} color="#93c5fd" />
                </a>
                <p className="profile-privacy-caption">
                  Oyun ilerlemen cihazında saklanır; 1v1 sıralama ve mağaza makbuzları güvenli sunucuda işlenir.
                </p>
              </div>
            </div>
          )}

          {/* TAB 2: Taşlar & Taçlar (3D Jewels & Crowns) */}
          {tab === 'crowns' && (
            <div className="profile-section-stack">
              <div className="profile-tab-lead">
                Kazandığın nadir taşları ve taçları takarak profilinde ve sıralamada sergileyebilirsin.
              </div>
              <div className="crown-grid">
                {COLLECTION_CROWNS.map((crown) => {
                  const owned = profile.unlockedCrowns.includes(crown.id);
                  const equipped = profile.equippedCrown === crown.id;
                  const rarityClass = RARITY_CLASS_MAP[crown.rarity] ?? 'rarity-nadir';

                  return (
                    <button
                      key={crown.id}
                      type="button"
                      className={`crown-card ${owned ? 'owned' : ''} ${equipped ? 'equipped' : ''}`}
                      disabled={!owned}
                      onClick={() => onEquipCrown(crown.id)}
                    >
                      <span className={`crown-rarity-pill ${rarityClass}`}>{crown.rarity}</span>
                      <div className="crown-gem-pedestal">
                        <GemStone3D
                          shape={crown.gemShape}
                          color={crown.color}
                          accent={crown.accent}
                          size={46}
                          locked={!owned}
                        />
                      </div>
                      <div className="font-display crown-card-name">{crown.name}</div>
                      <div className="crown-card-req">{crown.requirementLabel}</div>

                      {equipped ? (
                        <span className="crown-action-badge equipped">
                          <CheckTickIcon size={13} color="#4ADE80" /> Takılı
                        </span>
                      ) : owned ? (
                        <span className="crown-action-badge equip">Tak</span>
                      ) : (
                        <span className="crown-action-badge locked">
                          <LockPadIcon size={12} color="#94a3b8" /> Kilitli
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* TAB 3: Başarımlar (Achievements + Filters + Vitrin Pin) */}
          {tab === 'achievements' && (
            <div className="profile-section-stack">
              <div className="tabular-nums profile-tab-lead">
                Açtığın başarımları <strong>Vitrine Ekle</strong> ile profil kartına sabitleyebilirsin (
                {profile.featuredAchievements.length}/3).
              </div>

              <div className="ach-filter-row" role="tablist" aria-label="Başarım filtresi">
                <button
                  type="button"
                  className={`ach-filter-pill ${achFilter === 'all' ? 'active' : ''}`}
                  onClick={() => setAchFilter('all')}
                >
                  Tümü ({ACHIEVEMENTS.length})
                </button>
                <button
                  type="button"
                  className={`ach-filter-pill ${achFilter === 'hard' ? 'active' : ''}`}
                  onClick={() => setAchFilter('hard')}
                >
                  Zor &amp; Efsane
                </button>
                <button
                  type="button"
                  className={`ach-filter-pill ${achFilter === 'done' ? 'active' : ''}`}
                  onClick={() => setAchFilter('done')}
                >
                  Açılanlar ({profile.unlockedAchievements.length})
                </button>
              </div>

              {filteredAchievements.length === 0 ? (
                <div className="modal-stat-box profile-empty-note">
                  Bu filtrede henüz açılmış başarım bulunmuyor.
                </div>
              ) : (
                filteredAchievements.map((ach) => {
                  const done = profile.unlockedAchievements.includes(ach.id);
                  const pinned = profile.featuredAchievements.includes(ach.id);
                  const { current, target } = ach.progress(profile);
                  const pct = Math.min(100, Math.round((current / target) * 100));
                  const rewardCrown = ach.rewardCrownId ? getCrownById(ach.rewardCrownId) : null;

                  return (
                    <div key={ach.id} className={`ach-row ${done ? 'done' : ''}`}>
                      <div className="ach-row-body">
                        <div className="ach-tags-row">
                          <span className={`ach-diff-pill ${DIFFICULTY_CLASS_MAP[ach.difficulty]}`}>
                            {ach.difficulty}
                          </span>
                          <span className="ach-cat-tag">{ach.category}</span>
                          <span className="tabular-nums ach-reward-preview">
                            +{ach.rewardTrophies} <TrophyArt size={13} />
                            {rewardCrown && (
                              <GemStone3D
                                shape={rewardCrown.gemShape}
                                color={rewardCrown.color}
                                accent={rewardCrown.accent}
                                size={16}
                              />
                            )}
                          </span>
                        </div>

                        <strong className="font-display ach-row-title">{ach.title}</strong>
                        <div className="ach-row-desc">{ach.description}</div>

                        <div className="ach-progress-line">
                          <div className="ach-bar-wrap">
                            <div className="ach-bar-fill" style={{ width: `${pct}%` }} />
                          </div>
                          <span className="tabular-nums ach-progress-count">
                            {current.toLocaleString('tr-TR')} / {target.toLocaleString('tr-TR')}
                          </span>
                        </div>
                      </div>

                      {done && (
                        <button
                          type="button"
                          className={`pin-btn ${pinned ? 'pinned' : ''}`}
                          onClick={() => onToggleFeaturedAchievement(ach.id)}
                          title={pinned ? 'Vitrinden Kaldır' : 'Vitrine Ekle'}
                        >
                          <PinBadgeIcon size={14} color={pinned ? '#FEF08A' : '#FBBF24'} />
                          <span>{pinned ? 'Vitrinde' : 'Vitrine Ekle'}</span>
                        </button>
                      )}
                    </div>
                  );
                })
              )}
            </div>
          )}

          {/* TAB 4: Arkadaşlar (Friends List & Add Friend by Unique Player ID) */}
          {tab === 'friends' && (
            <div className="profile-section-stack">
              <div className="modal-stat-box profile-id-banner">
                <div>
                  <div className="score-label">SENİN OYUNCU ID&apos;N</div>
                  <div className="font-display tabular-nums profile-id-value">{profile.id}</div>
                </div>
                <button
                  type="button"
                  className="btn-game btn-blue"
                  style={{ minHeight: 48, padding: '8px 14px', fontSize: 12 }}
                  onClick={handleCopyMyId}
                >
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
                  type="button"
                  className="btn-game btn-green"
                  style={{ minHeight: 48, padding: '9px 14px', fontSize: 13, flexShrink: 0 }}
                  onClick={handleSubmitFriend}
                >
                  <UserAddIcon size={16} /> Ekle
                </button>
              </div>

              {incomingFriendRequests.length > 0 && (
                <div className="profile-subsection">
                  <div className="score-label" style={{ textAlign: 'left' }}>
                    SENİ EKLEYENLER
                  </div>
                  {incomingFriendRequests.map((req) => (
                    <div key={req.id} className="friend-row-card">
                      <LeagueShieldArt size={24} color={getLeagueForRating(req.vsRating).color} />
                      <div style={{ flex: 1, textAlign: 'left', minWidth: 0 }}>
                        <div className="friend-row-name">{req.username}</div>
                        <div className="tabular-nums friend-row-meta">
                          {req.id} • {req.vsRating} MMR
                        </div>
                      </div>
                      <button
                        type="button"
                        className="btn-game btn-green"
                        style={{ minHeight: 48, padding: '8px 12px', fontSize: 12, flexShrink: 0 }}
                        onClick={() => onAddFriendById(req.id)}
                      >
                        Geri Ekle
                      </button>
                    </div>
                  ))}
                </div>
              )}

              <div className="profile-subsection">
                <div className="score-label tabular-nums" style={{ textAlign: 'left' }}>
                  ARKADAŞ LİSTEN ({profile.friends.length})
                </div>
                {profile.friends.length === 0 ? (
                  <div className="modal-stat-box profile-empty-note">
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
                              border: '2px solid #0b1638',
                              background: isInMatch ? '#f59e0b' : isOnline ? '#22c55e' : '#64748b',
                            }}
                          />
                        </div>
                        <div style={{ flex: 1, textAlign: 'left', minWidth: 0 }}>
                          <div className="friend-row-name">{fr.username}</div>
                          <div className="tabular-nums friend-row-meta">
                            {fr.id} • {frLeague.name} ({fr.vsRating} MMR) •{' '}
                            <span style={{ color: isInMatch ? '#fbbf24' : isOnline ? '#4ade80' : '#94a3b8' }}>
                              {isInMatch ? 'Maçta' : isOnline ? 'Çevrimiçi' : 'Çevrimdışı'}
                            </span>
                          </div>
                        </div>
                        <button
                          type="button"
                          className="btn-game btn-slate"
                          style={{ minWidth: 48, minHeight: 48, padding: '8px 10px', borderRadius: 12 }}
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
        </div>
      </div>
    </div>
  );
};
