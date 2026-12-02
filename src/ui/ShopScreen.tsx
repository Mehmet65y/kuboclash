import React, { useEffect, useState } from 'react';
import { AbilityType, Piece } from '../engine/types';
import { PieceMini } from '../render/PieceMini';
import { ThemePreviewBoard } from '../render/ThemePreviewBoard';
import { billing, BillingProviderMode } from '../systems/billing';
import { ABILITY_CATALOG, PlayerProfile } from '../systems/economy';
import { DAILY_REWARDED_AD_LIMIT, REWARDED_AD_OFFERS, RewardedAdPlacement } from '../systems/rewardedAds';
import { formatTRY, StoreBundle, TL_STORE_BUNDLES } from '../systems/storeBundles';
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
  EyePreviewIcon,
  FilmRewardIcon,
  LockPadIcon,
  PlayArrowIcon,
  RefreshTrayIcon,
  ShieldProtectIcon,
  ShopBagGameIcon,
  ShopCategoryArt,
  SparkleMagicIcon,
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
  onRestorePurchases?: () => void | Promise<void>;
  onClaimRewardedAd?: (placement: RewardedAdPlacement) => void | Promise<void>;
  billingMode?: BillingProviderMode;
  billingBusy?: boolean;
  remainingAds?: number;
  onTryTheme: (themeId: string) => void;
}

