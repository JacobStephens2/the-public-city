import { describe, expect, it } from 'vitest';
import { createInitialState } from '../../sim/engine';
import { INSTRUMENTS } from '../../sim/laws/instruments';
import type { Law, LawFuturePoint, LawReading } from '../../sim/laws/types';
import { changeWords, clauseWords, costWords, curly, differences, emptyChestYear, fallWords, familyNews, lawNews, mapPins, markWords, obedienceWords, purseWords, supportWords, tellEvent } from './words';

const state = createInitialState(1682);
const reading: LawReading = { title: 'Rent', kind: 'law', clauses: [], cannot: [], reader: 'clerk' };
const law: Law = {
  id: 'law-1', text: 'Rent may rise only once in five years.', year: 1682, reading, status: 'standing', support: 40, compliance: 50, resistance: 40, force: 1,
  events: [
    { year: 1682, kind: 'enacted', headline: 'Signed.', detail: '' },
    { year: 1684, kind: 'evasion', headline: 'Landlords call the rent a gift.', detail: 'Tenants pay it.', districtId: 'southwark' },
    { year: 1686, kind: 'protest', headline: 'Landlords march on the wharf.', detail: 'Forty of them.', districtId: 'old-city' },
  ],
};

describe('a Law in words', () => {
  it('has a plain sentence for every Instrument in both directions, with no raw numbers or dashes', () => {
    for (const i of INSTRUMENTS) for (const push of [-100, -50, 20, 80]) {
      const w = clauseWords({ instrument: i.id, push, who: ['women', 'poor'], where: ['old-city', 'southwark'], endsYear: 1700, words: 'x' }, state);
      expect(`${w.name} ${w.does}`).not.toMatch(/\d|—|undefined/);
      expect(w.reach).toMatch(/women and the poor, in Old City and Southwark, until 1700$/);
    }
  });

  it('underlines the player’s own words where they stand and never loses a letter', () => {
    const text = 'No child shall carry bricks, and rent is frozen for five years.';
    const parts = markWords(text, [
      { instrument: 'rent-limits', push: 60, words: 'Rent is frozen' },
      { instrument: 'child-labor-ban', push: 80, words: 'No child shall carry bricks' },
      { instrument: 'symbol', push: 5, words: 'not in the text' },
    ]);
    expect(parts.map((p) => p.text).join('')).toBe(text);
    expect(parts.filter((p) => p.clause !== undefined).map((p) => p.clause)).toEqual([1, 0]);
  });

  it('puts support and obedience into words at every value', () => {
    for (let n = 0; n <= 100; n++) {
      expect(supportWords(n)).toBeTruthy();
      expect(obedienceWords(n)).not.toMatch(/\b(0|10) in 10/);
    }
  });

  it('says what a Law costs only when it costs something', () => {
    const p = { reading, support: 40, politicalCost: 3, treasuryPerTurn: -12, legitimacyCost: 4, gains: [], loses: [], effects: [] };
    expect(costWords(p, state)).toHaveLength(3);
    expect(costWords({ ...p, treasuryPerTurn: 0, legitimacyCost: 0 }, state)).toHaveLength(1);
  });
});

describe('two futures in words', () => {
  const base: LawFuturePoint = { year: 1782, equityFloor: 50, flourishing: 60, rentBurden: 60, separation: 20, population: 9000, treasury: 500, legitimacy: 60 };
  it('leads with what parts most and knows good from bad', () => {
    const [first, second] = differences({ ...base, rentBurden: 40, equityFloor: 44 }, base, state);
    expect(first).toMatchObject({ id: 'rent', good: true, title: 'Rent bites less' });
    expect(second).toMatchObject({ id: 'floor', good: false });
  });
  it('does not invent a difference', () => {
    expect(differences(base, base, state).every((d) => d.good === null)).toBe(true);
  });
});

