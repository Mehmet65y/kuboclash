import React, { useEffect, useState } from 'react';
import { AbilityType } from '../engine/types';
import { sound } from '../render/audio';
import { PlayerProfile } from '../systems/economy';
import {
  formatRemainingBuff,
  getActivePotionBuffs,
  getPotionCount,
  POTION_CATALOG,
  PotionId,
  PotionRarity,
} from '../systems/potions';
import {
  AbilityIconArt,
  Backpack3DIcon,
  CloseCrossIcon,
  PotionFlask3D,
  ShopBagGameIcon,
  SparkleMagicIcon,
} from './GameIcons';

interface InventoryModalProps {
  profile: PlayerProfile;
  onActivatePotion: (potionId: PotionId) => void;
  onOpenShop?: () => void;
  onClose: () => void;
}

const RARITY_LABELS: Record<PotionRarity, string> = {
  rare: 'NADİR',
  epic: 'DESTANSI',
  legendary: 'EFSANEVİ',
};

const ABILITY_STRIP_ITEMS: readonly { id: AbilityType; label: string }[] = [
  { id: 'rotate', label: 'Döndür' },
  { id: 'hold', label: 'Yedek' },
  { id: 'reroll', label: 'Yenile' },
  { id: 'bomb', label: 'Bomba' },
];

