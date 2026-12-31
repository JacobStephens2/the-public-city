import { describe, expect, it } from 'vitest';
import { createInitialState } from '../engine';
import { getSourceById } from '../sources';
import type { DistrictId, EraId, GameState } from '../types';
import { era3Incidents } from './era3';
import { era4Incidents } from './era4';
import { lawIncidents } from './lawIncidents';
import type { Incident, IncidentEffect } from './types';

const eraIncidents = [...era3Incidents, ...era4Incidents];
const all = [...eraIncidents, ...lawIncidents];

type Dial = Exclude<keyof IncidentEffect, 'cityWide'>;
const LOWER_IS_BETTER = new Set<Dial>(['anomie', 'exclusion', 'landRent']);

function gains(effect: IncidentEffect): Map<Dial, number> {
  const { cityWide: _cityWide, ...dials } = effect;
  return new Map(
    (Object.entries(dials) as [Dial, number][]).map(([k, v]) => [k, LOWER_IS_BETTER.has(k) ? -v : v]),
  );
}

/** True if nobody would ever have a reason to pick `b`. */
function strictlyBetter(a: IncidentEffect, b: IncidentEffect): boolean {
  const [ga, gb] = [gains(a), gains(b)];
  const dials = [...new Set([...ga.keys(), ...gb.keys()])];
  return dials.every((k) => (ga.get(k) ?? 0) >= (gb.get(k) ?? 0)) && dials.some((k) => (ga.get(k) ?? 0) > (gb.get(k) ?? 0));
}

const wordsOf = (i: Incident) => [
  i.title,
  i.text,
  ...i.choices.flatMap((c) => [c.label, c.outcome, c.suggestsLaw ?? '']),
];

/** The same city going well and going badly, so that every `when` has something to answer to. */
function cities(eraId: EraId): GameState[] {
  const start = createInitialState(7, eraId);
  const shifted = (level: number): GameState => ({
    ...start,
    treasury: level < 50 ? 0 : start.treasury,
    districts: Object.fromEntries(
      Object.entries(start.districts).map(([id, d]) => [
        id,
        {
          ...d,
          anomie: 100 - level,
          solidarity: level,
          housingQuality: level,
          landRent: level,
          segregationIndex: 100 - level,
          cohorts: d.cohorts.map((c) => ({ ...c, rentBurden: 100 - level, statusExclusion: 100 - level })),
        },
      ]),
    ) as GameState['districts'],
  });
  return [start, shifted(15), shifted(85)];
}

describe('incidents of 1920-2050 and of the player\'s own Laws', () => {
  it('are plentiful, with unique ids', () => {
    expect(eraIncidents.length).toBeGreaterThanOrEqual(110);
    expect(lawIncidents.length).toBeGreaterThanOrEqual(106);
    expect(new Set(all.map((i) => i.id)).size).toBe(all.length);
    expect(new Set(all.map((i) => i.title)).size).toBe(all.length);
  });

  it.each(all.map((i) => [i.id, i] as const))('%s reads cleanly and offers a real choice', (_, i) => {
    expect(i.years[1] - i.years[0]).toBeGreaterThanOrEqual(1);
    expect(i.weight).toBeGreaterThan(0);
    expect(i.choices.length).toBeGreaterThanOrEqual(2);
    expect(i.choices.length).toBeLessThanOrEqual(3);
    expect(i.text.split(/\s+/).length).toBeLessThanOrEqual(80);
    for (const c of i.choices) expect(c.label && c.outcome).toBeTruthy();
    for (const words of wordsOf(i)) {
      expect(words).not.toMatch(/[\u2014\u2013]|--|\s{2}|\s[.,]/);
      const filled = words.replaceAll('{district}', 'Germantown & Hunting Park Edge').replaceAll('{person}', 'Ada Bell');
      expect(filled).not.toMatch(/[{}]/);
    }
    // A law the player proclaims must stand alone, without this story's names in it.
    for (const c of i.choices) expect(c.suggestsLaw ?? '').not.toMatch(/[{}]/);

    for (const c of i.choices) {
      const { treasury = 0, populationPct = 0, ...rest } = { ...c.effect, cityWide: undefined };
      expect(Math.abs(treasury)).toBeLessThanOrEqual(0.5);
      expect(Math.abs(populationPct)).toBeLessThanOrEqual(5);
      for (const v of Object.values(rest)) expect(Math.abs(Number(v ?? 0))).toBeLessThanOrEqual(8);
    }
    for (const a of i.choices) {
      for (const b of i.choices) {
        if (a !== b) expect(strictlyBetter(a.effect, b.effect), `"${a.label}" beats "${b.label}"`).toBe(false);
      }
    }
  });

  it('back every documented event with a listed source, and never quote anyone', () => {
    for (const i of all) {
      for (const id of i.sourceIds) expect(getSourceById(id), id).toBeDefined();
      if (!i.documented) continue;
      expect(i.sourceIds.length, i.id).toBeGreaterThan(0);
      expect(i.years[0], i.id).toBeLessThan(2027);
      expect(i.text, i.id).not.toMatch(/["\u201c\u201d]|\{person\}/);
    }
  });

  it('can each happen in some District, in a good year or a bad one', () => {
    for (const [incidents, eraId] of [[era3Incidents, 'era3'], [era4Incidents, 'era4']] as const) {
      const states = cities(eraId);
      for (const i of incidents) {
        const possible = states.some((city) =>
          Object.values(city.districts).some(
            (d) => (!i.districts || i.districts.includes(d.id)) && (!i.when || i.when(city, d)),
          ),
        );
        expect(possible, i.id).toBe(true);
      }
    }
  });

  it('leave no year or District of 1920-2050 without a choice of stories', () => {
    const districts = Object.keys(createInitialState(7, 'era4').districts) as DistrictId[];
    for (let year = 1920; year <= 2050; year += 2) {
      for (const d of districts) {
        const n = eraIncidents.filter(
          (i) => i.years[0] <= year && year <= i.years[1] && (!i.districts || i.districts.includes(d)),
        ).length;
        expect(n, `${d} ${year}`).toBeGreaterThanOrEqual(5);
      }
    }
  });

  it('often tempt the player to write a Law', () => {
    const share = eraIncidents.filter((i) => i.choices.some((c) => c.suggestsLaw)).length / eraIncidents.length;
    expect(share).toBeGreaterThanOrEqual(0.5);
  });
});
