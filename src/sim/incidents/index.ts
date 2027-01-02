import { purseShare, taxFactor } from '../campaign/turn';
import { computeCityPortrait, computeCohortFlourishing } from '../flourishing';
import type { Person } from '../households/types';
import type { Law, LawClause } from '../laws/types';
import { collapseThreshold } from '../petitions';
import { clamp, nextRandom, round1 } from '../rng';
import type { District, DistrictId, GameState } from '../types';
import { era1Incidents } from './era1';
import { era2Incidents } from './era2';
import { era3Incidents } from './era3';
import { era4Incidents } from './era4';
import { lawIncidents } from './lawIncidents';
import type { Incident, IncidentEffect, IncidentRecord } from './types';

export * from './types';

export const INCIDENTS: readonly Incident[] = [
  ...era1Incidents,
  ...era2Incidents,
  ...era3Incidents,
  ...era4Incidents,
  ...lawIncidents,
];

const INCIDENT_BY_ID = new Map(INCIDENTS.map((i) => [i.id, i]));

/** An Incident with its `{district}` and `{person}` filled in, ready to show. */
export type ToldIncident = Incident & { districtId: DistrictId; year: number };

type LogEntry = IncidentRecord['log'][number];

/** Share of turns that ask the Steward something, and that bring news. */
const DECISION_SHARE = 0.4;
const NEWS_SHARE = 0.45;
/** An Incident about a Law comes up this much more often while the Law is new. */
const NEW_LAW_FAVOR = 6;
const NEW_LAW_YEARS = 20;

/** What a question left on the desk does: people sort it out themselves, a little less kindly. */
const LET_IT_BE: IncidentEffect = { anomie: 1, publicSphere: -1 };

const DISTRICT_NAMES: Partial<Record<DistrictId, string>> = {
  'old-city': 'Old City',
  'center-square': 'Center Square',
};

const spokenName = (d: District) =>
  DISTRICT_NAMES[d.id] ?? d.name.replace(/\s*\([^)]*\)/, '').replace(/\s*&.*$/, '');

const emptyRecord = (): IncidentRecord => ({ seen: {}, log: [] });

// -------------------------------------------------------------------------------- Effects

/** Applies a one-time change. Never brings the city down by itself, and never mutates `state`. */
function applyEffect(state: GameState, districtId: DistrictId, effect: IncidentEffect): GameState {
  const bounded = (v = 0) => clamp(v, -20, 20);
  const shift = (value: number, by: number | undefined, low: number, high: number) =>
    by ? round1(clamp(value + bounded(by), Math.min(low, value), Math.max(high, value))) : value;

  const change = (d: District): District => {
    const peopleBy = 1 + clamp(effect.populationPct ?? 0, -5, 5) / 100;
    const next: District = {
      ...d,
      anomie: shift(d.anomie, effect.anomie, 2, 95),
      solidarity: shift(d.solidarity, effect.solidarity, 5, 98),
      publicSphere: shift(d.publicSphere, effect.publicSphere, 8, 98),
      landRent: shift(d.landRent, effect.landRent, 10, 100),
      housingQuality: shift(d.housingQuality, effect.housingQuality, 20, 98),
      jobs: Math.round(d.jobs * (1 + bounded(effect.jobsPct) / 100)),
    };
    if (d.civics) {
      next.civics = {
        ...d.civics,
        safety: shift(d.civics.safety, effect.safety, 0, 100),
        sanitation: shift(d.civics.sanitation, effect.sanitation, 0, 100),
        learning: shift(d.civics.learning, effect.learning, 0, 100),
        ownership: shift(d.civics.ownership, effect.ownership, 0, 100),
      };
    }
    next.cohorts = d.cohorts.map((c) => {
      const cohort = {
        ...c,
        population: Math.max(Math.min(20, c.population), Math.round(c.population * peopleBy)),
        statusExclusion:
          c.socialClass === 'proprietor-merchant'
            ? c.statusExclusion
            : shift(c.statusExclusion, effect.exclusion, 2, 85),
      };
      return { ...cohort, flourishing: computeCohortFlourishing(cohort, next) };
    });
    return next;
  };

  const districts = { ...state.districts };
  for (const d of Object.values(state.districts)) {
    if (effect.cityWide ? d.settled : d.id === districtId) districts[d.id] = change(d);
  }

  const stewardLegitimacy = shift(state.stewardLegitimacy, effect.legitimacy, collapseThreshold + 1, 100);
  return {
    ...state,
    districts,
    stewardLegitimacy,
    politicalCapital: clamp(state.politicalCapital + bounded(effect.politicalCapital), 0, state.maxPoliticalCapital),
    treasury: state.treasury + treasuryChange(state, effect.treasury ?? 0),
    portrait: computeCityPortrait(districts, state.factions, stewardLegitimacy),
  };
}

