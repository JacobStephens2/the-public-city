import type { InstrumentId, LawGroup } from './types';

/**
 * What a trained reader makes of a Law: the kinds of rule in it, main one first. Nothing else comes from it. Places,
 * dates, titles and replies are the clerk's, and the city's numbers are the simulation's.
 */
export interface LawSense {
  /** Empty when the words are not a Law. */
  rules: { instrument: InstrumentId; push: number; who: LawGroup[] }[];
}
