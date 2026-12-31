import { expect, test } from 'vitest';
import { advanceQuietly, createInitialState, resolveInflectionChoice, transitionToNextEra } from '../engine';
import type { Cohort, District, EraId, GameState } from '../types';
import { playPair } from './futures';
import {
  INSTRUMENTS, answerLaw, enactLaw, lawFutures, lawRecord, proposeLaw, repealLaw, type InstrumentId, type LawClause, type LawReading,
} from './index';

const rule = (instrument: InstrumentId, push: number, more: Partial<LawClause> = {}): LawClause => ({ instrument, push, words: '', ...more });
const reading = (title: string, ...clauses: LawClause[]): LawReading => ({ title, kind: 'law', clauses, cannot: [], reader: 'clerk' });
const start = (era: EraId = 'era1', seed?: number): GameState => ({ ...createInitialState(seed, era), politicalCapital: 8 });
const sign = (state: GameState, title: string, ...clauses: LawClause[]) => enactLaw({ ...state, politicalCapital: 8 }, title, reading(title, ...clauses));

function live(state: GameState, turns: number): GameState {
  let s = state;
  for (let i = 0; i < turns && !s.eraComplete; i++) {
    if (s.pendingInflection) s = resolveInflectionChoice(s, s.pendingInflection.options[0].id);
    s = advanceQuietly({ ...s, failure: null, stewardLegitimacy: Math.max(45, s.stewardLegitimacy) });
  }
  return s;
}

type Look = (c: Cohort, d: District) => number;
const mean = (s: GameState, look: Look) => {
  const all = Object.values(s.districts).flatMap((d) => d.cohorts.map((c) => [c, d] as const));
  return all.reduce((n, [c, d]) => n + look(c, d) * c.population, 0) / all.reduce((n, [c]) => n + c.population, 0);
};
const sum = (s: GameState, f: (d: District) => number) => Object.values(s.districts).reduce((n, d) => n + f(d), 0);
const LOOKS = {
  rent: (s: GameState) => mean(s, (c) => c.rentBurden),
  pay: (s: GameState) => mean(s, (c) => c.wages),
  shutOut: (s: GameState) => mean(s, (c) => c.statusExclusion),
  vote: (s: GameState) => mean(s, (c) => c.franchise!),
  health: (s: GameState) => mean(s, (c) => c.flourishing.bodilyHealth),
  belonging: (s: GameState) => mean(s, (c) => c.flourishing.socialBelonging),
  respect: (s: GameState) => mean(s, (c) => c.flourishing.dignityInclusion),
  voice: (s: GameState) => mean(s, (c) => c.flourishing.civicVoice),
  material: (s: GameState) => mean(s, (c) => c.flourishing.materialSecurity),
  water: (s: GameState) => mean(s, (_, d) => d.civics!.sanitation),
  safety: (s: GameState) => mean(s, (_, d) => d.civics!.safety),
  learning: (s: GameState) => mean(s, (_, d) => d.civics!.learning),
  owning: (s: GameState) => mean(s, (_, d) => d.civics!.ownership),
  repair: (s: GameState) => mean(s, (_, d) => d.housingQuality),
  anomie: (s: GameState) => mean(s, (_, d) => d.anomie),
  jobs: (s: GameState) => sum(s, (d) => d.jobs),
  homes: (s: GameState) => sum(s, (d) => d.housingCapacity),
  people: (s: GameState) => sum(s, (d) => d.cohorts.reduce((n, c) => n + c.population, 0)),
  money: (s: GameState) => s.treasury,
  lenape: (s: GameState) => Object.values(s.districts).flatMap((d) => d.cohorts).find((c) => /lenape/i.test(c.label + c.origin))!.flourishing.dignityInclusion,
};

