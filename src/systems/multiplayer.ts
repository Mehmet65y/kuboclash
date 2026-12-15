import { VsRewardResult, VsRoomMode } from '../engine/types';
import { PlayerProfile } from './economy';
import { LeaderboardEntry, LeaderboardTab } from './leaderboard';
import { isValidVsEmoteId, MmrFilterMode, VsArenaTier, VsEmoteId, VsOpenRoom } from './vsModes';

export interface PresenceSnapshot {
  totalOnline: number;
  activeMatches: number;
  onlineByTier: Record<string, number>;
  rooms: VsOpenRoom[];
  onlinePlayerIds?: string[];
  inMatchPlayerIds?: string[];
}

export interface LiveFriendInfo {
  id: string;
  username: string;
  country: string;
  vsRating: number;
  status: 'online' | 'in_match' | 'offline';
}

export interface RoomInvitePayload {
  roomCode: string;
  tierId: VsArenaTier['id'];
  isPrivate: boolean;
  from: {
    id: string;
    username: string;
    vsRating: number;
  };
}

export interface LiveOpponentInfo {
  playerId: string;
  username: string;
  country: string;
  vsRating: number;
  equippedCrown?: string;
}

export interface MatchFoundPayload {
  matchId: string;
  seed: number;
  tierId: VsArenaTier['id'];
  roomCode?: string;
  roomMode?: VsRoomMode;
  opponent: LiveOpponentInfo;
}

export interface PublicLeaderboardProfile {
  id: string;
  username: string;
  country: string;
  flag: string;
  vsRating: number;
  vsWins: number;
  weeklyScore: number | null;
  weeklyRank: number | null;
  globalBestScore: number | null;
  globalRank: number | null;
  vsRank: number | null;
  status: 'online' | 'in_match' | 'offline';
  isSeedBot: boolean;
}

export type MultiplayerEvent =
  | { type: 'connection'; connected: boolean }
  | { type: 'presence'; presence: PresenceSnapshot }
  | { type: 'vs:room_created'; room: VsOpenRoom }
  | { type: 'vs:room_joined'; room: VsOpenRoom }
  | { type: 'vs:room_guest_joined'; code: string; guest: LiveOpponentInfo }
  | { type: 'vs:room_guest_left'; code: string; guestName: string }
  | { type: 'vs:room_closed'; code: string; message: string }
  | ({ type: 'vs:match_found' } & MatchFoundPayload)
  | {
      type: 'vs:opponent_progress';
      matchId: string;
      score: number;
      eliminated: boolean;
      board?: string;
      linesCleared?: number;
      rescued?: boolean;
    }
  | {
      type: 'vs:match_resumed';
      matchId: string;
      seed?: number;
      tierId?: VsArenaTier['id'];
      roomCode?: string;
      roomMode?: VsRoomMode;
      remainingSeconds?: number;
      yourScore?: number;
      opponentScore?: number;
      opponentEliminated?: boolean;
      opponentBoard?: string;
      opponent?: LiveOpponentInfo;
      finished?: boolean;
    }
  | {
      type: 'vs:opponent_status';
      matchId: string;
      status: string;
      connected: boolean;
      graceSeconds?: number;
      message?: string;
    }
  | { type: 'vs:opponent_emote'; matchId: string; emoteId: VsEmoteId }
  | { type: 'vs:rematch_offered'; matchId: string; fromName: string }
  | { type: 'vs:rematch_declined'; matchId: string; message: string }
  | { type: 'vs:result'; matchId: string; reward: VsRewardResult; reason: string; opponentScore: number }
  | { type: 'vs:error'; message: string }
  | { type: 'friends:added'; player: LiveFriendInfo }
  | { type: 'friends:added_you'; from: LiveFriendInfo }
  | { type: 'friends:statuses'; friends: LiveFriendInfo[] }
  | { type: 'friends:error'; message: string }
  | ({ type: 'vs:room_invite' } & RoomInvitePayload)
  | { type: 'vs:invite_sent'; targetUsername: string; roomCode: string };

type Listener = (ev: MultiplayerEvent) => void;

function getApiBase(): string {
  const envUrl = (import.meta as unknown as { env?: Record<string, string> }).env?.VITE_API_URL;
  return envUrl ? envUrl.replace(/\/$/, '') : '';
}

function getWsUrl(): string {
  const envWs = (import.meta as unknown as { env?: Record<string, string> }).env?.VITE_WS_URL;
  if (envWs) return envWs;
  if (typeof window === 'undefined') return 'ws://127.0.0.1:8787/ws';
  const proto = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
  return `${proto}//${window.location.host}/ws`;
}

