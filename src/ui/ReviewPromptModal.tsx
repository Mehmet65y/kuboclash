import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { sound } from '../render/audio';
import {
  getPlayStoreReviewUrl,
  markReviewDismissed,
  markReviewFeedback,
  markReviewPromptShown,
  markReviewRated,
  ReviewHappyMoment,
} from '../systems/reviewPrompt';
import { GameButton } from './components/StudioUI';
import { CloseCrossIcon, SparkleMagicIcon, StarRatingIcon } from './GameIcons';

export interface ReviewPromptModalProps {
  open?: boolean;
  happyMoment?: ReviewHappyMoment;
  onClose: () => void;
  onRated?: () => void;
  onDismissed?: () => void;
  onFeedback?: () => void;
}

type ModalStep = 'ask' | 'rate' | 'thanks';

function getHappyMomentSubtitle(happyMoment?: ReviewHappyMoment): string {
  if (happyMoment === 'new_record') {
    return 'Yeni rekorun harikaydı! Deneyimin nasıl gidiyor?';
  }
  if (happyMoment === 'vs_win') {
    return 'Harika bir VS zaferi! KuboClash deneyimin nasıl gidiyor?';
  }
  if (happyMoment === 'big_combo') {
    return 'Müthiş kombo serisi! KuboClash deneyimin nasıl gidiyor?';
  }
  return 'Görüşlerin KuboClash deneyimini daha da keyifli hale getirmemize yardımcı oluyor.';
}

