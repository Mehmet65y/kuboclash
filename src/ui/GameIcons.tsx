import React from 'react';

export interface IconProps {
  size?: number;
  className?: string;
  color?: string;
  style?: React.CSSProperties;
}

const OUTLINE = 'var(--kc-icon-outline, #0c183e)';

/** Compute a rich, deeper jewel tone of the same hue without muddying toward gray/slate */
function computeJewelDepthColor(hexColor: string): string {
  const raw = hexColor.trim();
  const match = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(raw);
  if (!match) return hexColor;

  let hex = match[1];
  if (hex.length === 3) {
    hex = hex
      .split('')
      .map((ch) => ch + ch)
      .join('');
  }

  const r = parseInt(hex.slice(0, 2), 16) / 255;
  const g = parseInt(hex.slice(2, 4), 16) / 255;
  const b = parseInt(hex.slice(4, 6), 16) / 255;

  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const delta = max - min;

  let h = 0;
  if (delta !== 0) {
    if (max === r) h = ((g - b) / delta) % 6;
    else if (max === g) h = (b - r) / delta + 2;
    else h = (r - g) / delta + 4;
    h *= 60;
    if (h < 0) h += 360;
  }

  const l = (max + min) / 2;
  const s = delta === 0 ? 0 : delta / (1 - Math.abs(2 * l - 1));

  const jewelS = Math.min(1, s * 1.15);
  const jewelL = Math.max(0.18, l * 0.54);

  const c = (1 - Math.abs(2 * jewelL - 1)) * jewelS;
  const x = c * (1 - Math.abs(((h / 60) % 2) - 1));
  const m = jewelL - c / 2;

  let rr = 0;
  let gg = 0;
  let bb = 0;
  if (h < 60) {
    rr = c;
    gg = x;
  } else if (h < 120) {
    rr = x;
    gg = c;
  } else if (h < 180) {
    gg = c;
    bb = x;
  } else if (h < 240) {
    gg = x;
    bb = c;
  } else if (h < 300) {
    rr = x;
    bb = c;
  } else {
    rr = c;
    bb = x;
  }

  const toHex = (v: number) =>
    Math.round((v + m) * 255)
      .toString(16)
      .padStart(2, '0');

  return `#${toHex(rr)}${toHex(gg)}${toHex(bb)}`;
}

/** Crisp 2D Vector Gold Trophy Icon */
export const TrophyArt: React.FC<IconProps> = ({ size = 20, className, style }) => {
  const uid = React.useId().replace(/:/g, '');
  const goldGradId = `kcTrophyGold_${uid}`;

  return (
    <svg width={size} height={size} viewBox="0 0 32 32" fill="none" className={className} style={style} aria-hidden="true">
      <defs>
        <linearGradient id={goldGradId} x1="6" y1="3" x2="26" y2="28" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FFF7B2" />
          <stop offset="42%" stopColor="#FBBF24" />
          <stop offset="100%" stopColor="#B45309" />
        </linearGradient>
      </defs>
      <path
        d="M8 7H4.5C4.5 12.2 6.8 15.6 10.5 16.5M24 7H27.5C27.5 12.2 25.2 15.6 21.5 16.5"
        stroke={OUTLINE}
        strokeWidth="5.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M8 7H4.5C4.5 12.2 6.8 15.6 10.5 16.5M24 7H27.5C27.5 12.2 25.2 15.6 21.5 16.5"
        stroke="#F59E0B"
        strokeWidth="2.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M8.5 5H23.5V12.5C23.5 16.9 20.1 20.5 16 20.5C11.9 20.5 8.5 16.9 8.5 12.5V5Z"
        fill={`url(#${goldGradId})`}
        stroke={OUTLINE}
        strokeWidth="2.6"
        strokeLinejoin="round"
        paintOrder="stroke fill"
      />
      <path d="M10.2 6.4H21.8" stroke="#FEF08A" strokeWidth="1.2" strokeLinecap="round" opacity="0.85" />
      <path d="M11.5 7.2H14.2V13C14.2 14.6 13.2 15.9 11.5 16.3V7.2Z" fill="rgba(255,255,255,0.48)" />
      <rect
        x="13.5"
        y="20"
        width="5"
        height="4.5"
        rx="1"
        fill="#B45309"
        stroke={OUTLINE}
        strokeWidth="2.4"
        strokeLinejoin="round"
        paintOrder="stroke fill"
      />
      <rect
        x="9.2"
        y="24"
        width="13.6"
        height="4"
        rx="2"
        fill={`url(#${goldGradId})`}
        stroke={OUTLINE}
        strokeWidth="2.6"
        strokeLinejoin="round"
        paintOrder="stroke fill"
      />
      <path d="M10.8 25.2H21.2" stroke="#FEF08A" strokeWidth="1" strokeLinecap="round" opacity="0.78" />
    </svg>
  );
};

/** Crisp 2D Vector Royal Crown Emblem */
export const CrownArt: React.FC<IconProps> = ({
  size = 20,
  color = '#FACC15',
  className,
  style,
}) => {
  const uid = React.useId().replace(/:/g, '');
  const sheenGradId = `kcCrownSheen_${uid}`;

  return (
    <svg width={size} height={size} viewBox="0 0 32 32" fill="none" className={className} style={style} aria-hidden="true">
      <defs>
        <linearGradient id={sheenGradId} x1="4" y1="6" x2="28" y2="25" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.42" />
          <stop offset="45%" stopColor="#FFFFFF" stopOpacity="0" />
          <stop offset="100%" stopColor="#0C183E" stopOpacity="0.22" />
        </linearGradient>
      </defs>
      <rect x="5.5" y="25.2" width="21" height="2.6" rx="1.3" fill="rgba(12, 24, 62, 0.32)" />
      <path
        d="M4.5 22.5L3.2 10.5L10.5 15L16 6.5L21.5 15L28.8 10.5L27.5 22.5C27.4 23.9 26.2 25 24.8 25H7.2C5.8 25 4.6 23.9 4.5 22.5Z"
        fill={color}
        stroke={OUTLINE}
        strokeWidth="2.8"
        strokeLinejoin="round"
        paintOrder="stroke fill"
      />
      <path
        d="M4.5 22.5L3.2 10.5L10.5 15L16 6.5L21.5 15L28.8 10.5L27.5 22.5C27.4 23.9 26.2 25 24.8 25H7.2C5.8 25 4.6 23.9 4.5 22.5Z"
        fill={`url(#${sheenGradId})`}
      />
      <circle cx="16" cy="18.2" r="2.4" fill="#FFFFFF" fillOpacity="0.92" stroke={OUTLINE} strokeWidth="1" />
      <circle cx="9.8" cy="19.5" r="1.4" fill="#FFFFFF" fillOpacity="0.72" />
      <circle cx="22.2" cy="19.5" r="1.4" fill="#FFFFFF" fillOpacity="0.72" />
    </svg>
  );
};

/** Crossed Swords Emblem for 1v1 VS */
export const SwordsArt: React.FC<IconProps> = ({ size = 22, className, style }) => (
  <svg width={size} height={size} viewBox="0 0 32 32" fill="none" className={className} style={style} aria-hidden="true">
    <path
      d="M6 6L12 7L24 19L20 23L8 11L6 6Z"
      fill="#E2E8F0"
      stroke={OUTLINE}
      strokeWidth="2.6"
      strokeLinejoin="round"
      paintOrder="stroke fill"
    />
    <path
      d="M26 6L20 7L8 19L12 23L24 11L26 6Z"
      fill="#F8FAFC"
      stroke={OUTLINE}
      strokeWidth="2.6"
      strokeLinejoin="round"
      paintOrder="stroke fill"
    />
    <path d="M7.5 7.5L11.5 8.2L22 18.7" stroke="rgba(255,255,255,0.72)" strokeWidth="1.1" strokeLinecap="round" />
    <path d="M18 20L22 24M21 23L25 27" stroke={OUTLINE} strokeWidth="5.4" strokeLinecap="round" strokeLinejoin="round" />
    <path d="M18 20L22 24M21 23L25 27" stroke="#F59E0B" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" />
    <path d="M14 20L10 24M11 23L7 27" stroke={OUTLINE} strokeWidth="5.4" strokeLinecap="round" strokeLinejoin="round" />
    <path d="M14 20L10 24M11 23L7 27" stroke="#F59E0B" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

function resolveLeagueTierKey(tierId: string | undefined, color: string): string {
  if (tierId) return tierId.toLowerCase();
  const c = color.trim().toLowerCase();
  if (c === '#cd7f32') return 'bronze';
  if (c === '#cbd5e1') return 'silver';
  if (c === '#facc15') return 'gold';
  if (c === '#38bdf8') return 'diamond';
  if (c === '#34d399') return 'master';
  if (c === '#fb7185') return 'grandmaster';
  if (c === '#f59e0b') return 'legend';
  if (c === '#fef08a' || c === '#e9d5ff' || c.includes('--kc-gold')) return 'emperor';
  return 'gold';
}

/** Distinct Bespoke Sculpted Rank Emblems (Bronze -> Emperor) */
export const LeagueShieldArt: React.FC<IconProps & { color: string; tierId?: string }> = ({
  size = 24,
  color,
  tierId,
  className,
  style,
}) => {
  const tier = resolveLeagueTierKey(tierId, color);

  if (tier === 'bronze') {
    return (
      <svg width={size} height={size} viewBox="0 0 32 32" fill="none" className={className} style={style} aria-hidden="true">
        <path
          d="M16 3.5L26 7.5V15.5C26 21.8 21.7 26.7 16 28.8C10.3 26.7 6 21.8 6 15.5V7.5L16 3.5Z"
          fill="#CD7F32"
          stroke={OUTLINE}
          strokeWidth="2.6"
          strokeLinejoin="round"
          paintOrder="stroke fill"
        />
        <path d="M16 5.2L8 8.3V15.2C8 20.1 11.4 24.1 16 26V5.2Z" fill="#E6A15C" fillOpacity="0.48" />
        <path d="M16 5.2L24 8.3V15.2C24 20.1 20.6 24.1 16 26V5.2Z" fill="rgba(9, 16, 42, 0.24)" />
        <circle cx="9.2" cy="9.8" r="1.1" fill="#FDE68A" />
        <circle cx="22.8" cy="9.8" r="1.1" fill="#FDE68A" />
        <circle cx="16" cy="15.5" r="4.2" fill="#9A4E14" stroke="#FED7AA" strokeWidth="1.4" />
        <circle cx="15" cy="14.5" r="1.5" fill="#FDE68A" />
      </svg>
    );
  }

  if (tier === 'silver') {
    return (
      <svg width={size} height={size} viewBox="0 0 32 32" fill="none" className={className} style={style} aria-hidden="true">
        <path
          d="M16 2.8L27.2 6.8L25.6 16C24.8 22.3 21.2 26.8 16 29C10.8 26.8 7.2 22.3 6.4 16L4.8 6.8L16 2.8Z"
          fill="#CBD5E1"
          stroke={OUTLINE}
          strokeWidth="2.6"
          strokeLinejoin="round"
          paintOrder="stroke fill"
        />
        <path d="M16 4.8L7.2 8L8.6 15.6C9.2 20.4 12.1 24.2 16 26.2V4.8Z" fill="#F1F5F9" fillOpacity="0.65" />
        <path d="M16 4.8L24.8 8L23.4 15.6C22.8 20.4 19.9 24.2 16 26.2V4.8Z" fill="rgba(9, 16, 42, 0.24)" />
        <path d="M10.5 11.8L16 15.6L21.5 11.8V15L16 18.8L10.5 15V11.8Z" fill="#1E40AF" stroke="#E0F2FE" strokeWidth="1" />
        <path d="M12.2 17.5L16 20.2L19.8 17.5" stroke="#F8FAFC" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    );
  }

  if (tier === 'gold') {
    return (
      <svg width={size} height={size} viewBox="0 0 32 32" fill="none" className={className} style={style} aria-hidden="true">
        <path
          d="M10 7.2L12.5 3L16 5.6L19.5 3L22 7.2H10Z"
          fill="#FEF08A"
          stroke={OUTLINE}
          strokeWidth="2.4"
          strokeLinejoin="round"
          paintOrder="stroke fill"
        />
        <path
          d="M16 6L26.8 9.6V16.4C26.8 22.6 22.1 27.1 16 29.2C9.9 27.1 5.2 22.6 5.2 16.4V9.6L16 6Z"
          fill="#FACC15"
          stroke={OUTLINE}
          strokeWidth="2.6"
          strokeLinejoin="round"
          paintOrder="stroke fill"
        />
        <path d="M16 8L7.4 11V16.2C7.4 21 11.1 24.7 16 26.6V8Z" fill="#FEF9C3" fillOpacity="0.45" />
        <path d="M16 8L24.6 11V16.2C24.6 21 20.9 24.7 16 26.6V8Z" fill="#B45309" fillOpacity="0.35" />
        <path
          d="M16 11.6L17.9 15.3L22 15.9L19 18.8L19.7 22.8L16 20.9L12.3 22.8L13 18.8L10 15.9L14.1 15.3L16 11.6Z"
          fill="#F8FAFC"
          stroke="#92400E"
          strokeWidth="1"
        />
      </svg>
    );
  }

  if (tier === 'diamond') {
    return (
      <svg width={size} height={size} viewBox="0 0 32 32" fill="none" className={className} style={style} aria-hidden="true">
        <path
          d="M16 2.6L27.5 11.5L23.5 24.2L16 29.4L8.5 24.2L4.5 11.5L16 2.6Z"
          fill="#38BDF8"
          stroke={OUTLINE}
          strokeWidth="2.6"
          strokeLinejoin="round"
          paintOrder="stroke fill"
        />
        <path d="M16 2.6L27.5 11.5L16 16.2L4.5 11.5L16 2.6Z" fill="#BAE6FD" fillOpacity="0.82" />
        <path d="M16 16.2L27.5 11.5L23.5 24.2L16 29.4V16.2Z" fill="#0369A1" fillOpacity="0.58" />
        <path d="M16 9.2L21.5 15.4L16 22.2L10.5 15.4L16 9.2Z" fill="#E0F2FE" stroke="#0284C7" strokeWidth="1.2" />
        <path d="M16 11.2L19 15.2L16 19.6L13 15.2L16 11.2Z" fill="#38BDF8" />
      </svg>
    );
  }

  if (tier === 'master') {
    return (
      <svg width={size} height={size} viewBox="0 0 32 32" fill="none" className={className} style={style} aria-hidden="true">
        <path
          d="M3 10.2L8.5 12V19.2L4.4 16.5L3 10.2ZM29 10.2L23.5 12V19.2L27.6 16.5L29 10.2Z"
          fill="#6EE7B7"
          stroke={OUTLINE}
          strokeWidth="2.4"
          strokeLinejoin="round"
          paintOrder="stroke fill"
        />
        <path
          d="M16 3.5L24.5 7.4V16C24.5 22 20.8 26.6 16 28.8C11.2 26.6 7.5 22 7.5 16V7.4L16 3.5Z"
          fill="#34D399"
          stroke={OUTLINE}
          strokeWidth="2.6"
          strokeLinejoin="round"
          paintOrder="stroke fill"
        />
        <path d="M16 5.6L22.5 8.6V15.8C22.5 20.5 19.7 24.3 16 26.2V5.6Z" fill="#047857" fillOpacity="0.48" />
        <path d="M16 9.8L20.4 15.6L16 22.2L11.6 15.6L16 9.8Z" fill="#A7F3D0" stroke="#065F46" strokeWidth="1.2" />
        <path d="M16 12.6L18.2 15.6L16 19.2L13.8 15.6L16 12.6Z" fill="#F8FAFC" />
      </svg>
    );
  }

  if (tier === 'grandmaster') {
    return (
      <svg width={size} height={size} viewBox="0 0 32 32" fill="none" className={className} style={style} aria-hidden="true">
        <path
          d="M2.2 8.5L9.2 10.4L8.8 20.4L3.8 16.4L2.2 8.5ZM29.8 8.5L22.8 10.4L23.2 20.4L28.2 16.4L29.8 8.5Z"
          fill="#FB923C"
          stroke={OUTLINE}
          strokeWidth="2.4"
          strokeLinejoin="round"
          paintOrder="stroke fill"
        />
        <path
          d="M16 2.8L20.5 6.4L24.8 7.6V16.4C24.8 22.2 21.1 26.8 16 29.2C10.9 26.8 7.2 22.2 7.2 16.4V7.6L11.5 6.4L16 2.8Z"
          fill="#FB7185"
          stroke={OUTLINE}
          strokeWidth="2.6"
          strokeLinejoin="round"
          paintOrder="stroke fill"
        />
        <path d="M16 5.2L22.6 9V16C22.6 20.8 19.8 24.6 16 26.6V5.2Z" fill="#9F1239" fillOpacity="0.52" />
        <path d="M16 9.8L20 14.5L16 22.4L12 14.5L16 9.8Z" fill="#FEF08A" stroke="#BE123C" strokeWidth="1.2" />
        <circle cx="16" cy="14.8" r="2" fill="#F8FAFC" />
      </svg>
    );
  }

  if (tier === 'legend') {
    return (
      <svg width={size} height={size} viewBox="0 0 32 32" fill="none" className={className} style={style} aria-hidden="true">
        <path
          d="M16 1.8L19.4 5.8L24.8 4.4L25.4 9.8L29.6 13L26.2 17.6L27.4 23L21.8 24.8L16 29.8L10.2 24.8L4.6 23L5.8 17.6L2.4 13L6.6 9.8L7.2 4.4L12.6 5.8L16 1.8Z"
          fill="#F59E0B"
          stroke={OUTLINE}
          strokeWidth="2.6"
          strokeLinejoin="round"
          paintOrder="stroke fill"
        />
        <path
          d="M16 5.6L23.8 9.2V16.2C23.8 21.3 20.5 25.1 16 27C11.5 25.1 8.2 21.3 8.2 16.2V9.2L16 5.6Z"
          fill="#FEF08A"
          stroke="#B45309"
          strokeWidth="1.4"
          strokeLinejoin="round"
        />
        <path d="M16 9.8L18.2 14L22.8 14.7L19.5 17.9L20.3 22.5L16 20.3L11.7 22.5L12.5 17.9L9.2 14.7L13.8 14L16 9.8Z" fill="#DC2626" stroke="#FDE047" strokeWidth="1" />
        <circle cx="16" cy="16" r="2" fill="#FFFBEB" />
      </svg>
    );
  }

  // Emperor (ultimate tier >= 4200 MMR): Celestial gold-platinum wings + triple spire crown + radiant star core
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" fill="none" className={className} style={style} aria-hidden="true">
      <path
        d="M1.8 7.5L8.6 9.4L9.2 20.8L3.4 16.2L1.8 7.5ZM30.2 7.5L23.4 9.4L22.8 20.8L28.6 16.2L30.2 7.5Z"
        fill="#FDE047"
        stroke={OUTLINE}
        strokeWidth="2.4"
        strokeLinejoin="round"
        paintOrder="stroke fill"
      />
      <path
        d="M9.6 7.2L12.2 2.4L16 5.6L19.8 2.4L22.4 7.2H9.6Z"
        fill="#FEF08A"
        stroke={OUTLINE}
        strokeWidth="2.4"
        strokeLinejoin="round"
        paintOrder="stroke fill"
      />
      <path
        d="M16 6L25 9.8L23.8 18.8C22.9 24 19.8 27.6 16 29.8C12.2 27.6 9.1 24 8.2 18.8L7 9.8L16 6Z"
        fill="#F8FAFC"
        stroke={OUTLINE}
        strokeWidth="2.6"
        strokeLinejoin="round"
        paintOrder="stroke fill"
      />
      <path d="M16 7.8L23 11L22 18.4C21.3 22.4 19 25.4 16 27.3V7.8Z" fill="#BAE6FD" fillOpacity="0.6" />
      <path d="M16 10.6L18.1 14.6L22.4 15.2L19.3 18.2L20 22.4L16 20.4L12 22.4L12.7 18.2L9.6 15.2L13.9 14.6L16 10.6Z" fill="#F59E0B" stroke="#92400E" strokeWidth="1" />
      <circle cx="16" cy="16.4" r="2.2" fill="#38BDF8" stroke="#FFFFFF" strokeWidth="0.9" />
    </svg>
  );
};

