import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import type { WebSocket } from 'ws';
import { calculateVsReward } from '../src/engine/scoring';
import type { VsRoomMode } from '../src/engine/types';
import {
  getMmrOptionById,
  getVsTierById,
  isValidVsEmoteId,
  MmrFilterMode,
  VS_ARENA_TIERS,
  VsArenaTier,
  VsEmoteId,
  VsOpenRoom,
} from '../src/systems/vsModes';
import { CloudKvConfig, cloudKvGet, cloudKvSet, isCloudKvConfigured } from './cloudKv';
import { LeaderboardStore } from './leaderboardStore';
import { isValidPlayerId, normalizePlayerIdKey } from './sessionAuth';

interface DirectoryPlayer {
  id: string;
  username: string;
  country: string;
  vsRating: number;
  vsWins?: number;
  vsLossStreak?: number;
  lastSeenAt: number;
}

export interface ClientSession {
  sessionId: string;
  ws: WebSocket;
  playerId: string;
  username: string;
  country: string;
  vsRating: number;
  vsWins: number;
  vsLossStreak: number;
  equippedCrown?: string;
  queueTierId: VsArenaTier['id'] | null;
  mmrFilter: MmrFilterMode;
  roomCode: string | null;
  matchId: string | null;
}

interface RoomRecord {
  code: string;
  hostSessionId: string;
  hostPlayerId: string;
  hostName: string;
  hostRating: number;
  tierId: VsArenaTier['id'];
  isPrivate: boolean;
  createdAt: number;
  guestSessionId?: string;
  guestPlayerId?: string;
  guestName?: string;
  guestRating?: number;
  guestCountry?: string;
}

interface MatchParticipant {
  sessionId: string;
  playerId: string;
  username: string;
  country: string;
  vsRating: number;
  vsWins: number;
  vsLossStreak: number;
  score: number;
  rescuesUsed: number;
  finished: boolean;
  eliminated: boolean;
  mmrFilter: MmrFilterMode;
  lastEmoteAt?: number;
  disconnected?: boolean;
}

export interface MatchmakerOptions {
  disconnectGraceMs?: number;
}

interface RecentMatchRecord {
  matchId: string;
  tier: VsArenaTier;
  roomCode?: string;
  isPrivateRoom: boolean;
  endedAt: number;
  players: [string, string];
  acceptedSessionIds: Set<string>;
}

interface ActiveMatch {
  matchId: string;
  seed: number;
  tier: VsArenaTier;
  roomCode?: string;
  isPrivateRoom: boolean;
  roomMode: VsRoomMode;
  startedAt: number;
  ended: boolean;
  players: [MatchParticipant, MatchParticipant];
}

export class Matchmaker {
  private sessions = new Map<string, ClientSession>();
  private rooms = new Map<string, RoomRecord>();
  private matches = new Map<string, ActiveMatch>();
  private recentMatches = new Map<string, RecentMatchRecord>();
  private disconnectTimers = new Map<string, ReturnType<typeof setTimeout>>();
  private directory = new Map<string, DirectoryPlayer>();
  private directoryFile: string;
  private playersCloudKey = 'kuboclash:players:v1';
  private cloudConfig?: Partial<CloudKvConfig>;
  private readonly disconnectGraceMs: number;

  constructor(
    private leaderboard: LeaderboardStore,
    directoryFile?: string,
    cloudConfig?: Partial<CloudKvConfig>,
    options?: MatchmakerOptions
  ) {
    this.directoryFile = directoryFile ?? path.resolve(process.cwd(), 'server', 'data', 'players.json');
    this.cloudConfig = cloudConfig;
    const rawGrace = options?.disconnectGraceMs;
    this.disconnectGraceMs =
      typeof rawGrace === 'number' && Number.isFinite(rawGrace) && rawGrace >= 0
        ? Math.floor(rawGrace)
        : 12_000;
    this.loadDirectory();
  }

  public destroy(): void {
    for (const timer of this.disconnectTimers.values()) {
      clearTimeout(timer);
    }
    this.disconnectTimers.clear();
  }

  public async syncFromCloud(): Promise<boolean> {
    if (!isCloudKvConfigured(this.cloudConfig)) return false;
    const remote = await cloudKvGet<DirectoryPlayer[]>(this.playersCloudKey, this.cloudConfig);
    if (Array.isArray(remote)) {
      for (const item of remote) {
        if (item && typeof item.id === 'string') {
          this.directory.set(item.id.toUpperCase(), item);
        }
      }
      this.writeDirectoryFile();
      return true;
    }
    await cloudKvSet(this.playersCloudKey, Array.from(this.directory.values()), this.cloudConfig);
    return true;
  }

  private loadDirectory() {
    try {
      if (fs.existsSync(this.directoryFile)) {
        const raw = fs.readFileSync(this.directoryFile, 'utf-8');
        const parsed = JSON.parse(raw) as DirectoryPlayer[];
        if (Array.isArray(parsed)) {
          for (const item of parsed) {
            if (item && typeof item.id === 'string') {
              this.directory.set(item.id.toUpperCase(), item);
            }
          }
        }
      }
    } catch {
      // Ignore corrupt directory file
    }
  }

  private writeDirectoryFile() {
    try {
      fs.mkdirSync(path.dirname(this.directoryFile), { recursive: true });
      fs.writeFileSync(
        this.directoryFile,
        JSON.stringify(Array.from(this.directory.values()), null, 2),
        'utf-8'
      );
    } catch {
      // Ignore write errors
    }
  }

  private saveDirectory() {
    this.writeDirectoryFile();
    if (isCloudKvConfigured(this.cloudConfig)) {
      void cloudKvSet(
        this.playersCloudKey,
        Array.from(this.directory.values()),
        this.cloudConfig
      );
    }
  }

