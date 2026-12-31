import { describe, expect, it } from 'vitest';
import { advanceTurn, createInitialState } from '../../src/sim/engine';
import { DEMO_LAST_YEAR, isPastDemo } from './demo';

const at = (state: object) => JSON.stringify({ state });

describe('demo', () => {
  it('plays through 1794 and stops at the turn after', () => {
    const start = createInitialState(1682);
    expect(isPastDemo(at(start))).toBe(false);
    expect(isPastDemo(at({ ...start, year: DEMO_LAST_YEAR }))).toBe(false);
    expect(isPastDemo(at(advanceTurn({ ...start, year: DEMO_LAST_YEAR })))).toBe(true);
  });

  it('does not open later Eras', () => {
    expect(isPastDemo(at(createInitialState(1, 'era2')))).toBe(true);
  });

  it('ignores a missing or damaged save', () => {
    expect(isPastDemo('{}')).toBe(false);
    expect(isPastDemo('{')).toBe(false);
  });
});
