import type { GameState } from '../types';
import type { LawFutures, LawProposal, LawReading } from './types';

export * from './types';
export { INSTRUMENTS, INSTRUMENT_BY_ID } from './instruments';

const pending = (): never => {
  throw new Error('Laws are not built yet');
};

/** Weighs a Reading against the city as it stands. Changes nothing. */
export function proposeLaw(_state: GameState, _reading: LawReading): LawProposal {
  return pending();
}

/** Signs a law. Returns the same state if it is blocked. */
export function enactLaw(_state: GameState, _text: string, _reading: LawReading): GameState {
  return pending();
}

/** Takes a law off the books. */
export function repealLaw(_state: GameState, _lawId: string): GameState {
  return pending();
}

/** Softening lowers force and resistance; enforcing spends Political Capital to raise compliance. */
export function answerLaw(_state: GameState, _lawId: string, _answer: 'soften' | 'enforce'): GameState {
  return pending();
}

/** Plays the city forward twice. Deterministic, no input from the player. */
export function lawFutures(_state: GameState, _text: string, _reading: LawReading, _years: number): LawFutures {
  return pending();
}

/** The same comparison looking back, for a law already standing: the city now against the city without it. */
export function lawRecord(_state: GameState, _lawId: string): string[] {
  return pending();
}
