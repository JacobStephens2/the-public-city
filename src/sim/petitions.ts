import type {
  District,
  GameState,
  Petition,
  PetitionMeasure,
  PetitionResult,
  StewardAction,
} from './types';
import { formatSignedCurrency, getEraDef } from './eras';
import { clamp, round1 } from './rng';

const measures: PetitionMeasure[] = [
  'bodilyHealth',
  'civicVoice',
  'socialBelonging',
];
export const sealGoal = 8;
export const stretchGrant = 32;
export const brokenPromiseCost = 5;
export const urgentFloor = 40;
export const secureEquityFloor = 50;
export const urgentCost = 18;
export const urgentReward = 6;
export const collapseThreshold = 12;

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

export function urgentPetition(state: GameState) {
  const record = state.petitions;
  return record?.active?.urgent ? record.active : record?.urgentOffers?.[0];
}

export function resultPayoff(state: GameState, result: PetitionResult) {
  // Older saves recorded the grant and outcome but no Legitimacy delta.
  const delta =
    result.legitimacyDelta ?? (result.kept ? 0 : -brokenPromiseCost);
  const changes = [];
  if (result.kept)
    changes.push(formatSignedCurrency(result.grant, state.currencySymbol));
  if (delta)
    changes.push((delta > 0 ? '+' : '−') + Math.abs(delta) + ' Legitimacy');
  return changes.join(' · ');
}

export function addressesNeed(action: StewardAction, measure: PetitionMeasure) {
  if (action.type === 'invest-housing') return measure === 'bodilyHealth';
  if (action.type === 'curb-exclusion') return measure === 'civicVoice';
  if (action.type !== 'found-institution') return false;
  return action.kind === 'mutual-aid'
    ? measure !== 'civicVoice'
    : action.kind === 'press' && measure !== 'bodilyHealth';
}

export function localProjects(districtId: District['id']) {
  return {
    housing: { type: 'invest-housing', districtId },
    aid: { type: 'found-institution', districtId, kind: 'mutual-aid' },
    reading: { type: 'found-institution', districtId, kind: 'press' },
    trades: { type: 'curb-exclusion', districtId },
  } satisfies Record<string, StewardAction>;
}

// The city's lowest Cohort outcomes can bring a petition back with stakes.
// Costs, dates and thresholds are game balance, not historical estimates.
export function openUrgentPetitions(
  state: GameState,
  project: (state: GameState, action: StewardAction) => GameState,
): GameState {
  if (
    state.turn < 3 ||
    state.portrait.equityFloor >= secureEquityFloor ||
    state.failure ||
    state.eraComplete ||
    state.pendingInflection ||
    state.petitions?.active ||
    urgentPetition(state)
  )
    return state;
  const era = getEraDef(state.eraId);
  const deadline = state.year + 2 * era.yearsPerTurn;
  // The final Inflection Point can close an Era before its nominal end year.
  const last = era.inflectionPoints.at(-1);
  if (
    deadline > era.endYear ||
    (last && deadline - era.yearsPerTurn >= last.year)
  )
    return state;
  const previous = state.petitions?.results.find((r) => r.urgent);
  if (
    previous &&
    state.year - previous.year < (previous.kept ? 4 : 1) * era.yearsPerTurn
  )
    return state;

  const needs = Object.values(state.districts)
    .flatMap((d) =>
      measures.map((measure) => ({
        measure,
        districtId: d.id,
        baseline: petitionFloor(d, measure),
      })),
    )
    .filter((n) => n.baseline < urgentFloor)
    .sort((a, b) => a.baseline - b.baseline);
  const offers: Petition[] = [];
  for (const need of needs) {
    const { districtId, baseline, measure } = need;
    if (districtId === offers[0]?.districtId) continue;
    // Check actual affordable actions, including crowding and capped scores.
    // The safer option should be within reach with a single project.
    const viable = Object.values(localProjects(districtId)).some((action) => {
      if (!addressesNeed(action, measure)) return false;
      const next = project(state, action);
      return (
        next !== state &&
        petitionFloor(next.districts[districtId], measure) >=
          round1(baseline + 5)
      );
    });
    if (!viable) continue;
    const bold = offers.length > 0;
    offers.push({
      ...need,
      deadline,
      urgent: true,
      target: round1(baseline + (bold ? 10 : 5)),
      grant: bold ? stretchGrant : 14,
    });
    if (offers.length === 2) break;
  }
  if (!offers.length) return state;
  return {
    ...state,
    petitions: {
      urgentOffers: offers,
      results: state.petitions?.results ?? [],
    },
  };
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
  if (state.petitions?.urgentOffers) return state.petitions.urgentOffers;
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
  // Atlas projects can meet an urgent need without a formal pledge. Once
  // pledged, only that District counts. One deadline always settles once.
  const offers = state.petitions?.urgentOffers;
  const active =
    state.petitions?.active ??
    offers?.find(
      (p) =>
        petitionFloor(state.districts[p.districtId], p.measure) >= p.target,
    ) ??
    offers?.[0];
  if (!active) return state;
  const value = petitionFloor(
    state.districts[active.districtId],
    active.measure,
  );
  const kept = value >= active.target;
  if (!kept && state.year < active.deadline) return state;
  const change = active.urgent
    ? kept
      ? urgentReward
      : -urgentCost
    : kept
      ? 0
      : -brokenPromiseCost;
  const stewardLegitimacy = round1(
    clamp(state.stewardLegitimacy + change, 0, 100),
  );
  const result = {
    ...active,
    year: state.year,
    value,
    kept,
    legitimacyDelta: round1(stewardLegitimacy - state.stewardLegitimacy),
  };
  return {
    ...state,
    stewardLegitimacy,
    portrait: { ...state.portrait, stewardLegitimacy },
    treasury: state.treasury + (kept ? active.grant : 0),
    petitions: { results: [result, ...(state.petitions?.results ?? [])] },
  };
}
