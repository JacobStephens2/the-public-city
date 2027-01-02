import { clamp, pickFor, rollFor, round1 } from '../rng';
import type { AutonomousCivicEvent, Cohort, District, DistrictId, GameState } from '../types';
import { ensureCivics } from './civics';
import { clauseRuns, foresee, foreseenMoney, type Moves } from './forces';
import { MECHANISMS } from './mechanisms';
import { byYear } from './scope';
import { loudness, weigh, type Weighing } from './stakes';
import { clearestMark, foretell, lower, placeName, tellRecord, upper, whyIdle, wordsFor } from './telling';
import type { Law, LawClause, LawEvent, LawProposal, LawReading } from './types';

const draft = (state: GameState, text: string, reading: LawReading): Law => ({
  id: `law-${state.eraId}-${state.turn}-${(state.laws ?? []).length}`, text, year: state.year, reading, status: 'standing',
  support: 50, compliance: 100, resistance: 0, force: 1, events: [],
});
const hardest = (reading: LawReading) => Math.max(0, ...reading.clauses.map((c) => Math.abs(c.push)));
const mainClause = (reading: LawReading): LawClause => [...reading.clauses].sort((a, b) => Math.abs(b.push) - Math.abs(a.push))[0];
const dodge = (reading: LawReading) =>
  Math.max(0, ...reading.clauses.map((c) => (MECHANISMS[c.instrument]?.dodge ?? 8) * Math.abs(c.push) / 100));
const quoted = (law: Law) => `"${law.reading.title}"`;

/** The city as `proposeLaw` sees it: a copy with conditions filled in, so older saves can be weighed too. */
function withCivics(state: GameState): GameState {
  if (Object.values(state.districts).every((d) => d.civics && d.cohorts.every((c) => c.franchise !== undefined))) return state;
  const districts = { ...state.districts };
  for (const d of Object.values(districts)) districts[d.id] = { ...d, cohorts: d.cohorts.map((c) => ({ ...c })) };
  const copy = { ...state, districts };
  ensureCivics(copy);
  return copy;
}

function whyBlocked(state: GameState, text: string | undefined, reading: LawReading, cost: number): string | undefined {
  if (reading.kind === 'not-a-law') return reading.reply ?? 'The clerk cannot make a law out of this.';
  if (!reading.clauses.some((c) => MECHANISMS[c.instrument] && c.push)) return 'The clerk cannot find a rule in this.';
  if (state.failure) return 'You no longer govern this city.';
  if (state.pendingInflection) return 'The city is waiting for your answer to another question first.';
  if (state.eraComplete) return 'This Era is over. Sign it in the next one.';
  if (text && state.laws?.some((l) => l.status === 'standing' && l.text.trim().toLowerCase() === text.trim().toLowerCase())) return 'This law is already on the books.';
  if (state.politicalCapital < cost) return `Signing this takes ${cost} Political Capital. You have ${state.politicalCapital}.`;
  return undefined;
}

/** How many in a hundred obey a Law on the day it is signed. */
const firstObedience = (reading: LawReading, support: number, verdict: Weighing) =>
  round1(clamp(70 + (support - 50) * 0.35 - dodge(reading) * 0.5 - Math.max(0, verdict.anger - verdict.harm * 90) * 0.15, 40, 92));

/** Weighs a Reading against the city as it stands. Changes nothing. */
export function proposeLaw(input: GameState, reading: LawReading): LawProposal {
  const state = withCivics(input);
  if (reading.kind === 'not-a-law' || !reading.clauses.length) {
    return { reading, support: 0, politicalCost: 0, treasuryPerTurn: 0, legitimacyCost: 0, gains: [], loses: [], effects: [], blocked: whyBlocked(state, undefined, reading, 0) };
  }
  const law = draft(state, '', reading);
  const verdict = weigh(state, law);
  const politicalCost = reading.kind === 'symbolic' || reading.clauses.every((c) => c.instrument === 'symbol') ? 1
    : 1 + Number(hardest(reading) >= 60) + Number(reading.clauses.length >= 3) + Number(verdict.support < 50) + Number(verdict.support < 32);
  const seen = foresee(state, law, 4);
  // Money told is money that people who obey will really pay.
  const treasuryPerTurn = Math.round((foreseenMoney(state, seen) * firstObedience(reading, verdict.support, verdict)) / 100);
  return {
    reading,
    support: verdict.support,
    politicalCost,
    treasuryPerTurn,
    legitimacyCost: verdict.support < 50 ? Math.max(1, Math.round((50 - verdict.support) * 0.32)) : 0,
    gains: verdict.stakes.filter((s) => s.stake > 0),
    loses: verdict.stakes.filter((s) => s.stake < 0),
    effects: foretell(state, reading, seen, foresee(state, law, 20), treasuryPerTurn),
    blocked: whyBlocked(state, undefined, reading, politicalCost),
  };
}

