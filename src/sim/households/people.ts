import type { Cohort, District, GameState } from '../types';
import type { Arrival } from './arrivals';
import { arrivalById } from './arrivals';
import { pull } from './feltLaws';
import type { Kin, Speaker, Tag } from './lines';
import { ageIn } from './lines';
import { BLACK_NAMING } from './names';
import { tradeKind } from './trades';
import type { Household, Person } from './types';

const ENGLISH_SPEAKING = new Set(['english', 'quaker', 'ulster', 'irish', 'american', 'blackamerican', 'freeblack', 'westindian', 'liberian', 'nigerian', 'enslaved', 'lenape']);

/** Well paid, but nobody's employer: lines about owning the place are not theirs. */
const PROFESSIONS = new Set(['physician', 'doctor', 'attorney', 'accountant', 'professor', 'lab researcher', 'software developer', 'city planner', 'land surveyor']);

export const living = (h: Household) => h.people.filter((p) => p.died === undefined);
export const headOf = (h: Household) => h.people.find((p) => p.head && p.died === undefined) ?? living(h)[0];

/** How things stand for a family: its Cohort's fortunes and its District's civic conditions. */
export interface Circumstances {
  cohort: Cohort;
  district: District;
  arrival: Arrival;
  safety: number;
  sanitation: number;
  learning: number;
  ownership: number;
  health: number;
  /** Bondage that ended this very turn, so the one who walked out can still speak of it. */
  justFreed?: Household['bound'];
}

const wordsOf = (s: string) => s.toLowerCase().split(/[^a-z]+/).filter((w) => w.length > 3);

/** The Cohort a family belongs to: the one it had, or the nearest in class and origin once an Era renames them. */
export function cohortFor(h: Household, city: GameState): Cohort {
  const district = city.districts[h.districtId];
  const own = district.cohorts.find((c) => c.id === h.cohortId);
  if (own) return own;
  const origin = new Set(wordsOf(`${h.origin} ${h.kind ?? ''} ${BLACK_NAMING.has(arrivalById(h.kind)?.naming ?? 'american') ? 'african american black' : ''}`));
  const score = (c: Cohort) =>
    (c.socialClass === h.standing ? 3 : 0) +
    wordsOf(c.origin).filter((w) => origin.has(w)).length * 2 +
    c.population / 10000;
  return [...district.cohorts].sort((a, b) => score(b) - score(a))[0];
}

/** Older saves have no `civics`; the same things are read from what they do have. */
export function circumstances(h: Household, city: GameState): Circumstances {
  const district = city.districts[h.districtId];
  const cohort = cohortFor(h, city);
  const arrival = arrivalById(h.kind)!;
  const civics = district.civics;
  const schools = district.institutions.some((i) => i.kind === 'school') ? 12 : 0;
  const byYear = Math.max(12, Math.min(92, (city.year - 1700) * 0.32));
  return {
    cohort,
    district,
    arrival,
    safety: civics?.safety ?? 100 - district.anomie,
    sanitation: civics?.sanitation ?? district.housingQuality * 0.8,
    learning: civics?.learning ?? Math.min(100, byYear + schools),
    ownership: civics?.ownership ?? (city.year < 1800 ? 45 : city.year < 1920 ? 28 : 52),
    health: cohort.flourishing.bodilyHealth,
  };
}

/** Whether one adult may vote. `franchise` is a share of all adults, so men alone make 50. */
export function mayVote(h: Household, p: Person, at: Circumstances, city: GameState): boolean {
  const { year } = city;
  if (ageIn(p, year) < (year >= 1971 ? 18 : 21) || h.bound === 'enslaved') return false;
  const barred = Boolean(at.arrival.barred);
  const property = h.ownsHome ? 0 : h.standing === 'artisan-yeoman' ? 10 : h.standing === 'wage-laborer' ? 22 : 30;
  const newcomer = at.arrival.abroad && year - h.arrived < 5;
  const share = at.cohort.franchise;
  if (share !== undefined) {
    if (newcomer && share < 95) return false;
    const rank = 8 + property + (barred && year < 1870 ? 10 : 0);
    return share >= (p.woman ? 52 + rank / 2 : rank);
  }
  if (newcomer) return false;
  if (p.woman && year < 1920) return false;
  if (pull('voting', h.districtId, year, city) < -45 && (barred || property > 15)) return false;
  if (barred && year >= 1838 && year < 1870) return false;
  if (h.kind === 'shackamaxon-lenape' && year < 1924) return false;
  return year >= 1790 || property <= 10;
}

