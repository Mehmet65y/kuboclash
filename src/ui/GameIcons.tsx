import React from 'react';

interface IconProps {
  size?: number;
  className?: string;
}

/** Sculpted Gold Trophy Icon */
export const TrophyArt: React.FC<IconProps> = ({ size = 20, className }) => (
  <svg width={size} height={size} viewBox="0 0 32 32" fill="none" className={className}>
    <defs>
      <linearGradient id="kc_gold" x1="6" y1="3" x2="26" y2="28" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stopColor="#FFF7B2" />
        <stop offset="42%" stopColor="#FBBF24" />
        <stop offset="100%" stopColor="#B45309" />
      </linearGradient>
    </defs>
    <path
      d="M8 7H4.5C4.5 12.2 6.8 15.6 10.5 16.5M24 7H27.5C27.5 12.2 25.2 15.6 21.5 16.5"
      stroke="#F59E0B"
      strokeWidth="2.8"
      strokeLinecap="round"
    />
    <path
      d="M8.5 5H23.5V12.5C23.5 16.9 20.1 20.5 16 20.5C11.9 20.5 8.5 16.9 8.5 12.5V5Z"
      fill="url(#kc_gold)"
      stroke="#FEF08A"
      strokeWidth="1.4"
    />
    <path d="M11.5 7.2H14.2V13C14.2 14.6 13.2 15.9 11.5 16.3V7.2Z" fill="rgba(255,255,255,0.48)" />
    <rect x="13.5" y="20" width="5" height="4.5" rx="1" fill="#B45309" />
    <rect x="9.2" y="24" width="13.6" height="4" rx="2" fill="url(#kc_gold)" stroke="#FEF08A" strokeWidth="1" />
  </svg>
);

/** Sculpted Crown Emblem */
export const CrownArt: React.FC<IconProps & { color?: string }> = ({
  size = 20,
  color = '#FACC15',
  className,
}) => (
  <svg width={size} height={size} viewBox="0 0 32 32" fill="none" className={className}>
    <path
      d="M4.5 22.5L3.2 10.5L10.5 15L16 6.5L21.5 15L28.8 10.5L27.5 22.5C27.4 23.9 26.2 25 24.8 25H7.2C5.8 25 4.6 23.9 4.5 22.5Z"
      fill={color}
      stroke="rgba(255,255,255,0.75)"
      strokeWidth="1.5"
      strokeLinejoin="round"
    />
    <circle cx="16" cy="18.2" r="2.4" fill="#FFFFFF" fillOpacity="0.9" />
    <circle cx="9.8" cy="19.5" r="1.4" fill="#FFFFFF" fillOpacity="0.6" />
    <circle cx="22.2" cy="19.5" r="1.4" fill="#FFFFFF" fillOpacity="0.6" />
    <rect x="6" y="24.5" width="20" height="3" rx="1.5" fill="rgba(0,0,0,0.28)" />
  </svg>
);

/** Crossed Swords Emblem for 1v1 VS */
export const SwordsArt: React.FC<IconProps> = ({ size = 22, className }) => (
  <svg width={size} height={size} viewBox="0 0 32 32" fill="none" className={className}>
    <path d="M6 6L12 7L24 19L20 23L8 11L6 6Z" fill="#E2E8F0" stroke="#FFFFFF" strokeWidth="1.2" strokeLinejoin="round" />
    <path d="M26 6L20 7L8 19L12 23L24 11L26 6Z" fill="#F8FAFC" stroke="#FFFFFF" strokeWidth="1.2" strokeLinejoin="round" />
    <path d="M18 20L22 24M21 23L25 27" stroke="#F59E0B" strokeWidth="3" strokeLinecap="round" />
    <path d="M14 20L10 24M11 23L7 27" stroke="#F59E0B" strokeWidth="3" strokeLinecap="round" />
  </svg>
);

