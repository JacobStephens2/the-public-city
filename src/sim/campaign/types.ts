import type { DistrictId, EraId } from '../types';

export type Difficulty = 'gentle' | 'normal' | 'stern';

/** Why the city trusts its Steward more or less. */
export type TrustCause =
  | 'left-behind'
  | 'well-kept'
  | 'missed-petition'
  | 'answered-petition'
  | 'debt'
  | 'heavy-hand'
  | 'favors';

/** Everything the verdict of 2050 measures, summed once a turn. All 0..100 but `debt`. */
export interface LifeSums {
  floor: number;
  mean: number;
  gap: number;
  material: number;
  health: number;
  belonging: number;
  dignity: number;
  voice: number;
  housing: number;
  segregation: number;
  /** Share of people living under heavy policing. */
  policed: number;
  favors: number;
  anomie: number;
  /** 100 for a turn that ended in debt. */
  debt: number;
}

export interface Moment {
  year: number;
  /** One plain sentence without the year. */
  text: string;
  kind: 'decision' | 'project' | 'petition' | 'trade' | 'people' | 'crossing';
  /** Larger is told first. */
  weight: number;
}

/**
 * The memory of one campaign, from its first year to 2050. Eras come and go;
 * this record only grows. Saves made before it existed get one on their next turn.
 */
export interface CampaignRecord {
  difficulty: Difficulty;
  startYear: number;
  startEra: EraId;
  turns: number;
  sums: LifeSums;
  /** The same measures since the current Era began. */
  era: { turns: number; sums: LifeSums };
  /** Each finished Era's averages. */
  chapters: { eraId: EraId; endYear: number; residents: number; averages: LifeSums }[];
  /** Projects finished, by action type or Civic Institution kind. */
  built: Record<string, number>;
  /** How much of each kind of work the city has done lately; it fades. Key: kind or kind@district. */
  effort: Record<string, number>;
  promises: { kept: number; missed: number; urgentKept: number; urgentMissed: number };
  decisions: { id: string; optionId: string; year: number }[];
  peak: { year: number; residents: number };
  worst: { year: number; floor: number; districtId: DistrictId; label: string };
  /** Trade runs unusually slack (swing below 0) or brisk (above 0) through this year. -1..1 */
  trade?: { until: number; swing: number };
  /** The most torn the city has been, as mean Anomie. */
  worstAnomie: number;
  /** Points of Legitimacy won and lost lately, by cause; older ones fade. */
  trust: Partial<Record<TrustCause, number>>;
  moments: Moment[];
}