export class MultiplayerClient {
  private static readonly MAX_RECONNECT_ATTEMPTS = 10;
  private static readonly BASE_RECONNECT_MS = 1000;
  private static readonly MAX_RECONNECT_MS = 15_000;

  private ws: WebSocket | null = null;
  private listeners = new Set<Listener>();
  private reconnectTimer: number | null = null;
  private reconnectAttempts = 0;
  private manualDisconnect = false;
  private lastProfile: PlayerProfile | null = null;
  private lastHelloSignature: string | null = null;
  private onlineCleanup: (() => void) | null = null;
  private sessionTokens = new Map<string, { token: string; expiresAt: number }>();

  public connected = false;
  public presence: PresenceSnapshot | null = null;

  public subscribe(fn: Listener): () => void {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  }

  private emit(ev: MultiplayerEvent) {
    for (const fn of this.listeners) {
      try {
        fn(ev);
      } catch {
        // Isolate subscriber errors so other listeners continue to receive events
      }
    }
  }

  private getHelloSignature(profile: PlayerProfile): string {
    return [
      profile.id,
      profile.username,
      profile.country,
      profile.vsRating,
      profile.vsWins,
      profile.vsLossStreak ?? 0,
      profile.equippedCrown ?? '',
    ].join('|');
  }

  private ensureOnlineListener() {
    if (typeof window === 'undefined' || this.onlineCleanup) return;
    const onOnline = () => {
      if (this.manualDisconnect || !this.lastProfile) return;
      this.reconnectAttempts = 0;
      if (this.reconnectTimer !== null) {
        window.clearTimeout(this.reconnectTimer);
        this.reconnectTimer = null;
      }
      if (!this.ws || (this.ws.readyState !== WebSocket.OPEN && this.ws.readyState !== WebSocket.CONNECTING)) {
        this.connectInternal(this.lastProfile);
      }
    };
    window.addEventListener('online', onOnline);
    this.onlineCleanup = () => {
      window.removeEventListener('online', onOnline);
      this.onlineCleanup = null;
    };
  }

  public cleanupOnlineListener() {
    if (this.onlineCleanup) {
      this.onlineCleanup();
    }
  }

  public connect(profile: PlayerProfile) {
    this.lastProfile = profile;
    this.manualDisconnect = false;
    this.reconnectAttempts = 0;
    this.ensureOnlineListener();
    this.connectInternal(profile);
  }

  public syncProfile(profile: PlayerProfile) {
    this.lastProfile = profile;
    if (this.manualDisconnect) return;
    const nextSig = this.getHelloSignature(profile);
    if (this.ws && this.ws.readyState === WebSocket.OPEN && nextSig !== this.lastHelloSignature) {
      this.sendHello(profile);
    }
  }

  public disconnect() {
    this.manualDisconnect = true;
    this.reconnectAttempts = 0;
    this.lastHelloSignature = null;
    this.cleanupOnlineListener();
    if (typeof window !== 'undefined' && this.reconnectTimer !== null) {
      window.clearTimeout(this.reconnectTimer);
      this.reconnectTimer = null;
    }
    const ws = this.ws;
    this.ws = null;
    if (ws) {
      ws.onopen = null;
      ws.onmessage = null;
      ws.onclose = null;
      ws.onerror = null;
      try {
        ws.close();
      } catch {
        // Ignore close errors
      }
    }
    if (this.connected) {
      this.connected = false;
      this.emit({ type: 'connection', connected: false });
    }
  }

  private connectInternal(profile: PlayerProfile) {
    if (typeof window === 'undefined' || typeof WebSocket === 'undefined') return;

    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      this.sendHello(profile);
      return;
    }
    if (this.ws && this.ws.readyState === WebSocket.CONNECTING) return;

