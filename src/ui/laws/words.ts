import { estimateNextTurnTreasury } from '../../sim/engine';
import { peopleLabel, residentsAt } from '../../sim/campaign';
import { formatCurrency, getEraDef } from '../../sim/eras';
import type { Household, Memory, Person } from '../../sim/households/types';
import { INSTRUMENT_BY_ID } from '../../sim/laws/instruments';
import type { Law, LawClause, LawEvent, LawFuturePoint, LawFutures, LawGroup, LawProposal, LawStatus } from '../../sim/laws/types';
import type { AutonomousCivicEvent, DistrictId, GameState } from '../../sim/types';
import { shortDistrictName } from '../actionFeedback';

/** Every number a Law carries, put into words a player can say aloud. */

const GROUPS: Record<LawGroup, string> = {
  landlords: 'landlords', merchants: 'merchants', artisans: 'craftspeople', laborers: 'laborers', poor: 'the poor',
  excluded: 'people who have been shut out', newcomers: 'newcomers', women: 'women', children: 'children', elders: 'the old',
  'faith-minorities': 'minority faiths', enslaved: 'enslaved people', lenape: 'the Lenape',
};

const list = (xs: string[]) => (xs.length < 2 ? xs[0] ?? '' : `${xs.slice(0, -1).join(', ')} and ${xs[xs.length - 1]}`);
const capital = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

function placeWords(where: LawClause['where'], state: GameState): string {
  if (!where) return '';
  if (Array.isArray(where)) return `in ${list(where.map((id) => shortDistrictName(state.districts[id].name)))}`;
  return { core: 'in the center of the city', outer: 'in the outer Districts', river: 'along the river', poorest: 'in the poorest Districts' }[where];
}

/** What the clerk took one clause to mean: the kind of rule, then how far it reaches. */
export function clauseWords(c: LawClause, state: GameState): { name: string; does: string; reach: string } {
  const i = INSTRUMENT_BY_ID[c.instrument];
  const size = Math.abs(c.push);
  const strength = size >= 95 ? 'With no exceptions' : size >= 70 ? 'A sweeping rule' : size >= 40 ? 'A firm rule' : 'A light touch';
  const when = [c.startsYear && c.startsYear > state.year ? `from ${c.startsYear}` : '', c.endsYear ? `until ${c.endsYear}` : ''].filter(Boolean).join(' ');
  return {
    name: i.name,
    does: capital(c.push >= 0 ? i.more : i.less),
    reach: [strength, c.who?.length ? `for ${list(c.who.map((w) => GROUPS[w]))}` : '', placeWords(c.where, state), when].filter(Boolean).join(', '),
  };
}

/** Splits the Law so each clause's own words can be underlined where they stand. */
export function markWords(text: string, clauses: LawClause[]): { text: string; clause?: number }[] {
  const lower = text.toLowerCase();
  const spans = clauses
    .map((c, clause) => ({ clause, at: lower.indexOf(c.words.trim().toLowerCase()), length: c.words.trim().length }))
    .filter((s) => s.at >= 0 && s.length > 0)
    .sort((a, b) => a.at - b.at || b.length - a.length);
  const out: { text: string; clause?: number }[] = [];
  let i = 0;
  for (const s of spans) {
    if (s.at < i) continue;
    if (s.at > i) out.push({ text: text.slice(i, s.at) });
    out.push({ text: text.slice(s.at, s.at + s.length), clause: s.clause });
    i = s.at + s.length;
  }
  if (i < text.length) out.push({ text: text.slice(i) });
  return out;
}

export function supportWords(n: number): string {
  if (n >= 85) return 'Nearly everyone is for it';
  if (n >= 65) return 'Most people are for it';
  if (n >= 52) return 'A few more are for it than against';
  if (n >= 48) return 'The city is split down the middle';
  if (n >= 35) return 'More are against it than for it';
  if (n >= 15) return 'Most people are against it';
  return 'Almost no one is for it';
}

export function obedienceWords(n: number): string {
  if (n >= 90) return 'Nearly everyone keeps it';
  if (n <= 8) return 'Almost no one keeps it';
  return `About ${Math.max(1, Math.min(9, Math.round(n / 10)))} in 10 people keep it`;
}