const SAMPLE_PIECES: Piece[] = [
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

export const ShopScreen: React.FC<ShopScreenProps> = ({
  profile,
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

  const selectTab = (next: ShopTab) => {
    setTab(next);
    onTabChange?.(next);
  };

  const activeTheme = getThemeById(profile.activeTheme);
  const activeSkin = getBlockSkinById(profile.activeBlockSkin);
  // 3B Curation: 8 signature + 3 seasonal reserve painted .jpg themes (7 primitive .svg themes hidden)
  const showcaseThemes = getShowcaseThemes(true);
  const ownedShowcaseCount = showcaseThemes.filter((t) => profile.unlockedThemes.includes(t.id)).length;

  const resolveBundleArtwork = (artworkUrl?: string): string | undefined => {
    if (!artworkUrl) return undefined;
    if (artworkUrl.endsWith('.svg')) {
      const slug = artworkUrl.replace(/^\/themes\//, '').replace(/\.svg$/i, '');
      return getThemeById(slug).imageUrl;
    }
    return artworkUrl;
  };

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
          <div style={{ fontSize: 11, color: 'var(--ink-mid)', fontWeight: 700, marginTop: 2 }}>
            {tab === 'bundles'
              ? 'İçeriği incele, temaları satın almadan canlı dene'
              : tab === 'themes'
                ? 'Temalar sadece oyun sırasında aktif olur'
                : tab === 'skins'
                  ? 'Tüm modlarda anında aktif olur'
                  : '1v1 VS modunda adil oyun için kapalıdır'}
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
          {onClaimRewardedAd && (
            <div className="reward-ad-card">
              <div style={{ flex: 1 }}>
                <div className="reward-ad-badge tabular-nums">
                  <FilmRewardIcon size={13} /> {REWARDED_AD_OFFERS.daily_trophies.title} • {remainingAds}/{DAILY_REWARDED_AD_LIMIT}
                </div>
                <div className="font-display" style={{ fontSize: 16, fontWeight: 700, marginTop: 2 }}>
                  +10 Bonus Kupa Kazan
                </div>
                <div style={{ fontSize: 11, color: '#dbeafe', fontWeight: 600, marginTop: 1 }}>
                  Tamamen isteğe bağlı • Zorunlu reklam yok
                </div>
              </div>
              <button
                className="btn-game btn-gold"
                style={{ padding: '9px 13px', fontSize: 13, flexShrink: 0 }}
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

          <div className="pack-grid">
            {TL_STORE_BUNDLES.filter((b) => {
              if (bundleFilter === 'collections') return Boolean(b.contents.themes?.length || b.contents.skins?.length);
              if (bundleFilter === 'trophies') return !b.contents.themes?.length && !b.contents.skins?.length;
              return true;
            }).map((bundle) => {
              const alreadyOwned = bundle.oneTimeOnly && profile.purchasedBundles.includes(bundle.id);
              const resolvedArtwork = resolveBundleArtwork(bundle.artworkUrl);
              const itemCount =
                (bundle.contents.themes?.length ?? 0) +
                (bundle.contents.skins?.length ?? 0) +
                (bundle.contents.abilities ? 1 : 0) +
                (bundle.contents.trophies ? 1 : 0);

              return (
                <button
                  key={bundle.id}
                  className={`theme-pack-card ${alreadyOwned ? 'equipped' : ''}`}
                  onClick={() => setInspectBundle(bundle)}
                >
                  <div
                    className="theme-pack-art"
                    style={{
                      height: 122,
                      backgroundImage: resolvedArtwork
                        ? `url('${resolvedArtwork}')`
                        : bundle.accentGradient,
                    }}
                  >
                    {alreadyOwned ? (
                      <span className="pack-badge active">Alındı</span>
                    ) : bundle.badge ? (
                      <span className="pack-badge">{bundle.badge}</span>
                    ) : null}

                    {!resolvedArtwork && (
                      <div
                        style={{
                          position: 'absolute',
                          inset: 0,
                          display: 'grid',
                          placeItems: 'center',
                          zIndex: 1,
                        }}
                      >
                        <BundlePackArtwork bundleId={bundle.id} />
                      </div>
                    )}

                    <span className="pack-preview-hint tabular-nums">
                      <EyePreviewIcon size={12} /> İçeriği Gör ({itemCount})
                    </span>
                  </div>

                  <div className="theme-pack-footer">
                    <div>
                      <div className="pack-title" style={{ fontSize: 14 }}>
                        {bundle.name}
                      </div>
                      <div style={{ fontSize: 11, color: 'var(--ink-mid)', fontWeight: 700, marginTop: 2 }}>
                        {bundle.highlights[0]}
                      </div>
                    </div>
                    <div className="pack-price-bar">
                      {alreadyOwned ? (
                        <span className="price-capsule active" style={{ width: '100%' }}>
                          <CheckTickIcon size={14} color="#f8fafc" /> Sahipsin
                        </span>
                      ) : (
                        <span className="price-capsule try tabular-nums">
                          {bundle.originalPriceTRY && (
                            <span className="price-strike">{formatTRY(bundle.originalPriceTRY)}</span>
                          )}
                          <span>{billing.getDisplayPrice(bundle)}</span>
                        </span>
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
                <div style={{ fontSize: 10, color: 'var(--ink-mid)', fontWeight: 700 }}>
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

          <div className="pack-grid">
          {showcaseThemes.filter((theme) => {
            const owned = profile.unlockedThemes.includes(theme.id);
            if (themeFilter === 'owned') return owned;
            if (themeFilter === 'locked') return !owned;
            return true;
          }).map((theme) => {
            const owned = profile.unlockedThemes.includes(theme.id);
            const active = profile.activeTheme === theme.id;
            const isExclusive = Boolean(theme.exclusiveReward);

            return (
              <button
                key={theme.id}
                className={`theme-pack-card ${active ? 'equipped' : isExclusive && !owned ? 'exclusive-gold' : ''}`}
                onClick={() => setPreviewTheme(theme)}
              >
                <div
                  className="theme-pack-art"
                  style={{ backgroundImage: `url('${theme.imageUrl}')` }}
                >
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
                          <LockPadIcon size={15} color="#64748b" />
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
                          <LockPadIcon size={15} color="#64748b" />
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
              <div style={{ flex: 1 }}>
                <div className="reward-ad-badge tabular-nums">
                  <FilmRewardIcon size={13} /> {REWARDED_AD_OFFERS.free_ability.title} • {remainingAds}/{DAILY_REWARDED_AD_LIMIT}
                </div>
                <div className="font-display" style={{ fontSize: 16, fontWeight: 700, marginTop: 2 }}>
                  +1 Ücretsiz Yetenek Kazan
                </div>
                <div style={{ fontSize: 11, color: '#dbeafe', fontWeight: 600, marginTop: 1 }}>
                  İsteğe bağlı video ile rastgele bölüm yeteneği al
                </div>
              </div>
              <button
                className="btn-game btn-gold"
                style={{ padding: '9px 13px', fontSize: 13, flexShrink: 0 }}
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
                    <div style={{ fontSize: 11, color: 'var(--ink-mid)', fontWeight: 600, marginTop: 3, lineHeight: 1.35 }}>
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
      {inspectBundle && (
        <div className="modal-backdrop" onClick={() => setInspectBundle(null)}>
          <div className="modal-card bundle-detail-modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header-row">
              {inspectBundle.badge ? (
                <span className="bundle-badge">{inspectBundle.badge}</span>
              ) : (
                <span className="font-display" style={{ fontSize: 14, color: 'var(--kc-ink-on-dark, #f8fafc)' }}>
                  Paket İçeriği
                </span>
              )}
              <button className="modal-inline-close" onClick={() => setInspectBundle(null)} aria-label="Kapat">
                <CloseCrossIcon size={18} />
              </button>
            </div>

            <h2 className="font-display" style={{ margin: 0, fontSize: 23 }}>
              {inspectBundle.name}
            </h2>
            <p style={{ margin: 0, fontSize: 12, color: 'var(--muted)' }}>{inspectBundle.tagline}</p>

            {/* Visual Breakdown of EVERY item inside the bundle */}
            <div className="bundle-contents-list">
              {/* Themes in bundle (tappable to live-try!) */}
              {Array.from(
                new Set((inspectBundle.contents.themes ?? []).map((tId) => getThemeById(tId).id))
              ).map((resolvedId) => {
                const t = getThemeById(resolvedId);
                return (
                  <div key={resolvedId} className="bundle-item-row">
                    <div
                      className="bundle-item-thumb"
                      style={{ backgroundImage: `url('${t.imageUrl}')` }}
                    />
                    <div style={{ flex: 1, textAlign: 'left' }}>
                      <div style={{ fontSize: 10, fontWeight: 800, color: 'var(--accent)', textTransform: 'uppercase' }}>
                        Özel Tema Paketi
                      </div>
                      <div className="font-display" style={{ fontSize: 15 }}>
                        {t.name}
                      </div>
                    </div>
                    <button
                      className="btn-game btn-slate"
                      style={{ padding: '6px 12px', fontSize: 12 }}
                      onClick={() => {
                        setInspectBundle(null);
                        onTryTheme(t.id);
                      }}
                    >
                      <PlayArrowIcon size={12} color="#1d4ed8" /> Dene
                    </button>
                  </div>
                );
              })}

              {/* Block Skins in bundle */}
              {inspectBundle.contents.skins?.map((sId) => {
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
                      <div style={{ fontSize: 10, fontWeight: 800, color: '#1d4ed8', textTransform: 'uppercase' }}>
                        Özel Blok Seti
                      </div>
                      <div className="font-display" style={{ fontSize: 15 }}>
                        {s.name}
                      </div>
                    </div>
                    <button
                      className="btn-game btn-slate"
                      style={{ padding: '6px 12px', fontSize: 12 }}
                      onClick={() => {
                        setInspectBundle(null);
                        setPreviewSkin(s);
                      }}
                    >
                      <EyePreviewIcon size={13} /> Gör
                    </button>
                  </div>
                );
              })}

              {/* Abilities in bundle */}
              {inspectBundle.contents.abilities && (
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
                    <div style={{ fontSize: 10, fontWeight: 800, color: '#15803d', textTransform: 'uppercase' }}>
                      Bölüm Yetenekleri
                    </div>
                    <div style={{ display: 'flex', gap: 8, marginTop: 3, flexWrap: 'wrap' }}>
                      {(Object.entries(inspectBundle.contents.abilities) as Array<[AbilityType, number]>).map(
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

              {/* Trophies in bundle */}
              {inspectBundle.contents.trophies && (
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
                    <div style={{ fontSize: 10, fontWeight: 800, color: '#92400e', textTransform: 'uppercase' }}>
                      Bonus Kupa
                    </div>
                    <div className="font-display tabular-nums" style={{ fontSize: 17, color: '#b45309' }}>
                      +{inspectBundle.contents.trophies.toLocaleString('tr-TR')} Kupa
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Purchase CTA */}
            {inspectBundle.oneTimeOnly && profile.purchasedBundles.includes(inspectBundle.id) ? (
              <button className="btn-game btn-green" style={{ width: '100%' }} onClick={() => setInspectBundle(null)}>
                <CheckTickIcon size={18} color="#f8fafc" /> Bu Pakete Zaten Sahipsin
              </button>
            ) : (
              <button
                className="btn-game btn-green tabular-nums"
                style={{ width: '100%' }}
                disabled={billingBusy}
                onClick={async () => {
                  const chosen = inspectBundle;
                  setInspectBundle(null);
                  await onPurchaseBundle(chosen);
                }}
              >
                <ShopBagGameIcon size={18} />
                {billingBusy ? 'İşleniyor...' : `Satın Al • ${billing.getDisplayPrice(inspectBundle)}`}
              </button>
            )}
          </div>
        </div>
      )}

      {/* FULL INTERACTIVE THEME PACK PREVIEW MODAL (with Live Test-Drive!) */}
      {previewTheme && (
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
                <h2 className="font-display" style={{ margin: '2px 0 0', fontSize: 26 }}>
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

              <p style={{ margin: 0, fontSize: 12, color: '#e2e8f0', textAlign: 'center', lineHeight: 1.4 }}>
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
        </div>
      )}

      {/* FULL BLOCK SKIN PREVIEW MODAL */}
      {previewSkin && (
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
                <h2 className="font-display" style={{ margin: '2px 0 0', fontSize: 26 }}>
                  {previewSkin.name}
                </h2>
              </div>

              <div style={{ filter: 'drop-shadow(0 14px 26px rgba(9, 16, 42, 0.65))' }}>
                <ThemePreviewBoard theme={activeTheme} skin={previewSkin} size={220} />
              </div>

              <p style={{ margin: 0, fontSize: 12, color: '#e2e8f0', textAlign: 'center', lineHeight: 1.4 }}>
                {previewSkin.description}
              </p>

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
        </div>
      )}
    </div>
  );
};
