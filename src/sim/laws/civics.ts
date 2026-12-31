import { clamp, round1 } from '../rng';
import type { Cohort, District, DistrictCivics, GameState } from '../types';
import { byYear, isLenape } from './scope';

/**
 * Standing conditions of a District (safety, clean water and streets, schooling, ownership) and who may vote.
 * The year curves are game balance shaped by the broad history of American cities. They are not measured series.
 */
type Points = [number, number][];
const NORM: Record<keyof DistrictCivics, Points> = {
  safety: [[1682, 64], [1760, 58], [1790, 53], [1840, 43], [1870, 47], [1910, 56], [1945, 63], [1965, 53], [1990, 43], [2015, 53], [2050, 57]],
  sanitation: [[1682, 52], [1750, 45], [1793, 37], [1830, 41], [1860, 35], [1890, 37], [1915, 54], [1950, 64], [1980, 68], [2050, 76]],
  learning: [[1682, 34], [1750, 41], [1800, 45], [1840, 50], [1870, 57], [1910, 63], [1950, 70], [1980, 72], [2050, 77]],
  ownership: [[1682, 60], [1750, 46], [1800, 38], [1854, 31], [1900, 30], [1930, 46], [1960, 58], [2000, 56], [2050, 50]],
};

/** The curves are read many times a turn, always for a handful of years. */
function yearly<T>(work: (year: number) => T): (year: number) => T {
  const known = new Map<number, T>();
  return (year) => {
    let value = known.get(year);
    if (value === undefined) known.set(year, (value = work(year)));
    return value;
  };
}
const normFor = yearly((year): DistrictCivics => ({
  safety: byYear(NORM.safety, year), sanitation: byYear(NORM.sanitation, year), learning: byYear(NORM.learning, year), ownership: byYear(NORM.ownership, year),
}));

const people = (d: District) => d.cohorts.reduce((s, c) => s + c.population, 0);
const mean = (d: District, value: (c: Cohort) => number, none: number) => {
  const all = people(d);
  return all > 0 ? d.cohorts.reduce((s, c) => s + value(c) * c.population, 0) / all : none;
};

/** Where a District's conditions are heading if no Law pushes on them. */
export function usualCivics(d: District, year: number): DistrictCivics {
  const norm = normFor(year);
  const strength = (kind: string) => d.institutions.reduce((s, i) => s + (i.kind === kind ? i.strength : 0), 0);
  const shutOut = mean(d, (c) => c.statusExclusion, 25);
  const crowding = Math.max(0, people(d) / Math.max(80, d.housingCapacity) - 1);
  const standing = mean(d, (c) =>
    c.socialClass === 'proprietor-merchant' ? 20 : c.socialClass === 'artisan-yeoman' ? 8 : c.socialClass === 'wage-laborer' ? -7 : -15, 0);
  const order = d.policingMode === 'sovereign' ? 0 : 3;
  return {
    safety: clamp(norm.safety - (d.anomie - 22) * 0.35 - (shutOut - 25) * 0.12 + order, 5, 95),
    sanitation: clamp(norm.sanitation + (d.housingQuality - 58) * 0.25 + strength('public-health') * 0.06 - crowding * 30, 5, 95),
    learning: clamp(norm.learning + strength('school') * 0.07 + strength('press') * 0.03 + (mean(d, (c) => c.institutionalAccess, 58) - 58) * 0.25, 5, 95),
    ownership: clamp(norm.ownership + standing + d.distanceFromCore * 1.8 - 3 - (d.landRent - 45) * 0.12, 3, 95),
  };
}

const CLASS = { 'proprietor-merchant': 0, 'artisan-yeoman': 1, 'wage-laborer': 2, 'precarious-poor': 3 } as const;
// Grown people of each class who may vote, in 100. Half the city has no vote before women do.
const VOTERS: [number, [number, number, number, number]][] = [
  [1682, [48, 36, 14, 5]], [1775, [48, 38, 17, 7]], [1790, [49, 45, 32, 20]], [1854, [49, 48, 44, 36]],
  [1918, [49, 48, 45, 38]], [1922, [97, 95, 90, 82]], [1980, [98, 97, 94, 89]], [2050, [98, 97, 95, 91]],
];

const votersFor = yearly((year) => ({
  open: [0, 1, 2, 3].map((k) => byYear(VOTERS.map(([y, row]) => [y, row[k]] as const), year)),
  // Being shut out costs people the vote, more so in early years.
  bar: byYear([[1682, 0.9], [1865, 0.85], [1875, 0.4], [1960, 0.35], [1970, 0.15], [2050, 0.1]], year),
}));

/** Who may vote if no Law of the Steward's says otherwise. */
export function usualFranchise(c: Cohort, year: number): number {
  if (isLenape(c)) return 0;
  const { open, bar } = votersFor(year);
  return clamp(open[CLASS[c.socialClass]] * (1 - (Math.max(0, c.statusExclusion - 10) / 100) * bar), 0, 98);
}

/** Fills in conditions for new cities, new Cohorts and saves made before Laws existed. Edits the draft it is given. */
export function ensureCivics(state: Pick<GameState, 'districts' | 'year'>): void {
  for (const d of Object.values(state.districts)) {
    if (!d.civics) {
      const c = usualCivics(d, state.year);
      d.civics = { safety: round1(c.safety), sanitation: round1(c.sanitation), learning: round1(c.learning), ownership: round1(c.ownership) };
    }
    for (const c of d.cohorts) c.franchise ??= round1(usualFranchise(c, state.year));
  }
}

/** How loudly a Cohort counts when it presses its Factions, against what is usual for the year. 1 with no voting Law. */
export function votingWeight(c: Cohort, year: number): number {
  if (c.franchise === undefined) return 1;
  return (0.35 + 0.0065 * c.franchise) / (0.35 + 0.0065 * usualFranchise(c, year));
}
