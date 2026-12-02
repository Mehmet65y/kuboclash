import React, { useEffect, useRef, useState } from 'react';
import { LeagueTier } from '../../engine/types';
import { getCrownById } from '../../systems/achievements';
import { CloseCrossIcon, CrownArt } from '../GameIcons';

export type GameButtonVariant = 'gold' | 'green' | 'battle' | 'blue' | 'slate' | 'danger';

interface GameButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: GameButtonVariant;
}

export const GameButton: React.FC<GameButtonProps> = ({
  variant = 'blue',
  className = '',
  children,
  ...rest
}) => (
  <button className={`btn-game btn-${variant} ${className}`.trim()} {...rest}>
    {children}
  </button>
);

export const GamePanel: React.FC<React.HTMLAttributes<HTMLDivElement>> = ({
  className = '',
  children,
  ...rest
}) => (
  <div className={`game-panel studio-panel ${className}`.trim()} {...rest}>
    {children}
  </div>
);

interface StudioModalHeaderProps {
  title: React.ReactNode;
  onClose: () => void;
}

export const StudioModalHeader: React.FC<StudioModalHeaderProps> = ({ title, onClose }) => (
  <div className="modal-header-row">
    <span className="font-display" style={{ fontSize: 18, fontWeight: 700, display: 'inline-flex', alignItems: 'center', gap: 7 }}>
      {title}
    </span>
    <button className="modal-inline-close" onClick={onClose} aria-label="Kapat">
      <CloseCrossIcon size={18} />
    </button>
  </div>
);

interface AnimatedScoreProps {
  value: number;
  className?: string;
  style?: React.CSSProperties;
}

/**
 * Smooth 60 FPS roll-up score counter with tabular numerals.
 */
export const AnimatedScore: React.FC<AnimatedScoreProps> = ({ value, className, style }) => {
  const [display, setDisplay] = useState(value);
  const currentRef = useRef(value);

  useEffect(() => {
    const startVal = currentRef.current;
    if (startVal === value) return;
    if (value === 0) {
      currentRef.current = 0;
      setDisplay(0);
      return;
    }

    const duration = 220;
    const startTime = performance.now();
    let raf = 0;

    const tick = (now: number) => {
      const t = Math.min(1, (now - startTime) / duration);
      const eased = 1 - Math.pow(1 - t, 3);
      const next = Math.round(startVal + (value - startVal) * eased);
      currentRef.current = next;
      setDisplay(next);
      if (t < 1) {
        raf = requestAnimationFrame(tick);
      }
    };

    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [value]);

  return (
    <div className={className} style={style}>
      {display.toLocaleString('tr-TR')}
    </div>
  );
};

interface RankTagPillProps {
  league: LeagueTier;
  crownId?: string | null;
  compact?: boolean;
  className?: string;
}

const RANK_TAG_LABELS: Record<LeagueTier['id'], { full: string; compact: string }> = {
  bronze: { full: 'BRONZ', compact: 'BRONZ' },
  silver: { full: 'GÜMÜŞ', compact: 'GÜMÜŞ' },
  gold: { full: 'ALTIN', compact: 'ALTIN' },
  diamond: { full: 'ELMAS', compact: 'ELMAS' },
  master: { full: 'USTA', compact: 'USTA' },
  grandmaster: { full: 'BÜYÜK USTA', compact: 'B. USTA' },
  legend: { full: 'EFSANE', compact: 'EFSANE' },
  emperor: { full: 'İMPARATOR', compact: 'İMPARATOR' },
};

/** Prestige rank tag plate + optional collection crown badge */
export const RankTagPill: React.FC<RankTagPillProps> = ({
  league,
  crownId,
  compact = false,
  className = '',
}) => {
  const crown = getCrownById(crownId ?? null);
  const label = compact ? RANK_TAG_LABELS[league.id].compact : RANK_TAG_LABELS[league.id].full;

  return (
    <span
      className={`rank-tag-pill rank-tag-${league.id} ${compact ? 'is-compact' : ''} ${className}`.trim()}
      title={crown ? `${league.name} • ${crown.name}` : league.name}
    >
      <span className="rank-tag-text">{label}</span>
      {crown && <CrownArt size={compact ? 11 : 13} color={crown.color} />}
    </span>
  );
};
