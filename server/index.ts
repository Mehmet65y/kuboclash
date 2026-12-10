import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { WebSocketServer } from 'ws';
import { LeaderboardTab } from '../src/systems/leaderboard';
import { KUBO_PASS_GOLD_BUNDLE, TL_STORE_BUNDLES } from '../src/systems/storeBundles';
import { KUBO_PIGGY_BANK_BUNDLE } from '../src/systems/piggyBank';
import { isCloudKvConfigured } from './cloudKv';
import { LeaderboardStore } from './leaderboardStore';
import { Matchmaker } from './matchmaker';

const IS_PROD = process.argv.includes('--prod') || process.env.NODE_ENV === 'production';
const PORT = Number(process.env.PORT || 8787);
const HOST = process.env.HOST || (IS_PROD ? '0.0.0.0' : '127.0.0.1');
const DIST_DIR = path.resolve(process.cwd(), 'dist');
const PUBLIC_DIR = path.resolve(process.cwd(), 'public');
const SERVE_STATIC = (process.env.SERVE_STATIC !== 'false') && (IS_PROD || process.env.SERVE_STATIC === '1') && fs.existsSync(path.join(DIST_DIR, 'index.html'));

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

const leaderboard = new LeaderboardStore();
const matchmaker = new Matchmaker(leaderboard);
const usedBillingOrderIds = new Set<string>();

function sendJson(res: http.ServerResponse, status: number, body: unknown) {
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type',
  });
  res.end(JSON.stringify(body));
}

function readJsonBody(req: http.IncomingMessage): Promise<Record<string, unknown>> {
  return new Promise((resolve, reject) => {
    let raw = '';
    req.on('data', (chunk) => {
      raw += chunk;
      if (raw.length > 64_000) {
        reject(new Error('Body too large'));
      }
    });
    req.on('end', () => {
      try {
        resolve(raw ? (JSON.parse(raw) as Record<string, unknown>) : {});
      } catch (err) {
        reject(err);
      }
    });
    req.on('error', reject);
  });
}

