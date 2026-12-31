import { describe, expect, it } from 'vitest';
import { INSTRUMENTS } from '../laws/instruments';
import { lawIncidents } from './lawIncidents';

describe('lawIncidents', () => {
  it.each(INSTRUMENTS.flatMap(({ id }) => [[id, 1], [id, -1]] as const))(
    'answers %s in direction %s in every turn from 1682 to 2050',
    (instrument, direction) => {
      const stories = lawIncidents.filter((i) => i.law?.instrument === instrument && i.law.direction === direction);
      for (let year = 1682; year <= 2050; year += 2) {
        expect(stories.some((i) => i.years[0] <= year && year <= i.years[1]), String(year)).toBe(true);
      }
    },
  );

  it('always offers at least one amendment to proclaim', () => {
    for (const i of lawIncidents) {
      expect(i.choices.some((c) => c.suggestsLaw), i.id).toBe(true);
    }
  });

  it('happens only while a Law is standing', () => {
    expect(lawIncidents.every((i) => i.law && !i.documented)).toBe(true);
  });
});
