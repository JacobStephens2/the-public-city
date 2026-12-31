import { clamp } from '../rng';
import type { Cohort, District, DistrictId, GameState } from '../types';
import type { LawGroup, LawPlace } from './types';

/** Who feels one effect of a rule. `shutOut` follows how a Cohort is treated, never who its people are. */
export type Target =
  | 'all' | 'rich' | 'artisans' | 'working' | 'poor' | 'tenants' | 'shutOut' | 'insiders'
  | 'newcomers' | 'faiths' | 'lenape';

const RIVER: DistrictId[] = ['manayunk', 'kensington', 'northern-liberties', 'southwark', 'old-city', 'frankford'];

/** Reads a value off a list of [year, value] points, in straight lines between them. */
export function byYear(points: readonly (readonly [number, number])[], year: number): number {
  if (year <= points[0][0]) return points[0][1];
  for (let i = 1; i < points.length; i++) {
    const [y1, v1] = points[i];
    const [y0, v0] = points[i - 1];
    if (year <= y1) return v0 + ((v1 - v0) * (year - y0)) / (y1 - y0);
  }
  return points[points.length - 1][1];
}

const TENANT = { 'proprietor-merchant': 0.1, 'artisan-yeoman': 0.55, 'wage-laborer': 1, 'precarious-poor': 1 };
const WORKING = { 'proprietor-merchant': 0, 'artisan-yeoman': 0.4, 'wage-laborer': 1, 'precarious-poor': 1 };
const POOR = { 'proprietor-merchant': 0, 'artisan-yeoman': 0.1, 'wage-laborer': 0.55, 'precarious-poor': 1 };

// Recent arrivals in each Era, by the Cohort's own description of where it came from.
const ARRIVALS = [
  /palatine|irish|newcomer/i,
  /irish|italian|italy|polish|eastern europe|jewish|virginia|georgia/i,
  /southern african|italian|polish|eastern europe|puerto/i,
  /newcomer|immigrant|asia|latin|mexic|puerto/i,
];
const OLD_FAITHS = /quaker|anglican|episcopal|mainline|presbyterian|^protestant|mixed$|^pluralist|reform civic/i;

export const isLenape = (c: Cohort): boolean => c.origin.includes('Lenape');
/** Descriptions never change, so each is read once. */
function remembered(test: (text: string, era: number) => boolean): (text: string, era: number) => boolean {
  const known = [1, 2, 3, 4, 5].map(() => new Map<string, boolean>());
  return (text, era) => {
    const now = known[clamp(era, 1, 4)];
    let answer = now.get(text);
    if (answer === undefined) now.set(text, (answer = test(text, clamp(era, 1, 4))));
    return answer;
  };
}
const cameLately = remembered((origin, era) => ARRIVALS[era - 1].test(origin));
const saysLately = remembered((label) => /migrant|newcomer|arrivals|immigrant/i.test(label));
const oldFaith = remembered((faith) => OLD_FAITHS.test(faith));
const isArrival = (c: Cohort, era: number): boolean => saysLately(c.label, 1) || cameLately(c.origin, era);

export function targetShare(c: Cohort, target: Target | undefined, era: number, harms = false): number {
  // A rule that shuts people out finds someone even in a fair city: those with least standing.
  const shutOut = Math.max(clamp((c.statusExclusion - 18) / 26, 0, 1), harms ? POOR[c.socialClass] * 0.35 : 0);
  switch (target) {
    case undefined:
    case 'all': return 1;
    case 'rich': return c.socialClass === 'proprietor-merchant' ? 1 : c.socialClass === 'artisan-yeoman' ? 0.2 : 0;
    case 'artisans': return c.socialClass === 'artisan-yeoman' ? 1 : 0;
    case 'working': return WORKING[c.socialClass];
    case 'poor': return POOR[c.socialClass];
    case 'tenants': return TENANT[c.socialClass];
    case 'shutOut': return shutOut;
    case 'insiders': return c.socialClass === 'precarious-poor' ? 0 : 1 - shutOut;
    case 'newcomers': return isArrival(c, era) ? 1 : 0.1;
    case 'faiths': return isLenape(c) || !oldFaith(c.religionWorldview, 1) ? 1 : 0.1;
    case 'lenape': return isLenape(c) ? 1 : 0;
  }
}

function groupShare(c: Cohort, group: LawGroup, era: number, year: number): number {
  switch (group) {
    case 'landlords': return targetShare(c, 'rich', era);
    case 'merchants': return targetShare(c, 'rich', era);
    case 'artisans': return targetShare(c, 'artisans', era);
    case 'laborers': return targetShare(c, 'working', era);
    case 'poor': return targetShare(c, 'poor', era);
    case 'excluded': return targetShare(c, 'shutOut', era, true);
    case 'newcomers': return targetShare(c, 'newcomers', era);
    case 'faith-minorities': return targetShare(c, 'faiths', era);
    case 'lenape': return targetShare(c, 'lenape', era);
    case 'enslaved': return year < 1866 ? targetShare(c, 'shutOut', era) : 0.1 * targetShare(c, 'shutOut', era);
    case 'women': return 0.5;
    case 'children': return 0.35;
    case 'elders': return 0.15;
  }
}

/** How much of a Cohort a clause names. Naming nobody means everybody. */
export function clauseShare(c: Cohort, who: readonly LawGroup[] | undefined, era: number, year: number): number {
  if (!who?.length) return 1;
  return Math.max(...who.map((g) => groupShare(c, g, era, year)));
}

export function placeDistricts(state: GameState, where: LawPlace | undefined): Set<DistrictId> {
  const all = Object.values(state.districts);
  const ids = (list: District[]) => new Set(list.map((d) => d.id));
  if (!where) return ids(all);
  if (Array.isArray(where)) return new Set(where);
  if (where === 'core') return ids(all.filter((d) => d.distanceFromCore <= 1));
  if (where === 'outer') return ids(all.filter((d) => d.distanceFromCore >= 2));
  if (where === 'river') return new Set(RIVER);
  const pay = (d: District) => {
    const people = d.cohorts.reduce((s, c) => s + c.population, 0) || 1;
    return d.cohorts.reduce((s, c) => s + (c.wages - c.rentBurden * 0.5) * c.population, 0) / people;
  };
  return ids([...all].sort((a, b) => pay(a) - pay(b)).slice(0, 4));
}