const setLegitimacy = (state: GameState, value: number): GameState => {
  const stewardLegitimacy = round1(clamp(value, 0, 100));
  return { ...state, stewardLegitimacy, portrait: { ...state.portrait, stewardLegitimacy } };
};

const crowd = (state: GameState, verdict: Weighing, side: 1 | -1, roll: string, tired?: DistrictId): { c: Cohort; d: District } | null => {
  const at = new Map(Object.values(state.districts).flatMap((d) => d.cohorts.map((c) => [c.id, { c, d }] as const)));
  const pool = verdict.stakes
    .filter((s) => s.stake * side > 8 && at.has(s.id) && s.districtId !== tired)
    .map((s) => ({ ...at.get(s.id)!, weight: Math.abs(s.stake) * Math.sqrt(loudness(at.get(s.id)!.c)) }))
    .sort((a, b) => b.weight - a.weight).slice(0, 4);
  return pool.length ? pickFor(state.rngState, roll, pool, (x) => x.c.id) : null;
};

const fill = (line: string, who: string, place: string) => upper(line.replaceAll('{who}', who).replaceAll('{place}', place).replace(/\b([Aa]) (?=[AEIO])/g, '$1n '));
const howManyOf10 = (n: number) => `${clamp(Math.round(n / 10), 0, 10)} in 10`;

/** Signs a law. Returns the same state if it is blocked. */
export function enactLaw(input: GameState, text: string, reading: LawReading): GameState {
  const proposal = proposeLaw(input, reading);
  if (proposal.blocked || whyBlocked(input, text, reading, proposal.politicalCost)) return input;
  const state = withCivics(input);
  const law = draft(state, text, reading);
  const verdict = weigh(state, law);
  law.support = proposal.support;
  law.resistance = round1(verdict.anger * 0.7);
  law.compliance = firstObedience(reading, proposal.support, verdict);
  const starts = Math.min(...reading.clauses.map((c) => c.startsYear ?? state.year));
  const gladdest = proposal.gains.find((s) => s.districtId);
  const sorest = proposal.loses.find((s) => s.districtId);
  const where = (id?: LawEvent['districtId']) => (id ? placeName(state.districts[id]) : 'the city');
  const reaction = [
    gladdest && `${gladdest.label} in ${where(gladdest.districtId)} are glad: ${lower(gladdest.reason)}.`,
    sorest && `${sorest.label} in ${where(sorest.districtId)} are not: ${lower(sorest.reason)}.`,
  ].filter(Boolean).join(' ');
  law.events = [{
    year: state.year, kind: 'enacted', districtId: (sorest ?? gladdest)?.districtId,
    headline: `${quoted(law)} is law`,
    detail: `About ${howManyOf10(proposal.support)} of the people who get a say are for it. ${reaction}${starts > state.year ? ` It begins in ${starts}.` : ''}`.trim(),
  }];
  const feelings = new Map(verdict.stakes.map((s) => [s.id, s.stake]));
  return setLegitimacy({
    ...state,
    politicalCapital: state.politicalCapital - proposal.politicalCost,
    factions: state.factions.map((f) => ({ ...f, legitimacy: round1(clamp(f.legitimacy + (feelings.get(f.id) ?? 0) * 0.1, 0, 100)) })),
    laws: [...(state.laws ?? []), law],
  }, state.stewardLegitimacy - proposal.legitimacyCost);
}

const change = (state: GameState, id: string, edit: (law: Law) => Law): GameState =>
  ({ ...state, laws: state.laws!.map((l) => (l.id === id ? edit(l) : l)) });
const record = (law: Law, event: LawEvent): Law => ({ ...law, events: [event, ...law.events].slice(0, 24) });

