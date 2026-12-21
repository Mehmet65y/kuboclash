import React, { useEffect, useState } from 'react';
import { getLeagueForRating } from '../engine/scoring';
import { sound } from '../render/audio';
import {
  ClubRole,
  getClubTotalLines,
  isClubChestReady,
  PRESET_CLUBS,
  syncClubState,
} from '../systems/clubSystem';
import { PlayerProfile } from '../systems/economy';
import { GameButton } from './components/StudioUI';
import {
  AbilityIconArt,
  CheckTickIcon,
  CloseCrossIcon,
  ClubCrestArt,
  CrownTierIcon,
  LeagueShieldArt,
  PlusAddIcon,
  TreasureChestIcon,
  TrophyArt,
  UsersDuoIcon,
} from './GameIcons';

interface ClubModalProps {
  profile: PlayerProfile;
  onClose: () => void;
  onJoinClub: (clubId: string) => void;
  onCreateClub: (name: string) => void;
  onLeaveClub: () => void;
  onClaimChest: () => void;
  onUpdateClub?: (patch: {
    name?: string;
    motto?: string;
    emblemColor?: string;
    minTrophies?: number;
    joinPolicy?: 'open' | 'approval';
  }) => void;
  onKickMember?: (memberId: string) => void;
  onUpdateMemberRole?: (memberId: string, role: Exclude<ClubRole, 'Başkan'>) => void;
  onSendMessage?: (text: string) => void;
  onAddBotTeammate?: () => void;
}

const CLUB_EMBLEM_COLORS = ['#2563EB', '#F59E0B', '#10B981', '#E11D48', '#0EA5E9'] as const;
const CLUB_MIN_TROPHY_OPTIONS = [0, 250, 500, 1000] as const;
const QUICK_CHAT_CHIPS = [
  'Selam takım! 👋',
  'Sandığa az kaldı! 🏆',
  'Harika gidiyoruz 🔥',
  '1v1 gelen var mı? ⚔️',
] as const;

const ROLE_BADGE_STYLE: Record<ClubRole, { bg: string; border: string; color: string }> = {
  Başkan: { bg: 'rgba(250, 204, 21, 0.22)', border: 'rgba(250, 204, 21, 0.65)', color: '#fde047' },
  'Yardımcı Lider': { bg: 'rgba(56, 189, 248, 0.22)', border: 'rgba(56, 189, 248, 0.65)', color: '#7dd3fc' },
  Kıdemli: { bg: 'rgba(52, 211, 153, 0.2)', border: 'rgba(52, 211, 153, 0.58)', color: '#6ee7b7' },
  Üye: { bg: 'rgba(148, 163, 184, 0.16)', border: 'rgba(148, 163, 184, 0.38)', color: '#cbd5e1' },
};

type ClubWithMeta = NonNullable<ReturnType<typeof syncClubState>> & {
  motto?: string;
  emblemColor?: string;
  minTrophies?: number;
  joinPolicy?: 'open' | 'approval';
};

