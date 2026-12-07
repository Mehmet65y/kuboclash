import React from 'react';
import { sound } from '../render/audio';
import { PlayerProfile } from '../systems/economy';
import {
  canBreakPiggyBank,
  KUBO_PIGGY_BANK_BUNDLE,
  PIGGY_BANK_MIN_BREAK,
  syncPiggyBankState,
} from '../systems/piggyBank';
import { formatTRY } from '../systems/storeBundles';
import { CloseCrossIcon, SparkleMagicIcon, TreasureChestIcon, TrophyArt } from './GameIcons';

interface PiggyBankModalProps {
  profile: PlayerProfile;
  billingBusy?: boolean;
  onClose: () => void;
  onBreakPiggyBank: () => void | Promise<void>;
}

export const PiggyBankModal: React.FC<PiggyBankModalProps> = ({
  profile,
  billingBusy = false,
  onClose,
  onBreakPiggyBank,
}) => {
  const piggy = syncPiggyBankState(profile.piggyBank);
  const pct = Math.min(100, Math.round((piggy.storedTrophies / piggy.capacity) * 100));
  const ready = canBreakPiggyBank(piggy);
  const isFull = piggy.storedTrophies >= piggy.capacity;

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div
        className="modal-card modal-enter vault-modal"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="vault-header" style={{ width: '100%' }}>
          <div className="vault-title-cluster">
            <div className="vault-emblem-badge gold">
              <TreasureChestIcon size={28} />
            </div>
            <div>
              <div className="vault-eyebrow">ÖZEL KUPA KASASI</div>
              <h2 className="vault-title font-display">Altın Kumbara</h2>
            </div>
          </div>
          <button
            type="button"
            className="vault-close-btn"
            onClick={onClose}
            aria-label="Kapat"
          >
            <CloseCrossIcon size={18} />
          </button>
        </div>

        <div className="pass-gold-upsell-banner" style={{ textAlign: 'center', padding: '14px 12px' }}>
          <div
            className="font-display tabular-nums"
            style={{
              fontSize: 34,
              fontWeight: 700,
              color: '#fde047',
              display: 'inline-flex',
              alignItems: 'center',
              gap: 8,
            }}
          >
            <TrophyArt size={30} />
            {piggy.storedTrophies.toLocaleString('tr-TR')}
          </div>
          <div style={{ fontSize: 12, fontWeight: 800, color: '#e0f2fe', marginTop: 4 }}>
            {isFull
              ? 'Kumbara tamamen doldu! Maksimum değerde kırabilirsin.'
              : ready
                ? `Kırmaya hazır! İstersen ${piggy.capacity} dolana kadar biriktir.`
                : `Kırmak için en az ${PIGGY_BANK_MIN_BREAK} Kupa biriktir!`}
          </div>

          <div className="pass-xp-bar-labels" style={{ marginTop: 10 }}>
            <span>DOLULUK ORANI</span>
            <span className="tabular-nums" style={{ color: '#fde047' }}>
              {piggy.storedTrophies} / {piggy.capacity} ({pct}%)
            </span>
          </div>
          <div className="pass-xp-tube" style={{ marginTop: 4 }}>
            <div className="pass-xp-tube-fill" style={{ width: `${Math.max(4, pct)}%` }} />
          </div>
        </div>

        <div
          style={{
            width: '100%',
            padding: '11px 13px',
            borderRadius: 14,
            background: 'rgba(12, 24, 62, 0.72)',
            border: '1.5px solid rgba(96, 165, 250, 0.35)',
            fontSize: 11.5,
            fontWeight: 700,
            color: '#f8fafc',
            textAlign: 'left',
            lineHeight: 1.45,
          }}
        >
          Her Klasik, Macera ve 1v1 VS oyunundan sonra kupalarına ek olarak kumbarana bonus kupa birikir.
        </div>

        <div className="modal-sticky-footer">
          <button
            type="button"
            className="btn-game btn-green tabular-nums"
            style={{ width: '100%', minHeight: 50, fontSize: 15.5 }}
            disabled={!ready || billingBusy}
            onClick={() => {
              sound.playClick();
              void onBreakPiggyBank();
            }}
          >
            <SparkleMagicIcon size={18} color="#fef08a" />
            {billingBusy
              ? 'İşleniyor...'
              : ready
                ? `Kumbarayı Kır (+${piggy.storedTrophies} Kupa) • ${formatTRY(KUBO_PIGGY_BANK_BUNDLE.priceTRY)}`
                : `En az ${PIGGY_BANK_MIN_BREAK} Kupa Gerekli`}
          </button>
        </div>
      </div>
    </div>
  );
};
