import React, { useEffect, useState } from 'react';
import { KuboCrest } from './GameIcons';
import { getThemeById, preloadThemeImage } from '../systems/themes';
import { SURFACE_TOKENS } from '../design/tokens';

interface LoadingEntryScreenProps {
  activeThemeId: string;
  corruptBackupSaved?: boolean;
  onComplete: () => void;
}

const FLOATING_TILES = [
  { left: '12%', top: '18%', size: 22, bg: '#38bdf8', lip: '#0369a1', rot: '-14deg', delay: '0s' },
  { left: '80%', top: '16%', size: 26, bg: '#fbbf24', lip: '#b45309', rot: '16deg', delay: '0.35s' },
  { left: '16%', top: '68%', size: 20, bg: '#fb7185', lip: '#be123c', rot: '12deg', delay: '0.6s' },
  { left: '78%', top: '64%', size: 24, bg: '#34d399', lip: '#047857', rot: '-12deg', delay: '0.2s' },
  { left: '84%', top: '42%', size: 16, bg: '#fb923c', lip: '#c2410c', rot: '22deg', delay: '0.5s' },
  { left: '10%', top: '44%', size: 16, bg: '#2dd4bf', lip: '#0f766e', rot: '-20deg', delay: '0.75s' },
] as const;

/**
 * PROP-09 Royal Craft Loading & Entry Screen.
 * Painted Royal Sapphire backdrop, sculpted gold-sapphire emblem medallion,
 * floating ceramic tiles, forged-gold recessed progress bar, zero backdrop-filter: blur,
 * zero pure #000000 shadows, and non-destructive CorruptSaveRecoveryCard.
 */
