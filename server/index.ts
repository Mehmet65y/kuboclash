import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { WebSocketServer } from 'ws';
import { LeaderboardTab } from '../src/systems/leaderboard';
import { BillingVerifier, isProductionMode } from './billingVerifier';
import { isCloudKvConfigured } from './cloudKv';
import { LeaderboardStore } from './leaderboardStore';
import { Matchmaker } from './matchmaker';
import {
  DEVICE_SECRET_HEADER_NAME,
  EndpointRateLimiter,
  getClientIp,
  isValidPlayerId,
  RateLimitedEndpoint,
  SESSION_HEADER_NAME,
  SessionAuth,
} from './sessionAuth';

const IS_PROD = isProductionMode();
const PORT = Number(process.env.PORT || 8787);
const HOST = process.env.HOST || (IS_PROD ? '0.0.0.0' : '127.0.0.1');
const DIST_DIR = path.resolve(process.cwd(), 'dist');
const PUBLIC_DIR = path.resolve(process.cwd(), 'public');
const SERVE_STATIC =
  process.env.SERVE_STATIC !== 'false' &&
  (IS_PROD || process.env.SERVE_STATIC === '1') &&
  fs.existsSync(path.join(DIST_DIR, 'index.html'));

const MIME_TYPES: Record<string, string> = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.webmanifest': 'application/manifest+json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.png': 'image/png',
  '.ico': 'image/x-icon',
};

const MAX_JSON_BODY_BYTES = 64_000;
const HEARTBEAT_INTERVAL_MS = 30_000;
const WS_MAX_PAYLOAD_BYTES = 32 * 1024;
const WS_RATE_WINDOW_MS = 1000;
const WS_RATE_MAX_MESSAGES = 25;
const WS_RATE_ABUSE_CLOSE_COUNT = 50;

class PayloadTooLargeError extends Error {
  constructor() {
    super('Body too large');
  }
}

function normalizeOrigin(origin: string): string {
  return origin.trim().replace(/\/+$/, '').toLowerCase();
}

function parseAllowedOrigins(raw?: string | string[]): Set<string> | null {
  const list = Array.isArray(raw) ? raw : typeof raw === 'string' ? raw.split(',') : [];
  const normalized = list.map((item) => normalizeOrigin(item)).filter(Boolean);
  if (normalized.length === 0 || normalized.includes('*')) {
    return null;
  }
  return new Set(normalized);
}

function sendJson(
  res: http.ServerResponse,
  status: number,
  body: unknown,
  extraHeaders?: Record<string, string>
) {
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
    'Access-Control-Allow-Headers': `Content-Type, ${SESSION_HEADER_NAME}, ${DEVICE_SECRET_HEADER_NAME}`,
    'Access-Control-Expose-Headers': SESSION_HEADER_NAME,
    'X-Content-Type-Options': 'nosniff',
    ...extraHeaders,
  });
  res.end(JSON.stringify(body));
}

function readJsonBody(req: http.IncomingMessage): Promise<Record<string, unknown>> {
  return new Promise((resolve, reject) => {
    const chunks: Buffer[] = [];
    let totalBytes = 0;
    let settled = false;

    const fail = (err: Error) => {
      if (settled) return;
      settled = true;
      reject(err);
    };

    req.on('data', (chunk: Buffer | string) => {
      if (settled) return;
      const buf = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk, 'utf8');
      totalBytes += buf.length;
      if (totalBytes > MAX_JSON_BODY_BYTES) {
        req.destroy();
        fail(new PayloadTooLargeError());
        return;
      }
      chunks.push(buf);
    });

    req.on('end', () => {
      if (settled) return;
      try {
        const raw = chunks.length > 0 ? Buffer.concat(chunks).toString('utf8') : '';
        const parsed: unknown = raw ? JSON.parse(raw) : {};
        if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
          fail(new Error('JSON body must be an object'));
          return;
        }
        settled = true;
        resolve(parsed as Record<string, unknown>);
      } catch (err) {
        fail(err instanceof Error ? err : new Error('Invalid JSON'));
      }
    });

    req.on('error', (err) => fail(err));
  });
}