  private upsertDirectory(session: ClientSession) {
    const key = normalizePlayerIdKey(session.playerId);
    if (!key) return;
    this.directory.set(key, {
      id: key,
      username: session.username,
      country: session.country,
      vsRating: session.vsRating,
      vsWins: session.vsWins,
      vsLossStreak: session.vsLossStreak,
      lastSeenAt: Date.now(),
    });
    this.saveDirectory();
  }

  private findSessionByPlayerId(playerId: string): ClientSession | null {
    const key = playerId.trim().toUpperCase();
    for (const s of this.sessions.values()) {
      if (s.playerId.trim().toUpperCase() === key) return s;
    }
    return null;
  }

  private getPlayerStatus(playerId: string): 'online' | 'in_match' | 'offline' {
    const sess = this.findSessionByPlayerId(playerId);
    if (!sess) return 'offline';
    return sess.matchId ? 'in_match' : 'online';
  }

  public registerSocket(ws: WebSocket): ClientSession {
    const sessionId = crypto.randomUUID();
    const session: ClientSession = {
      sessionId,
      ws,
      playerId: `guest_${sessionId.slice(0, 8)}`,
      username: 'Oyuncu',
      country: 'TR',
      vsRating: 150,
      vsWins: 0,
      vsLossStreak: 0,
      queueTierId: null,
      mmrFilter: 'same_league',
      roomCode: null,
      matchId: null,
    };
    this.sessions.set(sessionId, session);
    return session;
  }

  public handleDisconnect(sessionId: string) {
    const session = this.sessions.get(sessionId);
    if (!session) return;

    this.leaveRoomAndQueue(session);

    if (session.matchId) {
      const match = this.matches.get(session.matchId);
      if (match && !match.ended) {
        const player = match.players.find((p) => p.sessionId === sessionId);
        if (player) {
          this.beginDisconnectGrace(match, player, sessionId);
        }
      }
    }

    for (const [mId, recent] of this.recentMatches.entries()) {
      if (recent.players.includes(sessionId)) {
        const otherId = recent.players.find((id) => id !== sessionId);
        const otherSession = otherId ? this.sessions.get(otherId) : undefined;
        if (otherSession && recent.acceptedSessionIds.size > 0) {
          this.send(otherSession, {
            type: 'vs:rematch_declined',
            matchId: mId,
            message: 'Rakip bağlantısı koptu.',
          });
        }
        this.recentMatches.delete(mId);
      }
    }

    this.sessions.delete(sessionId);
    this.broadcastPresence();
  }