    try {
      const ws = new WebSocket(getWsUrl());
      this.ws = ws;

      ws.onopen = () => {
        this.reconnectAttempts = 0;
        this.connected = true;
        this.emit({ type: 'connection', connected: true });
        if (this.lastProfile) {
          this.sendHello(this.lastProfile);
        }
      };

      ws.onmessage = (event) => {
        try {
          const data = JSON.parse(String(event.data)) as Record<string, unknown>;
          this.handleIncoming(data);
        } catch {
          // Ignore malformed frames
        }
      };

      ws.onclose = () => {
        this.connected = false;
        this.ws = null;
        this.emit({ type: 'connection', connected: false });
        this.scheduleReconnect();
      };

      ws.onerror = () => {
        // onclose will handle cleanup and reconnect
      };
    } catch {
      this.scheduleReconnect();
    }
  }

  private scheduleReconnect() {
    if (
      typeof window === 'undefined' ||
      this.manualDisconnect ||
      this.reconnectTimer !== null ||
      !this.lastProfile ||
      this.reconnectAttempts >= MultiplayerClient.MAX_RECONNECT_ATTEMPTS
    ) {
      return;
    }
    const delay = Math.min(
      MultiplayerClient.MAX_RECONNECT_MS,
      MultiplayerClient.BASE_RECONNECT_MS * 2 ** this.reconnectAttempts
    );
    this.reconnectAttempts += 1;
    this.reconnectTimer = window.setTimeout(() => {
      this.reconnectTimer = null;
      if (!this.manualDisconnect && this.lastProfile) {
        this.connectInternal(this.lastProfile);
      }
    }, delay);
  }

  private handleIncoming(data: Record<string, unknown>) {
    const type = String(data.type || '');
    if (type === 'welcome' || type === 'presence') {
      const presence = data.presence as PresenceSnapshot | undefined;
      if (presence) {
        this.presence = presence;
        this.emit({ type: 'presence', presence });
      }
      return;
    }
    if (type === 'vs:room_created') {
      this.emit({ type: 'vs:room_created', room: data.room as VsOpenRoom });
      return;
    }
    if (type === 'vs:room_joined') {
      this.emit({ type: 'vs:room_joined', room: data.room as VsOpenRoom });
      return;
    }
    if (type === 'vs:room_guest_joined' && data.guest) {
      this.emit({
        type: 'vs:room_guest_joined',
        code: String(data.code || ''),
        guest: data.guest as LiveOpponentInfo,
      });
      return;
    }
    if (type === 'vs:room_guest_left') {
      this.emit({
        type: 'vs:room_guest_left',
        code: String(data.code || ''),
        guestName: String(data.guestName || 'Oyuncu'),
      });
      return;
    }
    if (type === 'vs:room_closed') {
      this.emit({
        type: 'vs:room_closed',
        code: String(data.code || ''),
        message: String(data.message || 'Oda kapatıldı.'),
      });
      return;
    }
    if (type === 'vs:match_found') {
      this.emit({
        type: 'vs:match_found',
        matchId: String(data.matchId),
        seed: Number(data.seed),
        tierId: data.tierId as VsArenaTier['id'],
        roomCode: data.roomCode ? String(data.roomCode) : undefined,
        roomMode:
          data.roomMode === 'ranked' || data.roomMode === 'public_room' || data.roomMode === 'private_room'
            ? data.roomMode
            : undefined,
        opponent: data.opponent as LiveOpponentInfo,
      });
      return;
    }
    if (type === 'vs:opponent_progress') {
      this.emit({
        type: 'vs:opponent_progress',
        matchId: String(data.matchId),
        score: Number(data.score),
        eliminated: Boolean(data.eliminated),
        board: typeof data.board === 'string' ? data.board : undefined,
        linesCleared: typeof data.linesCleared === 'number' ? data.linesCleared : undefined,
        rescued: Boolean(data.rescued),
      });
      return;
    }
    if (type === 'vs:match_resumed') {
      const rawRemSec =
        typeof data.remainingSeconds === 'number'
          ? data.remainingSeconds
          : typeof data.remainingMs === 'number'
            ? Math.ceil(data.remainingMs / 1000)
            : undefined;
      this.emit({
        type: 'vs:match_resumed',
        matchId: String(data.matchId || ''),
        seed: typeof data.seed === 'number' ? data.seed : undefined,
        tierId: typeof data.tierId === 'string' ? (data.tierId as VsArenaTier['id']) : undefined,
        roomCode: data.roomCode ? String(data.roomCode) : undefined,
        roomMode:
          data.roomMode === 'ranked' || data.roomMode === 'public_room' || data.roomMode === 'private_room'
            ? data.roomMode
            : undefined,
        remainingSeconds: rawRemSec,
        yourScore:
          typeof data.yourScore === 'number'
            ? data.yourScore
            : typeof data.score === 'number'
              ? data.score
              : undefined,
        opponentScore: typeof data.opponentScore === 'number' ? data.opponentScore : undefined,
        opponentEliminated: typeof data.opponentEliminated === 'boolean' ? data.opponentEliminated : undefined,
        opponentBoard: typeof data.opponentBoard === 'string' ? data.opponentBoard : undefined,
        opponent: data.opponent ? (data.opponent as LiveOpponentInfo) : undefined,
        finished: typeof data.finished === 'boolean' ? data.finished : undefined,
      });
      return;
    }
    if (type === 'vs:opponent_status') {
      const rawStatus = String(data.status || (data.connected === false ? 'disconnected' : 'online'));
      const isConnected =
        typeof data.connected === 'boolean'
          ? data.connected
          : rawStatus !== 'disconnected' && rawStatus !== 'offline';
      this.emit({
        type: 'vs:opponent_status',
        matchId: String(data.matchId || ''),
        status: rawStatus,
        connected: isConnected,
        graceSeconds: typeof data.graceSeconds === 'number' ? data.graceSeconds : undefined,
        message: typeof data.message === 'string' ? data.message : undefined,
      });
      return;
    }
    if (type === 'vs:opponent_emote' && isValidVsEmoteId(data.emoteId)) {
      this.emit({
        type: 'vs:opponent_emote',
        matchId: String(data.matchId || ''),
        emoteId: data.emoteId,
      });
      return;
    }
    if (type === 'vs:rematch_offered') {
      this.emit({
        type: 'vs:rematch_offered',
        matchId: String(data.matchId || ''),
        fromName: String(data.fromName || 'Rakip'),
      });
      return;
    }
    if (type === 'vs:rematch_declined') {
      this.emit({
        type: 'vs:rematch_declined',
        matchId: String(data.matchId || ''),
        message: String(data.message || 'Rövanş iptal edildi.'),
      });
      return;
    }
    if (type === 'vs:result') {
      this.emit({
        type: 'vs:result',
        matchId: String(data.matchId),
        reward: data.reward as VsRewardResult,
        reason: String(data.reason || ''),
        opponentScore: Number(data.opponentScore || 0),
      });
      return;
    }
    if (type === 'vs:error') {
      this.emit({ type: 'vs:error', message: String(data.message || 'Sunucu hatası') });
      return;
    }
    if (type === 'friends:added' && data.player) {
      this.emit({ type: 'friends:added', player: data.player as LiveFriendInfo });
      return;
    }
    if (type === 'friends:added_you' && data.from) {
      this.emit({ type: 'friends:added_you', from: data.from as LiveFriendInfo });
      return;
    }
    if (type === 'friends:statuses' && Array.isArray(data.friends)) {
      this.emit({ type: 'friends:statuses', friends: data.friends as LiveFriendInfo[] });
      return;
    }
    if (type === 'friends:error') {
      this.emit({ type: 'friends:error', message: String(data.message || 'Arkadaş eklenemedi') });
      return;
    }
    if (type === 'vs:room_invite' && data.from) {
      this.emit({
        type: 'vs:room_invite',
        roomCode: String(data.roomCode || ''),
        tierId: data.tierId as VsArenaTier['id'],
        isPrivate: Boolean(data.isPrivate),
        from: data.from as RoomInvitePayload['from'],
      });
      return;
    }
    if (type === 'vs:invite_sent') {
      this.emit({
        type: 'vs:invite_sent',
        targetUsername: String(data.targetUsername || 'Arkadaş'),
        roomCode: String(data.roomCode || ''),
      });
    }
  }

  private send(payload: unknown) {
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify(payload));
    }
  }

  private sendHello(profile: PlayerProfile) {
    this.lastHelloSignature = this.getHelloSignature(profile);
    this.send({
      type: 'hello',
      playerId: profile.id,
      username: profile.username,
      country: profile.country,
      vsRating: profile.vsRating,
      vsWins: profile.vsWins,
      vsLossStreak: profile.vsLossStreak ?? 0,
      equippedCrown: profile.equippedCrown ?? '',
    });
  }

  public joinQueue(tierId: VsArenaTier['id'], mmrFilter: MmrFilterMode) {
    this.send({ type: 'vs:queue_join', tierId, mmrFilter });
  }

  public leaveQueue() {
    this.send({ type: 'vs:queue_leave' });
  }

  public createRoom(tierId: VsArenaTier['id'], isPrivate = false) {
    this.send({ type: 'vs:room_create', tierId, isPrivate });
  }

  public joinRoom(code: string) {
    this.send({ type: 'vs:room_join', code });
  }

  public leaveRoom() {
    this.send({ type: 'vs:room_leave' });
  }

  public startRoomMatch(code?: string) {
    this.send({ type: 'vs:room_start', ...(code ? { code } : {}) });
  }

  public sendProgress(
    score: number,
    eliminated = false,
    rescue = false,
    board?: string,
    linesCleared = 0
  ) {
    this.send({
      type: 'vs:progress',
      score,
      eliminated,
      ...(rescue ? { rescue: true } : {}),
      ...(board ? { board } : {}),
      ...(linesCleared > 0 ? { linesCleared } : {}),
    });
  }

  public sendEmote(emoteId: VsEmoteId) {
    this.send({ type: 'vs:emote', emoteId });
  }

  public requestRematch(matchId: string) {
    this.send({ type: 'vs:rematch_request', matchId });
  }

  public declineRematch(matchId: string) {
    this.send({ type: 'vs:rematch_decline', matchId });
  }

  public sendFinish(score: number, eliminated = false) {
    this.send({ type: 'vs:finish', score, eliminated });
  }

  public sendForfeit() {
    this.send({ type: 'vs:forfeit' });
  }

  public addFriend(targetId: string) {
    this.send({ type: 'friends:add', targetId });
  }

  public syncFriends(friendIds: string[]) {
    if (friendIds.length === 0) return;
    this.send({ type: 'friends:sync', friendIds });
  }

  public inviteFriendToRoom(targetPlayerId: string, roomCode: string) {
    this.send({ type: 'vs:invite_friend', targetPlayerId, roomCode });
  }

  public async fetchLeaderboard(tab: LeaderboardTab, playerId: string): Promise<LeaderboardEntry[] | null> {
    try {
      const res = await fetch(
        `${getApiBase()}/api/leaderboard?tab=${encodeURIComponent(tab)}&playerId=${encodeURIComponent(playerId)}`
      );
      if (!res.ok) return null;
      const data = (await res.json()) as { entries?: LeaderboardEntry[] };
      return Array.isArray(data.entries) ? data.entries : null;
    } catch {
      return null;
    }
  }

  public async fetchPlayerProfile(playerId: string): Promise<PublicLeaderboardProfile | null> {
    try {
      const res = await fetch(
        `${getApiBase()}/api/players/profile?playerId=${encodeURIComponent(playerId)}`
      );
      if (!res.ok) return null;
      const data = (await res.json()) as { ok?: boolean; profile?: PublicLeaderboardProfile };
      return data.ok && data.profile ? data.profile : null;
    } catch {
      return null;
    }
  }

  private static readonly SESSION_TOKEN_TTL_MS = 14 * 60 * 1000;
  private static readonly SESSION_REFRESH_BUFFER_MS = 60 * 1000;

  private decodeTokenExpiry(token: string): number {
    const fallback = Date.now() + MultiplayerClient.SESSION_TOKEN_TTL_MS;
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

  private async getSessionToken(playerId: string, forceRefresh = false): Promise<string | null> {
    if (!playerId) return null;
    if (!forceRefresh) {
      const cached = this.sessionTokens.get(playerId);
      if (cached && cached.expiresAt - Date.now() > MultiplayerClient.SESSION_REFRESH_BUFFER_MS) {
        return cached.token;
      }
    }
    this.sessionTokens.delete(playerId);
    try {
      const res = await fetch(`${getApiBase()}/api/session`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ playerId }),
      });
      if (!res.ok) return null;
      const data = (await res.json().catch(() => null)) as {
        token?: string;
        sessionToken?: string;
        session?: string;
      } | null;
      const token = data?.token ?? data?.sessionToken ?? data?.session ?? null;
      if (typeof token === 'string' && token.length > 0) {
        this.sessionTokens.set(playerId, {
          token,
          expiresAt: this.decodeTokenExpiry(token),
        });
        return token;
      }
      return null;
    } catch {
      return null;
    }
  }

  public async submitClassicScore(profile: PlayerProfile, score: number): Promise<void> {
    const postScore = async (sessionToken: string | null) => {
      const headers: Record<string, string> = { 'Content-Type': 'application/json' };
      if (sessionToken) {
        headers['X-Kubo-Session'] = sessionToken;
      }
      return fetch(`${getApiBase()}/api/leaderboard/submit`, {
        method: 'POST',
        headers,
        body: JSON.stringify({
          playerId: profile.id,
          username: profile.username,
          country: profile.country,
          score,
        }),
      });
    };

    try {
      const sessionToken = await this.getSessionToken(profile.id);
      const res = await postScore(sessionToken);
      if (res.status === 401) {
        this.sessionTokens.delete(profile.id);
        const freshToken = await this.getSessionToken(profile.id, true);
        if (freshToken) {
          await postScore(freshToken);
        }
      }
    } catch {
      // Offline fallback: score is already persisted locally
    }
  }
}

export const multiplayer = new MultiplayerClient();