const server = http.createServer(async (req, res) => {
  if (req.method === 'OPTIONS') {
    sendJson(res, 204, {});
    return;
  }

  const url = new URL(req.url || '/', `http://${req.headers.host || '127.0.0.1'}`);

  if (req.method === 'GET' && (url.pathname === '/privacy' || url.pathname === '/privacy.html')) {
    const file = fs.existsSync(path.join(PUBLIC_DIR, 'privacy.html'))
      ? path.join(PUBLIC_DIR, 'privacy.html')
      : path.join(DIST_DIR, 'privacy.html');
    if (fs.existsSync(file)) {
      res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'public, max-age=300' });
      fs.createReadStream(file).pipe(res);
      return;
    }
  }

  if (req.method === 'GET' && url.pathname === '/app-ads.txt') {
    const file = fs.existsSync(path.join(PUBLIC_DIR, 'app-ads.txt'))
      ? path.join(PUBLIC_DIR, 'app-ads.txt')
      : path.join(DIST_DIR, 'app-ads.txt');
    if (fs.existsSync(file)) {
      res.writeHead(200, { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'public, max-age=300' });
      fs.createReadStream(file).pipe(res);
      return;
    }
  }

  if (req.method === 'GET' && url.pathname === '/api/health') {
    const presence = matchmaker.getPresenceSnapshot();
    sendJson(res, 200, {
      ok: true,
      cloudPersistence: isCloudKvConfigured(),
      ...presence,
    });
    return;
  }

  if (req.method === 'GET' && url.pathname === '/api/vs/presence') {
    sendJson(res, 200, matchmaker.getPresenceSnapshot());
    return;
  }

  if (req.method === 'GET' && url.pathname === '/api/players/profile') {
    const playerId = url.searchParams.get('playerId') || '';
    const profile = matchmaker.getPlayerPublicProfile(playerId);
    if (!profile) {
      sendJson(res, 404, { ok: false, error: 'Oyuncu profili bulunamadı' });
      return;
    }
    sendJson(res, 200, { ok: true, profile });
    return;
  }

  if (req.method === 'GET' && url.pathname === '/api/leaderboard') {
    const tabParam = url.searchParams.get('tab');
    const tab: LeaderboardTab =
      tabParam === 'global' || tabParam === 'vs' ? tabParam : 'weekly';
    const playerId = url.searchParams.get('playerId') || undefined;
    sendJson(res, 200, leaderboard.getLeaderboard(tab, playerId));
    return;
  }

  if (req.method === 'POST' && url.pathname === '/api/leaderboard/submit') {
    try {
      const body = await readJsonBody(req);
      const result = leaderboard.submitClassicScore({
        playerId: String(body.playerId || 'local_player'),
        username: String(body.username || 'Oyuncu'),
        country: String(body.country || 'TR'),
        score: Number(body.score || 0),
      });
      sendJson(res, result.ok ? 200 : 400, result);
    } catch {
      sendJson(res, 400, { ok: false, error: 'Invalid JSON payload' });
    }
    return;
  }

  if (req.method === 'POST' && url.pathname === '/api/billing/verify') {
    try {
      const body = await readJsonBody(req);
      const receipt = (body.receipt ?? {}) as Record<string, unknown>;
      const productId = String(receipt.playProductId || '');
      const orderId = String(receipt.orderId || '').trim();
      const mode = String(receipt.mode || 'sandbox');
      const matched =
        productId === KUBO_PASS_GOLD_BUNDLE.playProductId
          ? KUBO_PASS_GOLD_BUNDLE
          : productId === KUBO_PIGGY_BANK_BUNDLE.playProductId
            ? KUBO_PIGGY_BANK_BUNDLE
            : TL_STORE_BUNDLES.find((b) => b.playProductId === productId);
      if (!matched || !orderId) {
        sendJson(res, 400, { ok: false, verified: false, error: 'Unknown product SKU or orderId' });
        return;
      }
      if (usedBillingOrderIds.has(orderId)) {
        sendJson(res, 409, { ok: false, verified: false, error: 'Order already verified' });
        return;
      }
      usedBillingOrderIds.add(orderId);
      // Production hook: verify purchaseToken via Google Play Developer API (androidpublisher v3)
      // using GOOGLE_PLAY_SERVICE_ACCOUNT_JSON when mode === 'google_play'.
      sendJson(res, 200, {
        ok: true,
        verified: true,
        mode,
        bundleId: matched.id,
        playProductId: matched.playProductId,
        orderId,
      });
    } catch {
      sendJson(res, 400, { ok: false, verified: false, error: 'Invalid JSON payload' });
    }
    return;
  }

  if (SERVE_STATIC && (req.method === 'GET' || req.method === 'HEAD')) {
    let cleanRel: string;
    try {
      cleanRel = decodeURIComponent(url.pathname).replace(/^\/+/, '');
    } catch {
      sendJson(res, 400, { ok: false, error: 'Invalid URL encoding' });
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

  sendJson(res, 404, { ok: false, error: 'Not found' });
});

const wss = new WebSocketServer({ server, path: '/ws' });
const HEARTBEAT_INTERVAL_MS = 30_000;
const aliveSockets = new WeakMap<import('ws').WebSocket, boolean>();

wss.on('connection', (ws) => {
  aliveSockets.set(ws, true);
  ws.on('pong', () => {
    aliveSockets.set(ws, true);
  });

  const session = matchmaker.registerSocket(ws);
  ws.on('message', (data) => {
    matchmaker.handleMessage(session, data.toString());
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

async function boot() {
  const [lbSynced, playersSynced] = await Promise.all([
    leaderboard.syncFromCloud(),
    matchmaker.syncFromCloud(),
  ]);
  if (isCloudKvConfigured()) {
    console.log(
      `[KuboClash Cloud KV] Persistent storage active (leaderboard=${lbSynced}, players=${playersSynced})`
    );
  }
  server.listen(PORT, HOST, () => {
    console.log(`[KuboClash Server] HTTP & WebSocket listening on http://${HOST}:${PORT}`);
  });
}

void boot();