  public handleMessage(session: ClientSession, raw: string) {
    let msg: Record<string, unknown>;
    try {
      msg = JSON.parse(raw) as Record<string, unknown>;
    } catch {
      return;
    }

    const type = String(msg.type || '');
    switch (type) {
      case 'hello': {
        const requestedId = typeof msg.playerId === 'string' ? msg.playerId.trim().toUpperCase() : '';
        if (requestedId && isValidPlayerId(requestedId)) {
          session.playerId = requestedId;
        } else {
          session.playerId = session.playerId.trim().toUpperCase();
        }
        const cleanUsername =
          typeof msg.username === 'string'
            ? msg.username.replace(/[\u0000-\u001f\u007f<>]/g, '').trim().slice(0, 20)
            : '';
        if (cleanUsername) {
          session.username = cleanUsername;
        }
        const cleanCountry =
          typeof msg.country === 'string'
            ? msg.country.trim().toUpperCase().replace(/[^A-Z]/g, '').slice(0, 6)
            : '';
        if (cleanCountry) {
          session.country = cleanCountry;
        }

        const playerKey = normalizePlayerIdKey(session.playerId);
        const knownVs = this.leaderboard.getVsPlayer(session.playerId);
        const knownDir = this.directory.get(playerKey);
        if (knownVs) {
          session.vsRating = Math.max(0, Math.floor(knownVs.vsRating));
          session.vsWins = Math.max(0, Math.floor(knownVs.vsWins));
          session.vsLossStreak = Math.max(0, Math.floor(knownDir?.vsLossStreak ?? 0));
        } else if (knownDir) {
          session.vsRating = Math.max(0, Math.floor(knownDir.vsRating));
          session.vsWins = Math.max(0, Math.floor(knownDir.vsWins ?? 0));
          session.vsLossStreak = Math.max(0, Math.floor(knownDir.vsLossStreak ?? 0));
        } else {
          const rawRating = Number(msg.vsRating);
          session.vsRating = Number.isFinite(rawRating)
            ? Math.min(150, Math.max(0, Math.floor(rawRating)))
            : 150;
          session.vsWins = 0;
          session.vsLossStreak = 0;
        }

        const rawCrown = typeof msg.equippedCrown === 'string' ? msg.equippedCrown.trim().slice(0, 40) : '';
        session.equippedCrown = rawCrown || undefined;
        this.upsertDirectory(session);
        this.leaderboard.submitVsRating({
          playerId: session.playerId,
          username: session.username,
          country: session.country,
          vsRating: session.vsRating,
          vsWins: session.vsWins,
        });

        const resumedContext = this.tryResumeMatchOnHello(session);

        this.send(session, { type: 'welcome', sessionId: session.sessionId, presence: this.getPresenceSnapshot() });
        this.broadcastProfileUpdate(session);
        this.broadcastPresence();

        if (resumedContext) {
          this.sendMatchResumed(session, resumedContext.match, resumedContext.player, resumedContext.opp);
        }
        break;
      }

      case 'friends:add': {
        const targetId = String(msg.targetId || '').trim().toUpperCase();
        if (!targetId) {
          this.send(session, { type: 'friends:error', message: 'Geçerli bir Oyuncu ID gir (ör. KC-7F4A29).' });
          return;
        }
        if (targetId === session.playerId.toUpperCase()) {
          this.send(session, { type: 'friends:error', message: 'Kendi oyuncu ID\'ni arkadaş olarak ekleyemezsin.' });
          return;
        }
        const liveTarget = this.findSessionByPlayerId(targetId);
        const dirEntry = this.directory.get(targetId);
        if (!liveTarget && !dirEntry) {
          this.send(session, {
            type: 'friends:error',
            message: `${targetId} ID'li oyuncu bulunamadı. Arkadaşının oyuna en az bir kez bağlanmış olması gerekir.`,
          });
          return;
        }

        const resolved = {
          id: targetId,
          username: liveTarget?.username ?? dirEntry!.username,
          country: liveTarget?.country ?? dirEntry!.country,
          vsRating: liveTarget?.vsRating ?? dirEntry!.vsRating,
          status: this.getPlayerStatus(targetId),
        };
        this.send(session, { type: 'friends:added', player: resolved });

        if (liveTarget) {
          this.send(liveTarget, {
            type: 'friends:added_you',
            from: {
              id: session.playerId,
              username: session.username,
              country: session.country,
              vsRating: session.vsRating,
              status: this.getPlayerStatus(session.playerId),
            },
          });
        }
        break;
      }

      case 'friends:sync': {
        const ids = Array.isArray(msg.friendIds) ? msg.friendIds.map((x) => String(x).trim().toUpperCase()) : [];
        const updates = ids
          .map((id) => {
            const live = this.findSessionByPlayerId(id);
            const dir = this.directory.get(id);
            if (!live && !dir) return null;
            return {
              id,
              username: live?.username ?? dir!.username,
              country: live?.country ?? dir!.country,
              vsRating: live?.vsRating ?? dir!.vsRating,
              status: this.getPlayerStatus(id),
            };
          })
          .filter(Boolean);
        this.send(session, { type: 'friends:statuses', friends: updates });
        break;
      }

      case 'vs:invite_friend': {
        const targetPlayerId = String(msg.targetPlayerId || '').trim().toUpperCase();
        const code = String(msg.roomCode || session.roomCode || '').trim().toUpperCase();
        const room = this.rooms.get(code);
        if (!room || room.hostSessionId !== session.sessionId) {
          this.send(session, { type: 'vs:error', message: 'Önce aktif bir oda oluşturmalısın.' });
          return;
        }
        const target = this.findSessionByPlayerId(targetPlayerId);
        if (!target) {
          this.send(session, { type: 'vs:error', message: 'Arkadaşın şu an çevrimdışı.' });
          return;
        }
        if (target.matchId) {
          this.send(session, { type: 'vs:error', message: `${target.username} şu an başka bir maçta.` });
          return;
        }
        this.send(target, {
          type: 'vs:room_invite',
          roomCode: room.code,
          tierId: room.tierId,
          isPrivate: room.isPrivate,
          from: {
            id: session.playerId,
            username: session.username,
            vsRating: session.vsRating,
          },
        });
        this.send(session, {
          type: 'vs:invite_sent',
          targetUsername: target.username,
          roomCode: room.code,
        });
        break;
      }

      case 'vs:queue_join': {
        const tier = this.resolveRequestedTier(msg.tierId);
        if (!this.ensureTierMmrEligible(session, tier)) {
          return;
        }
        const mmrFilter: MmrFilterMode =
          msg.mmrFilter === 'any' || msg.mmrFilter === 'higher_challenge'
            ? msg.mmrFilter
            : 'same_league';
        this.leaveRoomAndQueue(session);
        session.queueTierId = tier.id;
        session.mmrFilter = mmrFilter;
        this.tryPairQueue(session);
        this.broadcastPresence();
        break;
      }

      case 'vs:queue_leave': {
        session.queueTierId = null;
        this.broadcastPresence();
        break;
      }

      case 'vs:room_create': {
        const tier = this.resolveRequestedTier(msg.tierId);
        if (!this.ensureTierMmrEligible(session, tier)) {
          return;
        }
        const isPrivate = Boolean(msg.isPrivate);
        this.leaveRoomAndQueue(session);
        const code = this.generateUniqueRoomCode();
        const room: RoomRecord = {
          code,
          hostSessionId: session.sessionId,
          hostPlayerId: session.playerId,
          hostName: session.username,
          hostRating: session.vsRating,
          tierId: tier.id,
          isPrivate,
          createdAt: Date.now(),
        };
        this.rooms.set(code, room);
        session.roomCode = code;
        this.send(session, {
          type: 'vs:room_created',
          room: this.toPublicRoom(room),
        });
        this.broadcastPresence();
        break;
      }

      case 'vs:room_join': {
        const code = String(msg.code || '').trim().toUpperCase();
        const room = this.rooms.get(code);
        if (!room) {
          this.send(session, { type: 'vs:error', message: `Oda ${code} bulunamadı veya doldu.` });
          return;
        }
        const host = this.sessions.get(room.hostSessionId);
        if (
          !host ||
          host.sessionId === session.sessionId ||
          host.playerId.trim().toUpperCase() === session.playerId.trim().toUpperCase()
        ) {
          this.send(session, { type: 'vs:error', message: 'Kendi odana katılamazsın.' });
          return;
        }
        if (room.guestSessionId && room.guestSessionId !== session.sessionId) {
          this.send(session, { type: 'vs:error', message: `Oda ${code} şu anda dolu (2/2).` });
          return;
        }
        this.leaveRoomAndQueue(session);
        room.guestSessionId = session.sessionId;
        room.guestPlayerId = session.playerId;
        room.guestName = session.username;
        room.guestRating = session.vsRating;
        room.guestCountry = session.country;
        session.roomCode = code;

        this.send(host, {
          type: 'vs:room_guest_joined',
          code: room.code,
          guest: {
            playerId: session.playerId,
            username: session.username,
            country: session.country,
            vsRating: session.vsRating,
            equippedCrown: session.equippedCrown,
          },
        });
        this.send(session, {
          type: 'vs:room_joined',
          room: this.toPublicRoom(room),
        });
        this.broadcastPresence();
        break;
      }

      case 'vs:room_start': {
        const code = String(msg.code || session.roomCode || '').trim().toUpperCase();
        const room = this.rooms.get(code);
        if (!room || room.hostSessionId !== session.sessionId) {
          this.send(session, { type: 'vs:error', message: 'Sadece oda kurucusu maçı başlatabilir.' });
          return;
        }
        if (!room.guestSessionId) {
          this.send(session, { type: 'vs:error', message: 'Başlatmak için odaya bir oyuncunun katılması gerekiyor.' });
          return;
        }
        const guest = this.sessions.get(room.guestSessionId);
        if (!guest) {
          room.guestSessionId = undefined;
          room.guestPlayerId = undefined;
          room.guestName = undefined;
          room.guestRating = undefined;
          room.guestCountry = undefined;
          this.send(session, { type: 'vs:error', message: 'Rakip odadan ayrıldı, yeni oyuncu bekleniyor.' });
          this.broadcastPresence();
          return;
        }
        this.rooms.delete(code);
        session.roomCode = null;
        guest.roomCode = null;
        this.startMatch(session, guest, room.tierId, code, room.isPrivate);
        this.broadcastPresence();
        break;
      }

      case 'vs:room_leave': {
        if (session.roomCode) {
          this.leaveRoomAndQueue(session);
          this.broadcastPresence();
        }
        break;
      }

      case 'vs:progress': {
        if (!session.matchId) return;
        const match = this.matches.get(session.matchId);
        if (!match || match.ended) return;

        const me = match.players.find((p) => p.sessionId === session.sessionId);
        const opp = match.players.find((p) => p.sessionId !== session.sessionId);
        if (!me || !opp) return;

        const validated = this.parseValidatedMatchScore(match, me, msg.score);
        if (!validated.ok) {
          return;
        }
        const { score: incomingScore, elapsedSec } = validated;
        const usedRescue = Boolean(msg.rescue) && me.rescuesUsed === 0;
        if (usedRescue) {
          me.rescuesUsed = 1;
          me.score = incomingScore;
        } else {
          me.score = Math.max(me.score, incomingScore);
        }
        me.eliminated = Boolean(msg.eliminated);

        const board =
          typeof msg.board === 'string' && msg.board.length === 64
            ? msg.board
            : undefined;
        const linesCleared =
          typeof msg.linesCleared === 'number' && msg.linesCleared > 0
            ? Math.min(8, Math.floor(msg.linesCleared))
            : undefined;

        const oppSession = this.sessions.get(opp.sessionId);
        if (oppSession) {
          this.send(oppSession, {
            type: 'vs:opponent_progress',
            matchId: match.matchId,
            score: me.score,
            eliminated: me.eliminated,
            ...(board ? { board } : {}),
            ...(linesCleared ? { linesCleared } : {}),
            ...(usedRescue ? { rescued: true } : {}),
          });
        }

        if (me.score >= match.tier.targetScore && elapsedSec >= 4) {
          this.finalizeMatch(match, me.sessionId, 'Hedef puana ilk ulaşan kazandı!');
        } else if (me.eliminated && opp.eliminated) {
          this.resolveByScore(match, 'Her iki oyuncunun da hamlesi kalmadı.');
        } else if (me.eliminated && opp.score > me.score) {
          this.finalizeMatch(match, opp.sessionId, 'Rakibin hamlesi kalmadı — önde olan kazandı!');
        } else if (opp.eliminated && me.score > opp.score) {
          this.finalizeMatch(match, me.sessionId, 'Rakibin hamlesi kalmadı — skoru geçerek kazandın!');
        }
        break;
      }

      case 'vs:finish': {
        if (!session.matchId) return;
        const match = this.matches.get(session.matchId);
        if (!match || match.ended) return;

        const me = match.players.find((p) => p.sessionId === session.sessionId);
        const opp = match.players.find((p) => p.sessionId !== session.sessionId);
        if (!me || !opp) return;

        const validated = this.parseValidatedMatchScore(match, me, msg.score);
        if (!validated.ok) {
          return;
        }
        me.score = Math.max(me.score, validated.score);
        me.finished = true;
        me.eliminated = Boolean(msg.eliminated);

        if (me.score >= match.tier.targetScore && validated.elapsedSec >= 4) {
          this.finalizeMatch(match, me.sessionId, 'Hedef puana ilk ulaşan kazandı!');
        } else if (me.eliminated && opp.score > me.score) {
          this.finalizeMatch(match, opp.sessionId, 'Rakibin hamlesi kalmadı — önde olan kazandı!');
        } else if (opp.eliminated && me.score > opp.score) {
          this.finalizeMatch(match, me.sessionId, 'Rakibin hamlesi kalmadı — skoru geçerek kazandın!');
        } else if (opp.finished || (me.eliminated && opp.eliminated)) {
          this.resolveByScore(match, me.eliminated && opp.eliminated ? 'Her iki oyuncunun da hamlesi kalmadı.' : 'Süre doldu!');
        }
        break;
      }

      case 'vs:forfeit': {
        this.forfeitMatch(session, 'Rakip maçtan ayrıldı.');
        break;
      }

      case 'vs:emote': {
        if (!session.matchId) return;
        const match = this.matches.get(session.matchId);
        if (!match || match.ended) return;
        const emoteId: VsEmoteId | null = isValidVsEmoteId(msg.emoteId) ? msg.emoteId : null;
        if (!emoteId) return;

        const me = match.players.find((p) => p.sessionId === session.sessionId);
        const opp = match.players.find((p) => p.sessionId !== session.sessionId);
        if (!me || !opp) return;

        const now = Date.now();
        if (me.lastEmoteAt && now - me.lastEmoteAt < 1400) return;
        me.lastEmoteAt = now;

        const oppSession = this.sessions.get(opp.sessionId);
        if (oppSession) {
          this.send(oppSession, {
            type: 'vs:opponent_emote',
            matchId: match.matchId,
            emoteId,
          });
        }
        break;
      }

      case 'vs:rematch_request': {
        const matchId = String(msg.matchId || '').trim();
        if (!matchId) return;
        this.pruneRecentMatches();
        const recent = this.recentMatches.get(matchId);
        if (!recent || !recent.players.includes(session.sessionId)) {
          this.send(session, {
            type: 'vs:rematch_declined',
            matchId,
            message: 'Rövanş süresi doldu veya rakip ayrıldı.',
          });
          return;
        }

        const otherId = recent.players.find((id) => id !== session.sessionId);
        const otherSession = otherId ? this.sessions.get(otherId) : undefined;
        if (!otherSession || otherSession.matchId) {
          this.recentMatches.delete(matchId);
          this.send(session, {
            type: 'vs:rematch_declined',
            matchId,
            message: 'Rakip başka bir maça geçti veya lobiden ayrıldı.',
          });
          return;
        }

        recent.acceptedSessionIds.add(session.sessionId);
        if (recent.acceptedSessionIds.size >= 2) {
          this.recentMatches.delete(matchId);
          this.leaveRoomAndQueue(session);
          this.leaveRoomAndQueue(otherSession);
          this.startMatch(otherSession, session, recent.tier.id, recent.roomCode, recent.isPrivateRoom);
        } else {
          this.send(otherSession, {
            type: 'vs:rematch_offered',
            matchId,
            fromName: session.username,
          });
        }
        break;
      }

      case 'vs:rematch_decline': {
        const matchId = String(msg.matchId || '').trim();
        if (!matchId) return;
        const recent = this.recentMatches.get(matchId);
        if (!recent || !recent.players.includes(session.sessionId)) return;
        this.recentMatches.delete(matchId);
        const otherId = recent.players.find((id) => id !== session.sessionId);
        const otherSession = otherId ? this.sessions.get(otherId) : undefined;
        if (otherSession) {
          this.send(otherSession, {
            type: 'vs:rematch_declined',
            matchId,
            message: 'Rakip rövanş teklifini reddetti.',
          });
        }
        break;
      }
    }
  }

