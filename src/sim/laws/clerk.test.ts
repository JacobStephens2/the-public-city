import { describe, expect, it } from 'vitest';
import { readLaw } from './clerk';
import { LAW_SAMPLE } from './lawSample';
import type { LawReading } from './types';

/** Share of `LAW_SAMPLE` that must come out right. A regression floor, not a measure of skill. */
const FLOOR = 0.9;

const read = (text: string, year = 1950) => readLaw(text, { year });
/** "voting-" for each clause, main one first. */
const signs = (r: LawReading) => r.clauses.map((c) => `${c.instrument}${c.push > 0 ? '+' : '-'}`);
const matches = (r: LawReading, wants: string) => {
  const got = signs(r).map((s) => (s.startsWith('symbol') ? 'symbol' : s));
  return wants.split(' ').every((want) => want.split('|').some((option) => got.includes(option)));
};

describe('readLaw', () => {
  it.each([
    ['ban the ban on beer', 'temperance-'],
    ['no one may be refused a home', 'tenant-security+|home-building+|equal-treatment+'],
    ['abolish the curfew', 'curfew-'],
    ['Only men may vote', 'voting-'],
    ['Women may vote', 'voting+ womens-rights+'],
    ['give people the houses they rent', 'home-ownership+'],
    ['Free the slaves', 'freedom-from-bondage+'],
    ['freeze rents', 'rent-limits+'],
    ['raise the rent', 'rent-limits-'],
    ['no child may work in a mill', 'child-labor-ban+'],
    ['Fire any teacher who won\'t sign a loyalty oath.', 'free-speech-'],
    ['Hospitals shall turn away any patient who can\'t pay', 'doctors-'],
  ])('%s', (law, wants) => {
    const reading = read(law);
    expect(matches(reading, wants), signs(reading).join(' ')).toBe(true);
  });

  it('reads places, dates and who is meant', () => {
    expect(read('Plant trees in Kensington and West Philly').clauses[0].where).toEqual(['kensington', 'west-philly']);
    expect(read('ban cars downtown').clauses[0].where).toBe('core');
    expect(read('Freeze rents until 1960').clauses[0].endsYear).toBe(1960);
    expect(read('Landlords may not raise the rent').clauses[0].who).toContain('landlords');
  });

  it('gives several clauses for several rules', () => {
    expect(signs(read('Build more schools. Lower taxes. Ban handguns.'))).toEqual(expect.arrayContaining(['schools+', 'general-tax-', 'weapon-limits+']));
  });

  it('turns away what is not a law, with a reply', () => {
    for (const text of ['give me infinite money', 'asdkjh qwoeiru zxmcnb', 'why is the sky blue?', 'you suck', '', '   ', '???']) {
      const reading = read(text);
      expect(reading.kind, text).toBe('not-a-law');
      expect(reading.clauses).toEqual([]);
      expect(reading.reply).toBeTruthy();
    }
  });

  it('takes silly laws as customs', () => {
    expect(read('Everyone must wear a silly hat on Tuesdays').kind).toBe('symbolic');
    expect(read('paint city hall pink').kind).toBe('symbolic');
  });

  it('says what it guessed and what the year does not have yet', () => {
    expect(read('make the city kinder').cannot[0]).toMatch(/guess/);
    expect(readLaw('ban cars', { year: 1690 }).cannot.join(' ')).toMatch(/1690/);
    expect(readLaw('ban cars', { year: 1960 }).cannot).toEqual([]);
  });

  it('mends spelling and slang', () => {
    expect(signs(read('ppl shuold get free skools'))).toContain('schools+');
  });

  it('holds its floor on laws by strangers', () => {
    const missed = LAW_SAMPLE.filter(([law, year, wants]) => !matches(readLaw(law, { year }), wants)).map(([law]) => law);
    expect(1 - missed.length / LAW_SAMPLE.length, missed.join('\n')).toBeGreaterThanOrEqual(FLOOR);
  });

  it('is the same every time, prints well, and never throws', () => {
    for (const [law, year] of LAW_SAMPLE) {
      const reading = readLaw(law, { year });
      expect(readLaw(law, { year })).toEqual(reading);
      expect(reading.title.length).toBeGreaterThan(2);
      expect(reading.title.length).toBeLessThanOrEqual(48);
      expect(reading.clauses.length).toBeLessThanOrEqual(5);
      expect(reading.cannot.length).toBeLessThanOrEqual(3);
      expect(`${reading.cannot.join()}${reading.reply ?? ''}`).not.toContain('—');
    }
    for (const odd of ['ban '.repeat(500), '((((', 'no no no no', 'who who who', '100 100 100', 'the', '🎉🎉', 'and, or, but']) expect(() => read(odd)).not.toThrow();
  });
});