export const LoadingEntryScreen: React.FC<LoadingEntryScreenProps> = ({
  activeThemeId,
  corruptBackupSaved = false,
  onComplete,
}) => {
  const [progress, setProgress] = useState(18);
  const [caption, setCaption] = useState('Kraliyet Arenası açılıyor...');
  const [fadingOut, setFadingOut] = useState(false);
  const [corruptAcknowledged, setCorruptAcknowledged] = useState(!corruptBackupSaved);

  const activeTheme = getThemeById(activeThemeId);
  const backdropUrl = activeTheme?.imageUrl || '/themes/classic-arena.webp';

  useEffect(() => {
    let cancelled = false;
    const mountAt = performance.now();

    const runBoot = async () => {
      // M2: Font readiness (max 350ms cap)
      setProgress(42);
      setCaption('Yazı tipleri hazırlanıyor...');
      if (typeof document !== 'undefined' && document.fonts?.ready) {
        await Promise.race([
          document.fonts.ready.catch(() => undefined),
          new Promise((r) => window.setTimeout(r, 350)),
        ]);
      }
      if (cancelled) return;

      // M3: Profile & corrupt save gate (70%)
      setProgress(68);
      if (!corruptAcknowledged) {
        setCaption('Kayıt kurtarma bekleniyor...');
        return;
      }

      // M4: Active curated theme .webp decode (max 450ms cap)
      setCaption('Arena sahnesi yükleniyor...');
      if (backdropUrl) {
        await Promise.race([
          preloadThemeImage(backdropUrl).catch(() => undefined),
          new Promise((r) => window.setTimeout(r, 450)),
        ]);
      }
      if (cancelled) return;

      // M5: Finalize & smooth reveal
      setProgress(100);
      setCaption('Arena hazır!');
      const reducedMotion =
        typeof window !== 'undefined' &&
        window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
      const elapsed = performance.now() - mountAt;
      const minRevealMs = reducedMotion ? 0 : 1050;
      const waitMs = Math.max(0, minRevealMs - elapsed);
      if (waitMs > 0) {
        await new Promise((r) => window.setTimeout(r, waitMs));
      }
      if (cancelled) return;
      setFadingOut(true);
      window.setTimeout(() => {
        if (!cancelled) onComplete();
      }, reducedMotion ? 0 : 240);
    };

    void runBoot();
    return () => {
      cancelled = true;
    };
  }, [backdropUrl, corruptAcknowledged, onComplete]);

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
        alignItems: 'center',
        justifyContent: 'center',
        background: 'radial-gradient(circle at 50% 0%, #1e3a8a 0%, #091128 72%)',
        opacity: fadingOut ? 0 : 1,
        transition: 'opacity 240ms ease-out',
      }}
    >
      <style>{`
        @keyframes kcBootFloat {
          0%, 100% { transform: translate3d(0, 0, 0) rotate(var(--kc-rot, 0deg)); }
          50% { transform: translate3d(0, -10px, 0) rotate(calc(var(--kc-rot, 0deg) + 6deg)); }
        }
        @keyframes kcBootCrestPulse {
          0%, 100% { transform: scale(1); }
          50% { transform: scale(1.045); }
        }
        @keyframes kcBootHalo {
          0%, 100% { opacity: 0.55; transform: scale(0.96); }
          50% { opacity: 0.92; transform: scale(1.06); }
        }
        @media (prefers-reduced-motion: reduce) {
          .kc-boot-anim { animation: none !important; }
        }
      `}</style>

      {/* Centered 440px Royal Craft Mobile Shell */}
      <div
        style={{
          position: 'relative',
          width: '100%',
          maxWidth: 440,
          height: '100%',
          maxHeight: 920,
          overflow: 'hidden',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: 'max(28px, env(safe-area-inset-top)) 22px max(32px, env(safe-area-inset-bottom))',
          background: '#0b163b',
          boxShadow: '0 24px 64px rgba(9, 16, 42, 0.72)',
        }}
      >
        {/* Z-1: Painted Arena Scene Backdrop (zero baked text) */}
        <div
          aria-hidden="true"
          style={{
            position: 'absolute',
            inset: 0,
            backgroundImage: `url('${backdropUrl}')`,
            backgroundSize: 'cover',
            backgroundPosition: 'center 32%',
            opacity: 0.42,
            transform: 'scale(1.04)',
          }}
        />

        {/* Z-2: Royal Sapphire Arch Vignette Scrim */}
        <div
          aria-hidden="true"
          style={{
            position: 'absolute',
            inset: 0,
            background:
              'linear-gradient(180deg, rgba(11, 22, 59, 0.76) 0%, rgba(19, 41, 102, 0.48) 38%, rgba(9, 20, 54, 0.92) 84%, rgba(9, 16, 42, 0.98) 100%)',
          }}
        />

        {/* Decorative Floating Ceramic Tiles (GPU transform only) */}
        <div aria-hidden="true" style={{ position: 'absolute', inset: 0, pointerEvents: 'none' }}>
          {FLOATING_TILES.map((tile, idx) => (
            <span
              key={idx}
              className="kc-boot-anim"
              style={
                {
                  position: 'absolute',
                  left: tile.left,
                  top: tile.top,
                  width: tile.size,
                  height: tile.size,
                  borderRadius: 7,
                  background: `linear-gradient(145deg, rgba(255,255,255,0.34) 0%, ${tile.bg} 36%, ${tile.bg} 100%)`,
                  boxShadow: `0 4px 0 ${tile.lip}, 0 10px 18px rgba(9, 16, 42, 0.46)`,
                  border: '1.5px solid rgba(248, 250, 252, 0.4)',
                  opacity: 0.85,
                  '--kc-rot': tile.rot,
                  animation: `kcBootFloat 3.4s ease-in-out ${tile.delay} infinite`,
                } as React.CSSProperties
              }
            />
          ))}
        </div>

        {/* Top Studio Brand Pill */}
        <div
          style={{
            position: 'relative',
            zIndex: 3,
            marginTop: 8,
            padding: '6px 14px',
            borderRadius: 999,
            background: 'rgba(17, 28, 64, 0.82)',
            border: '1.5px solid rgba(96, 165, 250, 0.42)',
            color: '#bae6fd',
            fontSize: 12,
            fontWeight: 800,
            letterSpacing: '0.08em',
            textTransform: 'uppercase',
            boxShadow: '0 4px 14px rgba(9, 16, 42, 0.4)',
          }}
        >
          Mylers Studio
        </div>

        {/* Z-3: Centerpiece Medallion + Crest + Wordmark */}
        <div
          style={{
            position: 'relative',
            zIndex: 3,
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            gap: 16,
            marginTop: -12,
          }}
        >
          <div
            style={{
              position: 'relative',
              width: 146,
              height: 146,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            {/* Warm Golden Halo */}
            <div
              aria-hidden="true"
              className="kc-boot-anim"
              style={{
                position: 'absolute',
                inset: -14,
                borderRadius: '50%',
                background:
                  'radial-gradient(circle, rgba(253, 224, 71, 0.42) 0%, rgba(56, 189, 248, 0.22) 48%, rgba(11, 22, 59, 0) 74%)',
                animation: 'kcBootHalo 2.6s ease-in-out infinite',
              }}
            />

            {/* Sculpted Sapphire & Gold Medallion Ring */}
            <div
              className="kc-boot-anim"
              style={{
                position: 'relative',
                width: 132,
                height: 132,
                borderRadius: 34,
                background: 'linear-gradient(155deg, #273c75 0%, #152552 60%, #0f1b3f 100%)',
                border: '3px solid #fde047',
                boxShadow:
                  '0 8px 0 #b45309, 0 18px 36px rgba(9, 16, 42, 0.65), inset 0 2px 0 rgba(254, 240, 138, 0.55)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                animation: 'kcBootCrestPulse 2.4s ease-in-out infinite',
              }}
            >
              <KuboCrest size={88} />
            </div>
          </div>

          <div style={{ textAlign: 'center' }}>
            <h1
              style={{
                margin: 0,
                fontFamily: "'Baloo 2', 'Nunito', sans-serif",
                fontSize: 'clamp(36px, 10vw, 44px)',
                fontWeight: 800,
                lineHeight: 1.05,
                letterSpacing: '0.04em',
                color: '#f8fafc',
                textShadow: '0 4px 0 #0c183e, 0 10px 22px rgba(9, 16, 42, 0.65)',
              }}
            >
              KUBO <span style={{ color: '#fde047' }}>CLASH</span>
            </h1>
            <p
              style={{
                margin: '6px 0 0',
                fontSize: 13.5,
                fontWeight: 700,
                color: '#bfd4f7',
                letterSpacing: '0.02em',
              }}
            >
              8×8 Blok Bulmaca &amp; 1v1 Düello Arenası
            </p>
          </div>
        </div>

        {/* Z-4 / Z-5: Progress Deck or Corrupt Save Recovery Card */}
        <div
          style={{
            position: 'relative',
            zIndex: 4,
            width: '100%',
            maxWidth: 340,
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            gap: 12,
          }}
        >
          {!corruptAcknowledged ? (
            <div
              role="alertdialog"
              aria-modal="true"
              style={{
                width: '100%',
                borderRadius: 20,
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
            <>
              <div
                style={{
                  width: '100%',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  fontSize: 13,
                  fontWeight: 800,
                  color: '#e0f2fe',
                  padding: '0 4px',
                }}
              >
                <span aria-live="polite">{caption}</span>
                <span style={{ color: '#fde047', fontVariantNumeric: 'tabular-nums' }}>
                  {progress}%
                </span>
              </div>

              {/* Forged-Gold Recessed Progress Bar */}
              <div
                role="progressbar"
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={progress}
                style={{
                  width: '100%',
                  height: 22,
                  borderRadius: 999,
                  background: '#111c40',
                  border: '2px solid rgba(96, 165, 250, 0.6)',
                  boxShadow: '0 4px 0 #09102a, inset 0 3px 6px rgba(9, 16, 42, 0.7)',
                  overflow: 'hidden',
                  padding: 3,
                }}
              >
                <div
                  style={{
                    width: '100%',
                    height: '100%',
                    borderRadius: 999,
                    background: 'linear-gradient(180deg, #fef08a 0%, #fde047 38%, #f59e0b 100%)',
                    boxShadow: 'inset 0 -2px 0 #b45309',
                    transform: `scaleX(${progress / 100})`,
                    transformOrigin: 'left center',
                    transition: 'transform 220ms ease-out',
                  }}
                />
              </div>

              <div
                style={{
                  fontSize: 12,
                  fontWeight: 700,
                  color: 'rgba(191, 212, 247, 0.78)',
                  marginTop: 2,
                }}
              >
                {progress >= 100 ? 'Devam etmek için dokun' : 'Çevrimdışı ve çevrimiçi modlar hazır'}
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
};
