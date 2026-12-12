import React, { useEffect } from 'react';
import { copyPlainText } from '../systems/clipboard';
import {
  downloadScoreCardBlob,
  ShareCardPreview,
  shareCardViaNativeSheet,
} from '../systems/shareScoreCard';
import { sound } from '../render/audio';
import { CloseCrossIcon, ShareNodesIcon } from './GameIcons';

interface ShareCardModalProps {
  preview: ShareCardPreview;
  onClose: () => void;
  onShowToast?: (message: string) => void;
}

export const ShareCardModal: React.FC<ShareCardModalProps> = ({
  preview,
  onClose,
  onShowToast,
}) => {
  useEffect(() => {
    return () => {
      if (preview.url && typeof URL !== 'undefined') {
        URL.revokeObjectURL(preview.url);
      }
    };
  }, [preview.url]);

  const handleWhatsApp = async () => {
    sound.playClick();
    if (preview.blob) {
      const nav = typeof navigator !== 'undefined' ? navigator : undefined;
      if (nav && typeof nav.share === 'function') {
        const res = await shareCardViaNativeSheet(preview);
        if (res.sharedViaNative) {
          onShowToast?.(res.message);
          return;
        }
      }
      downloadScoreCardBlob(preview.blob, preview.filename);
    }
    await copyPlainText(preview.text);
    const waUrl = `https://wa.me/?text=${encodeURIComponent(preview.text)}`;
    window.open(waUrl, '_blank', 'noopener,noreferrer');
    onShowToast?.('Görsel indirildi & WhatsApp paylaşımı açıldı!');
  };

  const handleInstagramOrSystem = async () => {
    sound.playClick();
    const res = await shareCardViaNativeSheet(preview);
    onShowToast?.(res.message);
  };

  const handleDownload = async () => {
    sound.playClick();
    if (preview.blob) {
      downloadScoreCardBlob(preview.blob, preview.filename);
      await copyPlainText(preview.text);
      onShowToast?.('Skor kartı görseli indirildi!');
    }
  };

  const handleCopyText = async () => {
    sound.playClick();
    const ok = await copyPlainText(preview.text);
    onShowToast?.(ok ? 'Skor metni panoya kopyalandı!' : 'Kopyalanamadı.');
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div
        className="modal-card modal-enter share-preview-modal"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="vault-header" style={{ width: '100%' }}>
          <div className="vault-title-cluster">
            <div className="vault-emblem-badge gold">
              <ShareNodesIcon size={22} color="#FACC15" />
            </div>
            <div>
              <div className="vault-eyebrow">SKOR KARTI HAZIR</div>
              <h2 className="vault-title font-display" style={{ fontSize: 18 }}>
                Nerede Paylaşmak İstersin?
              </h2>
            </div>
          </div>
          <button
            type="button"
            className="vault-close-btn"
            onClick={() => {
              sound.playClick();
              onClose();
            }}
            aria-label="Kapat"
          >
            <CloseCrossIcon size={18} />
          </button>
        </div>

        {preview.url && (
          <div className="share-preview-frame">
            <img
              src={preview.url}
              alt="KuboClash Skor Kartı"
              className="share-preview-img"
            />
          </div>
        )}

        <div className="share-channel-grid">
          <button
            type="button"
            className="share-channel-btn is-whatsapp"
            onClick={() => void handleWhatsApp()}
          >
            <span className="share-channel-title">WhatsApp</span>
            <span className="share-channel-sub">Arkadaşına / Gruba At</span>
          </button>

          <button
            type="button"
            className="share-channel-btn is-instagram"
            onClick={() => void handleInstagramOrSystem()}
          >
            <span className="share-channel-title">Instagram / Diğer</span>
            <span className="share-channel-sub">Uygulama Seç &amp; Paylaş</span>
          </button>
        </div>

        <div className="share-secondary-row">
          <button
            type="button"
            className="btn-game btn-slate"
            style={{ flex: 1, fontSize: 12.5, minHeight: 42, padding: '8px 10px' }}
            onClick={() => void handleDownload()}
          >
            Görseli İndir
          </button>
          <button
            type="button"
            className="btn-game btn-slate"
            style={{ flex: 1, fontSize: 12.5, minHeight: 42, padding: '8px 10px' }}
            onClick={() => void handleCopyText()}
          >
            Metni Kopyala
          </button>
        </div>
      </div>
    </div>
  );
};
