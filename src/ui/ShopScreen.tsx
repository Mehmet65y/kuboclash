import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { AbilityType } from '../engine/types';
import { BundleInspectorModal, SAMPLE_PIECES } from './BundleInspectorModal';
import { PieceMini } from '../render/PieceMini';
import { SKIN_PLACEMENT_SFX, sound } from '../render/audio';
import { ThemePreviewBoard } from '../render/ThemePreviewBoard';
import { billing, BillingProviderMode } from '../systems/billing';
import { canBreakPiggyBank, KUBO_PIGGY_BANK_BUNDLE, syncPiggyBankState } from '../systems/piggyBank';
import { ABILITY_CATALOG, formatCountdown, PlayerProfile } from '../systems/economy';
import { getDailyResetDate } from '../systems/dailyTournament';
import { DAILY_REWARDED_AD_LIMIT, REWARDED_AD_OFFERS, RewardedAdPlacement } from '../systems/rewardedAds';
import {
  FIRST_PURCHASE_BONUS,
  formatTRY,
  getBundleSavingsPct,
  getBundleSavingsTRY,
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
} from '../systems/themes';
import {
  AbilityIconArt,
  BundlePackArtwork,
  CheckTickIcon,
  CloseCrossIcon,
  CrownArt,
  CrownTierIcon,
  EyePreviewIcon,
  FilmRewardIcon,
  LockPadIcon,
  PlayArrowIcon,
  RefreshTrayIcon,
  ShieldProtectIcon,
  ShopBagGameIcon,
  ShopCategoryArt,
  SoundOnIcon,
  SparkleMagicIcon,
  TimerClockIcon,
  TreasureChestIcon,
  TrophyArt,
} from './GameIcons';

export type ShopTab = 'bundles' | 'themes' | 'skins' | 'abilities';

interface ShopScreenProps {
  profile: PlayerProfile;
  initialTab?: ShopTab;
  onTabChange?: (tab: ShopTab) => void;
  onBuyOrEquipTheme: (themeId: string) => void;
  onBuyOrEquipSkin: (skinId: BlockSkinStyle) => void;
  onBuyAbility: (ability: AbilityType) => void;
  onPurchaseBundle: (bundle: StoreBundle) => void | Promise<void>;
  onPurchasePassGoldIap?: () => void | Promise<void>;
  onOpenKuboPass?: () => void;
  onOpenPiggyBank?: () => void;
  onRestorePurchases?: () => void | Promise<void>;
  onClaimRewardedAd?: (placement: RewardedAdPlacement) => void | Promise<void>;
  billingMode?: BillingProviderMode;
  billingBusy?: boolean;
  remainingAds?: number;
  onTryTheme: (themeId: string) => void;
}

// Shared SAMPLE_PIECES imported from ./BundleInspectorModal

