import { Capacitor } from '@capacitor/core';

const HAPTICS_STORAGE_KEY = 'kuboclash_haptics_enabled';

function loadInitialHapticsEnabled(): boolean {
  if (typeof window === 'undefined' || typeof window.localStorage === 'undefined') {
    return true;
  }
  try {
    const raw = window.localStorage.getItem(HAPTICS_STORAGE_KEY);
    if (raw === 'false') return false;
    if (raw === 'true') return true;
  } catch {
    // Ignore storage access errors in restricted WebViews
  }
  return true;
}

/**
 * Unified mobile haptics bridge:
 * - Uses native Capacitor Haptics on Android/iOS when installed.
 * - Falls back smoothly to Web Vibration API in mobile browsers.
 * - Throttles rapid calls and respects user mute preference.
 */
class HapticsManager {
  public enabled = loadInitialHapticsEnabled();
  private nativeModulePromise: Promise<typeof import('@capacitor/haptics') | null> | null = null;
  private lastImpactAt = 0;
  private lastTickAt = 0;

  public setEnabled(next: boolean) {
    this.enabled = next;
    if (typeof window !== 'undefined' && typeof window.localStorage !== 'undefined') {
      try {
        window.localStorage.setItem(HAPTICS_STORAGE_KEY, next ? 'true' : 'false');
      } catch {
        // Ignore storage write errors
      }
    }
  }

  private getNativeHaptics() {
    try {
      if (
        typeof Capacitor === 'undefined' ||
        typeof Capacitor.isNativePlatform !== 'function' ||
        !Capacitor.isNativePlatform()
      ) {
        return Promise.resolve(null);
      }
    } catch {
      return Promise.resolve(null);
    }
    if (!this.nativeModulePromise) {
      this.nativeModulePromise = import('@capacitor/haptics').catch(() => null);
    }
    return this.nativeModulePromise;
  }

  private canFireImpact(minIntervalMs = 45): boolean {
    if (!this.enabled) return false;
    const now = typeof performance !== 'undefined' ? performance.now() : Date.now();
    if (now - this.lastImpactAt < minIntervalMs) return false;
    this.lastImpactAt = now;
    return true;
  }

  public async light() {
    if (!this.canFireImpact(45)) return;
    const mod = await this.getNativeHaptics();
    if (!this.enabled) return;
    if (mod) {
      await mod.Haptics.impact({ style: mod.ImpactStyle.Light }).catch(() => {});
      return;
    }
    this.vibrateWeb(8);
  }

  public async medium() {
    if (!this.canFireImpact(45)) return;
    const mod = await this.getNativeHaptics();
    if (!this.enabled) return;
    if (mod) {
      await mod.Haptics.impact({ style: mod.ImpactStyle.Medium }).catch(() => {});
      return;
    }
    this.vibrateWeb(16);
  }

  public async heavy() {
    if (!this.canFireImpact(55)) return;
    const mod = await this.getNativeHaptics();
    if (!this.enabled) return;
    if (mod) {
      await mod.Haptics.impact({ style: mod.ImpactStyle.Heavy }).catch(() => {});
      return;
    }
    this.vibrateWeb([24, 24, 40]);
  }

  public async success() {
    if (!this.canFireImpact(55)) return;
    const mod = await this.getNativeHaptics();
    if (!this.enabled) return;
    if (mod) {
      await mod.Haptics.notification({ type: mod.NotificationType.Success }).catch(() => {});
      return;
    }
    this.vibrateWeb([15, 25, 25]);
  }

  public async selectionTick() {
    if (!this.enabled) return;
    const now = typeof performance !== 'undefined' ? performance.now() : Date.now();
    if (now - this.lastTickAt < 35) return;
    this.lastTickAt = now;

    const mod = await this.getNativeHaptics();
    if (!this.enabled) return;
    if (mod) {
      await mod.Haptics.selectionChanged().catch(() => {});
      return;
    }
    this.vibrateWeb(4);
  }

  private vibrateWeb(pattern: number | number[]) {
    if (!this.enabled) return;
    if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
      try {
        navigator.vibrate(pattern);
      } catch {
        // Ignore on unsupported browsers
      }
    }
  }
}

export const haptics = new HapticsManager();