/** What each rule is for, and which way it goes when it is pushed up. */
const MAIN: Record<InstrumentId, [keyof typeof LOOKS, 1 | -1, EraId?]> = {
  'rent-limits': ['rent', -1], 'tenant-security': ['belonging', 1], 'home-building': ['homes', 1], 'home-ownership': ['owning', 1],
  'housing-standards': ['repair', 1], 'land-tax': ['money', 1], 'general-tax': ['money', 1], 'open-trade': ['jobs', 1], 'price-limits': ['pay', -1],
  'debt-relief': ['anomie', -1], 'poor-relief': ['material', 1], 'fair-pay': ['pay', 1], 'shorter-hours': ['belonging', 1], 'child-labor-ban': ['learning', 1],
  unions: ['voice', 1], 'safe-work': ['health', 1], training: ['pay', 1], doctors: ['health', 1], 'clean-water': ['water', 1], 'clean-air': ['health', 1],
  quarantine: ['health', 1], 'safe-food': ['health', 1], temperance: ['health', 1], parks: ['belonging', 1], 'equal-treatment': ['shutOut', -1],
  voting: ['vote', 1], 'womens-rights': ['respect', 1], newcomers: ['people', 1], 'free-worship': ['respect', 1], 'free-speech': ['voice', 1],
  'freedom-from-bondage': ['respect', 1], 'lenape-rights': ['lenape', 1], patrols: ['safety', 1], 'harsh-punishment': ['respect', -1],
  'fair-courts': ['respect', 1], 'weapon-limits': ['safety', 1], curfew: ['belonging', -1], defense: ['safety', 1], 'moral-codes': ['belonging', -1],
  'clean-government': ['voice', 1], 'ward-power': ['voice', 1], 'steward-power': ['voice', -1], schools: ['learning', 1], arts: ['belonging', 1],
  festivals: ['belonging', 1], 'family-support': ['belonging', 1], transit: ['jobs', 1, 'era3'], streets: ['jobs', 1], 'motor-traffic': ['health', -1, 'era3'],
  'common-ownership': ['rent', -1], animals: ['belonging', 1], symbol: ['belonging', -1],
};

test('every Instrument moves what it is for, up when pushed up and down when pushed down', () => {
  const wrong: string[] = [];
  for (const { id } of INSTRUMENTS) {
    const [look, way, era = 'era1'] = MAIN[id];
    const today = start(era);
    const [none, up] = playPair(today, sign(today, id, rule(id, 70)), 10);
    const [, down] = playPair(today, sign(today, id, rule(id, -70)), 10);
    const [a, b, c] = [up, none, down].map((s) => LOOKS[look](s) * way);
    if (!(a > b && b > c)) wrong.push(`${id}: ${look} ${a.toFixed(1)} > ${b.toFixed(1)} > ${c.toFixed(1)}`);
  }
  expect(wrong).toEqual([]);
}, 30_000);

test('the first turn after signing names a change, with a number and a place, for every rule that can do anything', () => {
  for (const era of ['era1', 'era3'] as const) {
    for (const { id } of INSTRUMENTS) {
      for (const push of [70, -70]) {
        const s = live(sign(start(era), id, rule(id, push)), 1);
        const first = s.laws![0].events.find((x) => x.kind === 'milestone')!;
        expect(first, `${era} ${id} ${push}`).toBeDefined();
        // There are no cars in 1682, and nobody is left to free in 1920.
        const idle = (era === 'era1' && id === 'motor-traffic') || (era === 'era3' && id === 'freedom-from-bondage' && push > 0);
        if (idle) expect(first.headline, `${era} ${id} ${push}`).toMatch(/has changed nothing yet/);
        else {
          expect(first.headline, `${era} ${id} ${push}`).toMatch(/\d/);
          expect(first.detail, `${era} ${id} ${push}`).toMatch(/because/);
        }
      }
    }
  }
}, 30_000);

