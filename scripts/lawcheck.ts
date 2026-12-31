// Run with npx vite-node scripts/lawcheck.ts [era1|era2|era3|era4] [years] [seeds]. No browser, network or saved games.
// Signs every Instrument at +70 and -70, city-wide, at the start of an Era, and prints the city against the same city
// without it. Read it line by line: would a historian nod? Dead rules end in "dead", outsized ones in "big".
import { createInitialState } from '../src/sim/engine';
import { ERA_ORDER } from '../src/sim/eras';
import { INSTRUMENTS, enactLaw, type LawReading } from '../src/sim/laws';
import { playPair } from '../src/sim/laws/futures';
import type { EraId, GameState } from '../src/sim/types';

const [only, yearsArg, seedsArg] = process.argv.slice(2);
const eras = ERA_ORDER.filter((e) => !only || e === only);
const spans = yearsArg ? [Number(yearsArg)] : [10, 50];
const seeds = Number(seedsArg ?? 4);

const reading = (instrument: LawReading['clauses'][number]['instrument'], push: number): LawReading =>
  ({ title: instrument, kind: 'law', clauses: [{ instrument, push, words: '' }], cannot: [], reader: 'clerk' });

function measure(s: GameState) {
  const cohorts = Object.values(s.districts).flatMap((d) => d.cohorts.map((c) => ({ c, d })));
  const people = cohorts.reduce((n, { c }) => n + c.population, 0);
  const mean = (f: (x: (typeof cohorts)[number]) => number) => cohorts.reduce((n, x) => n + f(x) * x.c.population, 0) / people;
  const sum = (f: (d: GameState['districts']['old-city']) => number) => Object.values(s.districts).reduce((n, d) => n + f(d), 0);
  return {
    flour: s.portrait.meanFlourishing, floor: s.portrait.equityFloor,
    mat: mean(({ c }) => c.flourishing.materialSecurity), health: mean(({ c }) => c.flourishing.bodilyHealth), belong: mean(({ c }) => c.flourishing.socialBelonging),
    dign: mean(({ c }) => c.flourishing.dignityInclusion), voice: mean(({ c }) => c.flourishing.civicVoice),
    rent: mean(({ c }) => c.rentBurden), pay: mean(({ c }) => c.wages), excl: mean(({ c }) => c.statusExclusion), vote: mean(({ c }) => c.franchise ?? 0),
    apart: mean(({ d }) => d.segregationIndex), anom: mean(({ d }) => d.anomie), safe: mean(({ d }) => d.civics?.safety ?? 0), water: mean(({ d }) => d.civics?.sanitation ?? 0),
    learn: mean(({ d }) => d.civics?.learning ?? 0), own: mean(({ d }) => d.civics?.ownership ?? 0), house: mean(({ d }) => d.housingQuality),
    'pop%': people, 'home%': sum((d) => d.housingCapacity), 'job%': sum((d) => d.jobs), money: s.treasury, legit: s.stewardLegitimacy,
  };
}
type Row = ReturnType<typeof measure>;
const keys = Object.keys(measure(createInitialState())) as (keyof Row)[];

for (const era of eras as EraId[]) {
  for (const years of spans) {
    console.log(`\n${era} after ${years} years, mean of ${seeds} seeds, change against no law. sup = support, obey = compliance at the end, off = times struck down or dead`);
    console.log(['rule'.padEnd(25), 'sup', 'obey', 'off', ...keys].map((k) => k.padStart(6)).join(' '));
    for (const { id } of INSTRUMENTS) {
      for (const push of [70, -70]) {
        const total = Object.fromEntries(keys.map((k) => [k, 0])) as Row;
        let support = 0;
        let obey = 0;
        let off = 0;
        for (let i = 0; i < seeds; i++) {
          const start = createInitialState(i ? 1000 + i * 77 : undefined, era);
          const signed = enactLaw({ ...start, politicalCapital: 8 }, id, reading(id, push));
          support += signed.laws![0].support / seeds;
          const [without, withLaw] = playPair(start, { ...signed, politicalCapital: start.politicalCapital }, years);
          const a = measure(without);
          const b = measure(withLaw);
          const law = withLaw.laws![0];
          obey += law.compliance / seeds;
          off += Number(law.status !== 'standing');
          for (const k of keys) total[k] += (k.endsWith('%') ? ((b[k] - a[k]) / Math.max(1, a[k])) * 100 : b[k] - a[k]) / seeds;
        }
        const show = (k: keyof Row) => (Math.abs(total[k]) < 0.05 ? '.' : total[k].toFixed(k === 'money' ? 0 : 1)).padStart(6);
        const moved = Math.max(...keys.filter((k) => k !== 'money' && k !== 'legit').map((k) => Math.abs(total[k])));
        const flag = moved < 0.5 ? 'dead' : Math.abs(total.flour) > 9 || Math.abs(total['pop%']) > 30 ? 'big' : '';
        console.log([`${id} ${push > 0 ? '+' : '-'}`.padEnd(25), support.toFixed(0).padStart(6), obey.toFixed(0).padStart(6), String(off).padStart(6), ...keys.map(show), flag].join(' '));
      }
    }
  }
}
