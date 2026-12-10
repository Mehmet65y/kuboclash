import React from 'react';

export const LAST_ERROR_STORAGE_KEY = 'kuboclash:last-error';

export interface StoredErrorSummary {
  source: 'react-boundary' | 'window-error' | 'unhandled-rejection';
  name: string;
  message: string;
  stack?: string;
  componentStack?: string;
  timestamp: string;
  href?: string;
}

const MAX_TEXT_LENGTH = 600;

function truncateText(value: string | undefined, max = MAX_TEXT_LENGTH): string | undefined {
  if (!value) return undefined;
  const trimmed = value.trim();
  if (!trimmed) return undefined;
  return trimmed.length > max ? `${trimmed.slice(0, max)}…` : trimmed;
}

function normalizeUnknownError(error: unknown): { name: string; message: string; stack?: string } {
  if (error instanceof Error) {
    return {
      name: truncateText(error.name, 80) || 'Error',
      message: truncateText(error.message, 300) || 'Bilinmeyen hata',
      stack: truncateText(error.stack, MAX_TEXT_LENGTH),
    };
  }
  if (typeof error === 'string') {
    return {
      name: 'Error',
      message: truncateText(error, 300) || 'Bilinmeyen hata',
    };
  }
  if (error && typeof error === 'object') {
    const maybeMessage = 'message' in error && typeof (error as { message?: unknown }).message === 'string'
      ? (error as { message: string }).message
      : undefined;
    const maybeName = 'name' in error && typeof (error as { name?: unknown }).name === 'string'
      ? (error as { name: string }).name
      : 'Error';
    if (maybeMessage) {
      return {
        name: truncateText(maybeName, 80) || 'Error',
        message: truncateText(maybeMessage, 300) || 'Bilinmeyen hata',
      };
    }
    try {
      return {
        name: 'Error',
        message: truncateText(JSON.stringify(error), 300) || 'Bilinmeyen hata',
      };
    } catch {
      return { name: 'Error', message: 'Bilinmeyen nesne hatası' };
    }
  }
  return { name: 'Error', message: 'Bilinmeyen hata' };
}

function persistLastError(summary: StoredErrorSummary): void {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return;
    window.localStorage.setItem(LAST_ERROR_STORAGE_KEY, JSON.stringify(summary));
  } catch {
    // Ignore storage quota or private-mode access errors.
  }
}

function formatCopyableSummary(summary: StoredErrorSummary): string {
  const lines = [
    `KuboClash Hata Özeti (${summary.timestamp})`,
    `Kaynak: ${summary.source}`,
    `Hata: ${summary.name}: ${summary.message}`,
  ];
  if (summary.stack) {
    lines.push(`Yığın:\n${summary.stack}`);
  }
  if (summary.componentStack) {
    lines.push(`Bileşen Yığını:\n${summary.componentStack}`);
  }
  return lines.join('\n');
}

let globalGuardsInstalled = false;

/**
 * Installs idempotent global error and unhandledrejection listeners so
 * uncaught runtime/promise errors are logged and persisted without silently
 * locking the WebView or browser session.
 */
export function installGlobalErrorGuards(): void {
  if (globalGuardsInstalled || typeof window === 'undefined') {
    return;
  }
  globalGuardsInstalled = true;

  window.addEventListener('error', (event: ErrorEvent) => {
    const normalized = event.error
      ? normalizeUnknownError(event.error)
      : {
          name: 'WindowError',
          message: truncateText(event.message, 300) || 'Yakalanmamış pencere hatası',
          stack: event.filename
            ? truncateText(`${event.filename}:${event.lineno}:${event.colno}`, 240)
            : undefined,
        };

    const summary: StoredErrorSummary = {
      source: 'window-error',
      name: normalized.name,
      message: normalized.message,
      stack: normalized.stack,
      timestamp: new Date().toISOString(),
      href: typeof window.location?.href === 'string' ? truncateText(window.location.href, 200) : undefined,
    };

    try {
      console.error('[KuboClash GlobalError]', event.error ?? event.message);
    } catch {
      // Ignore console failures.
    }
    persistLastError(summary);
  });

  window.addEventListener('unhandledrejection', (event: PromiseRejectionEvent) => {
    const normalized = normalizeUnknownError(event.reason);
    const summary: StoredErrorSummary = {
      source: 'unhandled-rejection',
      name: normalized.name,
      message: normalized.message,
      stack: normalized.stack,
      timestamp: new Date().toISOString(),
      href: typeof window.location?.href === 'string' ? truncateText(window.location.href, 200) : undefined,
    };

    try {
      console.error('[KuboClash UnhandledRejection]', event.reason);
    } catch {
      // Ignore console failures.
    }
    persistLastError(summary);

    // Prevent unhandled promise rejection from aborting/locking mobile WebViews.
    if (typeof event.preventDefault === 'function') {
      event.preventDefault();
    }
  });
}

export interface ErrorBoundaryProps {
  children: React.ReactNode;
  onReset?: () => void;
}

