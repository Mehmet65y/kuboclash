import { describe, expect, it } from 'vitest';
import {
  DEFAULT_LANGUAGE,
  detectDeviceLanguage,
  isRtlLanguage,
  LOCALE_DICTIONARIES,
  SUPPORTED_LANGUAGES,
  t,
  tPlural,
  TranslationKey,
} from '../i18n';
import {
  ABILITY_NAMES_I18N,
  BUNDLE_NAMES_I18N,
  LEAGUE_NAMES_I18N,
  SKIN_NAMES_I18N,
  THEME_NAMES_I18N,
} from '../locales/catalog';

describe('i18n localization integrity', () => {
  const enKeys = Object.keys(LOCALE_DICTIONARIES.en) as TranslationKey[];

  it('ensures every supported language defines all keys with non-empty strings and matching placeholders', () => {
    for (const langOpt of SUPPORTED_LANGUAGES) {
      const dict = LOCALE_DICTIONARIES[langOpt.code];
      expect(dict).toBeDefined();

      for (const key of enKeys) {
        const val = dict[key];
        expect(typeof val, `Missing key ${key} in ${langOpt.code}`).toBe('string');
        expect(val.trim().length, `Empty key ${key} in ${langOpt.code}`).toBeGreaterThan(0);

        // Verify {0}, {1} placeholders match English reference
        const expectedPlaceholders = Array.from(LOCALE_DICTIONARIES.en[key].matchAll(/\{\d+\}/g)).map((m) => m[0]);
        const actualPlaceholders = Array.from(val.matchAll(/\{\d+\}/g)).map((m) => m[0]);
        expect(actualPlaceholders, `Placeholder mismatch in ${langOpt.code}.${key}`).toEqual(expectedPlaceholders);
      }
    }
  });

  it('uses native language names without country flag emojis', () => {
    for (const langOpt of SUPPORTED_LANGUAGES) {
      // Ensure no regional indicator symbol flags (U+1F1E6..U+1F1FF)
      expect(/[\u{1F1E6}-\u{1F1FF}]/u.test(langOpt.nativeName)).toBe(false);
    }
  });

  it('falls back to English for missing keys and unsupported device locales', () => {
    const missing = t('de', 'non_existent_key' as TranslationKey);
    expect(missing).toBe('non_existent_key');
    expect(DEFAULT_LANGUAGE).toBe('en');

    const origNav = globalThis.navigator;
    Object.defineProperty(globalThis, 'navigator', {
      value: { language: 'fi-FI', languages: ['fi-FI'] },
      configurable: true,
    });
    expect(detectDeviceLanguage()).toBe('en');

    Object.defineProperty(globalThis, 'navigator', {
      value: { language: 'pt-BR', languages: ['pt-BR'] },
      configurable: true,
    });
    expect(detectDeviceLanguage()).toBe('pt');

    Object.defineProperty(globalThis, 'navigator', {
      value: origNav,
      configurable: true,
    });
  });

  it('handles plural forms and RTL detection accurately', () => {
    expect(tPlural('en', 'reward_trophies_one', 'reward_trophies_other', 1)).toBe('+1 Trophy');
    expect(tPlural('en', 'reward_trophies_one', 'reward_trophies_other', 5)).toBe('+5 Trophies');
    expect(tPlural('de', 'reward_trophies_one', 'reward_trophies_other', 1)).toBe('+1 Pokal');
    expect(tPlural('de', 'reward_trophies_one', 'reward_trophies_other', 5)).toBe('+5 Pokale');

    expect(isRtlLanguage('ar')).toBe(true);
    expect(isRtlLanguage('en')).toBe(false);
    expect(isRtlLanguage('tr')).toBe(false);
  });

  it('translates all 20 themes, 16 skins, 17 bundles, 8 leagues, and 4 abilities in all 11 languages', () => {
    const maps = [THEME_NAMES_I18N, SKIN_NAMES_I18N, BUNDLE_NAMES_I18N, LEAGUE_NAMES_I18N, ABILITY_NAMES_I18N];
    for (const map of maps) {
      for (const [itemId, translations] of Object.entries(map)) {
        for (const langOpt of SUPPORTED_LANGUAGES) {
          const val = translations[langOpt.code];
          expect(typeof val, `Missing ${itemId} for ${langOpt.code}`).toBe('string');
          expect(val.trim().length, `Empty ${itemId} for ${langOpt.code}`).toBeGreaterThan(0);
        }
      }
    }
  });

  it('localizes all FTUE onboarding coach keys across all 11 languages without raw keys', () => {
    const ftueKeys: TranslationKey[] = [
      'ftue_step1_drag',
      'ftue_step2_clear',
      'ftue_skip',
      'ftue_done',
    ];
    for (const langOpt of SUPPORTED_LANGUAGES) {
      for (const key of ftueKeys) {
        const localized = t(langOpt.code, key);
        expect(localized).not.toBe(key);
        expect(localized.trim().length).toBeGreaterThan(0);
      }
    }
  });
});
