import { beforeEach, describe, expect, it } from 'vitest';
import { createDefaultProfile, loadProfile } from '../economy';
import {
  getPlayStoreReviewUrl,
  loadReviewPromptState,
  markReviewDismissed,
  markReviewFeedback,
  markReviewPromptShown,
  markReviewRated,
  REVIEW_COOLDOWN_MS,
  REVIEW_PROMPT_STORAGE_KEY,
  shouldPromptReview,
} from '../reviewPrompt';

function createMemoryStorage(): Storage {
  const store = new Map<string, string>();
  return {
    get length() {
      return store.size;
    },
    clear() {
      store.clear();
    },
    getItem(key: string) {
      return store.has(key) ? store.get(key)! : null;
    },
    key(index: number) {
      return Array.from(store.keys())[index] ?? null;
    },
    removeItem(key: string) {
      store.delete(key);
    },
    setItem(key: string, value: string) {
      store.set(key, String(value));
    },
  };
}

describe('Smart Review Prompt & FTUE Profile Migration', () => {
  beforeEach(() => {
    const mem = createMemoryStorage();
    Object.defineProperty(globalThis, 'localStorage', {
      value: mem,
      configurable: true,
      writable: true,
    });
  });

  it('never prompts on first game (totalGamesPlayed < 2)', () => {
    expect(shouldPromptReview({ totalGamesPlayed: 0, happyMoment: 'new_record' })).toBe(false);
    expect(shouldPromptReview({ totalGamesPlayed: 1, happyMoment: 'new_record' })).toBe(false);
    expect(shouldPromptReview({ totalGamesPlayed: 1, happyMoment: 'vs_win' })).toBe(false);
    expect(shouldPromptReview({ totalGamesPlayed: 1, happyMoment: 'big_combo' })).toBe(false);
  });

  it('prompts on 2+ games during happy moments', () => {
    expect(shouldPromptReview({ totalGamesPlayed: 2, happyMoment: 'new_record' })).toBe(true);
    expect(shouldPromptReview({ totalGamesPlayed: 3, happyMoment: 'vs_win' })).toBe(true);
    expect(shouldPromptReview({ totalGamesPlayed: 5, happyMoment: 'big_combo' })).toBe(true);
  });

  it('waits 14 days after dismiss and stops permanently after 3 prompts', () => {
    const t0 = 1_700_000_000_000;

    // 1st prompt & dismiss
    markReviewPromptShown(t0);
    markReviewDismissed(t0);
    expect(
      shouldPromptReview({ totalGamesPlayed: 4, happyMoment: 'new_record', nowMs: t0 + 1000 })
    ).toBe(false);
    expect(
      shouldPromptReview({
        totalGamesPlayed: 4,
        happyMoment: 'new_record',
        nowMs: t0 + REVIEW_COOLDOWN_MS - 1,
      })
    ).toBe(false);
    expect(
      shouldPromptReview({
        totalGamesPlayed: 4,
        happyMoment: 'new_record',
        nowMs: t0 + REVIEW_COOLDOWN_MS,
      })
    ).toBe(true);

    // 2nd prompt & dismiss
    const t1 = t0 + REVIEW_COOLDOWN_MS;
    markReviewPromptShown(t1);
    markReviewDismissed(t1);
    expect(
      shouldPromptReview({
        totalGamesPlayed: 6,
        happyMoment: 'vs_win',
        nowMs: t1 + REVIEW_COOLDOWN_MS,
      })
    ).toBe(true);

    // 3rd prompt & dismiss -> max prompts (3) reached, never prompts again
    const t2 = t1 + REVIEW_COOLDOWN_MS;
    markReviewPromptShown(t2);
    markReviewDismissed(t2);
    expect(loadReviewPromptState().promptCount).toBe(3);
    expect(
      shouldPromptReview({
        totalGamesPlayed: 20,
        happyMoment: 'big_combo',
        nowMs: t2 + REVIEW_COOLDOWN_MS * 10,
      })
    ).toBe(false);
  });

  it('never prompts again after rated or feedback', () => {
    const t0 = 1_700_000_000_000;
    markReviewRated(t0);
    expect(
      shouldPromptReview({
        totalGamesPlayed: 10,
        happyMoment: 'new_record',
        nowMs: t0 + REVIEW_COOLDOWN_MS * 5,
      })
    ).toBe(false);

    globalThis.localStorage.clear();
    markReviewFeedback(t0);
    expect(
      shouldPromptReview({
        totalGamesPlayed: 10,
        happyMoment: 'vs_win',
        nowMs: t0 + REVIEW_COOLDOWN_MS * 5,
      })
    ).toBe(false);
  });

  it('handles corrupted localStorage JSON safely and returns Play Store URL', () => {
    globalThis.localStorage.setItem(REVIEW_PROMPT_STORAGE_KEY, '{invalid-json');
    expect(loadReviewPromptState()).toEqual({
      status: 'idle',
      lastPromptAt: 0,
      promptCount: 0,
    });
    expect(getPlayStoreReviewUrl()).toBe(
      'https://play.google.com/store/apps/details?id=com.kuboclash.game'
    );
  });

  it('sets ftueCompleted=false on new profiles and migrates legacy profiles safely', () => {
    const fresh = createDefaultProfile();
    expect(fresh.ftueCompleted).toBe(false);

    // Brand-new loadProfile()
    const firstLoad = loadProfile();
    expect(firstLoad.profile.ftueCompleted).toBe(false);

    // Legacy profile without ftueCompleted but with bestClassicScore > 0
    globalThis.localStorage.setItem(
      'kuboclash_profile_v1',
      JSON.stringify({ id: 'KC-LEGACY', bestClassicScore: 1200 })
    );
    expect(loadProfile().profile.ftueCompleted).toBe(true);

    // Legacy profile without ftueCompleted but with totalGamesPlayed > 0
    globalThis.localStorage.setItem(
      'kuboclash_profile_v1',
      JSON.stringify({ id: 'KC-LEG2', bestClassicScore: 0, totalGamesPlayed: 3 })
    );
    expect(loadProfile().profile.ftueCompleted).toBe(true);
  });
});
