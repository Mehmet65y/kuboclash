import React from 'react';
import { createPortal } from 'react-dom';
import { AbilityType, Piece } from '../engine/types';
import { PieceMini } from '../render/PieceMini';
import { billing } from '../systems/billing';
import { PlayerProfile } from '../systems/economy';
import {
  formatTRY,
  getBundleSavingsPct,
  getBundleSavingsTRY,
  StoreBundle,
} from '../systems/storeBundles';
import { BlockSkin, getBlockSkinById, getThemeById } from '../systems/themes';
import {
  AbilityIconArt,
  CheckTickIcon,
  CloseCrossIcon,
  EyePreviewIcon,
  PlayArrowIcon,
  ShopBagGameIcon,
  SparkleMagicIcon,
  TrophyArt,
} from './GameIcons';

export const SAMPLE_PIECES: Piece[] = [
  {
    id: 'shop_l',
    shapeId: 'l4_a',
    colorIndex: 0,
    width: 2,
    height: 3,
    cells: [
      { r: 0, c: 0 },
      { r: 1, c: 0 },
      { r: 2, c: 0 },
      { r: 2, c: 1 },
    ],
  },
  {
    id: 'shop_sq',
    shapeId: 'sq2',
    colorIndex: 2,
    width: 2,
    height: 2,
    cells: [
      { r: 0, c: 0 },
      { r: 0, c: 1 },
      { r: 1, c: 0 },
      { r: 1, c: 1 },
    ],
  },
  {
    id: 'shop_t',
    shapeId: 't_up',
    colorIndex: 1,
    width: 3,
    height: 2,
    cells: [
      { r: 0, c: 1 },
      { r: 1, c: 0 },
      { r: 1, c: 1 },
      { r: 1, c: 2 },
    ],
  },
];

interface BundleInspectorModalProps {
  bundle: StoreBundle | null;
  profile: PlayerProfile;
  billingBusy?: boolean;
  onClose: () => void;
  onPurchaseBundle: (bundle: StoreBundle) => void | Promise<void>;
  onTryTheme?: (themeId: string) => void;
  onPreviewSkin?: (skin: BlockSkin) => void;
}

