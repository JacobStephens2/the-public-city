import { residentsLabel } from '../campaign/population';
import { usualCivics } from './civics';
import { clauseRuns, narrowTo, type Moves, type Push, taxes } from './forces';
import { MECHANISMS, type Lever } from './mechanisms';
import { clauseShare, placeDistricts } from './scope';
import { LEVER_WORDS, WORDS, type RuleWords } from './words';
import type { Cohort, District, DistrictId, GameState } from '../types';
import type { Law, LawClause, LawGroup, LawReading } from './types';

export const placeName = (d: District): string => d.name.replace(/\s*\([^)]*\)$/, '');
export const lower = (s: string): string => s.charAt(0).toLowerCase() + s.slice(1);
export const upper = (s: string): string => s.charAt(0).toUpperCase() + s.slice(1);
export const money = (state: GameState, n: number): string => `${state.currencySymbol}${Math.abs(Math.round(n)).toLocaleString('en-US')}`;

export const wordsFor = (clause: LawClause): RuleWords => WORDS[clause.instrument][clause.push > 0 ? 'more' : 'less'];

const average = (cohorts: Cohort[], value: (c: Cohort) => number) => {
  const n = cohorts.reduce((s, c) => s + c.population, 0) || 1;
  return cohorts.reduce((s, c) => s + value(c) * c.population, 0) / n;
};

/** Where a number stands now, for one District or the whole city. */
function level(state: GameState, lever: Lever, d?: District): number {
  const some = d ? [d] : Object.values(state.districts);
  const cohorts = some.flatMap((x) => x.cohorts);
  const over = (value: (x: District) => number) => {
    const n = some.reduce((s, x) => s + x.cohorts.reduce((t, c) => t + c.population, 0), 0) || 1;
    return some.reduce((s, x) => s + value(x) * x.cohorts.reduce((t, c) => t + c.population, 0), 0) / n;
  };
  switch (lever) {
    case 'burden': return average(cohorts, (c) => c.rentBurden);
    case 'wage': return average(cohorts, (c) => c.wages);
    case 'material': return average(cohorts, (c) => c.flourishing.materialSecurity);
    case 'health': return average(cohorts, (c) => c.flourishing.bodilyHealth);
    case 'belong': return average(cohorts, (c) => c.flourishing.socialBelonging);
    case 'dignity': return average(cohorts, (c) => c.flourishing.dignityInclusion);
    case 'voice': return average(cohorts, (c) => c.flourishing.civicVoice);
    case 'access': return average(cohorts, (c) => c.institutionalAccess);
    case 'exclusion': return average(cohorts, (c) => c.statusExclusion);
    case 'vote': return average(cohorts, (c) => c.franchise ?? 0);
    case 'rent': return over((x) => x.landRent);
    case 'quality': return over((x) => x.housingQuality);
    case 'anomie': return over((x) => x.anomie);
    case 'solidarity': return over((x) => x.solidarity);
    case 'sphere': return over((x) => x.publicSphere);
    case 'trust': return over((x) => x.plausibilityStructure);
    case 'separation': return over((x) => x.segregationIndex);
    case 'safety': case 'sanitation': case 'learning': case 'ownership': return over((x) => (x.civics ?? usualCivics(x, state.year))[lever]);
    default: return 0;
  }
}

const SCORE: Partial<Record<Lever, string>> = {
  material: 'having enough to live on', health: 'Bodily Health', belong: 'Social Belonging', dignity: 'how people are treated', voice: 'Civic Voice',
  access: 'open doors', rent: 'the price of land', quality: 'the state of the houses', anomie: 'Anomie', solidarity: 'neighbors helping neighbors',
  sphere: 'different people meeting', trust: 'trust in the city\'s order', separation: 'living apart', safety: 'safe streets',
  sanitation: 'clean water and streets', learning: 'schooling', exclusion: 'being shut out',
};

