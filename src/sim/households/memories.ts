import { INCIDENT_LINES, ENDED, LIFE } from './bank/life';
import { NEWS, TOLD_FAR, TOLD_NEAR } from './bank/told';
import type { InstrumentId, Law, LawClause } from '../laws/types';
import type { GameState } from '../types';
import type { Dice } from './dice';
import { bite, linesFor, quotable, viewOf } from './feltLaws';
import type { Line, View } from './lines';
import { ageIn, choose, fill, firstName, inWords, parseLines, streetOf } from './lines';
import type { Circumstances } from './people';
import { living, speaker } from './people';
import type { Household, Memory, Person } from './types';

/** Below this a rule is on paper only; nobody would remember it. */
const FELT = 18;

/** Shared by one turn: the marks of every line any living family has already spoken. */
export interface Told {
  marks: string;
}

const parsed = new Map<string, Line[]>();
function bank(key: string, text: string): Line[] {
  const lines = parsed.get(key) ?? parseLines(text);
  parsed.set(key, lines);
  return lines;
}

function keep(h: Household, p: Person, memory: Memory, line: Line | undefined, told: Told): void {
  p.memories = [...p.memories, memory];
  if (line) {
    h.said = (h.said ?? '') + line.mark;
    told.marks += line.mark;
  }
}

export type LifeKind = keyof typeof LIFE;

/** Something ordinary or terrible happened. Tries each likely teller until one has words for it. */
export function rememberLife(
  h: Household, kind: LifeKind, tellers: Person[], at: Circumstances, city: GameState, told: Told, d: Dice,
  slots?: Record<string, string>,
): boolean {
  for (const p of tellers) {
    // Someone who has just lost a trade speaks as the person they were last week.
    const s = speaker(h, slots?.work ? { ...p, work: slots.work } : p, at, city, { anyone: '1', ...slots });
    const lines = bank(kind, LIFE[kind]);
    const line = choose(lines, s, told.marks, d);
    if (!line) continue;
    keep(h, p, { year: city.year, text: fill(line.text, s, d), feeling: line.feeling }, line, told);
    return true;
  }
  return false;
}

/** Head first, but anyone old enough to notice may be the one who remembers. */
function tellersOf(h: Household, city: GameState, d: Dice): Person[] {
  const able = living(h).filter((p) => ageIn(p, city.year) >= 6);
  return able
    .map((p) => ({ p, order: d.roll() * (p.head ? 0.7 : ageIn(p, city.year) < 14 ? 0.75 : 1) + p.memories.length * 0.12 }))
    .sort((a, b) => a.order - b.order)
    .map((x) => x.p);
}

interface Felt { law: Law; clause: LawClause; strength: number; fresh: boolean }

function feltHere(h: Household, before: GameState, city: GameState, at: Circumstances): Felt[] {
  const felt: Felt[] = [];
  for (const law of city.laws ?? []) {
    for (const clause of law.reading.clauses) {
      const strength = bite(law, clause, h.districtId, city.year, city);
      if (strength < FELT) continue;
      const old = before.laws?.find((l) => l.id === law.id);
      const start = Math.max(law.year, clause.startsYear ?? 0);
      const walkedOut = clause.instrument === 'freedom-from-bondage' && clause.push > 0;
      // The law may pass years before the door opens. They remember the door.
      if (walkedOut && h.bound) continue;
      const fresh = (walkedOut && at.justFreed !== undefined) || start >= before.year || !old || bite(old, clause, h.districtId, before.year, before) < FELT;
      felt.push({ law, clause, strength, fresh });
    }
  }
  return felt;
}

/** Laws people go on meeting afresh, year after year. The rest are news once and then only how things are. */
const COMES_ROUND: ReadonlySet<InstrumentId> = new Set([
  'quarantine', 'festivals', 'parks', 'patrols', 'curfew', 'harsh-punishment', 'fair-courts', 'doctors', 'schools', 'symbol',
]);

const knows = (h: Household, lawId: string) => h.people.some((p) => p.memories.some((m) => m.lawId === lawId));

