import { describe, expect, it } from 'vitest';
import {
  advanceTurn,
  applyStewardAction,
  createInitialState,
  estimateNextTurnTreasury,
  resolveInflectionChoice,
  transitionToNextEra,
} from '../engine';
import { ERA_ORDER, getEraDef } from '../eras';
import { enactLaw, type LawReading } from '../laws';
import type { GameState } from '../types';
import {
  cityCount,
  DIFFICULTY,
  ENDINGS,
  legacyOf,
  poundsToDollars,
  projectReturns,
  residents,
  residentsLabel,
} from './index';

const schoolLaw: LawReading = {
  title: 'A school in every ward', kind: 'law', cannot: [], reader: 'clerk',
  clauses: [{ instrument: 'schools', push: 60, words: 'a school in every ward' }],
};

const heads = (city: GameState, id: keyof GameState['districts']) =>
  city.districts[id].cohorts.reduce((s, c) => s + c.population, 0);

/** Plays on with a light hand and no money worries, up to the end of the Era. */
function toEraEnd(city: GameState): GameState {
  while (!city.eraComplete) {
    if (city.failure) throw new Error(`${city.failure.title} in ${city.year}`);
    if (city.pendingInflection) {
      city = resolveInflectionChoice(city, city.pendingInflection.options[0].id);
      continue;
    }
    const at = Object.keys(city.districts)[city.turn % 12] as keyof GameState['districts'];
    city = applyStewardAction(city, { type: 'found-institution', districtId: at, kind: 'mutual-aid' });
    city = applyStewardAction(city, { type: 'invest-housing', districtId: at });
    city = advanceTurn({ ...city, treasury: Math.max(150, city.treasury), stewardLegitimacy: 80 });
  }
  return city;
}

describe('one city through every Era', () => {
  it('carries people, money, halls, lines, laws and Households over all three crossings', { timeout: 60_000 }, () => {
    let city = createInitialState(7);
    city = enactLaw(city, 'A school in every ward', schoolLaw);
    expect(city.laws).toHaveLength(1);
    city = applyStewardAction(city, { type: 'shift-governance-mode', districtId: 'old-city', mode: 'biopolitical' });
    city = applyStewardAction(city, { type: 'build-corridor', corridorId: city.corridors.find((c) => !c.built && c.unlockYear <= city.year)!.id });
    for (let crossing = 1; crossing < ERA_ORDER.length; crossing++) {
      const before: GameState = {
        ...toEraEnd(city),
        households: [],
        incidents: { seen: { 'e1-news-hard-winter': 1700 }, log: [] },
      };
      const after = transitionToNextEra(before)!;
      expect(after.eraId).toBe(ERA_ORDER[crossing]);

      // The same people, and a few more who have just come.
      expect(residents(after) / residents(before)).toBeGreaterThanOrEqual(1);
      expect(residents(after) / residents(before)).toBeLessThan(1.35);
      expect(after.treasury).toBe(crossing === 1 ? poundsToDollars(before.treasury) : before.treasury);
      expect(after.stewardLegitimacy).toBeCloseTo(before.stewardLegitimacy, 0);
      // The Law stands as it stood. Only its account changes, from pounds to dollars.
      expect(after.laws).toHaveLength(1);
      expect(after.laws!.map((l) => ({ ...l, ledger: l.ledger?.shifts }))).toEqual(
        before.laws!.map((l) => ({ ...l, ledger: l.ledger?.shifts })));
      expect(after.households).toEqual(before.households);
      expect(after.incidents).toEqual(before.incidents);
      expect(after.rngState).toBe(before.rngState);

      for (const d of Object.values(before.districts)) {
        const now = after.districts[d.id];
        expect(heads(after, d.id)).toBeGreaterThanOrEqual(heads(before, d.id) - 5);
        expect(now.segregationIndex).toBeCloseTo(d.segregationIndex, 5);
        expect(now.housingQuality).toBeCloseTo(d.housingQuality, 5);
        expect(now.housingCapacity).toBe(d.housingCapacity);
        expect(now.policingMode).toBe(d.policingMode);
        expect(now.targetPolicingMode).toBe(d.targetPolicingMode);
        for (const hall of d.institutions) {
          const kept = now.institutions.find((i) => i.id === hall.id)!;
          expect(kept.name).toBe(hall.name);
          expect(kept.strength).toBeGreaterThanOrEqual(hall.strength);
        }
      }
      const lines = (c: GameState) =>
        c.corridors.filter((l) => l.built).map((l) => [l.from, l.to].sort().join('-')).sort();
      expect(lines(after)).toEqual([...new Set(lines(before))]);

      // Whoever ran the city still does, under a new name.
      const heirs = getEraDef(before.eraId).factionCarryoverMap ?? {};
      for (const f of before.factions) {
        const heir = after.factions.find((n) => n.id === heirs[f.id]);
        if (heir) expect(heir.power).toBe(before.factions.find((p) => heirs[p.id] === heir.id)!.power);
      }
      expect(after.campaign!.chapters).toHaveLength(crossing);
      expect(after.campaign!.built).toEqual(before.campaign!.built);
      city = after;
    }
    const end = toEraEnd(city);
    expect(end.year).toBe(2050);
    const legacy = legacyOf(end);
    expect(legacy.reached2050).toBe(true);
    expect(ENDINGS).toContain(legacy.id);
    expect(legacy.sentences.length).toBeGreaterThanOrEqual(4);
    expect(legacy.sentences.length).toBeLessThanOrEqual(6);
    expect([legacy.lesson, legacy.motto, ...legacy.sentences].join(' ')).not.toMatch(/—|undefined|NaN/);
  });

  it('moves a Household along when its small group joins a larger one', { timeout: 30_000 }, () => {
    const before = toEraEnd(createInitialState(7));
    const households = Object.values(before.districts).flatMap((d) =>
      d.cohorts.map((c) => ({ id: `h-${c.id}`, cohortId: c.id, districtId: d.id })),
    ) as unknown as NonNullable<GameState['households']>;
    const after = transitionToNextEra({ ...before, households })!;
    const known = new Set(Object.values(after.districts).flatMap((d) => d.cohorts.map((c) => c.id)));
    for (const h of after.households!) expect(known.has(h.cohortId)).toBe(true);
  });

  it('gives the same city for the same seed and choices', { timeout: 60_000 }, () => {
    const play = () => toEraEnd(transitionToNextEra(toEraEnd(createInitialState(31, 'era1', 'stern')))!);
    expect(play()).toEqual(play());
  });
});

