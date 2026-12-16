import type { District, GameState, Petition, PetitionMeasure } from './types';
import { getEraDef } from './eras';
import { round1 } from './rng';

const measures: PetitionMeasure[] = [
  'bodilyHealth',
  'civicVoice',
  'socialBelonging',
];
export const sealGoal = 8;
export const stretchGrant = 32;
export const brokenPromiseCost = 5;

// Judge the least-served resident Cohort, even if migration changes which one that is.
export function petitionFloor(district: District, measure: PetitionMeasure) {
  return Math.min(
    100,
    ...district.cohorts
      .filter((c) => c.population > 0)
      .map((c) => c.flourishing[measure]),
  );
}

export function earnedSeals(state: GameState) {
  return new Set(
    state.petitions?.results.filter((r) => r.kept).map((r) => r.districtId),
  );
}

export function petitionMedal(state: GameState) {
  const count = earnedSeals(state).size;
  if (count < sealGoal) return null;
  if (count < 12) return 'Bronze';
  return stretchWins(state) >= 5 ? 'Gold' : 'Silver';
}

export function stretchWins(state: GameState) {
  return (
    state.petitions?.results.filter((r) => r.kept && r.grant === stretchGrant)
      .length ?? 0
  );
}

export function petitionOffers(state: GameState): Petition[] {
  if (
    state.petitions?.active ||
    state.pendingInflection ||
    state.failure ||
    state.eraComplete
  )
    return [];
  const era = getEraDef(state.eraId);
  if (state.year >= era.endYear) return [];
  const seals = earnedSeals(state);
  const offers: Petition[] = [];
  // Rotate priorities each turn, giving unrepresented Districts first hearing.
  for (let i = 0; i < measures.length && offers.length < 2; i++) {
    const measure = measures[(state.turn + i) % measures.length];
    const stretch = offers.length === 1;
    const gain = (stretch ? 12 : 6) + Math.min(2, Math.floor(seals.size / 3));
    const candidates = Object.values(state.districts)
      .filter((d) => !offers.some((o) => o.districtId === d.id))
      .map((d) => ({ districtId: d.id, baseline: petitionFloor(d, measure) }))
      .filter((d) => d.baseline + gain <= 95)
      .sort(
        (a, b) =>
          Number(seals.has(a.districtId)) - Number(seals.has(b.districtId)) ||
          a.baseline - b.baseline,
      );
    const candidate = candidates[0];
    if (candidate)
      offers.push({
        ...candidate,
        measure,
        target: round1(candidate.baseline + gain),
        deadline: Math.min(era.endYear, state.year + 2 * era.yearsPerTurn),
        grant: stretch ? stretchGrant : 14,
      });
  }
  return offers;
}

export function pledgePetition(
  state: GameState,
  districtId: District['id'],
): GameState {
  const active = petitionOffers(state).find((o) => o.districtId === districtId);
  if (!active) return state;
  return {
    ...state,
    petitions: { active, results: state.petitions?.results ?? [] },
  };
}

// Called on the new turn after migration and autonomous events, before checking collapse.
export function settlePetition(state: GameState): GameState {
  const active = state.petitions?.active;
  if (!active) return state;
  const value = petitionFloor(
    state.districts[active.districtId],
    active.measure,
  );
  const kept = value >= active.target;
  if (!kept && state.year < active.deadline) return state;
  const result = { ...active, year: state.year, value, kept };
  const stewardLegitimacy = kept
    ? state.stewardLegitimacy
    : Math.max(0, round1(state.stewardLegitimacy - brokenPromiseCost));
  return {
    ...state,
    stewardLegitimacy,
    portrait: { ...state.portrait, stewardLegitimacy },
    treasury: state.treasury + (kept ? active.grant : 0),
    petitions: { results: [result, ...(state.petitions?.results ?? [])] },
  };
}