export function rememberLaws(h: Household, before: GameState, city: GameState, at: Circumstances, quoted: Set<string>, told: Told, d: Dice): void {
  const felt = feltHere(h, before, city, at);
  if (!felt.length) return;
  const over = ({ law, clause, fresh }: Felt) => !fresh && !COMES_ROUND.has(clause.instrument)
    && city.year - Math.max(law.year, clause.startsYear ?? 0) > (clause.instrument === 'freedom-from-bondage' && clause.push > 0 ? 6 : 24);
  const open = felt.filter((f) => f.fresh || (!knows(h, f.law.id) && !over(f)));
  const pick = d.weighted(open, (f) => f.strength * (f.fresh ? 6 : 0.35));
  if (!pick) return;
  const { law, clause, strength, fresh } = pick;
  // A new law is remembered by most families it touches; an old one only now and then.
  if (!d.chance(at.justFreed ? 0.95 : fresh ? 0.55 + strength / 250 : 0.08)) return;

  let first: View | undefined;
  for (const p of tellersOf(h, city, d)) {
    const s = speaker(h, p, at, city);
    let view = viewOf(clause, s.tags);
    if (first === undefined && view !== 'watched' && d.chance(0.12)) view = 'watched';
    // The rare second memory of the same law is kept only when two of them saw it differently.
    if (first === view) continue;
    const line = choose(linesFor(clause.instrument, clause.push).filter((l) => l.view === view), s, told.marks, d);
    if (!line) continue;
    let text = fill(line.text, s, d);
    const words = quotable(law);
    if (fresh && words && !quoted.has(law.id) && ageIn(p, city.year) >= 14 && !s.tags.has('slave') && text.length < 150 && d.chance(0.4)) {
      const news = d.pick(NEWS.filter(([from, to]) => city.year >= from && city.year <= to))[2];
      text = `${news.replace('{law}', words).replace('{street}', streetOf(h.districtId, city.year, d))} ${text}`;
      quoted.add(law.id);
    }
    keep(h, p, { year: city.year, text, feeling: line.feeling, lawId: law.id }, line, told);
    if (first !== undefined || !fresh || !d.chance(0.16)) return;
    first = view;
  }
}

/** A Law came off the books since last turn, and someone here had lived by it. */
export function rememberEndings(h: Household, before: GameState, city: GameState, at: Circumstances, told: Told, d: Dice): void {
  for (const law of city.laws ?? []) {
    if (law.status === 'standing' || !knows(h, law.id)) continue;
    const end = law.events.find((e) => e.kind === 'repealed' || e.kind === 'struck-down' || e.kind === 'dead-letter');
    if (!end || end.year < before.year || end.year >= city.year || !d.chance(0.55)) continue;
    const clause = law.reading.clauses[0];
    if (!clause) continue;
    for (const p of tellersOf(h, city, d)) {
      const s = speaker(h, p, at, city);
      const line = choose(bank('ended', ENDED).filter((l) => l.view === viewOf(clause, s.tags)), s, told.marks, d);
      if (!line) continue;
      keep(h, p, { year: city.year, text: fill(line.text, s, d), feeling: line.feeling, lawId: law.id }, line, told);
      return;
    }
  }
}

export function rememberIncidents(h: Household, before: GameState, city: GameState, at: Circumstances, told: Told, d: Dice): void {
  for (const event of city.incidents?.log ?? []) {
    if (event.districtId !== h.districtId || event.year < before.year) continue;
    if (h.people.some((p) => p.memories.some((m) => m.incidentId === event.incidentId && m.year >= event.year))) continue;
    const found = INCIDENT_LINES.find(([pattern]) => pattern.test(event.incidentId.toLowerCase()));
    if (!found || !d.chance(0.8)) continue;
    for (const p of tellersOf(h, city, d)) {
      const s = speaker(h, p, at, city, { anyone: '1' });
      const line = choose(bank(found[0].source, found[1]), s, told.marks, d);
      if (!line) continue;
      keep(h, p, { year: city.year, text: fill(line.text, s, d), feeling: line.feeling, incidentId: event.incidentId }, line, told);
      return;
    }
  }
}

