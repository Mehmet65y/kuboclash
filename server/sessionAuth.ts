import crypto from 'node:crypto';
import type http from 'node:http';

export const SESSION_HEADER_NAME = 'X-Kubo-Session';
export const DEFAULT_SESSION_TTL_MS = 15 * 60 * 1000;

const TOKEN_VERSION = 'v1';
const CLOCK_SKEW_TOLERANCE_MS = 60_000;
const PLAYER_ID_PATTERN = /^[a-zA-Z0-9_-]{2,64}$/;
const RUNTIME_FALLBACK_SECRET = crypto.randomBytes(32).toString('hex');

export function isValidPlayerId(value: unknown): value is string {
  return typeof value === 'string' && PLAYER_ID_PATTERN.test(value.trim());
}

export function normalizePlayerIdKey(playerId: string): string {
  return playerId.trim().toUpperCase();
}

export interface SessionTokenPayload {
  pid: string;
  iat: number;
  exp: number;
  jti: string;
}

export interface IssuedSessionToken {
  token: string;
  playerId: string;
  issuedAt: number;
  expiresAt: number;
}

export type SessionRejectReason =
  | 'missing'
  | 'malformed'
  | 'invalid_signature'
  | 'expired'
  | 'player_mismatch';

export interface SessionVerificationResult {
  valid: boolean;
  playerId?: string;
  issuedAt?: number;
  expiresAt?: number;
  reason?: SessionRejectReason;
}

export interface SessionAuthOptions {
  secret?: string;
  ttlMs?: number;
  now?: () => number;
}

export class SessionAuth {
  private secret: string;
  private ttlMs: number;
  private now: () => number;

  constructor(options?: SessionAuthOptions) {
    const envSecret = process.env.SESSION_SECRET?.trim();
    this.secret = options?.secret?.trim() || envSecret || RUNTIME_FALLBACK_SECRET;
    this.ttlMs =
      options?.ttlMs && Number.isFinite(options.ttlMs) && options.ttlMs > 0
        ? Math.floor(options.ttlMs)
        : DEFAULT_SESSION_TTL_MS;
    this.now = options?.now ?? (() => Date.now());
  }

  public issueToken(playerId: string, nowMs = this.now()): IssuedSessionToken {
    if (!isValidPlayerId(playerId)) {
      throw new Error('Invalid playerId for session token');
    }
    const cleanPlayerId = playerId.trim();
    const issuedAt = Math.floor(nowMs);
    const expiresAt = issuedAt + this.ttlMs;
    const payload: SessionTokenPayload = {
      pid: cleanPlayerId,
      iat: issuedAt,
      exp: expiresAt,
      jti: crypto.randomBytes(8).toString('hex'),
    };
    const payloadB64 = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
    const signingInput = `${TOKEN_VERSION}.${payloadB64}`;
    const sigB64 = this.sign(signingInput);
    return {
      token: `${signingInput}.${sigB64}`,
      playerId: cleanPlayerId,
      issuedAt,
      expiresAt,
    };
  }

