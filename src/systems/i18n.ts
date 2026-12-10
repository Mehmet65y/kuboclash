import { ar, ja, ko, ru, zh } from './locales/global';
import { de, es, fr, pt } from './locales/eu';
import { en } from './locales/en';
import { tr } from './locales/tr';
import {
  AppLanguage,
  LanguageOption,
  SUPPORTED_LANGUAGES,
  TranslationDict,
  TranslationKey,
} from './locales/types';

export type { AppLanguage, LanguageOption, TranslationDict, TranslationKey };
export { SUPPORTED_LANGUAGES };

export const DEFAULT_LANGUAGE: AppLanguage = 'en';
const LANG_STORAGE_KEY = 'kuboclash_lang_v1';

export const LOCALE_DICTIONARIES: Record<AppLanguage, TranslationDict> = {
  en,
  tr,
  de,
  fr,
  es,
  pt,
  ru,
  ar,
  ja,
  ko,
  zh,
};

function normalizeLangTag(tag: string): AppLanguage | null {
  const base = tag.trim().toLowerCase().split(/[-_]/)[0];
  if (base && base in LOCALE_DICTIONARIES) {
    return base as AppLanguage;
  }
  return null;
}

export function detectDeviceLanguage(): AppLanguage {
  if (typeof navigator === 'undefined') return DEFAULT_LANGUAGE;
  const candidates = Array.isArray(navigator.languages) && navigator.languages.length > 0
    ? navigator.languages
    : navigator.language
      ? [navigator.language]
      : [];
  for (const tag of candidates) {
    const matched = normalizeLangTag(tag);
    if (matched) return matched;
  }
  return DEFAULT_LANGUAGE;
}

export function loadLanguage(): AppLanguage {
  if (typeof window !== 'undefined' && typeof window.localStorage !== 'undefined') {
    try {
      const saved = window.localStorage.getItem(LANG_STORAGE_KEY);
      if (saved && saved in LOCALE_DICTIONARIES) {
        return saved as AppLanguage;
      }
    } catch {
      // Ignore storage errors
    }
  }
  return detectDeviceLanguage();
}

export function saveLanguage(lang: AppLanguage): void {
  if (typeof window !== 'undefined' && typeof window.localStorage !== 'undefined') {
    try {
      window.localStorage.setItem(LANG_STORAGE_KEY, lang);
    } catch {
      // Ignore storage errors
    }
  }
  applyLanguageDocumentAttrs(lang);
}

export function isRtlLanguage(lang: AppLanguage): boolean {
  return lang === 'ar';
}

export function applyLanguageDocumentAttrs(lang: AppLanguage): void {
  if (typeof document === 'undefined') return;
  document.documentElement.lang = lang;
  document.documentElement.dir = isRtlLanguage(lang) ? 'rtl' : 'ltr';
}

const warnedMissingKeys = new Set<string>();

export function t(
  lang: AppLanguage,
  key: TranslationKey,
  ...args: Array<string | number>
): string {
  const dict = LOCALE_DICTIONARIES[lang] ?? LOCALE_DICTIONARIES[DEFAULT_LANGUAGE];
  let template = dict?.[key];

  if (template === undefined) {
    const dev = Boolean((import.meta as unknown as { env?: { DEV?: boolean } }).env?.DEV);
    const warnKey = `${lang}:${key}`;
    if (dev && !warnedMissingKeys.has(warnKey)) {
      warnedMissingKeys.add(warnKey);
      console.warn(`[i18n] Missing translation key "${key}" for "${lang}", falling back to "${DEFAULT_LANGUAGE}".`);
    }
    template = LOCALE_DICTIONARIES[DEFAULT_LANGUAGE][key] ?? key;
  }

  if (args.length === 0) return template;
  return template.replace(/\{(\d+)\}/g, (match, indexStr) => {
    const idx = Number(indexStr);
    return idx >= 0 && idx < args.length ? String(args[idx]) : match;
  });
}

export function formatNumber(lang: AppLanguage, value: number): string {
  try {
    return new Intl.NumberFormat(lang).format(value);
  } catch {
    return String(value);
  }
}

export function tPlural(
  lang: AppLanguage,
  oneKey: TranslationKey,
  otherKey: TranslationKey,
  count: number
): string {
  let category: Intl.LDMLPluralRule = count === 1 ? 'one' : 'other';
  try {
    category = new Intl.PluralRules(lang).select(count);
  } catch {
    category = count === 1 ? 'one' : 'other';
  }
  const key = category === 'one' ? oneKey : otherKey;
  return t(lang, key, formatNumber(lang, count));
}