test('even a mild rule shows a number and a place at once', () => {
  for (const { id } of INSTRUMENTS) {
    const first = live(sign(start('era4'), id, rule(id, 25)), 1).laws![0].events.find((x) => x.kind === 'milestone')!;
    if (id === 'freedom-from-bondage' || id === 'lenape-rights') continue;
    expect(first.headline, id).toMatch(/First sign of .*\d/);
    expect(first.districtId, id).toBeDefined();
  }
}, 30_000);

test('a Law that can do nothing yet says so, and why, and moves no number', () => {
  const today = start();
  const cars = reading('No motor cars', rule('motor-traffic', -80));
  expect(proposeLaw(today, cars).effects.join(' ')).toMatch(/no motor cars yet/);
  const [none, law] = playPair(today, enactLaw(today, 'No motor cars', cars), 20);
  expect(LOOKS.health(law)).toBe(LOOKS.health(none));
  expect(LOOKS.jobs(law)).toBe(LOOKS.jobs(none));
  expect(lawRecord(law, law.laws![0].id).join(' ')).toMatch(/No number in the city has moved because of it/);
});

test('the same city, the same Law and the same choices give the same history', () => {
  const once = () => live(sign(start('era2'), 'Dry', rule('temperance', 90), rule('patrols', 60)), 20);
  expect(once()).toEqual(once());
  const text = reading('Free doctors', rule('doctors', 80));
  expect(lawFutures(start('era4'), 'Free doctors', text, 30)).toEqual(lawFutures(start('era4'), 'Free doctors', text, 30));
});

test('a save from before Laws still loads, can be weighed, and plays on', () => {
  const old: GameState = structuredClone(createInitialState());
  delete old.laws;
  for (const d of Object.values(old.districts)) {
    delete d.civics;
    for (const c of d.cohorts) { delete c.franchise; delete c.underLaw; }
  }
  const before = structuredClone(old);
  const text = reading('Schools for all', rule('schools', 70));
  expect(proposeLaw(old, text).support).toBeGreaterThan(0);
  const next = advanceQuietly(enactLaw(old, 'Schools for all', text));
  expect(old).toEqual(before);
  expect(next.laws).toHaveLength(1);
  for (const d of Object.values(next.districts)) {
    expect(d.civics).toBeDefined();
    for (const c of d.cohorts) expect(c.franchise).toBeTypeOf('number');
  }
  expect(lawRecord(next, 'no-such-law')).toEqual([]);
});

test('a second Law of the same kind adds less than the first, and an opposite Law cancels it', () => {
  const today = start('era3');
  const water = (s: GameState) => LOOKS.water(live(s, 8));
  const one = sign(today, 'Pipes', rule('clean-water', 70));
  const none = water(today);
  const first = water(one) - none;
  const second = water(sign(one, 'More pipes', rule('clean-water', 70))) - none;
  const opposed = water(sign(one, 'No pipes', rule('clean-water', -70))) - none;
  expect(second).toBeGreaterThan(first);
  expect(second - first).toBeLessThan(first * 0.7);
  expect(Math.abs(opposed)).toBeLessThan(first * 0.35);
});

test('a Law for one District leaves the others nearly alone', () => {
  const today = start('era4');
  const [here, ...rest] = Object.values(today.districts).filter((d) => d.settled);
  const [none, law] = playPair(today, sign(today, 'Clinic', rule('doctors', 80, { where: [here.id] })), 10);
  const change = (id: District['id']) => law.districts[id].cohorts.reduce((n, c, i) => n + c.flourishing.bodilyHealth - none.districts[id].cohorts[i].flourishing.bodilyHealth, 0);
  expect(change(here.id)).toBeGreaterThan(5);
  for (const d of rest) expect(Math.abs(change(d.id))).toBeLessThan(change(here.id) / 3);
});

