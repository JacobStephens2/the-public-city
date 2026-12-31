import type { DistrictId } from '../types';

export interface Memory {
  year: number;
  /** First person, one or two sentences, e.g. "They let us keep the house we built. I was nine." */
  text: string;
  feeling: 'proud' | 'glad' | 'worn' | 'angry' | 'grieving' | 'hopeful';
  lawId?: string;
  incidentId?: string;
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
  people: Person[];
  /** Set if the line ends or the family leaves the city. */
  left?: { year: number; reason: string };
}