/** Shared royal-vault modal inspecting a store bundle's contents and purchase CTA. */
export const BundleInspectorModal: React.FC<BundleInspectorModalProps> = ({
  bundle,
  profile,
  billingBusy = false,
  onClose,
  onPurchaseBundle,
  onTryTheme,
  onPreviewSkin,
}) => {
  if (!bundle) return null;

  return createPortal(
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-card modal-enter vault-modal" onClick={(e) => e.stopPropagation()}>
        <div className="vault-header">
          <div className="vault-title-cluster">
            <div className="vault-emblem-badge" aria-hidden="true">
              <ShopBagGameIcon size={22} color="#FEF08A" />
            </div>
            <div style={{ minWidth: 0 }}>
              <div className="vault-eyebrow">
                {bundle.badge || 'PAKET İÇERİĞİ'}
              </div>
              <h2 className="font-display vault-title" style={{ margin: 0, fontSize: 19, fontWeight: 700 }}>
                {bundle.name}
              </h2>
            </div>
          </div>
          <button className="modal-inline-close" onClick={onClose} aria-label="Kapat">
            <CloseCrossIcon size={18} />
          </button>
        </div>

        <p style={{ margin: 0, fontSize: 12.5, color: '#cbd5e1', fontWeight: 700, textAlign: 'left', width: '100%', lineHeight: 1.4 }}>
          {bundle.tagline}
        </p>

        <div className="bundle-contents-list">
          {Array.from(
            new Set((bundle.contents.themes ?? []).map((tId) => getThemeById(tId).id))
          ).map((resolvedId) => {
            const t = getThemeById(resolvedId);
            return (
              <div key={resolvedId} className="bundle-item-row">
                <div className="bundle-item-thumb">
                  <img
                    src={t.imageUrl}
                    alt={t.name}
                    className="bundle-item-thumb-img"
                    loading="lazy"
                    decoding="async"
                    width={52}
                    height={52}
                  />
                </div>
                <div style={{ flex: 1, textAlign: 'left' }}>
                  <div style={{ fontSize: 11, fontWeight: 800, color: '#1e3a8a', textTransform: 'uppercase' }}>
                    Özel Tema Paketi
                  </div>
                  <div className="font-display" style={{ fontSize: 15 }}>
                    {t.name}
                  </div>
                </div>
                {onTryTheme && (
                  <button
                    className="btn-game btn-slate"
                    style={{ minHeight: 44, padding: '8px 14px', fontSize: 12.5, flexShrink: 0 }}
                    onClick={() => {
                      onClose();
                      onTryTheme(t.id);
                    }}
                  >
                    <PlayArrowIcon size={12} color="#1d4ed8" /> Dene
                  </button>
                )}
              </div>
            );
          })}

          {bundle.contents.skins?.map((sId) => {
            const s = getBlockSkinById(sId);
            return (
              <div key={sId} className="bundle-item-row">
                <div
                  className="bundle-item-thumb"
                  style={{
                    display: 'grid',
                    placeItems: 'center',
                    background: 'radial-gradient(circle at 50% 45%, #24469c 0%, #12204a 100%)',
                    borderColor: '#60a5fa',
                  }}
                >
                  <PieceMini piece={SAMPLE_PIECES[1]} skin={s} cellSize={14} />
                </div>
                <div style={{ flex: 1, textAlign: 'left' }}>
                  <div style={{ fontSize: 11, fontWeight: 800, color: '#1d4ed8', textTransform: 'uppercase' }}>
                    Özel Blok Seti
                  </div>
                  <div className="font-display" style={{ fontSize: 15 }}>
                    {s.name}
                  </div>
                </div>
                {onPreviewSkin && (
                  <button
                    className="btn-game btn-slate"
                    style={{ minHeight: 44, padding: '8px 14px', fontSize: 12.5, flexShrink: 0 }}
                    onClick={() => {
                      onClose();
                      onPreviewSkin(s);
                    }}
                  >
                    <EyePreviewIcon size={13} /> Gör
                  </button>
                )}
              </div>
            );
          })}

          {bundle.contents.abilities && (
            <div className="bundle-item-row">
              <div
                className="bundle-item-thumb"
                style={{
                  display: 'grid',
                  placeItems: 'center',
                  background: 'linear-gradient(180deg, #bfdbfe 0%, #93c5fd 100%)',
                  borderColor: '#3b82f6',
                }}
              >
                <SparkleMagicIcon size={22} color="#fbbf24" />
              </div>
              <div style={{ flex: 1, textAlign: 'left' }}>
                <div style={{ fontSize: 11, fontWeight: 800, color: '#15803d', textTransform: 'uppercase' }}>
                  Bölüm Yetenekleri
                </div>
                <div style={{ display: 'flex', gap: 8, marginTop: 3, flexWrap: 'wrap' }}>
                  {(Object.entries(bundle.contents.abilities) as Array<[AbilityType, number]>).map(
                    ([abId, qty]) => (
                      <span
                        key={abId}
                        className="tabular-nums"
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: 3,
                          fontSize: 12,
                          fontWeight: 800,
                          color: 'var(--ink-dark)',
                        }}
                      >
                        <AbilityIconArt type={abId} size={16} /> ×{qty}
                      </span>
                    )
                  )}
                </div>
              </div>
            </div>
          )}

          {bundle.contents.trophies && (
            <div className="bundle-item-row">
              <div
                className="bundle-item-thumb"
                style={{
                  display: 'grid',
                  placeItems: 'center',
                  background: 'linear-gradient(180deg, #fef08a 0%, #f59e0b 100%)',
                  borderColor: '#d97706',
                }}
              >
                <TrophyArt size={26} />
              </div>
              <div style={{ flex: 1, textAlign: 'left' }}>
                <div style={{ fontSize: 11, fontWeight: 800, color: '#92400e', textTransform: 'uppercase' }}>
                  Bonus Kupa
                </div>
                <div className="font-display tabular-nums" style={{ fontSize: 17, color: '#b45309' }}>
                  +{bundle.contents.trophies.toLocaleString('tr-TR')} Kupa
                </div>
              </div>
            </div>
          )}
        </div>

        <div className="modal-sticky-footer">
          {bundle.oneTimeOnly && profile.purchasedBundles.includes(bundle.id) ? (
            <button className="btn-game btn-green" style={{ width: '100%', minHeight: 48 }} onClick={onClose}>
              <CheckTickIcon size={18} color="#f8fafc" /> Bu Pakete Zaten Sahipsin
            </button>
          ) : (
            <div style={{ width: '100%', display: 'flex', flexDirection: 'column', gap: 6 }}>
              {getBundleSavingsTRY(bundle) > 0 && (
                <div
                  className="tabular-nums"
                  style={{
                    fontSize: 11.5,
                    fontWeight: 800,
                    color: '#86efac',
                    textAlign: 'center',
                  }}
                >
                  {formatTRY(getBundleSavingsTRY(bundle))} Tasarruf (-%{getBundleSavingsPct(bundle)}) • Anında Teslimat
                </div>
              )}
              <button
                className="btn-game btn-green tabular-nums"
                style={{ width: '100%', minHeight: 48 }}
                disabled={billingBusy}
                onClick={async () => {
                  const chosen = bundle;
                  onClose();
                  await onPurchaseBundle(chosen);
                }}
              >
                <ShopBagGameIcon size={18} />
                {billingBusy ? 'İşleniyor...' : `Satın Al • ${billing.getDisplayPrice(bundle)}`}
              </button>
            </div>
          )}
        </div>
      </div>
    </div>,
    document.body
  );
};
