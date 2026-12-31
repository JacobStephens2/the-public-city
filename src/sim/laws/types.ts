import type { DistrictId } from '../types';

/** A kind of rule. The sign of `push` is defined for each in `instruments.ts`. */
export type InstrumentId =
  // Homes and land
  | 'rent-limits' | 'tenant-security' | 'home-building' | 'home-ownership' | 'housing-standards' | 'land-tax'
  // Money and trade
  | 'general-tax' | 'open-trade' | 'price-limits' | 'debt-relief' | 'poor-relief'
  // Work
  | 'fair-pay' | 'shorter-hours' | 'child-labor-ban' | 'unions' | 'safe-work' | 'training'
  // Health
  | 'doctors' | 'clean-water' | 'clean-air' | 'quarantine' | 'safe-food' | 'temperance' | 'parks'
  // Rights
  | 'equal-treatment' | 'voting' | 'womens-rights' | 'newcomers' | 'free-worship' | 'free-speech' | 'freedom-from-bondage' | 'lenape-rights'
  // Order
  | 'patrols' | 'harsh-punishment' | 'fair-courts' | 'weapon-limits' | 'curfew' | 'defense' | 'moral-codes'
  // Government
  | 'clean-government' | 'ward-power' | 'steward-power'
  // Learning, culture and family
  | 'schools' | 'arts' | 'festivals' | 'family-support'
  // Movement and shared things
  | 'transit' | 'streets' | 'motor-traffic' | 'common-ownership' | 'animals'
  // Everything else: ceremonial, whimsical or strange
  | 'symbol';

/** Who a clause binds or helps. Leave `who` out for everyone. */
export type LawGroup =
  | 'landlords' | 'merchants' | 'artisans' | 'laborers' | 'poor' | 'excluded'
  | 'newcomers' | 'women' | 'children' | 'elders' | 'faith-minorities' | 'enslaved' | 'lenape';

export type LawPlace = DistrictId[] | 'core' | 'outer' | 'river' | 'poorest';

export interface LawClause {
  instrument: InstrumentId;
  /** -100..100. Size is how far the rule goes: 20 a nudge, 50 a firm rule, 80 sweeping, 100 total. */
  push: number;
  who?: LawGroup[];
  where?: LawPlace;
  startsYear?: number;
  endsYear?: number;
  /** The player's own words this clause came from. */
  words: string;
}

export interface LawReading {
  /** Two to five words, e.g. "Rent once in five years". */
  title: string;
  /** `not-a-law` is never enacted; `reply` tells the player why, in the clerk's voice. */
  kind: 'law' | 'symbolic' | 'not-a-law';
  clauses: LawClause[];
  /** Plain sentences on what the city cannot carry out or had to guess. */
  cannot: string[];
  reply?: string;
  reader: 'clerk' | 'live';
}

export type LawStatus = 'standing' | 'repealed' | 'struck-down' | 'dead-letter';

export interface LawEvent {
  year: number;
  kind: 'enacted' | 'protest' | 'evasion' | 'defense' | 'softened' | 'enforced' | 'struck-down' | 'repealed' | 'dead-letter' | 'milestone';
  headline: string;
  detail: string;
  districtId?: DistrictId;
}

export interface Law {
  id: string;
  /** Exactly what the player typed. */
  text: string;
  year: number;
  reading: LawReading;
  status: LawStatus;
  /** 0..100, weighted by who can make themselves heard. */
  support: number;
  /** 0..100, how much of the law people actually obey. Effects scale with it. */
  compliance: number;
  /** 0..100, organised opposition. */
  resistance: number;
  /** 1 is as written; softening lowers it. */
  force: number;
  events: LawEvent[];
  /** What the law itself has moved so far. Absent in laws signed before the account was kept. */
  ledger?: LawLedger;
  /** 0..1, how many people it hurts badly, loud or not. */
  harm?: number;
  /** The last year each kind of event happened, so the city does not repeat itself. */
  quiet?: Partial<Record<LawEvent['kind'], number>>;
}

/** A law's own running account. `shifts` are keyed by the levers in `mechanisms.ts`, city-wide. */
export interface LawLedger {
  money: number;
  shifts: Partial<Record<string, number>>;
}

export interface LawStake {
  /** Cohort or Faction id. */
  id: string;
  label: string;
  districtId?: DistrictId;
  /** -100..100: how much they lose or gain. */
  stake: number;
  reason: string;
}

/** What the player sees before signing. Pure: computing it changes nothing. */
export interface LawProposal {
  reading: LawReading;
  support: number;
  politicalCost: number;
  treasuryPerTurn: number;
  /** Signing below half support costs this much Legitimacy. */
  legitimacyCost: number;
  gains: LawStake[];
  loses: LawStake[];
  /** One plain sentence for each thing the city will do because of the law. */
  effects: string[];
  /** Why it cannot be signed now, if it cannot. */
  blocked?: string;
}

export interface LawFuturePoint {
  year: number;
  equityFloor: number;
  flourishing: number;
  rentBurden: number;
  separation: number;
  population: number;
  treasury: number;
  legitimacy: number;
}

/** The same city played forward by the same careful Steward, with the law and without it. */
export interface LawFutures {
  withLaw: LawFuturePoint[];
  withoutLaw: LawFuturePoint[];
  byDistrict: Record<DistrictId, { rentWith: number; rentWithout: number; flourishingWith: number; flourishingWithout: number }>;
  /** The same District figures through time, first entry today. Lets the two maps move with the years. */
  frames?: { year: number; byDistrict: LawFutures['byDistrict'] }[];
  /** For each figure that parts, one short plain sentence on why, e.g. "Landlords may not raise it." */
  why?: Partial<Record<Exclude<keyof LawFuturePoint, 'year'>, string>>;
  /** Set if the Steward loses the city in that future. The lines run flat from there. */
  fallsWith?: { year: number; title: string };
  fallsWithout?: { year: number; title: string };
}
