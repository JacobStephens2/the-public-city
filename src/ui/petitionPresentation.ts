import { applyStewardAction, estimateNextTurnTreasury } from '../sim/engine';
import { petitionFloor, petitionOffers } from '../sim/petitions';
import type { GameState, Petition, StewardAction } from '../sim/types';

export const topics = {
  bodilyHealth: {
    name: 'Bodily Health',
    title: 'Room to breathe',
    appeals: [
      'When one of us falls ill, the whole household is at risk. Give us room to live and somewhere to turn for care.',
      'The children sleep three to a bed. A few more houses would give the sick a room of their own.',
      'A day spent looking for help is a day without wages. Bring care within walking distance.',
      'We take turns sitting with the sick. Help us organize a society so no household carries that weight alone.',
    ],
  },
  civicVoice: {
    name: 'Civic Voice',
    title: 'A seat at the table',
    appeals: [
      'Decisions are made behind doors we cannot open. Let us join the trades and speak in public.',
      'By the time we hear of a meeting, the vote is over. Give us a place to read the notices and print our reply.',
      'Our apprentices do the work. Let them have a say in the rules of the trade.',
      'When a petition comes around, the same few names appear on it. Open the meeting to the rest of us.',
    ],
  },
  socialBelonging: {
    name: 'Social Belonging',
    title: 'A place to gather',
    appeals: [
      'We pass each other every day and barely know a name. Help us build a place where neighbors can meet.',
      'Last winter we pooled our savings to help a family through a bad month. Help us make that promise last.',
      'The old gathering places have no room for newcomers. Where can we meet as equals?',
      'We share a street, but little else. A reading room would give us a reason to linger and talk.',
    ],
  },
};

export function petitionAppeal(p: Petition) {
  const lines = topics[p.measure].appeals;
  return lines[
    (Math.floor(p.deadline / 2) + p.districtId.length) % lines.length
  ];
}

// Both views preview the same Steward actions with the actual simulation.
export function petitionActions(state: GameState, p: Petition) {
  const districtId = p.districtId;
  const options: [string, string, StewardAction][] = [
    [
      'Rowhouses',
      'Make room for 110 more residents. No ongoing cost.',
      { type: 'invest-housing', districtId },
    ],
    [
      'Mutual aid',
      'Care for sick neighbors. Improves health and needs upkeep.',
      { type: 'found-institution', districtId, kind: 'mutual-aid' },
    ],
    [
      'Reading room',
      'Give neighbors a place to meet and publish notices. Needs upkeep.',
      { type: 'found-institution', districtId, kind: 'press' },
    ],
    [
      'Open trades',
      'Open guilds to more workers. Expect resistance from established interests.',
      { type: 'curb-exclusion', districtId },
    ],
    [
      'Biopolitical governance',
      'Shift public spending toward health.',
      { type: 'shift-governance-mode', districtId, mode: 'biopolitical' },
    ],
  ];
  return options.map(([name, detail, action]) => {
    const next = applyStewardAction(state, action);
    const pending =
      action.type === 'shift-governance-mode' &&
      state.districts[districtId].targetPolicingMode === action.mode;
    return {
      name,
      detail,
      action,
      pending,
      projected: estimateNextTurnTreasury(next).projectedTreasury,
      unavailable: pending || next === state,
      value: petitionFloor(next.districts[districtId], p.measure),
      cost: state.treasury - next.treasury,
      capital: state.politicalCapital - next.politicalCapital,
    };
  });
}

// Start with two responses that directly address the request.
export function suggestedResponses(state: GameState, p: Petition) {
  return petitionActions(state, p).filter(({ action }) => {
    if (action.type === 'invest-housing') return p.measure === 'bodilyHealth';
    if (action.type === 'curb-exclusion') return p.measure === 'civicVoice';
    if (action.type !== 'found-institution') return false;
    return action.kind === 'mutual-aid'
      ? p.measure !== 'civicVoice'
      : p.measure !== 'bodilyHealth';
  });
}

// Offers rotate. A fixed Treasury cutoff could skip a cheap project or
// return the player to another turn where neither petition can be funded.
export function needsFunds(state: GameState) {
  if (state.actionsTakenThisTurn || state.petitions?.active) return false;
  const offers = petitionOffers(state);
  return (
    offers.length > 0 &&
    offers.every((p) => suggestedResponses(state, p).every((r) => r.unavailable))
  );
}