/** `share` of a turn's taxes, held to 5% of the Treasury or a quarter of a turn's taxes if that is more. */
function treasuryChange(state: GameState, share: number): number {
  if (!share) return 0;
  const taxes = Object.values(state.districts)
    .flatMap((d) => d.cohorts)
    .reduce((sum, c) => sum + c.population * (c.wages / 100) * 0.028, 0) * purseShare(state) * taxFactor(state);
  const limit = Math.max(state.treasury * 0.05, taxes * 0.25);
  const amount = Math.round(clamp(clamp(share, -1, 1) * taxes, -limit, limit));
  const floor = Math.min(state.treasury, -60);
  return Math.max(amount, floor - state.treasury);
}

// -------------------------------------------------------------------------------- Choosing what happens

const biteYear = (law: Law, clause: LawClause) => Math.max(law.year, clause.startsYear ?? law.year);

/** The clauses now in force that push the way this Incident is about. */
function clausesBehind(state: GameState, about: NonNullable<Incident['law']>) {
  return (state.laws ?? [])
    .filter((law) => law.status === 'standing' && law.compliance >= 20)
    .flatMap((law) =>
      law.reading.clauses
        .filter(
          (clause) =>
            clause.instrument === about.instrument &&
            Math.sign(clause.push) === about.direction &&
            biteYear(law, clause) <= state.year &&
            (clause.endsYear ?? Infinity) >= state.year,
        )
        .map((clause) => ({ since: state.year - biteYear(law, clause), where: clause.where })),
    );
}

interface Candidate {
  incident: Incident;
  weight: number;
  where: District[];
}

function candidatesFor(state: GameState, settled: District[], news: boolean): Candidate[] {
  const seen = state.incidents?.seen ?? {};
  return INCIDENTS.flatMap((incident): Candidate[] => {
    if ((incident.choices.length === 0) !== news) return [];
    if (state.year < incident.years[0] || state.year > incident.years[1]) return [];
    const last = seen[incident.id];
    if (last !== undefined && !(incident.repeatAfterYears && state.year - last >= incident.repeatAfterYears)) return [];

    let weight = incident.weight;
    let where = settled.filter((d) => !incident.districts || incident.districts.includes(d.id));
    if (incident.law) {
      const clauses = clausesBehind(state, incident.law);
      if (clauses.length === 0) return [];
      if (clauses.some((c) => c.since <= NEW_LAW_YEARS)) weight *= NEW_LAW_FAVOR;
      where = where.filter((d) => clauses.some((c) => !Array.isArray(c.where) || c.where.includes(d.id)));
    }
    where = where.filter((d) => incident.when?.(state, d) ?? true);
    return where.length > 0 ? [{ incident, weight, where }] : [];
  });
}

/** Adults of the District's Households, for `{person}`. */
function neighbors(state: GameState, districtId: DistrictId): Person[] {
  return (state.households ?? [])
    .filter((h) => h.districtId === districtId && !h.left)
    .flatMap((h) => h.people)
    .filter((p) => p.died === undefined && state.year - p.born >= 18 && state.year - p.born <= 80);
}

const mentionsPerson = (i: Incident) =>
  [i.title, i.text, ...i.choices.flatMap((c) => [c.label, c.outcome])].some((t) => t.includes('{person}'));

/** Picks one Incident and where it happens, or null if nothing fits. */
function drawIncident(state: GameState, settled: District[], news: boolean, roll: () => number): LogEntry | null {
  const candidates = candidatesFor(state, settled, news);
  const total = candidates.reduce((sum, c) => sum + c.weight, 0);
  if (total <= 0) return null;
  let at = roll() * total;
  const { incident, where } = candidates.find((c) => (at -= c.weight) < 0) ?? candidates[candidates.length - 1];

  // Move around the map: skip the last two Districts in the log when there is another place for it.
  const recent = (state.incidents?.log ?? []).slice(-2).map((e) => e.districtId);
  const fresh = where.filter((d) => !recent.includes(d.id));
  const places = fresh.length > 0 ? fresh : where;
  const districtId = places[Math.floor(roll() * places.length)].id;

  const entry: LogEntry = { incidentId: incident.id, year: state.year, districtId };
  if (mentionsPerson(incident)) {
    const known = neighbors(state, districtId);
    if (known.length > 0) entry.personId = known[Math.floor(roll() * known.length)].id;
  }
  return entry;
}