/** KuboClash Sculpted Block Emblem */
export const KuboCrest: React.FC<{ size?: number }> = ({ size = 46 }) => {
  const uid = React.useId().replace(/:/g, '');
  const bgGradId = `kcCrestBg_${uid}`;

  return (
    <svg width={size} height={size} viewBox="0 0 64 64" fill="none" aria-hidden="true">
      <defs>
        <linearGradient id={bgGradId} x1="8" y1="6" x2="56" y2="58" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#38BDF8" />
          <stop offset="55%" stopColor="#2563EB" />
          <stop offset="100%" stopColor="#1E1B4B" />
        </linearGradient>
      </defs>
      <rect x="4" y="4" width="56" height="56" rx="16" fill={`url(#${bgGradId})`} stroke="#BAE6FD" strokeWidth="2.5" />
      <rect x="13" y="14" width="17" height="17" rx="4.5" fill="#FBBF24" stroke="#FEF08A" strokeWidth="1.6" />
      <rect x="16" y="16.5" width="11" height="5" rx="2" fill="rgba(255,255,255,0.45)" />
      <rect x="34" y="14" width="17" height="17" rx="4.5" fill="#FB7185" stroke="#FECDD3" strokeWidth="1.6" />
      <rect x="37" y="16.5" width="11" height="5" rx="2" fill="rgba(255,255,255,0.45)" />
      <rect x="13" y="34" width="17" height="17" rx="4.5" fill="#34D399" stroke="#A7F3D0" strokeWidth="1.6" />
      <rect x="16" y="36.5" width="11" height="5" rx="2" fill="rgba(255,255,255,0.45)" />
      <rect x="34" y="34" width="17" height="17" rx="4.5" fill="#38BDF8" stroke="#BAE6FD" strokeWidth="1.6" />
      <path d="M42.5 37.5L44.2 40.9L48 41.4L45.2 44.1L45.9 47.8L42.5 46L39.1 47.8L39.8 44.1L37 41.4L40.8 40.9L42.5 37.5Z" fill="#FFF" />
    </svg>
  );
};

/**
 * Rich 3D glossy game-grade Ability Emblems (used in Shop, Bundles, and Play Arena)
 */
export const AbilityIconArt: React.FC<{
  type: 'rotate' | 'hold' | 'reroll' | 'bomb';
  size?: number;
}> = ({ type, size = 28 }) => {
  const uid = React.useId().replace(/:/g, '');
  const rotGradId = `kcAbRot_${uid}`;
  const holdGradId = `kcAbHold_${uid}`;
  const diceGradId = `kcAbDice_${uid}`;
  const bombGradId = `kcAbBomb_${uid}`;
  const bombOrbGradId = `kcAbBombOrb_${uid}`;

  if (type === 'rotate') {
    return (
      <svg width={size} height={size} viewBox="0 0 44 44" fill="none" aria-hidden="true">
        <defs>
          <linearGradient id={rotGradId} x1="6" y1="4" x2="38" y2="40" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#38BDF8" />
            <stop offset="100%" stopColor="#1D4ED8" />
          </linearGradient>
        </defs>
        <rect x="3" y="5" width="38" height="36" rx="12" fill="#0F296B" />
        <rect x="3" y="3" width="38" height="35" rx="12" fill={`url(#${rotGradId})`} stroke="#BAE6FD" strokeWidth="1.8" />
        <rect x="7" y="5.5" width="30" height="11" rx="5.5" fill="rgba(255,255,255,0.28)" />
        <path
          d="M31.5 21A9.5 9.5 0 1 1 28 13.7"
          stroke="#FFFFFF"
          strokeWidth="3.6"
          strokeLinecap="round"
        />
        <path d="M29.8 9.2L31.4 16.2L24.2 15.2L29.8 9.2Z" fill="#FEF08A" stroke="#FFFFFF" strokeWidth="1" strokeLinejoin="round" />
      </svg>
    );
  }
  if (type === 'hold') {
    return (
      <svg width={size} height={size} viewBox="0 0 44 44" fill="none" aria-hidden="true">
        <defs>
          <linearGradient id={holdGradId} x1="6" y1="4" x2="38" y2="40" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#60A5FA" />
            <stop offset="100%" stopColor="#1E40AF" />
          </linearGradient>
        </defs>
        <rect x="3" y="5" width="38" height="36" rx="12" fill="#0F2259" />
        <rect x="3" y="3" width="38" height="35" rx="12" fill={`url(#${holdGradId})`} stroke="#DBEAFE" strokeWidth="1.8" />
        <rect x="7" y="5.5" width="30" height="11" rx="5.5" fill="rgba(255,255,255,0.28)" />
        <rect x="11" y="13" width="22" height="16" rx="4.5" fill="#FDE047" stroke="#FFFBEB" strokeWidth="1.6" />
        <rect x="14" y="15.5" width="16" height="4" rx="2" fill="rgba(255,255,255,0.5)" />
        <path d="M22 17V25M18 21H26" stroke="#1E3A8A" strokeWidth="2.8" strokeLinecap="round" />
      </svg>
    );
  }
  if (type === 'reroll') {
    return (
      <svg width={size} height={size} viewBox="0 0 44 44" fill="none" aria-hidden="true">
        <defs>
          <linearGradient id={diceGradId} x1="6" y1="4" x2="38" y2="40" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#4ADE80" />
            <stop offset="100%" stopColor="#047857" />
          </linearGradient>
        </defs>
        <rect x="3" y="5" width="38" height="36" rx="12" fill="#064E3B" />
        <rect x="3" y="3" width="38" height="35" rx="12" fill={`url(#${diceGradId})`} stroke="#BBF7D0" strokeWidth="1.8" />
        <rect x="7" y="5.5" width="30" height="11" rx="5.5" fill="rgba(255,255,255,0.28)" />
        <rect x="11.5" y="10.5" width="21" height="20" rx="5" fill="#FFFBEB" stroke="#A7F3D0" strokeWidth="1.5" />
        <circle cx="17" cy="16" r="2.2" fill="#065F46" />
        <circle cx="27" cy="16" r="2.2" fill="#065F46" />
        <circle cx="22" cy="20.5" r="2.3" fill="#EA580C" />
        <circle cx="17" cy="25" r="2.2" fill="#065F46" />
        <circle cx="27" cy="25" r="2.2" fill="#065F46" />
      </svg>
    );
  }
  return (
    <svg width={size} height={size} viewBox="0 0 44 44" fill="none" aria-hidden="true">
      <defs>
        <linearGradient id={bombGradId} x1="6" y1="4" x2="38" y2="40" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FB923C" />
          <stop offset="100%" stopColor="#DC2626" />
        </linearGradient>
        <radialGradient id={bombOrbGradId} cx="0.35" cy="0.3" r="0.7">
          <stop offset="0%" stopColor="#475569" />
          <stop offset="55%" stopColor="#1E293B" />
          <stop offset="100%" stopColor="#09102A" />
        </radialGradient>
      </defs>
      <rect x="3" y="5" width="38" height="36" rx="12" fill="#7F1D1D" />
      <rect x="3" y="3" width="38" height="35" rx="12" fill={`url(#${bombGradId})`} stroke="#FED7AA" strokeWidth="1.8" />
      <rect x="7" y="5.5" width="30" height="10" rx="5" fill="rgba(255,255,255,0.28)" />
      <circle cx="20" cy="23.5" r="9.5" fill={`url(#${bombOrbGradId})`} stroke="#FDBA74" strokeWidth="1.5" />
      <ellipse cx="16.5" cy="19.5" rx="3" ry="1.8" transform="rotate(-30 16.5 19.5)" fill="rgba(255,255,255,0.45)" />
      <path d="M25.5 16L29.5 11.5" stroke="#FEF08A" strokeWidth="2.6" strokeLinecap="round" />
      <path d="M31.5 8L32.8 11L36 11.5L33.5 13.5L34.2 16.5L31.5 14.8L28.8 16.5L29.5 13.5L27 11.5L30.2 11L31.5 8Z" fill="#FEF08A" />
    </svg>
  );
};

/** Shop Category Mini Badges */
export const ShopCategoryArt: React.FC<{
  kind: 'bundles' | 'themes' | 'skins' | 'abilities';
  size?: number;
}> = ({ kind, size = 18 }) => {
  if (kind === 'bundles') {
    return (
      <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <rect x="3" y="8" width="18" height="12" rx="3" fill="#FBBF24" stroke="#FEF08A" strokeWidth="1.5" />
        <rect x="2" y="6" width="20" height="4.5" rx="2" fill="#F59E0B" stroke="#FEF08A" strokeWidth="1.3" />
        <rect x="10.2" y="6" width="3.6" height="14" fill="#EF4444" />
        <path d="M12 6C10.5 3.2 7 3.5 7.5 6H12ZM12 6C13.5 3.2 17 3.5 16.5 6H12Z" fill="#FB7185" />
      </svg>
    );
  }
  if (kind === 'themes') {
    return (
      <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <rect x="3" y="4" width="18" height="16" rx="4" fill="#1D4ED8" stroke="#93C5FD" strokeWidth="1.5" />
        <path d="M4 17L9.5 11L13.5 15L16.5 12L20 17V18C20 19.1 19.1 20 18 20H6C4.9 20 4 19.1 4 18V17Z" fill="#34D399" />
        <circle cx="16.5" cy="8.5" r="2.2" fill="#FDE047" />
      </svg>
    );
  }
  if (kind === 'skins') {
    return (
      <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <rect x="3" y="3" width="8.5" height="8.5" rx="2.5" fill="#38BDF8" stroke="#BAE6FD" strokeWidth="1.2" />
        <rect x="12.5" y="3" width="8.5" height="8.5" rx="2.5" fill="#FB7185" stroke="#FECDD3" strokeWidth="1.2" />
        <rect x="3" y="12.5" width="8.5" height="8.5" rx="2.5" fill="#FBBF24" stroke="#FEF08A" strokeWidth="1.2" />
        <rect x="12.5" y="12.5" width="8.5" height="8.5" rx="2.5" fill="#4ADE80" stroke="#BBF7D0" strokeWidth="1.2" />
      </svg>
    );
  }
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <circle cx="12" cy="12" r="9" fill="#F97316" stroke="#FED7AA" strokeWidth="1.5" />
      <path d="M13 5.5L7.5 13H12L11 18.5L16.5 11H12L13 5.5Z" fill="#FEF08A" />
    </svg>
  );
};

