import { Capacitor } from '@capacitor/core';

/**
 * Configures native Android/iOS platform polish (status bar + hardware back button).
 * Safe no-op on web browsers.
 */
export async function initMobilePlatform(onHardwareBack: () => void): Promise<() => void> {
  if (!Capacitor.isNativePlatform()) {
    return () => {};
  }

  try {
    const { StatusBar, Style } = await import('@capacitor/status-bar');
    await StatusBar.setStyle({ style: Style.Dark });
    await StatusBar.setBackgroundColor({ color: '#0b132b' });
  } catch {
    // Ignore if plugin unavailable
  }

  try {
    const { App } = await import('@capacitor/app');
    const listener = await App.addListener('backButton', () => {
      onHardwareBack();
    });
    return () => {
      void listener.remove();
    };
  } catch {
    return () => {};
  }
}
