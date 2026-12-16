import React, { useEffect, useMemo, useRef, useState } from 'react';
import { sound } from '../render/audio';
import { PlayerProfile } from '../systems/economy';
import { haptics } from '../systems/haptics';
import {
  canFreeSpinWheel,
  getRemainingWheelAdSpins,
  getWheelDropRates,
  LUCKY_WHEEL_TROPHY_COST,
  WHEEL_WEDGES,
  WheelWedge,
  WheelWedgeIconKind,
} from '../systems/luckyWheel';
import { getTotalPotionCount } from '../systems/potions';
import {
  AbilityIconArt,
  Backpack3DIcon,
  CloseCrossIcon,
  FilmRewardIcon,
  JackpotCrown3D,
  PotionFlask3D,
  SparkleMagicIcon,
  TrophyArt,
} from './GameIcons';

interface LuckyWheelModalProps {
  profile: PlayerProfile;
  remainingAds: number;
  onClose: () => void;
  onSpin: (
    mode: 'free' | 'ad' | 'trophies'
  ) => Promise<{ wedge: WheelWedge; wedgeIndex: number } | null>;
  onOpenInventory?: () => void;
}

const LED_ANGLES = Array.from({ length: 24 }, (_, i) => i * 15);

function renderWedgeIcon(iconKind: WheelWedgeIconKind, size = 20): React.ReactNode {
  switch (iconKind) {
    case 'potion_20':
      return <PotionFlask3D size={size} liquidColor="#0ea5e9" glowColor="rgba(56, 189, 248, 0.65)" />;
    case 'potion_50':
      return <PotionFlask3D size={size} liquidColor="#f59e0b" glowColor="rgba(250, 204, 21, 0.7)" />;
    case 'potion_score':
      return <PotionFlask3D size={size} liquidColor="#10b981" glowColor="rgba(52, 211, 153, 0.65)" />;
    case 'potion_charm':
      return <PotionFlask3D size={size} liquidColor="#a855f7" glowColor="rgba(192, 132, 252, 0.7)" />;
    case 'jackpot':
      return <JackpotCrown3D size={size + 2} />;
    case 'bomb':
      return <AbilityIconArt type="bomb" size={size} />;
    case 'rotate':
      return <AbilityIconArt type="rotate" size={size} />;
    case 'trophies':
    default:
      return <TrophyArt size={size} />;
  }
}

function getSliceShortLabel(wedge: WheelWedge): string {
  switch (wedge.iconKind) {
    case 'potion_20':
      return '+%20 Kupa';
    case 'potion_50':
      return '+%50 Kupa';
    case 'potion_score':
      return '+%25 Skor';
    case 'potion_charm':
      return 'Cephanelik';
    case 'jackpot':
      return 'JACKPOT';
    default:
      return wedge.label;
  }
}

