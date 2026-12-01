import { Capacitor } from '@capacitor/core';

/**
 * Unified mobile haptics bridge:
 * - Uses native Capacitor Haptics on Android/iOS when installed.
 * - Falls back smoothly to Web Vibration API in mobile browsers.
 */
class HapticsManager {
  public enabled = true;

  private async getNativeHaptics() {
    if (!Capacitor.isNativePlatform()) return null;
    try {
      const mod = await import('@capacitor/haptics');
      return mod;
    } catch {
      return null;
    }
  }

  public async light() {
    if (!this.enabled) return;
    const mod = await this.getNativeHaptics();
    if (mod) {
      await mod.Haptics.impact({ style: mod.ImpactStyle.Light }).catch(() => {});
      return;
    }
    this.vibrateWeb(8);
  }

  public async medium() {
    if (!this.enabled) return;
    const mod = await this.getNativeHaptics();
    if (mod) {
      await mod.Haptics.impact({ style: mod.ImpactStyle.Medium }).catch(() => {});
      return;
    }
    this.vibrateWeb(16);
  }

  public async heavy() {
    if (!this.enabled) return;
    const mod = await this.getNativeHaptics();
    if (mod) {
      await mod.Haptics.impact({ style: mod.ImpactStyle.Heavy }).catch(() => {});
      return;
    }
    this.vibrateWeb([24, 24, 40]);
  }

  public async success() {
    if (!this.enabled) return;
    const mod = await this.getNativeHaptics();
    if (mod) {
      await mod.Haptics.notification({ type: mod.NotificationType.Success }).catch(() => {});
      return;
    }
    this.vibrateWeb([15, 25, 25]);
  }

  public async selectionTick() {
    if (!this.enabled) return;
    const mod = await this.getNativeHaptics();
    if (mod) {
      await mod.Haptics.selectionChanged().catch(() => {});
      return;
    }
    this.vibrateWeb(4);
  }

  private vibrateWeb(pattern: number | number[]) {
    if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
      try {
        navigator.vibrate(pattern);
      } catch {
        // Ignore on unsupported browsers
      }
    }
  }
}

export const haptics = new HapticsManager();
