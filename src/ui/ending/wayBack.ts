import type { GameState } from '../../sim/types';

const GAP = 10;
const KEPT = 3;

/**
 * Places in the past a fallen Steward can go back to: the first turn of this
 * Era, then one every ten years, the last few only. Pure.
 */
export function keepWayBack(kept: GameState[], now: GameState): GameState[] {
  if (now.failure || now.eraComplete) return kept;
  const here = kept.filter((s) => s.eraId === now.eraId && s.seed === now.seed && s.year <= now.year);
  const last = here.at(-1);
  if (!last || now.year - last.year >= GAP) {
    const [start, ...later] = [...here, now];
    return [start, ...later.slice(-KEPT)];
  }
  return here.length === kept.length ? kept : here;
}

/** The years worth offering, latest first: when the last urgent petition came, a decade or more ago, and the start of the Era. */
export function waysBack(kept: GameState[], fallen: GameState, urgentStart?: GameState): GameState[] {
  const past = kept.filter((s) => s.eraId === fallen.eraId && s.seed === fallen.seed && s.year < fallen.year);
  const all = [urgentStart, past.filter((s) => fallen.year - s.year >= GAP).at(-1), past[0]];
  return all.filter((s, i): s is GameState => Boolean(s) && all.findIndex((o) => o?.year === s!.year) === i).sort((a, b) => b.year - a.year);
}