export const ShopScreen: React.FC<ShopScreenProps> = ({
  profile,
  initialTab = 'bundles',
  onTabChange,
  onBuyOrEquipTheme,
  onBuyOrEquipSkin,
  onBuyAbility,
  onPurchaseBundle,
  onPurchasePassGoldIap,
  onOpenKuboPass,
  onOpenPiggyBank,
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
  const [flashCountdown, setFlashCountdown] = useState(() =>
    formatCountdown(getDailyResetDate().getTime() - Date.now())
  );

  useEffect(() => {
    const id = window.setInterval(() => {
      setFlashCountdown(formatCountdown(getDailyResetDate().getTime() - Date.now()));
    }, 1000);
    return () => clearInterval(id);
  }, []);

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
      return getThemeById(slug).imageUrl;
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
          <ShopCategoryArt kind="bundles" size={16} />
          <span>Paketler</span>
        </button>
        <button className={`tab-btn shop-tab-btn ${tab === 'themes' ? 'active' : ''}`} onClick={() => selectTab('themes')}>
          <ShopCategoryArt kind="themes" size={16} />
          <span>Temalar</span>
        </button>
        <button className={`tab-btn shop-tab-btn ${tab === 'skins' ? 'active' : ''}`} onClick={() => selectTab('skins')}>
          <ShopCategoryArt kind="skins" size={16} />
          <span>Bloklar</span>
        </button>
        <button className={`tab-btn shop-tab-btn ${tab === 'abilities' ? 'active' : ''}`} onClick={() => selectTab('abilities')}>
          <ShopCategoryArt kind="abilities" size={16} />
          <span>Yetenek</span>
        </button>
      </div>

      {/* Toy-Crafted Shop Shelf Header */}
      <div className="shop-banner-strip">
        <div>
          <div className="font-display" style={{ fontSize: 16, fontWeight: 700, lineHeight: 1.1 }}>
            {tab === 'bundles'
              ? 'Özel Fırsat Paketleri'
              : tab === 'themes'
                ? 'Arena Tema Koleksiyonu'
                : tab === 'skins'
                  ? '3D Blok Görünümleri'
                  : 'Macera & Klasik Yetenekleri'}
          </div>
          <div style={{ fontSize: 11.5, color: '#334e86', fontWeight: 700, marginTop: 2 }}>
            {tab === 'bundles'
              ? 'Paketleri incele, temaları canlı dene'
              : tab === 'themes'
                ? 'Temalar yalnızca oyun içinde görünür'
                : tab === 'skins'
                  ? 'Tüm modlarda anında geçerli'
                  : '1v1 VS modunda kapalıdır'}
          </div>
        </div>
        <span className="shop-count-pill tabular-nums">
          {tab === 'bundles' && `${profile.purchasedBundles.length}/${TL_STORE_BUNDLES.filter((b) => b.oneTimeOnly).length} Özel`}
          {tab === 'themes' && `${ownedShowcaseCount}/${showcaseThemes.length} Açık`}
          {tab === 'skins' && `${profile.unlockedBlockSkins.length}/${BLOCK_SKINS.length} Açık`}
          {tab === 'abilities' &&
            `${profile.abilities.rotate + profile.abilities.hold + profile.abilities.reroll + profile.abilities.bomb} Stok`}
        </span>
      </div>

      <div key={tab} className="tab-stage">
      {/* TAB 1: SLEEK 2-COLUMN BUNDLE SHOWCASE (Tap any pack to inspect everything inside!) */}
      {tab === 'bundles' && (
        <>
          {profile.purchasedBundles.length === 0 && (
            <div className="daily-chest-banner ready" style={{ marginBottom: 4 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 9 }}>
                <TreasureChestIcon size={32} />
                <div style={{ textAlign: 'left', minWidth: 0 }}>
                  <div className="font-display" style={{ fontSize: 13.5, fontWeight: 700, color: '#451a03' }}>
                    İLK ALIŞVERİŞ HEDİYESİ AKTİF!
                  </div>
                  <div className="tabular-nums" style={{ fontSize: 11, fontWeight: 800, color: '#78350f' }}>
                    İlk paketinde +{FIRST_PURCHASE_BONUS.trophies} Kupa &amp; +{FIRST_PURCHASE_BONUS.bomb} Bomba Hediye!
                  </div>
                </div>
              </div>
            </div>
          )}

          {!profile.kuboPass?.goldUnlocked && onPurchasePassGoldIap && (
            <div className="pass-gold-upsell-banner" style={{ marginBottom: 4 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <div className="vault-emblem-badge gold" style={{ width: 42, height: 42 }}>
                  <CrownTierIcon size={22} color="#451A03" />
                </div>
                <div style={{ flex: 1, minWidth: 0, textAlign: 'left' }}>
                  <div className="font-display" style={{ fontSize: 14.5, fontWeight: 700, color: '#fef08a' }}>
                    {KUBO_PASS_GOLD_BUNDLE.name}
                  </div>
                  <div style={{ fontSize: 11, fontWeight: 700, color: '#dbeafe' }}>
                    Çift Ödül Yolu • 3 Blok Seti • +50 Kupa
                  </div>
                </div>
              </div>
              <div style={{ display: 'flex', gap: 8, marginTop: 8 }}>
                {onOpenKuboPass && (
                  <button
                    type="button"
                    className="btn-game btn-slate btn-compact"
                    style={{ flex: 1 }}
                    onClick={onOpenKuboPass}
                  >
                    Yolu İncele
                  </button>
                )}
                <button
                  type="button"
                  className="btn-game btn-green btn-compact tabular-nums"
                  style={{ flex: 1.35 }}
                  disabled={billingBusy}
                  onClick={() => void onPurchasePassGoldIap()}
                >
                  {formatTRY(KUBO_PASS_GOLD_BUNDLE.priceTRY)} Al
                </button>
              </div>
            </div>
          )}

          {onOpenPiggyBank && (() => {
            const piggy = syncPiggyBankState(profile.piggyBank);
            const piggyReady = canBreakPiggyBank(piggy);
            return (
              <div className="reward-ad-card" style={{ marginBottom: 4 }}>
                <div
                  style={{
                    width: 48,
                    height: 48,
                    borderRadius: 14,
                    background: 'linear-gradient(180deg, #1e3a8a 0%, #172554 100%)',
                    border: '2px solid #facc15',
                    display: 'grid',
                    placeItems: 'center',
                    flexShrink: 0,
                  }}
                >
                  <TreasureChestIcon size={32} />
                </div>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div className="reward-ad-badge tabular-nums">
                    Altın Kumbara • {piggy.storedTrophies}/{piggy.capacity}
                  </div>
                  <div className="font-display" style={{ fontSize: 15, fontWeight: 700, marginTop: 2 }}>
                    Biriken Kupalarını Al
                  </div>
                  <div style={{ fontSize: 11, color: '#dbeafe', fontWeight: 700, marginTop: 1 }}>
                    {piggyReady ? 'Kırmaya hazır!' : 'Maç oynadıkça otomatik dolar'}
                  </div>
                </div>
                <button
                  type="button"
                  className="btn-game btn-gold tabular-nums"
                  style={{ minHeight: 44, padding: '8px 13px', fontSize: 13, flexShrink: 0 }}
                  onClick={onOpenPiggyBank}
                >
                  {piggyReady ? formatTRY(KUBO_PIGGY_BANK_BUNDLE.priceTRY) : 'İncele'}
                </button>
              </div>
            );
          })()}

          {onClaimRewardedAd && (
            <div className="reward-ad-card">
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
                <TreasureChestIcon size={34} />
              </div>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div className="reward-ad-badge tabular-nums">
                  <FilmRewardIcon size={13} /> Ücretsiz Günlük Ödül • {remainingAds}/{DAILY_REWARDED_AD_LIMIT}
                </div>
                <div className="font-display" style={{ fontSize: 15.5, fontWeight: 700, marginTop: 2 }}>
                  +10 Bonus Kupa Kazan
                </div>
                <div style={{ fontSize: 11, color: '#dbeafe', fontWeight: 700, marginTop: 1, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                  İsteğe bağlı ödül • Zorunlu reklam yok
                </div>
              </div>
              <button
                className="btn-game btn-gold"
                style={{ minHeight: 44, padding: '9px 14px', fontSize: 13, flexShrink: 0 }}
                disabled={remainingAds <= 0 || Boolean(watchingAd)}
                onClick={() => void triggerOptInAd('daily_trophies')}
              >
                <PlayArrowIcon size={14} color="#451a03" />
                {watchingAd === 'daily_trophies' ? 'Ödül...' : remainingAds > 0 ? 'İzle' : 'Yarın'}
              </button>
            </div>
          )}

          <div className="shop-filter-row">
            {(
              [
                { id: 'all', label: `Tümü (${TL_STORE_BUNDLES.length})` },
                {
                  id: 'collections',
                  label: `Koleksiyon (${TL_STORE_BUNDLES.filter((b) => Boolean(b.contents.themes?.length || b.contents.skins?.length)).length})`,
                },
                {
                  id: 'trophies',
                  label: `Kupa & Yetenek (${TL_STORE_BUNDLES.filter((b) => !b.contents.themes?.length && !b.contents.skins?.length).length})`,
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
                const discountPct = getBundleSavingsPct(bundle);
                const savingsTry = getBundleSavingsTRY(bundle);

                return (
                  <button
                    key={bundle.id}
                    className={`theme-pack-card ${alreadyOwned ? 'equipped' : isSpotlight ? 'exclusive-gold' : ''}`}
                    style={isSpotlight ? { gridColumn: '1 / -1' } : undefined}
                    onClick={() => setInspectBundle(bundle)}
                  >
                    <div
                      className="theme-pack-art"
                      style={{
                        height: isSpotlight ? 148 : 136,
                        background: resolvedArtwork ? '#111e42' : bundle.accentGradient,
                      }}
                    >
                      {resolvedArtwork && (
                        <img
                          src={resolvedArtwork}
                          alt={bundle.name}
                          className="theme-pack-img"
                          loading="lazy"
                          decoding="async"
                          width={320}
                          height={isSpotlight ? 148 : 136}
                        />
                      )}
                      {alreadyOwned ? (
                        <span className="pack-badge active">Alındı</span>
                      ) : isSpotlight ? (
                        <span className="pack-badge tabular-nums" style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                          <TimerClockIcon size={11} color="#451a03" />
                          GÜNÜN FIRSATI • {flashCountdown}{discountPct > 0 ? ` • -%${discountPct}` : ''}
                        </span>
                      ) : bundle.badge ? (
                        <span className="pack-badge">{bundle.badge}</span>
                      ) : null}

                      {!resolvedArtwork && (
                        <div
                          className="bundle-artwork-safe-stage"
                          style={{
                            position: 'absolute',
                            inset: 0,
                            display: 'grid',
                            placeItems: 'center',
                            paddingTop: 30,
                            paddingBottom: 28,
                            paddingInline: 8,
                            zIndex: 1,
                          }}
                        >
                          <div style={{ transform: isSpotlight ? 'scale(1)' : 'scale(0.86)', transformOrigin: 'center' }}>
                            <BundlePackArtwork bundleId={bundle.id} />
                          </div>
                        </div>
                      )}

                      <span className="pack-preview-hint tabular-nums" style={{ marginLeft: 'auto' }}>
                        <EyePreviewIcon size={12} /> İçeriği Gör ({itemCount})
                      </span>
                    </div>

                    <div className="theme-pack-footer" style={{ gap: 6 }}>
                      <div>
                        <div className="pack-title" style={{ fontSize: isSpotlight ? 16 : 14 }}>
                          {bundle.name}
                        </div>
                        <div style={{ fontSize: 11.5, color: '#334e86', fontWeight: 700, marginTop: 2, lineHeight: 1.3 }}>
                          {isSpotlight ? bundle.highlights.slice(0, 2).join(' • ') : bundle.highlights[0]}
                        </div>
                      </div>
                      <div className="pack-price-bar" style={{ marginTop: 'auto', gap: 6 }}>
                        {alreadyOwned ? (
                          <span className="price-capsule active" style={{ width: '100%' }}>
                            <CheckTickIcon size={14} color="#f8fafc" /> Sahipsin
                          </span>
                        ) : (
                          <>
                            <span className="price-capsule try tabular-nums" style={isSpotlight ? { flex: 1, justifyContent: 'center', fontSize: 13.5 } : undefined}>
                              {bundle.originalPriceTRY && (
                                <span className="price-strike">{formatTRY(bundle.originalPriceTRY)}</span>
                              )}
                              <span>{billing.getDisplayPrice(bundle)}</span>
                            </span>
                            {isSpotlight && savingsTry > 0 && (
                              <span
                                className="arcade-chip tabular-nums"
                                style={{
                                  background: 'rgba(22, 163, 74, 0.14)',
                                  borderColor: 'rgba(22, 163, 74, 0.4)',
                                  color: '#15803d',
                                  flexShrink: 0,
                                }}
                              >
                                {formatTRY(savingsTry)} Tasarruf
                              </span>
                            )}
                          </>
                        )}
                      </div>
                    </div>
                  </button>
                );
              })}
          </div>

          <div className="billing-footer-bar">
            <div style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
              <ShieldProtectIcon size={20} color="#22c55e" />
              <div>
                <div style={{ fontSize: 12, fontWeight: 800 }}>
                  {billingMode === 'google_play' ? 'Google Play Güvenli Ödeme' : 'Önizleme / Test Mağazası'}
                </div>
                <div style={{ fontSize: 10.5, color: '#334e86', fontWeight: 700 }}>
                  Tek seferlik paketler cihaz değişikliğinde geri yüklenir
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
                <RefreshTrayIcon size={14} color="#1d4ed8" /> Geri Yükle
              </button>
            )}
          </div>
        </>
      )}

      {/* TAB 2: 2-Column Visual Theme Pack Showcase (Curated 3B Painted .jpg Only) */}
      {tab === 'themes' && (
        <>
          <div className="shop-filter-row">
            {(
              [
                { id: 'all', label: `Tümü (${showcaseThemes.length})` },
                { id: 'owned', label: `Açık (${ownedShowcaseCount})` },
                { id: 'locked', label: `Kilitli (${Math.max(0, showcaseThemes.length - ownedShowcaseCount)})` },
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
                    src={theme.imageUrl}
                    alt={theme.name}
                    className="theme-pack-img"
                    loading="lazy"
                    decoding="async"
                    width={180}
                    height={126}
                  />
                  {active ? (
                    <span className="pack-badge active">Aktif</span>
                  ) : theme.badge ? (
                    <span className="pack-badge">{theme.badge}</span>
                  ) : null}

                  <span className="pack-preview-hint">
                    <PlayArrowIcon size={11} /> İncele &amp; Dene
                  </span>
                </div>

                <div className="theme-pack-footer">
                  <div className="pack-title">{theme.name}</div>
                  <div className="pack-price-bar">
                    {active ? (
                      <span className="price-capsule active" style={{ width: '100%' }}>
                        <CheckTickIcon size={14} color="#f8fafc" /> Kuşanıldı
                      </span>
                    ) : owned ? (
                      <span className="price-capsule owned" style={{ width: '100%' }}>
                        Sahipsin • Seç
                      </span>
                    ) : isExclusive ? (
                      <span className="price-capsule exclusive" style={{ width: '100%' }}>
                        <CrownArt size={13} color="#facc15" /> Haftalık 1.
                      </span>
                    ) : (
                      <>
                        <span className="price-capsule trophy tabular-nums" style={{ flex: 1 }}>
                          <TrophyArt size={14} /> {theme.price.toLocaleString('tr-TR')}
                        </span>
                        {profile.trophies < theme.price && (
                          <LockPadIcon size={15} color="#475569" />
                        )}
                      </>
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
                  {active && <span className="pack-badge active">Aktif</span>}
                  <div style={{ display: 'flex', alignItems: 'flex-end', gap: 7 }}>
                    <PieceMini piece={SAMPLE_PIECES[0]} skin={skin} cellSize={15} />
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 6, alignItems: 'center' }}>
                      <PieceMini piece={SAMPLE_PIECES[1]} skin={skin} cellSize={14} />
                      <PieceMini piece={SAMPLE_PIECES[2]} skin={skin} cellSize={13} />
                    </div>
                  </div>
                  <span className="pack-preview-hint" style={{ position: 'absolute', bottom: 6, right: 6 }}>
                    <EyePreviewIcon size={12} /> Önizle
                  </span>
                </div>

                <div className="theme-pack-footer">
                  <div className="pack-title">{skin.name}</div>
                  <div className="pack-price-bar">
                    {active ? (
                      <span className="price-capsule active" style={{ width: '100%' }}>
                        <CheckTickIcon size={14} color="#f8fafc" /> Kuşanıldı
                      </span>
                    ) : owned ? (
                      <span className="price-capsule owned" style={{ width: '100%' }}>
                        Sahipsin • Seç
                      </span>
                    ) : (
                      <>
                        <span className="price-capsule trophy tabular-nums" style={{ flex: 1 }}>
                          <TrophyArt size={14} /> {skin.price.toLocaleString('tr-TR')}
                        </span>
                        {profile.trophies < skin.price && (
                          <LockPadIcon size={15} color="#475569" />
                        )}
                      </>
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
            <div className="reward-ad-card">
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
                  <SparkleMagicIcon size={12} color="#FDE047" /> Ücretsiz Günlük Ödül • {remainingAds}/{DAILY_REWARDED_AD_LIMIT}
                </div>
                <div className="font-display" style={{ fontSize: 15.5, fontWeight: 700, marginTop: 2 }}>
                  +1 Ücretsiz Yetenek Kazan
                </div>
                <div style={{ fontSize: 11, color: '#dbeafe', fontWeight: 700, marginTop: 1, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                  İsteğe bağlı video • Rastgele yetenek
                </div>
              </div>
              <button
                className="btn-game btn-gold"
                style={{ minHeight: 44, padding: '9px 14px', fontSize: 13, flexShrink: 0 }}
                disabled={remainingAds <= 0 || Boolean(watchingAd)}
                onClick={() => void triggerOptInAd('free_ability')}
              >
                <PlayArrowIcon size={14} color="#451a03" />
                {watchingAd === 'free_ability' ? 'Ödül...' : remainingAds > 0 ? 'İzle' : 'Yarın'}
              </button>
            </div>
          )}

          <div className="pack-grid">
            {ABILITY_CATALOG.map((ab) => {
              const stock = profile.abilities[ab.id];
              const canAfford = profile.trophies >= ab.price;

              return (
                <div key={ab.id} className="ability-card">
                  <div className="ability-icon-stage">
                    <AbilityIconArt type={ab.id} size={52} />
                  </div>
                  <div>
                    <div className="pack-title">{ab.name}</div>
                    <div style={{ fontSize: 11.5, color: '#334e86', fontWeight: 700, marginTop: 3, lineHeight: 1.35 }}>
                      {ab.description}
                    </div>
                  </div>
                  <div className="ability-stock-pill tabular-nums">Stok: {stock}</div>
                  <button
                    className="btn-game btn-gold tabular-nums"
                    style={{ width: '100%', padding: '9px 10px', fontSize: 13 }}
                    disabled={!canAfford}
                    onClick={() => onBuyAbility(ab.id)}
                  >
                    +1 Al • <TrophyArt size={14} /> {ab.price}
                  </button>
                </div>
              );
            })}
          </div>
        </>
      )}
      </div>

      {/* DETAILED BUNDLE CONTENT INSPECTOR MODAL */}
      <BundleInspectorModal
        bundle={inspectBundle}
        profile={profile}
        billingBusy={Boolean(billingBusy)}
        onClose={() => setInspectBundle(null)}
        onPurchaseBundle={onPurchaseBundle}
        onTryTheme={onTryTheme}
        onPreviewSkin={setPreviewSkin}
      />

      {/* FULL INTERACTIVE THEME PACK PREVIEW MODAL (with Live Test-Drive!) */}
      {previewTheme && createPortal(
        <div className="modal-backdrop" onClick={() => setPreviewTheme(null)}>
          <div
            className="preview-modal-card"
            style={{ backgroundImage: `url('${previewTheme.imageUrl}')` }}
            onClick={(e) => e.stopPropagation()}
          >
            <button className="preview-close-btn" onClick={() => setPreviewTheme(null)} aria-label="Kapat">
              <CloseCrossIcon size={18} />
            </button>

            <div className="preview-modal-inner">
              <div style={{ textAlign: 'center', marginTop: 4 }}>
                <div style={{ fontSize: 11, fontWeight: 800, textTransform: 'uppercase', letterSpacing: '0.07em', color: '#fde047' }}>
                  {previewTheme.exclusiveReward ? 'Özel Şampiyon Ödülü' : 'Tema Paketi Önizleme'}
                </div>
                <h2 className="font-display" style={{ margin: '2px 0 0', fontSize: 26, fontWeight: 700 }}>
                  {previewTheme.name}
                </h2>
              </div>

              <div style={{ filter: 'drop-shadow(0 14px 26px rgba(9, 16, 42, 0.65))' }}>
                <ThemePreviewBoard theme={previewTheme} skin={activeSkin} size={214} />
              </div>

              <div className="pack-feature-pills">
                {previewTheme.includedItems.map((item) => (
                  <span key={item} className="pack-feature-pill">
                    {item}
                  </span>
                ))}
              </div>

              <p style={{ margin: 0, fontSize: 12, color: '#e2e8f0', fontWeight: 700, textAlign: 'center', lineHeight: 1.4 }}>
                {previewTheme.description}
              </p>

              {/* Playable Test-Drive + Unlock/Equip Row */}
              <div style={{ display: 'flex', gap: 8, width: '100%' }}>
                <button
                  className="btn-game btn-blue"
                  style={{ flex: 1, padding: '11px 10px', fontSize: 14 }}
                  onClick={() => {
                    const id = previewTheme.id;
                    setPreviewTheme(null);
                    onTryTheme(id);
                  }}
                >
                  <PlayArrowIcon size={15} /> Canlı Dene
                </button>

                {profile.activeTheme === previewTheme.id ? (
                  <button className="btn-game btn-green" style={{ flex: 1.1, padding: '11px 10px', fontSize: 14 }} onClick={() => setPreviewTheme(null)}>
                    <CheckTickIcon size={16} color="#f8fafc" /> Aktif
                  </button>
                ) : profile.unlockedThemes.includes(previewTheme.id) ? (
                  <button
                    className="btn-game btn-green"
                    style={{ flex: 1.1, padding: '11px 10px', fontSize: 14 }}
                    onClick={() => {
                      onBuyOrEquipTheme(previewTheme.id);
                      setPreviewTheme(null);
                    }}
                  >
                    Temayı Seç
                  </button>
                ) : previewTheme.exclusiveReward === 'weekly_first' ? (
                  <button className="btn-game btn-slate" style={{ flex: 1.1, padding: '11px 8px', fontSize: 12 }} disabled>
                    <CrownArt size={15} color="#facc15" /> Haftalık 1.
                  </button>
                ) : (
                  <button
                    className="btn-game btn-gold tabular-nums"
                    style={{ flex: 1.1, padding: '11px 10px', fontSize: 14 }}
                    disabled={profile.trophies < previewTheme.price}
                    onClick={() => {
                      onBuyOrEquipTheme(previewTheme.id);
                      setPreviewTheme(null);
                    }}
                  >
                    <TrophyArt size={16} /> {previewTheme.price.toLocaleString('tr-TR')} Al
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
            <button className="preview-close-btn" onClick={() => setPreviewSkin(null)} aria-label="Kapat">
              <CloseCrossIcon size={18} />
            </button>

            <div className="preview-modal-inner">
              <div style={{ textAlign: 'center', marginTop: 4 }}>
                <div style={{ fontSize: 11, fontWeight: 800, textTransform: 'uppercase', letterSpacing: '0.07em', color: '#fde047' }}>
                  Blok Seti Önizleme
                </div>
                <h2 className="font-display" style={{ margin: '2px 0 0', fontSize: 26, fontWeight: 700 }}>
                  {previewSkin.name}
                </h2>
              </div>

              <div style={{ filter: 'drop-shadow(0 14px 26px rgba(9, 16, 42, 0.65))' }}>
                <ThemePreviewBoard theme={activeTheme} skin={previewSkin} size={220} />
              </div>

              <p style={{ margin: 0, fontSize: 12, color: '#e2e8f0', fontWeight: 700, textAlign: 'center', lineHeight: 1.4 }}>
                {previewSkin.description}
              </p>

              <button
                type="button"
                className="btn-game btn-slate"
                style={{ width: '100%', minHeight: 44, fontSize: 13 }}
                onClick={() => {
                  sound.playPlace(previewSkin.id);
                }}
              >
                <SoundOnIcon size={16} /> Sesi Dene ({SKIN_PLACEMENT_SFX[previewSkin.id].label})
              </button>

              {profile.activeBlockSkin === previewSkin.id ? (
                <button className="btn-game btn-green" style={{ width: '100%' }} onClick={() => setPreviewSkin(null)}>
                  <CheckTickIcon size={18} color="#f8fafc" /> Şu An Aktif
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
                  Blok Setini Kuşan
                </button>
              ) : (
                <button
                  className="btn-game btn-gold tabular-nums"
                  style={{ width: '100%', fontSize: 16 }}
                  disabled={profile.trophies < previewSkin.price}
                  onClick={() => {
                    onBuyOrEquipSkin(previewSkin.id);
                    setPreviewSkin(null);
                  }}
                >
                  <TrophyArt size={18} />
                  {profile.trophies >= previewSkin.price
                    ? `${previewSkin.price.toLocaleString('tr-TR')} Kupa ile Seti Aç`
                    : `${previewSkin.price.toLocaleString('tr-TR')} Kupa Gerekli`}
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