describe('news', () => {
  it('reports what happened since the last turn, protest before evasion, never the signing', () => {
    expect(lawNews([law], 1681).map((n) => n.stamp)).toEqual(['Protest', 'Dodged']);
    expect(lawNews([law], 1684).map((n) => n.stamp)).toEqual(['Protest']);
    expect(lawNews(undefined, 0)).toEqual([]);
    expect(mapPins(lawNews([law], 1684))[0]).toMatchObject({ districtId: 'old-city', kind: 'tension' });
  });
  it('puts a memory a Law caused before other family news', () => {
    const news = familyNews([{
      id: 'h', surname: 'Rambo', origin: 'Sweden', arrived: 1682, districtId: 'southwark', cohortId: 'c', ownsHome: false,
      people: [{ id: 'p', name: 'Brita', born: 1660, work: 'weaver', memories: [
        { year: 1686, text: 'A hard winter.', feeling: 'worn' }, { year: 1684, text: 'The rent stood still.', feeling: 'glad', lawId: 'law-1' },
      ] }],
    }], 1682);
    expect(news.map((n) => n.stamp)).toEqual(['Brita Rambo', 'Brita Rambo']);
    expect(news[0].lawId).toBe('law-1');
  });

  it('says why each figure moved after an answer, and leaves out what did not', () => {
    const before = { ...state, laws: [law], politicalCapital: 5 };
    const after = { ...before, laws: [{ ...law, compliance: 65, resistance: 46 }], politicalCapital: 3 };
    expect(changeWords(before, after, 'law-1', 'enforced')).toBe('Because officers were sent, obedience rose by 15, resistance rose by 6 and Political Capital fell by 2.');
    expect(changeWords(before, before, 'law-1', 'softened')).toBe('Because the law now asks less.');
  });

  it('keeps the same four figures, in the same order, when the year changes', () => {
    const at = (year: number, n: number): LawFuturePoint => ({ year, rentBurden: 50 - n, flourishing: 50 + n, equityFloor: 40, separation: 30, treasury: 1000 + n * 40, population: 5000, legitimacy: 50 });
    const last = differences(at(1782, 20), at(1782, 0), state).map((d) => d.id);
    expect(last).toHaveLength(4);
    expect(differences(at(1700, 1), at(1700, 0), state, last).map((d) => d.id)).toEqual(last);
    expect(differences(at(1782, 20), at(1782, 0), state).find((d) => d.id === 'money')!.body).toBe('The city has £1,800, not £1,000.');
  });
});

describe('What the paper says about a Law', () => {
  const told = (kind: Law['events'][number]['kind'], headline: string, detail = '') => tellEvent({ year: 1700, kind, headline, detail });

  it('turns the record’s headlines into one sentence with a stamp', () => {
    expect(told('milestone', 'First sign of "Rent" in Old City: rent takes 40 of every 100 people earn, not 45', 'Why.'))
      .toEqual({ stamp: 'First sign', text: 'In Old City, rent takes 40 of every 100 people earn, not 45.', detail: 'Why.' });
    expect(told('milestone', '10 years of "Rent"', 'It has cost £40.')).toEqual({ stamp: 'After 10 years', text: 'It has cost £40.', detail: '' });
    expect(told('protest', 'Landlords march.').text).toBe('Landlords march.');
  });

  it('sets quotes and apostrophes as a printer would', () => {
    expect(curly('He said "no" to the city\'s men')).toBe('He said “no” to the city’s men');
  });

  it('warns when the chest is running dry, and says nothing about a healthy one', () => {
    const rich = { ...state, treasury: 5000 };
    expect(emptyChestYear(rich, -10)).toBeNull();
    expect(purseWords(rich)).toBeNull();
    const dry = emptyChestYear({ ...state, treasury: 40 }, -60);
    expect(dry).toBeGreaterThan(state.year);
    expect(dry! - state.year).toBeLessThanOrEqual(40);
    expect(purseWords({ ...state, treasury: -30 })).toMatchObject({ bad: true, text: expect.stringContaining('The city owes £30') });
  });

  it('says which road loses the city, if either does', () => {
    const at = (year: number) => ({ year, title: '' });
    expect(fallWords({})).toBeNull();
    expect(fallWords({ fallsWithout: at(1750) })?.good).toBe(true);
    expect(fallWords({ fallsWith: at(1750) })).toMatchObject({ good: false, text: expect.stringContaining('in 1750. Without it, you stay') });
    expect(fallWords({ fallsWith: at(1750), fallsWithout: at(1752) })?.text).toContain('with this law or without it');
    expect(fallWords({ fallsWith: at(1790), fallsWithout: at(1750) })).toMatchObject({ good: true });
  });
});
