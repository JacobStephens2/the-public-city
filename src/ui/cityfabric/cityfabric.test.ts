import { beforeAll, describe, expect, it } from 'vitest';
import { advanceTurn, applyStewardAction, createInitialState } from '../../sim/engine';
import { ERA_ORDER } from '../../sim/eras';
import type { InstrumentId, Law, LawEvent } from '../../sim/laws/types';
import type { DistrictId, EraId, GameState } from '../../sim/types';
import { engraveSteps, newWork, type SheetView } from './engrave';
import { type CitySurvey, type FabricCity, institutionSites, surveyCity } from './index';

function law(instrument: InstrumentId, push: number, more: Partial<Law> = {}): Law {
  return {
    id: instrument, text: instrument, year: 1700, status: 'standing', support: 60, compliance: 90, resistance: 10, force: 1, events: [],
    reading: { title: instrument, kind: 'law', cannot: [], reader: 'clerk', clauses: [{ instrument, push, words: '' }] },
    ...more,
  };
}

const at = (era: EraId, change: Partial<GameState> = {}): GameState => ({ ...createInitialState(undefined, era), ...change });
const district = (s: CitySurvey, id: DistrictId) => s.districts.find((d) => d.id === id)!;
const total = (s: CitySurvey, key: keyof CitySurvey['districts'][number]['counts']) => s.districts.reduce((n, d) => n + d.counts[key], 0);
const has = (s: CitySurvey, glyph: string) => s.districts.some((d) => d.marks.some((m) => m.glyph === glyph));

/** The same District with its people moved out or in. */
function withPeople(city: GameState, id: DistrictId, share: number): GameState {
  const d = city.districts[id];
  return { ...city, districts: { ...city.districts, [id]: { ...d, cohorts: d.cohorts.map((c) => ({ ...c, population: Math.round(c.population * share) })) } } };
}

