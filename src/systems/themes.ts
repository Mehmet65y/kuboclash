import {
  BLOCK_PALETTE_TOKENS,
  CURATED_THEME_IDS,
  CuratedThemeId,
  PREMIUM_FX_THEME_IDS,
  RESERVE_PAINTED_THEME_IDS,
  ReservePaintedThemeId,
  RETIRED_SVG_THEME_IDS,
  RetiredSvgThemeId,
  resolveCuratedThemeId,
  SHADOW_TOKENS,
} from '../design/tokens';

export {
  CURATED_THEME_IDS,
  RESERVE_PAINTED_THEME_IDS,
  RETIRED_SVG_THEME_IDS,
  resolveCuratedThemeId,
};

export type AmbientEffectType = 'sparkles' | 'snow' | 'embers' | 'dust' | 'bubbles';

export interface GameTheme {
  id: string;
  name: string;
  badge?: string;
  tagline: string;
  description: string;
  price: number;
  /** When set, cannot be bought with trophies or TL — earned exclusively by achievement/ranking */
  exclusiveReward?: 'weekly_first';
  imageUrl: string;
  thumbnailUrl?: string;
  ambientEffect: AmbientEffectType;
  includedItems: string[];
  scrimTop: string;
  scrimBottom: string;
  panelBg: string;
  panelBorder: string;
  panelShadow: string;
  boardFrameOuter: string;
  boardFrameBorder: string;
  boardBg: string;
  cellEmpty: string;
  cellEmptyInner: string;
  cellBorder?: string;
  accent: string;
  accentSecondary: string;
  textPrimary: string;
  textMuted: string;
  previewSwatches: [string, string, string];
}

export type BlockSkinStyle =
  | 'classic'
  | 'crystal'
  | 'pixel'
  | 'emerald'
  | 'magma'
  | 'gold'
  | 'galaxy'
  | 'candy'
  | 'wood'
  | 'cyber'
  | 'sakura'
  | 'pearl'
  | 'amber'
  | 'obsidian'
  | 'starlight'
  | 'titanium'
  | 'ruby'
  | 'froststeel'
  | 'dragonscale';

export interface BlockSkin {
  id: BlockSkinStyle;
  name: string;
  tagline: string;
  description: string;
  price: number;
  palette: [string, string, string, string, string, string, string];
  darkPalette: [string, string, string, string, string, string, string];
  highlight: string;
  shadow: string;
}

