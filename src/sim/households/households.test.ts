import { describe, expect, it } from 'vitest';
import { advanceTurn, createInitialState, resolveInflectionChoice, transitionToNextEra } from '../engine';
import { INSTRUMENTS } from '../laws/instruments';
import type { InstrumentId, Law, LawClause } from '../laws/types';
import type { DistrictId, GameState } from '../types';
import type { Household, Memory, Person } from './index';
import { advanceHouseholds, foundHouseholds, householdVoice } from './index';

function law(id: string, year: number, instrument: InstrumentId, push: number, more: Partial<Law> = {}, clause: Partial<LawClause> = {}): Law {
  const text = more.text ?? `A rule about ${instrument}.`;
  return {
    id, text, year, status: 'standing', support: 60, compliance: 80, resistance: 20, force: 1, events: [],
    reading: { title: id, kind: 'law', cannot: [], reader: 'clerk', clauses: [{ instrument, push, words: text, ...clause }] },
    ...more,
  };
}

/** Plays 1682 to 2050, keeping the Steward in office, and hands every turn to `see`. */
function campaign(seed: number, laws: Law[], see: (s: GameState) => void = () => {}): GameState {
  let s = createInitialState(seed);
  see(s);
  while (s.year < 2050) {
    const due = laws.filter((l) => l.year <= s.year && !s.laws?.some((x) => x.id === l.id));
    if (due.length) s = { ...s, laws: [...(s.laws ?? []), ...due] };
    if (s.pendingInflection) s = resolveInflectionChoice(s, s.pendingInflection.options[0].id);
    if (s.eraComplete) {
      const later = transitionToNextEra(s);
      // Drop at merge: transitionToNextEra will carry households and laws itself.
      s = later ? { ...later, households: s.households, laws: s.laws } : { ...s, eraComplete: false };
      if (later) continue;
    }
    s = { ...s, treasury: Math.max(200, s.treasury), stewardLegitimacy: Math.max(70, s.stewardLegitimacy), failure: null };
    const next = advanceTurn(s);
    if (next.year <= s.year) throw new Error(`The years stopped at ${s.year}`);
    s = next;
    see(s);
  }
  return s;
}

const present = (s: GameState) => s.households!.filter((h) => !h.left);
const alive = (h: Household) => h.people.filter((p) => p.died === undefined);
const memoriesOf = (h: Household) => h.people.flatMap((p) => p.memories.map((m) => ({ p, m })));
const bytes = (v: unknown) => new TextEncoder().encode(JSON.stringify(v)).length;

const MIXED: Law[] = INSTRUMENTS.map((i, n) => law(`law-${i.id}`, 1684 + n * 7, i.id, n % 3 === 0 ? -75 : 75));

describe('the twelve families', () => {
  it('founds one family for each District, the same for the same seed', () => {
    const s = createInitialState(1682);
    expect(s.households).toHaveLength(12);
    expect(new Set(s.households!.map((h) => h.districtId)).size).toBe(12);
    expect(foundHouseholds(s)).toEqual(s.households);
    expect(createInitialState(7).households).not.toEqual(s.households);
  });

  it('starts with the people who were really there, free and unfree', () => {
    const origins = createInitialState(1682).households!.map((h) => h.origin).join('\n');
    for (const word of ['Lenape', 'Swedish', 'Dutch', 'Welsh', 'Krefeld', 'Cork', 'Barbados']) expect(origins).toContain(word);
    expect(createInitialState(1682).households!.some((h) => h.bound === 'enslaved')).toBe(true);
  });

  it('spends exactly one draw of the city’s luck, and leaves its inputs alone', () => {
    const prev = createInitialState(3);
    const next = advanceTurn(prev);
    const before = JSON.stringify([prev, next]);
    const quiet = advanceHouseholds(prev, next);
    const busy = advanceHouseholds(prev, { ...next, laws: [law('l', prev.year, 'rent-limits', 90)] });
    expect(quiet.nextRng).toBe(busy.nextRng);
    expect(quiet.nextRng).not.toBe(next.rngState);
    expect(JSON.stringify([prev, next])).toBe(before);
    expect(advanceHouseholds(prev, next)).toEqual(quiet);
  });

  it('gives an old save its families on the next turn', () => {
    const { households: _gone, ...old } = createInitialState(11);
    const next = advanceTurn(old as GameState);
    expect(present(next)).toHaveLength(12);
    expect(householdVoice(next, next.households![0])).not.toBe('');
  });

  it('founds a full city of families when a game opens in a later year', () => {
    for (const era of ['era2', 'era3', 'era4'] as const) {
      const s = createInitialState(5, era);
      expect(new Set(present(s).map((h) => h.districtId)).size).toBe(12);
      expect(present(s).every((h) => h.arrived <= s.year && !h.bound)).toBe(true);
    }
  });
});