interface ErrorBoundaryState {
  hasError: boolean;
  summary: StoredErrorSummary | null;
  copied: boolean;
}

export class ErrorBoundary extends React.Component<ErrorBoundaryProps, ErrorBoundaryState> {
  private copyResetTimer: number | null = null;

  constructor(props: ErrorBoundaryProps) {
    super(props);
    this.state = {
      hasError: false,
      summary: null,
      copied: false,
    };
  }

  static getDerivedStateFromError(error: unknown): Partial<ErrorBoundaryState> {
    const normalized = normalizeUnknownError(error);
    return {
      hasError: true,
      copied: false,
      summary: {
        source: 'react-boundary',
        name: normalized.name,
        message: normalized.message,
        stack: normalized.stack,
        timestamp: new Date().toISOString(),
        href: typeof window !== 'undefined' && typeof window.location?.href === 'string'
          ? truncateText(window.location.href, 200)
          : undefined,
      },
    };
  }

  componentDidCatch(error: Error, info: React.ErrorInfo): void {
    const normalized = normalizeUnknownError(error);
    const summary: StoredErrorSummary = {
      source: 'react-boundary',
      name: normalized.name,
      message: normalized.message,
      stack: normalized.stack,
      componentStack: truncateText(info.componentStack ?? undefined, MAX_TEXT_LENGTH),
      timestamp: new Date().toISOString(),
      href: typeof window !== 'undefined' && typeof window.location?.href === 'string'
        ? truncateText(window.location.href, 200)
        : undefined,
    };

    try {
      console.error('[KuboClash ErrorBoundary]', error, info.componentStack);
    } catch {
      // Ignore console failures.
    }

    persistLastError(summary);
    this.setState({ summary });
  }

  componentWillUnmount(): void {
    if (this.copyResetTimer !== null && typeof window !== 'undefined') {
      window.clearTimeout(this.copyResetTimer);
      this.copyResetTimer = null;
    }
  }

  private handleReload = (): void => {
    if (this.props.onReset) {
      this.setState({ hasError: false, summary: null, copied: false });
      this.props.onReset();
      return;
    }
    try {
      if (typeof window !== 'undefined' && window.location) {
        window.location.reload();
        return;
      }
    } catch {
      // Fall back to resetting boundary state.
    }
    this.setState({ hasError: false, summary: null, copied: false });
  };

  private handleCopySummary = async (): Promise<void> => {
    const { summary } = this.state;
    if (!summary) return;
    const text = formatCopyableSummary(summary);
    let copied = false;

    try {
      if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(text);
        copied = true;
      }
    } catch {
      copied = false;
    }

    if (!copied && typeof document !== 'undefined') {
      try {
        const textarea = document.createElement('textarea');
        textarea.value = text;
        textarea.setAttribute('readonly', '');
        textarea.style.position = 'fixed';
        textarea.style.opacity = '0';
        textarea.style.pointerEvents = 'none';
        document.body.appendChild(textarea);
        textarea.select();
        copied = document.execCommand('copy');
        document.body.removeChild(textarea);
      } catch {
        copied = false;
      }
    }