  private leaveRoomAndQueue(session: ClientSession) {
    session.queueTierId = null;
    if (!session.roomCode) return;

    const code = session.roomCode;
    session.roomCode = null;
    const room = this.rooms.get(code);
    if (!room) return;

    if (room.hostSessionId === session.sessionId) {
      this.rooms.delete(code);
      if (room.guestSessionId) {
        const guest = this.sessions.get(room.guestSessionId);
        if (guest) {
          guest.roomCode = null;
          this.send(guest, {
            type: 'vs:room_closed',
            code,
            message: 'Oda kurucusu odayı kapattı.',
          });
        }
      }
      return;
    }

    if (room.guestSessionId === session.sessionId) {
      const leftName = session.username;
      room.guestSessionId = undefined;
      room.guestPlayerId = undefined;
      room.guestName = undefined;
      room.guestRating = undefined;
      room.guestCountry = undefined;
      const host = this.sessions.get(room.hostSessionId);
      if (host) {
        this.send(host, {
          type: 'vs:room_guest_left',
          code,
          guestName: leftName,
        });
      }
    }
  }

  private tryPairQueue(joiner: ClientSession) {
    if (!joiner.queueTierId) return;
    const joinerPlayerKey = joiner.playerId.trim().toUpperCase();
    for (const candidate of this.sessions.values()) {
      if (candidate.sessionId === joiner.sessionId) continue;
      if (candidate.playerId.trim().toUpperCase() === joinerPlayerKey) continue;
      if (candidate.queueTierId !== joiner.queueTierId) continue;
      if (candidate.matchId) continue;

      if (this.isMmrCompatible(joiner, candidate) && this.isMmrCompatible(candidate, joiner)) {
        const tierId = joiner.queueTierId;
        joiner.queueTierId = null;
        candidate.queueTierId = null;
        this.startMatch(candidate, joiner, tierId);
        return;
      }
    }
  }

