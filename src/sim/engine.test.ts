import { describe, expect, it } from 'vitest';
import {
  advanceTurn,
  applyStewardAction,
  createInitialState,
  estimateNextTurnTreasury,
  resolveInflectionChoice,
  transitionToNextEra,
} from './engine';
import { explainCityPortrait } from './flourishing';
import { urgentPetition } from './petitions';
import type { GameState } from './types';

function runTurns(
  state: GameState,
  count: number,
  govern = (city: GameState) => city,
): GameState {
  let cur = state;
  for (let i = 0; i < count; i++) {
    if (cur.pendingInflection) {
      cur = resolveInflectionChoice(cur, cur.pendingInflection.options[0].id);
    }
    cur = advanceTurn(govern(cur));
  }
  return cur;
}

// Long-running history fixtures need a governing strategy to stay in office.
// Use one ordinary Atlas project, leaving petition acceptance to its own tests.
function respondToUrgency(state: GameState) {
  const need = urgentPetition(state);
  if (!need) return state;
  const { districtId, measure } = need;
  if (measure === 'bodilyHealth') return applyStewardAction(state, { type: 'invest-housing', districtId });
  if (measure === 'civicVoice') return applyStewardAction(state, { type: 'curb-exclusion', districtId });
  return applyStewardAction(state, { type: 'found-institution', kind: 'mutual-aid', districtId });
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
      cur = advanceTurn(respondToUrgency(cur));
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
      cur = advanceTurn(respondToUrgency(cur));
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

  it('diverges sharply by 1854 between Pluralist Civic Builder and Extractive Oligarch strategies', () => {
    const runBuilder = (pluralist: boolean): GameState => {
      let cur = createInitialState(1682);
      for (let t = 0; t < 88; t++) {
        if (cur.eraComplete || cur.failure) break;
        if (cur.pendingInflection) {
          const id = cur.pendingInflection.id;
          const pick = pluralist
            ? {
                'walking-purchase-1737': 'honor-shackamaxon',
                'free-african-society-1788': 'charter-mutual-inclusion',
                'yellow-fever-1793': 'biopolitical-sanitation-alliance',
                'nativist-crisis-1844': 'civic-mediation-charter',
                'consolidation-1854': 'rational-legal-consolidation',
              }[id]!
            : {
                'walking-purchase-1737': 'enforce-purchase',
                'free-african-society-1788': 'restrictive-ordinances',
                'yellow-fever-1793': 'disciplinary-cordon',
                'nativist-crisis-1844': 'militia-crackdown',
                'consolidation-1854': 'contractor-machine-consolidation',
              }[id]!;
          cur = resolveInflectionChoice(cur, pick);
        }
        if (pluralist) {
          if (t % 4 === 0) {
            const anomic = Object.values(cur.districts).sort(
              (a, b) => b.anomie - a.anomie || a.institutions.length - b.institutions.length,
            )[0];
            cur = applyStewardAction(cur, {
              type: 'found-institution',
              districtId: anomic.id,
              kind: t % 8 === 0 ? 'mutual-aid' : 'school',
            });
          }
          if (t % 4 === 1) {
            const excluded = Object.values(cur.districts).sort((a, b) => {
              const maxA = Math.max(0, ...a.cohorts.map((c) => c.statusExclusion));
              const maxB = Math.max(0, ...b.cohorts.map((c) => c.statusExclusion));
              return maxB - maxA;
            })[0];
            cur = applyStewardAction(cur, {
              type: 'curb-exclusion',
              districtId: excluded.id,
            });
          }
          if (t % 6 === 2) {
            cur = applyStewardAction(cur, { type: 'civil-service-reform' });
          }
          if (t % 4 === 3) {
            const highRent = Object.values(cur.districts).sort(
              (a, b) => b.landRent - a.landRent,
            )[0];
            cur = applyStewardAction(cur, {
              type: 'invest-housing',
              districtId: highRent.id,
            });
          }
        } else {
          const targetIds = ['kensington', 'moyamensing', 'southwark', 'old-city'] as const;
          const distId = targetIds[t % targetIds.length];
          if (t % 3 === 0) {
            cur = applyStewardAction(cur, {
              type: 'shift-governance-mode',
              districtId: distId,
              mode: 'disciplinary',
            });
          }
          if (t % 6 === 0) {
            cur = applyStewardAction(cur, {
              type: 'found-institution',
              districtId: distId,
              kind: 'ward-club',
            });
          }
        }
        cur = advanceTurn(respondToUrgency(cur));
        if (cur.pendingInflection?.id === 'consolidation-1854') {
          cur = resolveInflectionChoice(
            cur,
            pluralist
              ? 'rational-legal-consolidation'
              : 'contractor-machine-consolidation',
          );
        }
      }
      return cur;
    };

    const pluralist = runBuilder(true);
    const oligarch = runBuilder(false);

    expect(pluralist.eraComplete).toBe(true);
    // Force and favors no longer last to 1854: the city turns the oligarch out.
    expect(oligarch.failure?.id).toBe('legitimacy-collapse');
    expect(pluralist.portrait.archetype).not.toBe('Patronage Machine');
    expect(oligarch.portrait.archetype).toBe('Patronage Machine');
    expect(pluralist.portrait.meanFlourishing).toBeGreaterThan(
      oligarch.portrait.meanFlourishing + 25,
    );
    expect(pluralist.portrait.equityFloor).toBeGreaterThan(
      oligarch.portrait.equityFloor + 15,
    );
    expect(pluralist.portrait.bureaucraticRationality).toBeGreaterThan(90);
    expect(oligarch.portrait.bureaucraticRationality).toBeLessThan(20);
    expect(pluralist.treasury).toBeLessThan(4000);
  });

  it('explains the active City Portrait with matching rule criteria and Cohort spread', () => {
    const start = createInitialState(1682);
    const exp = explainCityPortrait(
      start.districts,
      start.factions,
      start.stewardLegitimacy,
    );
    expect(exp.portrait.archetype).toBe(start.portrait.archetype);
    expect(exp.matchedReason.length).toBeGreaterThan(20);
    expect(exp.highestCohort).not.toBeNull();
    expect(exp.lowestCohort).not.toBeNull();
    expect(exp.highestCohort!.overall).toBeGreaterThan(exp.lowestCohort!.overall);
    expect(exp.rules.find((r) => r.isCurrent)?.archetype).toBe(
      start.portrait.archetype,
    );
  });

  it('generates deterministic autonomous civic events each turn across settled wards', () => {
    const a1 = advanceTurn(createInitialState(1682));
    const b1 = advanceTurn(createInitialState(1682));

    expect(a1.lastTurnEvents.length).toBeGreaterThanOrEqual(1);
    expect(a1.lastTurnEvents.length).toBeLessThanOrEqual(2);
    expect(a1.lastTurnEvents).toEqual(b1.lastTurnEvents);
    expect(a1.lastTurnMigrations).toEqual(b1.lastTurnMigrations);

    for (const ev of a1.lastTurnEvents) {
      expect(a1.districts[ev.districtId].settled).toBe(true);
      expect(ev.headline.length).toBeGreaterThan(8);
      expect(ev.deltaLabel.length).toBeGreaterThan(2);
    }
  });

  it('estimates next-turn treasury income, upkeep breakdown, and net balance accurately', () => {
    const start = createInitialState(1682);
    const baseline = estimateNextTurnTreasury(start);
    expect(baseline.taxIncome).toBeGreaterThan(0);
    expect(baseline.institutionUpkeep).toBeGreaterThan(0);
    expect(baseline.policingUpkeep).toBeGreaterThan(0);
    expect(baseline.corridorUpkeep).toBeGreaterThanOrEqual(0);
    expect(baseline.netDelta).toBe(Math.round(baseline.taxIncome - baseline.totalUpkeep));
    expect(baseline.projectedTreasury).toBe(start.treasury + baseline.netDelta);

    const chartered = applyStewardAction(start, {
      type: 'found-institution',
      districtId: 'old-city',
      kind: 'school',
    });
    const afterCharter = estimateNextTurnTreasury(chartered);
    expect(afterCharter.institutionUpkeep).toBeGreaterThan(baseline.institutionUpkeep);

    const policed = applyStewardAction(chartered, {
      type: 'shift-governance-mode',
      districtId: 'old-city',
      mode: 'disciplinary',
    });
    const afterPolice = estimateNextTurnTreasury(policed);
    expect(afterPolice.policingUpkeep).toBeGreaterThan(afterCharter.policingUpkeep);
  });

  it('gives Disciplinary Governance a coercive Anomie & unrest trade-off while preserving exclusion/inertia costs', () => {
    const base = createInitialState(1682);
    const stressedDistrictId = 'southwark';
    base.districts[stressedDistrictId].anomie = 52;
    const prevSphere = base.districts[stressedDistrictId].publicSphere;
    const prevNonMerchExcl = base.districts[stressedDistrictId].cohorts.find(
      (c) => c.socialClass !== 'proprietor-merchant',
    )!.statusExclusion;
    const prevGentryLegit = base.factions.find(
      (f) => f.favoredMode === 'disciplinary',
    )!.legitimacy;
    const prevInertia = base.factions[0].institutionalInertia;

    const disciplinary = applyStewardAction(base, {
      type: 'shift-governance-mode',
      districtId: stressedDistrictId,
      mode: 'disciplinary',
    });

    expect(disciplinary.districts[stressedDistrictId].policingMode).toBe('disciplinary');
    expect(disciplinary.districts[stressedDistrictId].anomie).toBe(46);
    expect(disciplinary.districts[stressedDistrictId].publicSphere).toBe(prevSphere - 4);
    expect(
      disciplinary.districts[stressedDistrictId].cohorts.find(
        (c) => c.socialClass !== 'proprietor-merchant',
      )!.statusExclusion,
    ).toBe(prevNonMerchExcl + 4);
    expect(disciplinary.factions[0].institutionalInertia).toBe(prevInertia + 2);
    expect(
      disciplinary.factions.find((f) => f.favoredMode === 'disciplinary')!.legitimacy,
    ).toBe(prevGentryLegit + 3);

    let sovState = base;
    let disState = disciplinary;
    for (let i = 0; i < 4; i++) {
      sovState = advanceTurn(sovState);
      disState = advanceTurn(disState);
      const disTension = disState.lastTurnEvents.some(
        (ev) => ev.districtId === stressedDistrictId && ev.kind === 'tension',
      );
      expect(disTension).toBe(false);
    }
    expect(disState.districts[stressedDistrictId].anomie).toBeLessThan(
      sovState.districts[stressedDistrictId].anomie,
    );
  });
});

