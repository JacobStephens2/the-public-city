import type { GameState } from './types';
import { expect, test } from 'vitest';
import {
  advanceQuietly,
  advanceTurn,
  applyStewardAction,
  createInitialState,
  resolveInflectionChoice,
} from './engine';
import {
  earnedSeals,
  urgentCost,
  urgentPetition,
  urgentReward,
  petitionMedal,
  petitionOffers,
  pledgePetition,
} from './petitions';

for (const era of ['era1', 'era2', 'era3', 'era4'] as const) {
  test(`${era} first petition can be won with housing and aid, pays once`, () => {
    const initial = createInitialState(undefined, era);
    const offers = petitionOffers(initial);
    expect(offers).toHaveLength(2);
    const { districtId, grant } = offers[0];
    const pledged = pledgePetition(initial, districtId);
    expect(pledgePetition(pledged, offers[1].districtId)).toBe(pledged);
    expect(initial.petitions).toBeUndefined();
    const invest = (s: typeof initial) =>
      applyStewardAction(
        applyStewardAction(s, { type: 'invest-housing', districtId }),
        { type: 'found-institution', kind: 'mutual-aid', districtId },
      );
    const won = advanceTurn(invest(pledged));
    const control = advanceTurn(invest(initial));
    // A chest this full loses a little of the grant to idle hands.
    const paid = won.treasury - control.treasury;
    expect(paid).toBeGreaterThan(grant * 0.8);
    expect(paid).toBeLessThanOrEqual(grant);
    expect(won.rngState).toBe(control.rngState);
    expect(earnedSeals(won)).toEqual(new Set([districtId]));
    const later = advanceTurn(won).treasury - advanceTurn(control).treasury;
    expect(later).toBeGreaterThan(grant * 0.65);
    expect(later).toBeLessThanOrEqual(paid + 1);
    expect(won.petitions?.active).toBeUndefined();
    expect(pledged.petitions?.results).toEqual([]);
  });
}

test('a missed pledge costs Legitimacy only at the deadline', () => {
  const initial = createInitialState();
  const offer = petitionOffers(initial)[1];
  const first = advanceTurn(pledgePetition(initial, offer.districtId));
  expect(first.petitions?.active).toEqual(offer);
  const missed = advanceTurn(first);
  expect(missed.petitions?.results[0].legitimacyDelta).toBe(-5);
  // A little of the loss heals at once: thanks fade more slowly from lower down.
  expect(missed.stewardLegitimacy).toBeCloseTo(
    advanceTurn(advanceTurn(initial)).stewardLegitimacy - 4.7,
    0,
  );
  expect(missed.portrait.stewardLegitimacy).toBe(missed.stewardLegitimacy);
  expect(missed.petitions?.results[0]).toMatchObject({
    kept: false,
    year: offer.deadline,
  });
  expect(earnedSeals(missed).size).toBe(0);
});

test('medals require distinct Districts and Gold also requires bold pledges', () => {
  const state = createInitialState();
  const [regular, bold] = petitionOffers(state);
  const results = Object.values(state.districts).map((district, i) => ({
    ...(i < 4 ? bold : regular),
    districtId: district.id,
    year: 1684 + i * 2,
    kept: true,
    value: 80,
  }));
  const medal = (n: number) =>
    petitionMedal({
      ...state,
      petitions: { results: [...results.slice(0, n), results[7]] },
    });
  expect(medal(6)).toBeNull();
  expect(medal(8)).toBe('Bronze');
  expect(medal(12)).toBe('Silver');
  results[5].grant = bold.grant;
  expect(medal(12)).toBe('Gold');
});

function pass(state: GameState, count: number) {
  for (let i = 0; i < count; i++) state = advanceTurn(state);
  return state;
}