  private resolveRequestedTier(rawTierId: unknown): VsArenaTier {
    if (typeof rawTierId === 'string') {
      const found = VS_ARENA_TIERS.find((t) => t.id === rawTierId);
      if (found) return found;
    }
    return getVsTierById('standard_1500');
  }

  private ensureTierMmrEligible(session: ClientSession, tier: VsArenaTier): boolean {
    if (session.vsRating >= tier.minMmrRequired) {
      return true;
    }
    this.send(session, {
      type: 'vs:error',
      message: `${tier.name} arenası en az ${tier.minMmrRequired} MMR gerektirir (Mevcut: ${session.vsRating} MMR).`,
    });
    return false;
  }

  private parseValidatedMatchScore(
    match: ActiveMatch,
    me: MatchParticipant,
    rawScoreInput: unknown
  ): { ok: true; score: number; elapsedSec: number } | { ok: false } {
    const elapsedSec = Math.max(0, (Date.now() - match.startedAt) / 1000);
    const maxScoreByTime = Math.max(250, Math.floor(elapsedSec * 140 + 220));
    const maxAllowed = Math.min(match.tier.targetScore + 1500, maxScoreByTime);
    const rawScore = Number(rawScoreInput);
    if (!Number.isFinite(rawScore) || rawScore < 0) {
      return { ok: false };
    }
    const incomingScore = Math.floor(rawScore);
    if (incomingScore > maxAllowed || incomingScore - me.score > 1800) {
      return { ok: false };
    }
    if (incomingScore >= match.tier.targetScore && elapsedSec < 4) {
      return { ok: false };
    }
    return { ok: true, score: incomingScore, elapsedSec };
  }

