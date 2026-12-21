import { AbilityType } from '../engine/types';
import { BlockSkinStyle } from './themes';

export interface StoreBundle {
  id: string;
  /** Exact Google Play Console In-App Product ID (SKU) */
  playProductId: string;
  name: string;
  tagline: string;
  priceTRY: number;
  originalPriceTRY?: number;
  badge?: string;
  accentGradient: string;
  artworkUrl?: string;
  oneTimeOnly: boolean;
  contents: {
    themes?: string[];
    skins?: BlockSkinStyle[];
    trophies?: number;
    abilities?: Partial<Record<AbilityType, number>>;
    noAds?: boolean;
    vipDays?: number;
  };
  highlights: string[];
}

/**
 * Accessible Turkey Google Play Store pricing (₺24,99 – ₺119,99).
 * Each bundle carries its Google Play Console Product ID for Billing v7+.
 */
export const TL_STORE_BUNDLES: readonly StoreBundle[] = [
  {
    id: 'bundle_no_ads',
    playProductId: 'com.kuboclash.no_ads',
    name: 'Reklam Kaldır (Kalıcı)',
    tagline: 'Tüm reklamları kalıcı kapat + anında +350 Kupa & 9 Yetenek',
    priceTRY: 79.99,
    badge: 'Kalıcı',
    accentGradient: 'linear-gradient(135deg, #0284c7 0%, #0f766e 100%)',
    oneTimeOnly: true,
    contents: {
      noAds: true,
      trophies: 350,
      abilities: { rotate: 3, reroll: 3, bomb: 3 },
    },
    highlights: [
      'Kalıcı Reklamsız Oyun Deneyimi',
      'Ödüllü Hakları Beklemeden Topla',
      '+350 Anında Kupa & 3× Tüm Yetenekler',
    ],
  },
  {
    id: 'sub_royal_vip',
    playProductId: 'com.kuboclash.vip_monthly',
    name: 'Kraliyet VIP Aboneliği',
    tagline: '30 Gün Reklamsız + +%25 Kupa Bonusu + +600 Kupa & 15 Yetenek',
    priceTRY: 119.99,
    badge: '30 Gün VIP',
    accentGradient: 'linear-gradient(135deg, #f59e0b 0%, #1d4ed8 100%)',
    oneTimeOnly: false,
    contents: {
      noAds: true,
      vipDays: 30,
      trophies: 600,
      abilities: { rotate: 5, reroll: 5, bomb: 5 },
    },
    highlights: [
      '30 Gün Tam Reklamsız + VIP Rozeti',
      'Tüm Maçlarda +%25 Ekstra Kupa',
      '+600 Kupa & 5× Tüm Yetenekler',
    ],
  },
  {
    id: 'bundle_new_realms',
    playProductId: 'com.kuboclash.bundle_new_realms',
    name: 'Yeni Diyarlar Koleksiyonu',
    tagline: 'Kızıl Kale + Yıldız Limanı + Yakut & Buz Çeliği Blokları',
    priceTRY: 139.99,
    badge: 'YENİ SET',
    accentGradient: 'linear-gradient(135deg, #e11d48 0%, #1d4ed8 100%)',
    artworkUrl: '/themes/sky-citadel.webp',
    oneTimeOnly: true,
    contents: {
      themes: ['crimson-citadel', 'celestial-harbor'],
      skins: ['ruby', 'froststeel'],
      trophies: 1200,
      abilities: { rotate: 12, reroll: 12, bomb: 12 },
    },
    highlights: [
      'Kızıl Kale + Yıldız Limanı Temaları',
      'Kraliyet Yakutu + Buz Çeliği Blokları',
      '+1.200 Kupa & 12× Tüm Yetenekler',
    ],
  },
  {
    id: 'bundle_grand_founders',
    playProductId: 'com.kuboclash.bundle_grand_founders',
    name: 'Büyük İmparator Koleksiyonu',
    tagline: 'Yeşim Hanedanı + Ejderha Pulu + Reklam Kaldır + Dev Kupa',
    priceTRY: 249.99,
    badge: 'EN KAPSAMLI',
    accentGradient: 'linear-gradient(135deg, #059669 0%, #b45309 100%)',
    artworkUrl: '/themes/emerald-palace.webp',
    oneTimeOnly: true,
    contents: {
      noAds: true,
      themes: ['jade-dynasty', 'crimson-citadel'],
      skins: ['dragonscale', 'ruby'],
      trophies: 3200,
      abilities: { rotate: 25, reroll: 25, bomb: 25 },
    },
    highlights: [
      'Kalıcı Reklam Kaldır Dahil',
      'Yeşim Hanedanı + Ejderha Pulu Blokları',
      '+3.200 Kupa & 25× Tüm Yetenekler',
    ],
  },
  {
    id: 'bundle_starter_champ',
    playProductId: 'com.kuboclash.bundle_starter_champ',
    name: 'Başlangıç Şampiyon Paketi',
    tagline: 'Tema + Blok + Yetenek + Kupa — herkese uygun fırsat',
    priceTRY: 39.99,
    badge: 'Başlangıç Paketi',
    accentGradient: 'linear-gradient(135deg, #16a34a 0%, #0284c7 100%)',
    artworkUrl: '/themes/crafted-wood.webp',
    oneTimeOnly: true,
    contents: {
      themes: ['crafted-wood'],
      skins: ['crystal'],
      trophies: 250,
      abilities: { rotate: 5, reroll: 5, bomb: 5 },
    },
    highlights: ['Ahşap Atölye Teması', 'Buz Kristali Blokları', '5× Tüm Yetenekler', '+250 Kupa'],
  },
  {
    id: 'bundle_ice_fire',
    playProductId: 'com.kuboclash.bundle_ice_fire',
    name: 'Buz & Volkan Düello Paketi',
    tagline: 'İki destansı arena teması ve Magma Kor blokları bir arada',
    priceTRY: 74.99,
    badge: 'En Popüler',
    accentGradient: 'linear-gradient(135deg, #0284c7 0%, #ea580c 100%)',
    artworkUrl: '/themes/volcanic-core.webp',
    oneTimeOnly: true,
    contents: {
      themes: ['glacier-peak', 'volcanic-core'],
      skins: ['magma'],
      trophies: 450,
      abilities: { rotate: 8, reroll: 8, bomb: 8 },
    },
    highlights: ['Buzul Zirvesi + Volkanik Krater', 'Magma Kor Blokları', '8× Tüm Yetenekler', '+450 Kupa'],
  },
  {
    id: 'bundle_imperial_collection',
    playProductId: 'com.kuboclash.bundle_imperial_collection',
    name: 'Saray & Gökyüzü Koleksiyonu',
    tagline: '2 Yeni Premium Tema + 2 Mücevher Blok Seti + Dev Kupa',
    priceTRY: 119.99,
    badge: 'Koleksiyon Seti',
    accentGradient: 'linear-gradient(135deg, #059669 0%, #1d4ed8 100%)',
    artworkUrl: '/themes/sky-citadel.webp',
    oneTimeOnly: true,
    contents: {
      themes: ['emerald-palace', 'sky-citadel'],
      skins: ['emerald', 'gold'],
      trophies: 850,
      abilities: { rotate: 13, reroll: 13, bomb: 13 },
    },
    highlights: ['Zümrüt Saray + Gökyüzü Tapınağı', 'Zümrüt & Altın Blok Setleri', '13× Tüm Yetenekler', '+850 Kupa'],
  },
  {
    id: 'bundle_ability_boost',
    playProductId: 'com.kuboclash.bundle_ability_boost',
    name: 'Bölüm Ustası Yetenek Paketi',
    tagline: 'Zorlu Macera bölümlerini geçmek için 24 yetenek',
    priceTRY: 29.99,
    badge: 'Tekrar Alınabilir',
    accentGradient: 'linear-gradient(135deg, #2563eb 0%, #4f46e5 100%)',
    oneTimeOnly: false,
    contents: {
      trophies: 120,
      abilities: { rotate: 8, reroll: 8, bomb: 8 },
    },
    highlights: ['8× Döndür + 8× Yenile', '8× 3×3 Bomba (24 Toplam)', '+120 Bonus Kupa'],
  },
  {
    id: 'pack_trophies_small',
    playProductId: 'com.kuboclash.pack_trophies_small',
    name: 'Kupa Kesesi',
    tagline: 'İstediğin tema veya blok setine hızlı ulaş',
    priceTRY: 24.99,
    accentGradient: 'linear-gradient(135deg, #ca8a04 0%, #ea580c 100%)',
    oneTimeOnly: false,
    contents: {
      trophies: 400,
    },
    highlights: ['+400 Anında Kupa', 'Mağazada her şeyde geçerli'],
  },
  {
    id: 'pack_trophies_chest',
    playProductId: 'com.kuboclash.pack_trophies_chest',
    name: 'Şampiyon Kupa Sandığı',
    tagline: '₺/Kupa veriminde +%20 avantajlı standart sandık',
    priceTRY: 59.99,
    badge: '+%20 Verim',
    accentGradient: 'linear-gradient(135deg, #eab308 0%, #b45309 100%)',
    oneTimeOnly: false,
    contents: {
      trophies: 1150,
    },
    highlights: ['+1.150 Anında Kupa (19,2 🏆/₺)', 'Tema ve bloklara hızlı ulaş'],
  },
  {
    id: 'bundle_candy_wood',
    playProductId: 'com.kuboclash.bundle_candy_wood',
    name: 'Şeker & Ahşap Koleksiyonu',
    tagline: '2 Tema + 2 Blok Görünümü + Yetenek + Kupa',
    priceTRY: 49.99,
    badge: 'Koleksiyon Seti',
    accentGradient: 'linear-gradient(135deg, #e11d48 0%, #be123c 100%)',
    artworkUrl: '/themes/candy-kingdom.webp',
    oneTimeOnly: true,
    contents: {
      themes: ['candy-kingdom', 'crafted-wood'],
      skins: ['candy', 'wood'],
      trophies: 350,
      abilities: { rotate: 8, reroll: 8, bomb: 8 },
    },
    highlights: ['Şeker Kalesi + Ahşap Atölye', 'Jöle & Ceviz Blokları', '8× Tüm Yetenekler + 350 Kupa'],
  },
  {
    id: 'bundle_zen_oasis',
    playProductId: 'com.kuboclash.bundle_zen_oasis',
    name: 'Mercan & Vaha Hazinesi',
    tagline: 'Okyanus & Çöl temaları + Porselen & İnci blokları',
    priceTRY: 64.99,
    badge: 'Özel Set',
    accentGradient: 'linear-gradient(135deg, #0d9488 0%, #d97706 100%)',
    artworkUrl: '/themes/desert-mirage.webp',
    oneTimeOnly: true,
    contents: {
      themes: ['ocean-reef', 'desert-mirage'],
      skins: ['sakura', 'pearl'],
      trophies: 500,
      abilities: { rotate: 10, reroll: 10, bomb: 10 },
    },
    highlights: ['Mercan Resifi + Altın Vaha', 'Porselen & Deniz İncisi', '10× Tüm Yetenekler + 500 Kupa'],
  },
  {
    id: 'bundle_cyber_pirate',
    playProductId: 'com.kuboclash.bundle_cyber_pirate',
    name: 'Siber & Volkan Paketi',
    tagline: 'İki destansı dünya ve Siber Devre blokları bir arada',
    priceTRY: 89.99,
    badge: 'Çok Satan',
    accentGradient: 'linear-gradient(135deg, #0284c7 0%, #0f172a 100%)',
    artworkUrl: '/themes/cyber-tokyo.webp',
    oneTimeOnly: true,
    contents: {
      themes: ['cyber-tokyo', 'volcanic-core'],
      skins: ['cyber'],
      trophies: 750,
      abilities: { rotate: 13, reroll: 13, bomb: 13 },
    },
    highlights: ['Siber Gökdelen + Volkanik Krater', 'Siber Devre Blok Seti', '13× Tüm Yetenekler + 750 Kupa'],
  },
  {
    id: 'bundle_ancient_nord',
    playProductId: 'com.kuboclash.bundle_ancient_nord',
    name: 'Çöl & Buzul Efsanesi',
    tagline: '2 Zorlu Arena + Kehribar Reçine Blokları',
    priceTRY: 109.99,
    badge: 'Özel Koleksiyon',
    accentGradient: 'linear-gradient(135deg, #b45309 0%, #065f46 100%)',
    artworkUrl: '/themes/glacier-peak.webp',
    oneTimeOnly: true,
    contents: {
      themes: ['desert-mirage', 'glacier-peak'],
      skins: ['amber'],
      trophies: 1000,
      abilities: { rotate: 16, reroll: 16, bomb: 16 },
    },
    highlights: ['Altın Vaha + Buzul Zirvesi', 'Kehribar Reçine Blokları', '16× Tüm Yetenekler + 1.000 Kupa'],
  },
  {
    id: 'bundle_cosmic_mega',
    playProductId: 'com.kuboclash.bundle_cosmic_mega',
    name: 'Kozmik Rasathane VIP',
    tagline: '2 Efsanevi Uzay/Aurora Arenası + Nebula & Rün Taşı',
    priceTRY: 169.99,
    badge: 'Mega VIP',
    accentGradient: 'linear-gradient(135deg, #1d4ed8 0%, #0f172a 100%)',
    artworkUrl: '/themes/royal-observatory.webp',
    oneTimeOnly: true,
    contents: {
      themes: ['royal-observatory', 'aurora-forge'],
      skins: ['galaxy', 'obsidian'],
      trophies: 2000,
      abilities: { rotate: 20, reroll: 20, bomb: 20 },
    },
    highlights: ['Kraliyet Rasathanesi + Kuzey Işıkları', 'Nebula & Kara Rün Blokları', '20× Tüm Yetenekler + 2.000 Kupa'],
  },
  {
    id: 'pack_ability_pro',
    playProductId: 'com.kuboclash.pack_ability_pro',
    name: 'Usta Cephanelik Paketi',
    tagline: 'Rekor seriler için 60 yetenek + kupa takviyesi',
    priceTRY: 54.99,
    badge: 'Tekrar Alınabilir',
    accentGradient: 'linear-gradient(135deg, #0284c7 0%, #3730a3 100%)',
    oneTimeOnly: false,
    contents: {
      trophies: 300,
      abilities: { rotate: 20, reroll: 20, bomb: 20 },
    },
    highlights: ['20× Her Yetenek (60 Toplam)', '+300 Bonus Kupa'],
  },
  {
    id: 'pack_trophies_royal',
    playProductId: 'com.kuboclash.pack_trophies_royal',
    name: 'Kraliyet Hazine Sandığı',
    tagline: '₺/Kupa veriminde +%37 avantajlı dev hazine',
    priceTRY: 129.99,
    badge: '+%37 Verim',
    accentGradient: 'linear-gradient(135deg, #f59e0b 0%, #7c2d12 100%)',
    oneTimeOnly: false,
    contents: {
      trophies: 2850,
    },
    highlights: ['+2.850 Anında Kupa (21,9 🏆/₺)', 'Efsanevi ürünleri hemen aç'],
  },
  {
    id: 'pack_trophies_emperor',
    playProductId: 'com.kuboclash.pack_trophies_emperor',
    name: 'İmparatorun Büyük Kasası',
    tagline: '₺/Kupa veriminde +%56 ile en yüksek oran',
    priceTRY: 219.99,
    badge: '+%56 Verim',
    accentGradient: 'linear-gradient(135deg, #fde047 0%, #991b1b 100%)',
    oneTimeOnly: false,
    contents: {
      trophies: 5500,
    },
    highlights: ['+5.500 Anında Kupa (25,0 🏆/₺)', 'Tüm mağaza içeriklerinde geçerli'],
  },
  {
    id: 'bundle_royal_observatory',
    playProductId: 'com.kuboclash.bundle_royal_observatory',
    name: 'Kraliyet Rasathanesi 3D Seti',
    tagline: 'Özel yıldız kırılma efekti + Celestial Arp sesli 3D bloklar',
    priceTRY: 84.99,
    badge: 'Yeni 3D Efektli',
    accentGradient: 'linear-gradient(135deg, #1d4ed8 0%, #f59e0b 100%)',
    artworkUrl: '/themes/royal-observatory.webp',
    oneTimeOnly: true,
    contents: {
      themes: ['royal-observatory'],
      skins: ['starlight'],
      trophies: 600,
      abilities: { rotate: 10, reroll: 10, bomb: 10 },
    },
    highlights: ['Kraliyet Rasathanesi 3D Teması', 'Yıldız Safiri Sesli Blok Seti', '10× Tüm Yetenekler + 600 Kupa'],
  },
  {
    id: 'bundle_aurora_forge',
    playProductId: 'com.kuboclash.bundle_aurora_forge',
    name: 'Aurora Demirhanesi 3D Seti',
    tagline: 'Kuzey ışığı kırılma efekti + Örs Çınlaması sesli 3D bloklar',
    priceTRY: 94.99,
    badge: 'Özel Sesli 3D',
    accentGradient: 'linear-gradient(135deg, #059669 0%, #ea580c 100%)',
    artworkUrl: '/themes/aurora-forge.webp',
    oneTimeOnly: true,
    contents: {
      themes: ['aurora-forge'],
      skins: ['titanium'],
      trophies: 750,
      abilities: { rotate: 13, reroll: 13, bomb: 13 },
    },
    highlights: ['Aurora Demirhanesi 3D Teması', 'Fırtına Çeliği Sesli Blok Seti', '13× Tüm Yetenekler + 750 Kupa'],
  },
];

