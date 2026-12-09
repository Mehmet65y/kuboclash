import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import type { WebSocket } from 'ws';
import { describe, expect, it } from 'vitest';
import { generatePlayerId, normalizePlayerId } from '../../src/systems/economy';
import { LeaderboardStore } from '../leaderboardStore';
import { Matchmaker } from '../matchmaker';

class MockSocket {
  public readyState = 1;
  public OPEN = 1;
  public sent: Array<Record<string, unknown>> = [];

  send(raw: string) {
    this.sent.push(JSON.parse(raw) as Record<string, unknown>);
  }
}

describe('Unique Player IDs, Friends, Public/Private Rooms & Live Invites', () => {
  it('generates distinct KC-XXXXXX player IDs and normalizes user input', () => {
    const ids = new Set(Array.from({ length: 20 }, () => generatePlayerId()));
    expect(ids.size).toBe(20);
    for (const id of ids) {
      expect(/^KC-[A-Z2-9]{6}$/.test(id)).toBe(true);
    }
    expect(normalizePlayerId('7f4a29')).toBe('KC-7F4A29');
    expect(normalizePlayerId('kc-7f4a29')).toBe('KC-7F4A29');
    expect(normalizePlayerId('  KC7F4A29 ')).toBe('KC-7F4A29');
  });

  it('hides private rooms from public list, supports friend add by ID, and delivers room invites', () => {
    const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'kc-match-'));
    const lb = new LeaderboardStore(path.join(tmpDir, 'lb.json'));
    const mm = new Matchmaker(lb, path.join(tmpDir, 'players.json'));

    const wsA = new MockSocket();
    const wsB = new MockSocket();
    const sessA = mm.registerSocket(wsA as unknown as WebSocket);
    const sessB = mm.registerSocket(wsB as unknown as WebSocket);

    mm.handleMessage(sessA, JSON.stringify({ type: 'hello', playerId: 'KC-AAA111', username: 'Taha', vsRating: 400 }));
    mm.handleMessage(sessB, JSON.stringify({ type: 'hello', playerId: 'KC-BBB222', username: 'Ece', vsRating: 420 }));

    // A adds B by unique ID
    mm.handleMessage(sessA, JSON.stringify({ type: 'friends:add', targetId: 'KC-BBB222' }));
    expect(wsA.sent.some((m) => m.type === 'friends:added' && (m.player as { id: string }).id === 'KC-BBB222')).toBe(true);
    expect(wsB.sent.some((m) => m.type === 'friends:added_you' && (m.from as { id: string }).id === 'KC-AAA111')).toBe(true);

    // A creates a PRIVATE room -> must NOT appear in open rooms snapshot
    mm.handleMessage(sessA, JSON.stringify({ type: 'vs:room_create', tierId: 'standard_1500', isPrivate: true }));
    const created = wsA.sent.find((m) => m.type === 'vs:room_created') as { room: { code: string; isFriend: boolean } };
    expect(created).toBeTruthy();
    expect(created.room.isFriend).toBe(true);
    expect(mm.getPresenceSnapshot().rooms.length).toBe(0);

    // A invites B to the private room -> B receives live vs:room_invite
    mm.handleMessage(sessA, JSON.stringify({ type: 'vs:invite_friend', targetPlayerId: 'KC-BBB222', roomCode: created.room.code }));
    const invite = wsB.sent.find((m) => m.type === 'vs:room_invite') as { roomCode: string; isPrivate: boolean };
    expect(invite?.roomCode).toBe(created.room.code);
    expect(invite?.isPrivate).toBe(true);

    // B joins the private room -> enters waiting-to-start lobby (vs:room_guest_joined + vs:room_joined)
    mm.handleMessage(sessB, JSON.stringify({ type: 'vs:room_join', code: created.room.code }));
    const guestJoined = wsA.sent.find((m) => m.type === 'vs:room_guest_joined') as { code: string; guest: { username: string } };
    const guestAck = wsB.sent.find((m) => m.type === 'vs:room_joined') as { room: { code: string; players: number } };
    expect(guestJoined?.code).toBe(created.room.code);
    expect(guestJoined?.guest.username).toBe('Ece');
    expect(guestAck?.room.players).toBe(2);
    expect(wsA.sent.some((m) => m.type === 'vs:match_found')).toBe(false);

    // Host clicks "OYUNU BAŞLAT" -> both receive vs:match_found with identical seed
    mm.handleMessage(sessA, JSON.stringify({ type: 'vs:room_start', code: created.room.code }));
    const matchA = wsA.sent.find((m) => m.type === 'vs:match_found') as { seed: number };
    const matchB = wsB.sent.find((m) => m.type === 'vs:match_found') as { seed: number };
    expect(matchA?.seed).toBeTruthy();
    expect(matchA.seed).toBe(matchB.seed);

    // A scores 500 with live mini-board snapshot -> B receives board in vs:opponent_progress
    const sampleBoard = '012' + '.'.repeat(61);
    mm.handleMessage(sessA, JSON.stringify({ type: 'vs:progress', score: 500, eliminated: false, board: sampleBoard }));
    const progressOnB = wsB.sent.find((m) => m.type === 'vs:opponent_progress') as { score: number; board?: string };
    expect(progressOnB?.score).toBe(500);
    expect(progressOnB?.board).toBe(sampleBoard);
    mm.handleMessage(sessA, JSON.stringify({ type: 'vs:progress', score: 400, eliminated: false, rescue: true }));
    mm.handleMessage(sessB, JSON.stringify({ type: 'vs:progress', score: 600, eliminated: false }));
    mm.handleMessage(sessA, JSON.stringify({ type: 'vs:progress', score: 400, eliminated: true }));

    const resultA = wsA.sent.find((m) => m.type === 'vs:result') as { reward: { won: boolean; mmrDelta: number } } | undefined;
    const resultB = wsB.sent.find((m) => m.type === 'vs:result') as { reward: { won: boolean; mmrDelta: number } } | undefined;
    expect(resultA?.reward.won).toBe(false);
    expect(resultB?.reward.won).toBe(true);
    expect(resultA?.reward.mmrDelta).toBe(0);
    expect(resultB?.reward.mmrDelta).toBe(0);

    // Public room Option A: appears in open list, hides while 2/2, host starts match, grants 0 MMR & 50% trophies
    mm.handleMessage(sessA, JSON.stringify({ type: 'vs:room_create', tierId: 'standard_1500', isPrivate: false }));
    const pubCreated = [...wsA.sent].reverse().find((m) => m.type === 'vs:room_created') as { room: { code: string; isFriend: boolean } };
    expect(pubCreated.room.isFriend).toBe(false);
    expect(mm.getPresenceSnapshot().rooms.some((r) => r.code === pubCreated.room.code)).toBe(true);

    mm.handleMessage(sessB, JSON.stringify({ type: 'vs:room_join', code: pubCreated.room.code }));
    // Guest leaving before start returns room to open list & notifies host
    mm.handleMessage(sessB, JSON.stringify({ type: 'vs:room_leave' }));
    expect(wsA.sent.some((m) => m.type === 'vs:room_guest_left')).toBe(true);
    expect(mm.getPresenceSnapshot().rooms.some((r) => r.code === pubCreated.room.code)).toBe(true);

    mm.handleMessage(sessB, JSON.stringify({ type: 'vs:room_join', code: pubCreated.room.code }));
    expect(mm.getPresenceSnapshot().rooms.some((r) => r.code === pubCreated.room.code)).toBe(false);
    mm.handleMessage(sessA, JSON.stringify({ type: 'vs:room_start', code: pubCreated.room.code }));
    const pubMatchA = [...wsA.sent].reverse().find((m) => m.type === 'vs:match_found') as { roomMode?: string };
    expect(pubMatchA.roomMode).toBe('public_room');

    mm.handleMessage(sessA, JSON.stringify({ type: 'vs:progress', score: 1500, eliminated: false }));
    const pubResA = [...wsA.sent].reverse().find((m) => m.type === 'vs:result') as { reward: { won: boolean; mmrDelta: number; trophies: number; label: string } };
    const pubResB = [...wsB.sent].reverse().find((m) => m.type === 'vs:result') as { reward: { won: boolean; mmrDelta: number } };
    expect(pubResA.reward.won).toBe(true);
    expect(pubResA.reward.mmrDelta).toBe(0);
    expect(pubResB.reward.mmrDelta).toBe(0);
    expect(pubResA.reward.label.startsWith('Açık Oda')).toBe(true);

    // Blind quick matchmaking queue grants ranked MMR
    mm.handleMessage(sessA, JSON.stringify({ type: 'vs:queue_join', tierId: 'standard_1500', mmrFilter: 'same_league' }));
    mm.handleMessage(sessB, JSON.stringify({ type: 'vs:queue_join', tierId: 'standard_1500', mmrFilter: 'same_league' }));
    const qMatchA = [...wsA.sent].reverse().find((m) => m.type === 'vs:match_found') as { roomMode?: string };
    expect(qMatchA.roomMode).toBe('ranked');
    mm.handleMessage(sessA, JSON.stringify({ type: 'vs:progress', score: 1500, eliminated: false }));
    const qResA = [...wsA.sent].reverse().find((m) => m.type === 'vs:result') as { reward: { mmrDelta: number; trophies: number } };
    expect(qResA.reward.mmrDelta).toBeGreaterThan(0);
    expect(qResA.reward.trophies).toBeGreaterThan(pubResA.reward.trophies);

    // Server-side VS season rollover soft-resets MMR & seasonal wins
    lb.submitVsRating({ playerId: 'KC-AAA111', username: 'Taha', country: 'TR', vsRating: 1600, vsWins: 30 });
    lb.rolloverVsSeason('2099-01');
    const afterRollover = lb.getLeaderboard('vs', 'KC-AAA111');
    const tahaEntry = afterRollover.entries.find((e) => e.id === 'KC-AAA111');
    expect(afterRollover.vsSeasonId).toBe('2099-01');
    expect(tahaEntry?.score).toBeLessThan(1600);
    expect(tahaEntry?.score).toBeGreaterThanOrEqual(700);
    expect(tahaEntry?.wins).toBe(0);

    fs.rmSync(tmpDir, { recursive: true, force: true });
  });

  it('relays live 1v1 emotes with anti-spam rate limit and coordinates instant rematch', () => {
    const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'kc-emote-'));
    const lb = new LeaderboardStore(path.join(tmpDir, 'lb.json'));
    const mm = new Matchmaker(lb, path.join(tmpDir, 'players.json'));

    const wsA = new MockSocket();
    const wsB = new MockSocket();
    const sessA = mm.registerSocket(wsA as unknown as WebSocket);
    const sessB = mm.registerSocket(wsB as unknown as WebSocket);

    mm.handleMessage(sessA, JSON.stringify({ type: 'hello', playerId: 'KC-EMO111', username: 'Kaan', vsRating: 520 }));
    mm.handleMessage(sessB, JSON.stringify({ type: 'hello', playerId: 'KC-EMO222', username: 'Zeynep', vsRating: 540 }));

    mm.handleMessage(sessA, JSON.stringify({ type: 'vs:queue_join', tierId: 'blitz_1000', mmrFilter: 'same_league' }));
    mm.handleMessage(sessB, JSON.stringify({ type: 'vs:queue_join', tierId: 'blitz_1000', mmrFilter: 'same_league' }));

    const matchFound = [...wsA.sent].reverse().find((m) => m.type === 'vs:match_found') as { matchId: string };
    expect(matchFound?.matchId).toBeTruthy();

    // A sends 'fire' emote + immediate spam -> B receives only 1 emote
    mm.handleMessage(sessA, JSON.stringify({ type: 'vs:emote', emoteId: 'fire' }));
    mm.handleMessage(sessA, JSON.stringify({ type: 'vs:emote', emoteId: 'gg' }));
    const emotesOnB = wsB.sent.filter((m) => m.type === 'vs:opponent_emote');
    expect(emotesOnB.length).toBe(1);
    expect(emotesOnB[0].emoteId).toBe('fire');

    // Finish match
    mm.handleMessage(sessA, JSON.stringify({ type: 'vs:progress', score: 1000, eliminated: false, linesCleared: 3 }));
    const lastProgressOnB = [...wsB.sent].reverse().find((m) => m.type === 'vs:opponent_progress') as { linesCleared?: number };
    expect(lastProgressOnB?.linesCleared).toBe(3);

    // A requests rematch -> B gets vs:rematch_offered -> B accepts -> both receive fresh vs:match_found
    mm.handleMessage(sessA, JSON.stringify({ type: 'vs:rematch_request', matchId: matchFound.matchId }));
    const offeredOnB = [...wsB.sent].reverse().find((m) => m.type === 'vs:rematch_offered') as { matchId: string; fromName: string };
    expect(offeredOnB?.matchId).toBe(matchFound.matchId);
    expect(offeredOnB?.fromName).toBe('Kaan');

    mm.handleMessage(sessB, JSON.stringify({ type: 'vs:rematch_request', matchId: matchFound.matchId }));
    const rematchA = [...wsA.sent].reverse().find((m) => m.type === 'vs:match_found') as { matchId: string };
    expect(rematchA?.matchId).toBeTruthy();
    expect(rematchA.matchId).not.toBe(matchFound.matchId);

    fs.rmSync(tmpDir, { recursive: true, force: true });
  });

  it('prevents same playerId self-matching and rejects implausible vs:progress scores', () => {
    const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'kc-guard-'));
    const lb = new LeaderboardStore(path.join(tmpDir, 'lb.json'));
    const mm = new Matchmaker(lb, path.join(tmpDir, 'players.json'));

    const ws1 = new MockSocket();
    const ws2 = new MockSocket();
    const ws3 = new MockSocket();
    const s1 = mm.registerSocket(ws1 as unknown as WebSocket);
    const s2 = mm.registerSocket(ws2 as unknown as WebSocket);
    const s3 = mm.registerSocket(ws3 as unknown as WebSocket);

    mm.handleMessage(s1, JSON.stringify({ type: 'hello', playerId: 'KC-SAME01', username: 'Tab1', vsRating: 500 }));
    mm.handleMessage(s2, JSON.stringify({ type: 'hello', playerId: 'KC-SAME01', username: 'Tab2', vsRating: 500 }));
    mm.handleMessage(s3, JSON.stringify({ type: 'hello', playerId: 'KC-OTHER1', username: 'Rakip', vsRating: 500 }));

    // Two tabs with same playerId must NOT pair in queue
    mm.handleMessage(s1, JSON.stringify({ type: 'vs:queue_join', tierId: 'blitz_1000', mmrFilter: 'same_league' }));
    mm.handleMessage(s2, JSON.stringify({ type: 'vs:queue_join', tierId: 'blitz_1000', mmrFilter: 'same_league' }));
    expect(ws1.sent.some((m) => m.type === 'vs:match_found')).toBe(false);
    expect(ws2.sent.some((m) => m.type === 'vs:match_found')).toBe(false);

    // Same playerId must NOT join own room
    mm.handleMessage(s1, JSON.stringify({ type: 'vs:room_create', tierId: 'blitz_1000', isPrivate: false }));
    const created = [...ws1.sent].reverse().find((m) => m.type === 'vs:room_created') as { room: { code: string } };
    mm.handleMessage(s2, JSON.stringify({ type: 'vs:room_join', code: created.room.code }));
    expect(ws2.sent.some((m) => m.type === 'vs:error')).toBe(true);
    expect(ws2.sent.some((m) => m.type === 'vs:room_joined')).toBe(false);

    // Match s1 vs s3 and test score anti-cheat cap
    mm.handleMessage(s1, JSON.stringify({ type: 'vs:queue_join', tierId: 'blitz_1000', mmrFilter: 'same_league' }));
    mm.handleMessage(s3, JSON.stringify({ type: 'vs:queue_join', tierId: 'blitz_1000', mmrFilter: 'same_league' }));
    expect(ws1.sent.some((m) => m.type === 'vs:match_found')).toBe(true);

    mm.handleMessage(s1, JSON.stringify({ type: 'vs:progress', score: 999999, eliminated: false }));
    expect(ws1.sent.some((m) => m.type === 'vs:result')).toBe(false);
    expect(ws3.sent.some((m) => m.type === 'vs:opponent_progress' && m.score === 999999)).toBe(false);

    fs.rmSync(tmpDir, { recursive: true, force: true });
  });
});
