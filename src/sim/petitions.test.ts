import { expect, test } from 'vitest';
import { advanceTurn, applyStewardAction, createInitialState } from './engine';
import {
  earnedSeals,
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
    expect(won.treasury).toBe(control.treasury + grant);
    expect(won.rngState).toBe(control.rngState);
    expect(earnedSeals(won)).toEqual(new Set([districtId]));
    expect(advanceTurn(won).treasury).toBe(
      advanceTurn(control).treasury + grant,
    );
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
  expect(missed.stewardLegitimacy).toBe(
    advanceTurn(advanceTurn(initial)).stewardLegitimacy - 5,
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