/** One plain clause with a real number in it, or nothing if the shift is too small to see. */
function tellNumber(state: GameState, lever: Lever, shift: number, d?: District, fine = false): string | null {
  // Small first steps are told to one decimal place.
  const whole = (n: number) => (fine ? Math.round(n * 10) / 10 : Math.round(n));
  // People, their homes and their jobs are told as residents, the way every screen counts them.
  const heads = (n: number) => residentsLabel(state, Math.abs(n));
  const count = (n: number, one: string, many: string) => `${heads(n)} ${n > 0 ? 'more' : 'fewer'} ${heads(n) === '1' ? one : many}`;
  const now = level(state, lever, d);
  const before = Math.max(0, now - shift);
  switch (lever) {
    case 'burden': return whole(now) === whole(before) ? null : `rent takes ${whole(now)} of every 100 people earn, not ${whole(before)}`;
    case 'vote': return whole(now) === whole(before) ? null : `${whole(now)} in every 100 grown people may vote, not ${whole(before)}`;
    case 'ownership': return whole(now) === whole(before) ? null : `${whole(now)} in every 100 families own their home, not ${whole(before)}`;
    case 'wage': {
      const pct = whole((shift / Math.max(10, before)) * 100);
      return pct ? `pay is ${Math.abs(pct)}% ${pct > 0 ? 'higher' : 'lower'}` : null;
    }
    case 'homes': return heads(shift) !== '0' ? `there is room for ${count(shift, 'person', 'people')}` : null;
    case 'jobs': return heads(shift) !== '0' ? `there ${heads(shift) === '1' ? 'is' : 'are'} ${count(shift, 'job', 'jobs')}` : null;
    case 'people': return heads(shift) !== '0' ? `${count(shift, 'person lives', 'people live')} here` : null;
    case 'budget': return Math.round(shift) ? `it has ${shift > 0 ? 'brought in' : 'cost'} ${money(state, shift)}` : null;
    case 'patronage': case 'inertia': case 'capital': return null;
    case 'standing': return whole(shift) ? `your Legitimacy is ${Math.abs(whole(shift))} ${shift > 0 ? 'higher' : 'lower'}` : null;
    default: {
      if (whole(now) === whole(before)) return null;
      return `${SCORE[lever]} scores ${whole(now)} out of 100, not ${whole(before)}`;
    }
  }
}

/** True where a rule only touches the pay of owners, so that nobody reads it as everyone's pay. */
const ownersOnly = (clause: LawClause, shift: number) =>
  MECHANISMS[clause.instrument].effects.every((e) => e.lever !== 'wage' || e.target === 'rich' || Math.sign(clause.push > 0 ? e.plus : e.minus) !== Math.sign(shift));

const reasonFor = (law: Law | { reading: LawReading }, lever: Lever, shift: number): string | undefined => {
  // The clause that most likely moved it: right lever, right direction, hardest push.
  const fits = law.reading.clauses
    .map((clause) => {
      const m = MECHANISMS[clause.instrument];
      const size = m ? m.effects.reduce((s, e) => s + (e.lever === lever ? (clause.push > 0 ? e.plus : e.minus) : 0), 0) * Math.abs(clause.push) : 0;
      return { clause, why: m && wordsFor(clause).why[lever], size };
    })
    .filter((x) => x.why && !(lever === 'wage' && ownersOnly(x.clause, shift)) && Math.sign(x.size) === Math.sign(shift))
    .sort((a, b) => Math.abs(b.size) - Math.abs(a.size));
  return fits[0]?.why;
};

export interface Mark { lever: Lever; shift: number; districtId?: DistrictId; text: string; why: string }

/** The clearest thing a Law did this turn in one District, with its number and its reason. */
export function clearestMark(state: GameState, law: Law, moves: Moves, spent: number, fine = false): Mark | null {
  let best: (Mark & { score: number }) | null = null;
  for (const [lever, places] of moves.get(law.id) ?? []) {
    for (const [place, shift] of places) {
      if (place === 'city') continue;
      const why = reasonFor(law, lever, shift);
      const text = why && tellNumber(state, lever, shift, state.districts[place], fine);
      if (!why || !text) continue;
      const order = primaryOrder(law, lever);
      const score = (Math.abs(shift) / LEVER_WORDS[lever].worth) * (order === 0 ? 3 : order === 1 ? 1.8 : order === 2 ? 1.3 : 1);
      if (!best || score > best.score) best = { lever, shift, districtId: place, text, why, score };
    }
  }
  if (best) return best;
  const why = reasonFor(law, 'budget', spent);
  const text = why && tellNumber(state, 'budget', spent);
  if (!why || !text) return fine ? null : clearestMark(state, law, moves, spent, true);
  const reach = law.reading.clauses.map((c) => placeDistricts(state, c.where));
  const most = Object.values(state.districts).filter((d) => reach.some((ids) => ids.has(d.id))).sort((a, b) => taxes(state, b) - taxes(state, a))[0];
  return { lever: 'budget', shift: spent, districtId: most?.id, text: most ? `${text}, the largest part ${spent > 0 ? 'from' : 'in'} ${placeName(most)}` : text, why };
}