export const GAME_THEMES: readonly GameTheme[] = [
  {
    id: 'classic-arena',
    name: 'Kraliyet Arenası',
    badge: 'Başlangıç',
    tagline: 'Taş sütunlar, meşaleler ve gece gökyüzü',
    description: 'Klasik rekabet arenası. Taş kemerler, sıcak meşale ışığı ve yüksek kontrastlı koyu safir tahta.',
    price: 0,
    imageUrl: '/themes/classic-arena.webp',
    thumbnailUrl: '/themes/thumbs/classic-arena.webp',
    ambientEffect: 'sparkles',
    includedItems: ['Arena Arka Planı', 'Safir Taş Tahta', 'Altın Kıvılcımlar'],
    scrimTop: 'rgba(11, 20, 50, 0.45)',
    scrimBottom: 'rgba(9, 15, 38, 0.72)',
    panelBg: 'rgba(17, 29, 66, 0.92)',
    panelBorder: 'rgba(118, 165, 255, 0.34)',
    panelShadow: 'rgba(5, 10, 28, 0.75)',
    boardFrameOuter: '#273c75',
    boardFrameBorder: '#60a5fa',
    boardBg: '#111c40',
    cellEmpty: '#1b2a59',
    cellEmptyInner: '#132047',
    cellBorder: 'rgba(147, 197, 253, 0.14)',
    accent: '#38bdf8',
    accentSecondary: '#fbbf24',
    textPrimary: '#f8fafc',
    textMuted: '#a5b8db',
    previewSwatches: ['#1d3b8a', '#38bdf8', '#fbbf24'],
  },
  {
    id: 'glacier-peak',
    name: 'Buzul Zirvesi',
    badge: 'Normal',
    tagline: 'Kuzey ışıkları, donmuş kristaller ve kar yağışı',
    description: 'Kutup gecesi altında parlayan buzul kayalıkları, buz çerçeveli tahta ve süzülen kar taneleri.',
    price: 750,
    imageUrl: '/themes/glacier-peak.webp',
    thumbnailUrl: '/themes/thumbs/glacier-peak.webp',
    ambientEffect: 'snow',
    includedItems: ['Buzul Sahnesi', 'Kristal Çerçeve', 'Kar Efekti'],
    scrimTop: 'rgba(6, 24, 52, 0.34)',
    scrimBottom: 'rgba(5, 20, 44, 0.65)',
    panelBg: 'rgba(11, 37, 72, 0.92)',
    panelBorder: 'rgba(125, 211, 252, 0.42)',
    panelShadow: 'rgba(3, 14, 34, 0.78)',
    boardFrameOuter: '#0e4c75',
    boardFrameBorder: '#7dd3fc',
    boardBg: '#092544',
    cellEmpty: '#103761',
    cellEmptyInner: '#0a294b',
    cellBorder: 'rgba(125, 211, 252, 0.16)',
    accent: '#38bdf8',
    accentSecondary: '#2dd4bf',
    textPrimary: '#f0f9ff',
    textMuted: '#bae6fd',
    previewSwatches: ['#0d2f5c', '#38bdf8', '#e0f2fe'],
  },
  {
    id: 'crafted-wood',
    name: 'Ahşap Atölye',
    badge: 'Normal',
    tagline: 'El işçiliği sıcak ceviz masa ve gün ışığı',
    description: 'Doğal ahşap doku, yumuşak güneş süzmeleri ve göz yormayan organik bulmaca tahtası.',
    price: 1100,
    imageUrl: '/themes/crafted-wood.webp',
    thumbnailUrl: '/themes/thumbs/crafted-wood.webp',
    ambientEffect: 'dust',
    includedItems: ['Ceviz Masa Sahnesi', 'Oyma Ahşap Tahta', 'Gün Işığı Tozları'],
    scrimTop: 'rgba(42, 23, 9, 0.38)',
    scrimBottom: 'rgba(32, 17, 7, 0.68)',
    panelBg: 'rgba(58, 34, 17, 0.93)',
    panelBorder: 'rgba(245, 198, 118, 0.42)',
    panelShadow: 'rgba(22, 11, 4, 0.78)',
    boardFrameOuter: '#6b4226',
    boardFrameBorder: '#e2a96b',
    boardBg: '#361f10',
    cellEmpty: '#4a2c18',
    cellEmptyInner: '#361e0f',
    cellBorder: 'rgba(245, 198, 118, 0.15)',
    accent: '#fbbf24',
    accentSecondary: '#84cc16',
    textPrimary: '#fefce8',
    textMuted: '#e6ccb2',
    previewSwatches: ['#7c4a24', '#d49a6a', '#fbbf24'],
  },
  {
    id: 'volcanic-core',
    name: 'Volkanik Krater',
    badge: 'Destansı',
    tagline: 'Obsidyen kayalar, kor lavlar ve yükselen kıvılcım',
    description: 'Lav nehirleriyle çevrili bazalt kanyon, alev kenarlı obsidyen tahta ve yükselen kor parçacıkları.',
    price: 1800,
    imageUrl: '/themes/volcanic-core.webp',
    thumbnailUrl: '/themes/thumbs/volcanic-core.webp',
    ambientEffect: 'embers',
    includedItems: ['Volkan Kanyonu', 'Obsidyen Tahta', 'Kor Kıvılcımları'],
    scrimTop: 'rgba(28, 10, 10, 0.36)',
    scrimBottom: 'rgba(20, 7, 6, 0.7)',
    panelBg: 'rgba(42, 17, 15, 0.93)',
    panelBorder: 'rgba(251, 146, 60, 0.45)',
    panelShadow: 'rgba(15, 4, 3, 0.85)',
    boardFrameOuter: '#4a1d18',
    boardFrameBorder: '#f97316',
    boardBg: '#1f0d0c',
    cellEmpty: '#2f1513',
    cellEmptyInner: '#210d0c',
    cellBorder: 'rgba(253, 186, 116, 0.14)',
    accent: '#fb923c',
    accentSecondary: '#facc15',
    textPrimary: '#fff7ed',
    textMuted: '#fdba74',
    previewSwatches: ['#2e0f0c', '#f97316', '#facc15'],
  },
  {
    id: 'ocean-reef',
    name: 'Derin Mercan',
    badge: 'Destansı',
    tagline: 'Turkuaz su altı tapınağı ve güneş huzmeleri',
    description: 'Berrak okyanus derinliklerinde parlayan güneş ışıkları, mercan resifleri ve yükselen baloncuklar.',
    price: 2500,
    imageUrl: '/themes/ocean-reef.webp',
    thumbnailUrl: '/themes/thumbs/ocean-reef.webp',
    ambientEffect: 'bubbles',
    includedItems: ['Mercan Resifi', 'Turkuaz Tahta', 'Su Baloncukları'],
    scrimTop: 'rgba(5, 36, 54, 0.34)',
    scrimBottom: 'rgba(4, 24, 38, 0.68)',
    panelBg: 'rgba(7, 47, 69, 0.92)',
    panelBorder: 'rgba(45, 212, 191, 0.44)',
    panelShadow: 'rgba(2, 16, 28, 0.8)',
    boardFrameOuter: '#0e5a6d',
    boardFrameBorder: '#2dd4bf',
    boardBg: '#062c3d',
    cellEmpty: '#0b3f54',
    cellEmptyInner: '#072d3d',
    cellBorder: 'rgba(94, 234, 212, 0.16)',
    accent: '#2dd4bf',
    accentSecondary: '#fb7185',
    textPrimary: '#ecfeff',
    textMuted: '#99f6e4',
    previewSwatches: ['#0b4f6c', '#2dd4bf', '#fb7185'],
  },
  {
    id: 'emerald-palace',
    name: 'Zümrüt Saray',
    badge: 'Zorlu',
    tagline: 'Altın kemerli zümrüt saray ve asil ışıklar',
    description: 'Altın varaklı kemerler, zümrüt sütunlar ve kraliyet mücevheri hissi veren özel arena.',
    price: 3600,
    imageUrl: '/themes/emerald-palace.webp',
    thumbnailUrl: '/themes/thumbs/emerald-palace.webp',
    ambientEffect: 'sparkles',
    includedItems: ['Zümrüt Saray', 'Altın Kenarlı Tahta', 'Kraliyet Parıltısı'],
    scrimTop: 'rgba(3, 35, 28, 0.36)',
    scrimBottom: 'rgba(2, 24, 20, 0.72)',
    panelBg: 'rgba(6, 52, 42, 0.93)',
    panelBorder: 'rgba(250, 204, 21, 0.44)',
    panelShadow: 'rgba(2, 18, 14, 0.82)',
    boardFrameOuter: '#065f46',
    boardFrameBorder: '#facc15',
    boardBg: '#032920',
    cellEmpty: '#073f32',
    cellEmptyInner: '#042d23',
    cellBorder: 'rgba(167, 243, 208, 0.14)',
    accent: '#34d399',
    accentSecondary: '#facc15',
    textPrimary: '#ecfdf5',
    textMuted: '#a7f3d0',
    previewSwatches: ['#064e3b', '#34d399', '#facc15'],
  },
  {
    id: 'sky-citadel',
    name: 'Gökyüzü Tapınağı',
    badge: 'Efsanevi',
    tagline: 'Bulutların üzerinde yükselen yıldızlı tapınak',
    description: 'Mor şafak bulutları, göksel halkalar ve mermer sütunlar arasında süzülen efsanevi arena.',
    price: 5500,
    imageUrl: '/themes/sky-citadel.webp',
    thumbnailUrl: '/themes/thumbs/sky-citadel.webp',
    ambientEffect: 'sparkles',
    includedItems: ['Gökyüzü Tapınağı', 'Ametist Tahta', 'Yıldız Parıltısı'],
    scrimTop: 'rgba(26, 16, 62, 0.34)',
    scrimBottom: 'rgba(20, 10, 48, 0.7)',
    panelBg: 'rgba(41, 22, 86, 0.92)',
    panelBorder: 'rgba(167, 139, 250, 0.44)',
    panelShadow: 'rgba(12, 5, 32, 0.82)',
    boardFrameOuter: '#5b21b6',
    boardFrameBorder: '#c4b5fd',
    boardBg: '#21104a',
    cellEmpty: '#32196b',
    cellEmptyInner: '#241150',
    cellBorder: 'rgba(221, 214, 254, 0.15)',
    accent: '#a78bfa',
    accentSecondary: '#fde047',
    textPrimary: '#fdf4ff',
    textMuted: '#ddd6fe',
    previewSwatches: ['#3730a3', '#a78bfa', '#fde047'],
  },
  {
    id: 'golden-empire',
    name: 'Altın İmparatorluk',
    badge: 'Haftalık 1. Ödülü',
    tagline: 'Sadece Haftalık Sıralama Şampiyonlarına Özel',
    description: 'Mağazada satılmaz! Haftalık sıralamayı 1. sırada tamamlayan şampiyonlara verilen en prestijli altın arena.',
    price: 0,
    exclusiveReward: 'weekly_first',
    imageUrl: '/themes/golden-empire.webp',
    thumbnailUrl: '/themes/thumbs/golden-empire.webp',
    ambientEffect: 'sparkles',
    includedItems: ['Şampiyon Arenası', 'Saf Altın Tahta', 'İmparator Kıvılcımı'],
    scrimTop: 'rgba(34, 16, 2, 0.34)',
    scrimBottom: 'rgba(22, 9, 1, 0.72)',
    panelBg: 'rgba(54, 26, 5, 0.93)',
    panelBorder: 'rgba(250, 204, 21, 0.65)',
    panelShadow: 'rgba(18, 7, 1, 0.86)',
    boardFrameOuter: '#92400e',
    boardFrameBorder: '#fef08a',
    boardBg: '#271203',
    cellEmpty: '#3d1c06',
    cellEmptyInner: '#2c1303',
    cellBorder: 'rgba(254, 240, 138, 0.16)',
    accent: '#facc15',
    accentSecondary: '#fb923c',
    textPrimary: '#fefce8',
    textMuted: '#fde68a',
    previewSwatches: ['#451a03', '#facc15', '#991b1b'],
  },
  {
    id: 'sakura-shrine',
    name: 'Kiraz Tapınağı',
    badge: 'Normal',
    tagline: 'Torii kapıları, pembe çiçekler ve gece fenerleri',
    description: 'Ay ışığında parlayan sakura yaprakları, kızıl tapınak kemerleri ve dingin kiraz tonlu tahta.',
    price: 1250,
    imageUrl: '/themes/sakura-shrine.svg',
    ambientEffect: 'dust',
    includedItems: ['Sakura Tapınağı', 'Gül Mermer Tahta', 'Uçuşan Çiçek Tozu'],
    scrimTop: 'rgba(42, 17, 56, 0.36)',
    scrimBottom: 'rgba(20, 8, 30, 0.72)',
    panelBg: 'rgba(48, 22, 66, 0.92)',
    panelBorder: 'rgba(251, 113, 133, 0.45)',
    panelShadow: 'rgba(15, 6, 24, 0.8)',
    boardFrameOuter: '#701a49',
    boardFrameBorder: '#fda4af',
    boardBg: '#270f2e',
    cellEmpty: '#3d1747',
    cellEmptyInner: '#2e1136',
    accent: '#fb7185',
    accentSecondary: '#fde047',
    textPrimary: '#fdf2f8',
    textMuted: '#fecdd3',
    previewSwatches: ['#4a154b', '#fb7185', '#fde047'],
  },
  {
    id: 'desert-mirage',
    name: 'Altın Vaha',
    badge: 'Normal',
    tagline: 'Gün batımı kumları ve vaha kemerleri',
    description: 'Sıcak kumtaşı kemerler, çöl güneşi ve yüksek kontrastlı tarçın tahtası.',
    price: 1500,
    imageUrl: '/themes/desert-mirage.webp',
    thumbnailUrl: '/themes/thumbs/desert-mirage.webp',
    ambientEffect: 'dust',
    includedItems: ['Altın Çöl Sahnesi', 'Kumtaşı Tahta', 'Gün Işığı Taneleri'],
    scrimTop: 'rgba(54, 21, 7, 0.36)',
    scrimBottom: 'rgba(24, 9, 3, 0.72)',
    panelBg: 'rgba(64, 26, 9, 0.93)',
    panelBorder: 'rgba(251, 191, 36, 0.44)',
    panelShadow: 'rgba(18, 6, 2, 0.82)',
    boardFrameOuter: '#7c2d12',
    boardFrameBorder: '#fbbf24',
    boardBg: '#2c1106',
    cellEmpty: '#431a09',
    cellEmptyInner: '#311206',
    cellBorder: 'rgba(253, 230, 138, 0.14)',
    accent: '#fbbf24',
    accentSecondary: '#fb923c',
    textPrimary: '#fffbeb',
    textMuted: '#fde68a',
    previewSwatches: ['#7c2d12', '#fbbf24', '#fb923c'],
  },
  {
    id: 'bamboo-zen',
    name: 'Yeşim Bambu',
    badge: 'Normal',
    tagline: 'Sisli yeşim ormanı ve dingin pagoda',
    description: 'Zümrüt bambu gövdeleri, serin orman sisi ve göz yormayan koyu yeşim ızgara.',
    price: 1950,
    imageUrl: '/themes/bamboo-zen.svg',
    ambientEffect: 'dust',
    includedItems: ['Bambu Ormanı', 'Yeşim Tahta', 'Orman Esintisi'],
    scrimTop: 'rgba(8, 38, 35, 0.36)',
    scrimBottom: 'rgba(4, 22, 20, 0.72)',
    panelBg: 'rgba(10, 48, 44, 0.93)',
    panelBorder: 'rgba(52, 211, 153, 0.44)',
    panelShadow: 'rgba(3, 16, 15, 0.8)',
    boardFrameOuter: '#115e59',
    boardFrameBorder: '#34d399',
    boardBg: '#072422',
    cellEmpty: '#0d3b37',
    cellEmptyInner: '#092e2b',
    accent: '#34d399',
    accentSecondary: '#fde047',
    textPrimary: '#ecfdf5',
    textMuted: '#a7f3d0',
    previewSwatches: ['#0f4c46', '#34d399', '#a7f3d0'],
  },
  {
    id: 'cyber-tokyo',
    name: 'Siber Gökdelen',
    badge: 'Destansı',
    tagline: 'Gece kulesi, holografik köprüler ve ışık huzmeleri',
    description: 'Fütüristik gece metropolü, elektrik cyan çerçeveli koyu karbon ızgara.',
    price: 2600,
    imageUrl: '/themes/cyber-tokyo.webp',
    thumbnailUrl: '/themes/thumbs/cyber-tokyo.webp',
    ambientEffect: 'sparkles',
    includedItems: ['Siber Kule Sahnesi', 'Karbon Cyan Tahta', 'Işık Parıltısı'],
    scrimTop: 'rgba(9, 15, 38, 0.36)',
    scrimBottom: 'rgba(5, 8, 22, 0.74)',
    panelBg: 'rgba(13, 21, 52, 0.93)',
    panelBorder: 'rgba(34, 211, 238, 0.46)',
    panelShadow: 'rgba(4, 7, 20, 0.84)',
    boardFrameOuter: '#1e293b',
    boardFrameBorder: '#22d3ee',
    boardBg: '#091024',
    cellEmpty: '#131d3d',
    cellEmptyInner: '#0c132b',
    cellBorder: 'rgba(165, 243, 252, 0.14)',
    accent: '#22d3ee',
    accentSecondary: '#f43f5e',
    textPrimary: '#f0f9ff',
    textMuted: '#a5f3fc',
    previewSwatches: ['#0f172a', '#22d3ee', '#f43f5e'],
  },
  {
    id: 'candy-kingdom',
    name: 'Şeker Kalesi',
    badge: 'Destansı',
    tagline: 'Çilek kreması, nane şekeri ve karamel tepeler',
    description: 'Tatlı jöle kemerler, çilekli şeker çerçeve ve canlı şekerleme arenası.',
    price: 2900,
    imageUrl: '/themes/candy-kingdom.webp',
    thumbnailUrl: '/themes/thumbs/candy-kingdom.webp',
    ambientEffect: 'sparkles',
    includedItems: ['Şeker Kalesi', 'Frambuaz Tahta', 'Şeker Parıltısı'],
    scrimTop: 'rgba(68, 8, 36, 0.35)',
    scrimBottom: 'rgba(36, 4, 20, 0.72)',
    panelBg: 'rgba(78, 12, 42, 0.93)',
    panelBorder: 'rgba(251, 113, 133, 0.5)',
    panelShadow: 'rgba(26, 2, 14, 0.82)',
    boardFrameOuter: '#9d174d',
    boardFrameBorder: '#fda4af',
    boardBg: '#3b0720',
    cellEmpty: '#570d30',
    cellEmptyInner: '#410823',
    cellBorder: 'rgba(251, 207, 232, 0.15)',
    accent: '#fb7185',
    accentSecondary: '#2dd4bf',
    textPrimary: '#fdf2f8',
    textMuted: '#fecdd3',
    previewSwatches: ['#831843', '#fb7185', '#2dd4bf'],
  },
  {
    id: 'pirate-cove',
    name: 'Korsan Koyu',
    badge: 'Destansı',
    tagline: 'Gizli mağara kemerleri ve batık hazine ışığı',
    description: 'Fener ışıklı korsan mağarası, turkuaz yakamoz ve altın hazine kenarları.',
    price: 3400,
    imageUrl: '/themes/pirate-cove.svg',
    ambientEffect: 'bubbles',
    includedItems: ['Korsan Mağarası', 'Meşe & Pirinç Tahta', 'Yakamoz Kabarcıkları'],
    scrimTop: 'rgba(8, 22, 38, 0.36)',
    scrimBottom: 'rgba(4, 12, 22, 0.74)',
    panelBg: 'rgba(11, 30, 52, 0.93)',
    panelBorder: 'rgba(251, 191, 36, 0.44)',
    panelShadow: 'rgba(3, 9, 18, 0.84)',
    boardFrameOuter: '#0e4a66',
    boardFrameBorder: '#fbbf24',
    boardBg: '#071b2c',
    cellEmpty: '#0d2b45',
    cellEmptyInner: '#092035',
    accent: '#38bdf8',
    accentSecondary: '#fbbf24',
    textPrimary: '#f0f9ff',
    textMuted: '#bae6fd',
    previewSwatches: ['#0f2942', '#fbbf24', '#2dd4bf'],
  },
  {
    id: 'pharaoh-tomb',
    name: 'Firavun Mahzeni',
    badge: 'Zorlu',
    tagline: 'Lapis lazuli sütunlar, meşaleler ve altın varak',
    description: 'Antik Mısır tapınak duvarları, yakıcı meşaleler ve kraliyet lapis tahtası.',
    price: 4100,
    imageUrl: '/themes/pharaoh-tomb.svg',
    ambientEffect: 'embers',
    includedItems: ['Antik Mahzen', 'Lapis & Altın Tahta', 'Meşale Kıvılcımı'],
    scrimTop: 'rgba(32, 20, 6, 0.38)',
    scrimBottom: 'rgba(17, 10, 2, 0.74)',
    panelBg: 'rgba(44, 27, 8, 0.93)',
    panelBorder: 'rgba(250, 204, 21, 0.5)',
    panelShadow: 'rgba(12, 6, 1, 0.85)',
    boardFrameOuter: '#713f12',
    boardFrameBorder: '#facc15',
    boardBg: '#241404',
    cellEmpty: '#382008',
    cellEmptyInner: '#2b1806',
    accent: '#facc15',
    accentSecondary: '#3b82f6',
    textPrimary: '#fefce8',
    textMuted: '#fde68a',
    previewSwatches: ['#451a03', '#facc15', '#1d4ed8'],
  },
  {
    id: 'viking-fjord',
    name: 'Kuzey Fiyordu',
    badge: 'Zorlu',
    tagline: 'Aurora ışıkları, sarp kayalıklar ve tipi',
    description: 'Kuzey denizinin soğuk fiyortları, rün kalkanlı gemiler ve yeşil aurora göğü.',
    price: 4750,
    imageUrl: '/themes/viking-fjord.svg',
    ambientEffect: 'snow',
    includedItems: ['Kuzey Fiyordu', 'Rünlü Çelik Tahta', 'Kutup Tipisi'],
    scrimTop: 'rgba(7, 30, 48, 0.36)',
    scrimBottom: 'rgba(4, 15, 26, 0.74)',
    panelBg: 'rgba(10, 39, 64, 0.93)',
    panelBorder: 'rgba(52, 211, 153, 0.45)',
    panelShadow: 'rgba(3, 10, 18, 0.84)',
    boardFrameOuter: '#0e4466',
    boardFrameBorder: '#34d399',
    boardBg: '#081d30',
    cellEmpty: '#0f2f4d',
    cellEmptyInner: '#0a233b',
    accent: '#34d399',
    accentSecondary: '#38bdf8',
    textPrimary: '#f0fdf4',
    textMuted: '#a7f3d0',
    previewSwatches: ['#082f49', '#34d399', '#fbbf24'],
  },
  {
    id: 'moonlit-witch',
    name: 'Büyücü Kulesi',
    badge: 'Efsanevi',
    tagline: 'Dolunay kemerleri, iksir küreleri ve yıldız tozu',
    description: 'Gotik kemerlerin ardındaki dev dolunay, büyücü iksirleri ve ametist taş tahta.',
    price: 5600,
    imageUrl: '/themes/moonlit-witch.svg',
    ambientEffect: 'sparkles',
    includedItems: ['Gotik Kule', 'Ametist Taş Tahta', 'Sihirli Kıvılcım'],
    scrimTop: 'rgba(30, 11, 69, 0.36)',
    scrimBottom: 'rgba(15, 5, 36, 0.74)',
    panelBg: 'rgba(39, 15, 86, 0.93)',
    panelBorder: 'rgba(167, 139, 250, 0.48)',
    panelShadow: 'rgba(10, 4, 24, 0.86)',
    boardFrameOuter: '#4c1d95',
    boardFrameBorder: '#c4b5fd',
    boardBg: '#1c093d',
    cellEmpty: '#2d115e',
    cellEmptyInner: '#220c4a',
    accent: '#a78bfa',
    accentSecondary: '#34d399',
    textPrimary: '#fdf4ff',
    textMuted: '#ddd6fe',
    previewSwatches: ['#2e1065', '#a78bfa', '#34d399'],
  },
  {
    id: 'galactic-core',
    name: 'Samanyolu Merkezi',
    badge: 'Efsanevi',
    tagline: 'Halkalı kristal gezegen ve derin uzay nebulası',
    description: 'Sonsuz galaksi nebulaları, halkalı gezegen silueti ve yüksek kontrastlı uzay tahtası.',
    price: 6800,
    imageUrl: '/themes/galactic-core.svg',
    ambientEffect: 'sparkles',
    includedItems: ['Derin Uzay Sahnesi', 'Nebula Çerçeveli Tahta', 'Yıldız Parıltısı'],
    scrimTop: 'rgba(10, 8, 36, 0.34)',
    scrimBottom: 'rgba(4, 3, 18, 0.74)',
    panelBg: 'rgba(16, 13, 52, 0.93)',
    panelBorder: 'rgba(129, 140, 248, 0.5)',
    panelShadow: 'rgba(3, 2, 12, 0.86)',
    boardFrameOuter: '#312e81',
    boardFrameBorder: '#818cf8',
    boardBg: '#0b0926',
    cellEmpty: '#171447',
    cellEmptyInner: '#100e36',
    accent: '#818cf8',
    accentSecondary: '#fb7185',
    textPrimary: '#eef2ff',
    textMuted: '#c7d2fe',
    previewSwatches: ['#0c0a2a', '#818cf8', '#a78bfa'],
  },
  {
    id: 'royal-observatory',
    name: 'Kraliyet Rasathanesi',
    badge: '3D Efektli',
    tagline: 'Altın usturlab halkaları, yıldız haritası ve prizma efektleri',
    description: 'Altın pirinç kubbeli kraliyet rasathanesi, yıldız patlama efektleri ve göksel parıltılar.',
    price: 3200,
    imageUrl: '/themes/royal-observatory.webp',
    thumbnailUrl: '/themes/thumbs/royal-observatory.webp',
    ambientEffect: 'sparkles',
    includedItems: ['3D Rasathane Sahnesi', 'Altın Pirinç Tahta', 'Yıldız Kırılma Efekti'],
    scrimTop: 'rgba(10, 22, 62, 0.36)',
    scrimBottom: 'rgba(8, 16, 44, 0.72)',
    panelBg: 'rgba(15, 29, 72, 0.93)',
    panelBorder: 'rgba(253, 224, 71, 0.45)',
    panelShadow: 'rgba(6, 12, 34, 0.84)',
    boardFrameOuter: '#1e3a8a',
    boardFrameBorder: '#facc15',
    boardBg: '#0b163b',
    cellEmpty: '#16275c',
    cellEmptyInner: '#0f1c45',
    cellBorder: 'rgba(253, 224, 71, 0.16)',
    accent: '#fde047',
    accentSecondary: '#38bdf8',
    textPrimary: '#fefce8',
    textMuted: '#bae6fd',
    previewSwatches: ['#1e3a8a', '#facc15', '#38bdf8'],
  },
  {
    id: 'aurora-forge',
    name: 'Aurora Demirhanesi',
    badge: '3D Efektli',
    tagline: 'Zümrüt aurora ışıkları, kor kıvılcımları ve örs efektleri',
    description: 'Kuzey ışıklarıyla aydınlanan kadim rün demirhanesi, sıcak kor kıvılcımları ve elmas kırılma dalgaları.',
    price: 3800,
    imageUrl: '/themes/aurora-forge.webp',
    thumbnailUrl: '/themes/thumbs/aurora-forge.webp',
    ambientEffect: 'embers',
    includedItems: ['3D Demirhane Sahnesi', 'Rünlü Taş Tahta', 'Aurora & Kor Efekti'],
    scrimTop: 'rgba(8, 28, 42, 0.34)',
    scrimBottom: 'rgba(7, 17, 36, 0.74)',
    panelBg: 'rgba(13, 30, 56, 0.93)',
    panelBorder: 'rgba(52, 211, 153, 0.45)',
    panelShadow: 'rgba(6, 12, 28, 0.84)',
    boardFrameOuter: '#134e4a',
    boardFrameBorder: '#34d399',
    boardBg: '#091926',
    cellEmpty: '#122b3e',
    cellEmptyInner: '#0c1f2e',
    cellBorder: 'rgba(52, 211, 153, 0.16)',
    accent: '#34d399',
    accentSecondary: '#fb923c',
    textPrimary: '#ecfdf5',
    textMuted: '#a7f3d0',
    previewSwatches: ['#134e4a', '#34d399', '#fb923c'],
  },
  {
    id: 'crimson-citadel',
    name: 'Kızıl Kale',
    badge: 'YENİ',
    tagline: 'Yakut kaleler, dövme bronz tahta ve kor kıvılcımları',
    description: 'Kızıl meşalelerle aydınlanan kraliyet hisarı, sıcak bronz çerçeveli 8×8 taş tahta ve kor parçacıkları.',
    price: 2800,
    imageUrl: '/themes/volcanic-core.webp',
    thumbnailUrl: '/themes/thumbs/volcanic-core.webp',
    ambientEffect: 'embers',
    includedItems: ['Kızıl Kale Sahnesi', 'Bronz-Yakut Tahta', 'Kor Kıvılcım Efekti'],
    scrimTop: 'rgba(42, 10, 22, 0.36)',
    scrimBottom: 'rgba(20, 8, 18, 0.78)',
    panelBg: 'rgba(38, 14, 28, 0.94)',
    panelBorder: 'rgba(251, 113, 133, 0.48)',
    panelShadow: 'rgba(18, 6, 14, 0.85)',
    boardFrameOuter: '#7f1d1d',
    boardFrameBorder: '#fb7185',
    boardBg: '#1c0a12',
    cellEmpty: '#321220',
    cellEmptyInner: '#240c16',
    cellBorder: 'rgba(251, 113, 133, 0.18)',
    accent: '#fb7185',
    accentSecondary: '#fbbf24',
    textPrimary: '#fff1f2',
    textMuted: '#fecdd3',
    previewSwatches: ['#7f1d1d', '#fb7185', '#fbbf24'],
  },
  {
    id: 'celestial-harbor',
    name: 'Yıldız Limanı',
    badge: 'YENİ',
    tagline: 'Ay ışıklı safir liman, yıldız kırılmaları ve kristal parıltı',
    description: 'Gece limanında parlayan ay gümüşü kuleler, safir kenarlı tahta ve yıldız patlaması efektleri.',
    price: 3400,
    imageUrl: '/themes/sky-citadel.webp',
    thumbnailUrl: '/themes/thumbs/sky-citadel.webp',
    ambientEffect: 'sparkles',
    includedItems: ['Yıldız Limanı Sahnesi', 'Ay Gümüşü Tahta', 'Yıldız Patlaması FX'],
    scrimTop: 'rgba(10, 22, 56, 0.34)',
    scrimBottom: 'rgba(8, 15, 38, 0.76)',
    panelBg: 'rgba(14, 28, 66, 0.94)',
    panelBorder: 'rgba(125, 211, 252, 0.5)',
    panelShadow: 'rgba(7, 13, 34, 0.85)',
    boardFrameOuter: '#1e3a8a',
    boardFrameBorder: '#7dd3fc',
    boardBg: '#0b163b',
    cellEmpty: '#17295e',
    cellEmptyInner: '#101d47',
    cellBorder: 'rgba(125, 211, 252, 0.18)',
    accent: '#7dd3fc',
    accentSecondary: '#fde047',
    textPrimary: '#f0f9ff',
    textMuted: '#bae6fd',
    previewSwatches: ['#1e3a8a', '#7dd3fc', '#fde047'],
  },
  {
    id: 'jade-dynasty',
    name: 'Yeşim Hanedanı',
    badge: 'YENİ • EFSANE',
    tagline: 'İmparatorluk yeşimi, altın varak çerçeve ve elmas dalgalar',
    description: 'Zümrüt-yeşim tapınak avlusunda altın işlemeli tahta ve berrak kristal kırılma dalgaları.',
    price: 4200,
    imageUrl: '/themes/emerald-palace.webp',
    thumbnailUrl: '/themes/thumbs/emerald-palace.webp',
    ambientEffect: 'dust',
    includedItems: ['Yeşim Hanedanı Sahnesi', 'Altın Varak Tahta', 'Yeşim Elmas FX'],
    scrimTop: 'rgba(6, 38, 30, 0.34)',
    scrimBottom: 'rgba(5, 22, 20, 0.78)',
    panelBg: 'rgba(10, 36, 30, 0.94)',
    panelBorder: 'rgba(52, 211, 153, 0.5)',
    panelShadow: 'rgba(5, 16, 14, 0.85)',
    boardFrameOuter: '#065f46',
    boardFrameBorder: '#fde047',
    boardBg: '#071f1a',
    cellEmpty: '#0f362c',
    cellEmptyInner: '#0a261f',
    cellBorder: 'rgba(253, 224, 71, 0.16)',
    accent: '#34d399',
    accentSecondary: '#fde047',
    textPrimary: '#ecfdf5',
    textMuted: '#a7f3d0',
    previewSwatches: ['#065f46', '#34d399', '#fde047'],
  },
];

