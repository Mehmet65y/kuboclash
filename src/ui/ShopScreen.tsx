import React, { Suspense, useCallback, useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { AppLanguage, formatNumber, t, tPlural } from '../systems/i18n';
import {
  getLocalizedAbilityName,
  getLocalizedBundleName,
  getLocalizedSkinName,
  getLocalizedThemeName,
  localizeShopBadge,
} from '../systems/locales/catalog';
import { AbilityType } from '../engine/types';
import { SAMPLE_PIECES } from './bundleSamples';
import { PieceMini } from '../render/PieceMini';
import { SKIN_PLACEMENT_SFX, sound } from '../render/audio';
import { ThemePreviewBoard } from '../render/ThemePreviewBoard';
import { billing, BillingProviderMode } from '../systems/billing';
import { ABILITY_CATALOG, PlayerProfile } from '../systems/economy';
import { DAILY_REWARDED_AD_LIMIT, REWARDED_AD_OFFERS, RewardedAdPlacement } from '../systems/rewardedAds';
import {
  FIRST_PURCHASE_BONUS,
  getDailyFlashDealBundle,
  KUBO_PASS_GOLD_BUNDLE,
  StoreBundle,
  TL_STORE_BUNDLES,
} from '../systems/storeBundles';
import {
  BLOCK_SKINS,
  BlockSkin,
  BlockSkinStyle,
  GameTheme,
  getBlockSkinById,
  getShowcaseThemes,
  getThemeById,
  getThemeThumbnailUrl,
} from '../systems/themes';
import {
  AbilityIconArt,
  BundlePackArtwork,
  ChainBand3D,
  CheckTickIcon,
  CloseCrossIcon,
  CrownArt,
  CrownTierIcon,
  EyePreviewIcon,
  FilmRewardIcon,
  Padlock3DArt,
  PlayArrowIcon,
  RefreshTrayIcon,
  ShieldProtectIcon,
  ShopCategoryArt,
  SoundOnIcon,
  SparkleMagicIcon,
  TreasureChestIcon,
  TrophyArt,
} from './GameIcons';

export type ShopTab = 'bundles' | 'themes' | 'skins' | 'abilities';

interface ShopScreenProps {
  profile: PlayerProfile;
  language?: AppLanguage;
  initialTab?: ShopTab;
  onTabChange?: (tab: ShopTab) => void;
  onBuyOrEquipTheme: (themeId: string) => void;
  onBuyOrEquipSkin: (skinId: BlockSkinStyle) => void;
  onBuyAbility: (ability: AbilityType) => void;
  onPurchaseBundle: (bundle: StoreBundle) => void | Promise<void>;
  onRestorePurchases?: () => void | Promise<void>;
  onClaimRewardedAd?: (placement: RewardedAdPlacement) => void | Promise<void>;
  billingMode?: BillingProviderMode;
  billingBusy?: boolean;
  remainingAds?: number;
  onTryTheme: (themeId: string) => void;
}

const BundleInspectorModal = React.lazy(() => import('./BundleInspectorModal'));

const ModalLoadingFallback: React.FC<{ language: AppLanguage }> = ({ language }) => (
  <div className="modal-backdrop" role="status" aria-live="polite">
    <div
      style={{
        background: 'linear-gradient(180deg, #132554 0%, #0b1636 100%)',
        border: '1.5px solid rgba(56, 189, 248, 0.38)',
        borderRadius: 16,
        padding: '16px 24px',
        color: '#e0f2fe',
        fontSize: 14,
        fontWeight: 800,
        letterSpacing: '0.02em',
        boxShadow: '0 14px 32px rgba(8, 17, 42, 0.5)',
        display: 'inline-flex',
        alignItems: 'center',
        gap: 10,
      }}
    >
      <span
        style={{
          width: 10,
          height: 10,
          borderRadius: '50%',
          background: '#38bdf8',
          boxShadow: '0 0 10px rgba(56, 189, 248, 0.7)',
          animation: 'vsOrbPulse 1.2s ease-in-out infinite',
          flexShrink: 0,
        }}
      />
      <span>{language === 'tr' ? 'Yükleniyor...' : 'Loading...'}</span>
    </div>
  </div>
);

const EN_ABILITY_DESCRIPTIONS: Record<AbilityType, string> = {
  rotate: 'Rotate a tray piece 90° to fit tight gaps.',
  hold: 'Save a piece for later in your reserve slot.',
  reroll: 'Swap all tray pieces for a fresh balanced set.',
  bomb: 'Blast any 3×3 area on the board instantly.',
};

const AMBIENT_FX_LABELS: Record<GameTheme['ambientEffect'], string> = {
  sparkles: 'Sparkles FX',
  snow: 'Snowfall FX',
  embers: 'Embers FX',
  dust: 'Stardust FX',
  bubbles: 'Bubbles FX',
};

const STOREFRONT_CTA_BASE: React.CSSProperties = {
  width: '100%',
  minHeight: 34,
  padding: '8px 10px',
  borderRadius: 12,
  fontSize: 12.5,
  fontWeight: 800,
  lineHeight: 1.1,
  display: 'inline-flex',
  alignItems: 'center',
  justifyContent: 'center',
  gap: 5,
  whiteSpace: 'nowrap',
};

const STOREFRONT_CTA_STYLES = {
  buy: {
    ...STOREFRONT_CTA_BASE,
    background: 'linear-gradient(180deg, #fde047 0%, #f59e0b 100%)',
    border: '1.5px solid #fef08a',
    boxShadow: 'inset 0 1.5px 0 rgba(255, 255, 255, 0.72), 0 3px 0 #b45309',
    color: '#451a03',
    textShadow: '0 1px 0 rgba(255, 255, 255, 0.5)',
  },
  equip: {
    ...STOREFRONT_CTA_BASE,
    background: 'linear-gradient(180deg, #3b82f6 0%, #1d4ed8 100%)',
    border: '1.5px solid #93c5fd',
    boxShadow: 'inset 0 1.5px 0 rgba(191, 219, 254, 0.55), 0 3px 0 #1e3a8a',
    color: '#f8fafc',
    textShadow: '0 1px 0 #1e3a8a',
  },
  equipped: {
    ...STOREFRONT_CTA_BASE,
    background: 'linear-gradient(180deg, #4ade80 0%, #16a34a 100%)',
    border: '1.5px solid #86efac',
    boxShadow: 'inset 0 1.5px 0 rgba(187, 247, 208, 0.6), 0 3px 0 #15803d',
    color: '#f8fafc',
    textShadow: '0 1px 0 #14532d',
  },
  exclusive: {
    ...STOREFRONT_CTA_BASE,
    fontSize: 11.5,
    background: 'linear-gradient(180deg, #78350f 0%, #451a03 100%)',
    border: '1.5px solid #facc15',
    boxShadow: 'inset 0 1.5px 0 rgba(254, 240, 138, 0.3), 0 3px 0 #1c0b01',
    color: '#fef08a',
    textShadow: '0 1px 0 #1c0b01',
  },
} satisfies Record<'buy' | 'equip' | 'equipped' | 'exclusive', React.CSSProperties>;

function getLocalizedBundleSummary(
  language: AppLanguage,
  bundle: StoreBundle,
  isSpotlight: boolean
): string {
  if (language === 'tr') {
    return isSpotlight ? bundle.highlights.slice(0, 2).join(' • ') : bundle.highlights[0] ?? '';
  }

  const parts: string[] = [];
  if (bundle.contents.themes?.length) {
    parts.push(
      bundle.contents.themes
        .map((id) => getLocalizedThemeName(language, id, getThemeById(id).name))
        .join(' + ')
    );
  }
  if (bundle.contents.skins?.length) {
    parts.push(
      bundle.contents.skins
        .map((id) => getLocalizedSkinName(language, id, getBlockSkinById(id).name))
        .join(' + ')
    );
  }
  if (bundle.contents.abilities) {
    const totalAbilities = Object.values(bundle.contents.abilities).reduce((sum, n) => sum + (n ?? 0), 0);
    if (totalAbilities > 0) {
      parts.push(`${totalAbilities}× ${t(language, 'shop_tab_abilities')}`);
    }
  }
  if (bundle.contents.trophies) {
    parts.push(tPlural(language, 'reward_trophies_one', 'reward_trophies_other', bundle.contents.trophies));
  }

  const sliceCount = isSpotlight ? 2 : 1;
  return parts.slice(0, sliceCount).join(' • ') || bundle.highlights[0] || '';
}

export const ShopScreen: React.FC<ShopScreenProps> = ({
  profile,
  language = 'en',
  initialTab = 'bundles',
  onTabChange,
  onBuyOrEquipTheme,
  onBuyOrEquipSkin,
  onBuyAbility,
  onPurchaseBundle,
  onRestorePurchases,
  onClaimRewardedAd,
  billingMode = 'sandbox',
  billingBusy = false,
  remainingAds = DAILY_REWARDED_AD_LIMIT,
  onTryTheme,
}) => {
  const [tab, setTab] = useState<ShopTab>(initialTab);
  const [bundleFilter, setBundleFilter] = useState<'all' | 'collections' | 'trophies'>('all');
  const [themeFilter, setThemeFilter] = useState<'all' | 'owned' | 'locked'>('all');
  const [previewTheme, setPreviewTheme] = useState<GameTheme | null>(null);
  const [previewSkin, setPreviewSkin] = useState<BlockSkin | null>(null);
  const [inspectBundle, setInspectBundle] = useState<StoreBundle | null>(null);
  const [watchingAd, setWatchingAd] = useState<RewardedAdPlacement | null>(null);

  useEffect(() => {
    const onCloseLocalModal = (e: Event) => {
      if (previewSkin) {
        e.preventDefault();
        setPreviewSkin(null);
        return;
      }
      if (previewTheme) {
        e.preventDefault();
        setPreviewTheme(null);
        return;
      }
      if (inspectBundle) {
        e.preventDefault();
        setInspectBundle(null);
      }
    };
    window.addEventListener('kuboclash:close-local-modal', onCloseLocalModal);
    return () => window.removeEventListener('kuboclash:close-local-modal', onCloseLocalModal);
  }, [previewSkin, previewTheme, inspectBundle]);

  const triggerOptInAd = async (placement: RewardedAdPlacement) => {
    if (!onClaimRewardedAd || watchingAd || remainingAds <= 0) return;
    setWatchingAd(placement);
    try {
      await new Promise((r) => window.setTimeout(r, 900));
      await onClaimRewardedAd(placement);
    } finally {
      setWatchingAd(null);
    }
  };

  useEffect(() => {
    setTab(initialTab);
  }, [initialTab]);

  const selectTab = useCallback((next: ShopTab) => {
    setTab(next);
    onTabChange?.(next);
  }, [onTabChange]);

  const activeTheme = getThemeById(profile.activeTheme);
  const activeSkin = getBlockSkinById(profile.activeBlockSkin);
  // 3B Curation: 8 signature + 3 seasonal reserve painted .jpg themes (7 primitive .svg themes hidden)
  const showcaseThemes = useMemo(() => getShowcaseThemes(true), []);
  const ownedShowcaseCount = useMemo(
    () => showcaseThemes.filter((t) => profile.unlockedThemes.includes(t.id)).length,
    [showcaseThemes, profile.unlockedThemes]
  );

  const resolveBundleArtwork = useCallback((artworkUrl?: string): string | undefined => {
    if (!artworkUrl) return undefined;
    if (artworkUrl.endsWith('.svg')) {
      const slug = artworkUrl.replace(/^\/themes\//, '').replace(/\.svg$/i, '');
      return getThemeThumbnailUrl(getThemeById(slug));
    }
    return artworkUrl;
  }, []);

  const { sortedBundles, spotlightBundle } = useMemo(() => {
    const filtered = TL_STORE_BUNDLES.filter((b) => {
      if (bundleFilter === 'collections') return Boolean(b.contents.themes?.length || b.contents.skins?.length);
      if (bundleFilter === 'trophies') return !b.contents.themes?.length && !b.contents.skins?.length;
      return true;
    });
    const sorted = [...filtered].sort((a, b) => {
      const aOwned = a.oneTimeOnly && profile.purchasedBundles.includes(a.id) ? 1 : 0;
      const bOwned = b.oneTimeOnly && profile.purchasedBundles.includes(b.id) ? 1 : 0;
      return aOwned - bOwned;
    });
    const dailyFlash = getDailyFlashDealBundle(profile.purchasedBundles);
    const spotlight =
      bundleFilter === 'all' && sorted.some((b) => b.id === dailyFlash.id)
        ? dailyFlash
        : sorted.find((b) => !(b.oneTimeOnly && profile.purchasedBundles.includes(b.id))) ?? sorted[0];
    return { sortedBundles: sorted, spotlightBundle: spotlight };
  }, [bundleFilter, profile.purchasedBundles]);

  const filteredThemes = useMemo(
    () =>
      showcaseThemes.filter((theme) => {
        const owned = profile.unlockedThemes.includes(theme.id);
        if (themeFilter === 'owned') return owned;
        if (themeFilter === 'locked') return !owned;
        return true;
      }),
    [showcaseThemes, themeFilter, profile.unlockedThemes]
  );

  return (
    <div className="screen-body">
      <div className="tab-bar">
        <button className={`tab-btn shop-tab-btn ${tab === 'bundles' ? 'active' : ''}`} onClick={() => selectTab('bundles')}>
          <ShopCategoryArt kind="bundles" size={14} />
          <span>{t(language, 'shop_tab_bundles')}</span>
        </button>
        <button className={`tab-btn shop-tab-btn ${tab === 'themes' ? 'active' : ''}`} onClick={() => selectTab('themes')}>
          <ShopCategoryArt kind="themes" size={14} />
          <span>{t(language, 'shop_tab_themes')}</span>
        </button>
        <button className={`tab-btn shop-tab-btn ${tab === 'skins' ? 'active' : ''}`} onClick={() => selectTab('skins')}>
          <ShopCategoryArt kind="skins" size={14} />
          <span>{t(language, 'shop_tab_skins')}</span>
        </button>
        <button className={`tab-btn shop-tab-btn ${tab === 'abilities' ? 'active' : ''}`} onClick={() => selectTab('abilities')}>
          <ShopCategoryArt kind="abilities" size={14} />
          <span>{t(language, 'shop_tab_abilities')}</span>
        </button>
      </div>

      <div key={tab} className="tab-stage">
      {/* TAB 1: SLEEK 2-COLUMN BUNDLE SHOWCASE (Tap any pack to inspect everything inside!) */}
      {tab === 'bundles' && (
        <>
          {/* Compact 1-strip promo row (First Purchase + Free Daily Trophy Ad) */}
          {(profile.purchasedBundles.length === 0 || onClaimRewardedAd) && (
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, alignItems: 'stretch' }}>
              {profile.purchasedBundles.length === 0 && (
                <div
                  className="daily-chest-banner ready shop-promo-card"
                  style={{ flex: '1 1 195px', minWidth: 0, marginBottom: 0, padding: '6px 9px' }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
                    <TreasureChestIcon size={24} />
                    <div style={{ textAlign: 'left', minWidth: 0 }}>
                      <div className="font-display" style={{ fontSize: 12, fontWeight: 700, color: '#451a03', lineHeight: 1.15 }}>
                        {t(language, 'shop_first_gift_title')}
                      </div>
                      <div className="tabular-nums" style={{ fontSize: 10.5, fontWeight: 800, color: '#78350f', lineHeight: 1.15 }}>
                        {tPlural(language, 'reward_trophies_one', 'reward_trophies_other', FIRST_PURCHASE_BONUS.trophies)} &amp; +{FIRST_PURCHASE_BONUS.bomb} {t(language, 'ability_bomb')}
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {onClaimRewardedAd && (
                <button
                  type="button"
                  className="btn-game btn-gold tabular-nums"
                  style={{
                    minHeight: 46,
                    padding: profile.purchasedBundles.length > 0 ? '8px 14px' : '6px 10px',
                    fontSize: profile.purchasedBundles.length > 0 ? 13 : 11.5,
                    borderRadius: 14,
                    flex: profile.purchasedBundles.length > 0 ? 1 : undefined,
                    flexShrink: 0,
                    display: 'inline-flex',
                    alignItems: 'center',
                    justifyContent: profile.purchasedBundles.length > 0 ? 'space-between' : 'center',
                    gap: 8,
                  }}
                  disabled={remainingAds <= 0 || Boolean(watchingAd)}
                  onClick={() => void triggerOptInAd('daily_trophies')}
                  title={t(language, 'shop_free_ad_badge', remainingAds, DAILY_REWARDED_AD_LIMIT)}
                >
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: 7 }}>
                    <FilmRewardIcon size={16} color="#451a03" />
                    {profile.purchasedBundles.length > 0 && (
                      <span>{t(language, 'shop_free_ad_badge', remainingAds, DAILY_REWARDED_AD_LIMIT)}</span>
                    )}
                  </span>
                  <span>
                    {watchingAd === 'daily_trophies'
                      ? '...'
                      : remainingAds > 0
                        ? profile.purchasedBundles.length > 0
                          ? tPlural(language, 'reward_trophies_one', 'reward_trophies_other', 10)
                          : `${tPlural(language, 'reward_trophies_one', 'reward_trophies_other', 10)} (${remainingAds})`
                        : t(language, 'shop_tomorrow')}
                  </span>
                </button>
              )}
            </div>
          )}

          {/* Featured Premium Memberships & Passes Showcase: VIP + No-Ads + Battle Pass */}
          {(() => {
            const noAdsBundle = TL_STORE_BUNDLES.find((b) => b.id === 'bundle_no_ads');
            const vipBundle = TL_STORE_BUNDLES.find((b) => b.id === 'sub_royal_vip');
            const vipActive = Boolean(profile.vipExpiresAt && profile.vipExpiresAt > Date.now());
            const vipDaysLeft = vipActive
              ? Math.max(1, Math.ceil((profile.vipExpiresAt! - Date.now()) / 86_400_000))
              : 0;
            const noAdsOwned = Boolean(profile.noAdsUnlocked || profile.purchasedBundles.includes('bundle_no_ads'));
            const passGoldOwned = Boolean(profile.kuboPass?.goldUnlocked);

            const featuredCards = [
              vipBundle
                ? {
                    bundle: vipBundle,
                    eyebrow: vipActive ? `VIP AKTİF • ${vipDaysLeft} GÜN` : 'AYLIK ABONELİK',
                    title: 'Kraliyet VIP',
                    sub: 'Reklamsız + +%25 Kupa + 600 🏆',
                    bg: 'linear-gradient(135deg, #b45309 0%, #1d4ed8 100%)',
                    border: '#fde047',
                    owned: false,
                    icon: <CrownTierIcon size={24} color="#fde047" />,
                  }
                : null,
              noAdsBundle
                ? {
                    bundle: noAdsBundle,
                    eyebrow: noAdsOwned ? 'KALICI AKTİF' : 'TEK SEFERLİK',
                    title: 'Reklam Kaldır',
                    sub: 'Kalıcı Reklamsız + 350 🏆',
                    bg: 'linear-gradient(135deg, #0369a1 0%, #0f766e 100%)',
                    border: '#7dd3fc',
                    owned: noAdsOwned,
                    icon: <ShieldProtectIcon size={24} color="#bae6fd" />,
                  }
                : null,
              {
                bundle: KUBO_PASS_GOLD_BUNDLE,
                eyebrow: passGoldOwned ? 'ALTIN YOL AÇIK' : 'SEZON BİLETİ',
                title: 'Kubo Battle Pass',
                sub: '20 Kademe • 3 Blok + Tema',
                bg: 'linear-gradient(135deg, #d97706 0%, #065f46 100%)',
                border: '#fbbf24',
                owned: passGoldOwned,
                icon: <SparkleMagicIcon size={24} color="#fef08a" />,
              },
            ].filter((c): c is NonNullable<typeof c> => Boolean(c));

            return (
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fit, minmax(112px, 1fr))',
                  gap: 8,
                  marginBottom: 8,
                }}
              >
                {featuredCards.map((card) => (
                  <button
                    key={card.bundle.id}
                    type="button"
                    onClick={() => {
                      sound.playClick();
                      setInspectBundle(card.bundle);
                    }}
                    style={{
                      position: 'relative',
                      display: 'flex',
                      flexDirection: 'column',
                      alignItems: 'flex-start',
                      justifyContent: 'space-between',
                      gap: 6,
                      padding: '10px 10px 9px',
                      borderRadius: 16,
                      background: card.bg,
                      border: `2px solid ${card.border}`,
                      boxShadow: '0 5px 0 rgba(9, 16, 42, 0.55), inset 0 1.5px 0 rgba(255,255,255,0.34)',
                      color: '#f8fafc',
                      textAlign: 'left',
                      cursor: 'pointer',
                      overflow: 'hidden',
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', width: '100%' }}>
                      <span
                        style={{
                          fontSize: 9.5,
                          fontWeight: 900,
                          padding: '2px 6px',
                          borderRadius: 999,
                          background: 'rgba(9, 16, 42, 0.55)',
                          color: '#fde047',
                          letterSpacing: '0.04em',
                        }}
                      >
                        {card.eyebrow}
                      </span>
                      {card.icon}
                    </div>
                    <div>
                      <div className="font-display" style={{ fontSize: 13.5, fontWeight: 800, lineHeight: 1.15 }}>
                        {card.title}
                      </div>
                      <div style={{ fontSize: 10.5, fontWeight: 700, color: '#e0f2fe', marginTop: 2, lineHeight: 1.25 }}>
                        {card.sub}
                      </div>
                    </div>
                    <span
                      className="tabular-nums"
                      style={{
                        width: '100%',
                        textAlign: 'center',
                        padding: '5px 8px',
                        borderRadius: 10,
                        fontSize: 11.5,
                        fontWeight: 900,
                        background: card.owned
                          ? 'linear-gradient(180deg, #4ade80 0%, #16a34a 100%)'
                          : 'linear-gradient(180deg, #fde047 0%, #f59e0b 100%)',
                        color: card.owned ? '#f8fafc' : '#451a03',
                        boxShadow: card.owned ? '0 2px 0 #15803d' : '0 2px 0 #b45309',
                      }}
                    >
                      {card.owned ? 'SAHİPSİN' : billing.getDisplayPrice(card.bundle)}
                    </span>
                  </button>
                ))}
              </div>
            );
          })()}

          <div className="shop-filter-row">
            {(
              [
                { id: 'all', label: t(language, 'shop_filter_all', TL_STORE_BUNDLES.length) },
                {
                  id: 'collections',
                  label: t(language, 'shop_filter_collections', TL_STORE_BUNDLES.filter((b) => Boolean(b.contents.themes?.length || b.contents.skins?.length)).length),
                },
                {
                  id: 'trophies',
                  label: t(language, 'shop_filter_trophies', TL_STORE_BUNDLES.filter((b) => !b.contents.themes?.length && !b.contents.skins?.length).length),
                },
              ] as const
            ).map((f) => (
              <button
                key={f.id}
                className={`shop-filter-pill tabular-nums ${bundleFilter === f.id ? 'active' : ''}`}
                onClick={() => setBundleFilter(f.id)}
              >
                {f.label}
              </button>
            ))}
          </div>

          <div key={bundleFilter} className="pack-grid tab-stage">
            {sortedBundles.map((bundle) => {
                const alreadyOwned = bundle.oneTimeOnly && profile.purchasedBundles.includes(bundle.id);
                const isSpotlight = spotlightBundle?.id === bundle.id;
                const resolvedArtwork = resolveBundleArtwork(bundle.artworkUrl);
                const itemCount =
                  (bundle.contents.themes?.length ?? 0) +
                  (bundle.contents.skins?.length ?? 0) +
                  (bundle.contents.abilities ? 1 : 0) +
                  (bundle.contents.trophies ? 1 : 0);

                return (
                  <button
                    key={bundle.id}
                    className={`theme-pack-card ${alreadyOwned ? 'equipped' : isSpotlight ? 'exclusive-gold shop-spotlight-card' : ''}`}
                    style={isSpotlight ? { gridColumn: '1 / -1' } : undefined}
                    onClick={() => setInspectBundle(bundle)}
                  >
                    <div
                      className="theme-pack-art"
                      style={{
                        ...(isSpotlight ? { height: 146 } : undefined),
                        gap: 4,
                        background: resolvedArtwork ? '#111e42' : bundle.accentGradient,
                      }}
                    >
                      {resolvedArtwork && (
                        <>
                          <img
                            src={resolvedArtwork}
                            alt={getLocalizedBundleName(language, bundle.id, bundle.name)}
                            className="theme-pack-img"
                            loading="lazy"
                            decoding="async"
                            width={320}
                            height={isSpotlight ? 146 : 138}
                          />
                          <span
                            aria-hidden="true"
                            style={{
                              position: 'absolute',
                              inset: 0,
                              background:
                                'linear-gradient(180deg, rgba(9, 16, 42, 0.14) 0%, rgba(9, 16, 42, 0.04) 45%, rgba(9, 16, 42, 0.68) 100%)',
                              pointerEvents: 'none',
                            }}
                          />
                        </>
                      )}
                      {bundle.contents.skins && bundle.contents.skins.length > 0 && (
                        <div
                          aria-hidden="true"
                          style={{
                            position: 'absolute',
                            left: 8,
                            bottom: 8,
                            zIndex: 2,
                            padding: 4,
                            borderRadius: 10,
                            background: 'rgba(11, 22, 59, 0.82)',
                            border: '1.5px solid rgba(253, 224, 71, 0.55)',
                            boxShadow: '0 4px 10px rgba(9, 16, 42, 0.55)',
                          }}
                        >
                          <PieceMini
                            piece={SAMPLE_PIECES[0]}
                            skin={getBlockSkinById(bundle.contents.skins[0])}
                            cellSize={11}
                          />
                        </div>
                      )}
                      {alreadyOwned ? (
                        <span
                          className="pack-badge active"
                          style={{
                            maxWidth: 'calc(100% - 14px)',
                            overflow: 'hidden',
                            textOverflow: 'ellipsis',
                            whiteSpace: 'nowrap',
                          }}
                        >
                          {t(language, 'shop_owned_badge')}
                        </span>
                      ) : isSpotlight ? (
                        <span
                          className="pack-badge"
                          style={{
                            maxWidth: 'calc(100% - 14px)',
                            overflow: 'hidden',
                            textOverflow: 'ellipsis',
                            whiteSpace: 'nowrap',
                          }}
                        >
                          {language === 'tr' ? 'Özel Paket' : 'Special Bundle'}
                        </span>
                      ) : bundle.badge ? (
                        <span
                          className="pack-badge"
                          style={{
                            maxWidth: 'calc(100% - 14px)',
                            overflow: 'hidden',
                            textOverflow: 'ellipsis',
                            whiteSpace: 'nowrap',
                          }}
                        >
                          {bundle.badge.includes('%')
                            ? (language === 'tr' ? 'Avantaj Paketi' : 'Value Bundle')
                            : localizeShopBadge(language, bundle.badge)}
                        </span>
                      ) : null}

                      {!resolvedArtwork && (
                        <div
                          className="bundle-artwork-safe-stage"
                          style={{
                            position: 'absolute',
                            inset: 0,
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            padding: 10,
                            zIndex: 1,
                          }}
                        >
                          <div
                            style={{
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              transform: isSpotlight ? 'scale(1)' : 'scale(0.88)',
                              transformOrigin: 'center',
                            }}
                          >
                            <BundlePackArtwork bundleId={bundle.id} />
                          </div>
                        </div>
                      )}

                      <span className="pack-preview-hint tabular-nums" style={{ marginLeft: 'auto', flexShrink: 0 }}>
                        <EyePreviewIcon size={12} /> {t(language, 'shop_view_contents', itemCount)}
                      </span>
                    </div>

                    <div className="theme-pack-footer" style={{ padding: '7px 4px 8px', gap: 6 }}>
                      <div style={{ minWidth: 0 }}>
                        <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 6 }}>
                          <div
                            className="pack-title"
                            style={{
                              fontSize: isSpotlight ? 16 : 14.5,
                              lineHeight: 1.18,
                              display: '-webkit-box',
                              WebkitLineClamp: 2,
                              WebkitBoxOrient: 'vertical',
                              overflow: 'hidden',
                            }}
                          >
                            {getLocalizedBundleName(language, bundle.id, bundle.name)}
                          </div>
                        </div>
                        <div
                          className="pack-subtitle"
                          style={{
                            fontSize: 11,
                            color: '#334e86',
                            fontWeight: 700,
                            marginTop: 2,
                            lineHeight: 1.28,
                            display: '-webkit-box',
                            WebkitLineClamp: 2,
                            WebkitBoxOrient: 'vertical',
                            overflow: 'hidden',
                          }}
                        >
                          {getLocalizedBundleSummary(language, bundle, isSpotlight)}
                        </div>
                      </div>
                      <div className="pack-price-bar" style={{ marginTop: 'auto', width: '100%' }}>
                        {alreadyOwned ? (
                          <span className="price-capsule active" style={STOREFRONT_CTA_STYLES.equipped}>
                            <CheckTickIcon size={14} color="#f8fafc" /> {t(language, 'shop_owned_badge')}
                          </span>
                        ) : (
                          <span
                            className="price-capsule trophy tabular-nums"
                            style={{
                              ...STOREFRONT_CTA_STYLES.buy,
                              fontSize: isSpotlight ? 13.5 : 12,
                              padding: isSpotlight ? '8px 12px' : '8px 8px',
                            }}
                          >
                            <span>{billing.getDisplayPrice(bundle)}</span>
                          </span>
                        )}
                      </div>
                    </div>
                  </button>
                );
              })}
          </div>

          <div className="billing-footer-bar" style={{ flexWrap: 'wrap' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 7, minWidth: 0, flex: '1 1 200px' }}>
              <ShieldProtectIcon size={20} color="#22c55e" />
              <div style={{ minWidth: 0 }}>
                <div style={{ fontSize: 12, fontWeight: 800 }}>
                  {billingMode === 'google_play' ? t(language, 'shop_google_play_safe') : t(language, 'shop_preview_store')}
                </div>
                <div style={{ fontSize: 10.5, color: '#334e86', fontWeight: 700 }}>
                  {t(language, 'shop_restore_hint')}
                </div>
              </div>
            </div>
            {onRestorePurchases && (
              <button
                className="btn-game btn-slate"
                style={{ padding: '8px 12px', fontSize: 11, flexShrink: 0 }}
                disabled={billingBusy}
                onClick={() => void onRestorePurchases()}
              >
                <RefreshTrayIcon size={14} color="#1d4ed8" /> {t(language, 'shop_restore_btn')}
              </button>
            )}
          </div>
        </>
      )}

      {/* TAB 2: 2-Column Visual Theme Pack Showcase (Curated 3B Painted .jpg Only) */}
      {tab === 'themes' && (
        <>
          {/* Featured Premium Memberships & Passes Showcase: VIP + No-Ads + Battle Pass */}
          {(() => {
            const noAdsBundle = TL_STORE_BUNDLES.find((b) => b.id === 'bundle_no_ads');
            const vipBundle = TL_STORE_BUNDLES.find((b) => b.id === 'sub_royal_vip');
            const vipActive = Boolean(profile.vipExpiresAt && profile.vipExpiresAt > Date.now());
            const vipDaysLeft = vipActive
              ? Math.max(1, Math.ceil((profile.vipExpiresAt! - Date.now()) / 86_400_000))
              : 0;
            const noAdsOwned = Boolean(profile.noAdsUnlocked || profile.purchasedBundles.includes('bundle_no_ads'));
            const passGoldOwned = Boolean(profile.kuboPass?.goldUnlocked);

            const featuredCards = [
              vipBundle
                ? {
                    bundle: vipBundle,
                    eyebrow: vipActive ? `VIP AKTİF • ${vipDaysLeft} GÜN` : 'AYLIK ABONELİK',
                    title: 'Kraliyet VIP',
                    sub: 'Reklamsız + +%25 Kupa + 600 🏆',
                    bg: 'linear-gradient(135deg, #b45309 0%, #1d4ed8 100%)',
                    border: '#fde047',
                    owned: false,
                    icon: <CrownTierIcon size={24} color="#fde047" />,
                  }
                : null,
              noAdsBundle
                ? {
                    bundle: noAdsBundle,
                    eyebrow: noAdsOwned ? 'KALICI AKTİF' : 'TEK SEFERLİK',
                    title: 'Reklam Kaldır',
                    sub: 'Kalıcı Reklamsız + 350 🏆',
                    bg: 'linear-gradient(135deg, #0369a1 0%, #0f766e 100%)',
                    border: '#7dd3fc',
                    owned: noAdsOwned,
                    icon: <ShieldProtectIcon size={24} color="#bae6fd" />,
                  }
                : null,
              {
                bundle: KUBO_PASS_GOLD_BUNDLE,
                eyebrow: passGoldOwned ? 'ALTIN YOL AÇIK' : 'SEZON BİLETİ',
                title: 'Kubo Battle Pass',
                sub: '20 Kademe • 3 Blok + Tema',
                bg: 'linear-gradient(135deg, #d97706 0%, #065f46 100%)',
                border: '#fbbf24',
                owned: passGoldOwned,
                icon: <SparkleMagicIcon size={24} color="#fef08a" />,
              },
            ].filter((c): c is NonNullable<typeof c> => Boolean(c));

            return (
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fit, minmax(112px, 1fr))',
                  gap: 8,
                  marginBottom: 8,
                }}
              >
                {featuredCards.map((card) => (
                  <button
                    key={card.bundle.id}
                    type="button"
                    onClick={() => {
                      sound.playClick();
                      setInspectBundle(card.bundle);
                    }}
                    style={{
                      position: 'relative',
                      display: 'flex',
                      flexDirection: 'column',
                      alignItems: 'flex-start',
                      justifyContent: 'space-between',
                      gap: 6,
                      padding: '10px 10px 9px',
                      borderRadius: 16,
                      background: card.bg,
                      border: `2px solid ${card.border}`,
                      boxShadow: '0 5px 0 rgba(9, 16, 42, 0.55), inset 0 1.5px 0 rgba(255,255,255,0.34)',
                      color: '#f8fafc',
                      textAlign: 'left',
                      cursor: 'pointer',
                      overflow: 'hidden',
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', width: '100%' }}>
                      <span
                        style={{
                          fontSize: 9.5,
                          fontWeight: 900,
                          padding: '2px 6px',
                          borderRadius: 999,
                          background: 'rgba(9, 16, 42, 0.55)',
                          color: '#fde047',
                          letterSpacing: '0.04em',
                        }}
                      >
                        {card.eyebrow}
                      </span>
                      {card.icon}
                    </div>
                    <div>
                      <div className="font-display" style={{ fontSize: 13.5, fontWeight: 800, lineHeight: 1.15 }}>
                        {card.title}
                      </div>
                      <div style={{ fontSize: 10.5, fontWeight: 700, color: '#e0f2fe', marginTop: 2, lineHeight: 1.25 }}>
                        {card.sub}
                      </div>
                    </div>
                    <span
                      className="tabular-nums"
                      style={{
                        width: '100%',
                        textAlign: 'center',
                        padding: '5px 8px',
                        borderRadius: 10,
                        fontSize: 11.5,
                        fontWeight: 900,
                        background: card.owned
                          ? 'linear-gradient(180deg, #4ade80 0%, #16a34a 100%)'
                          : 'linear-gradient(180deg, #fde047 0%, #f59e0b 100%)',
                        color: card.owned ? '#f8fafc' : '#451a03',
                        boxShadow: card.owned ? '0 2px 0 #15803d' : '0 2px 0 #b45309',
                      }}
                    >
                      {card.owned ? 'SAHİPSİN' : billing.getDisplayPrice(card.bundle)}
                    </span>
                  </button>
                ))}
              </div>
            );
          })()}

          <div className="shop-filter-row">
            {(
              [
                { id: 'all', label: t(language, 'shop_filter_all', showcaseThemes.length) },
                { id: 'owned', label: t(language, 'shop_filter_owned', ownedShowcaseCount) },
                { id: 'locked', label: t(language, 'shop_filter_locked', Math.max(0, showcaseThemes.length - ownedShowcaseCount)) },
              ] as const
            ).map((f) => (
              <button
                key={f.id}
                className={`shop-filter-pill tabular-nums ${themeFilter === f.id ? 'active' : ''}`}
                onClick={() => setThemeFilter(f.id)}
              >
                {f.label}
              </button>
            ))}
          </div>

          <div key={themeFilter} className="pack-grid tab-stage">
          {filteredThemes.map((theme) => {
            const owned = profile.unlockedThemes.includes(theme.id);
            const active = profile.activeTheme === theme.id;
            const isExclusive = Boolean(theme.exclusiveReward);

            return (
              <button
                key={theme.id}
                className={`theme-pack-card ${active ? 'equipped' : isExclusive && !owned ? 'exclusive-gold' : ''}`}
                onClick={() => setPreviewTheme(theme)}
              >
                <div className="theme-pack-art">
                  <img
                    src={getThemeThumbnailUrl(theme)}
                    alt={getLocalizedThemeName(language, theme.id, theme.name)}
                    className="theme-pack-img"
                    loading="lazy"
                    decoding="async"
                    width={180}
                    height={126}
                  />
                  {!owned && (
                    <div className="shop-locked-chain-overlay" aria-hidden="true">
                      <div className="shop-chain-band diag-a">
                        <ChainBand3D className="shop-chain-svg" />
                      </div>
                      <div className="shop-chain-band diag-b">
                        <ChainBand3D className="shop-chain-svg" />
                      </div>
                      <div className="shop-lock-medallion">
                        <Padlock3DArt size={28} />
                      </div>
                    </div>
                  )}
                  {active ? (
                    <span
                      className="pack-badge active"
                      style={{
                        maxWidth: 'calc(100% - 14px)',
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                        whiteSpace: 'nowrap',
                      }}
                    >
                      {t(language, 'shop_active_badge')}
                    </span>
                  ) : theme.badge ? (
                    <span
                      className="pack-badge"
                      style={{
                        maxWidth: 'calc(100% - 14px)',
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                        whiteSpace: 'nowrap',
                      }}
                    >
                      {localizeShopBadge(language, theme.badge)}
                    </span>
                  ) : null}

                  <span className="pack-preview-hint">
                    <PlayArrowIcon size={11} /> {t(language, 'shop_preview_try')}
                  </span>
                </div>

                <div className="theme-pack-footer" style={{ padding: '7px 4px 8px', gap: 6 }}>
                  <div className="pack-title">{getLocalizedThemeName(language, theme.id, theme.name)}</div>
                  <div className="pack-price-bar" style={{ width: '100%' }}>
                    {active ? (
                      <span className="price-capsule active" style={STOREFRONT_CTA_STYLES.equipped}>
                        <CheckTickIcon size={14} color="#f8fafc" /> {t(language, 'shop_equipped')}
                      </span>
                    ) : owned ? (
                      <span className="price-capsule owned" style={STOREFRONT_CTA_STYLES.equip}>
                        {t(language, 'shop_owned_select')}
                      </span>
                    ) : isExclusive ? (
                      <span className="price-capsule exclusive" style={STOREFRONT_CTA_STYLES.exclusive}>
                        <CrownArt size={13} color="#facc15" /> {t(language, 'shop_weekly_first')}
                      </span>
                    ) : (
                      <span className="price-capsule trophy tabular-nums" style={STOREFRONT_CTA_STYLES.buy}>
                        <TrophyArt size={14} /> {formatNumber(language, theme.price)}
                      </span>
                    )}
                  </div>
                </div>
              </button>
            );
          })}
          </div>
        </>
      )}

      {/* TAB 3: 2-Column Visual Block Skin Showcase */}
      {tab === 'skins' && (
        <div className="pack-grid">
          {BLOCK_SKINS.map((skin) => {
            const owned = profile.unlockedBlockSkins.includes(skin.id);
            const active = profile.activeBlockSkin === skin.id;

            return (
              <button
                key={skin.id}
                className={`theme-pack-card ${active ? 'equipped' : ''}`}
                onClick={() => setPreviewSkin(skin)}
              >
                <div className="skin-pack-stage">
                  {active && (
                    <span
                      className="pack-badge active"
                      style={{
                        maxWidth: 64,
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                        whiteSpace: 'nowrap',
                      }}
                    >
                      {t(language, 'shop_active_badge')}
                    </span>
                  )}
                  <span className="skin-sfx-badge">
                    <SoundOnIcon size={11} /> {SKIN_PLACEMENT_SFX[skin.id].label}
                  </span>
                  <div style={{ display: 'flex', alignItems: 'flex-end', gap: 7 }}>
                    <PieceMini piece={SAMPLE_PIECES[0]} skin={skin} cellSize={15} />
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 6, alignItems: 'center' }}>
                      <PieceMini piece={SAMPLE_PIECES[1]} skin={skin} cellSize={14} />
                      <PieceMini piece={SAMPLE_PIECES[2]} skin={skin} cellSize={13} />
                    </div>
                  </div>
                  {!owned && (
                    <div className="shop-locked-chain-overlay" aria-hidden="true">
                      <div className="shop-chain-band diag-a">
                        <ChainBand3D className="shop-chain-svg" />
                      </div>
                      <div className="shop-chain-band diag-b">
                        <ChainBand3D className="shop-chain-svg" />
                      </div>
                      <div className="shop-lock-medallion">
                        <Padlock3DArt size={26} />
                      </div>
                    </div>
                  )}
                  <span className="pack-preview-hint" style={{ position: 'absolute', bottom: 6, right: 6 }}>
                    <EyePreviewIcon size={12} /> {t(language, 'shop_preview')}
                  </span>
                </div>

                <div className="theme-pack-footer" style={{ padding: '7px 4px 8px', gap: 6 }}>
                  <div className="pack-title">{getLocalizedSkinName(language, skin.id, skin.name)}</div>
                  <div className="pack-price-bar" style={{ width: '100%' }}>
                    {active ? (
                      <span className="price-capsule active" style={STOREFRONT_CTA_STYLES.equipped}>
                        <CheckTickIcon size={14} color="#f8fafc" /> {t(language, 'shop_equipped')}
                      </span>
                    ) : owned ? (
                      <span className="price-capsule owned" style={STOREFRONT_CTA_STYLES.equip}>
                        {t(language, 'shop_owned_select')}
                      </span>
                    ) : (
                      <span className="price-capsule trophy tabular-nums" style={STOREFRONT_CTA_STYLES.buy}>
                        <TrophyArt size={14} /> {formatNumber(language, skin.price)}
                      </span>
                    )}
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      )}

      {/* TAB 4: Sculpted Ability Cards */}
      {tab === 'abilities' && (
        <>
          {onClaimRewardedAd && (
            <div className="reward-ad-card shop-promo-card">
              <div
                style={{
                  width: 48,
                  height: 48,
                  borderRadius: 14,
                  background: 'linear-gradient(180deg, #2563eb 0%, #172554 100%)',
                  border: '2px solid #fde047',
                  boxShadow: 'inset 0 1.5px 0 rgba(254, 240, 138, 0.35), 0 3px 0 #0c183e',
                  display: 'grid',
                  placeItems: 'center',
                  flexShrink: 0,
                }}
                aria-hidden="true"
              >
                <FilmRewardIcon size={28} />
              </div>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div className="reward-ad-badge tabular-nums">
                  <SparkleMagicIcon size={12} color="#FDE047" /> {t(language, 'shop_free_ad_badge', remainingAds, DAILY_REWARDED_AD_LIMIT)}
                </div>
                <div className="font-display" style={{ fontSize: 15.5, fontWeight: 700, marginTop: 2 }}>
                  {t(language, 'shop_free_ad_title')}
                </div>
                <div style={{ fontSize: 11, color: '#dbeafe', fontWeight: 700, marginTop: 1, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                  {t(language, 'shop_free_ad_sub')}
                </div>
              </div>
              <button
                className="btn-game btn-gold"
                style={{ minHeight: 44, padding: '9px 14px', fontSize: 13, flexShrink: 0 }}
                disabled={remainingAds <= 0 || Boolean(watchingAd)}
                onClick={() => void triggerOptInAd('free_ability')}
              >
                <PlayArrowIcon size={14} color="#451a03" />
                {watchingAd === 'free_ability'
                  ? '...'
                  : remainingAds > 0
                    ? (language === 'tr' ? 'İzle' : 'Watch')
                    : t(language, 'shop_tomorrow')}
              </button>
            </div>
          )}

          <div className="pack-grid">
            {ABILITY_CATALOG.map((ab) => {
              const stock = profile.abilities[ab.id];
              const canAfford = profile.trophies >= ab.price;

              return (
                <div key={ab.id} className="ability-card ability-card-3d">
                  <div className="ability-card-top">
                    <div className="ability-emblem-box">
                      <AbilityIconArt type={ab.id} size={36} />
                    </div>
                    <span className="ability-stock-pill tabular-nums">{t(language, 'shop_stock_label', stock)}</span>
                  </div>
                  <div style={{ flex: 1 }}>
                    <div className="pack-title">{getLocalizedAbilityName(language, ab.id, ab.name)}</div>
                    <div style={{ fontSize: 11.5, color: '#334e86', fontWeight: 700, marginTop: 3, lineHeight: 1.35 }}>
                      {language === 'tr' ? ab.description : EN_ABILITY_DESCRIPTIONS[ab.id]}
                    </div>
                  </div>
                  <button
                    className={`btn-game ${canAfford ? 'btn-gold' : 'btn-slate'} tabular-nums`}
                    style={{ width: '100%', minHeight: 44, padding: '9px 10px', fontSize: 13 }}
                    disabled={!canAfford}
                    onClick={() => onBuyAbility(ab.id)}
                  >
                    {t(language, 'shop_buy_one')} • <TrophyArt size={14} /> {ab.price}
                  </button>
                </div>
              );
            })}
          </div>
        </>
      )}
      </div>

      {/* DETAILED BUNDLE CONTENT INSPECTOR MODAL */}
      {inspectBundle && (
        <Suspense fallback={<ModalLoadingFallback language={language} />}>
          <BundleInspectorModal
            bundle={inspectBundle}
            profile={profile}
            billingBusy={Boolean(billingBusy)}
            onClose={() => setInspectBundle(null)}
            onPurchaseBundle={onPurchaseBundle}
            onTryTheme={onTryTheme}
            onPreviewSkin={setPreviewSkin}
          />
        </Suspense>
      )}

      {/* FULL INTERACTIVE THEME PACK PREVIEW MODAL (with Live Test-Drive!) */}
      {previewTheme && createPortal(
        <div className="modal-backdrop" onClick={() => setPreviewTheme(null)}>
          <div
            className="preview-modal-card"
            style={{ backgroundImage: `url('${previewTheme.imageUrl}')` }}
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              className="preview-close-btn"
              style={{ minWidth: 44, minHeight: 44 }}
              onClick={() => setPreviewTheme(null)}
              aria-label={t(language, 'common_close')}
            >
              <CloseCrossIcon size={18} />
            </button>

            <div className="preview-modal-inner">
              <div style={{ textAlign: 'center', marginTop: 4 }}>
                <div style={{ fontSize: 11, fontWeight: 800, textTransform: 'uppercase', letterSpacing: '0.07em', color: '#fde047' }}>
                  {previewTheme.exclusiveReward
                    ? localizeShopBadge(language, 'Haftalık 1. Ödülü')
                    : `${t(language, 'shop_tab_themes')} • ${t(language, 'shop_preview')}`}
                </div>
                <h2 className="font-display" style={{ margin: '2px 0 0', fontSize: 26, fontWeight: 700 }}>
                  {getLocalizedThemeName(language, previewTheme.id, previewTheme.name)}
                </h2>
              </div>

              <div style={{ filter: 'drop-shadow(0 14px 26px rgba(9, 16, 42, 0.65))' }}>
                <ThemePreviewBoard theme={previewTheme} skin={activeSkin} size={214} />
              </div>

              <div className="pack-feature-pills">
                {(language === 'tr'
                  ? previewTheme.includedItems
                  : [t(language, 'shop_tab_themes'), AMBIENT_FX_LABELS[previewTheme.ambientEffect]]
                ).map((item) => (
                  <span key={item} className="pack-feature-pill">
                    {item}
                  </span>
                ))}
              </div>

              <p style={{ margin: 0, fontSize: 12, color: '#e2e8f0', fontWeight: 700, textAlign: 'center', lineHeight: 1.4 }}>
                {language === 'tr' ? previewTheme.description : t(language, 'shop_sub_themes')}
              </p>

              {/* Playable Test-Drive + Unlock/Equip Row */}
              <div style={{ display: 'flex', gap: 8, width: '100%' }}>
                <button
                  className="btn-game btn-blue"
                  style={{ flex: 1, minWidth: 0, padding: '11px 10px', fontSize: 13 }}
                  onClick={() => {
                    const id = previewTheme.id;
                    setPreviewTheme(null);
                    onTryTheme(id);
                  }}
                >
                  <PlayArrowIcon size={15} /> {t(language, 'shop_preview_try')}
                </button>

                {profile.activeTheme === previewTheme.id ? (
                  <button
                    className="btn-game btn-green"
                    style={{ flex: 1.1, minWidth: 0, padding: '11px 10px', fontSize: 13 }}
                    onClick={() => setPreviewTheme(null)}
                  >
                    <CheckTickIcon size={16} color="#f8fafc" /> {t(language, 'shop_equipped')}
                  </button>
                ) : profile.unlockedThemes.includes(previewTheme.id) ? (
                  <button
                    className="btn-game btn-green"
                    style={{ flex: 1.1, minWidth: 0, padding: '11px 10px', fontSize: 13 }}
                    onClick={() => {
                      onBuyOrEquipTheme(previewTheme.id);
                      setPreviewTheme(null);
                    }}
                  >
                    {t(language, 'shop_owned_select')}
                  </button>
                ) : previewTheme.exclusiveReward === 'weekly_first' ? (
                  <button
                    className="btn-game btn-slate"
                    style={{ flex: 1.1, minWidth: 0, padding: '11px 8px', fontSize: 12 }}
                    disabled
                  >
                    <CrownArt size={15} color="#facc15" /> {t(language, 'shop_weekly_first')}
                  </button>
                ) : (
                  <button
                    className="btn-game btn-gold tabular-nums"
                    style={{ flex: 1.1, minWidth: 0, padding: '11px 10px', fontSize: 13.5 }}
                    disabled={profile.trophies < previewTheme.price}
                    onClick={() => {
                      onBuyOrEquipTheme(previewTheme.id);
                      setPreviewTheme(null);
                    }}
                  >
                    <TrophyArt size={16} /> {formatNumber(language, previewTheme.price)}
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>,
        document.body
      )}

      {/* FULL BLOCK SKIN PREVIEW MODAL */}
      {previewSkin && createPortal(
        <div className="modal-backdrop" onClick={() => setPreviewSkin(null)}>
          <div
            className="preview-modal-card"
            style={{ backgroundImage: `url('${activeTheme.imageUrl}')` }}
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              className="preview-close-btn"
              style={{ minWidth: 44, minHeight: 44 }}
              onClick={() => setPreviewSkin(null)}
              aria-label={t(language, 'common_close')}
            >
              <CloseCrossIcon size={18} />
            </button>

            <div className="preview-modal-inner">
              <div style={{ textAlign: 'center', marginTop: 4 }}>
                <div style={{ fontSize: 11, fontWeight: 800, textTransform: 'uppercase', letterSpacing: '0.07em', color: '#fde047' }}>
                  {`${t(language, 'shop_tab_skins')} • ${t(language, 'shop_preview')}`}
                </div>
                <h2 className="font-display" style={{ margin: '2px 0 0', fontSize: 26, fontWeight: 700 }}>
                  {getLocalizedSkinName(language, previewSkin.id, previewSkin.name)}
                </h2>
              </div>

              <div style={{ filter: 'drop-shadow(0 14px 26px rgba(9, 16, 42, 0.65))' }}>
                <ThemePreviewBoard theme={activeTheme} skin={previewSkin} size={220} />
              </div>

              <p style={{ margin: 0, fontSize: 12, color: '#e2e8f0', fontWeight: 700, textAlign: 'center', lineHeight: 1.4 }}>
                {language === 'tr' ? previewSkin.description : t(language, 'shop_sub_skins')}
              </p>

              <button
                type="button"
                className="btn-game btn-slate"
                style={{ width: '100%', minHeight: 44, fontSize: 13 }}
                onClick={() => {
                  sound.playPlace(previewSkin.id);
                }}
              >
                <SoundOnIcon size={16} /> {language === 'tr' ? 'Sesi Dene' : 'Test Sound'} ({SKIN_PLACEMENT_SFX[previewSkin.id].label})
              </button>

              {profile.activeBlockSkin === previewSkin.id ? (
                <button className="btn-game btn-green" style={{ width: '100%' }} onClick={() => setPreviewSkin(null)}>
                  <CheckTickIcon size={18} color="#f8fafc" /> {t(language, 'shop_equipped')}
                </button>
              ) : profile.unlockedBlockSkins.includes(previewSkin.id) ? (
                <button
                  className="btn-game btn-blue"
                  style={{ width: '100%' }}
                  onClick={() => {
                    onBuyOrEquipSkin(previewSkin.id);
                    setPreviewSkin(null);
                  }}
                >
                  {t(language, 'shop_owned_select')}
                </button>
              ) : (
                <button
                  className="btn-game btn-gold tabular-nums"
                  style={{ width: '100%', fontSize: 15 }}
                  disabled={profile.trophies < previewSkin.price}
                  onClick={() => {
                    onBuyOrEquipSkin(previewSkin.id);
                    setPreviewSkin(null);
                  }}
                >
                  <TrophyArt size={18} />
                  {profile.trophies >= previewSkin.price
                    ? formatNumber(language, previewSkin.price)
                    : `${formatNumber(language, previewSkin.price)} • ${language === 'tr' ? 'Kilitli' : 'Locked'}`}
                </button>
              )}
            </div>
          </div>
        </div>,
        document.body
      )}
    </div>
  );
};