function primaryOrder(law: Law, lever: Lever): number {
  return Math.min(9, ...law.reading.clauses.map((c) => {
    const i = Object.keys(wordsFor(c).why).indexOf(lever);
    return i < 0 ? 9 : i;
  }));
}

/** Why a Law is doing nothing, if it is. */
export function whyIdle(state: GameState, law: { reading: LawReading; force?: number; compliance?: number }, others: readonly Law[] = []): string | null {
  const reasons: string[] = [];
  for (const clause of law.reading.clauses) {
    const m = MECHANISMS[clause.instrument];
    const sign = clause.push > 0 ? 1 : -1;
    if (clause.startsYear && state.year < clause.startsYear) { reasons.push(`It does not begin until ${clause.startsYear}.`); continue; }
    if (!clauseRuns(clause, state.year)) { reasons.push('Its time has run out.'); continue; }
    if (m.era(state.year, sign) < 0.16) { reasons.push(wordsFor(clause).idle ?? 'It is the wrong time for it to change much.'); continue; }
    const who = narrowTo(clause, m);
    const places = placeDistricts(state, clause.where);
    const reached = Object.values(state.districts).some((d) => places.has(d.id) && d.cohorts.some((c) => clauseShare(c, who, state.era, state.year) > 0.08));
    if (!reached) { reasons.push('Nobody it names lives where it applies.'); continue; }
    const rival = others.find((o) => o.status === 'standing' && o !== law && o.reading.clauses.some((c) => c.instrument === clause.instrument && c.push * clause.push < 0));
    if (rival) reasons.push(`"${rival.reading.title}" pulls the other way.`);
  }
  return reasons.length ? [...new Set(reasons)].join(' ') : null;
}

const GROUPS: Record<LawGroup, string> = {
  landlords: 'landlords', merchants: 'merchants and owners', artisans: 'craftspeople', laborers: 'laborers', poor: 'the poor', excluded: 'people who are shut out',
  newcomers: 'newcomers', women: 'women', children: 'children', elders: 'old people', 'faith-minorities': 'smaller faiths', enslaved: 'people held in bondage', lenape: 'the Lenape',
};
const list = (names: string[]) => (names.length < 2 ? names.join('') : `${names.slice(0, -1).join(', ')} and ${names.at(-1)}`);

function scopeLine(state: GameState, clause: LawClause): string | null {
  const bits: string[] = [];
  const who = narrowTo(clause, MECHANISMS[clause.instrument]);
  if (who) bits.push(`for ${list(who.map((g) => GROUPS[g]))}`);
  if (clause.where === 'core') bits.push('in the center of the city');
  else if (clause.where === 'outer') bits.push('in the outer Districts');
  else if (clause.where === 'river') bits.push('along the river');
  else if (clause.where === 'poorest') bits.push('in the poorest Districts');
  else if (clause.where) bits.push(`in ${list(clause.where.map((id) => placeName(state.districts[id])))}`);
  if (clause.startsYear && clause.startsYear > state.year) bits.push(`from ${clause.startsYear}`);
  if (clause.endsYear) bits.push(`until ${clause.endsYear}`);
  return bits.length ? `This holds only ${bits.join(', ')}.` : null;
}

/** How far some pushes move one lever for the city as a whole, in that lever's own units. */
function cityWide(state: GameState, pushes: readonly Push[], lever: Lever): number {
  const heads = (d: District) => d.cohorts.reduce((s, c) => s + c.population, 0);
  const all = Object.values(state.districts).reduce((s, d) => s + heads(d), 0) || 1;
  return pushes.reduce((s, p) => {
    if (p.lever !== lever) return s;
    return s + p.value * (p.cohort ? p.cohort.population : p.district ? heads(p.district) : all) / all;
  }, 0);
}

const LINES_TOLD = 5;
/** Pushes on these are in percent, so a shift worth a sentence is one of this many percent. */
const PERCENTS: Partial<Record<Lever, number>> = { homes: 4, jobs: 3, people: 3 };

/**
 * What the city will do, in at most five plain sentences and what it costs. The rule itself comes
 * first, then what it changes, largest first, then where or when it does not hold.
 */