/** Takes a law off the books. The people it helped lose it, and they remember who took it away. */
export function repealLaw(state: GameState, lawId: string): GameState {
  const law = state.laws?.find((l) => l.id === lawId && l.status === 'standing');
  if (!law || state.failure) return state;
  const verdict = weigh(withCivics(state), law);
  const loser = crowd(withCivics(state), verdict, 1, `repeal-${law.id}`);
  const cost = law.support > 50 ? Math.round((law.support - 50) * 0.25) : -Math.round((50 - law.support) * 0.08);
  const next = change(state, lawId, (l) => record({ ...l, status: 'repealed', resistance: 0 }, {
    year: state.year, kind: 'repealed', districtId: loser?.d.id,
    headline: loser ? `${loser.c.label} of ${placeName(loser.d)} lose ${quoted(l)}` : `${quoted(l)} is off the books`,
    detail: `It stood for ${state.year - l.year} years. ${loser ? 'They had built their lives around it.' : 'Few people miss it.'} Its marks on the city will fade slowly.`,
  }));
  return setLegitimacy(next, state.stewardLegitimacy - cost);
}

/** Softening lowers force and resistance; enforcing spends Political Capital to raise compliance. */
export function answerLaw(state: GameState, lawId: string, answer: 'soften' | 'enforce'): GameState {
  const law = state.laws?.find((l) => l.id === lawId && l.status === 'standing');
  if (!law || state.failure) return state;
  if (answer === 'soften') {
    if (law.force <= 0.3) return state;
    return change(state, lawId, (l) => record({
      ...l, force: Math.max(0.3, Math.round(l.force * 70) / 100), resistance: round1(l.resistance * 0.6), compliance: round1(clamp(l.compliance + 5, 0, 97)),
    }, { year: state.year, kind: 'softened', headline: `You soften ${quoted(l)}`, detail: 'It asks less of people now. The anger eases, and so does what the law can do.' }));
  }
  if (state.politicalCapital < 1) return state;
  return change({ ...state, politicalCapital: state.politicalCapital - 1 }, lawId, (l) => record({
    ...l, compliance: round1(clamp(l.compliance + 14, 0, 97)), resistance: round1(clamp(l.resistance + 6, 0, 100)),
  }, { year: state.year, kind: 'enforced', headline: `You send constables to enforce ${quoted(l)}`, detail: 'More people obey it. Those who hated it hate it more.' }));
}

/** Constables can only watch so much. Each standing Law past the first leaves every Law a little less obeyed. */
const LAWS_WATCHED = 1;
const UNWATCHED = 9;
const COOLDOWN: Partial<Record<LawEvent['kind'], number>> = { protest: 7, evasion: 9, defense: 16 };
/** How often judges anywhere in the city will throw out a rule that goes too far, by year. */
const JUDGES: [number, number][] = [[1682, 0.015], [1780, 0.03], [1850, 0.05], [1900, 0.08], [1950, 0.14], [1970, 0.2], [2050, 0.22]];
const ANNIVERSARIES = [10, 25, 50, 100, 200, 300];

function courtRisk(state: GameState, law: Law, others: readonly Law[], step: number): number {
  const worst = Math.max(0, ...law.reading.clauses.filter((c) => clauseRuns(c, state.year)).map((c) =>
    (MECHANISMS[c.instrument]?.courts[c.push > 0 ? 0 : 1] ?? 0.1) ** 1.5 * (Math.abs(c.push) * law.force / 100) ** 2.5));
  const cowed = others.some((o) => o.status === 'standing' && o.reading.clauses.some((c) =>
    (c.instrument === 'steward-power' && c.push > 40) || (c.instrument === 'fair-courts' && c.push < -40)) && o !== law) ? 0.35 : 1;
  return clamp(byYear(JUDGES, state.year) * worst * (0.6 + law.resistance / 80) * cowed * (step / 2), 0, 0.5);
}

