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
  settings_tab_audio: string;
  settings_tab_language: string;
  settings_tab_account: string;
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
  shop_title_bundles: string;
  shop_title_themes: string;
  shop_title_skins: string;
  shop_title_abilities: string;
  shop_sub_themes: string;
  shop_sub_skins: string;
  shop_sub_abilities: string;
  shop_filter_all: string;
  shop_filter_collections: string;
  shop_filter_trophies: string;
  shop_filter_owned: string;
  shop_filter_locked: string;
  shop_first_gift_title: string;
  shop_daily_deal: string;
  shop_savings: string;
  shop_google_play_safe: string;
  shop_preview_store: string;
  shop_restore_hint: string;
  shop_restore_btn: string;
  shop_weekly_first: string;
  shop_stock_label: string;
  shop_buy_one: string;
  shop_free_ad_badge: string;
  shop_free_ad_title: string;
  shop_free_ad_sub: string;
  shop_tomorrow: string;
  shop_preview_try: string;
  shop_preview: string;
  shop_equipped: string;
  shop_owned_select: string;
  shop_active_badge: string;
  vs_arena_title: string;
  vs_same_deck: string;
  vs_rank_road: string;
  vs_target_score_title: string;
  vs_higher_mult: string;
  vs_mmr_range: string;
  vs_mmr_balanced: string;
  vs_mmr_equal: string;
  vs_mmr_wide: string;
  vs_mmr_hard: string;
  vs_victory: string;
  vs_consolation: string;
  vs_points_unit: string;
  vs_join_btn: string;
  vs_tab_matchmaking: string;
  vs_tab_rooms: string;
  vs_tab_create: string;
  vs_find_match: string;
  leaderboard_title: string;
  lb_tab_weekly: string;
  lb_tab_global: string;
  lb_tab_vs: string;
  lb_tab_clubs: string;
  lb_club_title: string;
  lb_club_sub: string;
  lb_claim_reward: string;

  // Plural & Dynamic messages
  reward_trophies_one: string;
  reward_trophies_other: string;
  reward_points_gained: string;

  // FTUE Onboarding Coach
  ftue_step1_drag: string;
  ftue_step2_clear: string;
  ftue_skip: string;
  ftue_done: string;
}

export type TranslationKey = keyof TranslationDict;