test('signing against most people costs Legitimacy and Political Capital, and a blocked Law changes nothing', () => {
  const today = start('era3');
  const cruel = reading('Whites only', rule('equal-treatment', -80));
  const kind = reading('Free doctors', rule('doctors', 80));
  const bad = proposeLaw(today, cruel);
  const good = proposeLaw(today, kind);
  expect(bad.support).toBeLessThan(35);
  expect(bad.legitimacyCost).toBeGreaterThan(3);
  expect(bad.politicalCost).toBeGreaterThan(good.politicalCost);
  expect(good.legitimacyCost).toBe(0);
  expect(good.treasuryPerTurn).toBeLessThan(0);
  expect(good.gains.length).toBeGreaterThan(0);
  const signed = enactLaw(today, 'Whites only', cruel);
  expect(signed.stewardLegitimacy).toBeCloseTo(today.stewardLegitimacy - bad.legitimacyCost, 5);
  expect(signed.politicalCapital).toBe(today.politicalCapital - bad.politicalCost);
  expect(enactLaw(signed, 'Whites only', cruel)).toBe(signed);
  const poor = { ...today, politicalCapital: 0 };
  expect(proposeLaw(poor, kind).blocked).toMatch(/Political Capital/);
  expect(enactLaw(poor, 'Free doctors', kind)).toBe(poor);
  const nothing: LawReading = { title: 'Hello', kind: 'not-a-law', clauses: [], cannot: [], reply: 'Good day.', reader: 'clerk' };
  expect(proposeLaw(today, nothing).blocked).toBe('Good day.');
});

test('cruel Laws hurt the people they aim at and are resisted', () => {
  for (const [era, id] of [['era1', 'freedom-from-bondage'], ['era3', 'equal-treatment'], ['era2', 'free-worship']] as const) {
    const today = start(era);
    const cruel = sign(today, id, rule(id, -90));
    const [none, early] = playPair(today, cruel, 4);
    expect(early.portrait.meanFlourishing).toBeLessThan(none.portrait.meanFlourishing - 0.8);
    expect(early.portrait.equityFloor).toBeLessThan(none.portrait.equityFloor - 0.8);
    const [, law] = playPair(today, cruel, 12);
    expect(law.laws![0].events.some((x) => ['protest', 'evasion', 'struck-down', 'dead-letter'].includes(x.kind)), id).toBe(true);
  }
});

test('answers and repeal change the Law', () => {
  const s = live(sign(start('era2'), 'Dry', rule('temperance', 90)), 4);
  const [law] = s.laws!;
  const soft = answerLaw(s, law.id, 'soften').laws![0];
  expect(soft.force).toBeLessThan(law.force);
  expect(soft.resistance).toBeLessThan(law.resistance);
  const hard = answerLaw({ ...s, politicalCapital: 3 }, law.id, 'enforce');
  expect(hard.politicalCapital).toBe(2);
  expect(hard.laws![0].compliance).toBeGreaterThan(law.compliance);
  expect(answerLaw({ ...s, politicalCapital: 0 }, law.id, 'enforce').laws![0]).toBe(law);
  const loved = live(sign(start('era4'), 'Doctors', rule('doctors', 90)), 4);
  const gone = repealLaw(loved, loved.laws![0].id);
  expect(gone.laws![0].status).toBe('repealed');
  expect(gone.stewardLegitimacy).toBeLessThan(loved.stewardLegitimacy);
  expect(gone.laws![0].events[0].headline).toMatch(/lose/);
  const after = live(gone, 10);
  const kept = live(loved, 10);
  expect(LOOKS.health(after)).toBeLessThan(LOOKS.health(kept));
});

