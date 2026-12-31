import { expect, it, vi } from 'vitest';
import { createInitialState } from '../engine';
import type { Law } from '../laws/types';
import type { GameState } from '../types';
import { runIncidents } from './index';

vi.mock('./lawIncidents', () => ({
  lawIncidents: [
    {
      id: 'test-curfew', years: [1682, 2050], title: 'Late home', text: 'x', weight: 4, sourceIds: [], documented: false,
      law: { instrument: 'curfew', direction: 1 },
      choices: [{ label: 'a', outcome: 'a', effect: {} }, { label: 'b', outcome: 'b', effect: {} }],
    },
  ],
}));

const curfew = (over: Partial<Law> = {}, push = 60): Law => ({
  id: 'l1', text: 'Home by nine.', year: 1700,
  reading: { title: 'x', kind: 'law', clauses: [{ instrument: 'curfew', push, where: ['germantown'], words: 'x' }], cannot: [], reader: 'clerk' },
  status: 'standing', support: 50, compliance: 80, resistance: 20, force: 1, events: [], ...over,
});

/** How often the curfew story comes up, and where, over many rolls of one turn. */
function stories(year: number, laws: Law[]) {
  const city: GameState = { ...createInitialState(8, 'era1'), year, laws };
  return Array.from({ length: 1500 }, (_, i) => runIncidents({ ...city }, { ...city, rngState: i * 104729 + 1 }))
    .map((s) => s.incidents?.pending)
    .filter((p) => p?.incidentId === 'test-curfew');
}

it('tells stories of a standing Law, where it applies, most of all in its first 20 years', () => {
  const fresh = stories(1710, [curfew()]);
  const settled = stories(1730, [curfew()]);
  expect(fresh.length).toBeGreaterThan(settled.length * 2);
  expect(settled.length).toBeGreaterThan(0);
  expect(new Set(fresh.map((p) => p!.districtId))).toEqual(new Set(['germantown']));
});

it('tells none without the Law, after repeal, before it starts, if nobody obeys, or if it pushes the other way', () => {
  expect(stories(1710, [])).toEqual([]);
  expect(stories(1710, [curfew({ status: 'repealed' })])).toEqual([]);
  expect(stories(1698, [curfew()])).toEqual([]);
  expect(stories(1710, [curfew({ compliance: 5 })])).toEqual([]);
  expect(stories(1710, [curfew({}, -60)])).toEqual([]);
});
