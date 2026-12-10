export type AppLanguage =
  | 'en'
  | 'tr'
  | 'de'
  | 'fr'
  | 'es'
  | 'pt'
  | 'ru'
  | 'ar'
  | 'ja'
  | 'ko'
  | 'zh';

export interface LanguageOption {
  code: AppLanguage;
  nativeName: string;
  rtl?: boolean;
}

/**
 * Languages shown strictly in their own native script (no country flags).
 */
export const SUPPORTED_LANGUAGES: readonly LanguageOption[] = [
  { code: 'en', nativeName: 'English' },
  { code: 'tr', nativeName: 'Türkçe' },
  { code: 'de', nativeName: 'Deutsch' },
  { code: 'fr', nativeName: 'Français' },
  { code: 'es', nativeName: 'Español' },
  { code: 'pt', nativeName: 'Português (BR)' },
  { code: 'ru', nativeName: 'Русский' },
  { code: 'ar', nativeName: 'العربية', rtl: true },
  { code: 'ja', nativeName: '日本語' },
  { code: 'ko', nativeName: '한국어' },
  { code: 'zh', nativeName: '中文' },
];

export interface TranslationDict {
  // Settings modal
  settings_title: string;
  settings_audio_section: string;
  settings_music: string;
  settings_music_desc: string;
  settings_sfx: string;
  settings_sfx_desc: string;
  settings_volume: string;
  settings_haptics: string;
  settings_haptics_desc: string;
  settings_graphics: string;
  settings_graphics_desc: string;
  settings_graphics_high: string;
  settings_graphics_eco: string;
  settings_language: string;
  settings_language_desc: string;
  settings_privacy_section: string;
  settings_privacy_policy: string;
  settings_ad_preferences: string;
  settings_ad_preferences_unavailable: string;
  settings_rate_game: string;
  settings_support: string;
  settings_support_copied: string;
  settings_player_id: string;
  settings_copied: string;
  settings_version: string;
  settings_reset_progress: string;
  settings_reset_title: string;
  settings_reset_confirm_msg: string;
  settings_reset_confirm_btn: string;
  settings_reset_done: string;
  common_cancel: string;
  common_close: string;
  common_on: string;
  common_off: string;
  common_continue: string;
  common_exit: string;
  common_back: string;

  // Navigation & Top Bar
  nav_home: string;
  nav_vs: string;
  nav_leaderboard: string;
  nav_shop: string;

  // Home Screen
  home_classic_play: string;
  home_themes: string;
  home_best: string;
  home_weekly: string;
  home_adventure: string;
  home_club: string;
  home_club_action: string;
  home_piggy_bank: string;
  home_sprint_tag: string;
  home_sprint_title: string;
  home_free_tag: string;
  home_lucky_wheel: string;
  home_daily: string;
  home_pass: string;

  // In-Game HUD & Pause
  hud_score: string;
  hud_record: string;
  hud_pause: string;
  hud_settings: string;
  pause_title: string;
  pause_current_score: string;
  pause_level_label: string;
  pause_lines_progress: string;
  pause_resume: string;
  pause_restart: string;
  pause_main_menu: string;
  ability_rotate: string;
  ability_hold: string;
  ability_reroll: string;
  ability_bomb: string;
  duel_leave_title: string;
  duel_leave_msg: string;
  exit_confirm_msg: string;

  // Shop & Lobby & Leaderboard
  shop_title: string;
  shop_subtitle: string;
  shop_tab_bundles: string;
  shop_tab_themes: string;
  shop_tab_skins: string;
  shop_tab_abilities: string;
  shop_view_contents: string;
  shop_owned_badge: string;
  shop_preview_try: string;
  shop_preview: string;
  shop_equipped: string;
  shop_owned_select: string;
  shop_active_badge: string;
  vs_arena_title: string;
  vs_tab_matchmaking: string;
  vs_tab_rooms: string;
  vs_tab_create: string;
  vs_find_match: string;
  leaderboard_title: string;

  // Plural & Dynamic messages
  reward_trophies_one: string;
  reward_trophies_other: string;
  reward_points_gained: string;
}

export type TranslationKey = keyof TranslationDict;
