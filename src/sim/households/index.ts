import { nextRandom } from '../rng';
import type { DistrictId, GameState } from '../types';
import type { Arrival } from './arrivals';
import { ARRIVALS, FOUNDERS } from './arrivals';
import type { Dice } from './dice';
import { dice, hash } from './dice';
import type { Turn } from './family';
import { live, relocate, settle, wandering } from './family';
import { pull } from './feltLaws';
import { alreadySaid, markOf } from './lines';
import { worth } from './memories';
import { living } from './people';
import type { Household } from './types';
import { voiceOf } from './voice';

export type { Household, Memory, Person } from './types';

/** The whole record is kept under this many bytes, so a save stays small after 370 years. */
export const RECORD_LIMIT = 24_000;
const MEMORIES_PER_FAMILY = 10;
const YEARS_TO_SHOW_THE_DEPARTED = 6;

const serial = (h: Household) => Number(h.id.slice(1)) || 0;

const copy = (h: Household): Household => ({ ...h, people: h.people.map((p) => ({ ...p, memories: [...p.memories] })) });

function chooseArrival(district: DistrictId, city: GameState, here: Household[], d: Dice, back: number, said: string): Arrival {
  const { year } = city;
  const shut = pull('newcomers', district, year, city) < -40;
  const kinds = new Map<string, number>();
  for (const h of here) if (h.kind) kinds.set(h.kind, (kinds.get(h.kind) ?? 0) + 1);
  const unheard = (a: Arrival) => a.first.some((words) => !alreadySaid(said, markOf(words)));
  const weigh = (a: Arrival) => {
    if (!unheard(a)) return 0;
    if (a.years[0] > year || a.years[1] < year - back) return 0;
    if (shut && a.abroad) return 0;
    if (a.bound === 'enslaved' && pull('freedom-from-bondage', district, year, city) > 30) return 0;
    const honored = a.id === 'lenape-return' ? 1 + Math.max(0, pull('lenape-rights', district, year, city)) / 20 : 1;
    return ((a.weight ?? 1) * honored) / (1 + 6 * (kinds.get(a.id) ?? 0));
  };
  return d.weighted(ARRIVALS.filter((a) => a.districts.includes(district)), weigh)
    ?? d.weighted(ARRIVALS, weigh)
    ?? d.weighted(ARRIVALS.filter((a) => !a.abroad), (a) => (a.years[0] <= year && a.years[1] >= year - 40 && unheard(a) ? 1 : 0))
    ?? ARRIVALS.find((a) => a.id === (year < 1965 ? 'chester-farmers' : 'from-upstate'))!;
}

function arrive(district: DistrictId, city: GameState, all: Household[], id: number, d: Dice, said = '', back = 0): Household {
  const here = all.filter((h) => !h.left);
  const heard = all.map((h) => h.said ?? '').join('') + said;
  const arrival = chooseArrival(district, city, here, d, back, heard);
  const earliest = Math.max(arrival.years[0], city.year - back);
  const arrived = back ? d.int(earliest, Math.max(earliest, Math.min(arrival.years[1], city.year))) : city.year;
  return settle(`h${id}`, arrival, district, arrived, city, d, new Set(all.map((h) => h.surname)), heard);
}

const bytes = (value: unknown): number => {
  const json = JSON.stringify(value);
  return json.length + (json.match(/[^\x00-\x7f]/g)?.length ?? 0) * 2;
};

/** Lets the least memorable things go: first past each family's share, then until the record fits. */
function forget(households: Household[], year: number): void {
  const drop = (h: Household) => {
    let least: { of: Household['people'][number]; at: number; value: number } | undefined;
    for (const p of h.people) {
      p.memories.forEach((m, at) => {
        const value = worth(m, h, year) - (p.died === undefined ? 0 : 1.5);
        if (!least || value < least.value) least = { of: p, at, value };
      });
    }
    if (least) least.of.memories = least.of.memories.filter((_, i) => i !== least!.at);
  };
  const count = (h: Household) => h.people.reduce((s, p) => s + p.memories.length, 0);
  for (const h of households) while (count(h) > MEMORIES_PER_FAMILY) drop(h);
  for (let size = bytes(households); size > RECORD_LIMIT; size = bytes(households)) {
    const fullest = [...households].sort((a, b) => count(b) - count(a))[0];
    if (count(fullest) === 0) return;
    drop(fullest);
  }
}