  public verifyToken(
    token: unknown,
    expectedPlayerId?: string,
    nowMs = this.now()
  ): SessionVerificationResult {
    if (typeof token !== 'string' || !token.trim()) {
      return { valid: false, reason: 'missing' };
    }

    const parts = token.trim().split('.');
    if (parts.length !== 3) {
      return { valid: false, reason: 'malformed' };
    }

    const [version, payloadB64, sigB64] = parts;
    if (version !== TOKEN_VERSION || !payloadB64 || !sigB64) {
      return { valid: false, reason: 'malformed' };
    }

    const expectedSig = crypto
      .createHmac('sha256', this.secret)
      .update(`${version}.${payloadB64}`)
      .digest();

    let actualSig: Buffer;
    try {
      actualSig = Buffer.from(sigB64, 'base64url');
    } catch {
      return { valid: false, reason: 'malformed' };
    }

    if (
      actualSig.length !== expectedSig.length ||
      actualSig.toString('base64url') !== sigB64 ||
      !crypto.timingSafeEqual(expectedSig, actualSig)
    ) {
      return { valid: false, reason: 'invalid_signature' };
    }

    let parsed: Partial<SessionTokenPayload>;
    try {
      const rawJson = Buffer.from(payloadB64, 'base64url').toString('utf8');
      parsed = JSON.parse(rawJson) as Partial<SessionTokenPayload>;
    } catch {
      return { valid: false, reason: 'malformed' };
    }

    if (
      !parsed ||
      !isValidPlayerId(parsed.pid) ||
      typeof parsed.iat !== 'number' ||
      typeof parsed.exp !== 'number' ||
      !Number.isFinite(parsed.iat) ||
      !Number.isFinite(parsed.exp)
    ) {
      return { valid: false, reason: 'malformed' };
    }

    if (nowMs > parsed.exp || parsed.iat > nowMs + CLOCK_SKEW_TOLERANCE_MS) {
      return {
        valid: false,
        playerId: parsed.pid,
        issuedAt: parsed.iat,
        expiresAt: parsed.exp,
        reason: 'expired',
      };
    }

    if (
      expectedPlayerId !== undefined &&
      normalizePlayerIdKey(parsed.pid) !== normalizePlayerIdKey(expectedPlayerId)
    ) {
      return {
        valid: false,
        playerId: parsed.pid,
        issuedAt: parsed.iat,
        expiresAt: parsed.exp,
        reason: 'player_mismatch',
      };
    }

    return {
      valid: true,
      playerId: parsed.pid,
      issuedAt: parsed.iat,
      expiresAt: parsed.exp,
    };
  }

  private sign(input: string): string {
    return crypto.createHmac('sha256', this.secret).update(input).digest('base64url');
  }
}

export interface RateLimitConfig {
  windowMs: number;
  maxIpRequests: number;
  maxPlayerRequests: number;
  maxBuckets?: number;
  now?: () => number;
}

export interface RateLimitCheckResult {
  allowed: boolean;
  retryAfterMs: number;
  remaining: number;
  limitType?: 'ip' | 'player';
}

export class SlidingWindowRateLimiter {
  private windowMs: number;
  private maxIpRequests: number;
  private maxPlayerRequests: number;
  private maxBuckets: number;
  private now: () => number;
  private ipBuckets = new Map<string, number[]>();
  private playerBuckets = new Map<string, number[]>();

  constructor(config: RateLimitConfig) {
    this.windowMs = Math.max(100, Math.floor(config.windowMs));
    this.maxIpRequests = Math.max(1, Math.floor(config.maxIpRequests));
    this.maxPlayerRequests = Math.max(1, Math.floor(config.maxPlayerRequests));
    this.maxBuckets = config.maxBuckets ?? 10_000;
    this.now = config.now ?? (() => Date.now());
  }

  public check(ip: string, playerId?: string, nowMs = this.now()): RateLimitCheckResult {
    const cutoff = nowMs - this.windowMs;
    const ipKey = (ip || 'unknown').trim().slice(0, 128) || 'unknown';
    const ipTimestamps = this.pruneBucket(this.ipBuckets, ipKey, cutoff);

    if (ipTimestamps.length >= this.maxIpRequests) {
      const retryAfterMs = Math.max(1, this.windowMs - (nowMs - ipTimestamps[0]));
      return { allowed: false, retryAfterMs, remaining: 0, limitType: 'ip' };
    }

    let playerKey: string | null = null;
    let playerTimestamps: number[] | null = null;
    if (isValidPlayerId(playerId)) {
      playerKey = normalizePlayerIdKey(playerId);
      playerTimestamps = this.pruneBucket(this.playerBuckets, playerKey, cutoff);
      if (playerTimestamps.length >= this.maxPlayerRequests) {
        const retryAfterMs = Math.max(1, this.windowMs - (nowMs - playerTimestamps[0]));
        return { allowed: false, retryAfterMs, remaining: 0, limitType: 'player' };
      }
    }

    ipTimestamps.push(nowMs);
    this.ipBuckets.set(ipKey, ipTimestamps);
    this.enforceMaxBuckets(this.ipBuckets, cutoff);

    if (playerKey && playerTimestamps) {
      playerTimestamps.push(nowMs);
      this.playerBuckets.set(playerKey, playerTimestamps);
      this.enforceMaxBuckets(this.playerBuckets, cutoff);
    }

    const ipRemaining = Math.max(0, this.maxIpRequests - ipTimestamps.length);
    const playerRemaining = playerTimestamps
      ? Math.max(0, this.maxPlayerRequests - playerTimestamps.length)
      : ipRemaining;

    return {
      allowed: true,
      retryAfterMs: 0,
      remaining: Math.min(ipRemaining, playerRemaining),
    };
  }

