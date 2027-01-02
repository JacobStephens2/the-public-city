import { nextRandom } from '../rng';

/** A private stream of chance, started from one number and thrown away after use. */
export interface Dice {
  roll(): number;
  chance(probability: number): boolean;
  int(from: number, to: number): number;
  pick<T>(items: readonly T[]): T;
  weighted<T>(items: readonly T[], weight: (item: T) => number): T | undefined;
}

export function dice(start: number): Dice {
  let state = start | 0;
  const roll = () => {
    const r = nextRandom(state);
    state = r.nextState;
    return r.value;
  };
  return {
    roll,
    chance: (p) => roll() < p,
    int: (from, to) => from + Math.floor(roll() * (to - from + 1)),
    pick: (items) => items[Math.floor(roll() * items.length)],
    weighted: (items, weight) => {
      const weights = items.map((i) => Math.max(0, weight(i)));
      const total = weights.reduce((s, w) => s + w, 0);
      if (total <= 0) return undefined;
      let at = roll() * total;
      for (let i = 0; i < items.length; i += 1) {
        at -= weights[i];
        if (at < 0) return items[i];
      }
      return items[items.length - 1];
    },
  };
}

/** A small stable number for a piece of text. */
export function hash(text: string): number {
  let h = 2166136261;
  for (let i = 0; i < text.length; i += 1) h = Math.imul(h ^ text.charCodeAt(i), 16777619);
  return h >>> 0;
}