/** Crisp 2D Vector Royal Treasure Chest (Replaces legacy 3D PNG) */
export const Chest3DArt: React.FC<
  IconProps & { tier?: 'standard' | 'royal' | 'emperor' }
> = ({ size = 76, tier = 'standard', className, style }) => {
  const bodyColor = tier === 'emperor' ? '#be123c' : tier === 'royal' ? '#1d4ed8' : '#b45309';
  const lidColor = tier === 'emperor' ? '#e11d48' : tier === 'royal' ? '#2563eb' : '#d97706';
  const trimColor = tier === 'emperor' ? '#fef08a' : '#fde047';
  const trimDark = '#b45309';

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 96 96"
      fill="none"
      className={className}
      style={style}
      aria-hidden="true"
    >
      {/* Soft 2D Floor Shadow */}
      <ellipse cx="48" cy="83" rx="34" ry="7" fill="rgba(9, 16, 42, 0.42)" />

      {/* Sparkle Stars */}
      <path d="M16 20L18 25L23 27L18 29L16 34L14 29L9 27L14 25Z" fill="#FEF08A" />
      <path d="M81 18L82.5 22L86.5 23.5L82.5 25L81 29L79.5 25L75.5 23.5L79.5 22Z" fill="#7DD3FC" />

      {/* Overflowing Gold Coins Glow (Royal / Emperor) */}
      {tier !== 'standard' && (
        <g>
          <circle cx="34" cy="40" r="8" fill="#FDE047" stroke={OUTLINE} strokeWidth="3" />
          <circle cx="48" cy="36" r="9.5" fill="#FACC15" stroke={OUTLINE} strokeWidth="3" />
          <circle cx="62" cy="40" r="8" fill="#FDE047" stroke={OUTLINE} strokeWidth="3" />
          {tier === 'emperor' && (
            <polygon points="48,14 55,26 48,32 41,26" fill="#38BDF8" stroke={OUTLINE} strokeWidth="2.8" strokeLinejoin="round" />
          )}
        </g>
      )}

      {/* Chest Base */}
      <rect
        x="15"
        y="44"
        width="66"
        height="35"
        rx="8"
        fill={bodyColor}
        stroke={OUTLINE}
        strokeWidth="4.2"
        strokeLinejoin="round"
      />
      {/* Plank Lines */}
      <line x1="18" y1="56" x2="78" y2="56" stroke="rgba(9, 16, 42, 0.28)" strokeWidth="2.5" />
      <line x1="18" y1="68" x2="78" y2="68" stroke="rgba(9, 16, 42, 0.28)" strokeWidth="2.5" />

      {/* Chest Lid */}
      <path
        d="M14 44C14 28 24 22 48 22C72 22 82 28 82 44V49H14V44Z"
        fill={lidColor}
        stroke={OUTLINE}
        strokeWidth="4.2"
        strokeLinejoin="round"
      />
      {/* Lid Top Specular Highlight */}
      <path d="M24 31C32 27 42 26 52 26.5" stroke="rgba(255,255,255,0.48)" strokeWidth="3.5" strokeLinecap="round" />

      {/* Vertical Forged Gold Bands */}
      <rect x="24" y="24" width="9" height="54" rx="2" fill={trimColor} stroke={OUTLINE} strokeWidth="3.2" />
      <rect x="63" y="24" width="9" height="54" rx="2" fill={trimColor} stroke={OUTLINE} strokeWidth="3.2" />

      {/* Horizontal Rim Band */}
      <rect x="13" y="42" width="70" height="9" rx="3" fill={trimColor} stroke={OUTLINE} strokeWidth="3.5" />
      <rect x="16" y="48" width="64" height="2.5" fill={trimDark} opacity="0.45" />

      {/* Center Lock Crest */}
      <rect
        x="40"
        y="38"
        width="16"
        height="19"
        rx="5"
        fill="#FEF08A"
        stroke={OUTLINE}
        strokeWidth="3.5"
      />
      <circle cx="48" cy="46" r="2.8" fill={OUTLINE} />
      <path d="M48 48.5L46.5 53H49.5L48 48.5Z" fill={OUTLINE} />
    </svg>
  );
};

/** Crisp 2D Vector Faceted Diamond / Gem Icon (Replaces legacy 3D PNG) */
export const Gem3DArt: React.FC<IconProps> = ({ size = 68, className, style }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 96 96"
    fill="none"
    className={className}
    style={style}
    aria-hidden="true"
  >
    {/* Soft 2D Floor Shadow */}
    <ellipse cx="48" cy="83" rx="24" ry="6" fill="rgba(9, 16, 42, 0.38)" />

    {/* Sparkles */}
    <path d="M18 22L20 27L25 29L20 31L18 36L16 31L11 29L16 27Z" fill="#FEF08A" />
    <path d="M78 16L79.5 20L83.5 21.5L79.5 23L78 27L76.5 23L72.5 21.5L76.5 20Z" fill="#BAE6FD" />

    {/* Outer Diamond Silhouette */}
    <polygon
      points="28,20 68,20 84,40 48,79 12,40"
      fill="#0EA5E9"
      stroke={OUTLINE}
      strokeWidth="4.4"
      strokeLinejoin="round"
    />

    {/* Crisp 2D Cel-Shaded Facets */}
    {/* Top Crown Left */}
    <polygon points="28,20 48,20 34,40 12,40" fill="#7DD3FC" />
    {/* Top Crown Center */}
    <polygon points="48,20 68,20 62,40 34,40" fill="#BAE6FD" />
    {/* Top Crown Right */}
    <polygon points="68,20 84,40 62,40" fill="#38BDF8" />
    {/* Bottom Pavilion Left */}
    <polygon points="12,40 34,40 48,79" fill="#0284C7" />
    {/* Bottom Pavilion Center */}
    <polygon points="34,40 62,40 48,79" fill="#38BDF8" />
    {/* Bottom Pavilion Right */}
    <polygon points="62,40 84,40 48,79" fill="#0369A1" />

    {/* Inner Facet Lines */}
    <path
      d="M12 40H84M28 20L34 40L48 79L62 40L68 20M48 20L34 40M48 20L62 40"
      stroke={OUTLINE}
      strokeWidth="2.4"
      strokeLinejoin="round"
      opacity="0.72"
    />

    {/* Bright 2D Specular Glint */}
    <polygon points="33,24 44,24 38,35 28,35" fill="rgba(255, 255, 255, 0.72)" />
    <polygon
      points="28,20 68,20 84,40 48,79 12,40"
      fill="none"
      stroke={OUTLINE}
      strokeWidth="4.4"
      strokeLinejoin="round"
    />
  </svg>
);

/** Crisp 2D Vector No-Ads Shield Illustration */
const NoAds2DArt: React.FC<{ size?: number }> = ({ size = 82 }) => (
  <svg width={size} height={size} viewBox="0 0 96 96" fill="none" aria-hidden="true">
    <ellipse cx="48" cy="84" rx="26" ry="6" fill="rgba(9, 16, 42, 0.4)" />
    <path
      d="M48 12L78 23V47C78 65 65 77 48 83C31 77 18 65 18 47V23L48 12Z"
      fill="#0EA5E9"
      stroke={OUTLINE}
      strokeWidth="4.4"
      strokeLinejoin="round"
    />
    <path
      d="M48 19L71 27.5V46.5C71 60 61 70 48 75C35 70 25 60 25 46.5V27.5L48 19Z"
      fill="#0284C7"
    />
    <text
      x="48"
      y="54"
      textAnchor="middle"
      fill="#F8FAFC"
      fontFamily="'Baloo 2', 'Nunito', sans-serif"
      fontSize="24"
      fontWeight="900"
      stroke={OUTLINE}
      strokeWidth="3.2"
      paintOrder="stroke fill"
    >
      AD
    </text>
    <circle cx="48" cy="47" r="21" stroke="#FB7185" strokeWidth="5.5" />
    <line x1="33" y1="32" x2="63" y2="62" stroke="#FB7185" strokeWidth="5.5" strokeLinecap="round" />
    <path d="M21 17L23 21L27 22.5L23 24L21 28L19 24L15 22.5L19 21Z" fill="#FEF08A" />
  </svg>
);

/** Crisp 2D Vector Royal VIP Crown Medallion */
const RoyalVip2DArt: React.FC<{ size?: number }> = ({ size = 86 }) => (
  <svg width={size} height={size} viewBox="0 0 96 96" fill="none" aria-hidden="true">
    <ellipse cx="48" cy="84" rx="28" ry="6" fill="rgba(9, 16, 42, 0.42)" />
    <circle cx="48" cy="48" r="33" fill="#1D4ED8" stroke="#FDE047" strokeWidth="4.5" />
    <circle cx="48" cy="48" r="27" fill="#1E3A8A" stroke={OUTLINE} strokeWidth="2.5" />
    <path
      d="M25 56L22 35L36 44L48 27L60 44L74 35L71 56H25Z"
      fill="#FDE047"
      stroke={OUTLINE}
      strokeWidth="3.8"
      strokeLinejoin="round"
    />
    <rect x="25" y="55" width="46" height="8" rx="3.5" fill="#F59E0B" stroke={OUTLINE} strokeWidth="3.4" />
    <circle cx="48" cy="25" r="4" fill="#FB7185" stroke={OUTLINE} strokeWidth="2.4" />
    <circle cx="22" cy="33" r="3.4" fill="#38BDF8" stroke={OUTLINE} strokeWidth="2.2" />
    <circle cx="74" cy="33" r="3.4" fill="#34D399" stroke={OUTLINE} strokeWidth="2.2" />
    <path d="M77 17L78.8 21.5L83.5 23L78.8 24.5L77 29L75.2 24.5L70.5 23L75.2 21.5Z" fill="#FEF08A" />
  </svg>
);

/** Bespoke 2D Cartoon-Royal Artwork for All Non-Theme Shop Packs */
export const BundlePackArtwork: React.FC<{ bundleId: string }> = ({ bundleId }) => {
  if (bundleId === 'bundle_no_ads') {
    return <NoAds2DArt size={86} />;
  }

  if (bundleId === 'sub_royal_vip') {
    return <RoyalVip2DArt size={88} />;
  }

  if (bundleId === 'bundle_ability_boost' || bundleId === 'pack_ability_pro') {
    const iconSize = bundleId === 'pack_ability_pro' ? 42 : 38;
    return (
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8, zIndex: 2 }}>
        <AbilityIconArt type="rotate" size={iconSize} />
        <AbilityIconArt type="bomb" size={iconSize + 8} />
        <AbilityIconArt type="reroll" size={iconSize} />
      </div>
    );
  }

  if (bundleId === 'pack_trophies_chest') {
    return <Chest3DArt size={88} tier="standard" style={{ zIndex: 2 }} />;
  }

  if (bundleId === 'pack_trophies_royal') {
    return <Chest3DArt size={92} tier="royal" style={{ zIndex: 2 }} />;
  }

  if (bundleId === 'pack_trophies_emperor') {
    return <Chest3DArt size={98} tier="emperor" style={{ zIndex: 2 }} />;
  }

  // Trophy Gem Pack (pack_trophies_small) -> Crisp 2D Faceted Diamond
  return <Gem3DArt size={82} style={{ zIndex: 2 }} />;
};

/* ============================================================================
   UNIFIED 3D GAME VECTOR ICON FAMILY (Replaces all stock outline icons)
   Thick dark-navy outline (#0c183e), 135° top-left specular bevel, zero pure black
   ============================================================================ */

/** Arena / Home 3D Game Icon */
export const HomeGameIcon: React.FC<IconProps> = ({ size = 20, className, style, color = '#60A5FA' }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" className={className} style={style} aria-hidden="true">
    <path
      d="M4.5 10.5V19.5C4.5 20.6 5.4 21.5 6.5 21.5H17.5C18.6 21.5 19.5 20.6 19.5 19.5V10.5L12 4.5L4.5 10.5Z"
      fill={color}
      stroke={OUTLINE}
      strokeWidth="2.5"
      strokeLinejoin="round"
      paintOrder="stroke fill"
    />
    <path
      d="M2.5 11.2L12 3.2L21.5 11.2L19.8 13L12 6.6L4.2 13L2.5 11.2Z"
      fill="#FBBF24"
      stroke={OUTLINE}
      strokeWidth="2.5"
      strokeLinejoin="round"
      paintOrder="stroke fill"
    />
    <rect
      x="9.5"
      y="13.5"
      width="5"
      height="8"
      rx="1.5"
      fill="#FDE047"
      stroke={OUTLINE}
      strokeWidth="1.7"
      strokeLinejoin="round"
      paintOrder="stroke fill"
    />
    <path d="M5.6 9.5L12 4.3" stroke="rgba(255,255,255,0.62)" strokeWidth="1.4" strokeLinecap="round" />
  </svg>
);

/** Shop Bag 3D Game Icon */
export const ShopBagGameIcon: React.FC<IconProps> = ({ size = 20, className, style, color = '#38BDF8' }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" className={className} style={style} aria-hidden="true">
    <path d="M8.2 8V6.4C8.2 4.3 9.9 2.8 12 2.8C14.1 2.8 15.8 4.3 15.8 6.4V8" stroke={OUTLINE} strokeWidth="3.8" strokeLinecap="round" strokeLinejoin="round" />
    <path d="M8.2 8V6.4C8.2 4.3 9.9 2.8 12 2.8C14.1 2.8 15.8 4.3 15.8 6.4V8" stroke="#FDE047" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
    <path
      d="M4.5 8H19.5L20.6 19.2C20.7 20.5 19.7 21.6 18.4 21.6H5.6C4.3 21.6 3.3 20.5 3.4 19.2L4.5 8Z"
      fill={color}
      stroke={OUTLINE}
      strokeWidth="2.5"
      strokeLinejoin="round"
      paintOrder="stroke fill"
    />
    <path d="M6 10.2H15" stroke="rgba(255,255,255,0.58)" strokeWidth="1.8" strokeLinecap="round" />
    <polygon
      points="12,11.6 14.8,14.8 12,18 9.2,14.8"
      fill="#FDE047"
      stroke={OUTLINE}
      strokeWidth="1.6"
      strokeLinejoin="round"
      paintOrder="stroke fill"
    />
  </svg>
);