export const KUBO_PASS_GOLD_BUNDLE: StoreBundle = {
  id: 'kubo_pass_gold',
  playProductId: 'com.kuboclash.pass_gold',
  name: 'Kubo Pass • Altın Yol',
  tagline: 'Sezon boyunca çift ödül yolu, 3 blok görünümü ve Aurora Demirhanesi!',
  priceTRY: 69.99,
  badge: 'Sezon Bileti',
  accentGradient: 'linear-gradient(135deg, #f59e0b 0%, #b45309 100%)',
  artworkUrl: '/themes/aurora-forge.webp',
  oneTimeOnly: false,
  contents: {
    trophies: 50,
  },
  highlights: [
    '20 Kademe Altın Ödül Yolu',
    'Kristal, Zümrüt & Altın Bloklar',
    'Aurora Demirhanesi Teması',
    '+50 Anında Kupa',
  ],
};

export const FIRST_PURCHASE_BONUS = {
  trophies: 150,
  bomb: 2,
} as const;

export function formatTRY(amount: number): string {
  return `₺${amount.toFixed(2).replace('.', ',')}`;
}

export function getBundleSavingsPct(bundle: StoreBundle): number {
  if (!bundle.originalPriceTRY || bundle.originalPriceTRY <= bundle.priceTRY) return 0;
  return Math.round((1 - bundle.priceTRY / bundle.originalPriceTRY) * 100);
}

