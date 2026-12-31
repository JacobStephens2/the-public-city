import { describe, expect, it, vi } from 'vitest';
import { createInitialState } from '../../sim/engine';
import type { LawFuturePoint, LawFutures, LawReading } from '../../sim/laws/types';

// An engine that only knows the final year's Districts, which is all the contract asks of it.
vi.mock('./engine', () => ({
  lawRecord: () => ['Rents held.'],
  lawFutures: (state: { year: number; districts: object }, _t: string, _r: LawReading, years: number): LawFutures => {
    const at = (year: number): LawFuturePoint => ({ year, rentBurden: 1, flourishing: 1, equityFloor: 1, separation: 1, treasury: 1, population: 1, legitimacy: 1 });
    const line = [at(state.year), at(state.year + years)];
    return {
      withLaw: line, withoutLaw: line,
      byDistrict: Object.fromEntries(Object.keys(state.districts).map((id) => [id, { rentWith: years, rentWithout: 0, flourishingWith: 0, flourishingWithout: 0 }])) as LawFutures['byDistrict'],
    };
  },
}));

const { runLawTask } = await import('./futures.worker');
type Answer = Parameters<Parameters<typeof runLawTask>[1]>[0];

describe('the work behind the two maps', () => {
  it('shows the comparison at once, then fills in the years between in order', () => {
    const answers: Answer[] = [];
    const reading: LawReading = { title: 'Rent', kind: 'law', clauses: [], cannot: [], reader: 'clerk' };
    runLawTask({ kind: 'futures', state: createInitialState(1682), text: 'x', reading, years: 100 }, (a) => answers.push(a));
    const frames = answers.map((a) => (a.kind === 'futures' ? a.futures.frames!.map((f) => f.year) : []));
    expect(frames[0]).toEqual([1682, 1782]);
    expect(frames.at(-1)).toEqual([1682, 1692, 1707, 1732, 1757, 1782]);
    expect(answers.at(-1)).toMatchObject({ done: true });
  });

  it('tells what a Law has done', () => {
    const post = vi.fn();
    runLawTask({ kind: 'record', state: createInitialState(1682), lawId: 'law-1' }, post);
    expect(post).toHaveBeenCalledExactlyOnceWith({ kind: 'record', lines: ['Rents held.'] });
  });
});
