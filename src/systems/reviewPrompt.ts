export type ReviewPromptStatus = 'idle' | 'dismissed' | 'rated' | 'feedback';

export type ReviewHappyMoment = 'new_record' | 'vs_win' | 'big_combo';

export interface ReviewPromptState {
  status: ReviewPromptStatus;
  lastPromptAt: number;
  promptCount: number;
}

export interface ShouldPromptReviewParams {
  totalGamesPlayed: number;
  happyMoment: ReviewHappyMoment;
  nowMs?: number;
}

export const REVIEW_PROMPT_STORAGE_KEY = 'kuboclash_review_v1';
export const REVIEW_COOLDOWN_MS = 14 * 24 * 60 * 60 * 1000;
export const REVIEW_MAX_PROMPTS = 3;
export const REVIEW_MIN_GAMES = 2;

const PLAY_STORE_REVIEW_URL =
  'https://play.google.com/store/apps/details?id=com.kuboclash.game';

const VALID_STATUSES: readonly ReviewPromptStatus[] = [
  'idle',
  'dismissed',
  'rated',
  'feedback',
];

const VALID_HAPPY_MOMENTS: readonly ReviewHappyMoment[] = [
  'new_record',
  'vs_win',
  'big_combo',
];

function createInitialReviewPromptState(): ReviewPromptState {
  return {
    status: 'idle',
    lastPromptAt: 0,
    promptCount: 0,
  };
}

function getStorage(): Storage | null {
  try {
    if (typeof globalThis !== 'undefined' && 'localStorage' in globalThis && globalThis.localStorage) {
      return globalThis.localStorage;
    }
  } catch {
    // Ignore restricted storage access
  }
  return null;
}

export function loadReviewPromptState(): ReviewPromptState {
  const storage = getStorage();
  if (!storage) {
    return createInitialReviewPromptState();
  }
  try {
    const raw = storage.getItem(REVIEW_PROMPT_STORAGE_KEY);
    if (!raw) {
      return createInitialReviewPromptState();
    }
    const parsed = JSON.parse(raw) as Partial<ReviewPromptState> | null;
    if (!parsed || typeof parsed !== 'object') {
      return createInitialReviewPromptState();
    }
    const status: ReviewPromptStatus =
      typeof parsed.status === 'string' &&
      (VALID_STATUSES as readonly string[]).includes(parsed.status)
        ? (parsed.status as ReviewPromptStatus)
        : 'idle';
    const lastPromptAt =
      typeof parsed.lastPromptAt === 'number' &&
      Number.isFinite(parsed.lastPromptAt) &&
      parsed.lastPromptAt >= 0
        ? parsed.lastPromptAt
        : 0;
    const promptCount =
      typeof parsed.promptCount === 'number' &&
      Number.isFinite(parsed.promptCount) &&
      parsed.promptCount >= 0
        ? Math.floor(parsed.promptCount)
        : 0;

    return {
      status,
      lastPromptAt,
      promptCount,
    };
  } catch {
    return createInitialReviewPromptState();
  }
}

function saveReviewPromptState(state: ReviewPromptState): void {
  const storage = getStorage();
  if (!storage) return;
  try {
    storage.setItem(REVIEW_PROMPT_STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota errors
  }
}

export function shouldPromptReview(params: ShouldPromptReviewParams): boolean {
  const { totalGamesPlayed, happyMoment, nowMs = Date.now() } = params;

  // Never interrupt the first game / first 30 seconds
  if (!Number.isFinite(totalGamesPlayed) || totalGamesPlayed < REVIEW_MIN_GAMES) {
    return false;
  }

  // Only trigger on verified happy moments
  if (!(VALID_HAPPY_MOMENTS as readonly string[]).includes(happyMoment)) {
    return false;
  }

  const state = loadReviewPromptState();

  if (state.status === 'rated' || state.status === 'feedback') {
    return false;
  }

  if (state.promptCount >= REVIEW_MAX_PROMPTS) {
    return false;
  }

  if (state.status === 'dismissed') {
    const elapsed = nowMs - state.lastPromptAt;
    if (elapsed < REVIEW_COOLDOWN_MS) {
      return false;
    }
  }

  return true;
}

export function markReviewPromptShown(nowMs = Date.now()): ReviewPromptState {
  const prev = loadReviewPromptState();
  const next: ReviewPromptState = {
    ...prev,
    lastPromptAt: nowMs,
    promptCount: prev.promptCount + 1,
  };
  saveReviewPromptState(next);
  return next;
}

export function markReviewRated(nowMs = Date.now()): ReviewPromptState {
  const prev = loadReviewPromptState();
  const next: ReviewPromptState = {
    status: 'rated',
    lastPromptAt: nowMs,
    promptCount: Math.max(1, prev.promptCount),
  };
  saveReviewPromptState(next);
  return next;
}

export function markReviewDismissed(nowMs = Date.now()): ReviewPromptState {
  const prev = loadReviewPromptState();
  const next: ReviewPromptState = {
    status: 'dismissed',
    lastPromptAt: nowMs,
    promptCount: Math.max(1, prev.promptCount),
  };
  saveReviewPromptState(next);
  return next;
}

export function markReviewFeedback(nowMs = Date.now()): ReviewPromptState {
  const prev = loadReviewPromptState();
  const next: ReviewPromptState = {
    status: 'feedback',
    lastPromptAt: nowMs,
    promptCount: Math.max(1, prev.promptCount),
  };
  saveReviewPromptState(next);
  return next;
}

export function getPlayStoreReviewUrl(): string {
  return PLAY_STORE_REVIEW_URL;
}