    if (copied) {
      this.setState({ copied: true });
      if (typeof window !== 'undefined') {
        if (this.copyResetTimer !== null) {
          window.clearTimeout(this.copyResetTimer);
        }
        this.copyResetTimer = window.setTimeout(() => {
          this.setState({ copied: false });
          this.copyResetTimer = null;
        }, 2200);
      }
    }
  };

  render(): React.ReactNode {
    if (!this.state.hasError) {
      return this.props.children;
    }

    const { summary, copied } = this.state;

    return (
      <div
        role="alert"
        aria-live="assertive"
        style={{
          minHeight: '100dvh',
          width: '100%',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          padding:
            'max(24px, env(safe-area-inset-top)) 20px max(24px, env(safe-area-inset-bottom))',
          background:
            'linear-gradient(180deg, #1d4ed8 0%, #153494 34%, #0e1e4d 72%, #091436 100%)',
          fontFamily: "var(--kc-font-body, 'Nunito', system-ui, -apple-system, sans-serif)",
          color: '#f8fafc',
        }}
      >
        <div
          style={{
            width: '100%',
            maxWidth: 380,
            borderRadius: 24,
            padding: '28px 22px 24px',
            background: 'linear-gradient(180deg, #273c75 0%, #182752 100%)',
            border: '2px solid #60a5fa',
            boxShadow:
              '0 8px 0 #0c183e, 0 20px 40px rgba(7, 13, 34, 0.58), inset 0 2px 0 rgba(186, 230, 253, 0.34)',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            textAlign: 'center',
            gap: 14,
          }}
        >
          {/* Stylized 3D sapphire-amber shield emblem (inline SVG, no lucide-react) */}
          <div
            aria-hidden="true"
            style={{
              width: 68,
              height: 68,
              borderRadius: 20,
              background: 'linear-gradient(180deg, #fde047 0%, #f59e0b 100%)',
              border: '2px solid #fef08a',
              boxShadow:
                '0 5px 0 #b45309, 0 10px 20px rgba(9, 16, 42, 0.45), inset 0 2px 0 rgba(254, 249, 195, 0.65)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <svg width="36" height="36" viewBox="0 0 36 36" fill="none">
              <path
                d="M18 4L31 28.5C31.7 29.8 30.8 31.5 29.3 31.5H6.7C5.2 31.5 4.3 29.8 5 28.5L18 4Z"
                fill="#111e42"
                stroke="#0c183e"
                strokeWidth="1.5"
                strokeLinejoin="round"
              />
              <rect x="16.2" y="12.5" width="3.6" height="9.2" rx="1.8" fill="#fef08a" />
              <circle cx="18" cy="25.6" r="2.1" fill="#fef08a" />
            </svg>
          </div>

          <h1
            style={{
              margin: 0,
              fontFamily: "var(--kc-font-display, 'Baloo 2', 'Nunito', sans-serif)",
              fontSize: 24,
              lineHeight: 1.2,
              fontWeight: 800,
              color: '#f8fafc',
              textShadow: '0 2px 0 rgba(12, 24, 62, 0.92)',
            }}
          >
            Beklenmedik Bir Hata Oluştu
          </h1>

          <p
            style={{
              margin: 0,
              fontSize: 15,
              lineHeight: 1.45,
              fontWeight: 600,
              color: '#bfd4f7',
              maxWidth: 310,
            }}
          >
            İlerlemen güvende — tek dokunuşla oyuna devam edebilirsin
          </p>

          {summary && (
            <div
              style={{
                width: '100%',
                borderRadius: 14,
                padding: '10px 12px',
                background: '#111c40',
                border: '1.5px solid rgba(96, 165, 250, 0.32)',
                boxShadow: 'inset 0 2px 6px rgba(9, 16, 42, 0.52)',
                textAlign: 'left',
                fontSize: 12,
                lineHeight: 1.4,
                color: '#93c5fd',
                wordBreak: 'break-word',
                userSelect: 'text',
              }}
            >
              <strong style={{ color: '#e0f2fe' }}>{summary.name}:</strong> {summary.message}
            </div>
          )}

          <div
            style={{
              width: '100%',
              display: 'flex',
              flexDirection: 'column',
              gap: 10,
              marginTop: 4,
            }}
          >
            <button
              type="button"
              onClick={this.handleReload}
              style={{
                width: '100%',
                minHeight: 48,
                padding: '12px 18px',
                borderRadius: 16,
                border: '2px solid #86efac',
                background: 'linear-gradient(180deg, #4ade80 0%, #16a34a 100%)',
                boxShadow:
                  '0 5px 0 #15803d, 0 10px 18px rgba(9, 16, 42, 0.4), inset 0 2px 0 rgba(220, 252, 231, 0.55)',
                color: '#f8fafc',
                fontFamily: "var(--kc-font-display, 'Baloo 2', 'Nunito', sans-serif)",
                fontSize: 18,
                fontWeight: 800,
                letterSpacing: '0.01em',
                textShadow: '0 2px 0 rgba(12, 24, 62, 0.85)',
                cursor: 'pointer',
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: 8,
              }}
            >
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                <path
                  d="M20 12a8 8 0 1 1-2.34-5.66L20 8.5M20 4v4.5h-4.5"
                  stroke="#f8fafc"
                  strokeWidth="2.4"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
              Oyunu Yenile
            </button>

            {summary && (
              <button
                type="button"
                onClick={this.handleCopySummary}
                style={{
                  width: '100%',
                  minHeight: 44,
                  padding: '10px 16px',
                  borderRadius: 14,
                  border: '1.5px solid rgba(118, 165, 255, 0.42)',
                  background: 'linear-gradient(180deg, #1b2a59 0%, #111c40 100%)',
                  boxShadow:
                    '0 4px 0 #091436, inset 0 1.5px 0 rgba(186, 230, 253, 0.2)',
                  color: copied ? '#86efac' : '#dbeafe',
                  fontFamily: "var(--kc-font-body, 'Nunito', system-ui, sans-serif)",
                  fontSize: 14,
                  fontWeight: 700,
                  cursor: 'pointer',
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 8,
                }}
              >
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                  <rect
                    x="9"
                    y="9"
                    width="11"
                    height="11"
                    rx="2.5"
                    stroke="currentColor"
                    strokeWidth="2.1"
                  />
                  <path
                    d="M6 15H5.5A2.5 2.5 0 0 1 3 12.5v-7A2.5 2.5 0 0 1 5.5 3h7A2.5 2.5 0 0 1 15 5.5V6"
                    stroke="currentColor"
                    strokeWidth="2.1"
                    strokeLinecap="round"
                  />
                </svg>
                {copied ? 'Hata Özeti Kopyalandı' : 'Hata Özetini Kopyala'}
              </button>
            )}
          </div>
        </div>
      </div>
    );
  }
}
