import { describe, expect, it } from 'vitest';
import { createDefaultProfile } from '../../systems/economy';
import { buildLeaderboard, LeaderboardEntry } from '../../systems/leaderboard';
import { reconcileLeaderboardEntries } from '../LeaderboardScreen';

describe('reconcileLeaderboardEntries', () => {
  it('returns immediate local fallback entries synchronously when remote data is absent', () => {
    const profile = {
      ...createDefaultProfile(),
      id: 'KC-PLAYER1',
      username: 'TestOyuncu',
      bestClassicScore: 24000,
    };
    const localEntries = buildLeaderboard('global', profile);
    const resolved = reconcileLeaderboardEntries('global', undefined, localEntries, profile);

    const selfIdx = resolved.findIndex((e) => e.isSelf);
    expect(selfIdx).toBe(4); // #5 behind SoraMatrix, MinhoBlocks, NovaClara, AnadoluKral
    expect(resolved.length).toBe(localEntries.length);
  });

  it('keeps true player rank (#5) when remote global entries omit the player instead of falling back to #0', () => {
    const profile = {
      ...createDefaultProfile(),
      id: 'KC-PLAYER1',
      username: 'TestOyuncu',
      bestClassicScore: 24000,
    };
    const localEntries = buildLeaderboard('global', profile);
    const remoteWithoutSelf: LeaderboardEntry[] = [
      { id: 'g1', username: 'SoraMatrix', country: 'JP', flag: '🇯🇵', score: 42900, isSelf: false },
      { id: 'g2', username: 'MinhoBlocks', country: 'KR', flag: '🇰🇷', score: 38450, isSelf: false },
      { id: 'g3', username: 'NovaClara', country: 'DE', flag: '🇩🇪', score: 33120, isSelf: false },
      { id: 'g4', username: 'AnadoluKral', country: 'TR', flag: '🇹🇷', score: 24850, isSelf: false },
      { id: 'g5', username: 'PixelMateo', country: 'BR', flag: '🇧🇷', score: 22600, isSelf: false },
    ];

    const resolved = reconcileLeaderboardEntries('global', remoteWithoutSelf, localEntries, profile);
    const selfIdx = resolved.findIndex((e) => e.isSelf);

    expect(selfIdx).toBe(4);
    expect(selfIdx + 1).toBe(5);
    expect(resolved[selfIdx].id).toBe('KC-PLAYER1');
  });

  it('matches self case-insensitively and preserves higher local score', () => {
    const profile = {
      ...createDefaultProfile(),
      id: 'KC-ABC123',
      username: 'YeniAd',
      bestClassicScore: 24000,
    };
    const localEntries = buildLeaderboard('global', profile);
    const remoteWithLowercaseSelf: LeaderboardEntry[] = [
      { id: 'g1', username: 'SoraMatrix', country: 'JP', flag: '🇯🇵', score: 42900, isSelf: false },
      { id: 'g2', username: 'MinhoBlocks', country: 'KR', flag: '🇰🇷', score: 38450, isSelf: false },
      { id: 'g3', username: 'NovaClara', country: 'DE', flag: '🇩🇪', score: 33120, isSelf: false },
      { id: 'g4', username: 'AnadoluKral', country: 'TR', flag: '🇹🇷', score: 24850, isSelf: false },
      { id: 'g5', username: 'PixelMateo', country: 'BR', flag: '🇧🇷', score: 22600, isSelf: false },
      { id: 'kc-abc123', username: 'EskiAd', country: 'TR', flag: '🇹🇷', score: 15000, isSelf: false },
    ];

    const resolved = reconcileLeaderboardEntries('global', remoteWithLowercaseSelf, localEntries, profile);
    const selfIdx = resolved.findIndex((e) => e.isSelf);

    expect(selfIdx).toBe(4);
    expect(resolved[selfIdx].score).toBe(24000);
    expect(resolved[selfIdx].username).toBe('YeniAd');
  });
});
