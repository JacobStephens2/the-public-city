/**
 * A thin stand-in with the same signatures as the real law and incident
 * engines, so the screens can be built and tested. Not for release.
 */
import { advanceTurn, resolveInflectionChoice } from '../../sim/engine';
import { getEraDef } from '../../sim/eras';
import type { Incident } from '../../sim/incidents/types';
import { INSTRUMENT_BY_ID } from '../../sim/laws/instruments';
import type {
  InstrumentId, Law, LawClause, LawFuturePoint, LawFutures, LawGroup, LawPlace, LawProposal, LawReading, LawStake,
} from '../../sim/laws/types';
import type { District, DistrictId, GameState } from '../../sim/types';

const clamp = (n: number, lo = 0, hi = 100) => Math.max(lo, Math.min(hi, n));
const sum = (ns: number[]) => ns.reduce((a, b) => a + b, 0);

interface Rule {
  test: RegExp; id: InstrumentId; push: number; who?: LawGroup[];
  effect: string; treasury: number; rent: number; exclusion: number; solidarity: number;
}
const RULES: Rule[] = [
  { test: /\brents?\b/i, id: 'rent-limits', push: 62, who: ['landlords'], effect: 'Rents stop climbing in the crowded Districts. Landlords build fewer new houses.', treasury: -4, rent: -1.6, exclusion: 0, solidarity: 0.3 },
  { test: /build|keep it|house/i, id: 'home-ownership', push: 55, effect: 'More families own the roof over their heads.', treasury: -6, rent: -1.1, exclusion: -0.2, solidarity: 0.4 },
  { test: /school|read|learn/i, id: 'schools', push: 70, who: ['children'], effect: 'A schoolroom opens in every District, and the city pays the teachers.', treasury: -14, rent: 0.1, exclusion: -0.6, solidarity: 0.4 },
  { test: /vote|council|elect/i, id: 'voting', push: 75, who: ['excluded', 'women'], effect: 'People who never had a say begin to use it.', treasury: -2, rent: 0, exclusion: -1.1, solidarity: 0.3 },
  { test: /water|sewer|pump/i, id: 'clean-water', push: 66, effect: 'Clean water runs to the poorest streets and fewer children fall ill.', treasury: -12, rent: 0.2, exclusion: 0, solidarity: 0.5 },
  { test: /curfew|dark|night/i, id: 'curfew', push: 58, effect: 'The streets go quiet after dark. The taverns lose their trade.', treasury: -3, rent: 0, exclusion: 0.7, solidarity: -0.5 },
  { test: /drum|whistl|hat|bow|dance/i, id: 'symbol', push: 30, effect: 'People do it, mostly, and joke about it.', treasury: 0, rent: 0, exclusion: 0, solidarity: 0.1 },
];

function read(text: string): LawReading {
  const t = text.trim();
  if (t.split(/\s+/).length < 3) {
    return { title: '', kind: 'not-a-law', clauses: [], cannot: [], reader: 'clerk', reply: 'I need a little more than that, Steward. Tell me who must do what.' };
  }
  const parts = t.split(/(?<=[.;,])\s+|\s+(?=\bunless\b|\bbut\b|\buntil\b)/i).filter(Boolean);
  const clauses: LawClause[] = [];
  for (const rule of RULES) {
    const words = parts.find((p) => rule.test.test(p));
    if (!words || clauses.length > 2) continue;
    const where: LawPlace | undefined = /river/i.test(t) ? 'river' : undefined;
    clauses.push({ instrument: rule.id, push: rule.push, who: rule.who, where, words: words.replace(/[.;,]$/, '') });
  }
  if (!clauses.length) clauses.push({ instrument: 'symbol', push: 30, words: t });
  const symbolic = clauses.every((c) => c.instrument === 'symbol');
  return {
    title: symbolic ? 'A curious custom' : INSTRUMENT_BY_ID[clauses[0].instrument].name,
    kind: symbolic ? 'symbolic' : 'law',
    clauses,
    cannot: symbolic ? ['The city has no officer for this. It will be a custom, not a rule.'] : ['The city keeps no list of who owns which house, so it will have to take people at their word.'],
    reader: 'clerk',
  };
}

export function readLawLive(text: string, _state: GameState): Promise<LawReading> {
  return new Promise((resolve) => setTimeout(() => resolve(read(text)), 900));
}

const rulesOf = (reading: LawReading) => reading.clauses.flatMap((c) => RULES.filter((r) => r.id === c.instrument));

