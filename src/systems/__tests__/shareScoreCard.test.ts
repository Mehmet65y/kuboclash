import { describe, expect, it } from 'vitest';
import { createDefaultProfile } from '../economy';
import { buildShareText } from '../shareScoreCard';

describe('Shareable Score & Rank Card System', () => {
  it('formats Turkish share text with player username, league, score, and challenge ID across all modes', () => {
    const profile = {
      ...createDefaultProfile(),
      id: 'KC-88TEST',
      username: 'TahaPro',
      vsRating: 1850,
    };

    const classicTxt = buildShareText({
      kind: 'classic',
      profile,
      score: 4520,
      isNewRecord: true,
    });
    expect(classicTxt).toContain('TahaPro');
    expect(classicTxt).toContain('Usta Ligi');
    expect(classicTxt).toContain('YENİ REKOR');
    expect(classicTxt).toContain('KC-88TEST');

    const vsTxt = buildShareText({
      kind: 'vs',
      profile,
      score: 1500,
      vsOpponentName: 'FirtinaEce',
      vsOpponentScore: 1120,
      vsWon: true,
    });
    expect(vsTxt).toContain('Kazandım');
    expect(vsTxt).toContain('FirtinaEce');

    const advTxt = buildShareText({
      kind: 'adventure',
      profile,
      score: 2600,
      adventureLevelId: 7,
      adventureStars: 3,
    });
    expect(advTxt).toContain('Bölüm 7');
    expect(advTxt).toContain('3/3 Yıldız');
  });
});