describe('the city that stands on the map', () => {
  it('is the same every time and leaves the game alone', () => {
    const city = at('era2');
    const before = structuredClone(city);
    expect(surveyCity(city)).toEqual(surveyCity(structuredClone(city)));
    expect(city).toEqual(before);
  });

  it('grows out from the Delaware and reaches the Schuylkill side last', () => {
    const homes = (year: number, id: DistrictId) => district(surveyCity(at('era1', { year })), id).counts.homes;
    expect(homes(1682, 'old-city')).toBeGreaterThan(0);
    expect(homes(1682, 'old-city')).toBeLessThan(40);
    // The same homes as at founding, so only the calendar moves.
    const early = surveyCity(at('era2', { year: 1856, eraId: 'era2' }));
    expect(district(early, 'old-city').counts.homes).toBeGreaterThan(district(early, 'passyunk').counts.homes * 4);
    const oldCity = district(surveyCity(at('era1', { year: 1730 })), 'old-city');
    const xs = [...oldCity.lots].flatMap((what, i) => (what ? [oldCity.plat.lots.u0[i]] : []));
    const all = [...oldCity.plat.lots.u0];
    const mean = (n: number[]) => n.reduce((a, b) => a + b, 0) / n.length;
    expect(mean(xs)).toBeGreaterThan(mean(all) + 12);
  });

  it('adds homes when the Steward builds and people come', () => {
    const start = at('era1', { year: 1760 });
    const d = start.districts.southwark;
    const built = { ...start, districts: { ...start.districts, southwark: { ...d, housingCapacity: d.housingCapacity * 4 } } };
    expect(district(surveyCity(built), 'southwark').counts.homes).toBeGreaterThan(district(surveyCity(start), 'southwark').counts.homes + 40);
  });

  it('shows empty homes, open lots and idle works where people left after 1950', () => {
    const city = at('era4', { year: 1986 });
    const full = district(surveyCity(withPeople(city, 'kensington', 1.05)), 'kensington').counts;
    const left = district(surveyCity(withPeople(city, 'kensington', 0.6)), 'kensington').counts;
    expect(left.vacant + left.shuttered).toBeGreaterThan(full.vacant + full.shuttered + 120);
    expect(left.homes).toBeLessThan(full.homes);
    expect(left.idleWorks).toBeGreaterThan(0);
    // The same emptiness in 1850 would have been let again, not abandoned.
    const early = district(surveyCity(withPeople(at('era2', { year: 1860 }), 'kensington', 0.6)), 'kensington').counts;
    expect(early.vacant).toBeLessThan(left.vacant / 4);
  });

  it.each(ERA_ORDER)('gives every Civic Institution its own clear site in %s', (era) => {
    const city = at(era);
    const survey = surveyCity(city);
    for (const d of Object.values(city.districts)) {
      const sites = institutionSites(survey, d.id);
      expect(sites.map((s) => s.id).sort()).toEqual(d.institutions.map((i) => i.id).sort());
      const marks = district(survey, d.id).marks.filter((m) => m.block !== undefined);
      expect(new Set(marks.map((m) => m.block)).size).toBe(marks.length);
      // Clear of the lettering: the name block is about 90 by 34 around the label.
      for (const s of sites) expect(Math.abs(s.x - d.labelPos.x) > 44 || s.y < d.labelPos.y - 15 || s.y > d.labelPos.y + 18).toBe(true);
    }
  });

  it('flags what the player founded and never moves its neighbours', () => {
    const before = at('era1', { treasury: 900 });
    const after = applyStewardAction(before, { type: 'found-institution', districtId: 'southwark', kind: 'school' });
    const old = institutionSites(surveyCity(before), 'southwark');
    const now = institutionSites(surveyCity(after), 'southwark');
    expect(now).toHaveLength(old.length + 1);
    expect(now.filter((s) => s.founded).map((s) => s.glyph)).toEqual(['school']);
    for (const s of old) expect(now.find((n) => n.id === s.id)).toMatchObject({ x: s.x, y: s.y });
  });

  it('keeps the same ground when a campaign passes into the next Era', () => {
    const one = surveyCity(at('era1')).districts.map((d) => d.plat);
    const two = surveyCity(at('era4')).districts.map((d) => d.plat);
    one.forEach((plat, i) => expect(two[i]).toBe(plat));
  });
});

describe('Laws on the map', () => {
  const modern = at('era4', { year: 2030 });

  it('height limits keep towers away', () => {
    expect(total(surveyCity(modern), 'towers')).toBeGreaterThan(12);
    expect(total(surveyCity({ ...modern, laws: [law('home-building', -90)] }), 'towers')).toBe(0);
  });

  it('public homes are courts, parks bring trees, curfew closes shutters', () => {
    const plain = surveyCity(modern);
    expect(total(plain, 'courts')).toBe(0);
    expect(total(surveyCity({ ...modern, laws: [law('home-building', 80), law('common-ownership', 70)] }), 'courts')).toBeGreaterThan(6);
    const green = surveyCity({ ...modern, laws: [law('parks', 90)] });
    expect(district(green, 'southwark').trees).toBeGreaterThan(district(plain, 'southwark').trees + 0.3);
    const shut = surveyCity({ ...modern, laws: [law('curfew', 90)] });
    expect(district(shut, 'southwark').shutters).toBeGreaterThan(0.9);
    expect(has(shut, 'watch')).toBe(true);
  });

  it('votes and schools have places to go', () => {
    const s = surveyCity({ ...modern, laws: [law('voting', 80), law('schools', 80)] });
    expect(has(s, 'polling')).toBe(true);
    expect(has(s, 'schoolhouse')).toBe(true);
  });

  it('a protest fills one District, then passes', () => {
    const event: LawEvent = { year: 2028, kind: 'protest', headline: '', detail: '', districtId: 'kensington' };
    const city = { ...modern, laws: [law('curfew', 40, { events: [event] })] };
    const s = surveyCity(city);
    expect(district(s, 'kensington').marks.some((m) => m.glyph === 'crowd')).toBe(true);
    expect(district(s, 'kensington').broadsides).toBeGreaterThan(0.4);
    expect(district(s, 'manayunk').broadsides).toBe(0);
    expect(has(surveyCity({ ...city, year: 2044 }), 'crowd')).toBe(false);
  });

  it('only counts laws that stand, where they apply, as far as they are obeyed', () => {
    const plain = surveyCity(modern);
    expect(surveyCity({ ...modern, laws: [law('parks', 90, { status: 'repealed' })] })).toEqual(plain);
    expect(surveyCity({ ...modern, laws: [law('parks', 90, { compliance: 0 })] })).toEqual(plain);
    const local = law('parks', 90);
    local.reading.clauses[0].where = ['southwark'];
    const s = surveyCity({ ...modern, laws: [local] });
    expect(district(s, 'southwark').trees).toBeGreaterThan(district(plain, 'southwark').trees);
    expect(district(s, 'manayunk').trees).toBe(district(plain, 'manayunk').trees);
  });

  it('a fire leaves burnt ground, then open lots', () => {
    const burned = (year: number): FabricCity => ({ ...at('era2', { year }), incidents: { seen: {}, log: [{ incidentId: 'great-fire', year: 1862, districtId: 'southwark' }] } });
    expect(district(surveyCity(burned(1863)), 'southwark').counts.burnt).toBeGreaterThan(5);
    expect(district(surveyCity(burned(1870)), 'southwark').counts.burnt).toBe(0);
    expect(district(surveyCity(burned(1870)), 'southwark').counts.vacant).toBeGreaterThan(5);
    expect(total(surveyCity(burned(1890)), 'burnt')).toBe(0);
  });
});