  public reset(): void {
    this.ipBuckets.clear();
    this.playerBuckets.clear();
  }

  private pruneBucket(map: Map<string, number[]>, key: string, cutoff: number): number[] {
    const existing = map.get(key);
    if (!existing || existing.length === 0) return [];
    const active = existing.filter((ts) => ts > cutoff);
    if (active.length === 0) {
      map.delete(key);
      return [];
    }
    if (active.length !== existing.length) {
      map.set(key, active);
    }
    return active;
  }

  private enforceMaxBuckets(map: Map<string, number[]>, cutoff: number): void {
    if (map.size <= this.maxBuckets) return;
    for (const [key, timestamps] of map.entries()) {
      const latest = timestamps[timestamps.length - 1] ?? 0;
      if (latest <= cutoff) {
        map.delete(key);
      }
    }
    while (map.size > this.maxBuckets) {
      const oldestKey = map.keys().next().value;
      if (oldestKey === undefined) break;
      map.delete(oldestKey);
    }
  }
}

export type RateLimitedEndpoint =
  | 'session'
  | 'leaderboard:submit'
  | 'players:profile'
  | 'billing:verify';

const DEFAULT_RATE_LIMITS: Record<RateLimitedEndpoint, RateLimitConfig> = {
  session: { windowMs: 60_000, maxIpRequests: 30, maxPlayerRequests: 20 },
  'leaderboard:submit': { windowMs: 60_000, maxIpRequests: 30, maxPlayerRequests: 15 },
  'players:profile': { windowMs: 60_000, maxIpRequests: 60, maxPlayerRequests: 30 },
  'billing:verify': { windowMs: 60_000, maxIpRequests: 20, maxPlayerRequests: 10 },
};

export class EndpointRateLimiter {
  private limiters: Record<RateLimitedEndpoint, SlidingWindowRateLimiter>;

  constructor(overrides?: Partial<Record<RateLimitedEndpoint, Partial<RateLimitConfig>>>) {
    this.limiters = {
      session: new SlidingWindowRateLimiter({
        ...DEFAULT_RATE_LIMITS.session,
        ...overrides?.session,
      }),
      'leaderboard:submit': new SlidingWindowRateLimiter({
        ...DEFAULT_RATE_LIMITS['leaderboard:submit'],
        ...overrides?.['leaderboard:submit'],
      }),
      'players:profile': new SlidingWindowRateLimiter({
        ...DEFAULT_RATE_LIMITS['players:profile'],
        ...overrides?.['players:profile'],
      }),
      'billing:verify': new SlidingWindowRateLimiter({
        ...DEFAULT_RATE_LIMITS['billing:verify'],
        ...overrides?.['billing:verify'],
      }),
    };
  }

  public check(
    endpoint: RateLimitedEndpoint,
    ip: string,
    playerId?: string,
    nowMs?: number
  ): RateLimitCheckResult {
    return this.limiters[endpoint].check(ip, playerId, nowMs);
  }
}

export function getClientIp(req: http.IncomingMessage, trustProxy = false): string {
  if (trustProxy) {
    const xff = req.headers['x-forwarded-for'];
    const raw = Array.isArray(xff) ? xff[0] : xff;
    if (typeof raw === 'string' && raw.trim()) {
      const first = raw.split(',')[0]?.trim();
      if (first) return first.slice(0, 128);
    }
  }
  return (req.socket?.remoteAddress || 'unknown').slice(0, 128);
}
