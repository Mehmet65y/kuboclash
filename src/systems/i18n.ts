export type AppLanguage =
  | 'tr'
  | 'en'
  | 'es'
  | 'pt'
  | 'de'
  | 'fr'
  | 'ru'
  | 'ar'
  | 'ja'
  | 'ko'
  | 'zh';

export interface LanguageOption {
  code: AppLanguage;
  label: string;
  nativeName: string;
  shortCode: string;
}

export const SUPPORTED_LANGUAGES: readonly LanguageOption[] = [
  { code: 'tr', label: 'Turkish', nativeName: 'Türkçe', shortCode: 'TR' },
  { code: 'en', label: 'English', nativeName: 'English', shortCode: 'EN' },
  { code: 'es', label: 'Spanish', nativeName: 'Español', shortCode: 'ES' },
  { code: 'pt', label: 'Portuguese', nativeName: 'Português', shortCode: 'PT' },
  { code: 'de', label: 'German', nativeName: 'Deutsch', shortCode: 'DE' },
  { code: 'fr', label: 'French', nativeName: 'Français', shortCode: 'FR' },
  { code: 'ru', label: 'Russian', nativeName: 'Русский', shortCode: 'RU' },
  { code: 'ar', label: 'Arabic', nativeName: 'العربية', shortCode: 'AR' },
  { code: 'ja', label: 'Japanese', nativeName: '日本語', shortCode: 'JA' },
  { code: 'ko', label: 'Korean', nativeName: '한국어', shortCode: 'KO' },
  { code: 'zh', label: 'Chinese', nativeName: '中文', shortCode: 'ZH' },
];

export type TranslationKey =
  | 'settingsTitle'
  | 'audioSection'
  | 'musicLabel'
  | 'musicDesc'
  | 'sfxLabel'
  | 'sfxDesc'
  | 'hapticsLabel'
  | 'hapticsDesc'
  | 'languageLabel'
  | 'languageDesc'
  | 'privacyPolicy'
  | 'playerId'
  | 'copied'
  | 'close'
  | 'on'
  | 'off'
  | 'navHome'
  | 'nav1v1'
  | 'navLeaderboard'
  | 'navShop'
  | 'classicPlay'
  | 'themes';

type TranslationDict = Record<TranslationKey, string>;

