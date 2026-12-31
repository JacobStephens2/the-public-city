import { clamp } from '../rng';
import type { DistrictId, GameState, SocialClass } from '../types';
import type { Arrival } from './arrivals';
import type { Dice } from './dice';
import { pull } from './feltLaws';
import { ageIn, alreadySaid, firstName, inWords, markOf } from './lines';
import type { LifeKind, Told } from './memories';
import { handDown, isBeginning, rememberEndings, rememberIncidents, rememberLaws, rememberLife } from './memories';
import { givenName } from './names';
import type { Circumstances } from './people';
import { circumstances, headOf, isParent, living, mayVote } from './people';
import { KEEPS_HOUSE, RETIRED, findWork, laterName, tradeAlive } from './trades';
import type { Household, Person } from './types';

/** One turn as one family meets it. The household is a private copy, so it may be changed in place. */
export interface Turn {
  before: GameState;
  city: GameState;
  years: number;
  told: Told;
  quoted: Set<string>;
  d: Dice;
}

/** Straight lines between known points, by year. */
function byYear(year: number, points: [number, number][]): number {
  if (year <= points[0][0]) return points[0][1];
  for (let i = 1; i < points.length; i += 1) {
    const [y1, v1] = points[i];
    const [y0, v0] = points[i - 1];
    if (year <= y1) return v0 + ((v1 - v0) * (year - y0)) / (y1 - y0);
  }
  return points[points.length - 1][1];
}

/** Chance of dying in one year. Shaped like Philadelphia's real record: terrible for infants until about 1900. */
export function deathRate(age: number, year: number, health: number): number {
  if (age >= 105) return 1;
  let rate: number;
  if (age < 1) rate = byYear(year, [[1682, 0.15], [1850, 0.16], [1900, 0.13], [1930, 0.05], [1960, 0.022], [2000, 0.006], [2050, 0.003]]);
  else if (age < 5) rate = byYear(year, [[1682, 0.03], [1880, 0.03], [1900, 0.018], [1930, 0.005], [1960, 0.001], [2050, 0.0003]]);
  else {
    const steady = byYear(year, [[1682, 0.007], [1850, 0.007], [1900, 0.005], [1930, 0.0025], [1960, 0.001], [2050, 0.0005]]);
    const aging = byYear(year, [[1682, 0.0014], [1900, 0.0012], [1950, 0.0009], [2000, 0.0006], [2050, 0.00045]]);
    rate = steady * (age < 15 ? 0.6 : 1) + (age > 25 ? aging * Math.exp(0.095 * (age - 30)) : 0);
  }
  if (year === 1793 || year === 1794) rate += 0.03;
  if (year === 1918) rate += age >= 18 && age < 45 ? 0.02 : 0.006;
  return clamp(rate * clamp(1.7 - (health / 100) * 1.4, 0.5, 1.7), 0, 1);
}

const nextId = (h: Household): string => {
  h.count = (h.count ?? h.people.length) + 1;
  return `${h.id}.${h.count}`;
};

export function newPerson(
  h: Household, arrival: Arrival, born: number, woman: boolean, bornHere: boolean, d: Dice, year: number, more: Partial<Person> = {},
): Person {
  const taken = new Set(h.people.filter((p) => p.died === undefined || year - p.died < 12).map(firstName));
  // Families name children after their dead, and always have.
  const dead = h.people.filter((p) => p.died !== undefined && Boolean(p.woman) === woman && year - p.born > 40 && !taken.has(firstName(p)));
  const given = bornHere && dead.length && d.chance(0.35)
    ? firstName(d.pick(dead))
    : givenName(arrival.naming, born, woman, bornHere, h.surname, taken, d);
  const person: Person = { id: nextId(h), name: `${given} ${h.surname}`, born, work: '', memories: [], ...more };
  if (woman) person.woman = true;
  return person;
}

const CLASS_ORDER: SocialClass[] = ['precarious-poor', 'wage-laborer', 'artisan-yeoman', 'proprietor-merchant'];