export const ReviewPromptModal: React.FC<ReviewPromptModalProps> = ({
  open = true,
  happyMoment,
  onClose,
  onRated,
  onDismissed,
  onFeedback,
}) => {
  const [step, setStep] = useState<ModalStep>('ask');
  const shownTrackedRef = useRef(false);

  useEffect(() => {
    if (!open) {
      shownTrackedRef.current = false;
      setStep('ask');
      return;
    }
    if (!shownTrackedRef.current) {
      shownTrackedRef.current = true;
      markReviewPromptShown();
    }
  }, [open]);

  if (!open) return null;

  const handleDismiss = () => {
    sound.playClick();
    if (step !== 'thanks') {
      markReviewDismissed();
      onDismissed?.();
    }
    onClose();
  };

  const handleEnjoyYes = () => {
    sound.playClick();
    setStep('rate');
  };

  const handleImprove = () => {
    sound.playClick();
    markReviewFeedback();
    onFeedback?.();
    setStep('thanks');
  };

  const handleOpenStore = () => {
    sound.playClick();
    if (typeof window !== 'undefined' && typeof window.open === 'function') {
      window.open(getPlayStoreReviewUrl(), '_blank', 'noopener,noreferrer');
    }
    markReviewRated();
    onRated?.();
    onClose();
  };

  const content = (
    <div
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="review-prompt-title"
      style={{
        background: 'rgba(9, 16, 42, 0.78)',
        padding: 18,
      }}
      onClick={handleDismiss}
    >
      <div
        className="modal-card modal-enter"
        style={{
          width: '100%',
          maxWidth: 360,
          background: 'linear-gradient(180deg, #1e2d68 0%, #141f4d 58%, #10183d 100%)',
          border: '2px solid #3b53a8',
          borderRadius: 24,
          boxShadow: '0 10px 0 #0a102b, 0 18px 36px rgba(10, 16, 43, 0.55)',
          padding: '22px 20px 20px',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          gap: 14,
          position: 'relative',
          color: '#f8fafc',
          fontFamily: "'Nunito', sans-serif",
          textAlign: 'center',
        }}
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          className="modal-inline-close"
          onClick={handleDismiss}
          aria-label="Kapat"
          style={{
            position: 'absolute',
            top: 12,
            right: 12,
            minWidth: 44,
            minHeight: 44,
            display: 'inline-flex',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <CloseCrossIcon size={18} />
        </button>

        {/* 5-Star 3D Emblem Row */}
        <div
          aria-hidden="true"
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 6,
            padding: '10px 16px',
            marginTop: 6,
            borderRadius: 999,
            background: 'linear-gradient(180deg, #273b85 0%, #1a2860 100%)',
            border: '1.5px solid #4d67c4',
            boxShadow: 'inset 0 2px 0 rgba(255, 255, 255, 0.18), 0 4px 0 #0d1538',
          }}
        >
          {[0, 1, 2, 3, 4].map((idx) => (
            <StarRatingIcon
              key={idx}
              size={idx === 2 ? 32 : 26}
              filled={step !== 'thanks'}
              style={{
                transform: idx === 2 ? 'translateY(-3px)' : 'none',
              }}
            />
          ))}
        </div>

        <div
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: 6,
            fontSize: 11.5,
            fontWeight: 800,
            letterSpacing: '0.08em',
            textTransform: 'uppercase',
            color: '#fde047',
          }}
        >
          <SparkleMagicIcon size={14} color="#FDE047" />
          <span>{step === 'rate' ? 'PLAY STORE DESTEĞİ' : step === 'thanks' ? 'TEŞEKKÜRLER' : 'KUBOCLASH'}</span>
        </div>

        {step === 'ask' && (
          <>
            <h2
              id="review-prompt-title"
              className="font-display"
              style={{
                margin: 0,
                fontSize: 22,
                lineHeight: 1.2,
                fontWeight: 700,
                color: '#ffffff',
                fontFamily: "'Baloo 2', cursive",
              }}
            >
              KuboClash&apos;ten Keyif Alıyor musun?
            </h2>
            <p
              style={{
                margin: 0,
                fontSize: 13.5,
                lineHeight: 1.45,
                fontWeight: 700,
                color: '#cbd5e1',
              }}
            >
              {getHappyMomentSubtitle(happyMoment)}
            </p>
            <div style={{ width: '100%', display: 'flex', flexDirection: 'column', gap: 10, marginTop: 4 }}>
              <GameButton
                type="button"
                variant="gold"
                style={{ width: '100%', minHeight: 48, fontSize: 16, fontFamily: "'Baloo 2', cursive" }}
                onClick={handleEnjoyYes}
              >
                Evet, Harika!
              </GameButton>
              <GameButton
                type="button"
                variant="blue"
                style={{ width: '100%', minHeight: 46, fontSize: 14.5 }}
                onClick={handleImprove}
              >
                Geliştirilebilir
              </GameButton>
              <button
                type="button"
                onClick={handleDismiss}
                style={{
                  width: '100%',
                  minHeight: 44,
                  background: 'transparent',
                  border: 'none',
                  borderRadius: 12,
                  color: '#94a3b8',
                  fontFamily: "'Nunito', sans-serif",
                  fontSize: 13.5,
                  fontWeight: 800,
                  cursor: 'pointer',
                }}
              >
                Şimdi Değil
              </button>
            </div>
          </>
        )}

        {step === 'rate' && (
          <>
            <h2
              id="review-prompt-title"
              className="font-display"
              style={{
                margin: 0,
                fontSize: 21,
                lineHeight: 1.22,
                fontWeight: 700,
                color: '#ffffff',
                fontFamily: "'Baloo 2', cursive",
              }}
            >
              Play Store&apos;da 5 saniyede destek olur musun?
            </h2>
            <p
              style={{
                margin: 0,
                fontSize: 13.5,
                lineHeight: 1.45,
                fontWeight: 700,
                color: '#cbd5e1',
              }}
            >
              Kısa bir puanlama yeni temalar ve arenalar geliştirmemize büyük güç verir.
            </p>
            <div style={{ width: '100%', display: 'flex', flexDirection: 'column', gap: 10, marginTop: 4 }}>
              <GameButton
                type="button"
                variant="gold"
                style={{ width: '100%', minHeight: 48, fontSize: 16, fontFamily: "'Baloo 2', cursive" }}
                onClick={handleOpenStore}
              >
                Puanla
              </GameButton>
              <GameButton
                type="button"
                variant="slate"
                style={{ width: '100%', minHeight: 46, fontSize: 14.5 }}
                onClick={handleDismiss}
              >
                Daha Sonra
              </GameButton>
            </div>
          </>
        )}

        {step === 'thanks' && (
          <>
            <h2
              id="review-prompt-title"
              className="font-display"
              style={{
                margin: 0,
                fontSize: 21,
                lineHeight: 1.22,
                fontWeight: 700,
                color: '#ffffff',
                fontFamily: "'Baloo 2', cursive",
              }}
            >
              Geri Bildirimin İçin Teşekkürler!
            </h2>
            <p
              style={{
                margin: 0,
                fontSize: 13.5,
                lineHeight: 1.45,
                fontWeight: 700,
                color: '#cbd5e1',
              }}
            >
              KuboClash&apos;i her güncellemede daha iyi yapmak için çalışıyoruz. İyi oyunlar!
            </p>
            <div style={{ width: '100%', marginTop: 4 }}>
              <GameButton
                type="button"
                variant="blue"
                style={{ width: '100%', minHeight: 48, fontSize: 15.5, fontFamily: "'Baloo 2', cursive" }}
                onClick={() => {
                  sound.playClick();
                  onClose();
                }}
              >
                Kapat
              </GameButton>
            </div>
          </>
        )}
      </div>
    </div>
  );

  return typeof document !== 'undefined' ? createPortal(content, document.body) : content;
};