describe('370 years', () => {
  let lasted = 0;
  it.each([1682, 7, 99])('holds together from arrival to 2050 (seed %i)', (seed) => {
    const texts = new Map<string, Set<string>>();
    let lastYear = 0;
    const founders = new Set<string>();
    const end = campaign(seed, MIXED, (s) => {
      if (!founders.size) s.households!.forEach((h) => founders.add(h.id));
      expect(s.year).toBeGreaterThan(lastYear);
      lastYear = s.year;
      expect(bytes(s.households)).toBeLessThan(25_000);
      expect(new Set(present(s).map((h) => h.districtId)).size).toBe(12);
      expect(present(s)).toHaveLength(12);
      for (const h of s.households!) check(h, s, texts);
    });
    expect(end.year).toBeGreaterThanOrEqual(2050);
    // A player should hardly ever read the same words from two mouths in one campaign.
    expect(texts.size).toBeGreaterThan(300);
    expect([...texts.values()].filter((tellings) => tellings.size > 1).length).toBeLessThanOrEqual(4);
    if (present(end).some((h) => founders.has(h.id))) lasted += 1;
    expect(present(end).some((h) => h.arrived > 1900)).toBe(true);
  }, 30_000);

  function check(h: Household, s: GameState, texts: Map<string, Set<string>>): void {
    const ids = new Set(h.people.map((p) => p.id));
    expect(ids.size).toBe(h.people.length);
    if (!h.left) expect(alive(h).filter((p) => p.head)).toHaveLength(1);
    for (const p of h.people) {
      const age = (p.died ?? s.year) - p.born;
      expect(age).toBeGreaterThanOrEqual(0);
      expect(age).toBeLessThanOrEqual(110);
      if (p.parentId) {
        expect(ids.has(p.parentId)).toBe(true);
        expect(p.born - h.people.find((x) => x.id === p.parentId)!.born).toBeGreaterThanOrEqual(14);
      }
      if (p.spouseId) expect(ids.has(p.spouseId)).toBe(true);
      for (const m of p.memories) checkMemory(p, m, s, texts);
    }
  }

  function checkMemory(p: Person, m: Memory, s: GameState, texts: Map<string, Set<string>>): void {
    expect(m.year).toBeGreaterThanOrEqual(p.born + 5);
    expect(m.year).toBeLessThanOrEqual(p.died === undefined ? s.year : p.died + 2);
    expect(m.text).not.toMatch(/[{}\u2014]|undefined/);
    if (m.lawId) expect(s.laws?.some((l) => l.id === m.lawId)).toBe(true);
    if (m.by) {
      expect(m.text).toContain('“');
      expect(m.since!).toBeLessThanOrEqual(m.year);
      return;
    }
    texts.set(m.text, (texts.get(m.text) ?? new Set()).add(`${p.id}/${m.year}`));
  }

  it('lets some of the first families last to 2050', () => {
    expect(lasted).toBeGreaterThan(0);
  });

  it('lives the same lives twice', () => {
    expect(campaign(42, MIXED).households).toEqual(campaign(42, MIXED).households);
  }, 30_000);
});

