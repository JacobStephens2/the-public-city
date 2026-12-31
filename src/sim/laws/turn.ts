import type { GameState } from '../types';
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

