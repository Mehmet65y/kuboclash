import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import type { WebSocket } from 'ws';
import { describe, expect, it, vi } from 'vitest';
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
    vi.useFakeTimers();
    const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'kc-match-'));
    try {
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

      // Advance simulated match clock so paced progress is valid (5s -> maxScoreByTime = 920)
      vi.advanceTimersByTime(5_000);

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

      vi.advanceTimersByTime(10_000);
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
      vi.advanceTimersByTime(10_000);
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
    } finally {
      vi.useRealTimers();
      fs.rmSync(tmpDir, { recursive: true, force: true });
    }
  });

  it('relays live 1v1 emotes with anti-spam rate limit and coordinates instant rematch', () => {
    vi.useFakeTimers();
    const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'kc-emote-'));
    try {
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

      // Finish match after realistic elapsed time
      vi.advanceTimersByTime(6_000);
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
    } finally {
      vi.useRealTimers();
      fs.rmSync(tmpDir, { recursive: true, force: true });
    }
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

  it('rejects instant vs:progress/vs:finish score=4000 at t=0s, blocks <4s target wins, and accepts paced progress', () => {
    vi.useFakeTimers();
    const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'kc-ac-pace-'));
    try {
      const lb = new LeaderboardStore(path.join(tmpDir, 'lb.json'));
      const mm = new Matchmaker(lb, path.join(tmpDir, 'players.json'));

      const ws1 = new MockSocket();
      const ws2 = new MockSocket();
      const s1 = mm.registerSocket(ws1 as unknown as WebSocket);
      const s2 = mm.registerSocket(ws2 as unknown as WebSocket);

      mm.handleMessage(s1, JSON.stringify({ type: 'hello', playerId: 'KC-PACE01', username: 'Ali' }));
      mm.handleMessage(s2, JSON.stringify({ type: 'hello', playerId: 'KC-PACE02', username: 'Veli' }));

      mm.handleMessage(s1, JSON.stringify({ type: 'vs:queue_join', tierId: 'blitz_1000', mmrFilter: 'same_league' }));
      mm.handleMessage(s2, JSON.stringify({ type: 'vs:queue_join', tierId: 'blitz_1000', mmrFilter: 'same_league' }));
      expect(ws1.sent.some((m) => m.type === 'vs:match_found')).toBe(true);

      // Instant score: 4000 at t=0s via vs:progress and vs:finish must both be rejected
      mm.handleMessage(s1, JSON.stringify({ type: 'vs:progress', score: 4000, eliminated: false }));
      mm.handleMessage(s1, JSON.stringify({ type: 'vs:finish', score: 4000, eliminated: false }));
      expect(ws1.sent.some((m) => m.type === 'vs:result')).toBe(false);
      expect(ws2.sent.some((m) => m.type === 'vs:opponent_progress')).toBe(false);

      // Even at t=3.5s (<4s), attempting target score win (1000) is blocked
      vi.advanceTimersByTime(3_500);
      mm.handleMessage(s1, JSON.stringify({ type: 'vs:progress', score: 1000, eliminated: false }));
      mm.handleMessage(s1, JSON.stringify({ type: 'vs:finish', score: 1000, eliminated: false }));
      expect(ws1.sent.some((m) => m.type === 'vs:result')).toBe(false);
      expect(ws2.sent.some((m) => m.type === 'vs:opponent_progress' && m.score === 1000)).toBe(false);

      // At t=4.5s (maxScoreByTime = 850), paced progress 700 succeeds
      vi.advanceTimersByTime(1_000);
      mm.handleMessage(s1, JSON.stringify({ type: 'vs:progress', score: 700, eliminated: false }));
      expect(ws2.sent.some((m) => m.type === 'vs:opponent_progress' && m.score === 700)).toBe(true);
      expect(ws1.sent.some((m) => m.type === 'vs:result')).toBe(false);

      // At t=7.0s (elapsedSec=7 >= 4, maxScoreByTime = 1200), reaching target 1050 succeeds and ends match
      vi.advanceTimersByTime(2_500);
      mm.handleMessage(s1, JSON.stringify({ type: 'vs:progress', score: 1050, eliminated: false }));
      const result1 = ws1.sent.find((m) => m.type === 'vs:result') as { reward: { won: boolean } } | undefined;
      expect(result1?.reward.won).toBe(true);

      // Also verify single-message jump > 1800 is rejected even at t=30s on legend_4000
      lb.submitVsRating({ playerId: 'KC-LEG001', username: 'Legend1', country: 'TR', vsRating: 800, vsWins: 10 });
      lb.submitVsRating({ playerId: 'KC-LEG002', username: 'Legend2', country: 'TR', vsRating: 820, vsWins: 12 });
      const wsL1 = new MockSocket();
      const wsL2 = new MockSocket();
      const sL1 = mm.registerSocket(wsL1 as unknown as WebSocket);
      const sL2 = mm.registerSocket(wsL2 as unknown as WebSocket);
      mm.handleMessage(sL1, JSON.stringify({ type: 'hello', playerId: 'KC-LEG001', username: 'Legend1' }));
      mm.handleMessage(sL2, JSON.stringify({ type: 'hello', playerId: 'KC-LEG002', username: 'Legend2' }));
      mm.handleMessage(sL1, JSON.stringify({ type: 'vs:queue_join', tierId: 'legend_4000', mmrFilter: 'same_league' }));
      mm.handleMessage(sL2, JSON.stringify({ type: 'vs:queue_join', tierId: 'legend_4000', mmrFilter: 'same_league' }));
      vi.advanceTimersByTime(30_000);
      mm.handleMessage(sL1, JSON.stringify({ type: 'vs:progress', score: 2000, eliminated: false }));
      expect(wsL2.sent.some((m) => m.type === 'vs:opponent_progress' && m.score === 2000)).toBe(false);
    } finally {
      vi.useRealTimers();
      fs.rmSync(tmpDir, { recursive: true, force: true });
    }
  });

  it('enforces tier.minMmrRequired on queue_join & room_create and enforces higher_challenge matchmaking rules', () => {
    const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'kc-tier-mmr-'));
    try {
      const lb = new LeaderboardStore(path.join(tmpDir, 'lb.json'));
      const mm = new Matchmaker(lb, path.join(tmpDir, 'players.json'));

      const wsLow = new MockSocket();
      const wsMid = new MockSocket();
      const wsHigh = new MockSocket();
      const wsEqual = new MockSocket();

      const sLow = mm.registerSocket(wsLow as unknown as WebSocket);
      const sMid = mm.registerSocket(wsMid as unknown as WebSocket);
      const sHigh = mm.registerSocket(wsHigh as unknown as WebSocket);
      const sEqual = mm.registerSocket(wsEqual as unknown as WebSocket);

      // Low player (unseen -> capped at 150 MMR)
      mm.handleMessage(sLow, JSON.stringify({ type: 'hello', playerId: 'KC-LOW001', username: 'Low', vsRating: 999 }));
      // Mid (350 MMR) and Equal (350 MMR) and High (800 MMR) seeded server-side
      lb.submitVsRating({ playerId: 'KC-MID001', username: 'Mid', country: 'TR', vsRating: 350, vsWins: 4 });
      lb.submitVsRating({ playerId: 'KC-EQL001', username: 'Equal', country: 'TR', vsRating: 350, vsWins: 5 });
      lb.submitVsRating({ playerId: 'KC-HIGH01', username: 'High', country: 'TR', vsRating: 800, vsWins: 20 });

      mm.handleMessage(sMid, JSON.stringify({ type: 'hello', playerId: 'KC-MID001', username: 'Mid' }));
      mm.handleMessage(sEqual, JSON.stringify({ type: 'hello', playerId: 'KC-EQL001', username: 'Equal' }));
      mm.handleMessage(sHigh, JSON.stringify({ type: 'hello', playerId: 'KC-HIGH01', username: 'High' }));

      // Low player (150 MMR) is blocked from master_2500 (minMmrRequired=300) and legend_4000 (700)
      mm.handleMessage(sLow, JSON.stringify({ type: 'vs:queue_join', tierId: 'master_2500', mmrFilter: 'any' }));
      mm.handleMessage(sLow, JSON.stringify({ type: 'vs:room_create', tierId: 'master_2500', isPrivate: false }));
      mm.handleMessage(sLow, JSON.stringify({ type: 'vs:room_create', tierId: 'legend_4000', isPrivate: true }));
      expect(wsLow.sent.filter((m) => m.type === 'vs:error').length).toBe(3);
      expect(wsLow.sent.some((m) => m.type === 'vs:room_created')).toBe(false);

      // Mid player (350 MMR) can create master_2500 room, but is rejected on legend_4000 (700)
      mm.handleMessage(sMid, JSON.stringify({ type: 'vs:queue_join', tierId: 'legend_4000', mmrFilter: 'any' }));
      expect(wsMid.sent.some((m) => m.type === 'vs:error')).toBe(true);
      mm.handleMessage(sMid, JSON.stringify({ type: 'vs:room_create', tierId: 'master_2500', isPrivate: false }));
      expect(wsMid.sent.some((m) => m.type === 'vs:room_created')).toBe(true);
      mm.handleMessage(sMid, JSON.stringify({ type: 'vs:room_leave' }));

      // higher_challenge must NOT pair equal (350 vs 350) or lower (350 vs 150) opponents
      mm.handleMessage(sMid, JSON.stringify({ type: 'vs:queue_join', tierId: 'standard_1500', mmrFilter: 'higher_challenge' }));
      mm.handleMessage(sEqual, JSON.stringify({ type: 'vs:queue_join', tierId: 'standard_1500', mmrFilter: 'any' }));
      expect(wsMid.sent.some((m) => m.type === 'vs:match_found')).toBe(false);
      expect(wsEqual.sent.some((m) => m.type === 'vs:match_found')).toBe(false);
      mm.handleMessage(sEqual, JSON.stringify({ type: 'vs:queue_leave' }));

      mm.handleMessage(sLow, JSON.stringify({ type: 'vs:queue_join', tierId: 'standard_1500', mmrFilter: 'any' }));
      expect(wsMid.sent.some((m) => m.type === 'vs:match_found')).toBe(false);
      expect(wsLow.sent.some((m) => m.type === 'vs:match_found')).toBe(false);
      mm.handleMessage(sLow, JSON.stringify({ type: 'vs:queue_leave' }));

      // Keep sMid (350, higher_challenge), pair with sHigh (800, any) -> >= 350 + 150 -> PAIRS!
      mm.handleMessage(sHigh, JSON.stringify({ type: 'vs:queue_join', tierId: 'standard_1500', mmrFilter: 'any' }));
      expect(wsMid.sent.some((m) => m.type === 'vs:match_found')).toBe(true);
      expect(wsHigh.sent.some((m) => m.type === 'vs:match_found')).toBe(true);

      // Also verify higher_challenge (150) pairs with same_league (350, diff=200 <= 260, 350 >= 150+150)
      mm.handleMessage(sLow, JSON.stringify({ type: 'vs:queue_join', tierId: 'blitz_1000', mmrFilter: 'higher_challenge' }));
      mm.handleMessage(sEqual, JSON.stringify({ type: 'vs:queue_join', tierId: 'blitz_1000', mmrFilter: 'same_league' }));
      expect(wsLow.sent.some((m) => m.type === 'vs:match_found')).toBe(true);
      expect(wsEqual.sent.some((m) => m.type === 'vs:match_found')).toBe(true);
    } finally {
      fs.rmSync(tmpDir, { recursive: true, force: true });
    }
  });

  it('prevents hello from inflating existing server vsRating/vsWins and caps unseen players at <= 150 MMR', () => {
    const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'kc-hello-cap-'));
    try {
      const lb = new LeaderboardStore(path.join(tmpDir, 'lb.json'));
      const mm = new Matchmaker(lb, path.join(tmpDir, 'players.json'));

      // Unseen player claiming 3500 MMR & 99 wins gets capped to 150 MMR & 0 wins
      const wsNew = new MockSocket();
      const sNew = mm.registerSocket(wsNew as unknown as WebSocket);
      mm.handleMessage(
        sNew,
        JSON.stringify({
          type: 'hello',
          playerId: 'KC-UNSEEN1',
          username: 'Spoofer',
          vsRating: 3500,
          vsWins: 99,
        })
      );
      expect(sNew.vsRating).toBe(150);
      expect(sNew.vsWins).toBe(0);
      expect(lb.getVsPlayer('KC-UNSEEN1')).toMatchObject({ vsRating: 150, vsWins: 0 });
      expect(mm.getPlayerPublicProfile('KC-UNSEEN1')).toMatchObject({ vsRating: 150, vsWins: 0 });

      // Existing server-known player cannot overwrite stored rating/wins via hello
      lb.submitVsRating({
        playerId: 'KC-KNOWN1',
        username: 'Veteran',
        country: 'TR',
        vsRating: 920,
        vsWins: 17,
      });
      const wsKnown = new MockSocket();
      const sKnown = mm.registerSocket(wsKnown as unknown as WebSocket);
      mm.handleMessage(
        sKnown,
        JSON.stringify({
          type: 'hello',
          playerId: 'KC-KNOWN1',
          username: 'Veteran',
          vsRating: 4999,
          vsWins: 500,
        })
      );
      expect(sKnown.vsRating).toBe(920);
      expect(sKnown.vsWins).toBe(17);
      expect(lb.getVsPlayer('KC-KNOWN1')).toMatchObject({ vsRating: 920, vsWins: 17 });
    } finally {
      fs.rmSync(tmpDir, { recursive: true, force: true });
    }
  });

  it('resumes an active VS match via vs:match_resumed when a disconnected player reconnects inside disconnectGraceMs', () => {
    vi.useFakeTimers();
    const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'kc-grace-resume-'));
    let mm: Matchmaker | null = null;
    try {
      const lb = new LeaderboardStore(path.join(tmpDir, 'lb.json'));
      mm = new Matchmaker(lb, path.join(tmpDir, 'players.json'));

      const ws1 = new MockSocket();
      const ws2 = new MockSocket();
      const s1 = mm.registerSocket(ws1 as unknown as WebSocket);
      const s2 = mm.registerSocket(ws2 as unknown as WebSocket);

      mm.handleMessage(s1, JSON.stringify({ type: 'hello', playerId: 'KC-REC001', username: 'Ali', vsRating: 400 }));
      mm.handleMessage(s2, JSON.stringify({ type: 'hello', playerId: 'KC-REC002', username: 'Veli', vsRating: 410 }));

      mm.handleMessage(s1, JSON.stringify({ type: 'vs:queue_join', tierId: 'blitz_1000', mmrFilter: 'same_league' }));
      mm.handleMessage(s2, JSON.stringify({ type: 'vs:queue_join', tierId: 'blitz_1000', mmrFilter: 'same_league' }));

      const found = ws1.sent.find((m) => m.type === 'vs:match_found') as { matchId: string; seed: number };
      expect(found?.matchId).toBeTruthy();

      // Advance 5s and exchange live progress before disconnect
      vi.advanceTimersByTime(5_000);
      mm.handleMessage(s1, JSON.stringify({ type: 'vs:progress', score: 300, eliminated: false }));
      mm.handleMessage(s2, JSON.stringify({ type: 'vs:progress', score: 450, eliminated: false }));

      // Player 1 drops connection during live match -> opponent receives offline status + graceMs, no immediate forfeit
      mm.handleDisconnect(s1.sessionId);
      expect(ws2.sent.some((m) => m.type === 'vs:result')).toBe(false);
      expect(ws2.sent).toContainEqual({
        type: 'vs:opponent_status',
        matchId: found.matchId,
        connected: false,
        graceMs: 12_000,
      });

      // Advance 6s inside default 12_000ms grace window -> still active
      vi.advanceTimersByTime(6_000);
      expect(ws2.sent.some((m) => m.type === 'vs:result')).toBe(false);

      // Player 1 reconnects on a new socket with the same playerId
      const ws1Reconn = new MockSocket();
      const s1Reconn = mm.registerSocket(ws1Reconn as unknown as WebSocket);
      mm.handleMessage(s1Reconn, JSON.stringify({ type: 'hello', playerId: 'KC-REC001', username: 'Ali' }));

      expect(s1Reconn.matchId).toBe(found.matchId);
      const resumed = ws1Reconn.sent.find((m) => m.type === 'vs:match_resumed');
      expect(resumed).toMatchObject({
        type: 'vs:match_resumed',
        matchId: found.matchId,
        seed: found.seed,
        tierId: 'blitz_1000',
        mode: 'ranked',
        roomMode: 'ranked',
        myScore: 300,
        opponentScore: 450,
        remainingSec: 49,
      });
      expect(ws2.sent).toContainEqual({
        type: 'vs:opponent_status',
        matchId: found.matchId,
        connected: true,
      });

      // Duplicate hello on the same already-bound live socket must not spam vs:match_resumed
      mm.handleMessage(s1Reconn, JSON.stringify({ type: 'hello', playerId: 'KC-REC001', username: 'Ali' }));
      expect(ws1Reconn.sent.filter((m) => m.type === 'vs:match_resumed').length).toBe(1);

      // Advancing well past original 12s grace window must NOT forfeit after reconnect
      vi.advanceTimersByTime(10_000);
      expect(ws2.sent.some((m) => m.type === 'vs:result')).toBe(false);

      // Player 1 finishes match on the resumed socket and wins cleanly
      vi.advanceTimersByTime(5_000);
      mm.handleMessage(s1Reconn, JSON.stringify({ type: 'vs:progress', score: 1000, eliminated: false }));
      const res1 = ws1Reconn.sent.find((m) => m.type === 'vs:result') as { reward: { won: boolean } } | undefined;
      const res2 = ws2.sent.find((m) => m.type === 'vs:result') as { reward: { won: boolean } } | undefined;
      expect(res1?.reward.won).toBe(true);
      expect(res2?.reward.won).toBe(false);
      expect(vi.getTimerCount()).toBe(0);
    } finally {
      mm?.destroy();
      vi.useRealTimers();
      fs.rmSync(tmpDir, { recursive: true, force: true });
    }
  });

  it('forfeits after disconnectGraceMs expires, keeps explicit vs:forfeit immediate, and clears timers on destroy()', () => {
    vi.useFakeTimers();
    const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'kc-grace-forfeit-'));
    let mm: Matchmaker | null = null;
    try {
      const lb = new LeaderboardStore(path.join(tmpDir, 'lb.json'));
      lb.submitVsRating({ playerId: 'KC-FORF01', username: 'Ayrilan', country: 'TR', vsRating: 400, vsWins: 5 });
      lb.submitVsRating({ playerId: 'KC-FORF02', username: 'Kalan', country: 'TR', vsRating: 400, vsWins: 5 });
      lb.submitVsRating({ playerId: 'KC-FORF03', username: 'Teslim', country: 'TR', vsRating: 400, vsWins: 5 });
      lb.submitVsRating({ playerId: 'KC-FORF04', username: 'Kopan', country: 'TR', vsRating: 400, vsWins: 5 });

      mm = new Matchmaker(lb, path.join(tmpDir, 'players.json'), undefined, { disconnectGraceMs: 4_000 });

      const ws1 = new MockSocket();
      const ws2 = new MockSocket();
      const s1 = mm.registerSocket(ws1 as unknown as WebSocket);
      const s2 = mm.registerSocket(ws2 as unknown as WebSocket);

      mm.handleMessage(s1, JSON.stringify({ type: 'hello', playerId: 'KC-FORF01', username: 'Ayrilan' }));
      mm.handleMessage(s2, JSON.stringify({ type: 'hello', playerId: 'KC-FORF02', username: 'Kalan' }));

      mm.handleMessage(s1, JSON.stringify({ type: 'vs:queue_join', tierId: 'blitz_1000', mmrFilter: 'same_league' }));
      mm.handleMessage(s2, JSON.stringify({ type: 'vs:queue_join', tierId: 'blitz_1000', mmrFilter: 'same_league' }));
      const m1 = ws2.sent.find((m) => m.type === 'vs:match_found') as { matchId: string };
      expect(m1?.matchId).toBeTruthy();

      vi.advanceTimersByTime(5_000);
      mm.handleMessage(s2, JSON.stringify({ type: 'vs:progress', score: 250, eliminated: false }));

      // Player 1 disconnects and never comes back
      mm.handleDisconnect(s1.sessionId);
      expect(ws2.sent).toContainEqual({
        type: 'vs:opponent_status',
        matchId: m1.matchId,
        connected: false,
        graceMs: 4_000,
      });

      // Just before 4_000ms -> still no result
      vi.advanceTimersByTime(3_999);
      expect(ws2.sent.some((m) => m.type === 'vs:result')).toBe(false);

      // At 4_000ms -> forfeit victory delivered to remaining player and MMR persisted
      vi.advanceTimersByTime(1);
      const forfeitRes = ws2.sent.find((m) => m.type === 'vs:result') as
        | { matchId: string; reward: { won: boolean; mmrDelta: number } }
        | undefined;
      expect(forfeitRes?.matchId).toBe(m1.matchId);
      expect(forfeitRes?.reward.won).toBe(true);
      expect(forfeitRes?.reward.mmrDelta).toBeGreaterThan(0);
      expect(s2.matchId).toBeNull();
      expect(lb.getVsPlayer('KC-FORF02')!.vsRating).toBeGreaterThan(400);
      expect(lb.getVsPlayer('KC-FORF01')!.vsRating).toBeLessThan(400);

      // Explicit vs:forfeit must still resolve immediately without waiting for grace timer
      const ws3 = new MockSocket();
      const s3 = mm.registerSocket(ws3 as unknown as WebSocket);
      mm.handleMessage(s3, JSON.stringify({ type: 'hello', playerId: 'KC-FORF03', username: 'Teslim' }));
      mm.handleMessage(s2, JSON.stringify({ type: 'vs:queue_join', tierId: 'blitz_1000', mmrFilter: 'same_league' }));
      mm.handleMessage(s3, JSON.stringify({ type: 'vs:queue_join', tierId: 'blitz_1000', mmrFilter: 'same_league' }));
      const m2 = [...ws2.sent].reverse().find((m) => m.type === 'vs:match_found') as { matchId: string };
      mm.handleMessage(s3, JSON.stringify({ type: 'vs:forfeit' }));
      const immediateRes = [...ws2.sent].reverse().find((m) => m.type === 'vs:result') as { matchId: string; reward: { won: boolean } };
      expect(immediateRes.matchId).toBe(m2.matchId);
      expect(immediateRes.reward.won).toBe(true);

      // Pending grace timers are cancelled cleanly by destroy()
      const ws4 = new MockSocket();
      const s4 = mm.registerSocket(ws4 as unknown as WebSocket);
      mm.handleMessage(s4, JSON.stringify({ type: 'hello', playerId: 'KC-FORF04', username: 'Kopan' }));
      mm.handleMessage(s2, JSON.stringify({ type: 'vs:queue_join', tierId: 'blitz_1000', mmrFilter: 'same_league' }));
      mm.handleMessage(s4, JSON.stringify({ type: 'vs:queue_join', tierId: 'blitz_1000', mmrFilter: 'same_league' }));
      const m3 = [...ws2.sent].reverse().find((m) => m.type === 'vs:match_found') as { matchId: string };
      mm.handleDisconnect(s4.sessionId);
      expect(vi.getTimerCount()).toBeGreaterThan(0);

      mm.destroy();
      expect(vi.getTimerCount()).toBe(0);
      vi.advanceTimersByTime(10_000);
      expect(ws2.sent.some((m) => m.type === 'vs:result' && m.matchId === m3.matchId)).toBe(false);
    } finally {
      mm?.destroy();
      vi.useRealTimers();
      fs.rmSync(tmpDir, { recursive: true, force: true });
    }
  });
});