  private isMmrCompatible(a: ClientSession, b: ClientSession): boolean {
    if (a.mmrFilter === 'any') return true;
    if (a.mmrFilter === 'higher_challenge') {
      // PROP-03: Auto-expand higher_challenge after 1.8s in queue so two higher_challenge players don't deadlock
      const waitedMs = a.queuedAt ? Date.now() - a.queuedAt : 0;
      if (waitedMs >= 1800) {
        return Math.abs(a.vsRating - b.vsRating) <= 350 || b.vsRating >= a.vsRating;
      }
      return b.vsRating >= a.vsRating + 150;
    }
    const diff = Math.abs(a.vsRating - b.vsRating);
    if (a.mmrFilter === 'same_league') return diff <= 260;
    return false;
  }

  private startMatch(
    p1: ClientSession,
    p2: ClientSession,
    tierId: VsArenaTier['id'],
    roomCode?: string,
    isPrivateRoom = false
  ) {
    const tier = getVsTierById(tierId);
    const matchId = crypto.randomUUID();
    const seed = crypto.randomInt(100_000, 999_999_999);
    const roomMode: VsRoomMode = isPrivateRoom
      ? 'private_room'
      : roomCode
        ? 'public_room'
        : 'ranked';

    const match: ActiveMatch = {
      matchId,
      seed,
      tier,
      roomCode,
      isPrivateRoom,
      roomMode,
      startedAt: Date.now(),
      ended: false,
      players: [
        {
          sessionId: p1.sessionId,
          playerId: p1.playerId,
          username: p1.username,
          country: p1.country,
          vsRating: p1.vsRating,
          vsWins: p1.vsWins,
          vsLossStreak: p1.vsLossStreak,
          score: 0,
          rescuesUsed: 0,
          finished: false,
          eliminated: false,
          mmrFilter: p1.mmrFilter,
        },
        {
          sessionId: p2.sessionId,
          playerId: p2.playerId,
          username: p2.username,
          country: p2.country,
          vsRating: p2.vsRating,
          vsWins: p2.vsWins,
          vsLossStreak: p2.vsLossStreak,
          score: 0,
          rescuesUsed: 0,
          finished: false,
          eliminated: false,
          mmrFilter: p2.mmrFilter,
        },
      ],
    };

    this.matches.set(matchId, match);
    p1.matchId = matchId;
    p2.matchId = matchId;

    this.send(p1, {
      type: 'vs:match_found',
      matchId,
      seed,
      tierId: tier.id,
      roomCode,
      roomMode,
      opponent: {
        playerId: p2.playerId,
        username: p2.username,
        country: p2.country,
        vsRating: p2.vsRating,
        equippedCrown: p2.equippedCrown,
      },
    });

    this.send(p2, {
      type: 'vs:match_found',
      matchId,
      seed,
      tierId: tier.id,
      roomCode,
      roomMode,
      opponent: {
        playerId: p1.playerId,
        username: p1.username,
        country: p1.country,
        vsRating: p1.vsRating,
        equippedCrown: p1.equippedCrown,
      },
    });
  }

  private getDisconnectTimerKey(matchId: string, playerId: string): string {
    return `${matchId}:${normalizePlayerIdKey(playerId)}`;
  }

  private clearDisconnectTimer(matchId: string, playerId: string): void {
    const key = this.getDisconnectTimerKey(matchId, playerId);
    const existing = this.disconnectTimers.get(key);
    if (existing) {
      clearTimeout(existing);
      this.disconnectTimers.delete(key);
    }
  }

  private clearMatchDisconnectTimers(matchId: string): void {
    const prefix = `${matchId}:`;
    for (const [key, timer] of this.disconnectTimers.entries()) {
      if (key.startsWith(prefix)) {
        clearTimeout(timer);
        this.disconnectTimers.delete(key);
      }
    }
  }

  private findActiveMatchByPlayerId(
    playerId: string
  ): { match: ActiveMatch; player: MatchParticipant; opp: MatchParticipant } | null {
    const targetKey = normalizePlayerIdKey(playerId);
    if (!targetKey) return null;
    for (const match of this.matches.values()) {
      if (match.ended) continue;
      const player = match.players.find((p) => normalizePlayerIdKey(p.playerId) === targetKey);
      if (!player) continue;
      const opp = match.players.find((p) => p !== player);
      if (!opp) continue;
      return { match, player, opp };
    }
    return null;
  }

  private beginDisconnectGrace(
    match: ActiveMatch,
    player: MatchParticipant,
    disconnectedSessionId: string
  ): void {
    player.disconnected = true;

    const opp = match.players.find((p) => p !== player);
    if (opp && !opp.disconnected) {
      const oppSession = this.sessions.get(opp.sessionId);
      if (oppSession) {
        this.send(oppSession, {
          type: 'vs:opponent_status',
          matchId: match.matchId,
          connected: false,
          graceMs: this.disconnectGraceMs,
        });
      }
    }

    this.clearDisconnectTimer(match.matchId, player.playerId);
    const timerKey = this.getDisconnectTimerKey(match.matchId, player.playerId);
    const timer = setTimeout(() => {
      this.disconnectTimers.delete(timerKey);
      const activeMatch = this.matches.get(match.matchId);
      if (!activeMatch || activeMatch.ended) return;

      const targetKey = normalizePlayerIdKey(player.playerId);
      const currentPlayer = activeMatch.players.find(
        (p) => normalizePlayerIdKey(p.playerId) === targetKey
      );
      if (!currentPlayer || !currentPlayer.disconnected) return;
      if (currentPlayer.sessionId !== disconnectedSessionId) return;

      const winner = activeMatch.players.find((p) => p !== currentPlayer);
      this.finalizeMatch(
        activeMatch,
        winner ? winner.sessionId : null,
        'Rakip bağlantısı koptu'
      );
    }, this.disconnectGraceMs);
    timer.unref?.();
    this.disconnectTimers.set(timerKey, timer);
  }

