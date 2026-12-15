export const DEVICE_SECRET_STORAGE_KEY = 'kuboclash_device_secret_v1';
export const SESSION_HEADER_NAME = 'X-Kubo-Session';

const SESSION_TOKEN_TTL_MS = 14 * 60 * 1000;
const SESSION_REFRESH_BUFFER_MS = 60 * 1000;
const MIN_DEVICE_SECRET_LENGTH = 24;
const DEVICE_SECRET_ALPHABET =
  '0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ_-';

interface CachedSessionEntry {
  token: string;
  expiresAt: number;
}

const sharedSessionTokens = new Map<string, CachedSessionEntry>();
let memoryDeviceSecretFallback: string | null = null;

function generateDeviceSecret(): string {
  const cryptoObj = typeof globalThis !== 'undefined' ? globalThis.crypto : undefined;

  if (cryptoObj && typeof cryptoObj.getRandomValues === 'function') {
    const bytes = new Uint8Array(24);
    cryptoObj.getRandomValues(bytes);
    let hex = '';
    for (let i = 0; i < bytes.length; i++) {
      hex += bytes[i].toString(16).padStart(2, '0');
    }
    return hex;
  }

  if (cryptoObj && typeof cryptoObj.randomUUID === 'function') {
    const raw = cryptoObj.randomUUID().replace(/-/g, '');
    if (raw.length >= MIN_DEVICE_SECRET_LENGTH) {
      return raw;
    }
  }

  let fallback = '';
  for (let i = 0; i < 32; i++) {
    fallback += DEVICE_SECRET_ALPHABET[Math.floor(Math.random() * DEVICE_SECRET_ALPHABET.length)];
  }
  return fallback;
}

function isValidDeviceSecret(value: unknown): value is string {
  return typeof value === 'string' && value.trim().length >= MIN_DEVICE_SECRET_LENGTH;
}

/**
 * Returns a persistent device-bound secret (>= 24 chars) stored in localStorage,
 * with an in-memory fallback when localStorage is unavailable or throws.
 */
export function getOrCreateDeviceSecret(): string {
  try {
    if (typeof localStorage !== 'undefined') {
      const existing = localStorage.getItem(DEVICE_SECRET_STORAGE_KEY);
      if (isValidDeviceSecret(existing)) {
        const clean = existing.trim();
        memoryDeviceSecretFallback = clean;
        return clean;
      }

      const generated = generateDeviceSecret();
      try {
        localStorage.setItem(DEVICE_SECRET_STORAGE_KEY, generated);
        memoryDeviceSecretFallback = generated;
        return generated;
      } catch {
        if (!isValidDeviceSecret(memoryDeviceSecretFallback)) {
          memoryDeviceSecretFallback = generated;
        }
        return memoryDeviceSecretFallback;
      }
    }
  } catch {
    // Fall through to in-memory fallback when storage access throws
  }

  if (!isValidDeviceSecret(memoryDeviceSecretFallback)) {
    memoryDeviceSecretFallback = generateDeviceSecret();
  }
  return memoryDeviceSecretFallback;
}

export function decodeSessionTokenExpiry(token: string): number {
  const fallback = Date.now() + SESSION_TOKEN_TTL_MS;
  try {
    const parts = token.split('.');
    const payloadSegment = parts.length === 3 ? parts[1] : parts.length === 2 ? parts[0] : null;
    if (!payloadSegment) return fallback;
    const base64 = payloadSegment.replace(/-/g, '+').replace(/_/g, '/');
    const padded = base64.padEnd(base64.length + ((4 - (base64.length % 4)) % 4), '=');
    const jsonStr =
      typeof atob === 'function'
        ? atob(padded)
        : typeof Buffer !== 'undefined'
          ? Buffer.from(padded, 'base64').toString('utf8')
          : '';
    if (!jsonStr) return fallback;
    const payload = JSON.parse(jsonStr) as { exp?: unknown };
    if (typeof payload.exp === 'number' && Number.isFinite(payload.exp)) {
      return payload.exp < 1e12 ? payload.exp * 1000 : payload.exp;
    }
  } catch {
    // Ignore malformed token payload and use client TTL fallback
  }
  return fallback;
}

function normalizePlayerCacheKey(playerId: string): string {
  return playerId.trim();
}

export function getCachedSessionToken(playerId: string): string | null {
  const key = normalizePlayerCacheKey(playerId);
  if (!key) return null;
  const cached = sharedSessionTokens.get(key);
  if (!cached) return null;
  if (cached.expiresAt - Date.now() > SESSION_REFRESH_BUFFER_MS) {
    return cached.token;
  }
  sharedSessionTokens.delete(key);
  return null;
}

export function setCachedSessionToken(playerId: string, token: string): void {
  const key = normalizePlayerCacheKey(playerId);
  if (!key || typeof token !== 'string' || token.length === 0) return;
  sharedSessionTokens.set(key, {
    token,
    expiresAt: decodeSessionTokenExpiry(token),
  });
}

export function clearCachedSessionToken(playerId?: string): void {
  if (playerId === undefined) {
    sharedSessionTokens.clear();
    return;
  }
  const key = normalizePlayerCacheKey(playerId);
  if (key) {
    sharedSessionTokens.delete(key);
  }
}

export function resetSessionClientStateForTests(): void {
  sharedSessionTokens.clear();
  memoryDeviceSecretFallback = null;
}

export async function requestSessionToken(
  apiBase: string,
  playerId: string,
  signal?: AbortSignal
): Promise<string | null> {
  const cleanPlayerId = normalizePlayerCacheKey(playerId);
  if (!cleanPlayerId || typeof fetch !== 'function') return null;

  const base = apiBase.trim().replace(/\/$/, '');
  const deviceSecret = getOrCreateDeviceSecret();

  try {
    const res = await fetch(`${base}/api/session`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ playerId: cleanPlayerId, deviceSecret }),
      signal,
    });
    if (!res.ok) return null;
    const data = (await res.json().catch(() => null)) as {
      token?: string;
      sessionToken?: string;
      session?: string;
    } | null;
    const token = data?.token ?? data?.sessionToken ?? data?.session ?? null;
    if (typeof token === 'string' && token.length > 0) {
      setCachedSessionToken(cleanPlayerId, token);
      return token;
    }
    return null;
  } catch {
    return null;
  }
}

export async function getOrCreateSessionToken(
  apiBase: string,
  playerId: string,
  options?: { forceRefresh?: boolean; signal?: AbortSignal }
): Promise<string | null> {
  const cleanPlayerId = normalizePlayerCacheKey(playerId);
  if (!cleanPlayerId) return null;
  if (!options?.forceRefresh) {
    const cached = getCachedSessionToken(cleanPlayerId);
    if (cached) return cached;
  }
  clearCachedSessionToken(cleanPlayerId);
  return requestSessionToken(apiBase, cleanPlayerId, options?.signal);
}