/** What a person does all day, given their age, their year and what the city allows. */
export function occupation(h: Household, p: Person, at: Circumstances, city: GameState, d: Dice): string {
  const { year } = city;
  const age = ageIn(p, year);
  const slave = h.bound === 'enslaved';
  if (age < 6) return 'small child';
  const poor = h.standing === 'precarious-poor' || h.standing === 'wage-laborer';
  const schoolPull = pull('schools', h.districtId, year, city) + pull('child-labor-ban', h.districtId, year, city);
  if (age < 14) {
    if (/^(at school|helps|works)/.test(p.work)) return p.work;
    if (slave) return 'enslaved child';
    const school = clamp(at.learning / 100 + schoolPull / 150 - (poor ? 0.15 : -0.15), 0.03, 1);
    if (d.chance(year >= 1938 && schoolPull > -40 ? 1 : school)) return 'at school';
    if (age >= 9 && poor && year >= 1790 && d.chance(0.6)) return 'works for pay';
    return 'helps at home';
  }
  const leaves = year < 1880 ? 14 : year < 1940 ? 15 : 18;
  if (age < leaves && p.work === 'at school') return p.work;
  if (age >= 21 && p.work.startsWith('learning to be')) return p.work.replace(/^learning to be an? /, '');
  if (p.work && !/^(at school|helps|works|small child|enslaved child)/.test(p.work) && tradeAlive(p.work, year)) return p.work;
  if (age >= 68 || p.work === RETIRED) return RETIRED;
  const renamed = laterName(p.work);
  if (renamed && tradeAlive(renamed, year)) return renamed;
  // Closed trades push people down a rung; laws on equal treatment and training push the door.
  const door = pull('equal-treatment', h.districtId, year, city) + pull('training', h.districtId, year, city);
  const found = findWork({
    year,
    district: h.districtId,
    standing: slave ? 'precarious-poor' : (h.standing ?? 'wage-laborer'),
    woman: Boolean(p.woman),
    doorsOpen: clamp(1 - at.cohort.statusExclusion / 130 + door / 220, 0.15, 1),
    parentWork: h.people.find((x) => isParent(h, x, p) && Boolean(x.woman) === Boolean(p.woman))?.work,
  }, d);
  if (slave) return `enslaved ${found}`;
  const apprenticed = age < 21 && h.standing !== 'precarious-poor' && !/^(farm|house|keeps|day|sailor|sales|server|clerk)/.test(found);
  return apprenticed ? `learning to be ${/^[aeiou]/.test(found) ? 'an' : 'a'} ${found}` : found;
}

interface Happening { kind: LifeKind; who: Person[]; weight: number; slots?: Record<string, string> }

function deaths(h: Household, at: Circumstances, turn: Turn, happened: Happening[]): void {
  const { city, before, years, d } = turn;
  for (const p of living(h)) {
    const age = Math.max(0, ageIn(p, city.year) - years / 2);
    const risk = 1 - (1 - deathRate(age, city.year, at.health)) ** years;
    if (!d.chance(risk)) continue;
    p.died = Math.max(p.born, d.int(Math.min(before.year + 1, city.year), city.year));
    const name = firstName(p);
    const alive = living(h);
    const spouse = alive.find((x) => x.id === p.spouseId);
    const children = alive.filter((x) => isParent(h, p, x) && ageIn(x, city.year) >= 6);
    if (ageIn(p, city.year) < 16) {
      const lived = p.died - p.born;
      const kin = alive.filter((x) => isParent(h, x, p) || (x.parentId === p.parentId && ageIn(x, city.year) < 14 && ageIn(x, city.year) >= 6));
      happened.push({ kind: 'childDied', who: kin, weight: 0.85, slots: { name, years: lived < 1 ? 'four months' : lived === 1 ? 'one year' : `${inWords(lived)} years` } });
    } else {
      if (spouse) happened.push({ kind: 'widowed', who: [spouse], weight: 0.6 });
      if (children.length) happened.push({ kind: 'orphaned', who: children, weight: 0.3 });
    }
    if (spouse) spouse.spouseId = undefined;
    handDown(h, p, city, at, turn.told, d);
    if (p.head) p.head = undefined;
  }
}