  private tryResumeMatchOnHello(
    session: ClientSession
  ): { match: ActiveMatch; player: MatchParticipant; opp: MatchParticipant } | null {
    const active = this.findActiveMatchByPlayerId(session.playerId);
    if (!active) return null;

    const { match, player, opp } = active;
    const isRebind = Boolean(player.disconnected) || player.sessionId !== session.sessionId;
    if (!isRebind) return null;

    this.clearDisconnectTimer(match.matchId, player.playerId);
    if (player.sessionId !== session.sessionId) {
      const staleSession = this.sessions.get(player.sessionId);
      if (staleSession) {
        staleSession.matchId = null;
      }
    }

    player.sessionId = session.sessionId;
    player.disconnected = false;
    session.matchId = match.matchId;
    session.queueTierId = null;
    session.roomCode = null;
    return { match, player, opp };
  }

  private sendMatchResumed(
    session: ClientSession,
    match: ActiveMatch,
    player: MatchParticipant,
    opp: MatchParticipant
  ): void {
    const elapsedSec = Math.max(0, Math.floor((Date.now() - match.startedAt) / 1000));
    const remainingSec = Math.max(0, match.tier.durationSeconds - elapsedSec);

    this.send(session, {
      type: 'vs:match_resumed',
      matchId: match.matchId,
      seed: match.seed,
      tierId: match.tier.id,
      mode: match.roomMode,
      roomMode: match.roomMode,
      ...(match.roomCode ? { roomCode: match.roomCode } : {}),
      myScore: player.score,
      opponentScore: opp.score,
      remainingSec,
      opponent: {
        playerId: opp.playerId,
        username: opp.username,
        country: opp.country,
        vsRating: opp.vsRating,
        connected: !opp.disconnected,
      },
    });

    if (!opp.disconnected) {
      const oppSession = this.sessions.get(opp.sessionId);
      if (oppSession) {
        this.send(oppSession, {
          type: 'vs:opponent_status',
          matchId: match.matchId,
          connected: true,
        });
      }
    }
  }

  private forfeitMatch(leaver: ClientSession, reason: string) {
    if (!leaver.matchId) return;
    const match = this.matches.get(leaver.matchId);
    if (!match || match.ended) {
      leaver.matchId = null;
      return;
    }
    const me = match.players.find((p) => p.sessionId === leaver.sessionId);
    if (!me) {
      leaver.matchId = null;
      return;
    }
    const winner = match.players.find((p) => p.sessionId !== leaver.sessionId);
    this.finalizeMatch(match, winner ? winner.sessionId : null, reason);
  }

  private resolveByScore(match: ActiveMatch, reason: string) {
    const [p1, p2] = match.players;
    let winnerId: string | null = null;
    if (p1.score > p2.score) winnerId = p1.sessionId;
    else if (p2.score > p1.score) winnerId = p2.sessionId;
    this.finalizeMatch(match, winnerId, reason);
  }

  private finalizeMatch(match: ActiveMatch, winnerSessionId: string | null, reason: string) {
    if (match.ended) return;
    match.ended = true;
    this.clearMatchDisconnectTimers(match.matchId);

    const elapsedSec = Math.floor((Date.now() - match.startedAt) / 1000);
    const remainingSeconds = Math.max(0, match.tier.durationSeconds - elapsedSec);

    for (const p of match.players) {
      const draw = winnerSessionId === null;
      const won = !draw && p.sessionId === winnerSessionId;
      const mmrOpt = getMmrOptionById(p.mmrFilter);
      const reward = calculateVsReward({
        won,
        draw,
        playerScore: p.score,
        targetScore: match.tier.targetScore,
        remainingSeconds,
        totalSeconds: match.tier.durationSeconds,
        baseWinTrophies: match.tier.baseWinTrophies,
        maxConsolationTrophies: match.tier.maxConsolationTrophies,
        maxSpeedMultiplier: match.tier.maxSpeedMultiplier,
        challengeBonusMultiplier: mmrOpt.bonusMultiplier,
        mmrWinBase: match.tier.mmrWinBase,
        mmrLoss: match.tier.mmrLoss,
        currentRating: p.vsRating,
        lossStreak: p.vsLossStreak,
        isPrivateRoom: match.isPrivateRoom,
        roomMode: match.roomMode,
      });

      const nextRating = Math.max(0, p.vsRating + reward.mmrDelta);
      const nextWins = won ? p.vsWins + 1 : p.vsWins;
      const nextLossStreak = !won && !draw ? p.vsLossStreak + 1 : 0;
      this.leaderboard.submitVsRating({
        playerId: p.playerId,
        username: p.username,
        country: p.country,
        vsRating: nextRating,
        vsWins: nextWins,
      });

      const dirKey = normalizePlayerIdKey(p.playerId);
      if (dirKey) {
        this.directory.set(dirKey, {
          id: dirKey,
          username: p.username,
          country: p.country,
          vsRating: nextRating,
          vsWins: nextWins,
          vsLossStreak: nextLossStreak,
          lastSeenAt: Date.now(),
        });
      }

      const sess = this.sessions.get(p.sessionId);
      if (sess) {
        sess.matchId = null;
        sess.vsRating = nextRating;
        sess.vsWins = nextWins;
        sess.vsLossStreak = nextLossStreak;
        this.send(sess, {
          type: 'vs:result',
          matchId: match.matchId,
          reward,
          reason,
          opponentScore: match.players.find((o) => o.sessionId !== p.sessionId)?.score ?? 0,
        });
      }
    }

    this.saveDirectory();

    this.matches.delete(match.matchId);
    this.pruneRecentMatches();
    this.recentMatches.set(match.matchId, {
      matchId: match.matchId,
      tier: match.tier,
      roomCode: match.roomCode,
      isPrivateRoom: match.isPrivateRoom,
      endedAt: Date.now(),
      players: [match.players[0].sessionId, match.players[1].sessionId],
      acceptedSessionIds: new Set<string>(),
    });
    this.broadcastPresence();
  }