export const BLOCK_SKINS: readonly BlockSkin[] = [
  {
    id: 'classic',
    name: 'Parlak Küpler',
    tagline: 'Klasik 3D parlak blok seti',
    description: 'Yüksek kontrastlı, yumuşak köşeli ve ışık yansımalı klasik bloklar.',
    price: 0,
    palette: ['#38bdf8', '#fb7185', '#fbbf24', '#34d399', '#a78bfa', '#fb923c', '#2dd4bf'],
    darkPalette: ['#0284c7', '#be123c', '#b45309', '#047857', '#6d28d9', '#c2410c', '#0f766e'],
    highlight: 'rgba(255, 255, 255, 0.55)',
    shadow: SHADOW_TOKENS.blockCastShadow,
  },
  {
    id: 'crystal',
    name: 'Buz Kristali',
    tagline: 'Elmas kesimli saydam taşlar',
    description: 'Prizmatik ışık kırılmasına sahip parlak değerli taş ve buz kristali blokları.',
    price: 650,
    palette: ['#22d3ee', '#f43f5e', '#facc15', '#10b981', '#a78bfa', '#f97316', '#60a5fa'],
    darkPalette: ['#0e7490', '#9f1239', '#a16207', '#065f46', '#6d28d9', '#9a3412', '#1d4ed8'],
    highlight: 'rgba(255, 255, 255, 0.72)',
    shadow: 'rgba(7, 15, 36, 0.45)',
  },
  {
    id: 'pixel',
    name: 'Arcade Piksel',
    tagline: 'Keskin 8-bit retro bloklar',
    description: 'Klasik atari salonlarının ruhunu taşıyan net gölgeli piksel blok koleksiyonu.',
    price: 950,
    palette: ['#3b82f6', '#ef4444', '#eab308', '#22c55e', '#8b5cf6', '#f97316', '#06b6d4'],
    darkPalette: ['#1d4ed8', '#991b1b', '#a16207', '#15803d', '#5b21b6', '#c2410c', '#0e7490'],
    highlight: 'rgba(255, 255, 255, 0.55)',
    shadow: SHADOW_TOKENS.boardDropShadow,
  },
  {
    id: 'emerald',
    name: 'Zümrüt Mücevher',
    tagline: 'Altın çerçeveli parlak taşlar',
    description: 'Kraliyet mücevheri kesimli, altın kenarlıklı zümrüt ve safir blok seti.',
    price: 1700,
    palette: ['#34d399', '#2dd4bf', '#38bdf8', '#fbbf24', '#a78bfa', '#fb7185', '#4ade80'],
    darkPalette: ['#065f46', '#115e59', '#075985', '#92400e', '#5b21b6', '#9f1239', '#166534'],
    highlight: 'rgba(255, 255, 255, 0.7)',
    shadow: 'rgba(4, 24, 18, 0.5)',
  },
  {
    id: 'magma',
    name: 'Magma Kor',
    tagline: 'Lav damarlı obsidyen bloklar',
    description: 'Koyu volkanik taş dokusu üzerinde parlayan kızgın lav kenarlı bloklar.',
    price: 2400,
    palette: ['#fb923c', '#f97316', '#ef4444', '#facc15', '#f43f5e', '#ea580c', '#fbbf24'],
    darkPalette: ['#431407', '#3b0f08', '#450a0a', '#422006', '#4c0519', '#3f1207', '#451a03'],
    highlight: 'rgba(254, 240, 138, 0.65)',
    shadow: 'rgba(15, 4, 2, 0.65)',
  },
  {
    id: 'gold',
    name: 'Kraliyet Altını',
    tagline: 'Saf altın yaldızlı küpler',
    description: 'Zengin yaldızlı metalik kenarlar ve değerli taş dolgulu şampiyonluk blokları.',
    price: 3800,
    palette: [
      BLOCK_PALETTE_TOKENS[2].surface,
      BLOCK_PALETTE_TOKENS[1].surface,
      BLOCK_PALETTE_TOKENS[0].surface,
      BLOCK_PALETTE_TOKENS[3].surface,
      BLOCK_PALETTE_TOKENS[4].surface,
      BLOCK_PALETTE_TOKENS[5].surface,
      BLOCK_PALETTE_TOKENS[6].surface,
    ],
    darkPalette: [
      BLOCK_PALETTE_TOKENS[2].bottomShadow,
      BLOCK_PALETTE_TOKENS[1].bottomShadow,
      BLOCK_PALETTE_TOKENS[0].bottomShadow,
      BLOCK_PALETTE_TOKENS[3].bottomShadow,
      BLOCK_PALETTE_TOKENS[4].bottomShadow,
      BLOCK_PALETTE_TOKENS[5].bottomShadow,
      BLOCK_PALETTE_TOKENS[6].bottomShadow,
    ],
    highlight: 'rgba(255, 251, 235, 0.8)',
    shadow: 'rgba(30, 12, 0, 0.58)',
  },
  {
    id: 'galaxy',
    name: 'Kozmik Nebula',
    tagline: 'Yıldız parıltılı galaksi blokları',
    description: 'Derin uzay gradyanları ve parıldayan yıldız tozlarıyla kozmik blok seti.',
    price: 5800,
    palette: ['#818cf8', '#a78bfa', '#38bdf8', '#c4b5fd', '#fb7185', '#6366f1', '#2dd4bf'],
    darkPalette: ['#312e81', '#5b21b6', '#075985', '#4c1d95', '#9f1239', '#3730a3', '#115e59'],
    highlight: 'rgba(255, 255, 255, 0.65)',
    shadow: 'rgba(10, 4, 34, 0.6)',
  },
  {
    id: 'candy',
    name: 'Jöle Şekerleme',
    tagline: 'Çift katmanlı parlak şeker kaplama',
    description: 'Kremsi üst parlamalı ve yüksek doygunluklu tatlı jöle blok koleksiyonu.',
    price: 750,
    palette: ['#fb7185', '#38bdf8', '#fbbf24', '#4ade80', '#a78bfa', '#fb923c', '#2dd4bf'],
    darkPalette: ['#be123c', '#0369a1', '#b45309', '#15803d', '#6d28d9', '#c2410c', '#0f766e'],
    highlight: 'rgba(255, 255, 255, 0.8)',
    shadow: 'rgba(40, 8, 28, 0.45)',
  },
  {
    id: 'wood',
    name: 'Oyma Ceviz',
    tagline: 'Doğal ahşap damar dokulu küpler',
    description: 'Sıcak ceviz, meşe ve akçaağaç tonlarında ahşap oyma yüzey dokusuna sahip bloklar.',
    price: 1150,
    palette: ['#d97706', '#b45309', '#ca8a04', '#65a30d', '#c2410c', '#a16207', '#0d9488'],
    darkPalette: ['#78350f', '#451a03', '#713f12', '#365314', '#7c2d12', '#422006', '#115e59'],
    highlight: 'rgba(254, 243, 199, 0.55)',
    shadow: 'rgba(28, 12, 4, 0.52)',
  },
  {
    id: 'cyber',
    name: 'Siber Devre',
    tagline: 'Mikro devre izli koyu titanyum bloklar',
    description: 'Koyu titanyum gövde üzerinde parlayan devre yolları ve köşe bağlantı noktaları.',
    price: 1850,
    palette: ['#22d3ee', '#f43f5e', '#facc15', '#34d399', '#8b5cf6', '#fb923c', '#60a5fa'],
    darkPalette: ['#083344', '#4c0519', '#422006', '#064e3b', '#3b0764', '#431407', '#172554'],
    highlight: 'rgba(207, 250, 254, 0.72)',
    shadow: 'rgba(5, 10, 28, 0.65)',
  },
  {
    id: 'sakura',
    name: 'Porselen Çiçek',
    tagline: 'Altın varak çerçeveli kiraz porseleni',
    description: 'Pastel porselen parlaklığı ve zarif altın iç çerçeveli Uzak Doğu koleksiyonu.',
    price: 2500,
    palette: ['#f9a8d4', '#fda4af', '#fde047', '#6ee7b7', '#d8b4fe', '#93c5fd', '#5eead4'],
    darkPalette: ['#be185d', '#be123c', '#a16207', '#047857', '#7e22ce', '#1d4ed8', '#0f766e'],
    highlight: 'rgba(255, 255, 255, 0.78)',
    shadow: 'rgba(42, 12, 34, 0.45)',
  },
  {
    id: 'pearl',
    name: 'Deniz İncisi',
    tagline: 'Sedefli yanardöner okyanus taşları',
    description: 'Yumuşak sedef yansıması ve inci parlaklığı taşıyan lüks okyanus blokları.',
    price: 3300,
    palette: ['#67e8f9', '#fda4af', '#fde68a', '#86efac', '#a5b4fc', '#fdba74', '#5eead4'],
    darkPalette: ['#0e7490', '#be123c', '#b45309', '#15803d', '#4338ca', '#c2410c', '#0f766e'],
    highlight: 'rgba(255, 255, 255, 0.85)',
    shadow: 'rgba(9, 28, 48, 0.46)',
  },
  {
    id: 'amber',
    name: 'Kehribar Reçine',
    tagline: 'Güneş hüzmeli şeffaf reçine küpler',
    description: 'Derin bal kehribarı tonları ve diyagonal sıcak ışık yansımalı özel bloklar.',
    price: 4500,
    palette: ['#fbbf24', '#fb923c', '#f59e0b', '#84cc16', '#f43f5e', '#eab308', '#14b8a6'],
    darkPalette: ['#78350f', '#9a3412', '#713f12', '#3f6212', '#881337', '#854d0e', '#115e59'],
    highlight: 'rgba(254, 249, 195, 0.76)',
    shadow: 'rgba(32, 14, 4, 0.56)',
  },
  {
    id: 'obsidian',
    name: 'Kara Rün Taşı',
    tagline: 'Kadim rün oymalı efsanevi siyah taş',
    description: 'Koyu volkanik bazalt üzerinde parlayan büyülü rün çizgileri ve parlak kenarlar.',
    price: 7200,
    palette: ['#a78bfa', '#38bdf8', '#facc15', '#34d399', '#fb7185', '#fb923c', '#818cf8'],
    darkPalette: ['#1e1038', '#082644', '#2e1c04', '#062c22', '#38091a', '#321205', '#171a42'],
    highlight: 'rgba(221, 214, 254, 0.72)',
    shadow: 'rgba(6, 6, 18, 0.72)',
  },
  {
    id: 'starlight',
    name: 'Yıldız Safiri',
    tagline: 'Özel Celestial Arp sesli 3D yıldız blokları',
    description: 'Altın yıldız işlemeli safir taşlar ve yerleştirirken çınlayan özel göksel arp sesi.',
    price: 3400,
    palette: ['#3b82f6', '#facc15', '#38bdf8', '#6366f1', '#2dd4bf', '#fb923c', '#f43f5e'],
    darkPalette: ['#1e3a8a', '#92400e', '#0369a1', '#312e81', '#0f766e', '#9a3412', '#9f1239'],
    highlight: 'rgba(254, 240, 138, 0.85)',
    shadow: 'rgba(9, 16, 42, 0.65)',
  },
  {
    id: 'titanium',
    name: 'Fırtına Çeliği',
    tagline: 'Özel Örs Çınlaması sesli 3D dövme çelik',
    description: 'Altın perçinli fırçalanmış 3D çelik bloklar ve her hamlede metalik örs tınısı.',
    price: 3900,
    palette: ['#64748b', '#34d399', '#fb923c', '#38bdf8', '#eab308', '#ef4444', '#22d3ee'],
    darkPalette: ['#1e293b', '#065f46', '#9a3412', '#0c4a6e', '#854d0e', '#7f1d1d', '#155e75'],
    highlight: 'rgba(241, 245, 249, 0.82)',
    shadow: 'rgba(9, 16, 42, 0.68)',
  },
  {
    id: 'ruby',
    name: 'Kraliyet Yakutu',
    tagline: 'Kesme yakut parıltısı ve berrak mücevher tınısı',
    description: 'Zengin yakut, altın ve safir kesimli mücevher blokları ile özel yakut çınlaması.',
    price: 2200,
    palette: ['#f43f5e', '#fbbf24', '#38bdf8', '#fb7185', '#34d399', '#fb923c', '#2dd4bf'],
    darkPalette: ['#881337', '#92400e', '#075985', '#9f1239', '#065f46', '#9a3412', '#115e59'],
    highlight: 'rgba(255, 228, 230, 0.86)',
    shadow: 'rgba(24, 6, 16, 0.68)',
  },
  {
    id: 'froststeel',
    name: 'Buz Çeliği',
    tagline: 'Buzul metalik parlaklık ve keskin kristal tını',
    description: 'Fırçalanmış buzul çeliği yüzeyler, gümüş ışık kenarları ve tok kristal yerleşim sesi.',
    price: 3100,
    palette: ['#38bdf8', '#94a3b8', '#22d3ee', '#60a5fa', '#34d399', '#fbbf24', '#fb7185'],
    darkPalette: ['#0c4a6e', '#334155', '#155e75', '#1e3a8a', '#065f46', '#92400e', '#9f1239'],
    highlight: 'rgba(224, 242, 254, 0.9)',
    shadow: 'rgba(8, 18, 42, 0.68)',
  },
  {
    id: 'dragonscale',
    name: 'Ejderha Pulu',
    tagline: 'Altın-zümrüt prestij zırhı ve güçlü kalkan tınısı',
    description: 'Efsanevi ejderha pulu dokulu zümrüt, kor altın ve yakut blok seti.',
    price: 4800,
    palette: ['#10b981', '#eab308', '#ef4444', '#0ea5e9', '#f97316', '#14b8a6', '#facc15'],
    darkPalette: ['#064e3b', '#854d0e', '#7f1d1d', '#0c4a6e', '#9a3412', '#115e59', '#713f12'],
    highlight: 'rgba(254, 249, 195, 0.88)',
    shadow: 'rgba(9, 16, 42, 0.74)',
  },
];

