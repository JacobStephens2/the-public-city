import { describe, expect, it } from 'vitest';
import { advanceTurn, createInitialState, resolveInflectionChoice, transitionToNextEra } from '../engine';
import type { Household } from '../households/types';
import type { InstrumentId, Law } from '../laws/types';
import { getSourceById } from '../sources';
import type { District, GameState } from '../types';
import {
  INCIDENTS,
  latestNews,
  pendingIncident,
  resolveIncident,
  runIncidents,
  type Incident,
  type PendingIncident,
} from './index';

const byId = (id: string) => INCIDENTS.find((i) => i.id === id)!;
const early = INCIDENTS.filter((i) => /^e[12]-/.test(i.id));
const everyText = (i: Incident) => [i.title, i.text, ...i.choices.flatMap((c) => [c.label, c.outcome, c.suggestsLaw ?? ''])];

/** Plays a Steward who never lets the city fall, answering incidents as `answer` says. */
function play(state: GameState, answer: (choices: number, turn: number) => number | null, onTurn?: (s: GameState) => void) {
  let city = state;
  while (!city.eraComplete) {
    if (city.pendingInflection) city = resolveInflectionChoice(city, city.pendingInflection.options[0].id);
    const asked = pendingIncident(city);
    const picked = asked && answer(asked.choices.length, city.turn);
    if (picked != null) city = resolveIncident(city, picked);
    const districts = Object.fromEntries(
      Object.entries(city.districts).map(([id, d]) => [id, { ...d, anomie: Math.min(55, d.anomie) }]),
    ) as GameState['districts'];
    city = advanceTurn({ ...city, districts, treasury: Math.max(60, city.treasury), stewardLegitimacy: Math.max(60, city.stewardLegitimacy) });
    if (city.failure) city = { ...city, failure: null };
    onTurn?.(city);
  }
  return city;
}

const asking = (state: GameState, incidentId: string, districtId: PendingIncident['districtId']): GameState => ({
  ...state,
  incidents: { seen: { [incidentId]: state.year }, log: [], pending: { incidentId, districtId, year: state.year } },
});

/** Rolls the same turn with many different kinds of luck. */
const manyTurns = (state: GameState, turns = 400) =>
  Array.from({ length: turns }, (_, i) => runIncidents({ ...state }, { ...state, rngState: i * 104729 + 1 }));

describe('the incidents of 1682 to 1920', () => {
  it('gives every incident its own id, real choices and a source when it says it happened', () => {
    expect(new Set(INCIDENTS.map((i) => i.id)).size).toBe(INCIDENTS.length);
    expect(early.length).toBeGreaterThanOrEqual(130);
    for (const i of early) {
      expect(i.years[0], i.id).toBeLessThanOrEqual(i.years[1]);
      if (i.choices.length === 0) expect(i.effect, i.id).toBeDefined();
      else expect([2, 3], i.id).toContain(i.choices.length);
      if (i.documented) expect(i.sourceIds.length, i.id).toBeGreaterThan(0);
      for (const id of i.sourceIds) expect(getSourceById(id), id).toBeDefined();
    }
  });

  it('is written plainly: short, no em dashes, no unknown blanks', () => {
    for (const i of early) {
      expect(i.text.split(/\s+/).length, i.id).toBeLessThanOrEqual(75);
      for (const text of everyText(i)) {
        expect(text, i.id).not.toMatch(/—/);
        expect(text.replace(/\{(district|person)\}/g, ''), i.id).not.toMatch(/[{}]/);
      }
    }
  });

  it('keeps every choice small on balance, for good or ill', () => {
    const bad = new Set(['anomie', 'exclusion', 'landRent']);
    for (const i of early) {
      const totals = i.choices.map((c) =>
        Object.entries(c.effect).reduce((sum, [key, v]) => sum + (bad.has(key) ? -Number(v) : Number(v)), 0),
      );
      for (const total of totals) expect(Math.abs(total), i.id).toBeLessThanOrEqual(13);
    }
  });

  it('can all happen in ordinary campaigns', () => {
    const seen = new Set<string>();
    for (let seed = 1; seed <= 50; seed++) {
      for (const era of ['era1', 'era2'] as const) {
        const end = play(createInitialState(seed * 7919, era), (n, turn) => (turn + seed) % n);
        Object.keys(end.incidents!.seen).forEach((id) => seen.add(id));
      }
    }
    expect(early.filter((i) => !seen.has(i.id)).map((i) => i.id)).toEqual([]);
  }, 60_000);
});

