export type GraphicsQuality = 'high' | 'eco';

export const APP_VERSION = '1.0.0';
export const SUPPORT_EMAIL = 'support@kuboclash.com';
const GRAPHICS_STORAGE_KEY = 'kuboclash_graphics_quality_v1';

export function loadGraphicsQuality(): GraphicsQuality {
  if (typeof window === 'undefined' || typeof window.localStorage === 'undefined') {
    return 'high';
  }
  try {
    const raw = window.localStorage.getItem(GRAPHICS_STORAGE_KEY);
    return raw === 'eco' ? 'eco' : 'high';
  } catch {
    return 'high';
  }
}

export function saveGraphicsQuality(quality: GraphicsQuality): void {
  if (typeof window !== 'undefined' && typeof window.localStorage !== 'undefined') {
    try {
      window.localStorage.setItem(GRAPHICS_STORAGE_KEY, quality);
    } catch {
      // Ignore storage errors
    }
  }
  applyGraphicsQuality(quality);
}

export function applyGraphicsQuality(quality: GraphicsQuality): void {
  if (typeof document === 'undefined') return;
  document.documentElement.dataset.graphics = quality;
}

export function clearAllSavedProgress(): void {
  if (typeof window === 'undefined' || typeof window.localStorage === 'undefined') return;
  try {
    const preserveLang = window.localStorage.getItem('kuboclash_lang_v1');
    const preserveMusicVol = window.localStorage.getItem('kuboclash_music_vol_v1');
    const preserveSfxVol = window.localStorage.getItem('kuboclash_sfx_vol_v1');
    const preserveGraphics = window.localStorage.getItem(GRAPHICS_STORAGE_KEY);
    const preserveHaptics = window.localStorage.getItem('kuboclash_haptics_enabled');

    const keysToRemove: string[] = [];
    for (let i = 0; i < window.localStorage.length; i++) {
      const k = window.localStorage.key(i);
      if (k && k.startsWith('kuboclash')) {
        keysToRemove.push(k);
      }
    }
    for (const k of keysToRemove) {
      window.localStorage.removeItem(k);
    }

    if (preserveLang) window.localStorage.setItem('kuboclash_lang_v1', preserveLang);
    if (preserveMusicVol) window.localStorage.setItem('kuboclash_music_vol_v1', preserveMusicVol);
    if (preserveSfxVol) window.localStorage.setItem('kuboclash_sfx_vol_v1', preserveSfxVol);
    if (preserveGraphics) window.localStorage.setItem(GRAPHICS_STORAGE_KEY, preserveGraphics);
    if (preserveHaptics) window.localStorage.setItem('kuboclash_haptics_enabled', preserveHaptics);
  } catch {
    // Ignore storage errors
  }
}
