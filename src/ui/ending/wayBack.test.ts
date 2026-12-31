import { describe, expect, it } from 'vitest';
import { createInitialState } from '../../sim/engine';
import type { GameState } from '../../sim/types';
import { keepWayBack, waysBack } from './wayBack';

const start = createInitialState(7);
const at = (year: number, over: Partial<GameState> = {}): GameState => ({ ...start, year, ...over });
const fell = { id: 'insolvency' as const, title: 'x', description: 'x', year: 1740 };
const live = (from: number, to: number) => {
  let kept: GameState[] = [];
  for (let y = from; y <= to; y += 2) kept = keepWayBack(kept, at(y));
  return kept;
};

describe('the way back after a loss', () => {
  it('keeps the start of the Era and a few later decades, however long the game', () => {
    expect(live(1682, 1740).map((s) => s.year)).toEqual([1682, 1712, 1722, 1732]);
  });

  it('offers a year at least ten years before the fall, and the start', () => {
    expect(waysBack(live(1682, 1738), at(1740, { failure: fell })).map((s) => s.year)).toEqual([1722, 1682]);
  });

  it('puts the last urgent petition first', () => {
    expect(waysBack(live(1682, 1738), at(1740, { failure: fell }), at(1736)).map((s) => s.year)).toEqual([1736, 1722, 1682]);
  });

  it('offers only the start when the fall came early, and nothing for another city', () => {
    expect(waysBack(live(1682, 1688), at(1690, { failure: fell })).map((s) => s.year)).toEqual([1682]);
    expect(waysBack(live(1682, 1700), at(1740, { seed: 8, failure: fell }))).toEqual([]);
  });

  it('forgets what lies ahead once the player goes back, and starts over in a new Era', () => {
    expect(keepWayBack(live(1682, 1740), at(1722)).map((s) => s.year)).toEqual([1682, 1712, 1722]);
    expect(keepWayBack(live(1682, 1740), at(1854, { eraId: 'era2' })).map((s) => s.year)).toEqual([1854]);
  });
});
