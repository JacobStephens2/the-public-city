import { expect, test } from 'vitest';
import {
  advanceTurn,
  applyStewardAction,
  createInitialState,
} from '../sim/engine';
import {
  petitionFloor,
  petitionOffers,
  pledgePetition,
} from '../sim/petitions';
import { suggestedResponses } from './petitionPresentation';

for (const era of ['era1', 'era2', 'era3', 'era4'] as const) {
  test(`${era} both opening options are affordable and preview the actual changes`, () => {
    const state = createInitialState(undefined, era);
    const first = petitionOffers(state)[0];
    const options = suggestedResponses(state, first);
    expect(options).toHaveLength(2);
    for (const option of options) {
      expect(option.unavailable).toBe(false);
      const pledged = pledgePetition(state, first.districtId);
      const next = applyStewardAction(pledged, option.action);
      expect(option.cost).toBe(state.treasury - next.treasury);
      expect(option.capital).toBe(
        state.politicalCapital - next.politicalCapital,
      );
      expect(option.value).toBe(
        petitionFloor(next.districts[first.districtId], first.measure),
      );
      const yearTwo = advanceTurn(next);
      expect(yearTwo.petitions?.results[0]?.kept).toBe(true);
      expect(petitionOffers(yearTwo)).toHaveLength(2);
    }
    expect(state.actionsTakenThisTurn).toBe(0);
  });
}

test('an empty Treasury does not make an unavailable purchase look free', () => {
  const state = { ...createInitialState(), treasury: 0 };
  const p = petitionOffers(state)[0];
  expect(
    suggestedResponses(state, p).every((option) => option.unavailable),
  ).toBe(true);
});