async function readJsonOrReply(
  req: http.IncomingMessage,
  res: http.ServerResponse,
  corsHeaders?: Record<string, string>
): Promise<Record<string, unknown> | null> {
  try {
    return await readJsonBody(req);
  } catch (err) {
    if (err instanceof PayloadTooLargeError) {
      sendJson(res, 413, { ok: false, error: 'Payload too large' }, corsHeaders);
      return null;
    }
    sendJson(res, 400, { ok: false, error: 'Invalid JSON payload' }, corsHeaders);
    return null;
  }
}

function enforceRateLimit(
  res: http.ServerResponse,
  rateLimiter: EndpointRateLimiter,
  endpoint: RateLimitedEndpoint,
  clientIp: string,
  playerId?: string,
  corsHeaders?: Record<string, string>
): boolean {
  const result = rateLimiter.check(endpoint, clientIp, playerId);
  if (result.allowed) return true;
  const retryAfterSec = Math.max(1, Math.ceil(result.retryAfterMs / 1000));
  sendJson(
    res,
    429,
    {
      ok: false,
      error: 'Too many requests, please try again later',
      retryAfterMs: result.retryAfterMs,
    },
    { ...corsHeaders, 'Retry-After': String(retryAfterSec) }
  );
  return false;
}

export interface AppServerOptions {
  isProd?: boolean;
  leaderboard?: LeaderboardStore;
  matchmaker?: Matchmaker;
  billingVerifier?: BillingVerifier;
  sessionAuth?: SessionAuth;
  rateLimiter?: EndpointRateLimiter;
  trustProxy?: boolean;
  requireSessionAuth?: boolean;
  serveStatic?: boolean;
  allowedOrigins?: string | string[];
}