/** Finds the next head. If only children are left, an aunt or uncle comes to keep the house. */
function succeed(h: Household, turn: Turn, arrival: Arrival): boolean {
  const { year } = turn.city;
  const alive = living(h);
  if (!alive.length) return false;
  if (alive.some((p) => p.head)) return true;
  const last = h.people.filter((p) => p.died !== undefined).sort((a, b) => b.died! - a.died!)[0];
  const grown = alive.filter((p) => ageIn(p, year) >= 21).sort((a, b) => a.born - b.born);
  const heir = grown.find((p) => p.parentId && ageIn(p, year) >= 24 && ageIn(p, year) < 65)
    ?? grown.find((p) => ageIn(p, year) < 75) ?? grown[0] ?? alive.find((p) => ageIn(p, year) >= 17);
  if (heir) {
    heir.head = true;
    return true;
  }
  const woman = turn.d.chance(0.65);
  const aunt = newPerson(h, arrival, year - turn.d.int(28, 48), woman, year - h.arrived > 30, turn.d, year, { head: true });
  if (last?.parentId && h.people.some((p) => p.id === last.parentId)) aunt.parentId = last.parentId;
  h.people.push(aunt);
  return true;
}

function marriages(h: Household, turn: Turn, arrival: Arrival, happened: Happening[]): void {
  const { city: { year }, years, d } = turn;
  const single = living(h).filter((p) => !p.spouseId && ageIn(p, year) >= 19 && ageIn(p, year) < 46);
  const head = headOf(h);
  const young = living(h).filter((p) => p.parentId && p.id !== head.id && ageIn(p, year) >= 20);
  const taken = young.some((p) => p.spouseId);
  for (const p of single) {
    const isHeir = p.head || (!taken && young.length > 0 && p.id === (d.chance(0.75) || young.length === 1 ? young[0] : young[1]).id);
    if (!isHeir || !d.chance(1 - (1 - (p.head ? 0.13 : 0.12)) ** years)) continue;
    const age = ageIn(p, year);
    const same = year >= 2014 && d.chance(0.06);
    const woman = same ? Boolean(p.woman) : !p.woman;
    const partnerAge = clamp(age + d.int(-4, 3) + (woman && year < 1900 ? -2 : 0), 18, 48);
    const partner = newPerson(h, arrival, year - partnerAge, woman, year - h.arrived > 25, d, year);
    partner.spouseId = p.id;
    p.spouseId = partner.id;
    h.people.push(partner);
    happened.push({ kind: 'married', who: d.chance(0.6) ? [p] : [partner], weight: 0.45 });
    return;
  }
}

function births(h: Household, turn: Turn, arrival: Arrival, happened: Happening[]): void {
  const { city: { year }, years, d } = turn;
  for (const p of living(h)) {
    const spouse = living(h).find((x) => x.id === p.spouseId);
    if (!spouse || (spouse.spouseId === p.id && p.id > spouse.id)) continue;
    const mother = p.woman ? p : spouse;
    if (Boolean(p.woman) === Boolean(spouse.woman) && !d.chance(0.35)) continue;
    const age = ageIn(mother, year);
    if (age > 44) continue;
    const mine = living(h).filter((c) => isParent(h, p, c)).length;
    const fertile = age < 30 ? 1 : age < 36 ? 0.8 : age < 41 ? 0.45 : 0.12;
    const wanted = byYear(year, [[1682, 0.36], [1850, 0.32], [1900, 0.25], [1935, 0.16], [1957, 0.22], [1980, 0.16], [2050, 0.14]]);
    const support = 1 + pull('family-support', h.districtId, year, turn.city) / 400;
    if (mine >= 4 || !d.chance(1 - (1 - wanted * fertile * support * (mine === 0 ? 1.4 : mine >= 3 ? 0.6 : 1)) ** years)) continue;
    // The recorded parent is the one with roots in the family, so stories pass down the right line.
    const rooted = p.parentId || p.head ? p : spouse;
    const child = newPerson(h, arrival, year - d.int(0, Math.max(0, years - 1)), d.chance(0.49), true, d, year, { parentId: rooted.id, work: 'small child' });
    h.people.push(child);
    happened.push({ kind: 'born', who: d.chance(0.5) ? [p, spouse] : [spouse, p], weight: mine === 0 ? 0.4 : 0.12, slots: { child: firstName(child) } });
  }
}