const TRANSLATIONS: Record<AppLanguage, TranslationDict> = {
  tr: {
    settingsTitle: 'Ayarlar',
    audioSection: 'Ses ve Titreşim',
    musicLabel: 'Arka Plan Müziği',
    musicDesc: 'Menü ve oyun içi müzik',
    sfxLabel: 'Ses Efektleri',
    sfxDesc: 'Blok yerleştirme ve kombo sesleri',
    hapticsDesc: 'Hamlelerde dokunsal titreşim',
    hapticsLabel: 'Titreşim',
    languageLabel: 'Oyun Dili',
    languageDesc: 'Arayüz dilini anında değiştir',
    privacyPolicy: 'Gizlilik Politikası',
    playerId: 'Oyuncu ID',
    copied: 'Kopyalandı',
    close: 'Kapat',
    on: 'Açık',
    off: 'Kapalı',
    navHome: 'Ana Menü',
    nav1v1: '1v1',
    navLeaderboard: 'Sıralama',
    navShop: 'Mağaza',
    classicPlay: 'KLASİK OYNA',
    themes: 'Temalar',
  },
  en: {
    settingsTitle: 'Settings',
    audioSection: 'Audio & Haptics',
    musicLabel: 'Background Music',
    musicDesc: 'Menu and in-game music',
    sfxLabel: 'Sound Effects',
    sfxDesc: 'Block placement and combo SFX',
    hapticsLabel: 'Haptics',
    hapticsDesc: 'Tactile vibration on moves',
    languageLabel: 'Language',
    languageDesc: 'Switch interface language',
    privacyPolicy: 'Privacy Policy',
    playerId: 'Player ID',
    copied: 'Copied',
    close: 'Close',
    on: 'On',
    off: 'Off',
    navHome: 'Home',
    nav1v1: '1v1',
    navLeaderboard: 'Ranks',
    navShop: 'Shop',
    classicPlay: 'CLASSIC PLAY',
    themes: 'Themes',
  },
  es: {
    settingsTitle: 'Ajustes',
    audioSection: 'Audio y Vibración',
    musicLabel: 'Música de Fondo',
    musicDesc: 'Música del menú y partida',
    sfxLabel: 'Efectos de Sonido',
    sfxDesc: 'Sonidos de bloques y combos',
    hapticsLabel: 'Vibración',
    hapticsDesc: 'Vibración táctil al jugar',
    languageLabel: 'Idioma',
    languageDesc: 'Cambiar idioma de la interfaz',
    privacyPolicy: 'Política de Privacidad',
    playerId: 'ID de Jugador',
    copied: 'Copiado',
    close: 'Cerrar',
    on: 'Sí',
    off: 'No',
    navHome: 'Inicio',
    nav1v1: '1v1',
    navLeaderboard: 'Ranking',
    navShop: 'Tienda',
    classicPlay: 'JUGAR CLÁSICO',
    themes: 'Temas',
  },
  pt: {
    settingsTitle: 'Configurações',
    audioSection: 'Áudio e Vibração',
    musicLabel: 'Música de Fundo',
    musicDesc: 'Música do menu e do jogo',
    sfxLabel: 'Efeitos Sonoros',
    sfxDesc: 'Sons de blocos e combos',
    hapticsLabel: 'Vibração',
    hapticsDesc: 'Resposta tátil nas jogadas',
    languageLabel: 'Idioma',
    languageDesc: 'Alterar idioma do jogo',
    privacyPolicy: 'Privacidade',
    playerId: 'ID do Jogador',
    copied: 'Copiado',
    close: 'Fechar',
    on: 'Lig',
    off: 'Desl',
    navHome: 'Início',
    nav1v1: '1v1',
    navLeaderboard: 'Ranking',
    navShop: 'Loja',
    classicPlay: 'JOGAR CLÁSSICO',
    themes: 'Temas',
  },
  de: {
    settingsTitle: 'Einstellungen',
    audioSection: 'Audio & Haptik',
    musicLabel: 'Hintergrundmusik',
    musicDesc: 'Menü- und Spielmusik',
    sfxLabel: 'Soundeffekte',
    sfxDesc: 'Block- und Kombo-Sounds',
    hapticsLabel: 'Vibration',
    hapticsDesc: 'Haptisches Feedback bei Zügen',
    languageLabel: 'Sprache',
    languageDesc: 'Spielsprache sofort ändern',
    privacyPolicy: 'Datenschutz',
    playerId: 'Spieler-ID',
    copied: 'Kopiert',
    close: 'Schließen',
    on: 'An',
    off: 'Aus',
    navHome: 'Menü',
    nav1v1: '1v1',
    navLeaderboard: 'Rangliste',
    navShop: 'Shop',
    classicPlay: 'KLASSISCH SPIELEN',
    themes: 'Themen',
  },
  fr: {
    settingsTitle: 'Paramètres',
    audioSection: 'Audio et Vibrations',
    musicLabel: 'Musique de Fond',
    musicDesc: 'Musique du menu et en jeu',
    sfxLabel: 'Effets Sonores',
    sfxDesc: 'Sons des blocs et combos',
    hapticsLabel: 'Vibrations',
    hapticsDesc: 'Retour haptique en jeu',
    languageLabel: 'Langue',
    languageDesc: 'Changer la langue du jeu',
    privacyPolicy: 'Confidentialité',
    playerId: 'ID Joueur',
    copied: 'Copié',
    close: 'Fermer',
    on: 'Oui',
    off: 'Non',
    navHome: 'Accueil',
    nav1v1: '1v1',
    navLeaderboard: 'Classement',
    navShop: 'Boutique',
    classicPlay: 'JOUER CLASSIQUE',
    themes: 'Thèmes',
  },
  ru: {
    settingsTitle: 'Настройки',
    audioSection: 'Звук и Вибрация',
    musicLabel: 'Фоновая музыка',
    musicDesc: 'Музыка в меню и игре',
    sfxLabel: 'Звуковые эффекты',
    sfxDesc: 'Звуки блоков и комбо',
    hapticsLabel: 'Вибрация',
    hapticsDesc: 'Тактильный отклик при ходе',
    languageLabel: 'Язык',
    languageDesc: 'Сменить язык интерфейса',
    privacyPolicy: 'Конфиденциальность',
    playerId: 'ID игрока',
    copied: 'Скопировано',
    close: 'Закрыть',
    on: 'Вкл',
    off: 'Выкл',
    navHome: 'Меню',
    nav1v1: '1v1',
    navLeaderboard: 'Рейтинг',
    navShop: 'Магазин',
    classicPlay: 'КЛАССИКА',
    themes: 'Темы',
  },
  ar: {
    settingsTitle: 'الإعدادات',
    audioSection: 'الصوت والاهتزاز',
    musicLabel: 'الموسيقى',
    musicDesc: 'موسيقى القائمة واللعب',
    sfxLabel: 'المؤثرات الصوتية',
    sfxDesc: 'أصوات المكعبات والكومبو',
    hapticsLabel: 'الاهتزاز',
    hapticsDesc: 'اهتزاز عند تحريك القطع',
    languageLabel: 'اللغة',
    languageDesc: 'تغيير لغة اللعبة فوراً',
    privacyPolicy: 'سياسة الخصوصية',
    playerId: 'معرف اللاعب',
    copied: 'تم النسخ',
    close: 'إغلاق',
    on: 'تشغيل',
    off: 'إيقاف',
    navHome: 'الرئيسية',
    nav1v1: '1 ضد 1',
    navLeaderboard: 'الترتيب',
    navShop: 'المتجر',
    classicPlay: 'لعب كلاسيكي',
    themes: 'السمات',
  },
  ja: {
    settingsTitle: '設定',
    audioSection: 'サウンド・振動',
    musicLabel: 'BGM',
    musicDesc: 'メニューとゲーム内の音楽',
    sfxLabel: '効果音',
    sfxDesc: 'ブロック配置やコンボ音',
    hapticsLabel: 'バイブレーション',
    hapticsDesc: '操作時の触覚フィードバック',
    languageLabel: '言語',
    languageDesc: '表示言語を切り替える',
    privacyPolicy: 'プライバシーポリシー',
    playerId: 'プレイヤーID',
    copied: 'コピー済み',
    close: '閉じる',
    on: 'オン',
    off: 'オフ',
    navHome: 'ホーム',
    nav1v1: '1v1',
    navLeaderboard: 'ランキング',
    navShop: 'ショップ',
    classicPlay: 'クラシック',
    themes: 'テーマ',
  },
  ko: {
    settingsTitle: '설정',
    audioSection: '사운드 및 진동',
    musicLabel: '배경 음악',
    musicDesc: '메뉴 및 게임 음악',
    sfxLabel: '효과음',
    sfxDesc: '블록 배치 및 콤보 사운드',
    hapticsLabel: '진동',
    hapticsDesc: '플레이 시 햅틱 진동',
    languageLabel: '언어',
    languageDesc: '게임 언어를 즉시 변경',
    privacyPolicy: '개인정보 처리방침',
    playerId: '플레이어 ID',
    copied: '복사됨',
    close: '닫기',
    on: '켜짐',
    off: '꺼짐',
    navHome: '홈',
    nav1v1: '1v1',
    navLeaderboard: '순위',
    navShop: '상점',
    classicPlay: '클래식 플레이',
    themes: '테마',
  },
  zh: {
    settingsTitle: '设置',
    audioSection: '声音与震动',
    musicLabel: '背景音乐',
    musicDesc: '菜单与游戏内音乐',
    sfxLabel: '音效',
    sfxDesc: '方块放置与连击音效',
    hapticsLabel: '震动反馈',
    hapticsDesc: '操作时的触觉震动',
    languageLabel: '语言',
    languageDesc: '立即切换界面语言',
    privacyPolicy: '隐私政策',
    playerId: '玩家 ID',
    copied: '已复制',
    close: '关闭',
    on: '开启',
    off: '关闭',
    navHome: '主页',
    nav1v1: '1v1',
    navLeaderboard: '排行榜',
    navShop: '商店',
    classicPlay: '经典模式',
    themes: '主题',
  },
};

const LANG_STORAGE_KEY = 'kuboclash_lang_v1';

export function loadLanguage(): AppLanguage {
  if (typeof window === 'undefined' || typeof window.localStorage === 'undefined') {
    return 'tr';
  }
  try {
    const saved = window.localStorage.getItem(LANG_STORAGE_KEY) as AppLanguage | null;
    if (saved && saved in TRANSLATIONS) {
      return saved;
    }
  } catch {
    // Ignore storage errors
  }
  return 'tr';
}

export function saveLanguage(lang: AppLanguage): void {
  if (typeof window === 'undefined' || typeof window.localStorage === 'undefined') return;
  try {
    window.localStorage.setItem(LANG_STORAGE_KEY, lang);
  } catch {
    // Ignore storage errors
  }
}

export function t(lang: AppLanguage, key: TranslationKey): string {
  return TRANSLATIONS[lang]?.[key] ?? TRANSLATIONS.tr[key];
}
