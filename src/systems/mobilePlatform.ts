import { Capacitor } from '@capacitor/core';

let statusBarConfigured = false;
let activeBackHandler: (() => void) | null = null;
let backListenerRegistered = false;

/**
 * Configures native Android/iOS platform polish (status bar + hardware back button).
 * Safe no-op on web browsers.
 */
export async function initMobilePlatform(onHardwareBack: () => void): Promise<() => void> {
  if (!Capacitor.isNativePlatform()) {
    return () => {};
  }

  activeBackHandler = onHardwareBack;

  if (!statusBarConfigured) {
    statusBarConfigured = true;
    if (typeof document !== 'undefined') {
      document.documentElement.dataset.statusbarOverlay = 'false';
    }
    try {
      const { StatusBar, Style } = await import('@capacitor/status-bar');
      await StatusBar.setOverlaysWebView({ overlay: false });
      await StatusBar.setStyle({ style: Style.Dark });
      await StatusBar.setBackgroundColor({ color: '#0b132b' });
    } catch {
      // Ignore if plugin unavailable
    }
  }

  if (!backListenerRegistered) {
    backListenerRegistered = true;
    try {
      const { App } = await import('@capacitor/app');
      await App.addListener('backButton', () => {
        activeBackHandler?.();
      });
    } catch {
      backListenerRegistered = false;
    }
  }

  return () => {
    if (activeBackHandler === onHardwareBack) {
      activeBackHandler = null;
    }
  };
}
