import React, { useState } from 'react';
import { sound } from '../render/audio';
import { PlayerProfile } from '../systems/economy';
import {
  canFreeSpinWheel,
  LUCKY_WHEEL_TROPHY_COST,
  WHEEL_WEDGES,
  WheelWedge,
} from '../systems/luckyWheel';
import {
  CloseCrossIcon,
  FilmRewardIcon,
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
}

export const LuckyWheelModal: React.FC<LuckyWheelModalProps> = ({
  profile,
  remainingAds,
  onClose,
  onSpin,
}) => {
  const [spinning, setSpinning] = useState(false);
  const [rotationDeg, setRotationDeg] = useState(0);
  const freeReady = canFreeSpinWheel(profile.luckyWheel);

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
      await new Promise((r) => window.setTimeout(r, 2700));
    } finally {
      setSpinning(false);
    }
  };

  return (
    <div className="modal-backdrop" onClick={spinning ? undefined : onClose}>
      <div
        className="modal-card modal-enter vault-modal"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="vault-header" style={{ width: '100%' }}>
          <div className="vault-title-cluster">
            <div className="vault-emblem-badge gold">
              <SparkleMagicIcon size={24} color="#451A03" />
            </div>
            <div>
              <div className="vault-eyebrow">GÜNLÜK ŞANS RULETİ</div>
              <h2 className="vault-title font-display">Şans Çarkı</h2>
            </div>
          </div>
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

        {/* Wheel Stage */}
        <div className="lucky-wheel-stage">
          <div className="lucky-wheel-pointer" aria-hidden="true" />
          <div
            className="lucky-wheel-disc"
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
                  className="lucky-wheel-label"
                  style={{
                    transform: `rotate(${angle}deg) translateY(-72px)`,
                  }}
                >
                  <span>{w.label}</span>
                </div>
              );
            })}
            <div className="lucky-wheel-hub">
              <TrophyArt size={22} />
            </div>
          </div>
        </div>

        <div style={{ width: '100%', display: 'flex', flexDirection: 'column', gap: 8 }}>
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

          {remainingAds > 0 && (
            <button
              type="button"
              className="btn-game btn-gold tabular-nums"
              style={{ width: '100%', minHeight: 46, fontSize: 14 }}
              disabled={spinning}
              onClick={() => void triggerSpin('ad')}
            >
              <FilmRewardIcon size={16} />
              {spinning ? 'Dönüyor...' : `Video İzle & Çevir (${remainingAds} Hak)`}
            </button>
          )}

          <button
            type="button"
            className="btn-game btn-slate tabular-nums"
            style={{ width: '100%', minHeight: 46, fontSize: 13.5 }}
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
