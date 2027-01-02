import type { DistrictId, SocialClass } from '../types';

export interface Memory {
  year: number;
  /** First person, one or two sentences, e.g. "They let us keep the house we built. I was nine." */
  text: string;
  feeling: 'proud' | 'glad' | 'worn' | 'angry' | 'grieving' | 'hopeful';
  lawId?: string;
  incidentId?: string;
  /** For a story handed down: who first told it, and the year it is about. `year` is when it was passed on. */
  by?: string;
  since?: number;
}

export interface Person {
  id: string;
  name: string;
  born: number;
  died?: number;
  work: string;
  /** Head of the household now. */
  head?: boolean;
  parentId?: string;
  memories: Memory[];
  woman?: boolean;
  spouseId?: string;
}

/** A family followed from arrival to 2050. Fortunes follow the Cohort it belongs to. */
export interface Household {
  id: string;
  surname: string;
  /** Where they come from and when, in one plain phrase. */
  origin: string;
  arrived: number;
  districtId: DistrictId;
  cohortId: string;
  ownsHome: boolean;
  /** The year they last bought, so a new home is not lost the next morning. */
  boughtIn?: number;
  people: Person[];
  /** Set if the line ends or the family leaves the city. */
  left?: { year: number; reason: string };
  /** Key into the arrivals catalogue in `arrivals.ts`. */
  kind?: string;
  /** Last known class, so the family finds its place again when an Era renames the Cohorts. */
  standing?: SocialClass;
  /** Held in bondage, or serving out an indenture. */
  bound?: 'enslaved' | 'indentured';
  /** The year their bondage ended. */
  freed?: number;
  /** Two-character marks of lines this District's families have already spoken, so none repeats. */
  said?: string;
  /** How many people this family has ever had. Keeps ids unique. */
  count?: number;
}