describe('running incidents', () => {
  it('asks something on about 40% of turns, tells news a little more often, never beside an Inflection Point', () => {
    let turns = 0;
    let asked = 0;
    let told = 0;
    for (let seed = 1; seed <= 12; seed++) {
      play(createInitialState(seed * 31, 'era1'), () => 0, (city) => {
        if (city.pendingInflection) {
          expect(pendingIncident(city)).toBeNull();
          return;
        }
        turns++;
        if (pendingIncident(city)) asked++;
        if (latestNews(city)) told++;
      });
    }
    expect(asked / turns).toBeGreaterThan(0.33);
    expect(asked / turns).toBeLessThan(0.45);
    expect(told / turns).toBeGreaterThan(asked / turns - 0.02);
    expect(told / turns).toBeLessThan(0.52);
  });

  it('never repeats an incident before its time', () => {
    const end = play(createInitialState(99, 'era1'), () => 0);
    const last: Record<string, number> = {};
    for (const { incidentId, year } of end.incidents!.log) {
      if (last[incidentId] !== undefined) {
        expect(year - last[incidentId]).toBeGreaterThanOrEqual(byId(incidentId).repeatAfterYears ?? Infinity);
      }
      last[incidentId] = year;
    }
  });

  it('gives the same city from the same save and choices, and never changes the state it was given', () => {
    const run = () => play(createInitialState(4242, 'era2'), (n, turn) => (turn % 4 === 0 ? null : turn % n));
    expect(run()).toEqual(run());

    const city = asking(createInitialState(1, 'era1'), 'e1-penny-loaf', 'old-city');
    const before = structuredClone(city);
    resolveIncident(city, 0);
    runIncidents(city, { ...city });
    expect(city).toEqual(before);
  });

  it('plays an old save that has no incidents, laws or households', () => {
    const old = JSON.parse(JSON.stringify(createInitialState(5, 'era1'))) as GameState;
    expect(old.incidents).toBeUndefined();
    expect(pendingIncident(old)).toBeNull();
    expect(latestNews(old)).toBeNull();
    expect(resolveIncident(old, 0)).toBe(old);
    expect(advanceTurn(old).year).toBe(old.year + 2);
  });

  it('ignores an incident this version no longer has', () => {
    const city = asking(createInitialState(5, 'era1'), 'gone-forever', 'old-city');
    expect(pendingIncident(city)).toBeNull();
    expect(resolveIncident(city, 0)).toBe(city);
    expect(runIncidents(city, { ...city }).incidents!.log[0].incidentId).toBe('gone-forever');
  });

  it('survives the move to the next Era', () => {
    const end = play(createInitialState(3, 'era1'), () => 0);
    expect(advanceTurn(transitionToNextEra(end)!).year).toBe(1856);
  });
});

