import type { Cohort, District, DistrictId, GameState } from '../types';
import { ensureCivics } from './civics';
import { applyCivic, applyMaterial, keepLedger, lawBudget, type Moves } from './forces';
import { asCivicEvents, liveWithLaws } from './politics';
import type { LawEvent } from './types';

/** One turn's worth of standing Laws. The engine calls each step in its own order on the draft it is building. */
export interface LawTurn {
  /** After homes, rents and pay are set. */
  material(): void;
  /** After cohesion and power are set. */
  civic(): void;
  /** Taxes and costs, to add to the year's accounts. */
  money(): number;
  /** Feeling, obedience and news, once the new conditions are known. Returns headlines, newest first. */
  news(draft: GameState): LawEvent[];
}

export function lawTurn(state: GameState, step: number): LawTurn {
  const moves: Moves = new Map();
  const spent = new Map<string, number>();
  return {
    material: () => applyMaterial(state, step, moves),
    civic: () => applyCivic(state, step, moves),
    money: () => lawBudget(state, state.laws, spent),
    news: (draft) => {
      if (!draft.laws?.length) return [];
      keepLedger(draft, moves, spent, step);
      const news = liveWithLaws(draft, step, moves, spent);
      draft.lastTurnEvents = [...draft.lastTurnEvents, ...asCivicEvents(draft, news)];
      return news;
    },
  };
}

/**
 * Hands the Laws and what they built over to the next Era's city. Edits `next`.
 * The new Era starts from its own conditions. Every standing Law then works on them as it had already been doing,
 * so a city that has been fair for a century does not wake up unfair.
 */
export function carryLaws(prev: GameState, next: GameState): void {
  if (prev.laws) next.laws = prev.laws.map((l) => ({ ...l }));
  ensureCivics(next);
  if (!next.laws?.some((l) => l.status === 'standing')) return;
  const keep = new Map((Object.keys(next.districts) as DistrictId[]).map((id) => {
    const d = next.districts[id];
    return [id, { jobs: d.jobs, homes: d.housingCapacity, people: new Map<Cohort, number>(d.cohorts.map((c) => [c, c.population])) }] as const;
  }));
  const capital = next.politicalCapital;
  const legitimacy = next.stewardLegitimacy;
  const laws = next.laws;
  const year = next.year;
  for (let passed = 2; passed <= 16; passed += 2) {
    next.year = year - 16 + passed;
    next.laws = laws.filter((l) => l.status === 'standing' && l.year < next.year);
    applyMaterial(next, 2, new Map());
    applyCivic(next, 2, new Map());
  }
  next.year = year;
  next.laws = laws;
  next.politicalCapital = capital;
  next.stewardLegitimacy = legitimacy;
  // How many people, homes and jobs there are is for the Era to say.
  for (const [id, was] of keep) {
    const d: District = next.districts[id];
    d.jobs = was.jobs;
    d.housingCapacity = was.homes;
    for (const c of d.cohorts) c.population = was.people.get(c) ?? c.population;
  }
}
