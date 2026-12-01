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

export async function cloudKvGet<T>(
  key: string,
  override?: Partial<CloudKvConfig> | null
): Promise<T | null> {
  const cfg = resolveCloudKvConfig(override);
  if (!cfg || typeof fetch !== 'function') return null;

  try {
    const res = await fetch(`${cfg.url}/get/${encodeURIComponent(key)}`, {
      method: 'GET',
      headers: {
        Authorization: `Bearer ${cfg.token}`,
      },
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
  }
}

export async function cloudKvSet(
  key: string,
  value: unknown,
  override?: Partial<CloudKvConfig> | null
): Promise<boolean> {
  const cfg = resolveCloudKvConfig(override);
  if (!cfg || typeof fetch !== 'function') return false;

  try {
    const res = await fetch(cfg.url, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${cfg.token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(['SET', key, JSON.stringify(value)]),
    });
    return res.ok;
  } catch {
    return false;
  }
}
