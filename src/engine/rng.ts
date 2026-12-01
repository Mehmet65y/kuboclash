export interface SeededRng {
  next: () => number; // [0, 1)
  nextInt: (maxExclusive: number) => number;
  pick: <T>(items: readonly T[]) => T;
}

/**
 * Deterministic Mulberry32 PRNG so 1v1 VS players receive the exact same
 * piece sequence when initialized with the same match seed.
 */
export function createRng(seed: number): SeededRng {
  let state = seed >>> 0;
  if (state === 0) state = 0x6d2b79f5;

  const next = (): number => {
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };

  const nextInt = (maxExclusive: number): number => {
    if (maxExclusive <= 0) return 0;
    return Math.floor(next() * maxExclusive);
  };

  const pick = <T>(items: readonly T[]): T => {
    return items[nextInt(items.length)];
  };

  return { next, nextInt, pick };
}

export function hashStringToSeed(str: string): number {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}