describe('residents', () => {
  it('starts as a small town and adds up District by District', () => {
    const city = createInitialState(7);
    expect(residents(city)).toBeGreaterThan(2000);
    expect(residents(city)).toBeLessThan(3500);
    const parts = Object.values(city.districts).reduce((s, d) => s + residents(city, heads(city, d.id)), 0);
    expect(parts).toBeCloseTo(residents(city), 3);
    expect(residentsLabel(createInitialState(7, 'era3'))).toMatch(/^1\.\d\d million$/);
  });
});

describe('work and money', () => {
  it('lifts less each time the same project is repeated, and recovers with rest', () => {
    const housing = { type: 'invest-housing', districtId: 'kensington' } as const;
    const elsewhere = { type: 'invest-housing', districtId: 'old-city' } as const;
    const start = { ...createInitialState(7), treasury: 900 };
    const once = applyStewardAction(start, housing);
    const twice = applyStewardAction(once, housing);
    expect(projectReturns(start, housing)).toBe(1);
    expect(projectReturns(once, housing)).toBeLessThan(0.7);
    expect(projectReturns(twice, housing)).toBeLessThan(projectReturns(once, housing));
    expect(projectReturns(twice, elsewhere)).toBeGreaterThan(projectReturns(twice, housing));
    expect(projectReturns(advanceTurn(twice), housing)).toBeGreaterThan(projectReturns(twice, housing));
  });

  it('renews a hall that is already here instead of opening a second one', () => {
    const start = { ...createInitialState(7), treasury: 900 };
    const aid = { type: 'found-institution', districtId: 'kensington', kind: 'mutual-aid' } as const;
    const twice = applyStewardAction(applyStewardAction(start, aid), aid);
    const halls = twice.districts.kensington.institutions.filter((i) => i.kind === 'mutual-aid');
    expect(halls).toHaveLength(1);
    expect(halls[0].upkeep).toBeGreaterThan(start.districts.kensington.institutions.find((i) => i.kind === 'mutual-aid')?.upkeep ?? 0);
  });

  it('collects more on gentle than on stern, and forgives more', () => {
    const net = (d: keyof typeof DIFFICULTY) => estimateNextTurnTreasury(createInitialState(7, 'era1', d)).taxIncome;
    expect(net('gentle')).toBeGreaterThan(net('normal'));
    expect(net('normal')).toBeGreaterThan(net('stern'));
    expect(createInitialState(7, 'era1', 'stern').campaign!.difficulty).toBe('stern');
  });

  it('turns a passive Steward out, and says why', () => {
    for (const difficulty of ['gentle', 'normal', 'stern'] as const) {
      let city = createInitialState(7, 'era1', difficulty);
      while (!city.failure && !city.eraComplete) {
        city = city.pendingInflection
          ? resolveInflectionChoice(city, city.pendingInflection.options[0].id)
          : advanceTurn(city);
      }
      expect(city.failure).toBeTruthy();
      const legacy = legacyOf(city);
      expect(legacy.win).toBe(false);
      expect(legacy.lesson).toMatch(/^Next time/);
    }
  });
});

describe('older saves', () => {
  it('load without a campaign record, keep their size on screen and play on', () => {
    for (const era of ERA_ORDER) {
      // What a save from before this version held: unscaled people and no record.
      const now = createInitialState(7, era);
      const { campaign: _, ...rest } = structuredClone(now);
      const old = rest as GameState;
      const scale = era === 'era1' ? 1 : 0.4;
      for (const d of Object.values(old.districts)) {
        for (const c of d.cohorts) c.population = Math.round(c.population * scale);
      }
      const shown = residents(old);
      const acted = applyStewardAction(old, { type: 'invest-housing', districtId: 'kensington' });
      expect(residents(acted) / shown).toBeCloseTo(1, 1);
      expect(cityCount(acted)).toBeGreaterThanOrEqual(cityCount(old));
      const next = advanceTurn(old);
      expect(next.year).toBeGreaterThan(old.year);
      expect(next.campaign!.turns).toBe(1);
      expect(legacyOf(old).sentences.length).toBeGreaterThanOrEqual(1);
    }
  });
});