/** When the old people are alone in the house, a grown child who had gone away comes back to it. */
function comeHome(h: Household, turn: Turn, arrival: Arrival, happened: Happening[]): void {
  const { city: { year }, years, d } = turn;
  const head = headOf(h);
  if (h.bound === 'indentured' || living(h).some((p) => p.id !== head.id && p.id !== head.spouseId)) return;
  const mother = head.woman ? head : living(h).find((p) => p.id === head.spouseId) ?? head;
  if (ageIn(mother, year) < 46 || !d.chance(1 - 0.65 ** years)) return;
  const age = clamp(ageIn(mother, year) - d.int(21, 33), 18, 44);
  const child = newPerson(h, arrival, year - age, d.chance(0.45), year - age > h.arrived, d, year, { parentId: head.id });
  h.people.push(child);
  happened.push({ kind: 'cameHome', who: d.chance(0.6) ? [child] : [head], weight: 0.4, slots: { name: firstName(child) } });
}

/** Grown children with no part in the house go out into the world, and out of this record. */
function leaveHome(h: Household, turn: Turn): void {
  const { city: { year }, years, d } = turn;
  const head = headOf(h);
  const grown = living(h).filter((p) => p.parentId && p.id !== head.id && ageIn(p, year) >= 19 && !p.spouseId);
  const heirs = living(h).filter((p) => isParent(h, head, p)).length;
  let staying = heirs;
  for (const p of grown.sort((a, b) => b.born - a.born)) {
    const child = isParent(h, head, p);
    // Whoever was given the story of how they came is the one who stays.
    if (child && (staying <= 1 || p.memories.some((m) => isBeginning(m, h)))) continue;
    if (ageIn(p, year) < 26 && !d.chance(1 - 0.8 ** years)) continue;
    h.people = h.people.filter((x) => x.id !== p.id);
    if (child) staying -= 1;
  }
}

function working(h: Household, at: Circumstances, turn: Turn, happened: Happening[]): void {
  const { city, years, d } = turn;
  const { year } = city;
  for (const p of living(h)) {
    const old = p.work;
    const age = ageIn(p, year);
    p.work = occupation(h, p, at, city, d);
    const paid = (w: string) => w !== '' && !/^(small child|enslaved|at school|helps|works for|keeps|no longer)/.test(w);
    if (paid(old) && p.work !== old && p.work !== RETIRED && p.work !== laterName(old) && !old.startsWith('learning')) happened.push({ kind: 'jobGone', who: [p], weight: 0.6, slots: { work: old.replace(/^enslaved /, '') } });
    if (!paid(old) && paid(p.work) && age < 24 && old !== '') happened.push({ kind: 'hired', who: [p], weight: 0.12 });
    const pensioned = year >= 1937 ? 62 : 70;
    if (age >= pensioned && paid(p.work) && d.chance(1 - 0.78 ** years)) p.work = RETIRED;
    if (p.woman && p.spouseId && paid(p.work) && year < 1950 && !h.bound && at.cohort.wages > 48 && d.chance(0.35)) p.work = KEEPS_HOUSE;
  }
}

function home(h: Household, at: Circumstances, turn: Turn, happened: Happening[]): void {
  if (h.bound) return;
  const { city, years, d } = turn;
  const { cohort } = at;
  const own = pull('home-ownership', h.districtId, city.year, city);
  const adults = living(h).filter((p) => ageIn(p, city.year) >= 18);
  if (!h.ownsHome) {
    const spare = clamp((cohort.wages - cohort.rentBurden * 0.5 - 18) / 100, 0, 0.6);
    const door = clamp(1 - cohort.statusExclusion / 85, 0.12, 1);
    const yearly = clamp(0.055 * spare * door * (at.ownership / 45) * (1 + own / 60) + Math.max(0, own) / 4000, 0, 0.15);
    if (city.year - h.arrived >= 3 && d.chance(1 - (1 - yearly) ** years)) {
      happened.push({ kind: 'bought', who: adults, weight: 0.95 });
      h.ownsHome = true;
      h.boughtIn = city.year;
    }
    return;
  }
  if (h.boughtIn !== undefined && city.year - h.boughtIn < 9) return;
  const strain = Math.max(0, cohort.rentBurden - 48) / 3000 + Math.max(0, 40 - cohort.wages) / 4000;
  const slump = city.year >= 1930 && city.year <= 1935 ? 0.02 : 0;
  const yearly = clamp(0.0015 + strain + slump + Math.max(0, -own) / 900 + Math.max(0, -pull('tenant-security', h.districtId, city.year, city)) / 6000, 0, 0.2);
  if (d.chance(1 - (1 - yearly) ** years)) {
    h.ownsHome = false;
    happened.push({ kind: 'lostHome', who: living(h).filter((p) => ageIn(p, city.year) >= 6), weight: 0.95 });
  }
}