export const InventoryModal: React.FC<InventoryModalProps> = ({
  profile,
  onActivatePotion,
  onOpenShop,
  onClose,
}) => {
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    const interval = window.setInterval(() => {
      setNow(Date.now());
    }, 1000);
    return () => window.clearInterval(interval);
  }, []);

  const activeBuffs = getActivePotionBuffs(profile, now);

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div
        className="modal-card modal-enter vault-modal inventory-modal"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="vault-header" style={{ width: '100%' }}>
          <div className="vault-title-cluster">
            <div className="vault-emblem-badge">
              <Backpack3DIcon size={24} />
            </div>
            <div>
              <div className="vault-eyebrow" style={{ color: '#93c5fd' }}>
                İKSİR & CEPHANELİK
              </div>
              <h2 className="vault-title font-display" style={{ color: '#f8fafc' }}>
                Envanter &amp; İksirler
              </h2>
            </div>
          </div>
          <button
            type="button"
            className="vault-close-btn"
            style={{ minWidth: 48, minHeight: 48 }}
            onClick={onClose}
            aria-label="Kapat"
          >
            <CloseCrossIcon size={18} />
          </button>
        </div>

        {/* Active Timed Buffs Banner */}
        {activeBuffs.length > 0 && (
          <div style={{ width: '100%', display: 'flex', flexDirection: 'column', gap: 8 }}>
            {activeBuffs.map((buff) => (
              <div key={buff.potion.id} className="active-buff-banner">
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, minWidth: 0 }}>
                  <PotionFlask3D
                    size={30}
                    liquidColor={buff.potion.liquidColor}
                    glowColor={buff.potion.accentColor}
                  />
                  <div style={{ minWidth: 0 }}>
                    <div
                      className="font-display"
                      style={{
                        fontSize: 12.5,
                        fontWeight: 800,
                        color: '#ecfdf5',
                        whiteSpace: 'nowrap',
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                      }}
                    >
                      {buff.potion.name}
                    </div>
                    <div style={{ fontSize: 10.5, color: '#a7f3d0', fontWeight: 700 }}>
                      Aktif Güçlendirme
                    </div>
                  </div>
                </div>
                <span
                  className="font-display tabular-nums"
                  style={{
                    fontSize: 12.5,
                    fontWeight: 800,
                    color: '#fef08a',
                    background: 'rgba(6, 78, 59, 0.72)',
                    padding: '4px 9px',
                    borderRadius: 999,
                    border: '1px solid rgba(52, 211, 153, 0.55)',
                    flexShrink: 0,
                  }}
                >
                  {formatRemainingBuff(buff.remainingMs)}
                </span>
              </div>
            ))}
          </div>
        )}

        {/* 2-Column Potion Grid */}
        <div
          style={{
            width: '100%',
            display: 'grid',
            gridTemplateColumns: 'repeat(2, minmax(0, 1fr))',
            gap: 10,
          }}
        >
          {POTION_CATALOG.map((item) => {
            const count = getPotionCount(profile, item.id);
            const isActive = activeBuffs.some((b) => b.potion.id === item.id);
            const disabled = count <= 0;

            return (
              <div
                key={item.id}
                className="potion-card-3d"
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between',
                  gap: 8,
                  opacity: disabled ? 0.76 : 1,
                }}
              >
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: 6,
                  }}
                >
                  <span className={`potion-rarity-badge ${item.rarity}`}>
                    {RARITY_LABELS[item.rarity]}
                  </span>
                  <span
                    className="font-display tabular-nums"
                    style={{
                      fontSize: 13,
                      fontWeight: 800,
                      color: count > 0 ? '#fde047' : '#94a3b8',
                    }}
                  >
                    ×{count}
                  </span>
                </div>

                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'center',
                    padding: '4px 0',
                  }}
                >
                  <div className={count > 0 ? 'potion-aura-pulse' : undefined}>
                    <PotionFlask3D
                      size={52}
                      liquidColor={item.liquidColor}
                      glowColor={item.accentColor}
                    />
                  </div>
                </div>

                <div style={{ textAlign: 'center' }}>
                  <div
                    className="font-display"
                    style={{
                      fontSize: 12.5,
                      fontWeight: 800,
                      color: '#f8fafc',
                      lineHeight: 1.2,
                      marginBottom: 4,
                    }}
                  >
                    {item.name}
                  </div>
                  <div
                    style={{
                      fontSize: 11,
                      lineHeight: 1.35,
                      color: '#cbd5e1',
                    }}
                  >
                    {item.description}
                  </div>
                </div>

                <button
                  type="button"
                  className={`btn-game ${isActive ? 'btn-gold' : 'btn-green'}`}
                  style={{
                    width: '100%',
                    minHeight: 48,
                    fontSize: 12.5,
                    padding: '8px 10px',
                  }}
                  disabled={disabled}
                  onClick={() => {
                    sound.playClick();
                    onActivatePotion(item.id);
                  }}
                >
                  <SparkleMagicIcon size={14} color={isActive ? '#451a03' : '#fef08a'} />
                  {isActive ? 'Aktif • Süreyi Uzat' : 'Kullan'}
                </button>
              </div>
            );
          })}
        </div>

        {/* Bottom Strip: Abilities & Unlocked Cosmetics */}
        <div
          style={{
            width: '100%',
            borderRadius: 16,
            padding: 12,
            background: 'rgba(15, 23, 42, 0.72)',
            border: '2px solid rgba(96, 165, 250, 0.35)',
            display: 'flex',
            flexDirection: 'column',
            gap: 10,
          }}
        >
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
            }}
          >
            <span
              className="font-display"
              style={{ fontSize: 12.5, fontWeight: 800, color: '#bae6fd' }}
            >
              Bölüm Yetenekleri
            </span>
            <span style={{ fontSize: 11, color: '#94a3b8', fontWeight: 700 }}>
              {profile.unlockedThemes.length} Tema • {profile.unlockedBlockSkins.length} Blok Stili
            </span>
          </div>

          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(4, minmax(0, 1fr))',
              gap: 6,
            }}
          >
            {ABILITY_STRIP_ITEMS.map((ab) => {
              const qty = profile.abilities[ab.id] ?? 0;
              return (
                <div
                  key={ab.id}
                  style={{
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    gap: 3,
                    padding: '6px 4px',
                    borderRadius: 12,
                    background: 'rgba(30, 58, 138, 0.45)',
                    border: '1.5px solid rgba(96, 165, 250, 0.28)',
                  }}
                >
                  <AbilityIconArt type={ab.id} size={24} />
                  <span style={{ fontSize: 10, color: '#cbd5e1', fontWeight: 700 }}>
                    {ab.label}
                  </span>
                  <span
                    className="font-display tabular-nums"
                    style={{ fontSize: 12, fontWeight: 800, color: '#fde047' }}
                  >
                    ×{qty}
                  </span>
                </div>
              );
            })}
          </div>

          {onOpenShop && (
            <button
              type="button"
              className="btn-game btn-slate"
              style={{
                width: '100%',
                minHeight: 48,
                fontSize: 13.5,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: 8,
              }}
              onClick={() => {
                sound.playClick();
                onOpenShop();
              }}
            >
              <ShopBagGameIcon size={18} />
              Mağazayı Aç (Tema &amp; Yetenek)
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