describe('answering an incident', () => {
  const city = asking(createInitialState(8, 'era1'), 'e1-penny-loaf', 'southwark');

  it('names the place and a neighbor from a Household who lives there', () => {
    const family: Household = {
      id: 'h1', surname: 'Pell', origin: 'from Kent', arrived: 1682, districtId: 'kensington', cohortId: 'x', ownsHome: false,
      people: [
        { id: 'p1', name: 'Ann Pell', born: 1650, work: 'baker', memories: [] },
        { id: 'p2', name: 'Baby Pell', born: 1698, work: 'none', memories: [] },
      ],
    };
    const well = { ...createInitialState(8, 'era1'), year: 1700, households: [family] };
    const told = manyTurns(well, 3000).map(pendingIncident).filter((i) => i?.id === 'e1-well-gone-bad');
    const here = told.filter((i) => i!.districtId === 'kensington');
    const elsewhere = told.filter((i) => i!.districtId !== 'kensington');
    expect(here.length).toBeGreaterThan(0);
    expect(elsewhere.length).toBeGreaterThan(0);
    for (const i of here) expect(i!.text).toContain('in Kensington');
    for (const i of here) expect(i!.text).toContain('Ann Pell has brought you a jug');
    for (const i of elsewhere) expect(i!.text).toContain('A neighbor has brought you a jug');
  });

  it('applies the choice, remembers it, and clears the desk', () => {
    const at = byId('e1-penny-loaf').choices.findIndex((c) => (c.effect.solidarity ?? 0) > 0);
    const after = resolveIncident(city, at);
    expect(after.districts.southwark.solidarity).toBeGreaterThan(city.districts.southwark.solidarity);
    expect(after.districts['old-city']).toBe(city.districts['old-city']);
    expect(pendingIncident(after)).toBeNull();
    expect(after.incidents!.log).toEqual([
      { incidentId: 'e1-penny-loaf', districtId: 'southwark', year: city.year, choice: at },
    ]);
    expect(resolveIncident(city, 9)).toBe(city);
  });

  it('settles itself mildly if the Steward lets it be', () => {
    const after = runIncidents(city, { ...city, rngState: 1 });
    expect(after.incidents!.log[0]).toEqual({ incidentId: 'e1-penny-loaf', districtId: 'southwark', year: city.year });
    expect(after.stewardLegitimacy).toBe(city.stewardLegitimacy);
    expect(Math.abs(after.districts.southwark.anomie - city.districts.southwark.anomie)).toBeLessThanOrEqual(3);
  });

  it('never brings down the city by itself', () => {
    for (const incident of early) {
      incident.choices.forEach((_, i) => {
        const poor = { ...asking(createInitialState(8, 'era1'), incident.id, 'old-city'), stewardLegitimacy: 14, treasury: 5, politicalCapital: 0 };
        const after = resolveIncident(poor, i);
        expect(after.stewardLegitimacy).toBeGreaterThan(12);
        expect(after.treasury).toBeGreaterThanOrEqual(-60);
        expect(after.politicalCapital).toBeGreaterThanOrEqual(0);
      });
    }
  });
});

describe('incidents and Laws', () => {
  const law = (instrument: InstrumentId, push: number, year: number): Law => ({
    id: 'l1', text: 'x', year,
    reading: { title: 'x', kind: 'law', clauses: [{ instrument, push, words: 'x' }], cannot: [], reader: 'clerk' },
    status: 'standing', support: 50, compliance: 80, resistance: 20, force: 1, events: [],
  });

  it('stops telling stories a Law has already ended', () => {
    const city = { ...createInitialState(8, 'era1'), year: 1688 };
    const protests = (s: GameState) => manyTurns(s).filter((t) => t.incidents?.pending?.incidentId === 'e1-germantown-protest').length;
    expect(protests(city)).toBeGreaterThan(5);
    expect(protests({ ...city, laws: [law('freedom-from-bondage', 90, 1686)] })).toBe(0);
  });

  it('keeps the rest of the city’s luck the same whatever the Laws say', () => {
    const city = createInitialState(8, 'era1');
    const withLaw = runIncidents(city, { ...city, laws: [law('freedom-from-bondage', 90, 1682)] });
    expect(withLaw.rngState).toBe(runIncidents(city, { ...city }).rngState);
  });

  it('only tells of settled Districts where the incident fits', () => {
    const city = { ...createInitialState(8, 'era1'), year: 1700 };
    for (const turn of manyTurns(city)) {
      const pending = turn.incidents?.pending;
      if (!pending) continue;
      const incident = byId(pending.incidentId);
      const district: District = city.districts[pending.districtId];
      expect(district.settled).toBe(true);
      expect(incident.districts ?? [pending.districtId]).toContain(pending.districtId);
      expect(incident.when?.(city, district) ?? true).toBe(true);
    }
  });
});
