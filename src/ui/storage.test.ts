import { describe, expect, it } from 'vitest';
import { advanceTurn, createInitialState } from '../sim/engine';
import {
  parseSaveFile,
  serializeSaveFile,
  type SavedGameSnapshot,
} from './storage';

describe('portable save serialization', () => {
  it('round-trips a full SavedGameSnapshot via serializeSaveFile and parseSaveFile', () => {
    const state = advanceTurn(createInitialState(1682));
    const snapshot: SavedGameSnapshot = {
      state,
      selectedDistrictId: 'frankford',
      activeLens: 'cohesion',
      aiVoicesCache: {},
      aiDispatchNote: { 1: 'Note for 1684' },
      latestTurnBriefing: null,
    };

    const json = serializeSaveFile(snapshot);
    const parsed = parseSaveFile(json);

    expect(parsed).not.toBeNull();
    expect(parsed!.state.year).toBe(1684);
    expect(parsed!.state.turn).toBe(1);
    expect(parsed!.selectedDistrictId).toBe('frankford');
    expect(parsed!.activeLens).toBe('cohesion');
    expect(parsed!.state.lastTurnEvents).toEqual(state.lastTurnEvents);
  });

  it('rejects malformed or incomplete save payloads', () => {
    expect(parseSaveFile('not valid json')).toBeNull();
    expect(parseSaveFile(JSON.stringify({ hello: 'world' }))).toBeNull();
  });
});
