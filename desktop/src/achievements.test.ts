import { describe, expect, it } from 'vitest';
import { createInitialState } from '../../src/sim/engine';
import type { Household } from '../../src/sim/households/types';
import type { Law } from '../../src/sim/laws/types';
import type { GameState } from '../../src/sim/types';
import { ACHIEVEMENTS, earnedBy } from './achievements';

const start = createInitialState(1682);
const city = (over: Partial<GameState>) => earnedBy(JSON.stringify({ state: { ...start, ...over } }));

const law = (over: Partial<Law> = {}): Law => ({
  id: 'law-1', text: 'No rent may rise.', year: 1690, status: 'standing', support: 60, compliance: 80, resistance: 10, force: 1, events: [],
  reading: { title: 'No rent rises', kind: 'law', clauses: [], cannot: [], reader: 'clerk' },
  ...over,
});
const home = (id: string, over: Partial<Household> = {}): Household => ({ id, surname: id, origin: 'by ship', arrived: 1683, districtId: 'southwark', cohortId: 'c', ownsHome: false, people: [], ...over });
const remembers = { id: 'p', name: 'Ann', born: 1690, work: 'baker', memories: [{ year: 1700, text: 'We kept the house.', feeling: 'glad' as const, lawId: 'law-1' }] };
const withFranchise = (franchise: number) =>
  Object.fromEntries(Object.entries(start.districts).map(([id, d]) => [id, { ...d, cohorts: d.cohorts.map((c) => ({ ...c, franchise })) }])) as GameState['districts'];

/** One way to earn each achievement, and nothing a new city has already. */
const WAYS: Record<string, Partial<GameState>> = {
  FIRST_LAW: { laws: [law()] },
  TEN_LAWS: { laws: Array.from({ length: 10 }, () => law()) },
  STRANGE_LAW: { laws: [law({ reading: { ...law().reading, kind: 'symbolic' } })] },
  WELL_OBEYED: { year: 1700, laws: [law({ compliance: 96 })] },
  SIGNED_ANYWAY: { year: 1700, laws: [law({ support: 30 })] },
  MET_HALFWAY: { year: 1710, laws: [law({ events: [{ year: 1692, kind: 'softened', headline: '', detail: '' }] })] },
  CHANGED_MIND: { laws: [law({ status: 'repealed' })] },
  STRUCK_DOWN: { laws: [law({ status: 'struck-down' })] },
  DEAD_LETTER: { laws: [law({ status: 'dead-letter' })] },
  CENTURY_LAW: { year: 1790, laws: [law()] },
  NO_ONE_OWNED: { year: 1690, laws: [law({ reading: { ...law().reading, clauses: [{ instrument: 'freedom-from-bondage', push: 90, words: 'No one may be owned' }] } })] },
  EVERY_VOTE: { districts: withFranchise(95) },
  FLOOR_50: { turn: 10, portrait: { ...start.portrait, equityFloor: 51 } },
  COMMONWEALTH: { portrait: { ...start.portrait, archetype: 'Pluralist Commonwealth' } },
  FIVE_PROMISES: { petitions: { results: Array.from({ length: 5 }, () => ({ districtId: 'southwark', measure: 'bodilyHealth', baseline: 1, target: 2, deadline: 1690, grant: 0, year: 1690, value: 2, kept: true })) } },
  AFTER_THE_FEVER: { year: 1794, resolvedInflections: ['yellow-fever-1793'], stewardLegitimacy: 60 },
  ERA_1: { eraId: 'era1', eraComplete: true },
  ERA_2: { eraId: 'era2', eraComplete: true },
  ERA_3: { eraId: 'era3', eraComplete: true },
  ERA_4: { eraId: 'era4', eraComplete: true },
  VOTED_OUT: { failure: { id: 'legitimacy-collapse', title: '', description: '', year: 1700 } },
  STILL_HERE: { year: 1900, households: [home('a')] },
  REMEMBERED: { households: ['a', 'b', 'c'].map((id) => home(id, { people: [remembers] })) },
  NOBODY_LEFT: { year: 1854, households: [home('a'), home('b')] },
};

describe('achievements', () => {
  it('has 24 with unique ids Steam accepts', () => {
    expect(ACHIEVEMENTS).toHaveLength(24);
    expect(new Set(ACHIEVEMENTS.map(({ id }) => id)).size).toBe(24);
    for (const { id } of ACHIEVEMENTS) expect(id).toMatch(/^[A-Z0-9_]+$/);
  });

  it('gives nothing to a new city or an old save without laws', () => {
    expect(city({})).toEqual([]);
    expect(earnedBy('{')).toEqual([]);
    expect(earnedBy('{}')).toEqual([]);
  });

  it.each(ACHIEVEMENTS.map(({ id }) => id))('%s can be earned', (id) => {
    expect(city(WAYS[id] ?? {})).toContain(id);
  });

  it('does not count families who left', () => {
    const left = home('a', { left: { year: 1800, reason: 'Moved to Camden' } });
    expect(city({ year: 1900, households: [left] })).not.toContain('STILL_HERE');
    expect(city({ year: 1854, households: [left, home('b')] })).not.toContain('NOBODY_LEFT');
  });
});
