/**
 * Pure deterministic Mulberry32 PRNG.
 * Advances rngState explicitly without global mutable state.
 */
export function nextRandom(rngState: number): { value: number; nextState: number } {
  let t = (rngState + 0x6d2b79f5) | 0;
  const nextState = t;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  const value = ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  return { value, nextState };
}

export function clamp(val: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, val));
}

export function round1(val: number): number {
  return Math.round(val * 10) / 10;
}

/**
 * One draw for one named purpose this turn, from 0 up to 1. Draws do not disturb each other, so two cities that differ
 * only by a Law meet the same luck. Advance `rngState` once a turn with `nextRandom`.
 */
export function rollFor(rngState: number, purpose: string): number {
  let h = 2166136261;
  for (let i = 0; i < purpose.length; i++) h = Math.imul(h ^ purpose.charCodeAt(i), 16777619);
  return nextRandom((rngState ^ h) | 0).value;
}

/** Picks one item by its own named draw. Adding or dropping another item seldom changes the choice. */
export function pickFor<T>(rngState: number, purpose: string, items: readonly T[], name: (item: T) => string): T {
  let best = items[0];
  let high = -1;
  for (const item of items) {
    const value = rollFor(rngState, `${purpose}:${name(item)}`);
    if (value > high) { high = value; best = item; }
  }
  return best;
}
