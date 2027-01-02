import { clamp } from '../rng';
import type { DistrictId, EraId, GameState, HistoricalCurrent } from '../types';

/*
 * How many people live here?
 *
 * The simulation counts in households' weight, not heads: 3,330 in 1682, about
 * 30,000 at the peak. A real city grew more than four hundredfold in that time,
 * so what the player reads is residents:
 *
 *   residents = 2,500 x (city count / 3,330) cubed
 *
 * The city total goes through that rule once; a District or Cohort is shown its
 * share of it, so the parts always add up. Every screen that prints a number of
 * people should call `residents`.
 */
const OPENING_COUNT = 3330;
const OPENING_RESIDENTS = 2500;

/** Starting counts in the Era tables are written for a city of this many. */
const TABLE_COUNT: Record<EraId, number> = { era1: 3330, era2: 5610, era3: 5510, era4: 5800 };
/**
 * The shape an ordinary campaign follows: residents within Philadelphia's present
 * bounds. Checked against census totals for 1790, 1850, 1860, 1900, 1950 to 1980
 * and 1990 to 2020; the years between, before and after are rough guesses. It
 * steers growth and is never shown to the player as history.
 */
export const CENSUS: [year: number, people: number][] = [
  [1682, 2500], [1700, 5000], [1750, 21_000], [1790, 54_000], [1820, 137_000],
  [1850, 409_000], [1860, 566_000], [1880, 847_000], [1900, 1_294_000], [1920, 1_824_000],
  [1950, 2_072_000], [1960, 2_003_000], [1970, 1_949_000], [1980, 1_688_000],
  [1990, 1_586_000], [2000, 1_518_000], [2010, 1_526_000], [2020, 1_604_000], [2050, 1_700_000],
];

const CENSUS_COUNTS = CENSUS.map(([y, n]): [number, number] => [y, OPENING_COUNT * Math.cbrt(n / OPENING_RESIDENTS)]);
const OPENING_YEAR: Record<EraId, number> = { era1: 1682, era2: 1854, era3: 1920, era4: 1980 };


/** Multiplies the people, homes and jobs in an Era's starting table. */
export function openingScale(eraId: EraId): number {
  return usualCount(OPENING_YEAR[eraId]) / TABLE_COUNT[eraId];
}

/** The city's count in this year if it had grown just as the real one did. */
export function usualCount(year: number): number {
  return alongYears(CENSUS_COUNTS, year);
}

export function cityCount(state: Pick<GameState, 'districts'>): number {
  return Object.values(state.districts).reduce(
    (sum, d) => sum + d.cohorts.reduce((s, c) => s + c.population, 0),
    0,
  );
}

/** Residents in the whole city, or in the part of it whose count is given. Unrounded. */
export function residents(state: GameState, count = cityCount(state)): number {
  const city = cityCount(state) || 1;
  // Older saves of Eras 2 to 4 hold unscaled counts until the player next acts.
  const scale = state.campaign ? 1 : openingScale(state.eraId ?? 'era1');
  const total = OPENING_RESIDENTS * ((city * scale) / OPENING_COUNT) ** 3;
  return (total * count) / city;
}

/** Residents of this city at another moment, when its whole count is `cityTotal`. For forecasts. */
export function residentsAt(state: GameState, cityTotal: number): number {
  const scale = state.campaign ? 1 : openingScale(state.eraId ?? 'era1');
  return OPENING_RESIDENTS * ((cityTotal * scale) / OPENING_COUNT) ** 3;
}

/** Residents as a player reads them: 4,870 or 1.61 million. */
export function residentsLabel(state: GameState, count?: number): string {
  return peopleLabel(residents(state, count));
}

/** Any number of residents, rounded the way every screen rounds it. */
export function peopleLabel(n: number): string {
  if (n >= 999_500) return `${(n / 1_000_000).toFixed(2)} million`;
  const step = n >= 10_000 ? 100 : n >= 1_000 ? 10 : 1;
  return (Math.round(n / step) * step).toLocaleString('en-US');
}

export function alongYears(table: [number, number][], year: number): number {
  if (year <= table[0][0]) return table[0][1];
  for (let i = 1; i < table.length; i++) {
    const [y1, v1] = table[i];
    const [y0, v0] = table[i - 1];
    if (year <= y1) return v0 + ((v1 - v0) * (year - y0)) / (y1 - y0);
  }
  return table[table.length - 1][1];
}

/** How a District's own homes, work and daily life draw people in or push them out, per turn. */
export function districtPull(state: GameState, id: DistrictId): number {
  const d = state.districts[id];
  const count = d.cohorts.reduce((s, c) => s + c.population, 0);
  if (!count) return 0;
  const life = d.cohorts.reduce((s, c) => s + c.flourishing.overall * c.population, 0) / count;
  const room = clamp(1 - count / Math.max(100, d.housingCapacity), -0.3, 0.1);
  const work = clamp(d.jobs / count - 1, -0.4, 0.4);
  return (room - 0.04) * 0.04 + (work - 0.05) * 0.015 + clamp((life - 62) / 100, -0.25, 0.25) * 0.04;
}

/** Other mill cities, then the suburbs, bid for the same families. Share of the city lost a turn. */
const RIVALS: [number, number][] = [[1682, 0], [1800, 0], [1850, 0.003], [1900, 0.005], [1980, 0.0065], [2050, 0.005]];

/**
 * The wider world's pull a turn. It follows what really happened to Philadelphia:
 * ships and mills brought people, highways and closed mills took them away. A city
 * already far larger than its trade can feed draws fewer newcomers, a small one more.
 * Everything else, `districtPull`, is the Steward's doing.
 */
export function worldPull(year: number, count: number): number {
  const usual = usualCount(year);
  return Math.log(usualCount(year + 2) / usual) - Math.log(count / usual) * 0.09 - alongYears(RIVALS, year);
}

/** People and jobs for one turn. Mutates the turn's own copy of the Districts. */
export function growCity(
  state: GameState,
  currents: HistoricalCurrent[],
  coreGrowthIds: DistrictId[],
): void {
  const tide = worldPull(state.year - 2, cityCount(state));
  // Era 1's industrial pulses were written on a scale about twelve times larger.
  const pulse =
    currents.reduce((s, c) => s + c.industrialPulse, 0) *
    (state.eraId === 'era1' ? 0.006 : 0.1);
  const migration = currents.reduce((s, c) => s + c.migrationPulse, 0);
  for (const d of Object.values(state.districts)) {
    if (!d.settled && d.distanceFromCore > 2.2) continue;
    const before = d.cohorts.reduce((s, c) => s + c.population, 0);
    if (!before) continue;
    const pull = coreGrowthIds.includes(d.id) ? migration * 0.04 : migration * -0.04;
    const rate = clamp(tide + pull + districtPull(state, d.id), -0.06, 0.07);
    let after = 0;
    for (const c of d.cohorts) {
      // New arrivals join the people who most recently came; families grow everywhere.
      const newcomer = c.id.includes('-new-') ? 0.015 : 0;
      c.population = Math.max(25, Math.round(c.population * (1 + rate + newcomer)));
      after += c.population;
    }
    // Private builders follow the crowd, slowly and wherever it is.
    const short = after * 1.02 - d.housingCapacity;
    if (short > 0) d.housingCapacity += Math.round(short * 0.1);
    d.jobs = Math.max(
      40,
      Math.round(d.jobs + after - before + d.jobs * pulse + (after - d.jobs) * 0.07),
    );
  }
}
