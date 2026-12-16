import { describe, expect, it } from 'vitest';
import { advanceTurn, applyStewardAction, createInitialState } from '../sim/engine';
import { buildTurnBriefing } from './turnBriefing';

describe('buildTurnBriefing', () => {
  it('picks distinct bright-spot and strain outlier voices and builds Holme situation intro', () => {
    const s0 = createInitialState(1682);
    const s1 = applyStewardAction(s0, {
      type: 'found-institution',
      districtId: 'kensington',
      kind: 'mutual-aid',
    });
    const s2 = advanceTurn(s1);
    const briefing = buildTurnBriefing(s1, s2);

    expect(briefing.turn).toBe(1);
    expect(briefing.year).toBe(1684);
    expect(briefing.yearsElapsed).toBe(2);
    expect(briefing.positiveVoice.districtId).not.toBe(
      briefing.strainVoice.districtId,
    );
    expect(briefing.positiveVoice.quote.length).toBeGreaterThan(20);
    expect(briefing.strainVoice.quote.length).toBeGreaterThan(20);
    expect(briefing.positiveVoice.reasonBadge.length).toBeGreaterThan(0);
    expect(briefing.strainVoice.reasonBadge.length).toBeGreaterThan(0);
    expect(briefing.guideIntro).toContain('1684');
    expect(briefing.guideIntro).toContain(briefing.positiveVoice.shortDistrictName);
    expect(briefing.guideIntro).toContain(briefing.strainVoice.shortDistrictName);
    expect(briefing.autonomousEvents.length).toBeGreaterThanOrEqual(1);
    expect(briefing.guideIntro).toContain(briefing.autonomousEvents[0].headline);
  });
});