test('an urgent need holds its target for two turns, even without a pledge', () => {
  const opening = pass(createInitialState(), 2);
  expect(urgentPetition(opening)).toBeUndefined();
  const warned = advanceQuietly(opening);
  const need = urgentPetition(warned)!;
  expect(need).toMatchObject({
    districtId: 'passyunk',
    target: 42,
    deadline: 1692,
  });
  const lastChance = advanceQuietly(warned);
  expect(petitionOffers(lastChance)).toEqual(petitionOffers(warned));
  expect(Math.abs(lastChance.stewardLegitimacy - warned.stewardLegitimacy)).toBeLessThan(3);
  expect(lastChance.petitions?.results).toHaveLength(0);

  const missed = advanceQuietly(lastChance);
  expect(missed.petitions?.results[0].legitimacyDelta).toBe(-urgentCost);
  expect(missed.portrait.stewardLegitimacy).toBe(missed.stewardLegitimacy);
  expect(missed.petitions?.results).toHaveLength(1);
  expect(missed.chronicle[0].keyDeltas.join(' ')).toContain('−18 Legitimacy');
  expect(urgentPetition(missed)).toBeUndefined();
  expect(urgentPetition(advanceQuietly(missed))).toBeDefined();
  expect(advanceQuietly(pledgePetition(lastChance, need.districtId))).toEqual(
    missed,
  );
});

test('ordinary Atlas work can answer either appeal once, while pledging commits to one', () => {
  const state = pass(createInitialState(undefined, 'era2'), 3);
  const [first, bold] = petitionOffers(state);
  expect(first.urgent && bold.urgent).toBe(true);
  expect(first.districtId).not.toBe(bold.districtId);
  const helpSecond = (s: GameState) =>
    applyStewardAction(
      applyStewardAction(s, {
        type: 'invest-housing',
        districtId: bold.districtId,
      }),
      {
        type: 'found-institution',
        kind: 'mutual-aid',
        districtId: bold.districtId,
      },
    );
  const helped = helpSecond(state);
  const won = advanceTurn(helped);
  expect(won.petitions?.results).toHaveLength(1);
  expect(won.petitions?.results[0]).toMatchObject({
    ...bold,
    kept: true,
    legitimacyDelta: urgentReward,
  });
  expect(won.stewardLegitimacy).toBeGreaterThan(state.stewardLegitimacy);
  expect(urgentPetition(pass(won, 3))).toBeUndefined();
  const committed = advanceTurn(
    helpSecond(pledgePetition(state, first.districtId)),
  );
  expect(committed.petitions?.active).toEqual(first);
  expect(advanceTurn(committed).petitions?.results[0]).toMatchObject({
    ...first,
    kept: false,
  });
  expect(won.treasury).toBeGreaterThan(committed.treasury + bold.grant * 0.8);
  expect(earnedSeals(won)).toEqual(new Set([bold.districtId]));
  expect(earnedSeals(state).size).toBe(0);
});

test('a city with a healthy Equity Floor or no affordable remedy gets no ultimatum', () => {
  const before = pass(createInitialState(), 2);
  const broke = advanceTurn({ ...before, treasury: -50 });
  expect(broke.failure).toBeNull();
  expect(urgentPetition(broke)).toBeUndefined();
  const included = applyStewardAction(
    applyStewardAction(before, { type: 'curb-exclusion', districtId: 'southwark' }),
    { type: 'curb-exclusion', districtId: 'moyamensing' },
  );
  const better = advanceTurn(included);
  expect(better.portrait.equityFloor).toBeGreaterThanOrEqual(50);
  expect(urgentPetition(better)).toBeUndefined();
});

for (const era of ['era1', 'era2', 'era3', 'era4'] as const) {
  test(`${era} ignoring every urgent petition costs the mandate with money still in the Treasury`, () => {
    let city = createInitialState(undefined, era);
    const openingFunds = city.treasury;
    for (let i = 0; i < 90 && !city.failure && !city.eraComplete; i++) {
      if (city.pendingInflection) {
        city = resolveInflectionChoice(
          city,
          city.pendingInflection.options[0].id,
        );
      } else {
        city = advanceTurn(city);
      }
    }
    expect(city.treasury).toBeGreaterThan(openingFunds * 0.5);
    expect(city.failure?.id).toBe('legitimacy-collapse');
    expect(city.pendingInflection).toBeNull();
    expect(city.petitions?.results.length).toBeGreaterThanOrEqual(2);
    expect(city.eraComplete).toBe(false);
    expect(advanceTurn(city)).toBe(city);
  });
}