/** Every figure that moved when the Steward answered a Law, and why. */
export function changeWords(before: GameState, after: GameState, lawId: string, what: 'softened' | 'enforced' | 'repealed'): string {
  const a = before.laws?.find((l) => l.id === lawId), b = after.laws?.find((l) => l.id === lawId);
  if (!a || !b) return '';
  const moved = (label: string, from: number, to: number) => {
    const d = Math.round(to) - Math.round(from);
    return d ? `${label} ${d > 0 ? 'rose' : 'fell'} by ${Math.abs(d)}` : '';
  };
  const figures = what === 'repealed' ? [] : [moved('support', a.support, b.support), moved('obedience', a.compliance, b.compliance), moved('resistance', a.resistance, b.resistance)].filter(Boolean);
  const city = [moved('Political Capital', before.politicalCapital, after.politicalCapital), moved('Legitimacy', before.stewardLegitimacy, after.stewardLegitimacy)].filter(Boolean);
  const why = { softened: 'Because the law now asks less', enforced: 'Because officers were sent', repealed: 'The law is off the books' }[what];
  const all = [...figures, ...city];
  return all.length ? `${why}, ${list(all)}.` : `${why}.`;
}

/** Printers' quotation marks, wherever the city's own news used typewriter ones. */
export const curly = (s: string): string => s.replace(/"([^"]*)"/g, '“$1”').replace(/(\w)'(\w|\b)/g, '$1’$2');

const every = (state: GameState) => { const n = getEraDef(state.eraId).yearsPerTurn; return n === 1 ? 'every year' : `every ${n === 2 ? 'two' : n} years`; };

/** The year the Treasury runs dry if nothing else changes, when that is near enough to matter. */
export function emptyChestYear(state: GameState, extraPerTurn = 0): number | null {
  // A chest that is too full leaks. That stops long before it is empty.
  const plan = estimateNextTurnTreasury(state);
  const net = plan.netDelta + plan.idleCost + extraPerTurn;
  if (net >= 0) return null;
  const year = state.year + Math.ceil(Math.max(0, state.treasury) / -net) * getEraDef(state.eraId).yearsPerTurn;
  return year - state.year <= 40 ? year : null;
}

/** What the Laws do to the Treasury, and whether it can last. Nothing to say means nothing is said. */
export function purseWords(state: GameState): { text: string; bad: boolean } | null {
  const plan = estimateNextTurnTreasury(state);
  const money = (n: number) => formatCurrency(Math.abs(Math.round(n)), state.currencySymbol);
  const dry = emptyChestYear(state);
  const laws = Math.round(plan.laws);
  const cost = laws < 0 ? `Your laws cost ${money(laws)} ${every(state)}.` : laws > 0 ? `Your laws bring in ${money(laws)} ${every(state)}.` : '';
  if (state.treasury < 0) return { bad: true, text: `The city owes ${money(state.treasury)}. ${cost || `It spends ${money(plan.netDelta)} more than it earns ${every(state)}.`}`.trim() };
  if (dry !== null && plan.netDelta <= -2) return { bad: true, text: `${cost ? `${cost} ` : ''}The city spends ${money(plan.netDelta)} more than it earns, and the chest will be empty by about ${dry}.` };
  return cost ? { bad: false, text: cost } : null;
}

export const STATUS_WORDS: Record<LawStatus, string> = {
  standing: 'In force', repealed: 'Repealed', 'struck-down': 'Struck down', 'dead-letter': 'Ignored to death',
};

/** Whether the Steward would lose the city along either road, said once and plainly. */
export function fallWords(f: Pick<LawFutures, 'fallsWith' | 'fallsWithout'>): { text: string; good: boolean } | null {
  const a = f.fallsWith?.year, b = f.fallsWithout?.year;
  if (a === undefined && b === undefined) return null;
  if (a === undefined) return { good: true, text: `Without it, and with nothing else done, the city would send you home in ${b}. With it, you stay.` };
  if (b === undefined) return { good: false, text: `With this law, and nothing else done, the city sends you home in ${a}. Without it, you stay.` };
  if (Math.abs(a - b) <= 2) return { good: false, text: `If you do nothing else, the city sends you home about ${a}, with this law or without it.` };
  return { good: a > b, text: `If you do nothing else, the city sends you home in ${a} with this law, and in ${b} without it.` };
}

