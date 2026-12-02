import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { describe, expect, it, vi } from 'vitest';
import { LeaderboardStore } from '../leaderboardStore';

describe('LeaderboardStore (Faz 2 Backend)', () => {
  it('validates classic score bounds and updates weekly & global rankings', () => {
    const store = new LeaderboardStore();
    const invalid = store.submitClassicScore({
      playerId: 'test_bad',
      username: 'Cheater',
      country: 'TR',
      score: 9_999_999,
    });
    expect(invalid.ok).toBe(false);

    const valid = store.submitClassicScore({
      playerId: 'test_player_1',
      username: 'TestKubo',
      country: 'TR',
      score: 5200,
    });
    expect(valid.ok).toBe(true);
    expect(valid.weeklyRank).toBeGreaterThan(0);
    expect(valid.globalRank).toBeGreaterThan(0);

    const weekly = store.getLeaderboard('weekly', 'test_player_1');
    const selfEntry = weekly.entries.find((e) => e.isSelf);
    expect(selfEntry?.score).toBeGreaterThanOrEqual(5200);
  });

  it('updates VS rating and assigns league badge', () => {
    const store = new LeaderboardStore();
    store.submitVsRating({
      playerId: 'test_vs_1',
      username: 'DuelMaster',
      country: 'TR',
      vsRating: 1350,
      vsWins: 40,
    });

    const vsBoard = store.getLeaderboard('vs', 'test_vs_1');
    const selfEntry = vsBoard.entries.find((e) => e.isSelf);
    expect(selfEntry?.score).toBe(1350);
    expect(selfEntry?.leagueBadge).toContain('Elmas');
  });

  it('persists and restores rankings across server restarts via cloud KV', async () => {
    const remoteKv = new Map<string, string>();
    const originalFetch = globalThis.fetch;
    globalThis.fetch = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = String(input);
      if (init?.method === 'POST') {
        const [, key, val] = JSON.parse(String(init.body)) as [string, string, string];
        remoteKv.set(key, val);
        return new Response(JSON.stringify({ result: 'OK' }), { status: 200 });
      }
      const keyPart = decodeURIComponent(url.split('/get/')[1] ?? '');
      return new Response(JSON.stringify({ result: remoteKv.get(keyPart) ?? null }), { status: 200 });
    }) as unknown as typeof fetch;

    const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'kubo-lb-'));
    try {
      const cloudConfig = { url: 'https://mock-upstash.local', token: 'tok_test' };
      const store1 = new LeaderboardStore(path.join(tmpDir, 'run1.json'), {
        cloudKey: 'test:lb',
        cloudConfig,
      });
      await store1.syncFromCloud();
      store1.submitClassicScore({
        playerId: 'KC-CLOUD1',
        username: 'BulutOyuncu',
        country: 'TR',
        score: 28500,
      });
      store1.submitVsRating({
        playerId: 'KC-CLOUD1',
        username: 'BulutOyuncu',
        country: 'TR',
        vsRating: 1640,
        vsWins: 19,
      });
      // Allow background fire-and-forget cloud POST microtask to settle
      await new Promise((r) => setTimeout(r, 20));

      // Fresh store with brand-new missing local file simulates ephemeral disk wipe
      const store2 = new LeaderboardStore(path.join(tmpDir, 'fresh_after_wipe.json'), {
        cloudKey: 'test:lb',
        cloudConfig,
      });
      const restored = await store2.syncFromCloud();
      expect(restored).toBe(true);

      const globalBoard = store2.getLeaderboard('global', 'KC-CLOUD1');
      const vsBoard = store2.getLeaderboard('vs', 'KC-CLOUD1');
      expect(globalBoard.entries.find((e) => e.isSelf)?.score).toBe(28500);
      expect(vsBoard.entries.find((e) => e.isSelf)?.score).toBe(1640);

      const summary = store2.getPlayerLeaderboardSummary('KC-CLOUD1');
      expect(summary?.username).toBe('BulutOyuncu');
      expect(summary?.globalBestScore).toBe(28500);
      expect(summary?.vsRating).toBe(1640);
      expect(summary?.vsWins).toBe(19);
    } finally {
      globalThis.fetch = originalFetch;
      fs.rmSync(tmpDir, { recursive: true, force: true });
    }
  });
});
