/**
 * Lightweight zero-dependency REST client for Upstash Redis Free Tier
 * (0 TL, no credit card required) so Render / ephemeral cloud servers
 * keep leaderboards, seasons, and player directory persistent across restarts.
 */

export interface CloudKvConfig {
  url: string;
  token: string;
}

export function resolveCloudKvConfig(override?: Partial<CloudKvConfig> | null): CloudKvConfig | null {
  const url = (override?.url ?? process.env.UPSTASH_REDIS_REST_URL ?? '').trim().replace(/\/$/, '');
  const token = (override?.token ?? process.env.UPSTASH_REDIS_REST_TOKEN ?? '').trim();
  if (!url || !token) return null;
  return { url, token };
}

export function isCloudKvConfigured(override?: Partial<CloudKvConfig> | null): boolean {
  return resolveCloudKvConfig(override) !== null;
}

const CLOUD_KV_TIMEOUT_MS = 8_000;

export async function cloudKvGet<T>(
  key: string,
  override?: Partial<CloudKvConfig> | null
): Promise<T | null> {
  const cfg = resolveCloudKvConfig(override);
  if (!cfg || typeof fetch !== 'function') return null;

  const controller = typeof AbortController === 'function' ? new AbortController() : null;
  const timer = controller ? setTimeout(() => controller.abort(), CLOUD_KV_TIMEOUT_MS) : null;
  try {
    const res = await fetch(`${cfg.url}/get/${encodeURIComponent(key)}`, {
      method: 'GET',
      headers: {
        Authorization: `Bearer ${cfg.token}`,
      },
      ...(controller ? { signal: controller.signal } : {}),
    });
    if (!res.ok) return null;
    const json = (await res.json()) as { result?: unknown };
    if (json.result === null || json.result === undefined) return null;
    if (typeof json.result === 'string') {
      return JSON.parse(json.result) as T;
    }
    return json.result as T;
  } catch {
    return null;
  } finally {
    if (timer !== null) {
      clearTimeout(timer);
    }
  }
}

export async function cloudKvSet(
  key: string,
  value: unknown,
  override?: Partial<CloudKvConfig> | null
): Promise<boolean> {
  const cfg = resolveCloudKvConfig(override);
  if (!cfg || typeof fetch !== 'function') return false;

  const controller = typeof AbortController === 'function' ? new AbortController() : null;
  const timer = controller ? setTimeout(() => controller.abort(), CLOUD_KV_TIMEOUT_MS) : null;
  try {
    const res = await fetch(cfg.url, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${cfg.token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(['SET', key, JSON.stringify(value)]),
      ...(controller ? { signal: controller.signal } : {}),
    });
    return res.ok;
  } catch {
    return false;
  } finally {
    if (timer !== null) {
      clearTimeout(timer);
    }
  }
}

/**
 * Atomic Upstash Redis SET ... NX [EX ttl] lock/claim primitive (ADR-0003).
 * Returns true if the key was newly set, false if it already existed or KV failed.
 */
export async function cloudKvSetNx(
  key: string,
  value: unknown,
  ttlSeconds?: number,
  override?: Partial<CloudKvConfig> | null
): Promise<boolean> {
  const cfg = resolveCloudKvConfig(override);
  if (!cfg || typeof fetch !== 'function') return false;

  const controller = typeof AbortController === 'function' ? new AbortController() : null;
  const timer = controller ? setTimeout(() => controller.abort(), CLOUD_KV_TIMEOUT_MS) : null;
  const cmd =
    ttlSeconds && ttlSeconds > 0
      ? ['SET', key, JSON.stringify(value), 'NX', 'EX', String(Math.floor(ttlSeconds))]
      : ['SET', key, JSON.stringify(value), 'NX'];
  try {
    const res = await fetch(cfg.url, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${cfg.token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(cmd),
      ...(controller ? { signal: controller.signal } : {}),
    });
    if (!res.ok) return false;
    const json = (await res.json().catch(() => null)) as { result?: unknown } | null;
    return json?.result === 'OK';
  } catch {
    return false;
  } finally {
    if (timer !== null) {
      clearTimeout(timer);
    }
  }
}