export function costWords(p: LawProposal, state: GameState): string[] {
  const money = Math.round(Math.abs(p.treasuryPerTurn));
  const out = [`${p.politicalCost} of your ${state.politicalCapital} Political Capital`];
  if (money) out.push(`${formatCurrency(money, state.currencySymbol)} ${p.treasuryPerTurn < 0 ? 'out of' : 'into'} the Treasury ${every(state)}`);
  if (p.legitimacyCost > 0) out.push(`${Math.round(p.legitimacyCost)} Legitimacy, for signing against the majority`);
  return out;
}

type FigureId = 'rent' | 'floor' | 'life' | 'apart' | 'money' | 'people' | 'trust';
export interface Difference { id: FigureId; title: string; good: boolean | null; body: string; get: (p: LawFuturePoint) => number }

/** The four figures that part most between the two cities, good news and bad alike. Pass `only` to keep the same four at another year. */
export function differences(withLaw: LawFuturePoint, without: LawFuturePoint, state: GameState, only?: FigureId[]): Difference[] {
  const r = Math.round;
  const money = (n: number) => formatCurrency(r(n), state.currencySymbol).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  const people = (n: number) => peopleLabel(residentsAt(state, n));
  const specs: { id: FigureId; get: (p: LawFuturePoint) => number; scale: number; upIsGood: boolean; up: string; down: string; same: string; body: (a: number, b: number) => string }[] = [
    { id: 'rent', get: (p) => p.rentBurden, scale: 8, upIsGood: false, up: 'Rent bites harder', down: 'Rent bites less', same: 'Rent bites the same', body: (a, b) => `Its weight is ${r(a)} in 100, not ${r(b)}.` },
    { id: 'floor', get: (p) => p.equityFloor, scale: 8, upIsGood: true, up: 'The worst off live better', down: 'The worst off fall further', same: 'The worst off stay put', body: (a, b) => `Their lives rate ${r(a)} in 100, not ${r(b)}.` },
    { id: 'life', get: (p) => p.flourishing, scale: 6, upIsGood: true, up: 'Life is better', down: 'Life is harder', same: 'Life is much the same', body: (a, b) => `It rates ${r(a)} in 100, not ${r(b)}.` },
    { id: 'apart', get: (p) => p.separation, scale: 9, upIsGood: false, up: 'Neighbors drift apart', down: 'Neighbors mix', same: 'Neighbors mix as before', body: (a, b) => `The gap is ${r(a)} in 100, not ${r(b)}.` },
    { id: 'money', get: (p) => p.treasury, scale: Math.max(60, Math.abs(without.treasury) * 0.2), upIsGood: true, up: 'The Treasury gains', down: 'The Treasury pays', same: 'The Treasury holds', body: (a, b) => `The city has ${money(a)}, not ${money(b)}.` },
    { id: 'people', get: (p) => p.population, scale: Math.max(1, without.population * 0.08), upIsGood: true, up: 'More people come', down: 'People leave', same: 'As many people live here', body: (a, b) => `${people(a)} live here, not ${people(b)}.` },
    { id: 'trust', get: (p) => p.legitimacy, scale: 9, upIsGood: true, up: 'The city trusts you more', down: 'The city trusts you less', same: 'The city trusts you as before', body: (a, b) => `Your Legitimacy is ${r(a)}, not ${r(b)}.` },
  ];
  return specs
    .map((s) => ({ s, a: s.get(withLaw), b: s.get(without) }))
    .filter(({ s }) => !only || only.includes(s.id))
    .sort((x, y) => only ? only.indexOf(x.s.id) - only.indexOf(y.s.id) : Math.abs(y.a - y.b) / y.s.scale - Math.abs(x.a - x.b) / x.s.scale)
    .slice(0, 4)
    .map(({ s, a, b }) => {
      const same = r(a) === r(b);
      return { id: s.id, get: s.get, good: same ? null : a > b === s.upIsGood, title: same ? s.same : a > b ? s.up : s.down, body: same ? 'With the law or without it.' : s.body(a, b) };
    });
}

