import { describe, expect, it } from 'vitest';
import { peopleLabel, residentsAt, residentsLabel, cityCount } from '../../sim/campaign';
import { createInitialState } from '../../sim/engine';
import type { Law } from '../../sim/laws/types';
import { growth, lawLines, turningPoints } from './story';

const start = createInitialState(1682);
const law = (id: string, year: number, ended?: number): Law => ({
  id, text: id, year, support: 50, compliance: 70, resistance: 0, force: 1, status: ended ? 'repealed' : 'standing',
  reading: { title: id, kind: 'law', clauses: [], cannot: [], reader: 'clerk' },
  events: ended ? [{ year: ended, kind: 'repealed', headline: '', detail: '' }] : [],
});

describe('what the last pages choose to tell', () => {
  const state = { ...start, year: 1800, laws: [law('short', 1690, 1692), law('kept', 1790), law('long', 1684, 1780), law('old', 1700)] };

  it('keeps the Laws that stand and those that lasted, in the order they were signed', () => {
    const { lines, more } = lawLines(state, 3);
    expect(lines.map((l) => l.id)).toEqual(['long', 'old', 'kept']);
    expect(more).toBe(1);
    expect(lines[0]).toMatchObject({ until: 1780, stands: false, fate: 'Repealed after 96 years' });
    expect(lawLines(state, 9, true).lines.map((l) => l.id)).toEqual(['old', 'kept']);
  });

  it('tells the weightiest turning points and never an old save’s missing ones', () => {
    const moments = [{ year: 1700, kind: 'project' as const, weight: 1, text: 'small' }, { year: 1793, kind: 'decision' as const, weight: 5, text: 'You nursed the sick in 1793.' }];
    expect(turningPoints({ ...state, campaign: { ...start.campaign!, moments } }, 0, 4)).toEqual([{ year: 1793, text: 'You nursed the sick.' }]);
    const old = { ...state, campaign: undefined };
    expect([turningPoints(old, 0, 4), growth(old)]).toEqual([[], []]);
  });

  it('counts people the same way everywhere', () => {
    expect(residentsLabel(start)).toBe(peopleLabel(residentsAt(start, cityCount(start))));
    expect(growth({ ...start, year: 1700 })[0]).toMatchObject({ year: 1682, people: '2,500' });
  });
});