/** The story of how they came. Some were here long before 1682, but it is told by whoever was grown by then. */
export const isBeginning = (m: Memory, h: Household) => (m.since ?? m.year) <= Math.max(h.arrived, 1681) + 1;

/** How much a memory is worth keeping when there is only room for a few. */
export function worth(m: Memory, h: Household, year: number): number {
  return (
    (m.lawId ? 3 : 0) + (m.by ? 1.5 : 0) + (isBeginning(m, h) ? 8 : 0) +
    (m.feeling === 'grieving' ? 1 : m.feeling === 'proud' ? 0.6 : 0) + Math.max(0, 4 - (year - m.year) / 7)
  );
}

function relation(h: Household, listener: Person, gone: Person): string | undefined {
  const up = (child: Person) => h.people.filter((p) => child.parentId && (p.id === child.parentId || p.id === h.people.find((q) => q.id === child.parentId)?.spouseId));
  if (up(listener).some((p) => p.id === gone.id)) return gone.woman ? 'mother' : 'father';
  for (const parent of up(listener)) {
    if (up(parent).some((p) => p.id === gone.id)) return gone.woman ? 'grandmother' : 'grandfather';
    if (parent.parentId && parent.parentId === gone.parentId) return gone.woman ? 'aunt' : 'uncle';
  }
  return undefined;
}

const QUOTED = /“([^”]+)”$/;

/** When someone dies, the family carries on the oldest thing they had, and perhaps the best thing of their own. */
export function handDown(h: Household, gone: Person, city: GameState, at: Circumstances, told: Told, d: Dice): void {
  const beginning = gone.memories.find((m) => isBeginning(m, h));
  const rest = gone.memories.filter((m) => m !== beginning);
  const next = d.weighted(rest, (m) => worth(m, h, m.year) ** 2);
  for (const story of [beginning, next]) if (story) tell(h, gone, story, city, at, told, d);
}

function tell(h: Household, gone: Person, story: Memory, city: GameState, at: Circumstances, told: Told, d: Dice): void {
  const { year } = city;
  const listeners = living(h).filter((p) => ageIn(p, year) >= 7 && relation(h, p, gone));
  const listener = d.weighted(listeners, (p) => (p.head ? 1.3 : 1) + (ageIn(p, year) < 40 ? 1 : 0));
  if (!listener) return;
  const old = QUOTED.exec(story.text)?.[1];
  // How they came is told for centuries. A great law or a great loss lasts a few lifetimes, a cradle one.
  const great = story.feeling === 'grieving';
  if (!d.chance(isBeginning(story, h) ? 0.97 : story.lawId ? (old ? 0.8 : 0.95) : great ? (old ? 0.5 : 0.85) : old ? 0.15 : 0.4)) return;
  const words = old ?? story.text;
  const since = story.since ?? story.year;
  const who = relation(h, listener, gone)!;
  const teller = story.by ?? firstName(gone);
  const generations = Math.max(2, Math.round((year - since) / 27));
  const s = speaker(h, listener, at, city, {
    anyone: '1',
    who: `my ${who} ${firstName(gone)}`,
    whose: `my ${who}’s`,
    first: teller,
    far: `${inWords(generations)} generations back`,
  });
  const frames = (old ? bank('far', TOLD_FAR) : bank('near', TOLD_NEAR))
    // Most ways of telling suit any story. One marked grieving or proud waits for a story of that kind.
    .filter((f) => f.feeling === 'worn' || f.feeling === story.feeling);
  // There are only so many ways to say it. Use a new one if any is left, then one this family has not used.
  const frame = choose(frames, s, told.marks, d) ?? choose(frames, s, h.said ?? '', d) ?? choose(frames, s, '', d);
  if (!frame) return;
  h.said = (h.said ?? '') + frame.mark;
  told.marks += frame.mark;
  gone.memories = gone.memories.filter((m) => m !== story);
  listener.memories = [...listener.memories, {
    year,
    text: `${fill(frame.text, s, d)} “${words}”`,
    feeling: story.feeling,
    ...(story.lawId ? { lawId: story.lawId } : {}),
    by: teller,
    since,
  }];
}
