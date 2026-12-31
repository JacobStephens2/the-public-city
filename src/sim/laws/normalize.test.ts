import { describe, expect, it } from 'vitest';
import { normalizeReading } from './normalize';

const law = (extra: object) => normalizeReading({ title: 'T', kind: 'law', clauses: [{ instrument: 'schools', push: 50, words: 'w', ...extra }], cannot: [] });

describe('normalizeReading', () => {
  it('refuses what holds nothing to use', () => {
    for (const bad of [null, undefined, 3, 'law', [], {}, { kind: 'law', clauses: [] }, { kind: 'law', clauses: [{ instrument: 'win-game', push: 50 }] }]) expect(normalizeReading(bad)).toBeUndefined();
  });

  it('drops unknown Instruments and clamps pushes', () => {
    const reading = normalizeReading({ title: 'T', kind: 'law', clauses: [{ instrument: '__proto__', push: 5 }, { instrument: 'schools', push: 9999 }, { instrument: 'arts', push: '-20' }, { instrument: 'parks', push: 0 }, { instrument: 'doctors' }] });
    expect(reading?.clauses.map((c) => [c.instrument, c.push])).toEqual([['schools', 100], ['arts', -20]]);
  });

  it('keeps at most five clauses and three notes', () => {
    const ids = ['schools', 'arts', 'parks', 'doctors', 'streets', 'transit', 'unions'];
    const reading = normalizeReading({ title: 'T', kind: 'law', clauses: ids.map((instrument) => ({ instrument, push: 50 })), cannot: ['a', 'b', '', 4, 'c', 'd'] });
    expect(reading?.clauses).toHaveLength(5);
    expect(reading?.cannot).toEqual(['a', 'b', 'c']);
  });

  it('checks places, groups and years', () => {
    expect(law({ where: ['kensington', 'atlantis'], who: ['women', 'wizards'] })?.clauses[0]).toMatchObject({ where: ['kensington'], who: ['women'] });
    expect(law({ where: ['core'] })?.clauses[0].where).toBe('core');
    expect(law({ where: 'moon', who: 'nobody' })?.clauses[0]).not.toHaveProperty('where');
    expect(law({ startsYear: 1900, endsYear: 1800 })?.clauses[0]).not.toHaveProperty('endsYear');
  });

  it('trims strings and fills in what is missing', () => {
    const reading = normalizeReading({ title: `a\n${'long '.repeat(40)}`, clauses: [{ instrument: 'schools', push: 50 }], kind: 'nonsense' });
    expect(reading?.title.length).toBeLessThanOrEqual(48);
    expect(reading?.title).not.toContain('\n');
    expect(reading?.kind).toBe('law');
    expect(reading?.reader).toBe('clerk');
  });

  it('gives a not-a-law no clauses and always a reply', () => {
    const reading = normalizeReading({ kind: 'not-a-law', clauses: [{ instrument: 'schools', push: 50 }] });
    expect(reading?.clauses).toEqual([]);
    expect(reading?.reply).toBeTruthy();
  });
});