function freedom(h: Household, turn: Turn, happened: Happening[]): void {
  if (!h.bound) return;
  const { city, years, d } = turn;
  const { year } = city;
  const adults = living(h).filter((p) => ageIn(p, year) >= 21);
  const law = pull('freedom-from-bondage', h.districtId, year, city);
  if (h.bound === 'indentured') {
    if (year - h.arrived >= 5 || law > 40) {
      happened.push({ kind: 'served', who: adults, weight: 0.8 });
      h.bound = undefined;
    }
    return;
  }
  // Gradual abolition in Pennsylvania from 1780, its end in 1847, and the Thirteenth Amendment in 1865.
  let yearly = year < 1780 ? 0.004 : year < 1800 ? 0.07 : 0.16;
  if (law > 20) yearly = Math.max(yearly, law / 110);
  if (law < -20) yearly *= 0.12;
  if (year >= 1865 || (year >= 1847 && law > -20) || d.chance(1 - (1 - Math.min(1, yearly)) ** years)) {
    happened.push({ kind: 'freed', who: adults, weight: 1 });
    h.bound = undefined;
    h.freed = year;
    for (const p of living(h)) p.work = p.work.replace(/^enslaved child$/, '').replace(/^enslaved /, '');
    return;
  }
  const children = living(h).filter((p) => p.parentId && ageIn(p, year) >= 8 && ageIn(p, year) < 25 && !p.spouseId && !p.head);
  if (children.length > 1 && d.chance(1 - (1 - 0.014 * (law < -20 ? 2 : 1)) ** years)) {
    const gone = d.pick(children.filter((p) => !p.memories.some((m) => isBeginning(m, h))).concat(children.slice(-1)));
    h.people = h.people.filter((p) => p.id !== gone.id);
    happened.push({ kind: 'sold', who: adults, weight: 1, slots: { name: firstName(gone) } });
  }
}

const WARS: [from: number, to: number, rate: number][] = [
  [1755, 1763, 0.02], [1776, 1783, 0.05], [1862, 1865, 0.12], [1917, 1918, 0.2], [1941, 1945, 0.25], [1950, 1953, 0.08], [1964, 1973, 0.07],
];

/** The rest of a life: marches, ballots, arrests, bad chests and good years. */
function publicLife(h: Household, at: Circumstances, turn: Turn, happened: Happening[]): void {
  if (h.bound) return;
  const { before, city, d } = turn;
  const { year } = city;
  const { cohort, arrival } = at;
  const people = living(h).filter((p) => ageIn(p, year) >= 6);
  const adults = people.filter((p) => ageIn(p, year) >= 17);
  const young = adults.filter((p) => ageIn(p, year) < 32);
  const add = (kind: LifeKind, who: Person[], chance: number, weight: number) => {
    if (who.length && d.chance(chance)) happened.push({ kind, who, weight });
  };
  const newVoters = adults.filter((p) => {
    if (!mayVote(h, p, at, city)) return false;
    const was = p.born <= before.year ? mayVote(h, p, at, before) : false;
    return !was;
  });
  add('firstVote', newVoters, 0.5, 0.5);
  const men = young.filter((p) => !p.woman && ageIn(p, year) >= 18 && ageIn(p, year) < 27);
  const war = WARS.find(([from, to]) => year >= from && year <= to);
  const call = pull('defense', h.districtId, year, city);
  if (war) add('drafted', men, clamp(war[2] * 2 + call / 200, 0, 0.8), 0.8);
  const hands = h.standing === 'wage-laborer' || h.standing === 'precarious-poor';
  const unions = pull('unions', h.districtId, year, city);
  if (hands && year >= 1790 && cohort.wages < 62) add('strike', adults, (year >= 1827 && year < 1985 ? 0.05 : 0.015) * (1 + unions / 120), 0.6);
  if (arrival.barred && year >= 1838) add('march', people, (year >= 1955 && year < 1972 ? 0.2 : 0.02) * (1 + cohort.statusExclusion / 90), 0.6);
  else add('march', people, year >= 1965 && year < 1973 ? 0.06 : 0.008, 0.4);
  const watch = (at.district.policingMode === 'disciplinary' ? 1.8 : 1) * (1 + pull('patrols', h.districtId, year, city) / 90);
  add('arrested', young, clamp((hands ? 0.014 : 0.004) * watch * (1 + (arrival.barred ? cohort.statusExclusion / 25 : 0)), 0, 0.3), 0.6);
  add('sick', adults, clamp((76 - at.health) / 330, 0.03, 0.2), 0.35);
  if (!h.ownsHome && cohort.rentBurden > 42) add('crowded', people, clamp((cohort.rentBurden - 36) / 180, 0, 0.3), 0.3);
  if (cohort.flourishing.overall > 48) add('plenty', people, clamp((cohort.flourishing.overall - 40) / 150, 0, 0.25), 0.3);
  if (arrival.barred || cohort.statusExclusion > 45) add('shutOut', people, clamp(cohort.statusExclusion / 330, 0, 0.3), 0.35);
  const history: [LifeKind, number, number, DistrictId[]?][] = [
    ['fever1793', 1793, 1794], ['riot1844', 1844, 1845, ['kensington', 'southwark', 'northern-liberties', 'moyamensing']], ['flu1918', 1918, 1919],
    ['crash1930', 1930, 1935], ['bomb1985', 1985, 1986, ['west-philly']], ['covid2020', 2020, 2021], ['heat', 2028, 2050],
  ];
  for (const [kind, from, to, where] of history) {
    if (year >= from && year <= to && (!where || where.includes(h.districtId))) add(kind, people, kind === 'heat' ? 0.07 : 0.4, 0.8);
  }
}