/** One turn in the life of every Law: feeling shifts, obedience shifts, and some of it makes news. Edits the draft it is given. */
export function liveWithLaws(state: GameState, step: number, moves: Moves, spent: Map<string, number>): LawEvent[] {
  const news: LawEvent[] = [];
  if (!state.laws?.length) return news;
  const luck = state.rngState;
  let loud = 0;
  const laws = state.laws.map((l) => ({ ...l, quiet: { ...l.quiet } }));
  state.laws = laws;

  const crowded = Math.min(45, Math.max(0, laws.filter((l) => l.status === 'standing').length - LAWS_WATCHED) * UNWATCHED);

  laws.forEach((law, index) => {
    if (law.status !== 'standing') return;
    const age = state.year - law.year;
    const main = mainClause(law.reading);
    const words = wordsFor(main);
    const say = (event: Omit<LawEvent, 'year'>) => {
      const full = { year: state.year, ...event };
      law.events = [full, ...law.events].slice(0, 24);
      law.quiet![event.kind] = state.year;
      news.push(full);
    };

    if (law.reading.clauses.every((c) => c.endsYear !== undefined && state.year >= c.endsYear)) {
      law.status = 'repealed';
      say({ kind: 'milestone', headline: `${quoted(law)} runs its course`, detail: `It was written to end in ${Math.max(...law.reading.clauses.map((c) => c.endsYear!))}, and it has.` });
      return;
    }
    if (!law.reading.clauses.some((c) => clauseRuns(c, state.year))) return;

    // Feeling moves slowly, so each Law is weighed every other turn, and whenever it makes news.
    let weighed: Weighing | undefined;
    const verdictNow = () => (weighed ??= weigh(state, law));
    const due = law.quiet!.milestone === undefined || (state.turn + index) % 2 === 0;
    // People get used to a rule that does no great harm. They do not get used to cruelty.
    const harm = due ? verdictNow().harm : (law.harm ?? 0);
    const habit = Math.min(14, age * 0.35) * (1 - Math.min(1, harm * 5));
    if (due) {
      const { support, anger } = verdictNow();
      law.harm = Math.round(harm * 1000) / 1000;
      law.support = round1(law.support + (clamp(support + habit, 0, 100) - law.support) * 0.5);
      law.resistance = round1(clamp(law.resistance + (anger * (1 - habit / 30) - law.resistance) * 0.44, 0, 100));
    }
    const watch = Object.values(state.districts).filter((d) => d.policingMode === 'disciplinary').length * 0.6;
    const goal = clamp(90 - dodge(law.reading) * 0.75 - Math.max(0, law.resistance - harm * 65) * 0.5 + habit * 0.6 + watch - crowded - (state.treasury < -20 ? 15 : 0), 5, 97);
    law.compliance = round1(clamp(law.compliance + (goal - law.compliance) * 0.22, 0, 97));

    const place = (d?: District) => (d ? placeName(d) : 'the city');
    const ready = (kind: LawEvent['kind']) => state.year - (law.quiet![kind] ?? -Infinity) >= (COOLDOWN[kind] ?? 0);

    // The first turn a Law runs, the city can point at something it did.
    if (law.quiet!.milestone === undefined) {
      const mark = clearestMark(state, law, moves, spent.get(law.id) ?? 0);
      if (mark) {
        const d = mark.districtId ? state.districts[mark.districtId] : undefined;
        say({
          kind: 'milestone', districtId: mark.districtId,
          headline: d && mark.lever !== 'budget' ? `First sign of ${quoted(law)} in ${place(d)}: ${mark.text}` : `First sign of ${quoted(law)}: ${mark.text}`,
          detail: `That is because ${mark.why}.`,
        });
      } else {
        const why = whyIdle(state, law, laws) ?? (law.compliance < 45 ? `Only ${howManyOf10(law.compliance)} people obey it so far.` : 'What it asks for is close to how people already live, or it needs more years to show.');
        say({ kind: 'milestone', headline: `${quoted(law)} has changed nothing yet`, detail: why });
      }
      return;
    }

    if (age >= 4 && rollFor(luck, `court-${law.id}-${law.reading.title}`) < courtRisk(state, law, laws, step)) {
      const loser = crowd(state, verdictNow(), -1, `court-who-${law.id}`);
      law.status = 'struck-down';
      say({
        kind: 'struck-down', districtId: loser?.d.id,
        headline: `Judges throw out ${quoted(law)}`,
        detail: loser ? `${loser.c.label} of ${place(loser.d)} took it to court and won, ${age} years after you signed it.` : `They say it goes too far. It stood for ${age} years.`,
      });
      return;
    }
    if (age >= 6 && law.compliance < 22) {
      const loser = crowd(state, verdictNow(), -1, `dead-${law.id}`);
      law.status = 'dead-letter';
      say({
        kind: 'dead-letter', districtId: loser?.d.id,
        headline: loser ? `Nobody in ${place(loser.d)} obeys ${quoted(law)} any more` : `Nobody obeys ${quoted(law)} any more`,
        detail: 'It is still in the book. The constables have stopped mentioning it.',
      });
      return;
    }
    const birthday = ANNIVERSARIES.find((n) => age >= n && age - step < n);
    if (birthday) {
      const [, first] = tellRecord(state, law);
      say({ kind: 'milestone', headline: `${birthday} years of ${quoted(law)}`, detail: first ?? `About ${howManyOf10(law.compliance)} people obey it.` });
      return;
    }
    if (loud >= 2) return;

    const protest = clamp((law.resistance - 14) / 95, 0, 0.6) * (step / 2);
    if (ready('protest') && rollFor(luck, `protest-${law.id}`) < protest) {
      const who = crowd(state, verdictNow(), -1, `protest-who-${law.id}`, law.events.find((x) => x.kind === 'protest')?.districtId);
      if (who) {
        loud++;
        who.d.anomie = round1(clamp(who.d.anomie + 3, 2, 95));
        if (state.stewardLegitimacy > 28) state.stewardLegitimacy = round1(state.stewardLegitimacy - 1);
        law.compliance = round1(Math.max(0, law.compliance - 3));
        const why = verdictNow().stakes.find((s) => s.id === who.c.id)?.reason;
        say({
          kind: 'protest', districtId: who.d.id, headline: fill(words.fight, who.c.label, place(who.d)),
          detail: `They are against ${quoted(law)}${why ? `. ${why}` : ''}. ${howManyOf10(100 - law.support)} people with a say agree with them.`,
        });
        return;
      }
    }
    const slip = clamp((78 - law.compliance) / 150 + dodge(law.reading) / 220, 0, 0.4) * (step / 2);
    if (ready('evasion') && rollFor(luck, `evasion-${law.id}`) < slip) {
      const settled = Object.values(state.districts).filter((d) => d.settled && d.cohorts.length);
      const losing = crowd(state, verdictNow(), -1, `evasion-who-${law.id}`);
      const d = losing?.d ?? pickFor(luck, `evasion-where-${law.id}`, settled, (x) => x.id);
      loud++;
      law.compliance = round1(Math.max(0, law.compliance - 2));
      say({ kind: 'evasion', districtId: d.id, headline: fill(words.dodge, losing?.c.label ?? 'People', place(d)), detail: `${quoted(law)} is on the books. About ${howManyOf10(law.compliance)} people obey it.` });
      return;
    }
    if (age >= 6 && law.resistance >= 9 && ready('defense') && rollFor(luck, `defense-${law.id}`) < 0.14 * (step / 2)) {
      const who = crowd(state, verdictNow(), 1, `defense-who-${law.id}`);
      if (who) {
        loud++;
        law.resistance = round1(law.resistance * 0.8);
        who.d.solidarity = round1(clamp(who.d.solidarity + 2, 5, 98));
        const why = verdictNow().stakes.find((s) => s.id === who.c.id)?.reason;
        say({ kind: 'defense', districtId: who.d.id, headline: `${who.c.label} of ${place(who.d)} stand up for ${quoted(law)}`, detail: `Its enemies tried to have it struck from the book. ${why ? `${why}, and they mean to keep it that way.` : 'They would not let it go.'}` });
      }
    }
  });
  return news;
}

/** Law news as pins on the map, in the shape the rest of the city's news already has. */
export function asCivicEvents(state: GameState, news: readonly LawEvent[]): AutonomousCivicEvent[] {
  return news.filter((n) => n.districtId).slice(0, 2).map((n, i) => ({
    id: `law-news-${state.turn}-${i}-${n.districtId}`, districtId: n.districtId!, kind: n.kind === 'protest' || n.kind === 'evasion' ? 'tension' : 'grassroots',
    headline: n.headline, detail: n.detail, deltaLabel: n.kind === 'protest' ? 'Anomie +3 · Legitimacy −1' : n.kind === 'defense' ? 'Sol +2' : 'Law',
  }));
}

