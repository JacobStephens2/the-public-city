import { describe, expect, it } from 'vitest';
import {
  advanceTurn,
  applyStewardAction,
  createInitialState,
  resolveInflectionChoice,
} from './engine';
import type { GameState } from './types';

function runTurns(state: GameState, count: number): GameState {
  let cur = state;
  for (let i = 0; i < count; i++) {
    if (cur.pendingInflection) {
      cur = resolveInflectionChoice(cur, cur.pendingInflection.options[0].id);
    }
    cur = advanceTurn(cur);
  }
  return cur;
}

describe('Era 1 deterministic sociological engine', () => {
  it('produces bit-identical trajectories for the same seed', () => {
    const runA = runTurns(createInitialState(1682), 30);
    const runB = runTurns(createInitialState(1682), 30);

    expect(runA.year).toBe(runB.year);
    expect(runA.treasury).toBe(runB.treasury);
    expect(runA.portrait).toEqual(runB.portrait);
    expect(runA.districts.kensington.anomie).toBe(
      runB.districts.kensington.anomie,
    );
    expect(runA.districts['old-city'].cohorts).toEqual(
      runB.districts['old-city'].cohorts,
    );
  });

  it('Durkheim & Berger invariant: founding Civic Institutions lowers Anomie and raises Solidarity', () => {
    const baseline = createInitialState(1682);
    const withInst = applyStewardAction(baseline, {
      type: 'found-institution',
      districtId: 'moyamensing',
      kind: 'mutual-aid',
    });

    const baseAfter = runTurns(baseline, 3);
    const instAfter = runTurns(withInst, 3);

    expect(instAfter.districts.moyamensing.solidarity).toBeGreaterThan(
      baseAfter.districts.moyamensing.solidarity,
    );
    expect(instAfter.districts.moyamensing.plausibilityStructure).toBeGreaterThan(
      baseAfter.districts.moyamensing.plausibilityStructure,
    );
    expect(instAfter.districts.moyamensing.anomie).toBeLessThan(
      baseAfter.districts.moyamensing.anomie,
    );
  });

  it('Tilly & Memmi invariant: curbing exclusion raises Cohort dignityInclusion and City Equity Floor', () => {
    const start = createInitialState(1682);
    const beforeFloor = start.portrait.equityFloor;
    const southwarkBlackBefore = start.districts.southwark.cohorts.find(
      (c) => c.id === 'southwark-free-black',
    )!;

    const reformed = applyStewardAction(start, {
      type: 'curb-exclusion',
      districtId: 'southwark',
    });

    const southwarkBlackAfter = reformed.districts.southwark.cohorts.find(
      (c) => c.id === 'southwark-free-black',
    )!;

    expect(southwarkBlackAfter.flourishing.dignityInclusion).toBeGreaterThan(
      southwarkBlackBefore.flourishing.dignityInclusion,
    );
    expect(reformed.portrait.equityFloor).toBeGreaterThan(beforeFloor);
  });

  it('Alonso & Schelling invariant: high rent/tipping drives inter-District migration along connected corridors', () => {
    let state = createInitialState(1682);
    // Connect Center Square to West Philly and drive high rent pressure in Old City
    state = applyStewardAction(state, {
      type: 'build-corridor',
      corridorId: 'cor-cs-westphilly',
    });

    // Advance into 1840s industrial/migration boom where crowding and rent pressure trigger movement
    let cur = state;
    for (let i = 0; i < 82; i++) {
      if (cur.pendingInflection) {
        cur = resolveInflectionChoice(cur, cur.pendingInflection.options[1].id);
      }
      cur = advanceTurn(cur);
    }

    const totalPop = Object.values(cur.districts).reduce(
      (sum, d) => sum + d.cohorts.reduce((s, c) => s + c.population, 0),
      0,
    );
    expect(totalPop).toBeGreaterThan(3500);
    expect(
      cur.districts.moyamensing.cohorts.some((c) =>
        c.id.includes('migrant') || c.origin === 'Irish',
      ),
    ).toBe(true);
  });

  it('Foucault invariant: high institutional inertia resists immediate governance mode changes', () => {
    const state = createInitialState(1682);
    // Raise all faction inertia well above threshold
    const highInertia: GameState = {
      ...state,
      factions: state.factions.map((f) => ({ ...f, institutionalInertia: 85 })),
    };

    const afterRequest = applyStewardAction(highInertia, {
      type: 'shift-governance-mode',
      districtId: 'old-city',
      mode: 'biopolitical',
    });

    expect(afterRequest.districts['old-city'].targetPolicingMode).toBe(
      'biopolitical',
    );
    // Immediate mode remains sovereign because inertia resisted instant decree
    expect(afterRequest.districts['old-city'].policingMode).toBe('sovereign');
  });

  it('Inflection Points trigger on schedule and branch state through 1854 Consolidation', () => {
    let cur = createInitialState(1682);
    const seenInflections: string[] = [];

    for (let i = 0; i < 90; i++) {
      if (cur.pendingInflection) {
        seenInflections.push(cur.pendingInflection.id);
        cur = resolveInflectionChoice(cur, cur.pendingInflection.options[0].id);
      }
      if (cur.eraComplete) break;
      cur = advanceTurn(cur);
    }

    expect(seenInflections).toEqual([
      'walking-purchase-1737',
      'free-african-society-1788',
      'yellow-fever-1793',
      'nativist-crisis-1844',
      'consolidation-1854',
    ]);
    expect(cur.eraComplete).toBe(true);
    expect(cur.consolidated1854).toBe(true);
  });

  it('triggers municipal insolvency collapse when treasury falls below -120', () => {
    const start = createInitialState(1682);
    const indebted: GameState = {
      ...start,
      treasury: -200,
    };
    const next = advanceTurn(indebted);
    expect(next.failure?.id).toBe('insolvency');
    // Further turns do not mutate collapsed state
    const frozen = advanceTurn(next);
    expect(frozen.year).toBe(next.year);
  });
});