const witness = (record: IncidentRecord, entry: LogEntry): IncidentRecord => ({
  ...record,
  seen: { ...record.seen, [entry.incidentId]: entry.year },
});

// -------------------------------------------------------------------------------- The interface

/**
 * Lets the city surprise the Steward. Call it last in a turn, with the state before and after.
 * A question still on the desk from `prev` settles itself, mildly. Then, unless an Inflection
 * Point is waiting or the Era is over, there may be one new question, some news, or both.
 *
 * Takes exactly one draw from `rngState` whatever happens, so a law that changes which Incidents
 * fit does not change the city's other luck.
 */
export function runIncidents(prev: GameState, next: GameState): GameState {
  if (next === prev) return next;
  let state = next;

  const left = state.incidents?.pending;
  if (left) {
    const { pending: _, ...rest } = state.incidents!;
    state = applyEffect(state, left.districtId, LET_IT_BE);
    state = { ...state, incidents: { ...rest, log: [...rest.log, left] } };
  }

  const draw = nextRandom(state.rngState);
  state = { ...state, rngState: draw.nextState };
  if (state.failure || state.pendingInflection || state.eraComplete) return state;

  let local = Math.floor(draw.value * 4294967296) ^ 0x5bd1e995;
  const roll = () => {
    const r = nextRandom(local);
    local = r.nextState;
    return r.value;
  };
  const settled = Object.values(state.districts).filter((d) => d.settled && d.cohorts.length > 0);
  const asks = roll() < DECISION_SHARE;
  const tells = roll() < NEWS_SHARE;

  if (tells) {
    const news = drawIncident(state, settled, true, roll);
    if (news) {
      const record = witness(state.incidents ?? emptyRecord(), news);
      state = applyEffect(state, news.districtId, INCIDENT_BY_ID.get(news.incidentId)!.effect ?? {});
      state = { ...state, incidents: { ...record, log: [...record.log, news] } };
    }
  }
  if (asks) {
    const pending = drawIncident(state, settled, false, roll);
    if (pending) {
      state = { ...state, incidents: { ...witness(state.incidents ?? emptyRecord(), pending), pending } };
    }
  }
  return state;
}

/** Tells any Incident from the log or the desk. Null if this version of the game no longer has it. */
export function tellIncident(state: GameState, entry: LogEntry): ToldIncident | null {
  const incident = INCIDENT_BY_ID.get(entry.incidentId);
  const district = state.districts[entry.districtId];
  if (!incident || !district) return null;

  const person = entry.personId
    ? state.households?.flatMap((h) => h.people).find((p) => p.id === entry.personId)
    : undefined;
  const fill = (text: string) =>
    text
      .replaceAll('{district}', spokenName(district))
      .replace(/(^|[.?!][’”]?\s+)\{person\}/g, (_, before: string) => `${before}${person?.name ?? 'A neighbor'}`)
      .replaceAll('{person}', person?.name ?? 'a neighbor');

  return {
    ...incident,
    title: fill(incident.title),
    text: fill(incident.text),
    choices: incident.choices.map((c) => ({
      ...c,
      label: fill(c.label),
      outcome: fill(c.outcome),
      ...(c.suggestsLaw && { suggestsLaw: fill(c.suggestsLaw) }),
    })),
    districtId: entry.districtId,
    year: entry.year,
  };
}

/** The question on the Steward's desk, or null. */
export function pendingIncident(state: GameState): ToldIncident | null {
  const pending = state.incidents?.pending;
  return pending ? tellIncident(state, pending) : null;
}

/** This turn's news, or null. */
export function latestNews(state: GameState): ToldIncident | null {
  const entry = state.incidents?.log.findLast(
    (e) => e.year === state.year && INCIDENT_BY_ID.get(e.incidentId)?.choices.length === 0,
  );
  return entry ? tellIncident(state, entry) : null;
}

/** Answers the question on the desk. Returns the same state if there is none, or no such choice. */
export function resolveIncident(state: GameState, choiceIndex: number): GameState {
  const pending = state.incidents?.pending;
  const picked = pending && INCIDENT_BY_ID.get(pending.incidentId)?.choices[choiceIndex];
  if (!pending || !picked) return state;
  const { pending: _, ...rest } = state.incidents!;
  return {
    ...applyEffect(state, pending.districtId, picked.effect),
    incidents: { ...rest, log: [...rest.log, { ...pending, choice: choiceIndex }] },
  };
}