/** Sculpted League Shield Crest */
export const LeagueShieldArt: React.FC<IconProps & { color: string }> = ({
  size = 24,
  color,
  className,
}) => (
  <svg width={size} height={size} viewBox="0 0 32 32" fill="none" className={className}>
    <path
      d="M16 3L27 7.2V15.4C27 22.2 22.3 27.1 16 29.2C9.7 27.1 5 22.2 5 15.4V7.2L16 3Z"
      fill={color}
      stroke="rgba(255,255,255,0.75)"
      strokeWidth="1.8"
      strokeLinejoin="round"
    />
    <path d="M16 5.5L24.5 8.7V15.2C24.5 20.5 20.9 24.5 16 26.4V5.5Z" fill="rgba(0,0,0,0.18)" />
    <path
      d="M16 10.5L17.8 14.1L21.8 14.7L18.9 17.5L19.6 21.5L16 19.6L12.4 21.5L13.1 17.5L10.2 14.7L14.2 14.1L16 10.5Z"
      fill="#FFFFFF"
    />
  </svg>
);

/** KuboClash Sculpted Block Emblem */
export const KuboCrest: React.FC<{ size?: number }> = ({ size = 46 }) => (
  <svg width={size} height={size} viewBox="0 0 64 64" fill="none">
    <defs>
      <linearGradient id="kc_bg" x1="8" y1="6" x2="56" y2="58" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stopColor="#38BDF8" />
        <stop offset="55%" stopColor="#2563EB" />
        <stop offset="100%" stopColor="#1E1B4B" />
      </linearGradient>
    </defs>
    <rect x="4" y="4" width="56" height="56" rx="16" fill="url(#kc_bg)" stroke="#BAE6FD" strokeWidth="2.5" />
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

/**
 * Rich 3D glossy game-grade Ability Emblems (used in Shop, Bundles, and Play Arena)
 */
export const AbilityIconArt: React.FC<{
  type: 'rotate' | 'hold' | 'reroll' | 'bomb';
  size?: number;
}> = ({ type, size = 28 }) => {
  if (type === 'rotate') {
    return (
      <svg width={size} height={size} viewBox="0 0 44 44" fill="none">
        <defs>
          <linearGradient id="ab_rot_bg" x1="6" y1="4" x2="38" y2="40" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#38BDF8" />
            <stop offset="100%" stopColor="#1D4ED8" />
          </linearGradient>
        </defs>
        <rect x="3" y="5" width="38" height="36" rx="12" fill="#0F296B" />
        <rect x="3" y="3" width="38" height="35" rx="12" fill="url(#ab_rot_bg)" stroke="#BAE6FD" strokeWidth="1.8" />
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
      <svg width={size} height={size} viewBox="0 0 44 44" fill="none">
        <defs>
          <linearGradient id="ab_hold_bg" x1="6" y1="4" x2="38" y2="40" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#C084FC" />
            <stop offset="100%" stopColor="#6D28D9" />
          </linearGradient>
        </defs>
        <rect x="3" y="5" width="38" height="36" rx="12" fill="#3B0764" />
        <rect x="3" y="3" width="38" height="35" rx="12" fill="url(#ab_hold_bg)" stroke="#EDE9FE" strokeWidth="1.8" />
        <rect x="7" y="5.5" width="30" height="11" rx="5.5" fill="rgba(255,255,255,0.28)" />
        {/* Vault box */}
        <rect x="11" y="13" width="22" height="16" rx="4.5" fill="#FDE047" stroke="#FFFBEB" strokeWidth="1.6" />
        <rect x="14" y="15.5" width="16" height="4" rx="2" fill="rgba(255,255,255,0.5)" />
        <path d="M22 17V25M18 21H26" stroke="#581C87" strokeWidth="2.8" strokeLinecap="round" />
      </svg>
    );
  }
  if (type === 'reroll') {
    return (
      <svg width={size} height={size} viewBox="0 0 44 44" fill="none">
        <defs>
          <linearGradient id="ab_dice_bg" x1="6" y1="4" x2="38" y2="40" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#4ADE80" />
            <stop offset="100%" stopColor="#047857" />
          </linearGradient>
        </defs>
        <rect x="3" y="5" width="38" height="36" rx="12" fill="#064E3B" />
        <rect x="3" y="3" width="38" height="35" rx="12" fill="url(#ab_dice_bg)" stroke="#BBF7D0" strokeWidth="1.8" />
        <rect x="7" y="5.5" width="30" height="11" rx="5.5" fill="rgba(255,255,255,0.28)" />
        {/* 3D Ivory Die */}
        <rect x="11.5" y="10.5" width="21" height="20" rx="5" fill="#FFFBEB" stroke="#A7F3D0" strokeWidth="1.5" />
        <circle cx="17" cy="16" r="2.2" fill="#065F46" />
        <circle cx="27" cy="16" r="2.2" fill="#065F46" />
        <circle cx="22" cy="20.5" r="2.3" fill="#EA580C" />
        <circle cx="17" cy="25" r="2.2" fill="#065F46" />
        <circle cx="27" cy="25" r="2.2" fill="#065F46" />
      </svg>
    );
  }
  // bomb
  return (
    <svg width={size} height={size} viewBox="0 0 44 44" fill="none">
      <defs>
        <linearGradient id="ab_bomb_bg" x1="6" y1="4" x2="38" y2="40" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FB923C" />
          <stop offset="100%" stopColor="#DC2626" />
        </linearGradient>
        <radialGradient id="ab_bomb_orb" cx="0.35" cy="0.3" r="0.7">
          <stop offset="0%" stopColor="#475569" />
          <stop offset="55%" stopColor="#1E293B" />
          <stop offset="100%" stopColor="#020617" />
        </radialGradient>
      </defs>
      <rect x="3" y="5" width="38" height="36" rx="12" fill="#7F1D1D" />
      <rect x="3" y="3" width="38" height="35" rx="12" fill="url(#ab_bomb_bg)" stroke="#FED7AA" strokeWidth="1.8" />
      <rect x="7" y="5.5" width="30" height="10" rx="5" fill="rgba(255,255,255,0.28)" />
      <circle cx="20" cy="23.5" r="9.5" fill="url(#ab_bomb_orb)" stroke="#FDBA74" strokeWidth="1.5" />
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
      <svg width={size} height={size} viewBox="0 0 24 24" fill="none">
        <rect x="3" y="8" width="18" height="12" rx="3" fill="#FBBF24" stroke="#FEF08A" strokeWidth="1.5" />
        <rect x="2" y="6" width="20" height="4.5" rx="2" fill="#F59E0B" stroke="#FEF08A" strokeWidth="1.3" />
        <rect x="10.2" y="6" width="3.6" height="14" fill="#EF4444" />
        <path d="M12 6C10.5 3.2 7 3.5 7.5 6H12ZM12 6C13.5 3.2 17 3.5 16.5 6H12Z" fill="#FB7185" />
      </svg>
    );
  }
  if (kind === 'themes') {
    return (
      <svg width={size} height={size} viewBox="0 0 24 24" fill="none">
        <rect x="3" y="4" width="18" height="16" rx="4" fill="#1D4ED8" stroke="#93C5FD" strokeWidth="1.5" />
        <path d="M4 17L9.5 11L13.5 15L16.5 12L20 17V18C20 19.1 19.1 20 18 20H6C4.9 20 4 19.1 4 18V17Z" fill="#34D399" />
        <circle cx="16.5" cy="8.5" r="2.2" fill="#FDE047" />
      </svg>
    );
  }
  if (kind === 'skins') {
    return (
      <svg width={size} height={size} viewBox="0 0 24 24" fill="none">
        <rect x="3" y="3" width="8.5" height="8.5" rx="2.5" fill="#38BDF8" stroke="#BAE6FD" strokeWidth="1.2" />
        <rect x="12.5" y="3" width="8.5" height="8.5" rx="2.5" fill="#FB7185" stroke="#FECDD3" strokeWidth="1.2" />
        <rect x="3" y="12.5" width="8.5" height="8.5" rx="2.5" fill="#FBBF24" stroke="#FEF08A" strokeWidth="1.2" />
        <rect x="12.5" y="12.5" width="8.5" height="8.5" rx="2.5" fill="#4ADE80" stroke="#BBF7D0" strokeWidth="1.2" />
      </svg>
    );
  }
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <circle cx="12" cy="12" r="9" fill="#F97316" stroke="#FED7AA" strokeWidth="1.5" />
      <path d="M13 5.5L7.5 13H12L11 18.5L16.5 11H12L13 5.5Z" fill="#FEF08A" />
    </svg>
  );
};