export const ClubModal: React.FC<ClubModalProps> = ({
  profile,
  onClose,
  onJoinClub,
  onCreateClub,
  onLeaveClub,
  onClaimChest,
  onUpdateClub,
  onKickMember,
  onUpdateMemberRole,
  onSendMessage,
  onAddBotTeammate,
}) => {
  const [clubNameInput, setClubNameInput] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [browseTab, setBrowseTab] = useState<'join' | 'create'>('join');
  const [activeTab, setActiveTab] = useState<'overview' | 'members' | 'chat'>('overview');
  const [rankSort, setRankSort] = useState<'lines' | 'mmr'>('lines');
  const [chatInput, setChatInput] = useState('');
  const [confirmLeave, setConfirmLeave] = useState(false);
  const [editingClub, setEditingClub] = useState(false);
  const [editName, setEditName] = useState('');
  const [editMotto, setEditMotto] = useState('');
  const [editColor, setEditColor] = useState<string>(CLUB_EMBLEM_COLORS[0]);
  const [editJoinPolicy, setEditJoinPolicy] = useState<'open' | 'approval'>('open');
  const [editMinTrophies, setEditMinTrophies] = useState<number>(0);
  const club = syncClubState(profile.club, profile);
  const clubMeta = club as ClubWithMeta | null;
  const isLeader = Boolean(club?.members.some((m) => m.isPlayer && m.role === 'Başkan'));

  useEffect(() => {
    if (!confirmLeave) return;
    const id = window.setTimeout(() => setConfirmLeave(false), 4000);
    return () => clearTimeout(id);
  }, [confirmLeave]);

  useEffect(() => {
    setConfirmLeave(false);
    setEditingClub(false);
  }, [club?.id]);
  const totalLines = getClubTotalLines(club);
  const chestReady = isClubChestReady(club);
  const pct = club ? Math.min(100, Math.round((totalLines / club.weeklyTargetLines) * 100)) : 0;
  const normalizedQuery = searchQuery.trim().toLocaleLowerCase('tr-TR');
  const filteredClubs = PRESET_CLUBS.filter(
    (preset) =>
      !normalizedQuery ||
      preset.name.toLocaleLowerCase('tr-TR').includes(normalizedQuery) ||
      preset.code.toLocaleLowerCase('tr-TR').includes(normalizedQuery) ||
      preset.motto.toLocaleLowerCase('tr-TR').includes(normalizedQuery)
  );

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div
        className="modal-card modal-enter vault-modal club-vault-modal"
        onClick={(e) => e.stopPropagation()}
      >
        {/* AAA Dark Sapphire Club Vault Header */}
        <div className="vault-header">
          <div className="vault-title-cluster">
            <div
              className="vault-emblem-badge blue"
              style={
                clubMeta?.emblemColor
                  ? {
                      background: clubMeta.emblemColor,
                      borderColor: clubMeta.emblemColor,
                      boxShadow: `0 4px 14px ${clubMeta.emblemColor}66`,
                    }
                  : undefined
              }
            >
              {club ? (
                <ClubCrestArt size={28} clubId={club.id} />
              ) : (
                <UsersDuoIcon size={24} color="#38BDF8" />
              )}
            </div>
            <div>
              <div className="vault-eyebrow">
                {club ? `KULÜP KODU: ${club.code}` : 'TAKIM & ORTAK SANDIK'}
              </div>
              <h2 className="vault-title font-display">
                {club ? club.name : 'KUBO KULÜBÜ'}
              </h2>
              {clubMeta?.motto && (
                <div style={{ fontSize: 11.5, fontWeight: 700, color: '#cbd5e1', marginTop: 2, lineHeight: 1.3 }}>
                  {clubMeta.motto}
                </div>
              )}
            </div>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexShrink: 0 }}>
            {club && isLeader && (
              <GameButton
                variant={editingClub ? 'slate' : 'gold'}
                style={{ padding: '6px 10px', fontSize: 11.5 }}
                onClick={() => {
                  sound.playClick();
                  if (!editingClub) {
                    setEditName(club.name);
                    setEditMotto(clubMeta?.motto ?? '');
                    setEditColor(clubMeta?.emblemColor ?? CLUB_EMBLEM_COLORS[0]);
                    setEditJoinPolicy(clubMeta?.joinPolicy ?? 'open');
                    setEditMinTrophies(clubMeta?.minTrophies ?? 0);
                    setEditingClub(true);
                  } else {
                    setEditingClub(false);
                  }
                }}
              >
                {editingClub ? 'Vazgeç' : 'Kulübü Düzenle'}
              </GameButton>
            )}
            <button type="button" className="vault-close-btn" onClick={onClose} aria-label="Kapat">
              <CloseCrossIcon size={18} />
            </button>
          </div>
        </div>

        {!club ? (
          <>
            <div className="tab-bar" style={{ width: '100%' }}>
              <button
                type="button"
                className={`tab-btn ${browseTab === 'join' ? 'active' : ''}`}
                onClick={() => {
                  sound.playClick();
                  setBrowseTab('join');
                }}
              >
                Aktif Kulüpler
              </button>
              <button
                type="button"
                className={`tab-btn ${browseTab === 'create' ? 'active' : ''}`}
                onClick={() => {
                  sound.playClick();
                  setBrowseTab('create');
                }}
              >
                Kulüp Kur
              </button>
            </div>

            <div key={browseTab} className="tab-stage" style={{ width: '100%' }}>
            {browseTab === 'join' ? (
              <div className="club-browser-list">
                <div className="club-search-wrap">
                  <UsersDuoIcon size={16} color="#93c5fd" />
                  <input
                    type="search"
                    className="club-search-input"
                    placeholder="Kulüp adı veya kodu ara..."
                    inputMode="search"
                    autoComplete="off"
                    autoCorrect="off"
                    enterKeyHint="search"
                    value={searchQuery}
                    onFocus={(e) => {
                      const el = e.currentTarget;
                      window.setTimeout(() => el.scrollIntoView({ behavior: 'smooth', block: 'center' }), 180);
                    }}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    aria-label="Kulüp ara"
                  />
                </div>
                {filteredClubs.length === 0 ? (
                  <div
                    className="club-browse-card"
                    style={{ justifyContent: 'center', textAlign: 'center', padding: '16px 12px' }}
                  >
                    <span style={{ fontSize: 12.5, fontWeight: 700, color: '#bae6fd' }}>
                      Aramana uygun kulüp bulunamadı. İstersen kendi kulübünü kurabilirsin!
                    </span>
                  </div>
                ) : (
                  filteredClubs.map((preset) => {
                    const startLines = preset.baseMembers.reduce((s, m) => s + m.weeklyLines, 0);
                    const presetPct = Math.min(100, Math.round((startLines / 140) * 100));
                    return (
                      <div key={preset.id} className="club-browse-card">
                        <ClubCrestArt size={42} clubId={preset.id} />
                        <div className="club-browse-info">
                          <div className="font-display" style={{ fontSize: 15, fontWeight: 700, color: '#f8fafc', lineHeight: 1.2 }}>
                            {preset.name}
                          </div>
                          <div style={{ fontSize: 11.5, fontWeight: 700, color: '#cbd5e1' }}>
                            {preset.motto}
                          </div>
                          <div className="club-browse-head-row">
                            <span className="club-member-count-pill tabular-nums">
                              <UsersDuoIcon size={11} color="#93c5fd" /> {preset.baseMembers.length}/20 Üye
                            </span>
                            <span className="club-chest-mini-tag">
                              <TreasureChestIcon size={13} />
                              <span>+120 Kupa &amp; +1 Bomba</span>
                            </span>
                          </div>
                          <div className="club-browse-bar-row">
                            <div className="club-mini-track">
                              <div className="club-mini-fill" style={{ width: `${presetPct}%` }} />
                            </div>
                            <span className="tabular-nums" style={{ fontSize: 11, fontWeight: 800, color: '#fde047', whiteSpace: 'nowrap' }}>
                              {startLines}/140 İlerleme
                            </span>
                          </div>
                        </div>
                        <GameButton
                          variant="gold"
                          style={{ padding: '8px 13px', fontSize: 12.5, flexShrink: 0 }}
                          onClick={() => {
                            sound.playClick();
                            onJoinClub(preset.id);
                          }}
                        >
                          Katıl
                        </GameButton>
                      </div>
                    );
                  })
                )}
              </div>
            ) : (
              <div className="club-create-stage">
                <ClubCrestArt size={58} clubId="custom" />
                <div className="font-display" style={{ fontSize: 16, fontWeight: 700, color: '#f8fafc' }}>
                  Kendi Kulübünü Kur
                </div>
                <p style={{ margin: 0, fontSize: 12, color: '#bae6fd', fontWeight: 700, lineHeight: 1.4 }}>
                  Başkan olarak kulübünü aç; her hafta 140 İlerleme toplayarak +120 Kupa &amp; +1 Bomba sandığını aç! (Oyunlarda temizlediğin her satır/sütun +1 İlerleme verir.)
                </p>
                <div className="club-name-field">
                  <label htmlFor="club-create-name" className="club-name-label">
                    Kulüp Adı (en az 3 karakter)
                  </label>
                  <input
                    id="club-create-name"
                    type="text"
                    className="club-name-input"
                    maxLength={24}
                    placeholder="ör. Kubo Efsaneleri"
                    inputMode="text"
                    autoComplete="off"
                    autoCorrect="off"
                    autoCapitalize="words"
                    enterKeyHint="done"
                    value={clubNameInput}
                    onFocus={(e) => {
                      const el = e.currentTarget;
                      window.setTimeout(() => el.scrollIntoView({ behavior: 'smooth', block: 'center' }), 180);
                    }}
                    onChange={(e) => setClubNameInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' && clubNameInput.trim().length >= 3) {
                        sound.playClick();
                        onCreateClub(clubNameInput);
                        setClubNameInput('');
                      }
                    }}
                  />
                </div>
                <GameButton
                  variant="green"
                  disabled={clubNameInput.trim().length < 3}
                  style={{ width: '100%', padding: '12px 16px', fontSize: 15 }}
                  onClick={() => {
                    sound.playClick();
                    onCreateClub(clubNameInput);
                    setClubNameInput('');
                  }}
                >
                  <PlusAddIcon size={17} /> Kulübü Kur
                </GameButton>
              </div>
            )}
            </div>
          </>
        ) : (
          <>
            {isLeader && editingClub && (
              <div
                style={{
                  width: '100%',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 10,
                  padding: '12px 14px',
                  marginBottom: 10,
                  borderRadius: 14,
                  background: 'rgba(15, 23, 42, 0.72)',
                  border: '1px solid rgba(148, 163, 184, 0.28)',
                  textAlign: 'left',
                }}
              >
                <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                  <label htmlFor="club-edit-name" className="club-name-label">
                    Kulüp Adı (3–24 karakter)
                  </label>
                  <input
                    id="club-edit-name"
                    type="text"
                    className="club-name-input"
                    minLength={3}
                    maxLength={24}
                    value={editName}
                    onChange={(e) => setEditName(e.target.value)}
                  />
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                  <label htmlFor="club-edit-motto" className="club-name-label">
                    Kulüp Sloganı / Açıklama (en fazla 60 karakter)
                  </label>
                  <input
                    id="club-edit-motto"
                    type="text"
                    className="club-name-input"
                    maxLength={60}
                    placeholder="Kulüp sloganı veya kısa açıklama..."
                    value={editMotto}
                    onChange={(e) => setEditMotto(e.target.value)}
                  />
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                  <span className="club-name-label">Arma Rengi</span>
                  <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                    {CLUB_EMBLEM_COLORS.map((color) => {
                      const selected = editColor === color;
                      return (
                        <button
                          key={color}
                          type="button"
                          aria-label={`Arma rengi ${color}`}
                          aria-pressed={selected}
                          onClick={() => {
                            sound.playClick();
                            setEditColor(color);
                          }}
                          style={{
                            width: 28,
                            height: 28,
                            borderRadius: '50%',
                            background: color,
                            border: selected ? '3px solid #ffffff' : '2px solid rgba(255,255,255,0.28)',
                            boxShadow: selected ? `0 0 0 2px ${color}` : 'none',
                            cursor: 'pointer',
                          }}
                        />
                      );
                    })}
                  </div>
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                  <span className="club-name-label">Katılım Türü</span>
                  <div style={{ display: 'flex', gap: 6 }}>
                    {(
                      [
                        { id: 'open', label: 'Herkese Açık' },
                        { id: 'approval', label: 'Onaylı' },
                      ] as const
                    ).map((opt) => {
                      const active = editJoinPolicy === opt.id;
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => {
                            sound.playClick();
                            setEditJoinPolicy(opt.id);
                          }}
                          style={{
                            flex: 1,
                            padding: '6px 10px',
                            borderRadius: 9,
                            border: active ? '1px solid #38bdf8' : '1px solid rgba(148, 163, 184, 0.3)',
                            background: active ? 'rgba(56, 189, 248, 0.22)' : 'rgba(15, 23, 42, 0.5)',
                            color: active ? '#f8fafc' : '#cbd5e1',
                            fontSize: 12,
                            fontWeight: 800,
                            cursor: 'pointer',
                          }}
                        >
                          {opt.label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                  <span className="club-name-label">Min. Kupa</span>
                  <div style={{ display: 'flex', gap: 6 }}>
                    {CLUB_MIN_TROPHY_OPTIONS.map((trophies) => {
                      const active = editMinTrophies === trophies;
                      return (
                        <button
                          key={trophies}
                          type="button"
                          onClick={() => {
                            sound.playClick();
                            setEditMinTrophies(trophies);
                          }}
                          className="tabular-nums"
                          style={{
                            flex: 1,
                            padding: '6px 8px',
                            borderRadius: 9,
                            border: active ? '1px solid #facc15' : '1px solid rgba(148, 163, 184, 0.3)',
                            background: active ? 'rgba(250, 204, 21, 0.2)' : 'rgba(15, 23, 42, 0.5)',
                            color: active ? '#fef08a' : '#cbd5e1',
                            fontSize: 12,
                            fontWeight: 800,
                            cursor: 'pointer',
                          }}
                        >
                          {trophies}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <GameButton
                  variant="green"
                  disabled={editName.trim().length < 3 || editName.trim().length > 24}
                  style={{ width: '100%', padding: '9px 14px', fontSize: 13.5 }}
                  onClick={() => {
                    const trimmedName = editName.trim();
                    if (trimmedName.length < 3 || trimmedName.length > 24) return;
                    sound.playClick();
                    onUpdateClub?.({
                      name: trimmedName,
                      motto: editMotto.trim().slice(0, 60),
                      emblemColor: editColor,
                      minTrophies: editMinTrophies,
                      joinPolicy: editJoinPolicy,
                    });
                    setEditingClub(false);
                  }}
                >
                  Kaydet
                </GameButton>
              </div>
            )}

            {/* Active Club Navigation Tabs: Genel / Üyeler & Sıralama / Sohbet */}
            <div className="tab-bar" style={{ width: '100%', marginBottom: 10 }}>
              <button
                type="button"
                className={`tab-btn ${activeTab === 'overview' ? 'active' : ''}`}
                onClick={() => {
                  sound.playClick();
                  setActiveTab('overview');
                }}
              >
                Genel
              </button>
              <button
                type="button"
                className={`tab-btn ${activeTab === 'members' ? 'active' : ''}`}
                onClick={() => {
                  sound.playClick();
                  setActiveTab('members');
                }}
              >
                Üyeler ({club.members.length})
              </button>
              <button
                type="button"
                className={`tab-btn ${activeTab === 'chat' ? 'active' : ''}`}
                onClick={() => {
                  sound.playClick();
                  setActiveTab('chat');
                }}
              >
                Sohbet ({(club.messages ?? []).length})
              </button>
            </div>

            {activeTab === 'overview' && (
              <>
                {/* Clan Summary Stat Strip */}
                <div
                  style={{
                    width: '100%',
                    display: 'grid',
                    gridTemplateColumns: 'repeat(3, 1fr)',
                    gap: 8,
                    marginBottom: 10,
                  }}
                >
                  <div
                    style={{
                      padding: '8px 10px',
                      borderRadius: 12,
                      background: 'rgba(17, 28, 64, 0.78)',
                      border: '1px solid rgba(96, 165, 250, 0.28)',
                      textAlign: 'center',
                    }}
                  >
                    <div style={{ fontSize: 10.5, fontWeight: 800, color: '#93c5fd' }}>ÜYELER</div>
                    <div className="tabular-nums" style={{ fontSize: 15, fontWeight: 800, color: '#f8fafc' }}>
                      {club.members.length}/20
                    </div>
                  </div>
                  <div
                    style={{
                      padding: '8px 10px',
                      borderRadius: 12,
                      background: 'rgba(17, 28, 64, 0.78)',
                      border: '1px solid rgba(250, 204, 21, 0.32)',
                      textAlign: 'center',
                    }}
                  >
                    <div style={{ fontSize: 10.5, fontWeight: 800, color: '#fde047' }}>HAFTALIK</div>
                    <div className="tabular-nums" style={{ fontSize: 15, fontWeight: 800, color: '#fef08a' }}>
                      {totalLines}/{club.weeklyTargetLines}
                    </div>
                  </div>
                  <div
                    style={{
                      padding: '8px 10px',
                      borderRadius: 12,
                      background: 'rgba(17, 28, 64, 0.78)',
                      border: '1px solid rgba(52, 211, 153, 0.3)',
                      textAlign: 'center',
                    }}
                  >
                    <div style={{ fontSize: 10.5, fontWeight: 800, color: '#6ee7b7' }}>ORT. MMR</div>
                    <div className="tabular-nums" style={{ fontSize: 15, fontWeight: 800, color: '#f8fafc' }}>
                      {Math.round(
                        club.members.reduce((s, m) => s + m.vsRating, 0) / Math.max(1, club.members.length)
                      )}
                    </div>
                  </div>
                </div>

                {/* 3D Shared Team Chest Vault Stage */}
                <div className={`club-chest-vault ${chestReady ? 'ready' : ''}`}>
                  <div className="club-chest-top">
                    <div className="club-chest-icon-stage">
                      <TreasureChestIcon size={40} opened={club.chestClaimed} />
                    </div>
                    <div style={{ flex: 1, minWidth: 0, textAlign: 'left' }}>
                      <div className="font-display" style={{ fontSize: 15.5, fontWeight: 700, color: '#fef08a' }}>
                        Haftalık Ortak Sandık
                      </div>
                      <div className="club-chest-rewards-row">
                        <span className="club-reward-pill">
                          +{club.rewardTrophies} <TrophyArt size={12} />
                        </span>
                        <span className="club-reward-pill ability">
                          <AbilityIconArt type={club.rewardAbility} size={13} />
                          {club.rewardAbilityLabel}
                        </span>
                      </div>
                    </div>
                    {club.chestClaimed ? (
                      <span className="daily-claimed-pill">
                        <CheckTickIcon size={13} color="#15803d" /> Alındı
                      </span>
                    ) : (
                      <GameButton
                        variant={chestReady ? 'green' : 'gold'}
                        disabled={!chestReady}
                        style={{ padding: '8px 13px', fontSize: 12.5, flexShrink: 0 }}
                        onClick={() => {
                          sound.playClick();
                          onClaimChest();
                        }}
                      >
                        {chestReady ? 'Sandığı Aç' : `${pct}%`}
                      </GameButton>
                    )}
                  </div>

                  <div className="pass-xp-bar-labels" style={{ marginTop: 8 }}>
                    <span>HAFTALIK SANDIK İLERLEMESİ</span>
                    <span className="tabular-nums" style={{ color: '#fde047' }}>
                      {Math.min(club.weeklyTargetLines, totalLines)} / {club.weeklyTargetLines} İlerleme
                    </span>
                  </div>
                  <div className="pass-xp-tube" style={{ marginTop: 4 }}>
                    <div className="pass-xp-tube-fill" style={{ width: `${Math.max(4, pct)}%` }} />
                  </div>
                  <div style={{ marginTop: 6, fontSize: 11.5, fontWeight: 700, color: '#fde68a', textAlign: 'left', lineHeight: 1.38 }}>
                    Her temizlenen satır/sütun klan sandığına +1 İlerleme ekler!
                  </div>
                </div>

                {/* Top-3 In-Clan Podium Preview */}
                <div className="club-roster-head" style={{ marginTop: 10 }}>
                  <span>KLAN LİDERLİK PODYUMU</span>
                  <button
                    type="button"
                    onClick={() => {
                      sound.playClick();
                      setActiveTab('members');
                    }}
                    style={{
                      background: 'none',
                      border: 'none',
                      color: '#7dd3fc',
                      fontSize: 11.5,
                      fontWeight: 800,
                      cursor: 'pointer',
                      padding: 0,
                    }}
                  >
                    Tümünü Gör →
                  </button>
                </div>
                <div style={{ width: '100%', display: 'flex', flexDirection: 'column', gap: 6 }}>
                  {[...club.members]
                    .sort((a, b) => b.weeklyLines - a.weeklyLines || b.vsRating - a.vsRating)
                    .slice(0, 3)
                    .map((m, idx) => {
                      const medalColor = idx === 0 ? '#fde047' : idx === 1 ? '#e2e8f0' : '#fb923c';
                      const rStyle = ROLE_BADGE_STYLE[m.role] ?? ROLE_BADGE_STYLE['Üye'];
                      return (
                        <div key={m.id} className={`club-member-card ${m.isPlayer ? 'self' : ''}`}>
                          <span className="club-member-rank tabular-nums" style={{ color: medalColor, fontWeight: 900 }}>
                            #{idx + 1}
                          </span>
                          <div className="club-member-info">
                            <div className="club-member-name-line">
                              <span className="font-display">{m.username}</span>
                              {m.isPlayer && <span className="club-you-tag">SEN</span>}
                              <span
                                style={{
                                  fontSize: 10,
                                  fontWeight: 800,
                                  padding: '2px 6px',
                                  borderRadius: 999,
                                  background: rStyle.bg,
                                  border: `1px solid ${rStyle.border}`,
                                  color: rStyle.color,
                                }}
                              >
                                {m.role}
                              </span>
                            </div>
                          </div>
                          <span className="club-member-lines tabular-nums">{m.weeklyLines} Satır</span>
                        </div>
                      );
                    })}
                </div>

                {isLeader && onAddBotTeammate && club.members.length < 5 && (
                  <div
                    style={{
                      marginTop: 8,
                      padding: '10px 12px',
                      borderRadius: 12,
                      background: 'rgba(56, 189, 248, 0.12)',
                      border: '1px solid rgba(56, 189, 248, 0.3)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: 10,
                    }}
                  >
                    <span style={{ fontSize: 11.5, fontWeight: 700, color: '#bae6fd', textAlign: 'left' }}>
                      Klan kodun <strong>{club.code}</strong>. İstersen antrenman botu ekleyip rol ve sıralama deneyebilirsin.
                    </span>
                    <GameButton
                      variant="gold"
                      style={{ padding: '7px 11px', fontSize: 11.5, flexShrink: 0 }}
                      onClick={() => {
                        sound.playClick();
                        onAddBotTeammate();
                      }}
                    >
                      + Bot Ekle
                    </GameButton>
                  </div>
                )}
              </>
            )}

            {activeTab === 'members' && (
              <>
                <div
                  style={{
                    width: '100%',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: 8,
                    marginBottom: 8,
                  }}
                >
                  <span style={{ fontSize: 11.5, fontWeight: 800, color: '#93c5fd' }}>
                    KLAN İÇİ SIRALAMA ({club.members.length}/20)
                  </span>
                  <div style={{ display: 'flex', gap: 6 }}>
                    {(
                      [
                        { id: 'lines', label: 'Haftalık Katkı' },
                        { id: 'mmr', label: 'Lig / MMR' },
                      ] as const
                    ).map((opt) => {
                      const active = rankSort === opt.id;
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => {
                            sound.playClick();
                            setRankSort(opt.id);
                          }}
                          style={{
                            padding: '5px 9px',
                            borderRadius: 8,
                            border: active ? '1px solid #fde047' : '1px solid rgba(148,163,184,0.3)',
                            background: active ? 'rgba(250,204,21,0.2)' : 'rgba(15,23,42,0.55)',
                            color: active ? '#fef08a' : '#cbd5e1',
                            fontSize: 11,
                            fontWeight: 800,
                            cursor: 'pointer',
                          }}
                        >
                          {opt.label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="club-roster-scroll" style={{ maxHeight: 320 }}>
                  {[...club.members]
                    .sort((a, b) =>
                      rankSort === 'lines'
                        ? b.weeklyLines - a.weeklyLines || b.vsRating - a.vsRating
                        : b.vsRating - a.vsRating || b.weeklyLines - a.weeklyLines
                    )
                    .map((m, idx) => {
                      const mLeague = getLeagueForRating(m.vsRating);
                      const rStyle = ROLE_BADGE_STYLE[m.role] ?? ROLE_BADGE_STYLE['Üye'];
                      const medalColor = idx === 0 ? '#fde047' : idx === 1 ? '#e2e8f0' : idx === 2 ? '#fb923c' : '#94a3b8';
                      return (
                        <div
                          key={m.id}
                          className={`club-member-card ${m.isPlayer ? 'self' : ''}`}
                          style={{ flexWrap: 'wrap', gap: 8 }}
                        >
                          <span className="club-member-rank tabular-nums" style={{ color: medalColor, fontWeight: 900 }}>
                            #{idx + 1}
                          </span>
                          <LeagueShieldArt size={24} color={mLeague.color} tierId={mLeague.id} />
                          <div className="club-member-info">
                            <div className="club-member-name-line" style={{ flexWrap: 'wrap', gap: 5 }}>
                              <span className="font-display">{m.username}</span>
                              {m.role === 'Başkan' && <CrownTierIcon size={13} color="#FACC15" />}
                              {m.isPlayer && <span className="club-you-tag">SEN</span>}
                              {(m.isBot || m.id.startsWith('BOT-')) && (
                                <span
                                  style={{
                                    fontSize: 9.5,
                                    fontWeight: 800,
                                    padding: '1px 5px',
                                    borderRadius: 6,
                                    background: 'rgba(245, 158, 11, 0.2)',
                                    border: '1px solid rgba(251, 191, 36, 0.55)',
                                    color: '#fde68a',
                                  }}
                                >
                                  BOT
                                </span>
                              )}
                              <span
                                style={{
                                  fontSize: 10,
                                  fontWeight: 800,
                                  padding: '2px 6px',
                                  borderRadius: 999,
                                  background: rStyle.bg,
                                  border: `1px solid ${rStyle.border}`,
                                  color: rStyle.color,
                                }}
                              >
                                {m.role}
                              </span>
                            </div>
                            <div className="club-member-sub tabular-nums">
                              {mLeague.name} • {m.vsRating} MMR
                            </div>
                          </div>
                          <span className="club-member-lines tabular-nums">
                            {rankSort === 'lines' ? `${m.weeklyLines} Satır` : `${m.vsRating} MMR`}
                          </span>

                          {isLeader && !m.isPlayer && m.role !== 'Başkan' && (
                            <div
                              style={{
                                width: '100%',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'flex-end',
                                gap: 6,
                                paddingTop: 4,
                                borderTop: '1px solid rgba(148, 163, 184, 0.16)',
                              }}
                            >
                              {onUpdateMemberRole && (
                                <select
                                  aria-label={`${m.username} rolü`}
                                  value={m.role}
                                  onChange={(e) => {
                                    sound.playClick();
                                    onUpdateMemberRole(
                                      m.id,
                                      e.target.value as Exclude<ClubRole, 'Başkan'>
                                    );
                                  }}
                                  style={{
                                    padding: '4px 8px',
                                    borderRadius: 8,
                                    background: '#111c40',
                                    border: '1px solid rgba(96, 165, 250, 0.45)',
                                    color: '#f8fafc',
                                    fontSize: 11,
                                    fontWeight: 800,
                                    cursor: 'pointer',
                                  }}
                                >
                                  <option value="Yardımcı Lider">Yardımcı Lider</option>
                                  <option value="Kıdemli">Kıdemli</option>
                                  <option value="Üye">Üye</option>
                                </select>
                              )}
                              {onKickMember && (
                                <button
                                  type="button"
                                  aria-label={`${m.username} adlı üyeyi at`}
                                  onClick={() => {
                                    sound.playClick();
                                    onKickMember(m.id);
                                  }}
                                  style={{
                                    padding: '4px 10px',
                                    borderRadius: 8,
                                    border: '1px solid rgba(248, 113, 113, 0.55)',
                                    background: 'rgba(220, 38, 38, 0.85)',
                                    color: '#ffffff',
                                    fontSize: 11,
                                    fontWeight: 800,
                                    cursor: 'pointer',
                                  }}
                                >
                                  At
                                </button>
                              )}
                            </div>
                          )}
                        </div>
                      );
                    })}
                </div>
              </>
            )}

            {activeTab === 'chat' && (
              <div style={{ width: '100%', display: 'flex', flexDirection: 'column', gap: 10 }}>
                <div
                  style={{
                    width: '100%',
                    height: 240,
                    overflowY: 'auto',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 8,
                    padding: '10px',
                    borderRadius: 14,
                    background: 'rgba(11, 20, 50, 0.72)',
                    border: '1px solid rgba(96, 165, 250, 0.25)',
                  }}
                >
                  {(club.messages ?? []).length === 0 ? (
                    <div style={{ margin: 'auto', fontSize: 12.5, color: '#93c5fd', fontWeight: 700 }}>
                      Henüz mesaj yok — ilk selamı sen gönder!
                    </div>
                  ) : (
                    (club.messages ?? []).map((msg) => {
                      const timeStr = new Date(msg.createdAt).toLocaleTimeString('tr-TR', {
                        hour: '2-digit',
                        minute: '2-digit',
                      });
                      if (msg.isSystem) {
                        return (
                          <div
                            key={msg.id}
                            style={{
                              alignSelf: 'center',
                              padding: '4px 10px',
                              borderRadius: 999,
                              background: 'rgba(250, 204, 21, 0.14)',
                              border: '1px solid rgba(250, 204, 21, 0.35)',
                              color: '#fde68a',
                              fontSize: 11,
                              fontWeight: 700,
                              textAlign: 'center',
                            }}
                          >
                            {msg.text}
                          </div>
                        );
                      }
                      const isMe = Boolean(msg.isSelf) || msg.senderId === profile.id;
                      return (
                        <div
                          key={msg.id}
                          style={{
                            alignSelf: isMe ? 'flex-end' : 'flex-start',
                            maxWidth: '84%',
                            padding: '8px 11px',
                            borderRadius: isMe ? '14px 14px 4px 14px' : '14px 14px 14px 4px',
                            background: isMe
                              ? 'linear-gradient(135deg, #2563eb 0%, #1d4ed8 100%)'
                              : 'rgba(30, 48, 96, 0.92)',
                            border: isMe
                              ? '1px solid rgba(147, 197, 253, 0.5)'
                              : '1px solid rgba(148, 163, 184, 0.28)',
                            textAlign: 'left',
                          }}
                        >
                          <div
                            style={{
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'space-between',
                              gap: 8,
                              marginBottom: 3,
                            }}
                          >
                            <span style={{ fontSize: 11, fontWeight: 800, color: isMe ? '#fde047' : '#7dd3fc' }}>
                              {msg.senderName}
                              {msg.senderRole ? ` • ${msg.senderRole}` : ''}
                            </span>
                            <span className="tabular-nums" style={{ fontSize: 10, color: 'rgba(226,232,240,0.7)' }}>
                              {timeStr}
                            </span>
                          </div>
                          <div style={{ fontSize: 12.5, fontWeight: 700, color: '#f8fafc', lineHeight: 1.35, wordBreak: 'break-word' }}>
                            {msg.text}
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>

                {/* Quick Chat Chips */}
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                  {QUICK_CHAT_CHIPS.map((chip) => (
                    <button
                      key={chip}
                      type="button"
                      onClick={() => {
                        sound.playClick();
                        onSendMessage?.(chip);
                      }}
                      style={{
                        padding: '5px 9px',
                        borderRadius: 999,
                        background: 'rgba(37, 99, 235, 0.22)',
                        border: '1px solid rgba(96, 165, 250, 0.42)',
                        color: '#e0f2fe',
                        fontSize: 11,
                        fontWeight: 800,
                        cursor: 'pointer',
                      }}
                    >
                      {chip}
                    </button>
                  ))}
                </div>

                {/* Chat Composer */}
                <div style={{ display: 'flex', gap: 8, width: '100%' }}>
                  <input
                    type="text"
                    className="club-name-input"
                    maxLength={160}
                    placeholder="Klana mesaj yaz..."
                    value={chatInput}
                    onChange={(e) => setChatInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' && chatInput.trim().length > 0) {
                        sound.playClick();
                        onSendMessage?.(chatInput);
                        setChatInput('');
                      }
                    }}
                    style={{ flex: 1 }}
                  />
                  <GameButton
                    variant="gold"
                    disabled={chatInput.trim().length === 0}
                    style={{ padding: '8px 14px', fontSize: 12.5, flexShrink: 0 }}
                    onClick={() => {
                      if (!chatInput.trim()) return;
                      sound.playClick();
                      onSendMessage?.(chatInput);
                      setChatInput('');
                    }}
                  >
                    Gönder
                  </GameButton>
                </div>
              </div>
            )}

            <div className="club-footer-row">
              <span style={{ fontSize: 11.5, fontWeight: 800, color: '#cbd5e1' }}>
                Her temizlenen satır/sütun +1 İlerleme!
              </span>
              <GameButton
                variant="danger"
                style={{ padding: '7px 13px', fontSize: 12 }}
                onClick={() => {
                  sound.playClick();
                  if (!confirmLeave) {
                    setConfirmLeave(true);
                    return;
                  }
                  setConfirmLeave(false);
                  onLeaveClub();
                }}
              >
                {confirmLeave ? 'Emin misin? Tekrar dokun' : 'Kulüpten Ayrıl'}
              </GameButton>
            </div>
          </>
        )}
      </div>
    </div>
  );
};
