import type { GameState } from '../types';
import { tellRecord } from './telling';

export * from './types';
export { INSTRUMENTS, INSTRUMENT_BY_ID } from './instruments';
export { proposeLaw, enactLaw, repealLaw, answerLaw } from './politics';
export { lawFutures } from './futures';

/** What a law has done so far, in two to four plain sentences, each number with its reason. */
export function lawRecord(state: GameState, lawId: string): string[] {
  const law = state.laws?.find((l) => l.id === lawId);
  return law ? tellRecord(state, law) : [];
}