test('the record gives two to four sentences, with numbers and a reason for each', () => {
  for (const id of ['rent-limits', 'schools', 'equal-treatment', 'temperance', 'transit'] as const) {
    const s = live(sign(start('era3'), id, rule(id, 75)), 8);
    const told = lawRecord(s, s.laws![0].id);
    expect(told.length).toBeGreaterThanOrEqual(2);
    expect(told.length).toBeLessThanOrEqual(4);
    for (const line of told.slice(1)) {
      expect(line).toMatch(/\d/);
      expect(line).toMatch(/because/);
    }
    expect(told.join('')).not.toMatch(/—|undefined|NaN|\{/);
  }
});

test('both futures cover the same years, start from the same day, and fill a frame for each turn', () => {
  const today = start('era2');
  const f = lawFutures(today, 'Pipes', reading('Pipes', rule('clean-water', 80)), 100);
  expect(f.withLaw).toHaveLength(51);
  expect(f.withLaw.map((p) => p.year)).toEqual(f.withoutLaw.map((p) => p.year));
  expect(f.withLaw[0].flourishing).toBe(f.withoutLaw[0].flourishing);
  expect(f.frames!.map((x) => x.year)).toEqual(f.withLaw.map((p) => p.year));
  expect(f.frames![50].byDistrict).toEqual(f.byDistrict);
  expect(f.frames![0].byDistrict['old-city'].rentWith).toBe(f.frames![0].byDistrict['old-city'].rentWithout);
  // A rule about nothing yet draws the same line twice, but for its price at signing. What is left is the Law, not luck.
  const idle = lawFutures(start(), 'Cars', reading('Cars', rule('motor-traffic', -80)), 60);
  for (const [i, p] of idle.withLaw.entries()) {
    expect(p.flourishing).toBeCloseTo(idle.withoutLaw[i].flourishing, 1);
    expect(p.population).toBe(idle.withoutLaw[i].population);
  }
});

test('a Law and what it built go on into the next Era', () => {
  let s = live(sign(start('era3'), 'Schools', rule('schools', 90)), 60);
  let plain = live(start('era3'), 60);
  s = transitionToNextEra({ ...s, failure: null, eraComplete: true })!;
  plain = transitionToNextEra({ ...plain, failure: null, eraComplete: true })!;
  expect(s.era).toBe(4);
  expect(s.laws).toHaveLength(1);
  expect(LOOKS.learning(s)).toBeGreaterThan(LOOKS.learning(plain) + 5);
});

test('twelve extreme Laws for a whole Era leave every number inside its bounds', () => {
  // A small fixed shuffle, so that the test needs no chance of its own.
  for (const [n, era] of (['era1', 'era2', 'era3', 'era4'] as const).entries()) {
    let s = start(era);
    for (let i = 0; i < 12; i++) {
      const id = INSTRUMENTS[(n * 17 + i * 23 + 5) % INSTRUMENTS.length].id;
      s = sign(s, `${id} ${i}`, rule(id, (i * 7 + n) % 3 === 0 ? 100 : -100));
    }
    expect(s.laws).toHaveLength(12);
    for (let turn = 0; turn < 90 && !s.eraComplete; turn++) {
      s = live(s, 1);
      expect(Number.isFinite(s.treasury)).toBe(true);
      expect(Math.abs(s.treasury)).toBeLessThan(200_000);
      for (const d of Object.values(s.districts)) {
        expect(d.jobs).toBeGreaterThan(0);
        expect(d.jobs).toBeLessThan(200_000);
        expect(d.housingCapacity).toBeGreaterThan(0);
        const shares = [d.landRent, d.anomie, d.solidarity, d.segregationIndex, d.housingQuality, d.publicSphere, d.plausibilityStructure, ...Object.values(d.civics!)];
        for (const c of d.cohorts) {
          expect(c.population).toBeGreaterThan(0);
          expect(c.population).toBeLessThan(200_000);
          shares.push(c.rentBurden, c.wages, c.statusExclusion, c.institutionalAccess, c.franchise!, ...Object.values(c.flourishing));
        }
        for (const v of shares) { expect(v).toBeGreaterThanOrEqual(0); expect(v).toBeLessThanOrEqual(100); }
      }
      for (const l of s.laws!) for (const v of [l.support, l.compliance, l.resistance]) { expect(v).toBeGreaterThanOrEqual(0); expect(v).toBeLessThanOrEqual(100); }
    }
  }
}, 30_000);