export function foretell(state: GameState, reading: LawReading, seen: readonly Push[], promised: readonly Push[], perTurn: number): string[] {
  const rules: string[] = [];
  const limits: string[] = [];
  const changes: { about: string; text: string; size: number }[] = [];
  for (const clause of [...reading.clauses].sort((a, b) => Math.abs(b.push) - Math.abs(a.push))) {
    const words = wordsFor(clause);
    const sign = clause.push > 0 ? 1 : -1;
    const m = MECHANISMS[clause.instrument];
    rules.push(words.does);
    const scope = scopeLine(state, clause);
    if (scope) limits.push(scope);
    if (m.era(Math.max(state.year, clause.startsYear ?? 0), sign) < 0.16) { limits.push(words.idle ?? 'It is the wrong time for it to change much.'); continue; }
    for (const [lever, why] of Object.entries(words.why) as [Lever, string][]) {
      const now = cityWide(state, seen, lever);
      const then = cityWide(state, promised, lever);
      const value = Math.abs(now) >= Math.abs(then) * 0.25 ? now : then;
      const fits = m.effects.some((e) => e.lever === lever && Math.sign(sign > 0 ? e.plus : e.minus) === Math.sign(value));
      if (lever === 'budget' || !value || !fits) continue;
      const phrase = lever === 'wage' && ownersOnly(clause, value) ? (value > 0 ? 'Owners earn more' : 'Owners earn less') : LEVER_WORDS[lever][value > 0 ? 'up' : 'down'];
      changes.push({
        about: lever,
        text: `${value === now ? phrase : `In time, ${lower(phrase)}`}, because ${why}.`,
        size: Math.abs(value) / (PERCENTS[lever] ?? LEVER_WORDS[lever].worth),
      });
    }
    if (words.then) changes.push({ about: words.then, text: words.then, size: 1 });
  }
  // One line for the rule, two if it has several parts, so there is room for what they change.
  const opening = [...new Set(rules)].slice(0, 2);
  const closing = [...new Set(limits)].slice(0, 2);
  // Two clauses may move the same thing. It is told once, by the first of them.
  const byLever = new Map(changes.reverse().map((c) => [c.about, c]));
  const between = [...byLever.values()].sort((a, b) => b.size - a.size)
    .slice(0, LINES_TOLD - opening.length - closing.length).map((c) => c.text);
  const told = [...opening, ...between, ...closing];

  if (perTurn) told.push(perTurn > 0 ? `It should bring in about ${money(state, perTurn)} a turn.` : `It should cost about ${money(state, perTurn)} a turn.`);
  return told;
}

/** Two to four sentences on what a Law has done so far, each with its number and its reason. */
export function tellRecord(state: GameState, law: Law): string[] {
  const years = Math.max(0, state.year - law.year);
  const age = years === 0 ? 'It was signed this year.' : `It has stood for ${years} years.`;
  const obeyed = `About ${Math.max(0, Math.round(law.compliance / 10))} in 10 people obey it.`;
  const opening = law.status === 'standing'
    ? `${age} ${obeyed}`
    : `It ${law.status === 'dead-letter' ? 'is on the books but nobody obeys it' : `was ${law.status === 'struck-down' ? 'thrown out by the judges' : 'taken off the books'}`}. What is left of its mark is fading.`;
  const marks: (Mark & { score: number; good: number })[] = [];
  const consider = (lever: Lever, shift: number) => {
    const why = reasonFor(law, lever, shift);
    const text = why && tellNumber(state, lever, shift);
    if (!why || !text) return;
    const order = primaryOrder(law, lever);
    marks.push({ lever, shift, text, why, good: LEVER_WORDS[lever].good * Math.sign(shift), score: (Math.abs(shift) / LEVER_WORDS[lever].worth) * (order === 0 ? 3 : order < 3 ? 1.5 : 1) });
  };
  for (const [lever, shift] of Object.entries(law.ledger?.shifts ?? {}) as [Lever, number][]) consider(lever, shift);
  consider('budget', law.ledger?.money ?? 0);
  marks.sort((a, b) => b.score - a.score);
  if (!marks.length) {
    const why = law.status === 'standing' ? whyIdle(state, law, state.laws) : null;
    const reason = why ?? (years < 4 ? 'It is too soon to see a change.' : law.compliance < 35 ? 'So few people obey it that nothing has moved.' : 'What it asks for is close to how people already live.');
    return [opening, `No number in the city has moved because of it. ${reason}`];
  }
  const chosen = marks.slice(0, 2);
  const other = marks.slice(2).find((m) => m.good && m.good !== chosen[0].good) ?? marks[2];
  if (other) chosen.push(other);
  return [opening, ...chosen.map((m) => {
    const without = /, not \d/.test(m.text) ? m.text.replace(/, not (\d+)/, ', against about $1 without it') : /live here|lives here|room for|jobs?$|higher$|lower$/.test(m.text) ? `${m.text} than without it` : m.text;
    return `${upper(without)}, because ${m.why}.`;
  })];
}
