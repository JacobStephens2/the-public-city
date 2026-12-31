import { describe, expect, it } from 'vitest';
import { applyStewardAction, createInitialState } from '../sim/engine';
import { ERA1_INFLECTION_POINTS } from '../sim/era1Data';
import {
  buildActionReceipt,
  formatSignedDelta,
  hasAnyAvailableLever,
} from './actionFeedback';

describe('buildActionReceipt', () => {
  it('captures institution creation, exact deltas, and Holme reaction for Mutual-Aid Society', () => {
    const prev = createInitialState(1682);
    const action = {
      type: 'found-institution' as const,
      districtId: 'kensington' as const,
      kind: 'mutual-aid' as const,
    };
    const next = applyStewardAction(prev, action);
    const receipt = buildActionReceipt(prev, next, action, 1);

    expect(receipt.districtId).toBe('kensington');
    expect(receipt.shortDistrictName).toBe('Kensington');
    expect(receipt.treasuryDelta).toBe(-24);
    expect(receipt.politicalCapitalDelta).toBe(-1);
    expect(receipt.costSummary).toBe('−£24 · −1 PC');
    expect(receipt.newInstitutionName).toBe(
      'Kensington Mutual-Aid & Beneficial Society',
    );
    expect(receipt.headline).toBe(
      'Chartered Kensington Mutual-Aid & Beneficial Society',
    );
    expect(receipt.metricDeltas).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ key: 'solidarity', delta: 10 }),
        expect.objectContaining({ key: 'plausibilityStructure', delta: 9 }),
        expect.objectContaining({ key: 'anomie', delta: -9 }),
        expect.objectContaining({ key: 'publicSphere', delta: 8 }),
      ]),
    );
    expect(receipt.otherHighlights).toContain('Civic Institutions 1 → 2');
    expect(receipt.holmeReaction).toContain('Solidarity');
    expect(receipt.holmeReaction).toContain('Anomie');
  });

  it('tracks ward-club tradeoffs, housing investment, guild opening, mode shifts, and civil service reform', () => {
    const s0 = createInitialState(1682);

    const wardAction = {
      type: 'found-institution' as const,
      districtId: 'old-city' as const,
      kind: 'ward-club' as const,
    };
    const s1 = applyStewardAction(s0, wardAction);
    const r1 = buildActionReceipt(s0, s1, wardAction, 2);
    expect(r1.metricDeltas.find((m) => m.key === 'publicSphere')?.delta).toBe(-2);
    expect(r1.holmeReaction).toContain('Public Sphere');

    const housingAction = {
      type: 'invest-housing' as const,
      districtId: 'moyamensing' as const,
    };
    const s2 = applyStewardAction(s1, housingAction);
    const r2 = buildActionReceipt(s1, s2, housingAction, 3);
    expect(r2.headline).toBe('Built Rowhouses in Moyamensing');
    expect(r2.otherHighlights).toContain('Homes for 83 more');
    expect(r2.metricDeltas.find((m) => m.key === 'landRent')?.delta).toBe(-4);

    const curbAction = {
      type: 'curb-exclusion' as const,
      districtId: 'kensington' as const,
    };
    const s3 = applyStewardAction(s2, curbAction);
    const r3 = buildActionReceipt(s2, s3, curbAction, 4);
    expect(r3.headline).toBe('Opened Guilds & Trades in Kensington');
    expect(r3.metricDeltas.find((m) => m.key === 'publicSphere')?.delta).toBe(7);

    const modeAction = {
      type: 'shift-governance-mode' as const,
      districtId: 'southwark' as const,
      mode: 'disciplinary' as const,
    };
    const s4 = applyStewardAction(s3, modeAction);
    const r4 = buildActionReceipt(s3, s4, modeAction, 5);
    expect(r4.headline).toBe('Governance Mode → Disciplinary');
    expect(r4.metricDeltas.find((m) => m.key === 'publicSphere')?.delta).toBe(-4);

    // Advance turn to refresh political capital, then run City-Wide Civil Service Reform
    const reformPrev = { ...s4, treasury: 200, politicalCapital: 6 };
    const reformAction = { type: 'civil-service-reform' as const };
    const reformNext = applyStewardAction(reformPrev, reformAction);
    const r5 = buildActionReceipt(reformPrev, reformNext, reformAction, 6);
    expect(r5.districtId).toBeNull();
    expect(r5.headline).toBe('Enacted City-Wide Civil Service Reform');
    expect(r5.otherHighlights).toContain('Legitimacy +4');
    expect(formatSignedDelta(-9)).toBe('−9');
    expect(formatSignedDelta(10)).toBe('+10');
  });
});

describe('hasAnyAvailableLever', () => {
  it('returns false only when no political capital remains or a blocking state is active', () => {
    const initial = createInitialState(1682);
    expect(hasAnyAvailableLever(initial)).toBe(true);

    // Zero treasury still leaves Governance Mode (£0 · 1 PC) available
    expect(
      hasAnyAvailableLever({ ...initial, treasury: 0, politicalCapital: 1 }),
    ).toBe(true);

    // Zero Political Capital exhausts all Levers -> time to end turn
    expect(hasAnyAvailableLever({ ...initial, politicalCapital: 0 })).toBe(
      false,
    );

    // Era complete / pending inflection are handled by modals, not end-turn prompt
    expect(hasAnyAvailableLever({ ...initial, eraComplete: true })).toBe(false);
    expect(
      hasAnyAvailableLever({
        ...initial,
        pendingInflection: ERA1_INFLECTION_POINTS[0],
      }),
    ).toBe(false);
  });
});