export function proposeLaw(state: GameState, reading: LawReading): LawProposal {
  const rules = rulesOf(reading);
  const people = Object.values(state.districts).flatMap((d) => d.cohorts.map((c) => ({ c, d })));
  const stakes: LawStake[] = people.map(({ c, d }) => {
    const rich = c.socialClass === 'proprietor-merchant';
    const stake = Math.round((rich ? -46 : c.rentBurden * 0.7 - 6) + (c.statusExclusion - 18) * 0.5);
    return {
      id: c.id, label: c.label, districtId: d.id, stake,
      reason: rich ? 'They own the houses, and would earn less from them.' : 'More of what they earn would stay at home.',
    };
  });
  const gains = stakes.filter((s) => s.stake > 4).sort((a, b) => b.stake - a.stake);
  const loses = stakes.filter((s) => s.stake < -4).sort((a, b) => a.stake - b.stake);
  const support = Math.round(clamp(50 + (sum(gains.map((s) => s.stake)) + sum(loses.map((s) => s.stake)) * 2) / 12, 12, 92));
  const politicalCost = reading.kind === 'symbolic' ? 1 : 2 + reading.clauses.length;
  return {
    reading, support, politicalCost, gains, loses,
    treasuryPerTurn: sum(rules.map((r) => r.treasury)),
    legitimacyCost: support < 50 ? Math.round((50 - support) / 4) : 0,
    effects: rules.map((r) => r.effect),
    blocked: state.politicalCapital < politicalCost ? `This takes ${politicalCost} Political Capital and you have ${state.politicalCapital}. It refills as the years pass.` : undefined,
  };
}

export function enactLaw(state: GameState, text: string, reading: LawReading): GameState {
  const p = proposeLaw(state, reading);
  if (p.blocked) return state;
  const law: Law = {
    id: `law-${(state.laws ?? []).length + 1}`, text, year: state.year, reading, status: 'standing',
    support: p.support, compliance: Math.round(40 + p.support * 0.4), resistance: Math.round(70 - p.support * 0.6), force: 1,
    events: [{ year: state.year, kind: 'enacted', headline: 'Signed and nailed up.', detail: 'Copies went to every District.' }],
  };
  return { ...state, laws: [...(state.laws ?? []), law], politicalCapital: state.politicalCapital - p.politicalCost, stewardLegitimacy: clamp(state.stewardLegitimacy - p.legitimacyCost) };
}

const patch = (state: GameState, id: string, change: (l: Law) => Law, cost: number): GameState => {
  const law = state.laws?.find((l) => l.id === id);
  if (!law || law.status !== 'standing' || state.politicalCapital < cost) return state;
  return { ...state, politicalCapital: state.politicalCapital - cost, laws: state.laws!.map((l) => (l === law ? change(l) : l)) };
};

export const repealLaw = (state: GameState, id: string) =>
  patch(state, id, (l) => ({ ...l, status: 'repealed', events: [...l.events, { year: state.year, kind: 'repealed', headline: 'Taken off the books.', detail: '' }] }), 1);

export const answerLaw = (state: GameState, id: string, answer: 'soften' | 'enforce') =>
  patch(state, id, (l) => answer === 'soften'
    ? { ...l, force: l.force * 0.75, resistance: clamp(l.resistance - 18), support: clamp(l.support + 6), events: [...l.events, { year: state.year, kind: 'softened', headline: 'Softened by the Steward.', detail: '' }] }
    : { ...l, compliance: clamp(l.compliance + 15), resistance: clamp(l.resistance + 6), events: [...l.events, { year: state.year, kind: 'enforced', headline: 'Officers sent to see it kept.', detail: '' }] }, answer === 'soften' ? 0 : 2);

const meanOf = (d: District, f: (c: District['cohorts'][number]) => number) =>
  sum(d.cohorts.map((c) => f(c) * c.population)) / (sum(d.cohorts.map((c) => c.population)) || 1);

function point(s: GameState): LawFuturePoint {
  const ds = Object.values(s.districts);
  const people = ds.map((d) => sum(d.cohorts.map((c) => c.population)));
  const mean = (f: (d: District) => number) => sum(ds.map((d, i) => f(d) * people[i])) / (sum(people) || 1);
  return {
    year: s.year, equityFloor: s.portrait.equityFloor, flourishing: s.portrait.meanFlourishing, population: sum(people),
    rentBurden: mean((d) => meanOf(d, (c) => c.rentBurden)), separation: mean((d) => d.segregationIndex), treasury: s.treasury, legitimacy: s.stewardLegitimacy,
  };
}