const LEGACY_THEME_MAP: Record<string, string> = {
  midnight: 'classic-arena',
  neon: 'volcanic-core',
  zen: 'crafted-wood',
  pastel: 'glacier-peak',
  royal: 'ocean-reef',
};

const CURATED_THEME_SET = new Set<string>(CURATED_THEME_IDS);
const RESERVE_THEME_SET = new Set<string>(RESERVE_PAINTED_THEME_IDS);
const RETIRED_THEME_SET = new Set<string>(RETIRED_SVG_THEME_IDS);

export function isCuratedThemeId(id: string): id is CuratedThemeId {
  return CURATED_THEME_SET.has(id);
}

export function isReservePaintedThemeId(id: string): id is ReservePaintedThemeId {
  return RESERVE_THEME_SET.has(id);
}

export function isRetiredThemeId(id: string): id is RetiredSvgThemeId {
  return RETIRED_THEME_SET.has(id);
}

/**
 * Returns the 8 signature painted .jpg showcase themes in curated order (GATE 1: 3B).
 */
export function getCuratedThemes(): GameTheme[] {
  return CURATED_THEME_IDS.map((id) => GAME_THEMES.find((t) => t.id === id)).filter(
    (t): t is GameTheme => Boolean(t)
  );
}

/**
 * Returns the 3 seasonal reserve painted .jpg themes.
 */
