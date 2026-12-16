import { describe, expect, it } from 'vitest';
import { getDistrictHistory } from './districtHistory';
import { createInitialState } from './engine';
import type { DistrictId } from './types';

describe('districtHistory primary-source profiles', () => {
  it('provides verified history profiles, timelines, and HTTPS citations for all 12 districts', () => {
    const state = createInitialState(1682);
    const ids = Object.keys(state.districts) as DistrictId[];
    expect(ids).toHaveLength(12);

    for (const id of ids) {
      const profile = getDistrictHistory(id);
      expect(profile).toBeDefined();
      expect(profile.id).toBe(id);
      expect(profile.timeline.length).toBeGreaterThanOrEqual(3);
      expect(profile.primaryFacts.length).toBeGreaterThanOrEqual(2);
      expect(profile.citations.length).toBeGreaterThanOrEqual(2);
      for (const c of profile.citations) {
        expect(c.url.startsWith('https://')).toBe(true);
      }
    }

    const frankford = getDistrictHistory('frankford');
    expect(frankford.charterBadge).toContain('March 7, 1800');
    expect(frankford.overview).toContain('Frankford Arsenal');
    expect(frankford.primaryFacts.some((f) => f.title.includes('Lennig'))).toBe(
      true,
    );
  });
});