describe('Multi-Era simulation (Eras 2–4) and Era Handoff Continuity', () => {
  it('initializes Eras 2, 3, and 4 with dollar currency, 12 districts, and deterministic trajectories', () => {
    const cases = [
      { eraId: 'era2' as const, year: 1854, endYear: 1920, seed: 1854 },
      { eraId: 'era3' as const, year: 1920, endYear: 1980, seed: 1920 },
      { eraId: 'era4' as const, year: 1980, endYear: 2050, seed: 1980 },
    ];

    for (const c of cases) {
      const a = createInitialState(c.seed, c.eraId);
      const b = createInitialState(c.seed, c.eraId);
      expect(a.eraId).toBe(c.eraId);
      expect(a.year).toBe(c.year);
      expect(a.currencySymbol).toBe('$');
      expect(Object.keys(a.districts)).toHaveLength(12);
      expect(a.factions.length).toBeGreaterThanOrEqual(5);

      const afterA = runTurns(a, 10, respondToUrgency);
      const afterB = runTurns(b, 10, respondToUrgency);
      expect(afterA.year).toBe(c.year + 20);
      expect(afterA.treasury).toBe(afterB.treasury);
      expect(afterA.portrait).toEqual(afterB.portrait);
      expect(afterA.resolvedInflections.length + (afterA.pendingInflection ? 1 : 0)).toBeGreaterThanOrEqual(1);
    }
  });

  it('completes an era at endYear and carries institutional and social continuity via transitionToNextEra', () => {
    let era2 = createInitialState(1854, 'era2');
    era2 = applyStewardAction(era2, {
      type: 'found-institution',
      districtId: 'moyamensing',
      kind: 'mutual-aid',
    });

    // Advance from 1854 to 1920 (33 turns * 2 yrs)
    let guard = 0;
    while (!era2.eraComplete && !era2.failure && guard < 40) {
      if (era2.pendingInflection) {
        era2 = resolveInflectionChoice(era2, era2.pendingInflection.options[0].id);
      } else {
        era2 = advanceTurn(respondToUrgency(era2));
      }
      guard += 1;
    }

    expect(era2.failure).toBeNull();
    expect(era2.eraComplete).toBe(true);
    expect(era2.year).toBeGreaterThanOrEqual(1918);

    const era3 = transitionToNextEra(era2);
    expect(era3).not.toBeNull();
    expect(era3!.eraId).toBe('era3');
    expect(era3!.year).toBe(1920);
    expect(era3!.currencySymbol).toBe('$');
    expect(era3!.eraComplete).toBe(false);
    expect(era3!.eraFlags.from_era2).toBe(true);
    expect(era3!.chronicle[0].headline).toContain('Era 3 Begins');

    const era4Start = transitionToNextEra({
      ...createInitialState(1920, 'era3'),
      eraComplete: true,
    });
    expect(era4Start?.eraId).toBe('era4');
    expect(transitionToNextEra(era4Start!)).toBeNull();
  });
});
