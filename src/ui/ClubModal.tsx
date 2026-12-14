import React, { useEffect, useState } from 'react';
import { getLeagueForRating } from '../engine/scoring';
import { sound } from '../render/audio';
import {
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
}

const CLUB_EMBLEM_COLORS = ['#2563EB', '#F59E0B', '#10B981', '#E11D48', '#8B5CF6'] as const;
const CLUB_MIN_TROPHY_OPTIONS = [0, 250, 500, 1000] as const;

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
}) => {
  const [clubNameInput, setClubNameInput] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [browseTab, setBrowseTab] = useState<'join' | 'create'>('join');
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
                Nasıl katkı verilir? Klasik, 1v1 VS veya Macera oynarken temizlediğin her satır/sütun kulüp sandığına +1 İlerleme ekler!
              </div>
            </div>

            {/* Club Roster */}
            <div className="club-roster-head">
              <span className="tabular-nums">ÜYELER ({club.members.length}/20)</span>
              <span>HAFTALIK KATKI</span>
            </div>
            <div className="club-roster-scroll">
              {[...club.members]
                .sort((a, b) => b.weeklyLines - a.weeklyLines)
                .map((m, idx) => {
                  const mLeague = getLeagueForRating(m.vsRating);
                  return (
                    <div
                      key={m.id}
                      className={`club-member-card ${m.isPlayer ? 'self' : ''}`}
                    >
                      <span className="club-member-rank tabular-nums">#{idx + 1}</span>
                      <LeagueShieldArt size={24} color={mLeague.color} tierId={mLeague.id} />
                      <div className="club-member-info">
                        <div className="club-member-name-line">
                          <span className="font-display">{m.username}</span>
                          {m.role === 'Başkan' && (
                            <CrownTierIcon size={13} color="#FACC15" />
                          )}
                          {m.isPlayer && <span className="club-you-tag">SEN</span>}
                        </div>
                        <div className="club-member-sub">
                          {m.role} • {mLeague.name}
                        </div>
                      </div>
                      <span className="club-member-lines tabular-nums">
                        {m.weeklyLines} İlerleme
                      </span>
                      {isLeader && onKickMember && !m.isPlayer && (
                        <button
                          type="button"
                          aria-label={`${m.username} adlı üyeyi at`}
                          onClick={() => {
                            sound.playClick();
                            onKickMember(m.id);
                          }}
                          style={{
                            padding: '4px 9px',
                            borderRadius: 8,
                            border: '1px solid rgba(248, 113, 113, 0.55)',
                            background: 'rgba(220, 38, 38, 0.85)',
                            color: '#ffffff',
                            fontSize: 11,
                            fontWeight: 800,
                            cursor: 'pointer',
                            flexShrink: 0,
                          }}
                        >
                          At
                        </button>
                      )}
                    </div>
                  );
                })}
            </div>

            {club.members.length === 1 && (
              <div
                style={{
                  marginTop: 6,
                  padding: '9px 11px',
                  borderRadius: 10,
                  background: 'rgba(56, 189, 248, 0.12)',
                  border: '1px solid rgba(56, 189, 248, 0.3)',
                  fontSize: 11.5,
                  fontWeight: 700,
                  color: '#bae6fd',
                  textAlign: 'center',
                  lineHeight: 1.4,
                }}
              >
                Kulübün hazır! Kulüp kodunu (<strong>{club.code}</strong>) arkadaşlarınla paylaşarak takımını büyüt.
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