/** Bespoke Bundle Artwork for Non-Theme Packs (Treasure Chest / Trophy Pouch / Ability Crate) */
export const BundlePackArtwork: React.FC<{ bundleId: string }> = ({ bundleId }) => {
  if (bundleId === 'bundle_ability_boost' || bundleId === 'pack_ability_pro') {
    const iconSize = bundleId === 'pack_ability_pro' ? 42 : 38;
    return (
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 6, zIndex: 2 }}>
        <AbilityIconArt type="rotate" size={iconSize} />
        <AbilityIconArt type="hold" size={iconSize} />
        <AbilityIconArt type="reroll" size={iconSize} />
        <AbilityIconArt type="bomb" size={iconSize} />
      </div>
    );
  }

  if (
    bundleId === 'pack_trophies_chest' ||
    bundleId === 'pack_trophies_royal' ||
    bundleId === 'pack_trophies_emperor'
  ) {
    const isRoyal = bundleId === 'pack_trophies_royal' || bundleId === 'pack_trophies_emperor';
    const scale = bundleId === 'pack_trophies_emperor' ? 1.12 : 1;
    return (
      <svg
        width="96"
        height="82"
        viewBox="0 0 96 82"
        fill="none"
        style={{
          zIndex: 2,
          transform: scale !== 1 ? `scale(${scale})` : undefined,
          filter: 'drop-shadow(0 8px 14px rgba(8,15,38,0.45))',
        }}
      >
        <defs>
          <linearGradient id="chestGold" x1="12" y1="12" x2="84" y2="74" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#FEF08A" />
            <stop offset="50%" stopColor="#F59E0B" />
            <stop offset="100%" stopColor="#92400E" />
          </linearGradient>
        </defs>
        <ellipse cx="48" cy="34" rx="34" ry="20" fill={isRoyal ? '#38BDF8' : '#FDE047'} opacity="0.32" />
        <path d="M16 32C18 16 32 10 48 10C64 10 78 16 80 32H16Z" fill={isRoyal ? '#581C87' : '#78350F'} stroke="#FBBF24" strokeWidth="3.5" />
        <circle cx="34" cy="33" r="8" fill="#FACC15" stroke="#FEF08A" strokeWidth="2" />
        <circle cx="48" cy="28" r="10" fill="#FDE047" stroke="#FFFFFF" strokeWidth="2" />
        <circle cx="62" cy="33" r="8" fill="#F59E0B" stroke="#FEF08A" strokeWidth="2" />
        <polygon points="48,17 53,24 48,30 43,24" fill={isRoyal ? '#E879F9' : '#38BDF8'} stroke="#E0F2FE" strokeWidth="1.5" />
        <rect x="14" y="36" width="68" height="36" rx="9" fill={isRoyal ? '#7C2D12' : '#92400E'} stroke="url(#chestGold)" strokeWidth="4" />
        <rect x="14" y="47" width="68" height="7" fill="url(#chestGold)" />
        <rect x="41" y="41" width="14" height="17" rx="4" fill="#FEF08A" stroke="#78350F" strokeWidth="2.2" />
        <circle cx="48" cy="49.5" r="2.6" fill="#78350F" />
      </svg>
    );
  }

  // Trophy Pouch (pack_trophies_small)
  return (
    <svg width="86" height="82" viewBox="0 0 86 82" fill="none" style={{ zIndex: 2, filter: 'drop-shadow(0 8px 14px rgba(0,0,0,0.45))' }}>
      <defs>
        <radialGradient id="pouchBody" cx="0.38" cy="0.35" r="0.7">
          <stop offset="0%" stopColor="#F59E0B" />
          <stop offset="65%" stopColor="#B45309" />
          <stop offset="100%" stopColor="#78350F" />
        </radialGradient>
      </defs>
      <ellipse cx="43" cy="36" rx="28" ry="22" fill="#FDE047" opacity="0.25" />
      {/* Pouch top flare */}
      <path d="M29 15L36 27H50L57 15C50 19 36 19 29 15Z" fill="#D97706" stroke="#FEF08A" strokeWidth="2" />
      {/* Pouch sack */}
      <path d="M32 27H54C66 35 70 50 64 64C59 73 27 73 22 64C16 50 20 35 32 27Z" fill="url(#pouchBody)" stroke="#FDE047" strokeWidth="2.5" />
      <rect x="30" y="25" width="26" height="5.5" rx="2.7" fill="#FEF08A" />
      {/* Golden Trophy Emblem stamped on pouch */}
      <path d="M35 39H51V46C51 50.5 47.5 54 43 54C38.5 54 35 50.5 35 46V39Z" fill="#FEF08A" />
      <rect x="40.5" y="54" width="5" height="4" fill="#FDE047" />
      <rect x="37" y="58" width="12" height="3.5" rx="1.7" fill="#FEF08A" />
    </svg>
  );
};