export function createAppServer(options?: AppServerOptions) {
  const isProd = options?.isProd ?? IS_PROD;
  const leaderboard = options?.leaderboard ?? new LeaderboardStore();
  const matchmaker = options?.matchmaker ?? new Matchmaker(leaderboard);
  const billingVerifier = options?.billingVerifier ?? new BillingVerifier({ isProd });
  const defaultSessionDevicesFile = process.env.VITEST
    ? undefined
    : path.resolve(process.cwd(), 'server', 'data', 'session_devices.json');
  const sessionAuth = options?.sessionAuth ?? new SessionAuth({ dataFile: defaultSessionDevicesFile });
  const rateLimiter = options?.rateLimiter ?? new EndpointRateLimiter();
  const trustProxy = options?.trustProxy ?? (isProd || process.env.TRUST_PROXY === '1');
  const serveStatic = options?.serveStatic ?? SERVE_STATIC;
  const allowedOrigins = parseAllowedOrigins(
    options?.allowedOrigins ?? process.env.ALLOWED_ORIGINS
  );

  const isSessionAuthRequired = () =>
    options?.requireSessionAuth ??
    (isProd
      ? process.env.REQUIRE_SESSION_AUTH !== 'false' && process.env.REQUIRE_SESSION_AUTH !== '0'
      : process.env.REQUIRE_SESSION_AUTH === '1' || process.env.REQUIRE_SESSION_AUTH === 'true');

  const resolveCors = (
    req: http.IncomingMessage
  ): { allowed: boolean; headers: Record<string, string> } => {
    if (!allowedOrigins) {
      return {
        allowed: true,
        headers: { 'Access-Control-Allow-Origin': '*' },
      };
    }
    const rawOrigin = req.headers.origin;
    if (rawOrigin === undefined) {
      return {
        allowed: true,
        headers: { Vary: 'Origin' },
      };
    }
    const normalized = normalizeOrigin(rawOrigin);
    if (!normalized || !allowedOrigins.has(normalized)) {
      return {
        allowed: false,
        headers: { Vary: 'Origin' },
      };
    }
    return {
      allowed: true,
      headers: {
        'Access-Control-Allow-Origin': rawOrigin.trim(),
        Vary: 'Origin',
      },
    };
  };

  const server = http.createServer(async (req, res) => {
    let corsHeaders: Record<string, string> = {};
    try {
      const cors = resolveCors(req);
      corsHeaders = cors.headers;
      if (!cors.allowed) {
        sendJson(res, 403, { ok: false, error: 'Origin not allowed' }, corsHeaders);
        return;
      }

      if (req.method === 'OPTIONS') {
        sendJson(res, 204, {}, corsHeaders);
        return;
      }

      let url: URL;
      try {
        url = new URL(req.url || '/', `http://${req.headers.host || '127.0.0.1'}`);
      } catch {
        sendJson(res, 400, { ok: false, error: 'Malformed URL or Host header' }, corsHeaders);
        return;
      }
      const clientIp = getClientIp(req, trustProxy);

      if (req.method === 'GET' && (url.pathname === '/privacy' || url.pathname === '/privacy.html')) {
        const file = fs.existsSync(path.join(PUBLIC_DIR, 'privacy.html'))
          ? path.join(PUBLIC_DIR, 'privacy.html')
          : path.join(DIST_DIR, 'privacy.html');
        if (fs.existsSync(file)) {
          res.writeHead(200, {
            'Content-Type': 'text/html; charset=utf-8',
            'Cache-Control': 'public, max-age=300',
          });
          fs.createReadStream(file).pipe(res);
          return;
        }
      }

      if (req.method === 'GET' && url.pathname === '/app-ads.txt') {
        const file = fs.existsSync(path.join(PUBLIC_DIR, 'app-ads.txt'))
          ? path.join(PUBLIC_DIR, 'app-ads.txt')
          : path.join(DIST_DIR, 'app-ads.txt');
        if (fs.existsSync(file)) {
          res.writeHead(200, {
            'Content-Type': 'text/plain; charset=utf-8',
            'Cache-Control': 'public, max-age=300',
          });
          fs.createReadStream(file).pipe(res);
          return;
        }
      }

      if (req.method === 'GET' && url.pathname === '/api/time') {
        const nowMs = Date.now();
        const trMs = nowMs + 3 * 60 * 60 * 1000;
        const trDate = new Date(trMs);
        const yyyy = trDate.getUTCFullYear();
        const mm = String(trDate.getUTCMonth() + 1).padStart(2, '0');
        const dd = String(trDate.getUTCDate()).padStart(2, '0');
        sendJson(
          res,
          200,
          {
            ok: true,
            serverEpochMs: nowMs,
            trDateKey: `${yyyy}-${mm}-${dd}`,
            vsSeasonId: `${yyyy}-${mm}`,
          },
          corsHeaders
        );
        return;
      }

      if (req.method === 'GET' && url.pathname === '/api/health') {
        const presence = matchmaker.getPresenceSnapshot();
        const { onlinePlayerIds: _o, inMatchPlayerIds: _m, ...publicPresence } = presence as Record<string, unknown>;
        sendJson(
          res,
          200,
          {
            ok: true,
            cloudPersistence: isCloudKvConfigured(),
            ...publicPresence,
          },
          corsHeaders
        );
        return;
      }

      if (req.method === 'GET' && url.pathname === '/api/vs/presence') {
        const presence = matchmaker.getPresenceSnapshot();
        const { onlinePlayerIds: _o, inMatchPlayerIds: _m, ...publicPresence } = presence as Record<string, unknown>;
        sendJson(res, 200, publicPresence, corsHeaders);
        return;
      }

      if ((req.method === 'GET' || req.method === 'POST') && url.pathname === '/api/session') {
        let rawPlayerId = url.searchParams.get('playerId') || '';
        const headerSecret = req.headers[DEVICE_SECRET_HEADER_NAME.toLowerCase()];
        let rawDeviceSecret: unknown = Array.isArray(headerSecret) ? undefined : headerSecret;
        if (req.method === 'POST') {
          const body = await readJsonOrReply(req, res, corsHeaders);
          if (!body) return;
          if (typeof body.playerId === 'string') {
            rawPlayerId = body.playerId;
          }
          if (body.deviceSecret !== undefined) {
            rawDeviceSecret = body.deviceSecret;
          }
        }

        const cleanPlayerId = rawPlayerId.trim();
        if (
          !enforceRateLimit(
            res,
            rateLimiter,
            'session',
            clientIp,
            isValidPlayerId(cleanPlayerId) ? cleanPlayerId : undefined,
            corsHeaders
          )
        ) {
          return;
        }

        if (!isValidPlayerId(cleanPlayerId)) {
          sendJson(res, 400, { ok: false, error: 'Valid playerId is required' }, corsHeaders);
          return;
        }

        const deviceCheck = sessionAuth.verifyOrBindDeviceSecret(cleanPlayerId, rawDeviceSecret);
        if (!deviceCheck.ok) {
          sendJson(
            res,
            deviceCheck.status,
            { ok: false, error: deviceCheck.reason || 'Forbidden' },
            corsHeaders
          );
          return;
        }

        const issued = sessionAuth.issueToken(cleanPlayerId);
        sendJson(
          res,
          200,
          {
            ok: true,
            playerId: issued.playerId,
            token: issued.token,
            issuedAt: issued.issuedAt,
            expiresAt: issued.expiresAt,
          },
          { ...corsHeaders, [SESSION_HEADER_NAME]: issued.token }
        );
        return;
      }

      if (url.pathname === '/api/players/profile') {
        const rawPlayerId = (url.searchParams.get('playerId') || '').trim();
        if (
          !enforceRateLimit(
            res,
            rateLimiter,
            'players:profile',
            clientIp,
            isValidPlayerId(rawPlayerId) ? rawPlayerId : undefined,
            corsHeaders
          )
        ) {
          return;
        }

        if (req.method !== 'GET') {
          sendJson(res, 405, { ok: false, error: 'Method not allowed' }, corsHeaders);
          return;
        }

        if (rawPlayerId && !isValidPlayerId(rawPlayerId)) {
          sendJson(res, 400, { ok: false, error: 'Invalid playerId' }, corsHeaders);
          return;
        }

        const profile = matchmaker.getPlayerPublicProfile(rawPlayerId);
        if (!profile) {
          sendJson(res, 404, { ok: false, error: 'Oyuncu profili bulunamadı' }, corsHeaders);
          return;
        }
        sendJson(res, 200, { ok: true, profile }, corsHeaders);
        return;
      }

      if (req.method === 'GET' && url.pathname === '/api/leaderboard') {
        const tabParam = url.searchParams.get('tab');
        const tab: LeaderboardTab =
          tabParam === 'global' || tabParam === 'vs' ? tabParam : 'weekly';
        const playerId = url.searchParams.get('playerId') || undefined;
        sendJson(res, 200, leaderboard.getLeaderboard(tab, playerId), corsHeaders);
        return;
      }

      if (req.method === 'POST' && url.pathname === '/api/leaderboard/submit') {
        const body = await readJsonOrReply(req, res, corsHeaders);
        if (!body) return;

        const playerId = typeof body.playerId === 'string' ? body.playerId.trim() : '';
        const rawSessionHeader = req.headers[SESSION_HEADER_NAME.toLowerCase()];
        if (Array.isArray(rawSessionHeader)) {
          if (
            !enforceRateLimit(res, rateLimiter, 'leaderboard:submit', clientIp, undefined, corsHeaders)
          ) {
            return;
          }
          sendJson(
            res,
            400,
            {
              ok: false,
              weeklyRank: -1,
              globalRank: -1,
              error: 'Duplicate session header',
            },
            corsHeaders
          );
          return;
        }

        const requireSession = isSessionAuthRequired();
        const sessionCheckNeeded = rawSessionHeader !== undefined || requireSession;
        const sessionVerification =
          sessionCheckNeeded && isValidPlayerId(playerId)
            ? sessionAuth.verifyToken(rawSessionHeader, playerId)
            : null;

        // Attribute per-player quota only when session auth passes (or is optional/omitted)
        // so unauthenticated callers cannot lock out another playerId's rate-limit bucket.
        const rateLimitPlayerId =
          isValidPlayerId(playerId) && (!sessionCheckNeeded || sessionVerification?.valid)
            ? playerId
            : undefined;

        if (
          !enforceRateLimit(
            res,
            rateLimiter,
            'leaderboard:submit',
            clientIp,
            rateLimitPlayerId,
            corsHeaders
          )
        ) {
          return;
        }

        if (!isValidPlayerId(playerId)) {
          sendJson(
            res,
            400,
            {
              ok: false,
              weeklyRank: -1,
              globalRank: -1,
              error: 'Valid playerId is required',
            },
            corsHeaders
          );
          return;
        }

        if (sessionCheckNeeded && sessionVerification && !sessionVerification.valid) {
          const status = sessionVerification.reason === 'player_mismatch' ? 403 : 401;
          sendJson(
            res,
            status,
            {
              ok: false,
              weeklyRank: -1,
              globalRank: -1,
              error:
                sessionVerification.reason === 'player_mismatch'
                  ? 'Session token does not match playerId'
                  : 'Invalid or expired session token',
            },
            corsHeaders
          );
          return;
        }

        if (
          typeof body.score !== 'number' ||
          !Number.isFinite(body.score) ||
          !Number.isInteger(body.score) ||
          body.score < 0
        ) {
          sendJson(
            res,
            400,
            {
              ok: false,
              weeklyRank: -1,
              globalRank: -1,
              error: 'Score must be a non-negative integer',
            },
            corsHeaders
          );
          return;
        }

        const result = leaderboard.submitClassicScore({
          playerId,
          username: typeof body.username === 'string' ? body.username : 'Oyuncu',
          country: typeof body.country === 'string' ? body.country : 'TR',
          score: body.score,
        });
        sendJson(res, result.ok ? 200 : 400, result, corsHeaders);
        return;
      }

      if (req.method === 'POST' && url.pathname === '/api/billing/verify') {
        const body = await readJsonOrReply(req, res, corsHeaders);
        if (!body) return;

        const rawPlayerId = typeof body.playerId === 'string' ? body.playerId.trim() : '';
        const rawSessionHeader = req.headers[SESSION_HEADER_NAME.toLowerCase()];
        if (Array.isArray(rawSessionHeader)) {
          if (!enforceRateLimit(res, rateLimiter, 'billing:verify', clientIp, undefined, corsHeaders)) {
            return;
          }
          sendJson(
            res,
            400,
            {
              ok: false,
              verified: false,
              error: 'Duplicate session header',
            },
            corsHeaders
          );
          return;
        }

        const requireSession = isSessionAuthRequired();
        const sessionCheckNeeded = rawSessionHeader !== undefined || requireSession;
        const sessionVerification = sessionCheckNeeded
          ? sessionAuth.verifyToken(rawSessionHeader, rawPlayerId || undefined)
          : null;

        // Never attribute per-player rate-limit quota from unauthenticated body.playerId;
        // only consume a player bucket when X-Kubo-Session verifies the caller's identity.
        const verifiedPlayerId = sessionVerification?.valid ? sessionVerification.playerId : undefined;

        if (
          !enforceRateLimit(
            res,
            rateLimiter,
            'billing:verify',
            clientIp,
            verifiedPlayerId,
            corsHeaders
          )
        ) {
          return;
        }

        if (sessionCheckNeeded && sessionVerification && !sessionVerification.valid) {
          const status = sessionVerification.reason === 'player_mismatch' ? 403 : 401;
          sendJson(
            res,
            status,
            {
              ok: false,
              verified: false,
              error:
                sessionVerification.reason === 'player_mismatch'
                  ? 'Session token does not match playerId'
                  : 'Invalid or expired session token',
            },
            corsHeaders
          );
          return;
        }

        if (!body.receipt || typeof body.receipt !== 'object' || Array.isArray(body.receipt)) {
          sendJson(
            res,
            400,
            {
              ok: false,
              verified: false,
              error: 'Invalid receipt payload',
            },
            corsHeaders
          );
          return;
        }

        const resolvedPlayerId =
          verifiedPlayerId ?? (isValidPlayerId(rawPlayerId) ? rawPlayerId : undefined);

        const result = await billingVerifier.verifyReceipt({
          playerId: resolvedPlayerId,
          restoreCheck: body.restoreCheck === true,
          receipt: body.receipt as Record<string, unknown>,
        });

        const responseBody: Record<string, unknown> = {
          ok: result.ok,
          verified: result.verified,
        };
        if (result.duplicate) responseBody.duplicate = true;
        if (result.restored) responseBody.restored = true;
        if (result.mode) responseBody.mode = result.mode;
        if (result.bundleId) responseBody.bundleId = result.bundleId;
        if (result.playProductId) responseBody.playProductId = result.playProductId;
        if (result.orderId) responseBody.orderId = result.orderId;
        if (result.error) responseBody.error = result.error;

        sendJson(res, result.status, responseBody, corsHeaders);
        return;
      }

      if (serveStatic && (req.method === 'GET' || req.method === 'HEAD')) {
        let cleanRel: string;
        try {
          cleanRel = decodeURIComponent(url.pathname).replace(/^\/+/, '');
        } catch {
          sendJson(res, 400, { ok: false, error: 'Invalid URL encoding' }, corsHeaders);
          return;
        }
        const candidate = path.resolve(DIST_DIR, cleanRel || 'index.html');
        const inDist = candidate === DIST_DIR || candidate.startsWith(DIST_DIR + path.sep);
        const fileToServe =
          inDist && fs.existsSync(candidate) && fs.statSync(candidate).isFile()
            ? candidate
            : path.join(DIST_DIR, 'index.html');
        const ext = path.extname(fileToServe).toLowerCase();
        res.writeHead(200, {
          'Content-Type': MIME_TYPES[ext] || 'application/octet-stream',
          'Cache-Control': ext === '.html' ? 'no-cache' : 'public, max-age=86400',
        });
        if (req.method === 'HEAD') {
          res.end();
        } else {
          fs.createReadStream(fileToServe).pipe(res);
        }
        return;
      }

      sendJson(res, 404, { ok: false, error: 'Not found' }, corsHeaders);
    } catch {
      if (!res.headersSent && !res.writableEnded) {
        sendJson(res, 400, { ok: false, error: 'Bad request' }, corsHeaders);
      } else if (!res.writableEnded) {
        res.end();
      }
    }
  });

  const wss = new WebSocketServer({
    server,
    path: '/ws',
    maxPayload: WS_MAX_PAYLOAD_BYTES,
    handleProtocols: (protocols) => {
      for (const proto of protocols) {
        if (proto.startsWith('kubo-auth.')) return proto;
      }
      return false;
    },
    verifyClient: (info, done) => {
      if (!allowedOrigins) {
        done(true);
        return;
      }
      const rawOrigin = info.req.headers.origin;
      if (rawOrigin === undefined) {
        done(true);
        return;
      }
      const normalized = normalizeOrigin(rawOrigin);
      if (!normalized || !allowedOrigins.has(normalized)) {
        done(false, 403, 'Origin not allowed');
        return;
      }
      done(true);
    },
  });
  const aliveSockets = new WeakMap<import('ws').WebSocket, boolean>();

  wss.on('connection', (ws, req) => {
    aliveSockets.set(ws, true);
    ws.on('pong', () => {
      aliveSockets.set(ws, true);
    });
    ws.on('error', () => {
      // Ignore client socket errors after cleanup
    });

    // ADR-0002 / SEC-P0-01: Extract optional Sec-WebSocket-Protocol token at upgrade
    let authenticatedPlayerId: string | null = null;
    const rawProto = typeof req.headers['sec-websocket-protocol'] === 'string'
      ? req.headers['sec-websocket-protocol']
      : '';
    for (const part of rawProto.split(',').map((s) => s.trim())) {
      if (part.startsWith('kubo-auth.')) {
        const verified = sessionAuth.verifyToken(part.slice('kubo-auth.'.length));
        if (verified.valid && verified.playerId) {
          authenticatedPlayerId = verified.playerId.trim().toUpperCase();
        }
        break;
      }
    }

    const session = matchmaker.registerSocket(ws);
    const msgTimestamps: number[] = [];
    let overLimitCount = 0;

    ws.on('message', (data) => {
      if (ws.readyState !== ws.OPEN) return;
      const now = Date.now();
      const cutoff = now - WS_RATE_WINDOW_MS;
      while (msgTimestamps.length > 0 && msgTimestamps[0] <= cutoff) {
        msgTimestamps.shift();
      }
      if (msgTimestamps.length >= WS_RATE_MAX_MESSAGES) {
        overLimitCount += 1;
        if (msgTimestamps.length + overLimitCount >= WS_RATE_ABUSE_CLOSE_COUNT) {
          ws.close(1008, 'Rate limit exceeded');
        }
        return;
      }
      overLimitCount = 0;
      msgTimestamps.push(now);

      const rawText = data.toString();
      if (isSessionAuthRequired()) {
        let parsed: Record<string, unknown> | null = null;
        try {
          parsed = JSON.parse(rawText) as Record<string, unknown>;
        } catch {
          ws.close(1008, 'Invalid JSON');
          return;
        }
        const msgType = typeof parsed?.type === 'string' ? parsed.type : '';
        if (msgType === 'auth') {
          const token = typeof parsed?.token === 'string' ? parsed.token.trim() : '';
          const verified = sessionAuth.verifyToken(token);
          if (!verified.valid || !verified.playerId) {
            ws.close(1008, 'Invalid session token');
            return;
          }
          authenticatedPlayerId = verified.playerId.trim().toUpperCase();
          ws.send(JSON.stringify({ type: 'auth:ok', playerId: authenticatedPlayerId }));
          return;
        }
        if (!authenticatedPlayerId && msgType === 'hello' && typeof parsed?.sessionToken === 'string') {
          const verified = sessionAuth.verifyToken(parsed.sessionToken.trim());
          if (verified.valid && verified.playerId) {
            authenticatedPlayerId = verified.playerId.trim().toUpperCase();
          }
        }
        if (!authenticatedPlayerId) {
          ws.close(1008, 'Authentication required');
          return;
        }
        if (msgType === 'hello') {
          const requestedId = typeof parsed?.playerId === 'string' ? parsed.playerId.trim().toUpperCase() : '';
          if (requestedId && requestedId !== authenticatedPlayerId) {
            ws.close(1008, 'Player ID mismatch');
            return;
          }
        }
      }

      matchmaker.handleMessage(session, rawText);
    });
    ws.on('close', () => {
      matchmaker.handleDisconnect(session.sessionId);
    });
  });

  const heartbeatInterval = setInterval(() => {
    for (const ws of wss.clients) {
      if (aliveSockets.get(ws) === false) {
        ws.terminate();
        continue;
      }
      aliveSockets.set(ws, false);
      ws.ping();
    }
    matchmaker.pruneStaleState();
  }, HEARTBEAT_INTERVAL_MS);
  heartbeatInterval.unref?.();

  wss.on('close', () => {
    clearInterval(heartbeatInterval);
  });

  server.on('close', () => {
    clearInterval(heartbeatInterval);
    wss.close();
  });

  async function boot(listenPort = PORT, listenHost = HOST) {
    const [lbSynced, playersSynced, billingSynced, sessionDevicesSynced] = await Promise.all([
      leaderboard.syncFromCloud(),
      matchmaker.syncFromCloud(),
      billingVerifier.syncFromCloud(),
      sessionAuth.syncFromCloud(),
    ]);
    if (isCloudKvConfigured()) {
      console.log(
        `[KuboClash Cloud KV] Persistent storage active (leaderboard=${lbSynced}, players=${playersSynced}, billing=${billingSynced}, sessionDevices=${sessionDevicesSynced})`
      );
    }
    await new Promise<void>((resolve) => {
      server.listen(listenPort, listenHost, () => {
        console.log(
          `[KuboClash Server] HTTP & WebSocket listening on http://${listenHost}:${listenPort}`
        );
        resolve();
      });
    });
  }

  return {
    server,
    wss,
    leaderboard,
    matchmaker,
    billingVerifier,
    sessionAuth,
    rateLimiter,
    boot,
  };
}

if (!process.env.VITEST) {
  const app = createAppServer();
  void app.boot();
}
