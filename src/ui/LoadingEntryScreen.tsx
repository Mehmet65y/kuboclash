import React, { useEffect, useState } from 'react';
import { KuboCrest } from './GameIcons';
import { getThemeById, preloadThemeImage } from '../systems/themes';
import { SURFACE_TOKENS } from '../design/tokens';

interface LoadingEntryScreenProps {
  activeThemeId: string;
  corruptBackupSaved?: boolean;
  onComplete: () => void;
}

/**
 * PROP-09 Royal Craft Loading & Entry Screen (design/ux/loading-entry-ux-spec.md).
 * Executes deterministic M1..M5 milestones (zero fake delays, zero backdrop-filter: blur,
 * zero pure #000000 shadows, GPU scaleX progress bar, >= 48dp recovery actions).
 */
export const LoadingEntryScreen: React.FC<LoadingEntryScreenProps> = ({
  activeThemeId,
  corruptBackupSaved = false,
  onComplete,
}) => {
  const [progress, setProgress] = useState(20);
  const [caption, setCaption] = useState('Kraliyet Arenası hazırlanıyor...');
  const [fadingOut, setFadingOut] = useState(false);
  const [corruptAcknowledged, setCorruptAcknowledged] = useState(!corruptBackupSaved);

  useEffect(() => {
    let cancelled = false;
    const mountAt = performance.now();

    const runBoot = async () => {
      // M2: Font readiness (max 350ms cap)
      setProgress(45);
      setCaption('Yazı tipleri doğrulanıyor...');
      if (typeof document !== 'undefined' && document.fonts?.ready) {
        await Promise.race([
          document.fonts.ready.catch(() => undefined),
          new Promise((r) => window.setTimeout(r, 350)),
        ]);
      }
      if (cancelled) return;

      // M3: Profile & corrupt save gate (70%)
      setProgress(70);
      if (!corruptAcknowledged) {
        setCaption('Kayıt kurtarma bekleniyor...');
        return;
      }

      // M4: Active curated theme .webp decode (max 450ms cap)
      setCaption('Aktif tema yükleniyor...');
      const theme = getThemeById(activeThemeId);
      if (theme?.imageUrl) {
        await Promise.race([
          preloadThemeImage(theme.imageUrl).catch(() => undefined),
          new Promise((r) => window.setTimeout(r, 450)),
        ]);
      }
      if (cancelled) return;

      // M5: Finalize & gentle 250ms reveal
      setProgress(100);
      setCaption('Hazır!');
      const reducedMotion =
        typeof window !== 'undefined' &&
        window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
      const elapsed = performance.now() - mountAt;
      const waitMs = reducedMotion ? 0 : Math.max(0, 250 - elapsed);
      if (waitMs > 0) {
        await new Promise((r) => window.setTimeout(r, waitMs));
      }
      if (cancelled) return;
      setFadingOut(true);
      window.setTimeout(() => {
        if (!cancelled) onComplete();
      }, reducedMotion ? 0 : 220);
    };

    void runBoot();
    return () => {
      cancelled = true;
    };
  }, [activeThemeId, corruptAcknowledged, onComplete]);

  return (
    <div
      role="region"
      aria-label="KuboClash Yükleniyor"
      aria-busy={progress < 100}
      onClick={() => {
        if (progress >= 100 && corruptAcknowledged) {
          onComplete();
        }
      }}
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 9999,
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 20,
        padding: '24px 20px',
        background: 'radial-gradient(circle at 50% 35%, #1c3582 0%, #0b163b 58%, #091436 100%)',
        color: SURFACE_TOKENS.inkOnDark,
        opacity: fadingOut ? 0 : 1,
        transition: 'opacity 220ms ease-out',
      }}
    >
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 10 }}>
        <KuboCrest size={68} />
        <h1
          style={{
            margin: 0,
            fontFamily: "'Baloo 2', 'Nunito', sans-serif",
            fontSize: 'clamp(30px, 8.5vw, 38px)',
            fontWeight: 800,
            letterSpacing: '0.04em',
            color: '#f8fafc',
            textShadow: '0 3px 0 #0c183e',
          }}
        >
          KUBO <span style={{ color: '#fde047' }}>CLASH</span>
        </h1>
      </div>

      {!corruptAcknowledged ? (
        <div
          role="alertdialog"
          aria-modal="true"
          style={{
            width: '100%',
            maxWidth: 360,
            borderRadius: 18,
            padding: '20px 18px',
            background: `linear-gradient(180deg, ${SURFACE_TOKENS.slateTop} 0%, ${SURFACE_TOKENS.slateBottom} 100%)`,
            border: `2px solid ${SURFACE_TOKENS.slateBorder}`,
            color: SURFACE_TOKENS.inkDark,
            boxShadow: '0 6px 0 #829cc8, 0 18px 34px rgba(9, 16, 42, 0.52)',
            display: 'flex',
            flexDirection: 'column',
            gap: 12,
          }}
        >
          <strong style={{ fontSize: 17 }}>Kayıt Verisi Kurtarıldı</strong>
          <p style={{ margin: 0, fontSize: 13.5, lineHeight: 1.45, color: SURFACE_TOKENS.inkMid }}>
            Yerel kayıt dosyası okunamadı. Ham yedeğin{' '}
            <code>kuboclash_profile_corrupt_backup_v1</code> anahtarına güvenle alındı.
          </p>
          <button
            type="button"
            onClick={() => setCorruptAcknowledged(true)}
            style={{
              minHeight: 48,
              borderRadius: 14,
              border: 'none',
              background: `linear-gradient(180deg, ${SURFACE_TOKENS.goldTop} 0%, ${SURFACE_TOKENS.goldBottom} 100%)`,
              boxShadow: `0 4px 0 ${SURFACE_TOKENS.goldLip}`,
              color: '#451a03',
              fontWeight: 800,
              fontSize: 15,
              cursor: 'pointer',
            }}
          >
            Güvenle Devam Et
          </button>
        </div>
      ) : (
        <div
          style={{
            width: '100%',
            maxWidth: 320,
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            gap: 10,
          }}
        >
          <div
            role="progressbar"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={progress}
            style={{
              width: '100%',
              height: 18,
              borderRadius: 999,
              background: '#111c40',
              border: '2px solid rgba(96, 165, 250, 0.55)',
              overflow: 'hidden',
              padding: 2,
            }}
          >
            <div
              style={{
                width: '100%',
                height: '100%',
                borderRadius: 999,
                background: 'linear-gradient(90deg, #fde047 0%, #f59e0b 100%)',
                transform: `scaleX(${progress / 100})`,
                transformOrigin: 'left center',
                transition: 'transform 160ms ease-out',
              }}
            />
          </div>
          <div
            aria-live="polite"
            style={{
              fontSize: 13.5,
              fontWeight: 700,
              color: '#bfd4f7',
              fontVariantNumeric: 'tabular-nums',
            }}
          >
            {caption} ({progress}%)
          </div>
        </div>
      )}
    </div>
  );
};