/**
 * Twelve fictional families, one for each District, as they would stand in the opening year.
 * Draws on the seed alone, so founding them does not move the city's own chance.
 */
export function foundHouseholds(state: GameState): Household[] {
  const d = dice(hash(`households/${state.seed}/${state.year}`));
  const households: Household[] = [];
  (Object.keys(state.districts) as DistrictId[]).forEach((district, i) => {
    const founder = FOUNDERS[district];
    households.push(state.year <= 1700
      ? settle(`h${i + 1}`, founder, district, founder.arrived, state, d, new Set())
      : arrive(district, state, households, i + 1, d, '', 26));
  });
  return households;
}

/**
 * Lives the years between two states. Always takes exactly one draw from the city's chance, however
 * much or little happens to the families, so their lives never change the city's luck.
 */
export function advanceHouseholds(prev: GameState, next: GameState): { households: Household[]; nextRng: number } {
  const { nextState: nextRng } = nextRandom(next.rngState);
  const past = next.households ?? prev.households;
  if (!past?.length) return { households: foundHouseholds(next), nextRng };
  const years = next.year - prev.year;
  if (years <= 0) return { households: past, nextRng: next.rngState };

  const d = dice(hash(`${nextRng}/${next.year}`));
  const all = past.filter((h) => !h.left || next.year - h.left.year < YEARS_TO_SHOW_THE_DEPARTED).map(copy);
  const here = all.filter((h) => !h.left);
  const turn: Turn = { before: prev, city: next, years, told: { marks: here.map((h) => h.said ?? '').join('') }, quoted: new Set(), d };
  let last = Math.max(...past.map(serial));

  const empty: { district: DistrictId; said?: string }[] = [];
  const restless: Household[] = [];
  const depart = (h: Household, reason: string) => {
    h.left = { year: next.year, reason };
    empty.push({ district: h.districtId, said: h.said });
    delete h.said;
  };
  for (const h of here) {
    const ended = live(h, turn);
    if (ended) {
      depart(h, ended);
      continue;
    }
    const { leave, move } = wandering(h, turn);
    if (leave) depart(h, leave);
    else if (move) restless.push(h);
  }

  // A family moves when a house stands empty somewhere cheaper, or by trading places with another.
  for (const h of restless) {
    const from = h.districtId;
    const rent = (id: DistrictId) => next.districts[id].landRent;
    const vacancy = empty.find((e) => rent(e.district) <= rent(from) + 6 && next.districts[e.district].settled);
    if (vacancy) {
      const to = vacancy.district;
      vacancy.district = from;
      relocate(h, to, turn);
      continue;
    }
    const other = d.pick(here.filter((o) => !o.left && !o.bound && !o.ownsHome && o !== h && next.year - o.arrived > 10 && o.kind !== 'shackamaxon-lenape').concat(h));
    if (other === h || !d.chance(0.5)) continue;
    const to = other.districtId;
    relocate(h, to, turn);
    relocate(other, from, turn);
  }
  for (const { district, said } of empty) {
    last += 1;
    const h = arrive(district, next, all, last, d, empty.map((e) => e.said ?? '').join(''));
    if (said) h.said = said + h.said;
    all.push(h);
  }
  // The departed keep only the last person who had something to say.
  for (const h of all) {
    if (!h.left || h.people.length <= 1) continue;
    const speaker = living(h).find((p) => p.head) ?? [...h.people].sort((a, b) => b.memories.length - a.memories.length)[0];
    const { parentId: _p, spouseId: _s, ...rest } = speaker;
    h.people = [{ ...rest, memories: rest.memories.slice(-2) }];
  }
  forget(all, next.year);
  return { households: all, nextRng };
}

/**
 * One line from the head of the family about their life now. `topic` may be a Law's id, an Instrument's
 * id, or one of: home, rent, work, money, health, safety, vote, rights, family.
 */
export function householdVoice(state: GameState, household: Household, topic?: string): string {
  return voiceOf(state, household, topic);
}
