import type { InstrumentId } from '../laws/types';
import type { District, DistrictId, GameState } from '../types';
import type { IncidentChoice, IncidentEffect } from './types';

/** One way to answer an incident. The last argument is a first draft of a law. */
export const choice = (
  label: string,
  outcome: string,
  effect: IncidentEffect,
  suggestsLaw?: string,
): IncidentChoice => (suggestsLaw ? { label, outcome, effect, suggestsLaw } : { label, outcome, effect });

export const people = (d: District) => d.cohorts.reduce((sum, c) => sum + c.population, 0);

/** Whether anyone in the District comes from a place matching `origin`. */
export const home = (origin: RegExp) => (_city: GameState, d: District) =>
  d.cohorts.some((c) => origin.test(c.origin));

/** The heaviest rent any Cohort in the District carries, against what it earns. */
export const rentPain = (d: District) => Math.max(0, ...d.cohorts.map((c) => c.rentBurden));

/** How hard the most shut-out Cohort is shut out. */
export const shutOut = (d: District) => Math.max(0, ...d.cohorts.map((c) => c.statusExclusion));

export const crowded = (d: District) => people(d) > d.housingCapacity * 0.9;

/** True while a law pushing this way is on the books. */
export const lawStands = (city: GameState, instrument: InstrumentId, direction: 1 | -1) =>
  (city.laws ?? []).some(
    (law) =>
      law.status === 'standing' &&
      law.reading.clauses.some((clause) => clause.instrument === instrument && Math.sign(clause.push) === direction),
  );

/** False in a city that has already ended slavery by its own law. */
export const bondage = (city: GameState) => !lawStands(city, 'freedom-from-bondage', 1);

/** The crowded river wards, where most of the early city lives. */
export const RIVER_WARDS: DistrictId[] = ['old-city', 'southwark', 'northern-liberties', 'kensington'];
/** Country villages for the first century and a half. */
export const VILLAGES: DistrictId[] = ['germantown', 'frankford', 'manayunk', 'passyunk', 'west-philly'];