export function getReservePaintedThemes(): GameTheme[] {
  return RESERVE_PAINTED_THEME_IDS.map((id) => GAME_THEMES.find((t) => t.id === id)).filter(
    (t): t is GameTheme => Boolean(t)
  );
}

/**
 * Returns curated showcase themes, optionally including seasonal reserve painted themes.
 */
export function getShowcaseThemes(includeReserve = false): GameTheme[] {
  if (!includeReserve) return getCuratedThemes();
  const premiumFx = PREMIUM_FX_THEME_IDS.map((id) => GAME_THEMES.find((t) => t.id === id)).filter(
    (t): t is GameTheme => Boolean(t)
  );
  return [...premiumFx, ...getCuratedThemes(), ...getReservePaintedThemes()];
}

export function normalizeThemeId(id: string): string {
  const legacyResolved = LEGACY_THEME_MAP[id] ?? id;
  const curatedResolved = resolveCuratedThemeId(legacyResolved);
  if (GAME_THEMES.some((t) => t.id === curatedResolved)) return curatedResolved;
  return GAME_THEMES[0].id;
}

export function getThemeById(id: string): GameTheme {
  const normalized = normalizeThemeId(id);
  return GAME_THEMES.find((t) => t.id === normalized) ?? GAME_THEMES[0];
}