/** Drops people the family no longer needs to remember, and any link that pointed to them. */
function prune(h: Household, year: number): void {
  const dead = h.people
    .filter((p) => p.died !== undefined)
    .sort((a, b) => b.died! - a.died!)
    .filter((p, i) => {
      const parentHere = living(h).some((x) => isParent(h, p, x));
      const long = ageIn(p, p.died!) >= 16 && parentHere ? 24 : 5;
      return i < 2 && year - p.died! <= long;
    });
  const keepIds = new Set([...living(h), ...dead].map((p) => p.id));
  h.people = h.people.filter((p) => keepIds.has(p.id)).map((p) => {
    const next = { ...p };
    if (!next.parentId || !keepIds.has(next.parentId)) delete next.parentId;
    if (!next.spouseId || !keepIds.has(next.spouseId)) delete next.spouseId;
    if (!next.head) delete next.head;
    if (next.died !== undefined) next.memories = next.memories.slice(-1);
    return next;
  });
}

/** Lives one turn. Returns why the line ended, if it did. */
export function live(h: Household, turn: Turn): string | undefined {
  const { before, city, years, told, quoted, d } = turn;
  const at = circumstances(h, city);
  h.cohortId = at.cohort.id;
  // A family may rise or slip one rung toward its Cohort's class; it does not jump.
  const want = CLASS_ORDER.indexOf(at.cohort.socialClass);
  const have = CLASS_ORDER.indexOf(h.standing ?? at.cohort.socialClass);
  if (!h.bound && want !== have && d.chance(1 - 0.94 ** years)) h.standing = CLASS_ORDER[have + Math.sign(want - have)];
  h.standing ??= at.cohort.socialClass;

  const happened: Happening[] = [];
  deaths(h, at, turn, happened);
  if (!succeed(h, turn, at.arrival)) return d.pick(LAST_OF_THEM);
  const bound = h.bound;
  freedom(h, turn, happened);
  if (bound && !h.bound) at.justFreed = bound;
  marriages(h, turn, at.arrival, happened);
  births(h, turn, at.arrival, happened);
  leaveHome(h, turn);
  comeHome(h, turn, at.arrival, happened);
  working(h, at, turn, happened);
  home(h, at, turn, happened);
  publicLife(h, at, turn, happened);

  // One happening a turn is enough to remember, and most turns leave nothing behind.
  // A family that has said nothing for years speaks up sooner, and one that has just spoken rests.
  const latest = Math.max(h.arrived, ...h.people.flatMap((p) => p.memories.filter((m) => !m.by).map((m) => m.year)));
  const quiet = city.year - latest;
  let open = happened;
  while (open.length) {
    const event = d.weighted(open, (x) => x.weight ** 2)!;
    if (d.chance(event.weight * (quiet > 14 ? 3 : quiet <= 4 && event.weight < 0.8 ? 0.6 : 1))
      && rememberLife(h, event.kind, event.who, at, city, told, d, event.slots)) break;
    if (quiet <= 14) break;
    open = open.filter((x) => x !== event);
  }
  rememberIncidents(h, before, city, at, told, d);
  rememberLaws(h, before, city, at, quoted, told, d);
  rememberEndings(h, before, city, at, told, d);
  prune(h, city.year);
  return undefined;
}

