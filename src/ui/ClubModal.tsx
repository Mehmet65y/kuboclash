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
}

export const ClubModal: React.FC<ClubModalProps> = ({
  profile,
  onClose,
  onJoinClub,
  onCreateClub,
  onLeaveClub,
  onClaimChest,
}) => {
  const [clubNameInput, setClubNameInput] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [browseTab, setBrowseTab] = useState<'join' | 'create'>('join');
  const [confirmLeave, setConfirmLeave] = useState(false);
  const club = syncClubState(profile.club, profile);

  useEffect(() => {
    if (!confirmLeave) return;
    const id = window.setTimeout(() => setConfirmLeave(false), 4000);
    return () => clearTimeout(id);
  }, [confirmLeave]);

  useEffect(() => {
    setConfirmLeave(false);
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
            <div className="vault-emblem-badge blue">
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
            </div>
          </div>
          <button type="button" className="vault-close-btn" onClick={onClose} aria-label="Kapat">
            <CloseCrossIcon size={18} />
          </button>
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
                    </div>
                  );
                })}
            </div>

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