  public pruneStaleState(now = Date.now(), roomTtlMs = 15 * 60 * 1000): void {
    let roomsChanged = false;
    for (const [code, room] of this.rooms.entries()) {
      const host = this.sessions.get(room.hostSessionId);
      const isExpired = now - room.createdAt > roomTtlMs;
      if (!host || isExpired) {
        this.rooms.delete(code);
        roomsChanged = true;
        if (host && host.roomCode === code) {
          host.roomCode = null;
          this.send(host, {
            type: 'vs:room_closed',
            code,
            message: 'Oda zaman aşımına uğradı.',
          });
        }
        if (room.guestSessionId) {
          const guest = this.sessions.get(room.guestSessionId);
          if (guest && guest.roomCode === code) {
            guest.roomCode = null;
            this.send(guest, {
              type: 'vs:room_closed',
              code,
              message: 'Oda zaman aşımına uğradı.',
            });
          }
        }
      }
    }

    for (const match of Array.from(this.matches.values())) {
      const matchTtlMs = (match.tier.durationSeconds + 120) * 1000;
      if (!match.ended && now - match.startedAt > matchTtlMs) {
        this.resolveByScore(match, 'Maç zaman aşımına uğradı.');
      }
    }

    this.pruneRecentMatches();
    if (roomsChanged) {
      this.broadcastPresence();
    }
  }

  private pruneRecentMatches() {
    const cutoff = Date.now() - 90_000;
    for (const [mId, rec] of this.recentMatches.entries()) {
      if (rec.endedAt < cutoff) {
        this.recentMatches.delete(mId);
      }
    }
  }

  private generateUniqueRoomCode(): string {
    for (let i = 0; i < 20; i++) {
      const code = `KC-${crypto.randomInt(1000, 9999)}`;
      if (!this.rooms.has(code)) return code;
    }
    return `KC-${Date.now().toString().slice(-4)}`;
  }

  private toPublicRoom(room: RoomRecord): VsOpenRoom {
    return {
      code: room.code,
      hostName: room.hostName,
      hostRating: room.hostRating,
      tierId: room.tierId,
      players: room.guestSessionId ? 2 : 1,
      maxPlayers: 2,
      isFriend: room.isPrivate,
    };
  }

  public getPlayerPublicProfile(rawPlayerId: string) {
    const cleanId = rawPlayerId.trim();
    if (!cleanId) return null;
    const upperId = cleanId.toUpperCase();
    const live = this.findSessionByPlayerId(upperId);
    const dir = this.directory.get(upperId);
    const lb = this.leaderboard.getPlayerLeaderboardSummary(cleanId);

    if (!live && !dir && !lb) return null;

    const country = live?.country ?? dir?.country ?? lb?.country ?? 'TR';
    return {
      id: live?.playerId ?? dir?.id ?? lb!.id,
      username: live?.username ?? dir?.username ?? lb!.username,
      country,
      flag: lb?.flag ?? (country === 'TR' ? '🇹🇷' : '🌍'),
      vsRating: live?.vsRating ?? dir?.vsRating ?? lb?.vsRating ?? 0,
      vsWins: live?.vsWins ?? lb?.vsWins ?? 0,
      weeklyScore: lb?.weeklyScore ?? null,
      weeklyRank: lb?.weeklyRank ?? null,
      globalBestScore: lb?.globalBestScore ?? null,
      globalRank: lb?.globalRank ?? null,
      vsRank: lb?.vsRank ?? null,
      status: live || dir ? this.getPlayerStatus(upperId) : ('offline' as const),
      isSeedBot: !upperId.startsWith('KC-'),
    };
  }

  public getPresenceSnapshot() {
    const onlineByTier: Record<string, number> = {};
    for (const tier of VS_ARENA_TIERS) {
      onlineByTier[tier.id] = 0;
    }
    for (const s of this.sessions.values()) {
      if (s.queueTierId && onlineByTier[s.queueTierId] !== undefined) {
        onlineByTier[s.queueTierId] += 1;
      }
    }
    const openRooms = Array.from(this.rooms.values())
      .filter((r) => !r.isPrivate && !r.guestSessionId)
      .map((r) => this.toPublicRoom(r));

    const onlinePlayerIds = Array.from(
      new Set(Array.from(this.sessions.values()).map((s) => s.playerId.trim().toUpperCase()))
    );
    const inMatchPlayerIds = Array.from(
      new Set(
        Array.from(this.sessions.values())
          .filter((s) => Boolean(s.matchId))
          .map((s) => s.playerId.trim().toUpperCase())
      )
    );

    return {
      totalOnline: this.sessions.size,
      activeMatches: this.matches.size,
      onlineByTier,
      rooms: openRooms,
      onlinePlayerIds,
      inMatchPlayerIds,
    };
  }

  private broadcastProfileUpdate(updated: ClientSession) {
    const payload = {
      type: 'friends:statuses',
      friends: [
        {
          id: updated.playerId,
          username: updated.username,
          country: updated.country,
          vsRating: updated.vsRating,
          status: this.getPlayerStatus(updated.playerId),
        },
      ],
    };
    for (const s of this.sessions.values()) {
      if (s.sessionId !== updated.sessionId) {
        this.send(s, payload);
      }
    }
  }

  private broadcastPresence() {
    const snapshot = this.getPresenceSnapshot();
    for (const s of this.sessions.values()) {
      this.send(s, { type: 'presence', presence: snapshot });
    }
  }

  private send(session: ClientSession, payload: unknown) {
    if (session.ws.readyState === session.ws.OPEN) {
      session.ws.send(JSON.stringify(payload));
    }
  }
}