const LAST_OF_THEM = [
  'The last of them died, and the house went to strangers.',
  'There was nobody left to leave it to. The neighbors shared out the plants.',
  'The last of them died in the winter. The people next door kept the cat.',
  'The name stops here. Somebody on the street still has their ladder.',
  'The last of them died, and a niece came for one day, with a list.',
];

const WENT_AWAY: [from: number, to: number, reason: string][] = [
  [1682, 1860, 'They sold what they could not carry and went west, where a cousin had written of good land.'],
  [1720, 1800, 'They took the wagon road to the Carolinas. The dog walked under the wagon.'],
  [1682, 1800, 'They went up the river to land of their own, with the clock wrapped in a feather bed.'],
  [1682, 1780, 'They crossed over to New Jersey, where a brother had cleared ten acres and was lonely.'],
  [1790, 1890, 'They went to Ohio. The first letter said it was flat.'],
  [1810, 1870, 'They took a canal boat west, and waved until the bend.'],
  [1850, 1900, 'They took the train to Chicago, with the good dishes on their laps.'],
  [1870, 1915, 'They went out to Kansas, and wrote home about the sky.'],
  [1900, 2050, 'There was work in another city, and they followed it.'],
  [1900, 1950, 'They went to Detroit, where a man could make five dollars a day.'],
  [1920, 2000, 'They went to California. A box of oranges came at Christmas.'],
  [1975, 2050, 'They moved south, to be warm, and to be near the grandchildren.'],
  [2000, 2050, 'They went where the job was. They kept the house keys, for no reason.'],
];
const TO_THE_SUBURBS = [
  'They bought a new house in the suburbs, with a lawn and a garage, and drove back on Sundays at first.',
  'They moved out past the city line, to a street with no corner store and a tree every forty feet.',
  'They went to Levittown. All the houses were the same, and theirs was the one with the red door.',
];
const PRICED_OUT = [
  'The rent went up once more, and they left the city.',
  'The building was sold. The new people were polite about it. They had sixty days.',
  'They did the sum every way there was to do it, and then they packed.',
];

/** Why a family might pack up this turn, if it does: out of the city, or to another District. */
export function wandering(h: Household, turn: Turn): { leave?: string; move?: boolean } {
  const { city, years, d } = turn;
  const { year } = city;
  if (h.bound) return {};
  const at = circumstances(h, city);
  const { arrival, cohort } = at;
  let yearly = 0.0015;
  let reason = d.pick(WENT_AWAY.filter(([from, to]) => Math.min(year, 2049) >= from && Math.min(year, 2049) < to))[2];
  if (year - h.arrived < 20) yearly *= 0.25;
  if (cohort.flourishing.overall < 40) yearly *= 1.8;
  const lenape = pull('lenape-rights', h.districtId, year, city);
  if (h.kind === 'shackamaxon-lenape') {
    if (year >= 1700 && year < 1770 && lenape < 20) yearly += 0.012;
    if (lenape < -20) yearly += 0.07;
    if (lenape < 20) reason = 'They walked west with the others, to the Susquehanna and then farther, because there was no ground left here that anyone would admit was theirs.';
  }
  const door = pull('newcomers', h.districtId, year, city);
  if (door < -30 && arrival.abroad && year - h.arrived < 25) {
    yearly += 0.05;
    reason = 'The law told them to go, and they went.';
  }
  const shut = pull('equal-treatment', h.districtId, year, city);
  if (shut < -30 && arrival.barred) {
    yearly += 0.012;
    reason = 'They had been told once too often which door was theirs, and they went to find another city.';
  }
  if (arrival.naming === 'freeblack' && year >= 1850 && year < 1864) {
    yearly += 0.012;
    reason = 'After the Fugitive Slave Act they did not wait for a knock. They went on to Canada.';
  }
  if (year >= 1948 && year < 1980 && !arrival.barred && h.standing !== 'precarious-poor') {
    yearly += 0.007;
    reason = d.pick(TO_THE_SUBURBS);
  }
  if (!h.ownsHome && cohort.rentBurden > 60) {
    yearly += 0.004;
    if (year >= 1950) reason = d.pick(PRICED_OUT);
  }
  if (d.chance(1 - (1 - yearly) ** years)) return { leave: reason };
  const push = (h.ownsHome ? 0.0012 : 0.004) + (!h.ownsHome && cohort.rentBurden > 50 ? (cohort.rentBurden - 50) * 0.0004 : 0);
  return { move: year - h.arrived > 6 && d.chance(1 - (1 - push) ** years) };
}