export function getBundleSavingsTRY(bundle: StoreBundle): number {
  if (!bundle.originalPriceTRY || bundle.originalPriceTRY <= bundle.priceTRY) return 0;
  return Math.max(0, Number((bundle.originalPriceTRY - bundle.priceTRY).toFixed(2)));
}

/**
 * Picks today's featured Flash Deal bundle based on Turkey date (UTC+3),
 * prioritizing the starter pack until purchased, then rotating unowned deals.
 */
export function getDailyFlashDealBundle(
  purchasedBundles: readonly string[],
  now = new Date()
): StoreBundle {
  const starter = TL_STORE_BUNDLES.find((b) => b.id === 'bundle_starter_champ');
  if (starter && !purchasedBundles.includes(starter.id)) {
    return starter;
  }
  const candidates = TL_STORE_BUNDLES.filter(
    (b) => !(b.oneTimeOnly && purchasedBundles.includes(b.id))
  );
  const pool = candidates.length > 0 ? candidates : TL_STORE_BUNDLES;
  const trTime = new Date(now.getTime() + 3 * 60 * 60 * 1000);
  const daySeed =
    trTime.getUTCFullYear() * 372 + trTime.getUTCMonth() * 31 + trTime.getUTCDate();
  return pool[daySeed % pool.length];
}