describe('what the Laws did to them', () => {
  /** Every first-hand memory of one Law in the first few turns, over several cities. */
  function felt(one: Law, seeds = 12, from = createInitialState): Memory[] {
    const found: Memory[] = [];
    for (let seed = 1; seed <= seeds; seed += 1) {
      const start = from(seed);
      let s: GameState = { ...start, laws: [{ ...one, year: start.year }] };
      for (let i = 0; i < 2; i += 1) s = { ...advanceTurn(s), failure: null };
      found.push(...s.households!.flatMap(memoriesOf).filter(({ m }) => m.lawId === one.id).map(({ m }) => m));
    }
    return found;
  }

  it('is remembered for every Instrument, in both directions', () => {
    const silent: string[] = [];
    for (const { id } of INSTRUMENTS) for (const push of [80, -80]) {
      if (!felt(law('l', 0, id, push), 2).length) silent.push(`${id} ${push}`);
    }
    expect(silent).toEqual([]);
  }, 60_000);

  it('is not remembered when nobody obeys it, or when it was made for another District', () => {
    expect(felt(law('l', 0, 'schools', 80, { compliance: 5 }))).toEqual([]);
    const start = createInitialState(4);
    const only: DistrictId = 'kensington';
    let s: GameState = { ...start, laws: [law('l', start.year, 'schools', 90, {}, { where: [only] })] };
    for (let i = 0; i < 3; i += 1) s = { ...advanceTurn(s), failure: null };
    for (const h of s.households!) if (memoriesOf(h).some(({ m }) => m.lawId === 'l')) expect(h.districtId).toBe(only);
  });

  it('may quote the Steward’s own words, but never a cruel or unreadable law', () => {
    const quotes = (text: string, instrument: InstrumentId, push: number) =>
      felt(law('l', 0, instrument, push, { text }), 20).filter((m) => m.text.includes('‘') && m.text.includes(text.slice(0, 12)));
    expect(quotes('Every street shall have a bench on it', 'parks', 80).length).toBeGreaterThan(0);
    expect(quotes('No Lenape person may live in the city', 'lenape-rights', -90)).toEqual([]);
    expect(quotes('RENT IS FREE LOL!!! everybody dance', 'festivals', 80)).toEqual([]);
  });

  it('is told to grandchildren long after', () => {
    const early = law('early', 1690, 'freedom-from-bondage', 90);
    let longest = 0;
    for (const seed of [1, 2, 3]) {
      campaign(seed, [early], (s) => {
        for (const { m } of s.households!.flatMap(memoriesOf)) {
          if (m.lawId === 'early' && m.by) longest = Math.max(longest, m.year - m.since!);
        }
      });
    }
    expect(longest).toBeGreaterThanOrEqual(80);
  }, 30_000);

  it('frees people who were held, if the Steward says so', () => {
    const start = createInitialState(1682);
    let s: GameState = { ...start, laws: [law('free', start.year, 'freedom-from-bondage', 100, { compliance: 100 })] };
    for (let i = 0; i < 6; i += 1) s = { ...advanceTurn(s), failure: null };
    expect(s.households!.some((h) => h.bound)).toBe(false);
  });
});

describe('householdVoice', () => {
  it('has something to say on every matter, the same thing each time it is asked', () => {
    const one = law('bench', 1682, 'parks', 80);
    const start = createInitialState(21);
    let s: GameState = { ...start, laws: [one] };
    for (let i = 0; i < 8; i += 1) s = { ...advanceTurn(s), failure: null };
    for (const h of s.households!) {
      for (const topic of [undefined, 'home', 'rent', 'work', 'money', 'health', 'safety', 'vote', 'rights', 'family', 'bench', 'parks', 'nonsense']) {
        const said = householdVoice(s, h, topic);
        expect(said.length).toBeGreaterThan(8);
        expect(said).not.toMatch(/[{}\u2014]|undefined/);
        expect(householdVoice(s, h, topic)).toBe(said);
      }
    }
  });
});