export function relocate(h: Household, to: DistrictId, turn: Turn): void {
  h.districtId = to;
  h.cohortId = '';
  const at = circumstances(h, turn.city);
  h.cohortId = at.cohort.id;
  if (h.ownsHome) h.ownsHome = turn.d.chance(0.6);
  if (turn.d.chance(0.8)) rememberLife(h, 'moved', living(h).filter((p) => ageIn(p, turn.city.year) >= 6), at, turn.city, turn.told, turn.d);
}

/** What the first of them says about arriving decides who is telling it, so the family fits the words. */
export function settle(id: string, arrival: Arrival, district: DistrictId, arrived: number, city: GameState, d: Dice, used: ReadonlySet<string>, said = ''): Household {
  const year = city.year;
  const surname = arrival.surnames.filter((s) => !used.has(s))[0] ? d.pick(arrival.surnames.filter((s) => !used.has(s))) : d.pick(arrival.surnames);
  const unheard = arrival.first.filter((words) => !alreadySaid(said, markOf(words)));
  const words = d.pick(unheard.length ? unheard : arrival.first);
  const first = words.replaceAll("'", '’');
  const has = (pattern: RegExp) => pattern.test(first);
  const h: Household = {
    id, surname, origin: arrival.from, arrived, districtId: district, cohortId: '', ownsHome: Boolean(arrival.owns), people: [],
    kind: arrival.id, standing: arrival.standing, count: 0, said: markOf(words),
  };
  if (arrival.bound && year - arrived < 5) h.bound = arrival.bound;
  if (arrival.bound === 'enslaved' && year < 1780) h.bound = 'enslaved';
  const since = Math.max(0, year - Math.max(arrived, 1682));
  const headIsWoman = has(/\bmy husband\b/i) || (!has(/\bmy wife\b/i) && d.chance(0.25));
  const head = newPerson(h, arrival, year - since - d.int(25, 36), headIsWoman, false, d, year, { head: true });
  h.people.push(head);
  const married = has(/\bmy (husband|wife)\b/i) || d.chance(0.8);
  if (married) {
    const partner = newPerson(h, arrival, head.born + d.int(-3, 4), !headIsWoman, false, d, year, { spouseId: head.id });
    head.spouseId = partner.id;
    h.people.push(partner);
  }
  const children: boolean[] = [];
  if (has(/\bmy (son|boy)\b/i)) children.push(false);
  if (has(/\bmy (girl|daughter)\b/i)) children.push(true);
  const wanted = has(/\bchildren\b/i) ? 2 : d.int(1, 2);
  while (children.length < wanted) children.push(d.chance(0.5));
  for (const woman of children) {
    const born = Math.min(year, head.born + d.int(20, 24) + h.people.length);
    const child = newPerson(h, arrival, born, woman, born > arrived, d, year, { parentId: head.id });
    h.people.push(child);
  }
  const at = circumstances(h, city);
  h.cohortId = at.cohort.id;
  if (since > 6 && !h.ownsHome && !h.bound) h.ownsHome = d.chance(at.ownership / 170);
  for (const p of h.people) p.work = occupation(h, p, at, city, d);
  const trade = arrival.trade && d.pick(arrival.trade.split('|'));
  if (trade && tradeAlive(trade, year)) head.work = h.bound === 'enslaved' ? `enslaved ${trade}` : trade;
  head.memories = [{ year: Math.max(arrived, head.born + 18), text: first, feeling: arrival.feeling ?? 'hopeful' }];
  if (arrived > year) head.memories = [];
  return h;
}