function step(s: GameState, rules: Rule[]): GameState {
  const ready = s.pendingInflection ? resolveInflectionChoice(s, s.pendingInflection.options[0].id) : s;
  const next = structuredClone(advanceTurn({ ...ready, treasury: Math.max(ready.treasury, 60), stewardLegitimacy: Math.max(ready.stewardLegitimacy, 40) }));
  for (const d of Object.values(next.districts)) {
    d.landRent = clamp(d.landRent + sum(rules.map((r) => r.rent)));
    d.solidarity = clamp(d.solidarity + sum(rules.map((r) => r.solidarity)));
    for (const c of d.cohorts) c.statusExclusion = clamp(c.statusExclusion + sum(rules.map((r) => r.exclusion)));
  }
  next.treasury += sum(rules.map((r) => r.treasury));
  return next;
}

export function lawFutures(state: GameState, _text: string, reading: LawReading, years: number): LawFutures {
  const rules = rulesOf(reading);
  const per = getEraDef(state.eraId).yearsPerTurn;
  let a = state, b = state;
  const compare = (): LawFutures['byDistrict'] => Object.fromEntries(Object.values(a.districts).map((d) => {
    const o = b.districts[d.id];
    return [d.id, {
      rentWith: meanOf(d, (c) => c.rentBurden), rentWithout: meanOf(o, (c) => c.rentBurden),
      flourishingWith: meanOf(d, (c) => c.flourishing.overall), flourishingWithout: meanOf(o, (c) => c.flourishing.overall),
    }];
  })) as LawFutures['byDistrict'];
  const out: LawFutures = { withLaw: [point(a)], withoutLaw: [point(b)], byDistrict: compare(), frames: [{ year: state.year, byDistrict: compare() }] };
  for (let y = 0; y < years && !a.eraComplete && !b.eraComplete; y += per) {
    a = step(a, rules); b = step(b, []);
    if (a.failure || b.failure) break;
    out.withLaw.push(point(a)); out.withoutLaw.push(point(b));
    out.frames!.push({ year: a.year, byDistrict: compare() });
  }
  out.byDistrict = compare();
  return out;
}

export const lawRecord = (state: GameState, id: string): string[] => {
  const law = state.laws?.find((l) => l.id === id);
  return !law || law.year === state.year ? [] : rulesOf(law.reading).map((r) => r.effect);
};

const INCIDENTS: Record<string, Incident> = {
  'ferry-overturns': {
    id: 'ferry-overturns', years: [1682, 1800], title: 'The last ferry', weight: 1, sourceIds: [], documented: false,
    text: 'The evening ferry to Southwark went over in the wind with nineteen aboard. The ferryman had taken on six more than he should. Two did not come home. His wife says he was paid by the head.',
    choices: [
      { label: 'Forgive the ferryman and pay for the burials', outcome: 'The dock turns out for both funerals. The ferryman never takes the boat out again.', effect: { solidarity: 5, treasury: -0.1 }, suggestsLaw: 'No ferry may carry more people than its keeper can save.' },
      { label: 'Put him on trial', outcome: 'He is fined more than the boat is worth. The next ferryman charges double and crosses half as often.', effect: { solidarity: -3, safety: 4 }, suggestsLaw: 'Every ferryman shall be paid by the day and not by the head.' },
      { label: 'Say it was the wind', outcome: 'Nobody argues with you to your face. The dead have a street named for them that is not on any map.', effect: { legitimacy: -4 } },
    ],
  },
};

export function pendingIncident(state: GameState): Incident | null {
  const p = state.incidents?.pending;
  return p ? INCIDENTS[p.incidentId] ?? null : null;
}

export function resolveIncident(state: GameState, choiceIndex: number): GameState {
  const p = state.incidents?.pending;
  if (!p) return state;
  const { legitimacy = 0 } = INCIDENTS[p.incidentId]?.choices[choiceIndex]?.effect ?? {};
  return {
    ...state, stewardLegitimacy: clamp(state.stewardLegitimacy + legitimacy),
    incidents: {
      seen: { ...state.incidents!.seen, [p.incidentId]: p.year },
      log: [...state.incidents!.log, { incidentId: p.incidentId, year: p.year, districtId: p.districtId as DistrictId, choice: choiceIndex }],
    },
  };
}