export function getBlockSkinById(id: string): BlockSkin {
  return BLOCK_SKINS.find((s) => s.id === id) ?? BLOCK_SKINS[0];
}

export function getThemeThumbnailUrl(theme: GameTheme): string {
  return theme.thumbnailUrl ?? theme.imageUrl;
}

const decodedImageCache = new Map<string, Promise<void>>();

/**
 * Loads and decodes a theme image off the main paint path via `img.decode()`.
 * Deduplicates concurrent/repeated requests and never rejects.
 */
export function preloadThemeImage(url: string): Promise<void> {
  if (!url || typeof window === 'undefined' || typeof Image === 'undefined') {
    return Promise.resolve();
  }
  const existing = decodedImageCache.get(url);
  if (existing) return existing;

  const promise = new Promise<void>((resolve) => {
    const img = new Image();
    img.decoding = 'async';
    img.src = url;
    if (typeof img.decode === 'function') {
      img.decode().then(resolve, resolve);
    } else {
      img.onload = () => resolve();
      img.onerror = () => resolve();
    }
  });

  decodedImageCache.set(url, promise);
  return promise;
}

/**
 * Immediately loads and decodes the active theme's full background image
 * so it is ready for the first frame.
 */
export function preloadActiveTheme(themeId: string): Promise<void> {
  const theme = getThemeById(themeId);
  return preloadThemeImage(theme.imageUrl);
}

/**
 * Sequentially pre-decodes showcase theme thumbnails during browser idle time
 * to keep shop transitions smooth without contending with initial startup.
 */
export function prewarmShowcaseThemesIdle(activeThemeId?: string, includeReserve = false): void {
  if (typeof window === 'undefined') return;
  const activeId = activeThemeId ? normalizeThemeId(activeThemeId) : undefined;
  const queue = getShowcaseThemes(includeReserve)
    .filter((t) => t.id !== activeId)
    .map((t) => getThemeThumbnailUrl(t));

  const scheduleIdle = (cb: () => void) => {
    const win = window as Window & {
      requestIdleCallback?: (fn: () => void, opts?: { timeout: number }) => number;
    };
    if (typeof win.requestIdleCallback === 'function') {
      win.requestIdleCallback(cb, { timeout: 1500 });
    } else {
      window.setTimeout(cb, 250);
    }
  };

  const step = () => {
    const nextUrl = queue.shift();
    if (!nextUrl) return;
    void preloadThemeImage(nextUrl).then(() => {
      if (queue.length > 0) scheduleIdle(step);
    });
  };

  if (queue.length > 0) {
    scheduleIdle(step);
  }
}