export function tagsOf(h: Household, p: Person, at: Circumstances, city: GameState): Set<Tag> {
  const { year } = city;
  const age = ageIn(p, year);
  const tags = new Set<Tag>();
  const add = (tag: Tag, when: unknown) => { if (when) tags.add(tag); };
  const { arrival, cohort } = at;
  add('c', age < 14);
  add('big', age >= 9);
  add('small', age < 9);
  add('y', age >= 14 && age < 30);
  add('a', age >= 18 && age < 65);
  add('o', age >= 60);
  add('w', p.woman);
  add('m', !p.woman);
  add('barred', arrival.barred);
  add('out', arrival.barred ? cohort.statusExclusion >= 25 : cohort.statusExclusion >= 45);
  add('black', BLACK_NAMING.has(arrival.naming));
  add('irish', arrival.naming === 'irish');
  add('lenape', arrival.naming === 'lenape' || h.kind === 'lenape-return');
  add('parent', h.people.some((k) => k.died === undefined && isParent(h, p, k) && ageIn(k, year) < 19));
  const spouse = h.people.find((x) => x.id === p.spouseId && x.died === undefined);
  const parents = living(h).filter((x) => isParent(h, x, p));
  add('mum', parents.some((x) => x.woman));
  add('dad', parents.some((x) => !x.woman));
  add('dadvotes', parents.some((x) => !x.woman && mayVote(h, x, at, city)));
  add('single', !spouse);
  add('pair', spouse && Boolean(spouse.woman) === Boolean(p.woman));
  if (h.bound === 'enslaved') {
    tags.add('slave');
    add('faith', arrival.minorityFaith);
    add('novote', age >= 21);
    return tags;
  }
  add('slave', at.justFreed === 'enslaved');
  add('bound', h.bound === 'indentured' || at.justFreed === 'indentured');
  add('newc', arrival.abroad && year - h.arrived < 22);
  add('tongue', arrival.abroad && year - h.arrived < 30 && !ENGLISH_SPEAKING.has(arrival.naming) && p.born < h.arrived);
  add('faith', arrival.minorityFaith);
  if (h.bound) {
    tags.add('poor');
    return tags;
  }
  add('renter', !h.ownsHome);
  add('owner', h.ownsHome);
  add('boss', h.standing === 'proprietor-merchant' && age >= 25 && !PROFESSIONS.has(p.work));
  add('artisan', h.standing === 'artisan-yeoman');
  add('hand', h.standing === 'wage-laborer' || h.standing === 'precarious-poor');
  add('poor', h.standing === 'precarious-poor' || cohort.wages < 40);
  const kind = tradeKind(p.work);
  if (kind) tags.add(kind);
  if (age >= 21) tags.add(mayVote(h, p, at, city) ? 'votes' : 'novote');
  return tags;
}

/** A child belongs to its recorded parent and to that parent's husband or wife. */
export function isParent(h: Household, parent: Person, child: Person): boolean {
  if (!child.parentId) return false;
  if (child.parentId === parent.id) return true;
  return h.people.find((p) => p.id === child.parentId)?.spouseId === parent.id;
}

export function kinOf(h: Household, p: Person): Kin {
  const alive = living(h);
  const parents = alive.filter((x) => isParent(h, x, p));
  const grand = alive.filter((x) => h.people.some((mid) => isParent(h, mid, p) && isParent(h, x, mid)));
  const children = alive.filter((x) => isParent(h, p, x));
  const siblings = p.parentId ? alive.filter((x) => x.id !== p.id && x.parentId === p.parentId) : [];
  const spouse = alive.find((x) => x.id === p.spouseId);
  return {
    mother: parents.find((x) => x.woman),
    father: parents.find((x) => !x.woman),
    wife: spouse?.woman ? spouse : undefined,
    husband: spouse && !spouse.woman ? spouse : undefined,
    brother: siblings.find((x) => !x.woman),
    sister: siblings.find((x) => x.woman),
    son: children.find((x) => !x.woman),
    daughter: children.find((x) => x.woman),
    grandmother: grand.find((x) => x.woman),
    grandfather: grand.find((x) => !x.woman),
  };
}

export function speaker(h: Household, p: Person, at: Circumstances, city: GameState, slots?: Record<string, string>): Speaker {
  return { person: p, year: city.year, district: h.districtId, tags: tagsOf(h, p, at, city), kin: kinOf(h, p), slots };
}