/** Classic Infinite 3D Loop Icon */
export const ClassicInfiniteIcon: React.FC<IconProps> = ({ size = 24, className, style, color = '#FFFFFF' }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" className={className} style={style} aria-hidden="true">
    <path
      d="M17.5 16.5C15.1 16.5 13.4 14.2 12 12C10.6 9.8 8.9 7.5 6.5 7.5C4.2 7.5 2.5 9.5 2.5 12C2.5 14.5 4.2 16.5 6.5 16.5C8.9 16.5 10.6 14.2 12 12C13.4 9.8 15.1 7.5 17.5 7.5C19.8 7.5 21.5 9.5 21.5 12C21.5 14.5 19.8 16.5 17.5 16.5Z"
      stroke={OUTLINE}
      strokeWidth="4.4"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <path
      d="M17.5 16.5C15.1 16.5 13.4 14.2 12 12C10.6 9.8 8.9 7.5 6.5 7.5C4.2 7.5 2.5 9.5 2.5 12C2.5 14.5 4.2 16.5 6.5 16.5C8.9 16.5 10.6 14.2 12 12C13.4 9.8 15.1 7.5 17.5 7.5C19.8 7.5 21.5 9.5 21.5 12C21.5 14.5 19.8 16.5 17.5 16.5Z"
      stroke={color}
      strokeWidth="2.4"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

/** Adventure Folded Map 3D Icon */
export const AdventureMapIcon: React.FC<IconProps> = ({ size = 22, className, style, color = '#FEF08A' }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" className={className} style={style} aria-hidden="true">
    <path d="M3 6.2L9 3.8L15 6.2L21 3.8V17.8L15 20.2L9 17.8L3 20.2V6.2Z" fill={color} stroke={OUTLINE} strokeWidth="1.9" strokeLinejoin="round" />
    <path d="M9 3.8V17.8M15 6.2V20.2" stroke={OUTLINE} strokeWidth="1.5" />
    <path d="M4.5 7.3L8.2 5.8" stroke="rgba(255,255,255,0.72)" strokeWidth="1.4" strokeLinecap="round" />
    <circle cx="12" cy="11.5" r="2.1" fill="#FB7185" stroke={OUTLINE} strokeWidth="1.3" />
  </svg>
);

/** Award Medal / Ribbon 3D Icon */
export const AwardMedalIcon: React.FC<IconProps> = ({ size = 16, className, style, color = '#FBBF24' }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" className={className} style={style} aria-hidden="true">
    <path
      d="M8.5 13.5L7 21.5L12 19L17 21.5L15.5 13.5"
      fill="#EF4444"
      stroke={OUTLINE}
      strokeWidth="2.4"
      strokeLinejoin="round"
      paintOrder="stroke fill"
    />
    <circle
      cx="12"
      cy="9.5"
      r="6.2"
      fill={color}
      stroke={OUTLINE}
      strokeWidth="2.5"
      paintOrder="stroke fill"
    />
    <path d="M8.4 6.6C9.5 5.4 11 5 12.6 5.2" stroke="rgba(255,255,255,0.68)" strokeWidth="1.4" strokeLinecap="round" />
    <circle cx="12" cy="9.5" r="2.2" fill="#FEF9C3" />
  </svg>
);

/** Flame Streak 3D Icon */
export const FlameStreakIcon: React.FC<IconProps> = ({ size = 16, className, style, color = '#FB923C' }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" className={className} style={style} aria-hidden="true">
    <path
      d="M12.5 2.5C12.5 2.5 18.5 7.2 18.5 13.4C18.5 17.5 15.6 20.8 12 20.8C8.4 20.8 5.5 17.7 5.5 13.8C5.5 11.1 7.1 8.8 8.6 7.5C8.5 9.2 9.4 10.4 10.4 10.8C9.8 8.3 10.8 4.8 12.5 2.5Z"
      fill={color}
      stroke={OUTLINE}
      strokeWidth="1.8"
      strokeLinejoin="round"
    />
    <path
      d="M12.2 12.2C13.9 13.4 14.8 15 14.5 16.8C14.2 18.3 13.2 19.2 12 19.2C10.5 19.2 9.5 18 9.5 16.5C9.5 14.8 10.6 13.3 12.2 12.2Z"
      fill="#FEF08A"
    />
  </svg>
);

/** Sparkle Star Magic 3D Icon */
export const SparkleMagicIcon: React.FC<IconProps> = ({ size = 16, className, style, color = '#34D399' }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" className={className} style={style} aria-hidden="true">
    <path
      d="M11 3L13.2 8.8L19 11L13.2 13.2L11 19L8.8 13.2L3 11L8.8 8.8L11 3Z"
      fill={color}
      stroke={OUTLINE}
      strokeWidth="1.8"
      strokeLinejoin="round"
    />
    <path d="M18.5 4L19.4 6.2L21.5 7L19.4 7.8L18.5 10L17.6 7.8L15.5 7L17.6 6.2L18.5 4Z" fill="#FDE047" stroke={OUTLINE} strokeWidth="1.2" strokeLinejoin="round" />
    <path d="M10.2 6.5L11 8.8" stroke="rgba(255,255,255,0.68)" strokeWidth="1.3" strokeLinecap="round" />
  </svg>
);

/** Timer Clock 3D Icon */
export const TimerClockIcon: React.FC<IconProps> = ({ size = 16, className, style, color = '#FBBF24' }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" className={className} style={style} aria-hidden="true">
    <rect x="9.5" y="2.2" width="5" height="2.4" rx="1.2" fill="#FDE047" stroke={OUTLINE} strokeWidth="1.5" />
    <circle cx="12" cy="13" r="8" fill={color} stroke={OUTLINE} strokeWidth="1.9" />
    <circle cx="12" cy="13" r="5.3" fill="#F8FAFC" fillOpacity="0.88" />
    <path d="M12 9.4V13.2L14.8 14.8" stroke={OUTLINE} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    <path d="M7.8 8.5C9 7.3 10.6 6.8 12 6.8" stroke="rgba(255,255,255,0.72)" strokeWidth="1.3" strokeLinecap="round" />
  </svg>
);

/** Arrow Back 3D Icon */
export const ArrowBackIcon: React.FC<IconProps> = ({ size = 20, className, style, color = '#F8FAFC' }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" className={className} style={style} aria-hidden="true">
    <path
      d="M11 5.5L4.5 12L11 18.5V14.5H19.5V9.5H11V5.5Z"
      fill={color}
      stroke={OUTLINE}
      strokeWidth="1.9"
      strokeLinejoin="round"
    />
    <path d="M6.8 11.2L10 8" stroke="rgba(255,255,255,0.65)" strokeWidth="1.3" strokeLinecap="round" />
  </svg>
);

/** Pause Bars 3D Icon */
export const PauseBarsIcon: React.FC<IconProps> = ({ size = 20, className, style, color = '#F8FAFC' }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" className={className} style={style} aria-hidden="true">
    <rect x="5.5" y="4.5" width="5" height="15" rx="2" fill={color} stroke={OUTLINE} strokeWidth="1.9" />
    <rect x="13.5" y="4.5" width="5" height="15" rx="2" fill={color} stroke={OUTLINE} strokeWidth="1.9" />
    <path d="M7.2 6.8V11.2M15.2 6.8V11.2" stroke="rgba(255,255,255,0.6)" strokeWidth="1.2" strokeLinecap="round" />
  </svg>
);

/** Play Arrow 3D Icon */
export const PlayArrowIcon: React.FC<IconProps> = ({ size = 18, className, style, color = '#FDE047' }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" className={className} style={style} aria-hidden="true">
    <path
      d="M6.5 4.5L19.5 12L6.5 19.5V4.5Z"
      fill={color}
      stroke={OUTLINE}
      strokeWidth="2"
      strokeLinejoin="round"
    />
    <path d="M8.5 7.4L14.5 10.9" stroke="rgba(255,255,255,0.65)" strokeWidth="1.5" strokeLinecap="round" />
  </svg>
);

/** Settings Gear 3D Icon */
export const SettingsGearIcon: React.FC<IconProps> = ({ size = 20, className, style, color = '#93C5FD' }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" className={className} style={style} aria-hidden="true">
    <path
      d="M10.2 3H13.8L14.5 5.4C15.2 5.7 15.8 6 16.4 6.5L18.7 5.7L20.5 8.8L18.7 10.5C18.8 11 18.9 11.5 18.9 12C18.9 12.5 18.8 13 18.7 13.5L20.5 15.2L18.7 18.3L16.4 17.5C15.8 18 15.2 18.3 14.5 18.6L13.8 21H10.2L9.5 18.6C8.8 18.3 8.2 18 7.6 17.5L5.3 18.3L3.5 15.2L5.3 13.5C5.2 13 5.1 12.5 5.1 12C5.1 11.5 5.2 11 5.3 10.5L3.5 8.8L5.3 5.7L7.6 6.5C8.2 6 8.8 5.7 9.5 5.4L10.2 3Z"
      fill={color}
      stroke={OUTLINE}
      strokeWidth="1.8"
      strokeLinejoin="round"
    />
    <circle cx="12" cy="12" r="3.2" fill="#F8FAFC" stroke={OUTLINE} strokeWidth="1.7" />
  </svg>
);

/** Sound On 3D Speaker Icon */
export const SoundOnIcon: React.FC<IconProps> = ({ size = 18, className, style, color = '#F8FAFC' }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" className={className} style={style} aria-hidden="true">
    <path d="M3.5 9.2H7.5L13 4.8V19.2L7.5 14.8H3.5V9.2Z" fill={color} stroke={OUTLINE} strokeWidth="1.8" strokeLinejoin="round" />
    <path d="M16.2 8.6C17.4 9.6 18 10.7 18 12C18 13.3 17.4 14.4 16.2 15.4" stroke="#FDE047" strokeWidth="2.2" strokeLinecap="round" />
    <path d="M18.6 6.2C20.5 7.8 21.5 9.8 21.5 12C21.5 14.2 20.5 16.2 18.6 17.8" stroke="#38BDF8" strokeWidth="2.2" strokeLinecap="round" />
  </svg>
);

/** Sound Off 3D Muted Speaker Icon */
export const SoundOffIcon: React.FC<IconProps> = ({ size = 18, className, style, color = '#CBD5E1' }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" className={className} style={style} aria-hidden="true">
    <path d="M3.5 9.2H7.5L13 4.8V19.2L7.5 14.8H3.5V9.2Z" fill={color} stroke={OUTLINE} strokeWidth="1.8" strokeLinejoin="round" />
    <path d="M16.2 9.2L20.8 14.8M20.8 9.2L16.2 14.8" stroke="#FB7185" strokeWidth="2.4" strokeLinecap="round" />
  </svg>
);

/** Music Note 3D Icon */
export const MusicNoteIcon: React.FC<IconProps> = ({ size = 18, className, style, color = '#FDE047' }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" className={className} style={style} aria-hidden="true">
    <path d="M9.5 17V6.2L19.5 4.2V15" stroke={OUTLINE} strokeWidth="3.6" strokeLinecap="round" strokeLinejoin="round" />
    <path d="M9.5 17V6.2L19.5 4.2V15" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    <circle cx="7" cy="17.2" r="3" fill={color} stroke={OUTLINE} strokeWidth="1.8" />
    <circle cx="17" cy="15.2" r="3" fill={color} stroke={OUTLINE} strokeWidth="1.8" />
  </svg>
);

/** Haptic Vibration 3D Icon */
export const VibrateIcon: React.FC<IconProps> = ({ size = 18, className, style, color = '#38BDF8' }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" className={className} style={style} aria-hidden="true">
    <rect x="7.5" y="4" width="9" height="16" rx="2.5" fill={color} stroke={OUTLINE} strokeWidth="1.8" />
    <rect x="10.2" y="16.5" width="3.6" height="1.4" rx="0.7" fill="#F8FAFC" />
    <path d="M4.2 8.5L2.8 10.5L4.2 12.5L2.8 14.5M19.8 8.5L21.2 10.5L19.8 12.5L21.2 14.5" stroke="#FDE047" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

/** Close Cross 3D Icon */
export const CloseCrossIcon: React.FC<IconProps> = ({ size = 18, className, style, color = '#FFFFFF' }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" className={className} style={style} aria-hidden="true">
    <path d="M6.5 6.5L17.5 17.5M17.5 6.5L6.5 17.5" stroke={OUTLINE} strokeWidth="4.4" strokeLinecap="round" />
    <path d="M6.5 6.5L17.5 17.5M17.5 6.5L6.5 17.5" stroke={color} strokeWidth="2.5" strokeLinecap="round" />
  </svg>
);

/** Check Tick 3D Icon */
export const CheckTickIcon: React.FC<IconProps> = ({ size = 16, className, style, color = '#4ADE80' }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" className={className} style={style} aria-hidden="true">
    <path d="M5 12.5L9.8 17.2L19 7.5" stroke={OUTLINE} strokeWidth="4.6" strokeLinecap="round" strokeLinejoin="round" />
    <path d="M5 12.5L9.8 17.2L19 7.5" stroke={color} strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

/** Lock Pad 3D Icon */
export const LockPadIcon: React.FC<IconProps> = ({ size = 16, className, style, color = '#94A3B8' }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" className={className} style={style} aria-hidden="true">
    <path d="M7.5 10.5V7.8C7.5 5.2 9.5 3.3 12 3.3C14.5 3.3 16.5 5.2 16.5 7.8V10.5" stroke={OUTLINE} strokeWidth="3.2" strokeLinecap="round" />
    <path d="M7.5 10.5V7.8C7.5 5.2 9.5 3.3 12 3.3C14.5 3.3 16.5 5.2 16.5 7.8V10.5" stroke="#E2E8F0" strokeWidth="1.6" strokeLinecap="round" />
    <rect x="5" y="10" width="14" height="10.8" rx="3" fill={color} stroke={OUTLINE} strokeWidth="1.9" />
    <circle cx="12" cy="15.2" r="1.7" fill={OUTLINE} />
    <path d="M7 12.2H14" stroke="rgba(255,255,255,0.52)" strokeWidth="1.4" strokeLinecap="round" />
  </svg>
);

/** Copy Scroll 3D Icon */
export const CopyScrollIcon: React.FC<IconProps> = ({ size = 16, className, style, color = '#93C5FD' }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" className={className} style={style} aria-hidden="true">
    <rect x="8" y="4" width="11.5" height="13.5" rx="2.5" fill={color} stroke={OUTLINE} strokeWidth="1.8" />
    <rect x="4.5" y="7.5" width="11.5" height="13.5" rx="2.5" fill="#F8FAFC" stroke={OUTLINE} strokeWidth="1.8" />
    <path d="M7.5 12H13M7.5 15.5H11.5" stroke={OUTLINE} strokeWidth="1.6" strokeLinecap="round" />
  </svg>
);

/** Share Nodes 3D Icon */
export const ShareNodesIcon: React.FC<IconProps> = ({ size = 18, className, style, color = '#38BDF8' }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" className={className} style={style} aria-hidden="true">
    <path d="M16 6.5L8 11.2M16 17.5L8 12.8" stroke={OUTLINE} strokeWidth="3.2" strokeLinecap="round" />
    <path d="M16 6.5L8 11.2M16 17.5L8 12.8" stroke="#BAE6FD" strokeWidth="1.6" strokeLinecap="round" />
    <circle cx="17.5" cy="6" r="3" fill={color} stroke={OUTLINE} strokeWidth="1.8" />
    <circle cx="6.5" cy="12" r="3" fill="#FBBF24" stroke={OUTLINE} strokeWidth="1.8" />
    <circle cx="17.5" cy="18" r="3" fill={color} stroke={OUTLINE} strokeWidth="1.8" />
  </svg>
);

/** Users Duo 3D Icon */
export const UsersDuoIcon: React.FC<IconProps> = ({ size = 18, className, style, color = '#60A5FA' }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" className={className} style={style} aria-hidden="true">
    <circle cx="16.2" cy="8.2" r="2.7" fill="#FBBF24" stroke={OUTLINE} strokeWidth="1.7" />
    <path d="M13.8 18.5C14.2 15.5 15.7 13.8 18 13.8C20 13.8 21.2 15.2 21.5 18.5H13.8Z" fill="#FBBF24" stroke={OUTLINE} strokeWidth="1.7" strokeLinejoin="round" />
    <circle cx="9.2" cy="7.6" r="3.4" fill={color} stroke={OUTLINE} strokeWidth="1.8" />
    <path d="M3.2 19.2C3.7 15.3 6 13.2 9.2 13.2C12.4 13.2 14.7 15.3 15.2 19.2H3.2Z" fill={color} stroke={OUTLINE} strokeWidth="1.8" strokeLinejoin="round" />
  </svg>
);

/** Plus Add 3D Icon */
export const PlusAddIcon: React.FC<IconProps> = ({ size = 18, className, style, color = '#4ADE80' }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" className={className} style={style} aria-hidden="true">
    <circle cx="12" cy="12" r="9" fill={color} stroke={OUTLINE} strokeWidth="1.9" />
    <path d="M12 7.5V16.5M7.5 12H16.5" stroke="#FFFFFF" strokeWidth="2.6" strokeLinecap="round" />
  </svg>
);

/** Rotate Piece 3D Icon */
export const RotatePieceIcon: React.FC<IconProps> = ({ size = 18, className, style, color = '#38BDF8' }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" className={className} style={style} aria-hidden="true">
    <path d="M4.5 11.5A7.5 7.5 0 1 1 8 17.8" stroke={OUTLINE} strokeWidth="4.2" strokeLinecap="round" />
    <path d="M4.5 11.5A7.5 7.5 0 1 1 8 17.8" stroke={color} strokeWidth="2.4" strokeLinecap="round" />
    <path d="M3.5 6.8L4.2 12.6L9.8 11.4L3.5 6.8Z" fill="#FDE047" stroke={OUTLINE} strokeWidth="1.5" strokeLinejoin="round" />
  </svg>
);

/** Refresh Tray 3D Icon */
export const RefreshTrayIcon: React.FC<IconProps> = ({ size = 18, className, style, color = '#4ADE80' }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" className={className} style={style} aria-hidden="true">
    <path d="M5 10A7.2 7.2 0 0 1 17.5 7.2M19 14A7.2 7.2 0 0 1 6.5 16.8" stroke={OUTLINE} strokeWidth="3.8" strokeLinecap="round" />
    <path d="M5 10A7.2 7.2 0 0 1 17.5 7.2M19 14A7.2 7.2 0 0 1 6.5 16.8" stroke={color} strokeWidth="2.2" strokeLinecap="round" />
    <path d="M18.2 4.2L18.4 8.6L14 8.4L18.2 4.2Z" fill="#FDE047" stroke={OUTLINE} strokeWidth="1.3" strokeLinejoin="round" />
    <path d="M5.8 19.8L5.6 15.4L10 15.6L5.8 19.8Z" fill="#FDE047" stroke={OUTLINE} strokeWidth="1.3" strokeLinejoin="round" />
  </svg>
);

/** Shield Protect / Fair Seed 3D Icon */
export const ShieldProtectIcon: React.FC<IconProps> = ({ size = 16, className, style, color = '#34D399' }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" className={className} style={style} aria-hidden="true">
    <path
      d="M12 2.8L20 5.8V11.6C20 16.6 16.6 20.1 12 21.6C7.4 20.1 4 16.6 4 11.6V5.8L12 2.8Z"
      fill={color}
      stroke={OUTLINE}
      strokeWidth="1.8"
      strokeLinejoin="round"
    />
    <path d="M8.5 12L11 14.5L15.8 9.2" stroke="#FFFFFF" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

/** Chevron Right 3D Icon */
export const ChevronRightIcon: React.FC<IconProps> = ({ size = 16, className, style, color = '#1D4ED8' }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" className={className} style={style} aria-hidden="true">
    <path d="M9 5.5L15.5 12L9 18.5" stroke={OUTLINE} strokeWidth="4.4" strokeLinecap="round" strokeLinejoin="round" />
    <path d="M9 5.5L15.5 12L9 18.5" stroke={color} strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

/** Bell Alert 3D Icon */
export const BellAlertIcon: React.FC<IconProps> = ({ size = 18, className, style, color = '#FBBF24' }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" className={className} style={style} aria-hidden="true">
    <path d="M6.5 14.5V10C6.5 6.8 8.8 4.4 12 4.4C15.2 4.4 17.5 6.8 17.5 10V14.5L19.5 17H4.5L6.5 14.5Z" fill={color} stroke={OUTLINE} strokeWidth="1.8" strokeLinejoin="round" />
    <path d="M10 17.5C10.3 19.1 11.1 20 12 20C12.9 20 13.7 19.1 14 17.5" stroke={OUTLINE} strokeWidth="1.8" strokeLinecap="round" />
    <path d="M8.5 9.2C9 7.6 10.2 6.8 11.5 6.5" stroke="rgba(255,255,255,0.68)" strokeWidth="1.4" strokeLinecap="round" />
  </svg>
);

/** Crown Tier 3D Icon */
export const CrownTierIcon: React.FC<IconProps> = ({ size = 18, className, style, color = '#FACC15' }) => (
  <CrownArt size={size} className={className} style={style} color={color} />
);

/** Calendar Gift 3D Icon */
export const CalendarGiftIcon: React.FC<IconProps> = ({ size = 18, className, style, color = '#38BDF8' }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" className={className} style={style} aria-hidden="true">
    <rect x="3.5" y="5" width="17" height="15.5" rx="3.2" fill="#E2E8F0" stroke={OUTLINE} strokeWidth="1.8" />
    <path d="M3.5 8.2C3.5 6.4 4.9 5 6.7 5H17.3C19.1 5 20.5 6.4 20.5 8.2V10H3.5V8.2Z" fill={color} stroke={OUTLINE} strokeWidth="1.8" />
    <path d="M8 3.2V6.2M16 3.2V6.2" stroke={OUTLINE} strokeWidth="2.2" strokeLinecap="round" />
    <path d="M12 12L13.1 14.3L15.6 14.7L13.8 16.4L14.2 18.8L12 17.6L9.8 18.8L10.2 16.4L8.4 14.7L10.9 14.3L12 12Z" fill="#F59E0B" stroke={OUTLINE} strokeWidth="1.1" strokeLinejoin="round" />
  </svg>
);

/** Globe World 3D Icon */
export const GlobeWorldIcon: React.FC<IconProps> = ({ size = 16, className, style, color = '#38BDF8' }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" className={className} style={style} aria-hidden="true">
    <circle cx="12" cy="12" r="8.8" fill={color} stroke={OUTLINE} strokeWidth="1.8" />
    <ellipse cx="12" cy="12" rx="4.2" ry="8.5" stroke={OUTLINE} strokeWidth="1.4" />
    <path d="M3.6 12H20.4M5 8.2H19M5 15.8H19" stroke={OUTLINE} strokeWidth="1.3" />
    <path d="M7.5 6.2C9 5.1 10.6 4.6 12 4.6" stroke="rgba(255,255,255,0.68)" strokeWidth="1.3" strokeLinecap="round" />
  </svg>
);

/** Maximize / Open Window 3D Icon */
export const MaximizeWindowIcon: React.FC<IconProps> = ({ size = 16, className, style, color = '#F8FAFC' }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" className={className} style={style} aria-hidden="true">
    <path d="M14.5 4.5H19.5V9.5M19 5L13.5 10.5M9.5 19.5H4.5V14.5M5 19L10.5 13.5" stroke={OUTLINE} strokeWidth="3.8" strokeLinecap="round" strokeLinejoin="round" />
    <path d="M14.5 4.5H19.5V9.5M19 5L13.5 10.5M9.5 19.5H4.5V14.5M5 19L10.5 13.5" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

/** Minimize Window 3D Icon */
export const MinimizeWindowIcon: React.FC<IconProps> = ({ size = 16, className, style, color = '#F8FAFC' }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" className={className} style={style} aria-hidden="true">
    <path d="M4.5 14.5H9.5V19.5M9 15L3.8 20.2M19.5 9.5H14.5V4.5M15 9L20.2 3.8" stroke={OUTLINE} strokeWidth="3.8" strokeLinecap="round" strokeLinejoin="round" />
    <path d="M4.5 14.5H9.5V19.5M9 15L3.8 20.2M19.5 9.5H14.5V4.5M15 9L20.2 3.8" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

/** Send Invite 3D Paper Plane Icon */
export const SendInviteIcon: React.FC<IconProps> = ({ size = 14, className, style, color = '#FDE047' }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" className={className} style={style} aria-hidden="true">
    <path d="M3.5 11.2L20.5 4L15.2 20.5L11.2 13.8L3.5 11.2Z" fill={color} stroke={OUTLINE} strokeWidth="1.8" strokeLinejoin="round" />
    <path d="M20.5 4L11.2 13.8" stroke={OUTLINE} strokeWidth="1.6" strokeLinecap="round" />
  </svg>
);

/** Pin Badge 3D Icon */
export const PinBadgeIcon: React.FC<IconProps> = ({ size = 14, className, style, color = '#FBBF24' }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" className={className} style={style} aria-hidden="true">
    <path d="M8 4.5H16L14.8 10.5L17.5 13.5H6.5L9.2 10.5L8 4.5Z" fill={color} stroke={OUTLINE} strokeWidth="1.8" strokeLinejoin="round" />
    <path d="M12 13.5V20.5" stroke={OUTLINE} strokeWidth="2.4" strokeLinecap="round" />
  </svg>
);

/** User Add 3D Icon */
export const UserAddIcon: React.FC<IconProps> = ({ size = 18, className, style, color = '#38BDF8' }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" className={className} style={style} aria-hidden="true">
    <circle cx="9.5" cy="7.8" r="3.4" fill={color} stroke={OUTLINE} strokeWidth="1.8" />
    <path d="M3.5 19.2C4 15.4 6.2 13.4 9.5 13.4C12.8 13.4 15 15.4 15.5 19.2H3.5Z" fill={color} stroke={OUTLINE} strokeWidth="1.8" strokeLinejoin="round" />
    <path d="M18.5 8.5V14.5M15.5 11.5H21.5" stroke={OUTLINE} strokeWidth="3.8" strokeLinecap="round" />
    <path d="M18.5 8.5V14.5M15.5 11.5H21.5" stroke="#4ADE80" strokeWidth="2.2" strokeLinecap="round" />
  </svg>
);

/** User Remove 3D Icon */
export const UserRemoveIcon: React.FC<IconProps> = ({ size = 16, className, style, color = '#FB7185' }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" className={className} style={style} aria-hidden="true">
    <circle cx="9.5" cy="7.8" r="3.4" fill="#93C5FD" stroke={OUTLINE} strokeWidth="1.8" />
    <path d="M3.5 19.2C4 15.4 6.2 13.4 9.5 13.4C12.8 13.4 15 15.4 15.5 19.2H3.5Z" fill="#93C5FD" stroke={OUTLINE} strokeWidth="1.8" strokeLinejoin="round" />
    <path d="M15.5 11.5H21.5" stroke={OUTLINE} strokeWidth="3.8" strokeLinecap="round" />
    <path d="M15.5 11.5H21.5" stroke={color} strokeWidth="2.2" strokeLinecap="round" />
  </svg>
);

/** Trend Up / Rank Progression 3D Icon */
export const TrendUpIcon: React.FC<IconProps> = ({ size = 18, className, style, color = '#4ADE80' }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" className={className} style={style} aria-hidden="true">
    <path d="M3.5 17L9.5 11L13.5 14.8L20.5 7.5M15.5 7.5H20.5V12.5" stroke={OUTLINE} strokeWidth="4.2" strokeLinecap="round" strokeLinejoin="round" />
    <path d="M3.5 17L9.5 11L13.5 14.8L20.5 7.5M15.5 7.5H20.5V12.5" stroke={color} strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

/** Film / Rewarded Video 3D Icon (Pass 5B ready) */
export const FilmRewardIcon: React.FC<IconProps> = ({ size = 18, className, style, color = '#FBBF24' }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" className={className} style={style} aria-hidden="true">
    <rect x="3" y="5" width="18" height="14" rx="3" fill={color} stroke={OUTLINE} strokeWidth="1.9" />
    <path d="M7.5 5V19M16.5 5V19" stroke={OUTLINE} strokeWidth="1.6" />
    <path d="M10.5 9.2L15 12L10.5 14.8V9.2Z" fill="#FFFFFF" stroke={OUTLINE} strokeWidth="1.3" strokeLinejoin="round" />
  </svg>
);

/** Eye Preview 3D Icon (Pass 5B ready) */
export const EyePreviewIcon: React.FC<IconProps> = ({ size = 18, className, style, color = '#38BDF8' }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" className={className} style={style} aria-hidden="true">
    <path d="M2.5 12C4.6 7.8 8.1 5.8 12 5.8C15.9 5.8 19.4 7.8 21.5 12C19.4 16.2 15.9 18.2 12 18.2C8.1 18.2 4.6 16.2 2.5 12Z" fill="#F8FAFC" stroke={OUTLINE} strokeWidth="1.9" strokeLinejoin="round" />
    <circle cx="12" cy="12" r="3.4" fill={color} stroke={OUTLINE} strokeWidth="1.7" />
    <circle cx="11" cy="11" r="1" fill="#F8FAFC" />
  </svg>
);

/** 1v1 VS Expressive 3D Emote Emblem */
export const VsEmoteArt: React.FC<IconProps & { emoteId: 'applause' | 'fire' | 'sweat' | 'gg' }> = ({
  size = 20,
  emoteId,
  className,
  style,
}) => {
  if (emoteId === 'applause') {
    return (
      <svg width={size} height={size} viewBox="0 0 24 24" fill="none" className={className} style={style} aria-hidden="true">
        <circle cx="12" cy="12.5" r="8.5" fill="#38BDF8" stroke={OUTLINE} strokeWidth="1.9" />
        <path d="M8.2 12.2L10.8 14.8L16.2 9.4" stroke="#F8FAFC" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M12 2.4V4.4M5.2 5.2L6.6 6.6M18.8 5.2L17.4 6.6" stroke="#FDE047" strokeWidth="2.1" strokeLinecap="round" />
      </svg>
    );
  }
  if (emoteId === 'fire') {
    return (
      <svg width={size} height={size} viewBox="0 0 24 24" fill="none" className={className} style={style} aria-hidden="true">
        <path
          d="M12.4 2.6C13.3 6.2 18.8 8.2 18.8 13.8C18.8 17.9 15.8 21 12 21C8.2 21 5.2 17.9 5.2 13.8C5.2 10.6 7.1 8.4 8.5 7C8.4 9.1 9.4 10.2 10.5 10.4C9.8 7.4 10.8 4.4 12.4 2.6Z"
          fill="#F97316"
          stroke={OUTLINE}
          strokeWidth="1.9"
          strokeLinejoin="round"
        />
        <path
          d="M12 11.4C13.4 12.8 15 14 15 16.2C15 18 13.7 19.2 12 19.2C10.3 19.2 9 18 9 16.2C9 14.4 10.4 12.9 12 11.4Z"
          fill="#FDE047"
          stroke={OUTLINE}
          strokeWidth="1.3"
        />
      </svg>
    );
  }
  if (emoteId === 'sweat') {
    return (
      <svg width={size} height={size} viewBox="0 0 24 24" fill="none" className={className} style={style} aria-hidden="true">
        <circle cx="11.5" cy="13" r="8.2" fill="#FBBF24" stroke={OUTLINE} strokeWidth="1.9" />
        <circle cx="8.8" cy="11.5" r="1.3" fill={OUTLINE} />
        <circle cx="14.2" cy="11.5" r="1.3" fill={OUTLINE} />
        <path d="M8.5 16.2C9.6 14.9 13.4 14.9 14.5 16.2" stroke={OUTLINE} strokeWidth="2" strokeLinecap="round" />
        <path
          d="M18.6 3.5C20.2 6.1 21.2 7.8 21.2 9.4C21.2 10.9 20 12.1 18.6 12.1C17.2 12.1 16 10.9 16 9.4C16 7.8 17 6.1 18.6 3.5Z"
          fill="#38BDF8"
          stroke={OUTLINE}
          strokeWidth="1.7"
          strokeLinejoin="round"
        />
      </svg>
    );
  }
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" className={className} style={style} aria-hidden="true">
      <rect x="2.8" y="5.5" width="18.4" height="13" rx="4.2" fill="#4ADE80" stroke={OUTLINE} strokeWidth="1.9" />
      <path d="M5.5 8H14" stroke="#BBF7D0" strokeWidth="1.5" strokeLinecap="round" />
      <path
        d="M10.2 10.2H7.8C6.9 10.2 6.3 10.9 6.3 12C6.3 13.1 6.9 13.8 7.8 13.8H9.8V12.2H8.4M17.5 10.2H15.1C14.2 10.2 13.6 10.9 13.6 12C13.6 13.1 14.2 13.8 15.1 13.8H17.1V12.2H15.7"
        stroke={OUTLINE}
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
};

/** 1v1 Emote Chat Mute Toggle 3D Icon */
export const EmoteBubbleToggleIcon: React.FC<IconProps & { muted?: boolean }> = ({
  size = 18,
  muted = false,
  className,
  style,
}) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" className={className} style={style} aria-hidden="true">
    <path
      d="M4 6.8C4 5.3 5.2 4 6.8 4H17.2C18.8 4 20 5.3 20 6.8V13.8C20 15.3 18.8 16.6 17.2 16.6H11.2L7 20V16.6H6.8C5.2 16.6 4 15.3 4 13.8V6.8Z"
      fill={muted ? '#94A3B8' : '#BAE6FD'}
      stroke={OUTLINE}
      strokeWidth="1.9"
      strokeLinejoin="round"
    />
    <circle cx="9" cy="10.4" r="1.3" fill={OUTLINE} />
    <circle cx="12" cy="10.4" r="1.3" fill={OUTLINE} />
    <circle cx="15" cy="10.4" r="1.3" fill={OUTLINE} />
    {muted && (
      <>
        <path d="M4.2 4.2L19.8 19.8" stroke={OUTLINE} strokeWidth="3.8" strokeLinecap="round" />
        <path d="M4.2 4.2L19.8 19.8" stroke="#FB7185" strokeWidth="2.1" strokeLinecap="round" />
      </>
    )}
  </svg>
);

/** Sculpted 3D Royal Treasure Chest Icon */
export const TreasureChestIcon: React.FC<IconProps & { opened?: boolean }> = ({
  size = 20,
  opened = false,
  className,
  style,
}) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" className={className} style={style} aria-hidden="true">
    <rect
      x="3"
      y="10.2"
      width="18"
      height="10.2"
      rx="2.8"
      fill="#B45309"
      stroke={OUTLINE}
      strokeWidth="2.5"
      strokeLinejoin="round"
      paintOrder="stroke fill"
    />
    <path
      d={opened ? 'M3 8.2C3 5.3 5.5 3.4 12 3.4C18.5 3.4 21 5.3 21 8.2V9.4H3V8.2Z' : 'M3 10C3 6.8 5.5 4.8 12 4.8C18.5 4.8 21 6.8 21 10V11.2H3V10Z'}
      fill="#F59E0B"
      stroke={OUTLINE}
      strokeWidth="2.5"
      strokeLinejoin="round"
      paintOrder="stroke fill"
    />
    <path d={opened ? 'M12 3.8V20' : 'M12 5.2V20'} stroke="#FDE047" strokeWidth="2.8" />
    <rect
      x="9.6"
      y="9.2"
      width="4.8"
      height="4.8"
      rx="1.4"
      fill="#FEF08A"
      stroke={OUTLINE}
      strokeWidth="1.8"
      strokeLinejoin="round"
      paintOrder="stroke fill"
    />
    <circle cx="12" cy="11.6" r="0.9" fill={OUTLINE} />
    <path d="M5.5 7.3C7.2 6.2 9.2 5.9 11 5.8" stroke="#FEF9C3" strokeWidth="1.4" strokeLinecap="round" />
  </svg>
);

/** Sculpted 3D Adventure Star Icon */
export const StarRatingIcon: React.FC<IconProps & { filled?: boolean }> = ({
  size = 16,
  filled = true,
  className,
  style,
}) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" className={className} style={style} aria-hidden="true">
    <path
      d="M12 2.6L14.8 8.3L21.1 9.2L16.5 13.7L17.6 20L12 17L6.4 20L7.5 13.7L2.9 9.2L9.2 8.3L12 2.6Z"
      fill={filled ? '#FACC15' : '#334155'}
      stroke={OUTLINE}
      strokeWidth="1.9"
      strokeLinejoin="round"
    />
    {filled && (
      <path d="M12 5.2L10.3 8.8L6.6 9.4" stroke="#FEF9C3" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
    )}
  </svg>
);

/** Sculpted 3D Onboarding Pointer Hand Icon */
export const HandGuideIcon: React.FC<IconProps> = ({ size = 28, className, style, color = '#FDE047' }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" className={className} style={style} aria-hidden="true">
    <circle cx="10.5" cy="5.5" r="3.6" stroke="#38BDF8" strokeWidth="1.8" strokeDasharray="2.5 2.5" />
    <path
      d="M10.5 5.2C11.5 5.2 12.3 6 12.3 7V11.2H15.8C17.6 11.2 19 12.6 19 14.4V17.4C19 19.8 17 21.6 14.5 21.6H10.6C8.6 21.6 7.1 20.4 6.2 18.7L4.4 15.2C3.9 14.3 4.3 13.2 5.2 12.8C6 12.4 7 12.8 7.5 13.6L8.7 15.6V7C8.7 6 9.5 5.2 10.5 5.2Z"
      fill={color}
      stroke={OUTLINE}
      strokeWidth="1.9"
      strokeLinejoin="round"
    />
  </svg>
);

/** Bespoke 3D Club Crest Shield */
export const ClubCrestArt: React.FC<IconProps & { clubId?: string }> = ({
  size = 38,
  clubId = 'club_anadolu',
  className,
  style,
}) => {
  const palette =
    clubId === 'club_zumrut'
      ? { top: '#34D399', bottom: '#059669', rim: '#A7F3D0', emblem: '#FEF08A' }
      : clubId === 'club_yildirim'
        ? { top: '#38BDF8', bottom: '#1D4ED8', rim: '#BAE6FD', emblem: '#FDE047' }
        : clubId === 'club_anadolu'
          ? { top: '#FB7185', bottom: '#BE123C', rim: '#FECDD3', emblem: '#FDE047' }
          : { top: '#FBBF24', bottom: '#B45309', rim: '#FEF08A', emblem: '#F8FAFC' };

  return (
    <svg width={size} height={size} viewBox="0 0 36 36" fill="none" className={className} style={style} aria-hidden="true">
      <path
        d="M18 3L31 7.6V17.4C31 25.1 25.4 30.8 18 33.2C10.6 30.8 5 25.1 5 17.4V7.6L18 3Z"
        fill={palette.bottom}
        stroke={OUTLINE}
        strokeWidth="2.4"
        strokeLinejoin="round"
      />
      <path
        d="M18 5.2L28.6 9V17.2C28.6 23.6 24 28.4 18 30.5C12 28.4 7.4 23.6 7.4 17.2V9L18 5.2Z"
        fill={palette.top}
        stroke={palette.rim}
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
      <path
        d="M18 10L22.5 16.5L18 24.5L13.5 16.5L18 10Z"
        fill={palette.emblem}
        stroke={OUTLINE}
        strokeWidth="1.8"
        strokeLinejoin="round"
      />
      <path d="M10.5 10.6L16.5 8.5" stroke="rgba(255,255,255,0.62)" strokeWidth="1.5" strokeLinecap="round" />
    </svg>
  );
};

/* ==========================================
   1v1 VS ARENA 3D OBJECTS (Padlock, Chain Links, Tier Emblems)
   ========================================== */
export const Padlock3DArt: React.FC<IconProps> = ({ size = 34, className, style }) => {
  const uid = React.useId().replace(/:/g, '');
  const shackleGradId = `kcLockShackle_${uid}`;
  const bodyGradId = `kcLockBody_${uid}`;

  return (
    <svg width={size} height={size} viewBox="0 0 40 40" fill="none" className={className} style={style} aria-hidden="true">
      <defs>
        <linearGradient id={shackleGradId} x1="10" y1="4" x2="30" y2="20" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#f1f5f9" />
          <stop offset="48%" stopColor="#94a3b8" />
          <stop offset="100%" stopColor="#475569" />
        </linearGradient>
        <linearGradient id={bodyGradId} x1="8" y1="16" x2="32" y2="36" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#fef08a" />
          <stop offset="42%" stopColor="#f59e0b" />
          <stop offset="100%" stopColor="#b45309" />
        </linearGradient>
      </defs>
      {/* Ground drop shadow */}
      <ellipse cx="20" cy="36.5" rx="11" ry="2.6" fill="rgba(9, 16, 42, 0.45)" />
      {/* 3D Steel Shackle */}
      <path
        d="M12.5 18V12.5C12.5 8.1 15.8 5 20 5C24.2 5 27.5 8.1 27.5 12.5V18"
        stroke={OUTLINE}
        strokeWidth="6.8"
        strokeLinecap="round"
      />
      <path
        d="M12.5 18V12.5C12.5 8.1 15.8 5 20 5C24.2 5 27.5 8.1 27.5 12.5V18"
        stroke={`url(#${shackleGradId})`}
        strokeWidth="3.8"
        strokeLinecap="round"
      />
      <path d="M13.6 13.5C13.8 9.6 16.5 7 20 7" stroke="#f8fafc" strokeWidth="1.2" strokeLinecap="round" opacity="0.8" />
      {/* 3D Gold Padlock Body */}
      <rect x="8.5" y="16" width="23" height="19" rx="5.5" fill="#78350f" stroke={OUTLINE} strokeWidth="2.4" />
      <rect x="8.5" y="15" width="23" height="17.5" rx="5.2" fill={`url(#${bodyGradId})`} stroke={OUTLINE} strokeWidth="2.2" />
      {/* Top-left 135deg bevel highlight */}
      <path d="M12 17.5H27" stroke="#fef9c3" strokeWidth="1.6" strokeLinecap="round" opacity="0.85" />
      {/* Keyhole */}
      <circle cx="20" cy="22.5" r="2.6" fill={OUTLINE} />
      <path d="M18.7 23.5H21.3L22 28.5H18L18.7 23.5Z" fill={OUTLINE} />
    </svg>
  );
};

export const ChainBand3D: React.FC<{ className?: string }> = ({ className }) => {
  const uid = React.useId().replace(/:/g, '');
  const linkGradId = `kcChainLink_${uid}`;

  return (
    <svg
      viewBox="0 0 220 24"
      preserveAspectRatio="none"
      className={className}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={linkGradId} x1="0" y1="2" x2="0" y2="22" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#e2e8f0" />
          <stop offset="45%" stopColor="#94a3b8" />
          <stop offset="100%" stopColor="#334155" />
        </linearGradient>
      </defs>
      {[0, 22, 44, 66, 88, 110, 132, 154, 176, 198].map((x, idx) => (
        <g key={x} transform={`translate(${x}, 0)`}>
          {idx % 2 === 0 ? (
            <>
              <rect x="1" y="4" width="24" height="16" rx="8" fill="none" stroke={OUTLINE} strokeWidth="6.5" />
              <rect x="1" y="4" width="24" height="16" rx="8" fill="none" stroke={`url(#${linkGradId})`} strokeWidth="3.6" />
              <path d="M6 6.2H18" stroke="#f8fafc" strokeWidth="1.1" strokeLinecap="round" opacity="0.72" />
            </>
          ) : (
            <>
              <rect x="2" y="8.5" width="20" height="7" rx="3.5" fill="#475569" stroke={OUTLINE} strokeWidth="2.1" />
              <path d="M5 10.5H17" stroke="#e2e8f0" strokeWidth="1.3" strokeLinecap="round" opacity="0.8" />
            </>
          )}
        </g>
      ))}
    </svg>
  );
};

export const VsTierEmblem3D: React.FC<IconProps & { tierId: string; locked?: boolean }> = ({
  tierId,
  locked = false,
  size = 28,
  className,
  style,
}) => {
  if (tierId === 'quick_1000') {
    return (
      <svg width={size} height={size} viewBox="0 0 36 36" fill="none" className={className} style={style} aria-hidden="true">
        <rect x="4" y="6" width="28" height="26" rx="8" fill="#0369a1" stroke={OUTLINE} strokeWidth="2.2" />
        <rect x="4" y="4" width="28" height="25" rx="8" fill="#38bdf8" stroke={OUTLINE} strokeWidth="2.2" />
        <path d="M8 7.5H20" stroke="#e0f2fe" strokeWidth="1.8" strokeLinecap="round" />
        <path
          d="M20.5 8.5L13 18.2H18L15.5 25.5L23.5 15.8H18.5L20.5 8.5Z"
          fill="#fde047"
          stroke={OUTLINE}
          strokeWidth="1.8"
          strokeLinejoin="round"
        />
      </svg>
    );
  }
  if (tierId === 'standard_1500') {
    return <SwordsArt size={size} className={className} style={style} />;
  }
  if (tierId === 'pro_2500') {
    return (
      <svg
        width={size}
        height={size}
        viewBox="0 0 36 36"
        fill="none"
        className={className}
        style={{ opacity: locked ? 0.72 : 1, ...style }}
        aria-hidden="true"
      >
        <path
          d="M18 3.5L30.5 8.5V17.5C30.5 25 25.2 30.8 18 33C10.8 30.8 5.5 25 5.5 17.5V8.5L18 3.5Z"
          fill="#1e40af"
          stroke={OUTLINE}
          strokeWidth="2.2"
          strokeLinejoin="round"
        />
        <path
          d="M18 5.8L28 9.8V17.2C28 23.4 23.8 28.2 18 30.2C12.2 28.2 8 23.4 8 17.2V9.8L18 5.8Z"
          fill="#60a5fa"
          stroke="#bfdbfe"
          strokeWidth="1.4"
          strokeLinejoin="round"
        />
        <path
          d="M18 10.5L23 17L18 24.5L13 17L18 10.5Z"
          fill="#e0f2fe"
          stroke={OUTLINE}
          strokeWidth="1.8"
          strokeLinejoin="round"
        />
      </svg>
    );
  }
  return <CrownArt size={size} className={className} style={{ opacity: locked ? 0.72 : 1, ...style }} color="#facc15" />;
};

/* ============================================================================
   LUXURY 3D ALCHEMY, INVENTORY & ROYAL WHEEL ICONS
   ============================================================================ */

export interface PotionFlask3DProps {
  size?: number;
  liquidColor?: string;
  glowColor?: string;
  badgeText?: string;
  className?: string;
  style?: React.CSSProperties;
}

/** Detailed 3D Glass Alchemy Potion Flask with Cork Stopper, Glowing Bubbling Liquid & Specular Reflection */
export const PotionFlask3D: React.FC<PotionFlask3DProps> = ({
  size = 48,
  liquidColor = '#38BDF8',
  glowColor = 'rgba(56, 189, 248, 0.55)',
  badgeText,
  className,
  style,
}) => {
  const uid = React.useId().replace(/:/g, '');
  const glassGradId = `kcFlaskGlass_${uid}`;
  const liquidGradId = `kcFlaskLiquid_${uid}`;
  const corkGradId = `kcFlaskCork_${uid}`;
  const rimGradId = `kcFlaskRim_${uid}`;
  const auraGradId = `kcFlaskAura_${uid}`;
  const clipLiquidId = `kcFlaskClip_${uid}`;
  const deepLiquidColor = computeJewelDepthColor(liquidColor);

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      className={className}
      style={{
        filter: `drop-shadow(0 6px 12px ${glowColor}) drop-shadow(0 2px 3px rgba(9, 16, 42, 0.45))`,
        overflow: 'visible',
        ...style,
      }}
      aria-hidden="true"
    >
      <defs>
        <radialGradient id={auraGradId} cx="0.5" cy="0.62" r="0.46">
          <stop offset="0%" stopColor={liquidColor} stopOpacity="0.48" />
          <stop offset="65%" stopColor={liquidColor} stopOpacity="0.14" />
          <stop offset="100%" stopColor={liquidColor} stopOpacity="0" />
        </radialGradient>
        <linearGradient id={corkGradId} x1="25" y1="6" x2="39" y2="17" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FDE68A" />
          <stop offset="45%" stopColor="#D97706" />
          <stop offset="100%" stopColor="#78350F" />
        </linearGradient>
        <linearGradient id={rimGradId} x1="22" y1="13" x2="42" y2="19" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#F8FAFC" />
          <stop offset="50%" stopColor="#BAE6FD" />
          <stop offset="100%" stopColor="#60A5FA" />
        </linearGradient>
        <linearGradient id={glassGradId} x1="14" y1="18" x2="50" y2="56" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#E0F2FE" stopOpacity="0.62" />
          <stop offset="45%" stopColor="#93C5FD" stopOpacity="0.28" />
          <stop offset="100%" stopColor="#1E3A8A" stopOpacity="0.48" />
        </linearGradient>
        <linearGradient id={liquidGradId} x1="18" y1="30" x2="46" y2="56" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.48" />
          <stop offset="28%" stopColor={liquidColor} stopOpacity="0.96" />
          <stop offset="100%" stopColor={deepLiquidColor} stopOpacity="0.96" />
        </linearGradient>
        <clipPath id={clipLiquidId}>
          <path d="M26.5 23.5H37.5L47.8 39.2C50.4 43.2 49.8 48.6 46.4 52C43.2 55.2 38.4 56.5 32 56.5C25.6 56.5 20.8 55.2 17.6 52C14.2 48.6 13.6 43.2 16.2 39.2L26.5 23.5Z" />
        </clipPath>
      </defs>

      {/* Ambient potion aura & ground shadow */}
      <circle cx="32" cy="40" r="24" fill={`url(#${auraGradId})`} />
      <ellipse cx="32" cy="58.5" rx="15" ry="3.2" fill="rgba(9, 16, 42, 0.42)" />

      {/* Cork Stopper */}
      <path
        d="M25.5 7.5C25.5 6.1 26.7 5 28.1 5H35.9C37.3 5 38.5 6.1 38.5 7.5L37.4 15.5H26.6L25.5 7.5Z"
        fill={`url(#${corkGradId})`}
        stroke={OUTLINE}
        strokeWidth="2.1"
        strokeLinejoin="round"
      />
      <path d="M27.8 7.4H34.2" stroke="#FEF3C7" strokeWidth="1.4" strokeLinecap="round" opacity="0.85" />
      <path d="M28.2 10.6H35.5" stroke="#92400E" strokeWidth="1.2" strokeLinecap="round" opacity="0.5" />

      {/* Flask Glass Body */}
      <path
        d="M25.5 16.5H38.5V23.2L49.2 39.4C52.2 44 51.3 50.2 47.2 54.1C43.6 57.5 38.2 58.6 32 58.6C25.8 58.6 20.4 57.5 16.8 54.1C12.7 50.2 11.8 44 14.8 39.4L25.5 23.2V16.5Z"
        fill={`url(#${glassGradId})`}
        stroke={OUTLINE}
        strokeWidth="2.4"
        strokeLinejoin="round"
      />

      {/* Glowing Potion Liquid inside clipped flask chamber */}
      <g clipPath={`url(#${clipLiquidId})`}>
        <rect x="12" y="34" width="40" height="26" fill={liquidColor} />
        <rect x="12" y="34" width="40" height="26" fill={`url(#${liquidGradId})`} />
        {/* Meniscus wave */}
        <path
          d="M12 35.5C18 32.8 25 37.8 32 35.2C39 32.6 46 37.4 52 34.8V38H12V35.5Z"
          fill="#FFFFFF"
          fillOpacity="0.46"
        />
        {/* Rising potion bubbles */}
        <circle cx="24" cy="48" r="2.6" fill="#FFFFFF" fillOpacity="0.62" />
        <circle cx="35" cy="43.5" r="2.1" fill="#FFFFFF" fillOpacity="0.72" />
        <circle cx="29.5" cy="39.5" r="1.4" fill="#FFFFFF" fillOpacity="0.8" />
        <circle cx="39.5" cy="50" r="1.8" fill="#FFFFFF" fillOpacity="0.52" />
        <circle cx="27" cy="53" r="1.2" fill="#FFFFFF" fillOpacity="0.6" />
      </g>

      {/* Flask Neck Collar Rim */}
      <rect
        x="22.5"
        y="13.8"
        width="19"
        height="5.2"
        rx="2.6"
        fill={`url(#${rimGradId})`}
        stroke={OUTLINE}
        strokeWidth="2.1"
      />
      <path d="M25.2 15.6H35.6" stroke="#FFFFFF" strokeWidth="1.3" strokeLinecap="round" opacity="0.9" />

      {/* Specular Glass Highlights (135-deg top-left bevel) */}
      <path
        d="M27.6 24.5L18.2 39.2C16.6 41.8 16.5 45.2 18.2 48.2"
        stroke="#FFFFFF"
        strokeWidth="2.6"
        strokeLinecap="round"
        opacity="0.72"
      />
      <path d="M20.4 50.8C21.2 52 22.3 52.8 23.6 53.4" stroke="#FFFFFF" strokeWidth="2.1" strokeLinecap="round" opacity="0.62" />
      <path d="M36 25.2L43.6 37.2" stroke="#E0F2FE" strokeWidth="1.4" strokeLinecap="round" opacity="0.45" />

      {/* Optional Mini Badge */}
      {badgeText ? (
        <g>
          <rect
            x="38"
            y="4"
            width="23"
            height="14"
            rx="7"
            fill="#FACC15"
            stroke={OUTLINE}
            strokeWidth="2"
          />
          <path d="M41.5 6.4H57.5" stroke="#FEF9C3" strokeWidth="1.2" strokeLinecap="round" opacity="0.85" />
          <text
            x="49.5"
            y="13.8"
            textAnchor="middle"
            fill={OUTLINE}
            fontSize="8.5"
            fontWeight="800"
            fontFamily="Baloo 2, system-ui, sans-serif"
          >
            {badgeText}
          </text>
        </g>
      ) : null}
    </svg>
  );
};

/** Royal Leather & Gold-Buckled 3D Adventure Inventory Backpack Icon */
export const Backpack3DIcon: React.FC<IconProps> = ({ size = 44, className, style }) => {
  const uid = React.useId().replace(/:/g, '');
  const leatherBodyId = `kcPackBody_${uid}`;
  const leatherFlapId = `kcPackFlap_${uid}`;
  const goldTrimId = `kcPackGold_${uid}`;
  const pocketGradId = `kcPackPocket_${uid}`;

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      className={className}
      style={{
        filter: 'drop-shadow(0 6px 12px rgba(9, 16, 42, 0.45))',
        ...style,
      }}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={leatherBodyId} x1="14" y1="18" x2="50" y2="56" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#D97706" />
          <stop offset="55%" stopColor="#92400E" />
          <stop offset="100%" stopColor="#451A03" />
        </linearGradient>
        <linearGradient id={leatherFlapId} x1="14" y1="12" x2="48" y2="36" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#F59E0B" />
          <stop offset="58%" stopColor="#B45309" />
          <stop offset="100%" stopColor="#78350F" />
        </linearGradient>
        <linearGradient id={pocketGradId} x1="20" y1="35" x2="44" y2="54" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#B45309" />
          <stop offset="100%" stopColor="#78350F" />
        </linearGradient>
        <linearGradient id={goldTrimId} x1="22" y1="22" x2="42" y2="42" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FEF08A" />
          <stop offset="50%" stopColor="#FACC15" />
          <stop offset="100%" stopColor="#CA8A04" />
        </linearGradient>
      </defs>

      {/* Ground shadow */}
      <ellipse cx="32" cy="57.5" rx="18" ry="3.4" fill="rgba(9, 16, 42, 0.44)" />

      {/* Side Pouches */}
      <rect x="8.5" y="30" width="9" height="19" rx="4" fill="#78350F" stroke={OUTLINE} strokeWidth="2.2" />
      <rect x="46.5" y="30" width="9" height="19" rx="4" fill="#78350F" stroke={OUTLINE} strokeWidth="2.2" />

      {/* Top Carry Handle */}
      <path
        d="M24.5 14V10.5C24.5 7.8 27.6 6 32 6C36.4 6 39.5 7.8 39.5 10.5V14"
        stroke={OUTLINE}
        strokeWidth="5.8"
        strokeLinecap="round"
      />
      <path
        d="M24.5 14V10.5C24.5 7.8 27.6 6 32 6C36.4 6 39.5 7.8 39.5 10.5V14"
        stroke="#F59E0B"
        strokeWidth="2.8"
        strokeLinecap="round"
      />

      {/* Main Pack Body */}
      <rect
        x="13"
        y="16"
        width="38"
        height="39"
        rx="10"
        fill={`url(#${leatherBodyId})`}
        stroke={OUTLINE}
        strokeWidth="2.5"
      />

      {/* Front Lower Utility Pocket */}
      <rect
        x="18.5"
        y="35"
        width="27"
        height="16.5"
        rx="5.5"
        fill={`url(#${pocketGradId})`}
        stroke={OUTLINE}
        strokeWidth="2.2"
      />
      <path d="M22 37.8H42" stroke="#FBBF24" strokeWidth="1.2" strokeLinecap="round" opacity="0.5" />

      {/* Royal Top Flap */}
      <path
        d="M13 22C13 16.8 17.2 13 22.4 13H41.6C46.8 13 51 16.8 51 22V28.5C51 32.5 47.2 35.5 42.6 35.5H21.4C16.8 35.5 13 32.5 13 28.5V22Z"
        fill={`url(#${leatherFlapId})`}
        stroke={OUTLINE}
        strokeWidth="2.4"
      />
      {/* Top-left flap specular highlight */}
      <path d="M18.5 16.8H38" stroke="#FEF3C7" strokeWidth="2" strokeLinecap="round" opacity="0.72" />

      {/* Twin Vertical Leather Straps */}
      <rect x="20" y="13.5" width="5.2" height="25" rx="2.2" fill="#451A03" stroke={OUTLINE} strokeWidth="1.8" />
      <rect x="38.8" y="13.5" width="5.2" height="25" rx="2.2" fill="#451A03" stroke={OUTLINE} strokeWidth="1.8" />

      {/* Gold Buckles */}
      <rect x="19" y="27" width="7.2" height="7" rx="1.8" fill={`url(#${goldTrimId})`} stroke={OUTLINE} strokeWidth="1.7" />
      <rect x="37.8" y="27" width="7.2" height="7" rx="1.8" fill={`url(#${goldTrimId})`} stroke={OUTLINE} strokeWidth="1.7" />

      {/* Center Royal Crest Gem Clasp */}
      <circle cx="32" cy="34.5" r="5.4" fill={`url(#${goldTrimId})`} stroke={OUTLINE} strokeWidth="2" />
      <polygon points="32,30.6 35.2,34.5 32,38.4 28.8,34.5" fill="#38BDF8" stroke={OUTLINE} strokeWidth="1.3" />
      <circle cx="31" cy="33.2" r="1.1" fill="#FFFFFF" opacity="0.85" />
    </svg>
  );
};

/** Gleaming 3D Jeweled Royal Crown for the Wheel Jackpot & Hub */
export const JackpotCrown3D: React.FC<IconProps> = ({ size = 48, className, style }) => {
  const uid = React.useId().replace(/:/g, '');
  const goldMainId = `kcCrownGold_${uid}`;
  const goldBandId = `kcCrownBand_${uid}`;
  const cushionGradId = `kcCrownCushion_${uid}`;
  const rubyGemId = `kcCrownRuby_${uid}`;
  const sapphireGemId = `kcCrownSapphire_${uid}`;

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      className={className}
      style={{
        filter: 'drop-shadow(0 6px 14px rgba(250, 204, 21, 0.45)) drop-shadow(0 2px 4px rgba(9, 16, 42, 0.5))',
        ...style,
      }}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={goldMainId} x1="10" y1="12" x2="54" y2="50" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FEF9C3" />
          <stop offset="38%" stopColor="#FACC15" />
          <stop offset="78%" stopColor="#F59E0B" />
          <stop offset="100%" stopColor="#B45309" />
        </linearGradient>
        <linearGradient id={goldBandId} x1="12" y1="42" x2="52" y2="54" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FDE047" />
          <stop offset="50%" stopColor="#D97706" />
          <stop offset="100%" stopColor="#92400E" />
        </linearGradient>
        <linearGradient id={cushionGradId} x1="17" y1="22" x2="47" y2="42" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#1D4ED8" />
          <stop offset="100%" stopColor="#1E3A8A" />
        </linearGradient>
        <radialGradient id={rubyGemId} cx="0.35" cy="0.35" r="0.7">
          <stop offset="0%" stopColor="#FDA4AF" />
          <stop offset="45%" stopColor="#F43F5E" />
          <stop offset="100%" stopColor="#9F1239" />
        </radialGradient>
        <radialGradient id={sapphireGemId} cx="0.35" cy="0.35" r="0.7">
          <stop offset="0%" stopColor="#BAE6FD" />
          <stop offset="45%" stopColor="#38BDF8" />
          <stop offset="100%" stopColor="#0369A1" />
        </radialGradient>
      </defs>

      {/* Ground shadow */}
      <ellipse cx="32" cy="56" rx="20" ry="3.5" fill="rgba(9, 16, 42, 0.44)" />

      {/* Royal Cobalt Velvet Cushion Dome behind peaks */}
      <path
        d="M17 42C18 28 24.5 22 32 22C39.5 22 46 28 47 42H17Z"
        fill={`url(#${cushionGradId})`}
        stroke={OUTLINE}
        strokeWidth="2.4"
        strokeLinejoin="round"
      />

      {/* Crown Body */}
      <path
        d="M10.5 44.5L7.5 20.5L19.5 30L32 13L44.5 30L56.5 20.5L53.5 44.5H10.5Z"
        fill={`url(#${goldMainId})`}
        stroke={OUTLINE}
        strokeWidth="2.5"
        strokeLinejoin="round"
      />

      {/* Specular Gold Bevel Highlights */}
      <path d="M12.5 26L19.8 31.8" stroke="#FFFFFF" strokeWidth="1.6" strokeLinecap="round" opacity="0.72" />
      <path d="M32 16.5L36.5 23.2" stroke="#FFFFFF" strokeWidth="1.8" strokeLinecap="round" opacity="0.78" />

      {/* Crown Tip Orbs */}
      <circle cx="7.5" cy="18.5" r="3.4" fill="#FEF08A" stroke={OUTLINE} strokeWidth="2" />
      <circle cx="32" cy="11.2" r="4.2" fill="#FEF08A" stroke={OUTLINE} strokeWidth="2.1" />
      <circle cx="56.5" cy="18.5" r="3.4" fill="#FEF08A" stroke={OUTLINE} strokeWidth="2" />
      <circle cx="30.8" cy="9.8" r="1.2" fill="#FFFFFF" opacity="0.9" />

      {/* Jeweled Lower Rim Band */}
      <rect
        x="10.5"
        y="43"
        width="43"
        height="9.5"
        rx="4.2"
        fill={`url(#${goldBandId})`}
        stroke={OUTLINE}
        strokeWidth="2.4"
      />
      <path d="M14.5 45.4H49.5" stroke="#FEF9C3" strokeWidth="1.4" strokeLinecap="round" opacity="0.78" />

      {/* Center Ruby & Side Sapphires */}
      <polygon
        points="32,27.5 37.2,34.2 32,40.8 26.8,34.2"
        fill={`url(#${rubyGemId})`}
        stroke={OUTLINE}
        strokeWidth="1.9"
        strokeLinejoin="round"
      />
      <circle cx="30.6" cy="32.2" r="1.3" fill="#FFFFFF" opacity="0.88" />

      <circle cx="19.5" cy="47.8" r="2.8" fill={`url(#${sapphireGemId})`} stroke={OUTLINE} strokeWidth="1.5" />
      <circle cx="32" cy="47.8" r="3.1" fill={`url(#${rubyGemId})`} stroke={OUTLINE} strokeWidth="1.5" />
      <circle cx="44.5" cy="47.8" r="2.8" fill={`url(#${sapphireGemId})`} stroke={OUTLINE} strokeWidth="1.5" />
    </svg>
  );
};

export interface GemStone3DProps {
  shape?: 'crown' | 'ruby' | 'sapphire' | 'amethyst' | 'emerald' | 'prism';
  color?: string;
  accent?: string;
  size?: number;
  locked?: boolean;
  className?: string;
  style?: React.CSSProperties;
}

/** Faceted, glossy 3D SVG Gemstones & Crown collectibles */
export const GemStone3D: React.FC<GemStone3DProps> = ({
  shape = 'ruby',
  color = '#F43F5E',
  accent = '#FDA4AF',
  size = 44,
  locked = false,
  className,
  style,
}) => {
  const uid = React.useId().replace(/:/g, '');
  const bodyGradId = `kcGemBody_${uid}`;
  const tableGradId = `kcGemTable_${uid}`;
  const shineGradId = `kcGemShine_${uid}`;

  const lockedFilter = locked
    ? 'grayscale(0.88) brightness(0.62) drop-shadow(0 2px 4px rgba(9, 16, 42, 0.45))'
    : `drop-shadow(0 5px 10px rgba(9, 16, 42, 0.52))`;

  const svgStyle: React.CSSProperties = {
    filter: lockedFilter,
    opacity: locked ? 0.72 : 1,
    ...style,
  };

  const renderSparkle = (cx: number, cy: number, r = 4.2) =>
    locked ? null : (
      <path
        d={`M${cx} ${cy - r} L${cx + r * 0.28} ${cy - r * 0.28} L${cx + r} ${cy} L${cx + r * 0.28} ${cy + r * 0.28} L${cx} ${cy + r} L${cx - r * 0.28} ${cy + r * 0.28} L${cx - r} ${cy} L${cx - r * 0.28} ${cy - r * 0.28} Z`}
        fill="#FFFFFF"
        opacity="0.92"
      />
    );

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      className={className}
      style={svgStyle}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={bodyGradId} x1="10" y1="8" x2="54" y2="56" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor={accent} />
          <stop offset="46%" stopColor={color} />
          <stop offset="100%" stopColor="#09102A" stopOpacity="0.92" />
        </linearGradient>
        <radialGradient id={tableGradId} cx="0.35" cy="0.3" r="0.72">
          <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.88" />
          <stop offset="40%" stopColor={accent} stopOpacity="0.82" />
          <stop offset="100%" stopColor={color} stopOpacity="0.95" />
        </radialGradient>
        <linearGradient id={shineGradId} x1="14" y1="10" x2="40" y2="38" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.75" />
          <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
        </linearGradient>
      </defs>

      {/* Ground shadow */}
      <ellipse cx="32" cy="57" rx="17" ry="3.2" fill="rgba(9, 16, 42, 0.42)" />

      {shape === 'ruby' && (
        <>
          {/* Classic Ruby Cut: angled crown + deep pavilion */}
          <polygon
            points="18,12 46,12 56,25 32,54 8,25"
            fill={`url(#${bodyGradId})`}
            stroke={OUTLINE}
            strokeWidth="2.4"
            strokeLinejoin="round"
          />
          <polygon points="22,17 42,17 47,25 32,45 17,25" fill={`url(#${tableGradId})`} opacity="0.78" />
          <path
            d="M8 25H56M18 12L22 17M46 12L42 17M22 17L17 25L32 54M42 17L47 25L32 54M32 17V54"
            stroke={OUTLINE}
            strokeOpacity="0.45"
            strokeWidth="1.3"
            strokeLinejoin="round"
          />
          <polygon points="18,13.5 32,13.5 23,24 11,24" fill={`url(#${shineGradId})`} />
          <path d="M23 18.5H39" stroke="#FFFFFF" strokeWidth="1.5" strokeLinecap="round" opacity="0.82" />
          {renderSparkle(48, 15, 4.4)}
        </>
      )}

      {shape === 'sapphire' && (
        <>
          {/* Sapphire Octagon Cut */}
          <polygon
            points="22,9 42,9 54,21 54,41 42,53 22,53 10,41 10,21"
            fill={`url(#${bodyGradId})`}
            stroke={OUTLINE}
            strokeWidth="2.4"
            strokeLinejoin="round"
          />
          <polygon
            points="25,16 39,16 47,24 47,38 39,46 25,46 17,38 17,24"
            fill={`url(#${tableGradId})`}
            stroke="rgba(255,255,255,0.45)"
            strokeWidth="1.2"
            strokeLinejoin="round"
          />
          <path
            d="M22 9L25 16M42 9L39 16M54 21L47 24M54 41L47 38M42 53L39 46M22 53L25 46M10 41L17 38M10 21L17 24"
            stroke={OUTLINE}
            strokeOpacity="0.5"
            strokeWidth="1.3"
          />
          <polygon points="24,17 37,17 26,31 18,24" fill={`url(#${shineGradId})`} />
          {renderSparkle(47, 15, 4.2)}
        </>
      )}

      {shape === 'amethyst' && (
        <>
          {/* Amethyst Hex Crystal */}
          <polygon
            points="32,7 50,19 50,43 32,55 14,43 14,19"
            fill={`url(#${bodyGradId})`}
            stroke={OUTLINE}
            strokeWidth="2.4"
            strokeLinejoin="round"
          />
          <polygon points="32,14 43,22 43,40 32,48 21,40 21,22" fill={`url(#${tableGradId})`} opacity="0.82" />
          <path
            d="M32 7V55M14 19L21 22M50 19L43 22M14 43L21 40M50 43L43 40M21 22L32 14L43 22"
            stroke={OUTLINE}
            strokeOpacity="0.45"
            strokeWidth="1.3"
            strokeLinejoin="round"
          />
          <polygon points="31,10 21,22 21,36 31,18" fill={`url(#${shineGradId})`} />
          <path d="M24 23L31 16" stroke="#FFFFFF" strokeWidth="1.6" strokeLinecap="round" opacity="0.85" />
          {renderSparkle(48, 17, 4.3)}
        </>
      )}

      {shape === 'emerald' && (
        <>
          {/* Emerald Cushion Cut */}
          <rect
            x="11"
            y="10"
            width="42"
            height="42"
            rx="11"
            fill={`url(#${bodyGradId})`}
            stroke={OUTLINE}
            strokeWidth="2.4"
          />
          <rect
            x="18"
            y="17"
            width="28"
            height="28"
            rx="6"
            fill={`url(#${tableGradId})`}
            stroke="rgba(255,255,255,0.48)"
            strokeWidth="1.2"
          />
          <path
            d="M14.5 13.5L19.5 18.5M49.5 13.5L44.5 18.5M14.5 48.5L19.5 43.5M49.5 48.5L44.5 43.5"
            stroke={OUTLINE}
            strokeOpacity="0.5"
            strokeWidth="1.4"
            strokeLinecap="round"
          />
          <rect x="20" y="19" width="16" height="9" rx="3" fill={`url(#${shineGradId})`} />
          <path d="M22 21.5H34" stroke="#FFFFFF" strokeWidth="1.5" strokeLinecap="round" opacity="0.84" />
          {renderSparkle(49, 14, 4.2)}
        </>
      )}

      {shape === 'prism' && (
        <>
          {/* Prism Multi-Facet Star */}
          <polygon
            points="32,6 39,20 55,22 44,34 47,50 32,43 17,50 20,34 9,22 25,20"
            fill={`url(#${bodyGradId})`}
            stroke={OUTLINE}
            strokeWidth="2.4"
            strokeLinejoin="round"
          />
          <polygon
            points="32,15 37,24 46,26 39,33 41,42 32,37 23,42 25,33 18,26 27,24"
            fill={`url(#${tableGradId})`}
            opacity="0.86"
          />
          <path
            d="M32 6V43M9 22L32 30L55 22M17 50L32 30L47 50M25 20L32 30L39 20"
            stroke={OUTLINE}
            strokeOpacity="0.44"
            strokeWidth="1.2"
            strokeLinejoin="round"
          />
          <polygon points="32,9 26,22 14,23 32,29" fill={`url(#${shineGradId})`} />
          {renderSparkle(50, 14, 4.4)}
          {renderSparkle(14, 44, 3.1)}
        </>
      )}

      {shape === 'crown' && (
        <>
          {/* Crown Fallback */}
          <path
            d="M11 45L8 21L20 30L32 13L44 30L56 21L53 45H11Z"
            fill={`url(#${bodyGradId})`}
            stroke={OUTLINE}
            strokeWidth="2.4"
            strokeLinejoin="round"
          />
          <rect
            x="11"
            y="43.5"
            width="42"
            height="8.5"
            rx="4"
            fill={color}
            stroke={OUTLINE}
            strokeWidth="2.2"
          />
          <circle cx="8" cy="19" r="3.2" fill={accent} stroke={OUTLINE} strokeWidth="1.8" />
          <circle cx="32" cy="11.5" r="3.8" fill={accent} stroke={OUTLINE} strokeWidth="1.9" />
          <circle cx="56" cy="19" r="3.2" fill={accent} stroke={OUTLINE} strokeWidth="1.8" />
          <polygon points="32,27 36.5,33.5 32,40 27.5,33.5" fill={`url(#${tableGradId})`} stroke={OUTLINE} strokeWidth="1.5" />
          <path d="M13 26L20 31.5M32 16.5L36.5 23" stroke="#FFFFFF" strokeWidth="1.6" strokeLinecap="round" opacity="0.78" />
          {renderSparkle(49, 13, 3.8)}
        </>
      )}
    </svg>
  );
};
