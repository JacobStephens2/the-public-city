import type { InstrumentId } from '../laws/types';
import type { GameState } from '../types';
import { VOICES } from './bank/voices';
import { dice, hash } from './dice';
import { bite, linesFor, viewOf } from './feltLaws';
import type { Line } from './lines';
import { ageIn, choose, fill, firstName, fits, inWords, parseLines } from './lines';
import type { Circumstances } from './people';
import { circumstances, headOf, isParent, living, speaker } from './people';
import type { Household } from './types';

type Matter = keyof typeof VOICES;

/** What a caller may ask the head of a family about. A Law's id or an Instrument's id works too. */
const ASKED: Record<string, Matter[]> = {
  home: ['proud', 'rent'], rent: ['rent', 'proud'], work: ['work', 'poor'], money: ['poor', 'work'], health: ['sick', 'family'],
  safety: ['unsafe', 'steady'], vote: ['noVoice', 'steady'], rights: ['bound', 'shutOut', 'noVoice'], family: ['family'],
};

const cache = new Map<Matter, Line[]>();
function voices(matter: Matter): Line[] {
  const lines = cache.get(matter) ?? parseLines(VOICES[matter]);
  cache.set(matter, lines);
  return lines;
}

/** What presses on them hardest, first. */
function matters(h: Household, at: Circumstances, year: number): Matter[] {
  const { cohort } = at;
  const press: [Matter, number][] = [
    ['bound', h.bound ? 200 : 0],
    ['free', h.freed !== undefined && year - h.freed < 12 ? 160 : 0],
    ['rent', h.ownsHome || h.bound ? 0 : cohort.rentBurden + 4],
    ['shutOut', at.arrival.barred ? cohort.statusExclusion + 12 : cohort.statusExclusion - 20],
    ['sick', 78 - at.health],
    ['unsafe', 84 - at.safety],
    ['poor', 88 - cohort.wages],
    ['noVoice', 62 - cohort.flourishing.civicVoice],
    ['proud', h.ownsHome ? 46 : 0],
    ['work', 38], ['family', 40], ['steady', 30 + cohort.flourishing.overall / 6],
  ];
  // The year stirs the order a little, so a family does not say the same sort of thing every turn.
  return press
    .map(([m, p]) => ({ m, p: p + (hash(`${h.id}${m}${year}`) % 44) }))
    .filter((x) => x.p > 20)
    .sort((a, b) => b.p - a.p)
    .map((x) => x.m);
}

/** One line from the head of the family about their life now. Pure: the same state and topic always give the same line. */
export function voiceOf(state: GameState, h: Household, topic?: string): string {
  const { year } = state;
  if (h.left) return h.left.reason;
  if (!living(h).length) return '';
  const at = circumstances(h, state);
  const head = headOf(h);
  const d = dice(hash(`${state.seed}/${h.id}/${year}/${topic ?? ''}`));
  const child = living(h).find((k) => isParent(h, head, k) && ageIn(k, year) < 14);
  const s = speaker(h, head, at, state, {
    here: inWords(Math.max(1, year - Math.max(h.arrived, head.born))),
    count: inWords(living(h).length),
    years: inWords(Math.max(1, h.arrived + 5 - year)),
    ...(child ? { child: firstName(child), childAge: inWords(ageIn(child, year)) } : {}),
  });
  if (h.arrived > year) return fill(voices('notYet')[0].text, s, d);

  if (topic && !(topic in ASKED)) {
    const law = state.laws?.find((l) => l.id === topic);
    const remembered = law && living(h).flatMap((p) => p.memories.map((m) => ({ p, m }))).find(({ m }) => m.lawId === law.id && !m.by);
    if (remembered) return remembered.m.text;
    const clause = law?.reading.clauses[0] ??
      (state.laws ?? []).flatMap((l) => l.reading.clauses.filter((c) => c.instrument === topic && bite(l, c, h.districtId, year, state) > 0))[0];
    if (clause) {
      const view = viewOf(clause, s.tags);
      const lines = linesFor(clause.instrument as InstrumentId, clause.push);
      const line = choose(lines.filter((l) => l.view === view), s, '', d) ?? choose(lines.filter((l) => l.view === 'watched'), s, '', d);
      if (line) return fill(line.text, s, d);
    }
  }
  const order: Matter[] = [...(topic ? (ASKED[topic] ?? []) : []), ...matters(h, at, year), 'steady', 'family', 'bound'];
  for (const matter of order) {
    const who = matter === 'bound' || h.bound === 'enslaved' ? s : { ...s, slots: { ...s.slots, anyone: '1' } };
    const open = voices(matter).filter((l) => fits(l, who));
    const line = open.length ? d.pick(open) : undefined;
    if (line) return fill(line.text, s, d);
  }
  return `We are still here on the same street, the ${h.surname}s.`;
}
