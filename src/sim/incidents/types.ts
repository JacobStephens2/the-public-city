import type { InstrumentId } from '../laws/types';
import type { District, DistrictId, GameState } from '../types';

/** Bounded, one-time changes. The engine clamps each to +-20 (treasury and people to 5% of the city). */
export interface IncidentEffect {
  legitimacy?: number;
  politicalCapital?: number;
  /** Share of a turn's tax income, -1..1. */
  treasury?: number;
  /** Applied to the incident's District unless `cityWide`. */
  cityWide?: boolean;
  anomie?: number;
  solidarity?: number;
  publicSphere?: number;
  exclusion?: number;
  landRent?: number;
  housingQuality?: number;
  jobsPct?: number;
  populationPct?: number;
  safety?: number;
  sanitation?: number;
  learning?: number;
  ownership?: number;
}

export interface IncidentChoice {
  label: string;
  /** What the player reads after choosing: one or two sentences. */
  outcome: string;
  effect: IncidentEffect;
  /** Law text to load into the Proclamation screen, so an incident can lead to a law. */
  suggestsLaw?: string;
}

/** Something that happens in the city between turns. Data only; `when` must be pure. */
export interface Incident {
  id: string;
  years: [number, number];
  title: string;
  /** Two to four short sentences. `{district}` and `{person}` are filled in. */
  text: string;
  /** Relative chance once eligible, 1 is ordinary. */
  weight: number;
  /** Which Districts it can happen in. Leave out for any settled one. */
  districts?: DistrictId[];
  when?: (city: GameState, district: District) => boolean;
  /** Only while a standing Law pushes this way. */
  law?: { instrument: InstrumentId; direction: 1 | -1 };
  /** Empty means it is news, with `effect` applied at once. */
  choices: IncidentChoice[];
  effect?: IncidentEffect;
  /** Keys in `sources.ts`, for anything that really happened. */
  sourceIds: string[];
  /** True if it depicts a documented event. */
  documented: boolean;
  /** Usually once per campaign. */
  repeatAfterYears?: number;
}

export interface PendingIncident {
  incidentId: string;
  districtId: DistrictId;
  personId?: string;
  year: number;
}

export interface IncidentRecord {
  pending?: PendingIncident;
  /** Incident id to the last year it happened. */
  seen: Record<string, number>;
  /** Oldest first. No `choice` means news, or a question the Steward let be. */
  log: { incidentId: string; year: number; districtId: DistrictId; personId?: string; choice?: number }[];
}
