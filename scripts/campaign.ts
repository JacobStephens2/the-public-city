// Plays the whole campaign, 1682 to 2050, with every machine player.
//   npx vite-node scripts/campaign.ts -- --seeds 1000-1005 [--only text,text] [--difficulty stern]
//   ... --out rows.jsonl   writes one line a campaign, so shards can run side by side
//   ... --laws                each Law in scripts/lawbook.ts alone, under one careful player
//   ... --pairs "title|title"  every pair of these Laws
//   npx vite-node scripts/campaign.ts -- --read a.jsonl b.jsonl   prints the tables from such files
import fs from 'node:fs';
import {
  advanceTurn,
  createInitialState,
  resolveInflectionChoice,
  transitionToNextEra,
} from '../src/sim/engine';
import {
  averageLife,
  ENDINGS,
  legacyOf,
  measureLife,
  residents,
  type Difficulty,
  type LifeSums,
} from '../src/sim/campaign';
import type { GameState } from '../src/sim/types';
import { LAWBOOK } from './lawbook';
import { answerIncident, lawmakers, singleLaws, strategies, withLaws, type Strategy } from './strategies';

const MARKS = [1700, 1790, 1850, 1900, 1950, 1980, 2000, 2020];
const CENSUS = [5_000, 54_000, 409_000, 1_293_697, 2_071_605, 1_688_210, 1_517_550, 1_603_797];

interface Row {
  name: string;
  family: Strategy['family'];
  seed: number;
  year: number;
  ending: string;
  win: boolean;
  finished: boolean;
  people: number[];
  life: LifeSums;
  end: LifeSums;
  now: number;
  peak: number;
  chest: number;
  worst: number;
  work: number;
}

export function playCampaign(
  player: Strategy,
  seed: number,
  difficulty: Difficulty = 'normal',
): { city: GameState; row: Row } {
  let city = createInitialState(seed, 'era1', difficulty);
  let decisions = 0, chest = 0, turns = 0;
  const marks = MARKS.map(() => 0);
  for (let step = 0; step < 500; step++) {
    const mark = MARKS.indexOf(city.year);
    if (mark >= 0) marks[mark] = Math.round(residents(city));
    if (city.failure) break;
    if (city.eraComplete) {
      const next = transitionToNextEra(city);
      if (!next) break;
      city = next;
    } else if (city.pendingInflection) {
      const point = city.pendingInflection;
      const pick = player.decide
        ? player.decide(point, city)
        : (seed + decisions++) % point.options.length;
      city = resolveInflectionChoice(city, point.options[pick].id);
    } else {
      city = advanceTurn(player.govern(answerIncident(city, player, seed), seed));
      chest += city.treasury;
      turns++;
    }
  }
  if (!city.failure && city.year < 2050)
    throw new Error(`${player.name} stalled in ${city.year}, seed ${seed}`);
  const legacy = legacyOf(city);
  const record = city.campaign!;
  return {
    city,
    row: {
      name: player.name, family: player.family, seed, year: city.year,
      ending: legacy.id, win: legacy.win, finished: legacy.reached2050,
      people: marks, life: averageLife(record), end: measureLife(city),
      now: residents(city), peak: record.peak.residents,
      chest: Math.round(chest / Math.max(1, turns)),
      worst: record.worstAnomie,
      work: Object.values(record.built).reduce((s, n) => s + n, 0),
    },
  };
}

const share = (n: number, of: number) => `${Math.round((100 * n) / Math.max(1, of))}%`;
const average = (xs: number[]) => (xs.length ? xs.reduce((s, x) => s + x, 0) / xs.length : 0);

function report(rows: Row[]): void {
  const names = [...new Set(rows.map((r) => r.name))];
  console.table(
    names.map((name) => {
      const mine = rows.filter((r) => r.name === name);
      const ends = new Map<string, number>();
      for (const r of mine) ends.set(r.ending, (ends.get(r.ending) ?? 0) + 1);
      const l = (k: keyof LifeSums) => Math.round(average(mine.map((r) => r.life[k])));
      return {
        player: name,
        n: mine.length,
        finish: share(mine.filter((r) => r.finished).length, mine.length),
        win: share(mine.filter((r) => r.win).length, mine.length),
        year: Math.round(average(mine.map((r) => r.year))),
        chest: Math.round(average(mine.map((r) => r.chest))),
        work: Math.round(average(mine.map((r) => r.work))),
        floor: l('floor'), gap: l('gap'), homes: l('housing'), health: l('health'),
        belong: l('belonging'), dignity: l('dignity'), voice: l('voice'), debt: l('debt'),
        anomie: l('anomie'), worst: Math.max(...mine.map((r) => r.worst)),
        favors: l('favors'), seg: l('segregation'),
        endings: [...ends].sort((a, b) => b[1] - a[1]).map(([e, n]) => `${e} ${n}`).join(', '),
      };
    }),
  );
  const ordinary = rows.filter(
    (r) => r.finished && (r.family === 'petition' || r.family === 'themed'),
  );
  console.log(`People: average of ${ordinary.length} finished campaigns by petition and themed players`);
  console.table(
    MARKS.map((year, i) => {
      const here = ordinary.map((r) => r.people[i]);
      const mean = average(here);
      return {
        year, census: CENSUS[i], city: Math.round(mean),
        off: `${Math.round(100 * (mean / CENSUS[i] - 1))}%`,
        lowest: Math.min(...here), highest: Math.max(...here),
      };
    }),
  );
  const seen = new Set(rows.map((r) => r.ending));
  console.log('Endings seen:', ENDINGS.filter((e) => seen.has(e)).join(', '));
  console.log('Never seen:', ENDINGS.filter((e) => !seen.has(e)).join(', ') || 'none');
}

const args = process.argv.slice(2);
const flag = (name: string) => {
  const i = args.indexOf(`--${name}`);
  return i < 0 ? undefined : args[i + 1];
};
if (args.includes('--read')) {
  report(
    args.slice(args.indexOf('--read') + 1).flatMap((f) =>
      fs.readFileSync(f, 'utf8').trim().split('\n').map((l) => JSON.parse(l) as Row),
    ),
  );
} else {
  const [from, to = from] = (flag('seeds') ?? '1000-1005').split('-').map(Number);
  const only = flag('only');
  const difficulty = (flag('difficulty') ?? 'normal') as Difficulty;
  const rows: Row[] = [];
  const players = [...strategies, ...lawmakers];
  if (args.includes('--laws')) players.splice(0, players.length, ...singleLaws);
  if (flag('pairs')) {
    // --pairs "title|title|...": every pair of these Laws
    const chosen = flag('pairs')!.split('|').map((t) => LAWBOOK.find((l) => l.title === t)!);
    const base = strategies.find((s) => s.name === 'a bit of everything')!;
    players.splice(0, players.length, ...chosen.flatMap((a, i) => chosen.slice(i + 1).map((b) => withLaws(base, [a, b]))));
  }
  for (const player of players) {
    if (only && !only.split(',').some((o) => player.name.includes(o) || player.family === o)) continue;
    for (let seed = from; seed <= to; seed++) rows.push(playCampaign(player, seed, difficulty).row);
  }
  const out = flag('out');
  if (out) fs.writeFileSync(out, rows.map((r) => JSON.stringify(r)).join('\n') + '\n');
  else report(rows);
}