export interface News { id: string; lawId?: string; householdId?: string; districtId?: DistrictId; year: number; stamp: string; good: boolean; text: string; detail: string }

const NEWSWORTHY: Partial<Record<LawEvent['kind'], { good: boolean; weight: number }>> = {
  'struck-down': { good: false, weight: 6 },
  'dead-letter': { good: false, weight: 5 },
  protest: { good: false, weight: 4 },
  evasion: { good: false, weight: 3 },
  defense: { good: true, weight: 3 },
  milestone: { good: true, weight: 1 },
};

const EVENT_STAMPS: Record<LawEvent['kind'], string> = {
  enacted: 'Signed', protest: 'Protest', evasion: 'Dodged', defense: 'Defended', softened: 'Softened', enforced: 'Enforced',
  'struck-down': 'Struck down', repealed: 'Repealed', 'dead-letter': 'Ignored', milestone: 'It holds',
};

/** A Law's event as a stamp and a line that stand on their own beside the player's words. */
export function tellEvent(e: LawEvent): { stamp: string; text: string; detail: string } {
  const head = curly(e.headline), detail = curly(e.detail);
  if (e.kind === 'milestone') {
    const first = /^First sign of “.*?”(?: in (.+?))?: (.+)$/.exec(head);
    if (first) return { stamp: 'First sign', text: `${first[1] ? `In ${first[1]}, ${first[2]}` : capital(first[2])}.`, detail };
    const years = /^(\d+ years) of “/.exec(head);
    if (years) return { stamp: `After ${years[1]}`, text: detail || head, detail: '' };
    if (/changed nothing yet$/.test(head)) return { stamp: 'No sign yet', text: detail, detail: '' };
    if (/runs its course$/.test(head)) return { stamp: 'Expired', text: detail || head, detail: '' };
  }
  return { stamp: EVENT_STAMPS[e.kind], text: head, detail };
}

/** What has happened to the Laws since a year, most pressing first. One line each. */
export function lawNews(laws: Law[] = [], since: number): News[] {
  return laws
    .flatMap((law) => law.events.map((e, i) => ({ law, e, i, meta: NEWSWORTHY[e.kind] })))
    .filter((x) => x.meta && x.e.year > since)
    .sort((a, b) => b.meta!.weight - a.meta!.weight || b.e.year - a.e.year)
    .map(({ law, e, i, meta }) => ({
      id: `${law.id}-${i}`, lawId: law.id, districtId: e.districtId, year: e.year, good: meta!.good, ...tellEvent(e),
    }));
}

const GOOD_FEELINGS: Memory['feeling'][] = ['proud', 'glad', 'hopeful'];

/** What the families have lived through since a year. Quotations are their own memories. */
export function familyNews(households: Household[] = [], since: number): News[] {
  return households.flatMap((h) =>
    h.people.flatMap((p) => p.memories.filter((m) => m.year > since).map((m, i) => ({
      id: `${h.id}-${p.id}-${m.year}-${i}`, householdId: h.id, lawId: m.lawId, districtId: h.districtId, year: m.year,
      stamp: p.name.split(' ')[0] === p.name ? `${p.name} ${h.surname}` : p.name, good: GOOD_FEELINGS.includes(m.feeling), text: `“${m.text}”`, detail: '',
    }))),
  ).sort((a, b) => Number(Boolean(b.lawId)) - Number(Boolean(a.lawId)) || b.year - a.year);
}

/** Law news as pins the Atlas already knows how to draw. */
export function mapPins(news: News[]): AutonomousCivicEvent[] {
  return news.filter((n) => n.lawId && n.districtId && !n.householdId).map((n) => ({
    id: `law-news-${n.id}`, districtId: n.districtId!, kind: n.good ? 'grassroots' : 'tension', headline: n.text, detail: n.detail, deltaLabel: `Your law: ${n.stamp.toLowerCase()}`,
  }));
}

export const fullName = (p: Person, h: Household) => (p.name.includes(' ') ? p.name : `${p.name} ${h.surname}`);
export const isAlive = (p: Person, year: number) => p.born <= year && (p.died === undefined || p.died > year);

export function ageWords(p: Person, year: number): string {
  const age = year - p.born;
  return age < 1 ? 'born this year' : `${age}`;
}