describe('the drawing', () => {
  let commands = 0;
  const pen = () => new Proxy({} as CanvasRenderingContext2D, {
    get: (_, key) => (key === 'createRadialGradient' || key === 'createLinearGradient'
      ? () => ({ addColorStop: () => {} })
      : (...args: unknown[]) => {
          commands += 1;
          for (const a of args) if (typeof a === 'number' && !Number.isFinite(a)) throw new Error(`${String(key)} got ${a}`);
        }),
    set: () => true,
  });
  beforeAll(() => {
    class FakePath {
      moveTo() { commands += 1; }
      lineTo() { commands += 1; }
      rect() { commands += 1; }
      arc() { commands += 1; }
    }
    Object.assign(globalThis, { Path2D: globalThis.Path2D ?? FakePath });
  });
  const view = (city: GameState, scale: number): SheetView => ({
    scale, left: 14, top: 0, width: 556 * scale, height: 620 * scale, night: false,
    wash: Object.fromEntries(Object.keys(city.districts).map((id) => [id, '#b6c79a'])) as SheetView['wash'],
    names: Object.fromEntries(Object.values(city.districts).map((d) => [d.id, { ...d.labelPos, halfWidth: 44, lines: 2 }])) as SheetView['names'],
  });
  const draw = (city: GameState, scale: number) => {
    commands = 0;
    let parts = 0;
    for (const _ of engraveSteps(pen(), surveyCity(city), view(city, scale))) { void _; parts += 1; }
    return { commands, parts };
  };

  it.each(ERA_ORDER)('draws every Era in small parts (%s)', (era) => {
    const { parts } = draw(at(era), 2);
    expect(parts).toBeGreaterThan(24);
  });

  it('draws far less on a small screen', () => {
    const city = at('era4');
    expect(draw(city, 0.7).commands).toBeLessThan(draw(city, 2.6).commands * 0.6);
  });

  it('outlines new work, and only new work', () => {
    const before = at('era1', { treasury: 900 });
    const after = advanceTurn(applyStewardAction(before, { type: 'found-institution', districtId: 'southwark', kind: 'church' }));
    expect(newWork(surveyCity(before), surveyCity(before), view(before, 1))).toBeNull();
    const outline = newWork(surveyCity(before), surveyCity(after), view(before, 1));
    commands = 0;
    outline?.(pen(), 0.5, 1);
    expect(commands).toBeGreaterThan(4);
  });
});
