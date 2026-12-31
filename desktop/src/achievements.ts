import type { EraId, GameState } from '../../src/sim/types';
import type { Law } from '../../src/sim/laws/types';

export interface Achievement {
  /** Steam API name. Never change one after release. */
  id: string;
  name: string;
  /** What the player did, in plain words. */
  description: string;
  /** Hidden ones show no description on Steam until earned. */
  hidden?: boolean;
  /** Checked against every autosave. Must be pure. */
  earned(city: GameState): boolean;
}

const laws = (city: GameState) => city.laws ?? [];
const standing = (city: GameState) => laws(city).filter((law) => law.status === 'standing');
const age = (city: GameState, law: Law) => city.year - law.year;
const happened = (law: Law, kind: Law['events'][number]['kind']) => law.events.some((event) => event.kind === kind);
const families = (city: GameState) => (city.households ?? []).filter((home) => !home.left);
const finished = (city: GameState, era: EraId) => city.eraId === era && city.eraComplete && !city.failure;

export const ACHIEVEMENTS: readonly Achievement[] = [
  // Laws
  { id: 'FIRST_LAW', name: 'In your own words', description: 'Write a law and sign it.', earned: (city) => laws(city).length >= 1 },
  { id: 'TEN_LAWS', name: 'The law book', description: 'Sign ten laws in one city.', earned: (city) => laws(city).length >= 10 },
  { id: 'STRANGE_LAW', name: 'Let it be known', description: 'Sign a law the city has no way to carry out.', earned: (city) => laws(city).some((law) => law.reading.kind === 'symbolic') },
  { id: 'WELL_OBEYED', name: 'No need to ask twice', description: 'Have a law that nearly everyone obeys ten years after you signed it.', earned: (city) => standing(city).some((law) => law.compliance >= 95 && age(city, law) >= 10) },
  { id: 'SIGNED_ANYWAY', name: 'Signed anyway', description: 'Keep a law going for ten years while most of the city is against it.', earned: (city) => standing(city).some((law) => law.support < 50 && age(city, law) >= 10) },
  { id: 'MET_HALFWAY', name: 'Meet them halfway', description: 'Soften a law, then see it still standing twenty years after it was signed.', earned: (city) => standing(city).some((law) => happened(law, 'softened') && age(city, law) >= 20) },
  { id: 'CHANGED_MIND', name: 'Second thoughts', description: 'Repeal one of your own laws.', earned: (city) => laws(city).some((law) => law.status === 'repealed') },
  { id: 'STRUCK_DOWN', name: 'Overruled', description: 'Have a law struck down.', hidden: true, earned: (city) => laws(city).some((law) => law.status === 'struck-down') },
  { id: 'DEAD_LETTER', name: 'Nobody remembers it', description: 'Have a law that people simply stop obeying.', hidden: true, earned: (city) => laws(city).some((law) => law.status === 'dead-letter') },
  { id: 'CENTURY_LAW', name: 'Older than anyone alive', description: 'Keep a law standing for a hundred years.', earned: (city) => standing(city).some((law) => age(city, law) >= 100) },

  // What the laws are for
  { id: 'NO_ONE_OWNED', name: 'No one is owned', description: 'Have a law that forbids slavery in force before 1780.', earned: (city) => city.year < 1780 && standing(city).some((law) => law.reading.clauses.some((clause) => clause.instrument === 'freedom-from-bondage' && clause.push > 0)) },
  { id: 'EVERY_VOTE', name: 'Every voice', description: 'Bring the vote to at least nine in ten adults in every community.', earned: (city) => { const people = Object.values(city.districts).filter((d) => d.settled).flatMap((d) => d.cohorts).filter((c) => c.population > 0); return people.length > 0 && people.every((c) => (c.franchise ?? 0) >= 90); } },
  { id: 'FLOOR_50', name: 'No one left behind', description: 'Ten turns in, raise the Equity Floor to 50.', earned: (city) => city.turn >= 10 && city.portrait.equityFloor >= 50 },
  { id: 'COMMONWEALTH', name: 'The public city', description: 'Become a Pluralist Commonwealth.', earned: (city) => city.portrait.archetype === 'Pluralist Commonwealth' },
  { id: 'FIVE_PROMISES', name: 'A promise is a promise', description: 'Meet five petitions.', earned: (city) => (city.petitions?.results ?? []).filter((result) => result.kept).length >= 5 },
  { id: 'AFTER_THE_FEVER', name: 'After the fever', description: 'Bring the city through the yellow fever of 1793 with most people still behind you.', earned: (city) => city.year > 1793 && city.resolvedInflections.includes('yellow-fever-1793') && city.stewardLegitimacy > 50 },

  // Eras and endings
  { id: 'ERA_1', name: 'One city', description: 'Reach 1854.', earned: (city) => finished(city, 'era1') },
  { id: 'ERA_2', name: 'Workshop of the world', description: 'Finish the second Era.', earned: (city) => finished(city, 'era2') },
  { id: 'ERA_3', name: 'Neighbors', description: 'Finish the third Era.', earned: (city) => finished(city, 'era3') },
  { id: 'ERA_4', name: 'Good morning, 2050', description: 'Reach 2050.', earned: (city) => finished(city, 'era4') },
  { id: 'VOTED_OUT', name: 'The people have spoken', description: 'Lose the trust of the city.', hidden: true, earned: (city) => city.failure?.id === 'legitimacy-collapse' },

  // Families
  { id: 'STILL_HERE', name: 'Still on the block', description: 'See a family that came before 1700 still at home in 1900.', earned: (city) => city.year >= 1900 && families(city).some((home) => home.arrived < 1700) },
  { id: 'REMEMBERED', name: 'They still talk about it', description: 'Have three families remember the same law.', earned: (city) => { const homes = new Map<string, number>(); for (const home of city.households ?? []) for (const id of new Set(home.people.flatMap((p) => p.memories.flatMap((m) => m.lawId ?? [])))) homes.set(id, (homes.get(id) ?? 0) + 1); return [...homes.values()].some((count) => count >= 3); } },
  { id: 'NOBODY_LEFT', name: 'Everyone stayed', description: 'Reach 1854 with every family still in the city.', earned: (city) => city.year >= 1854 && (city.households?.length ?? 0) > 0 && families(city).length === city.households?.length },
];

/** Ids of everything this city has earned. An unreadable save earns nothing. */
export function earnedBy(autosave: string): string[] {
  try {
    const { state } = JSON.parse(autosave) as { state?: GameState };
    return state ? ACHIEVEMENTS.filter((goal) => goal.earned(state)).map((goal) => goal.id) : [];
  } catch {
    return [];
  }
}
