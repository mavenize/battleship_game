/** A deterministic random number generator. */
export type Rng = {
  /** A float in [0, 1). */
  readonly next: () => number;
  /** An integer in [0, max). */
  readonly int: (max: number) => number;
};

/**
 * A seeded generator (mulberry32). The same seed always gives the same
 * sequence, so a reducer that receives a seed stays pure and replayable.
 */
export function createRng(seed: number): Rng {
  let state = seed >>> 0;
  const next = () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  return {
    next,
    int: (max) => Math.floor(next() * max),
  };
}

/** A fresh seed for an action. Call it in event handlers and timers, never in a reducer. */
export function newSeed(): number {
  return Math.floor(Math.random() * 4294967296);
}

/** A random element of a non-empty list. */
export function pick<T>(rng: Rng, items: readonly T[]): T {
  const item = items[rng.int(items.length)];
  if (item === undefined) {
    throw new RangeError("pick() needs a non-empty list");
  }
  return item;
}
