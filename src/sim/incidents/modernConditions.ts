import type { District, GameState } from '../types';
import type { IncidentChoice, IncidentEffect } from './types';

/**
 * Shared by the 1920-2050 and law-driven incidents: a short way to write a choice,
 * and the few city conditions those stories wait for.
 */
export function choice(
  label: string,
  outcome: string,
  effect: IncidentEffect,
  suggestsLaw?: string,
): IncidentChoice {
  return suggestsLaw ? { label, outcome, effect, suggestsLaw } : { label, outcome, effect };
}

type Condition = (city: GameState, district: District) => boolean;

/** Some neighbors here pay this much of their wages in rent, or more. */
export const rentAbove = (n: number): Condition => (_, d) => d.cohorts.some((c) => c.rentBurden >= n);
/** Some neighbors here are shut out this badly, or worse. */
export const shutOutAbove = (n: number): Condition => (_, d) => d.cohorts.some((c) => c.statusExclusion >= n);
export const uneaseAbove = (n: number): Condition => (_, d) => d.anomie >= n;
export const tiesAbove = (n: number): Condition => (_, d) => d.solidarity >= n;
export const homesBelow = (n: number): Condition => (_, d) => d.housingQuality <= n;
export const landAbove = (n: number): Condition => (_, d) => d.landRent >= n;
export const apartAbove = (n: number): Condition => (_, d) => d.segregationIndex >= n;
export const treasuryBelow = (n: number): Condition => (city) => city.treasury <= n;