export const LuckyWheelModal: React.FC<LuckyWheelModalProps> = ({
  profile,
  remainingAds,
  onClose,
  onSpin,
  onOpenInventory,
}) => {
  const [spinning, setSpinning] = useState(false);
  const [rotationDeg, setRotationDeg] = useState(0);
  const tickTimersRef = useRef<number[]>([]);
  const freeReady = canFreeSpinWheel(profile.luckyWheel);
  const wheelAdsRemaining = Math.min(remainingAds, getRemainingWheelAdSpins(profile.luckyWheel));
  const totalPotions = getTotalPotionCount(profile);
  const dropRates = useMemo(() => getWheelDropRates(), []);
  const totalWeight = useMemo(
    () => WHEEL_WEDGES.reduce((sum, w) => sum + w.weight, 0),
    []
  );

  const clearTickTimers = () => {
    for (const id of tickTimersRef.current) {
      window.clearTimeout(id);
    }
    tickTimersRef.current = [];
  };

  useEffect(() => {
    return () => clearTickTimers();
  }, []);

  const scheduleSpinTicks = () => {
    clearTickTimers();
    const totalTicks = 28;
    const activeWindowMs = 3100;
    let lastScheduledAt = -50;
    for (let i = 0; i < totalTicks; i++) {
      const progress = i / (totalTicks - 1);
      // Ease-out deceleration curve aligned with .luxury-wheel-disc 3.2s spin
      const atMs = Math.round(activeWindowMs * Math.pow(progress, 2.25));
      if (atMs - lastScheduledAt < 46) continue;
      lastScheduledAt = atMs;
      const timerId = window.setTimeout(() => {
        sound.playWheelTick(progress);
        void haptics.selectionTick();
      }, atMs);
      tickTimersRef.current.push(timerId);
    }
  };

  const sliceAngle = 360 / WHEEL_WEDGES.length;
  const gradientStops = WHEEL_WEDGES.map((w, i) => {
    const start = i * sliceAngle;
    const end = (i + 1) * sliceAngle;
    return `${w.color} ${start}deg ${end}deg`;
  }).join(', ');

  const triggerSpin = async (mode: 'free' | 'ad' | 'trophies') => {
    if (spinning) return;
    setSpinning(true);
    sound.playClick();
    try {
      const result = await onSpin(mode);
      if (!result) {
        setSpinning(false);
        return;
      }
      // Align chosen wedge top-center under pointer (0 deg) after 5 full rotations
      const centerAngle = result.wedgeIndex * sliceAngle + sliceAngle / 2;
      const targetAngle = 360 - centerAngle;
      setRotationDeg((prev) => {
        const base = Math.ceil(prev / 360) * 360;
        return base + 5 * 360 + targetAngle;
      });
      scheduleSpinTicks();
      await new Promise((r) => window.setTimeout(r, 3250));
    } finally {
      clearTickTimers();
      setSpinning(false);
    }
  };

  const quickSpinMode: 'free' | 'ad' | 'trophies' | null = freeReady
    ? 'free'
    : wheelAdsRemaining > 0
      ? 'ad'
      : profile.trophies >= LUCKY_WHEEL_TROPHY_COST
        ? 'trophies'
        : null;

  return (
    <div className="modal-backdrop" onClick={spinning ? undefined : onClose}>
      <div
        className="modal-card modal-enter vault-modal"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="vault-header" style={{ width: '100%', gap: 8 }}>
          <div className="vault-title-cluster">
            <div className="vault-emblem-badge gold">
              <SparkleMagicIcon size={24} color="#451A03" />
            </div>
            <div>
              <div className="vault-eyebrow">GÜNLÜK ŞANS RULETİ</div>
              <h2 className="vault-title font-display">Şans Çarkı</h2>
            </div>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            {onOpenInventory && (
              <button
                type="button"
                className="btn-game btn-slate tabular-nums"
                style={{
                  minHeight: 40,
                  padding: '6px 10px',
                  fontSize: 12,
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 5,
                }}
                disabled={spinning}
                onClick={() => {
                  sound.playClick();
                  onOpenInventory();
                }}
              >
                <Backpack3DIcon size={18} />
                <span>Envanter ({totalPotions})</span>
              </button>
            )}
            <button
              type="button"
              className="vault-close-btn"
              disabled={spinning}
              onClick={onClose}
              aria-label="Kapat"
            >
              <CloseCrossIcon size={18} />
            </button>
          </div>
        </div>

        {/* Luxury 3D Wheel Stage */}
        <div className="luxury-wheel-stage">
          <div className="luxury-wheel-pointer" aria-hidden="true" />
          <div className="luxury-wheel-bezel">
            {LED_ANGLES.map((deg, idx) => (
              <div
                key={deg}
                aria-hidden="true"
                style={{
                  position: 'absolute',
                  inset: 0,
                  transform: `rotate(${deg}deg)`,
                  pointerEvents: 'none',
                  zIndex: 3,
                }}
              >
                <span
                  className="luxury-wheel-led"
                  style={{
                    top: 2,
                    left: 'calc(50% - 4px)',
                    animationDelay: idx % 2 === 1 ? '0.7s' : undefined,
                  }}
                />
              </div>
            ))}

            <div
              className="luxury-wheel-disc"
              style={{
                background: `conic-gradient(${gradientStops})`,
                transform: `rotate(${rotationDeg}deg)`,
              }}
            >
              {WHEEL_WEDGES.map((w, i) => {
                const angle = i * sliceAngle + sliceAngle / 2;
                return (
                  <div
                    key={w.id}
                    style={{
                      position: 'absolute',
                      transform: `rotate(${angle}deg) translateY(-70px)`,
                      display: 'flex',
                      flexDirection: 'column',
                      alignItems: 'center',
                      gap: 2,
                      pointerEvents: 'none',
                    }}
                  >
                    {renderWedgeIcon(w.iconKind, 20)}
                    <span
                      className="font-display"
                      style={{
                        fontSize: 9,
                        fontWeight: 800,
                        lineHeight: 1.05,
                        color: '#ffffff',
                        textShadow: '0 1.5px 2px rgba(9, 16, 42, 0.92)',
                        maxWidth: 52,
                        textAlign: 'center',
                      }}
                    >
                      {getSliceShortLabel(w)}
                    </span>
                  </div>
                );
              })}
            </div>

            <button
              type="button"
              className="luxury-wheel-hub"
              disabled={spinning || !quickSpinMode}
              onClick={() => {
                if (quickSpinMode) void triggerSpin(quickSpinMode);
              }}
              aria-label="Çarkı Çevir"
            >
              <JackpotCrown3D size={26} />
            </button>
          </div>
        </div>

        {/* Drop Rates / Odds Disclosure (visible before spinning or paying) */}
        <div style={{ width: '100%', marginTop: 4 }} aria-label="Ödül Oranları">
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              marginBottom: 4,
            }}
          >
            <h3
              className="font-display"
              style={{
                margin: 0,
                fontSize: 13.5,
                fontWeight: 800,
                color: '#fef08a',
                letterSpacing: '0.02em',
              }}
            >
              Ödül Oranları
            </h3>
            <span className="tabular-nums" style={{ fontSize: 11, color: '#93c5fd', fontWeight: 700 }}>
              {dropRates.length} Ödül • Toplam %100
            </span>
          </div>
          <div className="wheel-loot-grid">
            {dropRates.map(({ wedge }) => {
              const exactPct = totalWeight > 0 ? ((wedge.weight / totalWeight) * 100).toFixed(1) : '0.0';
              const rarityClass =
                wedge.rarity && wedge.rarity !== 'common' ? wedge.rarity : '';
              return (
                <div
                  key={wedge.id}
                  className={`wheel-loot-card ${rarityClass}`.trim()}
                >
                  {renderWedgeIcon(wedge.iconKind, 24)}
                  <span
                    className="font-display"
                    style={{
                      fontSize: 11,
                      fontWeight: 800,
                      lineHeight: 1.15,
                      color: '#f8fafc',
                      textAlign: 'center',
                    }}
                  >
                    {wedge.label}
                  </span>
                  <span
                    className="tabular-nums"
                    style={{
                      fontSize: 10.5,
                      fontWeight: 800,
                      color:
                        wedge.rarity === 'legendary'
                          ? '#fde047'
                          : wedge.rarity === 'epic'
                            ? '#e9d5ff'
                            : '#bae6fd',
                    }}
                  >
                    %{exactPct}
                  </span>
                </div>
              );
            })}
          </div>
        </div>

        <div className="modal-sticky-footer">
          {freeReady && (
            <button
              type="button"
              className="btn-game btn-green"
              style={{ width: '100%', minHeight: 48, fontSize: 15 }}
              disabled={spinning}
              onClick={() => void triggerSpin('free')}
            >
              <SparkleMagicIcon size={17} color="#fef08a" />
              {spinning ? 'Çark Dönüyor...' : 'Ücretsiz Günlük Çevir!'}
            </button>
          )}

          {wheelAdsRemaining > 0 && (
            <button
              type="button"
              className="btn-game btn-gold tabular-nums"
              style={{ width: '100%', minHeight: 48, fontSize: 14 }}
              disabled={spinning}
              onClick={() => void triggerSpin('ad')}
            >
              <FilmRewardIcon size={16} />
              {spinning ? 'Dönüyor...' : `Video İzle & Çevir (${wheelAdsRemaining} Hak)`}
            </button>
          )}

          <button
            type="button"
            className="btn-game btn-slate tabular-nums"
            style={{ width: '100%', minHeight: 48, fontSize: 13.5 }}
            disabled={spinning || profile.trophies < LUCKY_WHEEL_TROPHY_COST}
            onClick={() => void triggerSpin('trophies')}
          >
            <TrophyArt size={15} />
            {LUCKY_WHEEL_TROPHY_COST} Kupa ile Çevir
          </button>
        </div>
      </div>
    </div>
  );
};
