import { clamp, round1 } from '../rng';
import type {
  CivicInstitutionKind,
  District,
  DistrictId,
  GameState,
  StewardAction,
} from '../types';
import { alongYears } from './population';
import { editRecord, recordOf, remember } from './record';

/*
 * What a project is worth here and now.
 *
 * Two things decide it. Fit: a clinic does most where homes are crowded, a school
 * where few have learned a trade, and each century leans on different halls.
 * Returns: the more of one kind of work a city has done lately, the less the next
 * one adds, above all in the same District. Effort fades as the years pass.
 */
const LEANING: Record<CivicInstitutionKind, [number, number][]> = {
  meetinghouse: [[1682, 1.2], [1760, 1], [1850, 0.85], [1960, 0.9], [2020, 1.15]],
  church: [[1682, 1.15], [1860, 1.15], [1950, 0.95], [2000, 0.75]],
  'mutual-aid': [[1682, 0.95], [1790, 1.15], [1900, 1.15], [1945, 0.8], [1990, 0.9], [2040, 1.05]],
  guild: [[1682, 0.95], [1800, 1.1], [1900, 1.2], [1950, 1.05], [1985, 0.75]],
  school: [[1682, 0.75], [1820, 0.95], [1860, 1.2], [1960, 1.2], [2050, 1.05]],
  'public-health': [[1682, 0.7], [1780, 0.95], [1800, 1.15], [1920, 1.25], [1965, 0.9], [2020, 1.1]],
  press: [[1682, 0.85], [1760, 1.15], [1880, 1.1], [1960, 0.95], [2030, 0.8]],
  'ward-club': [[1682, 0.9], [1840, 1.1], [1930, 1.1], [1980, 0.8]],
};

function mean(d: District, pick: (c: District['cohorts'][number]) => number): number {
  const count = d.cohorts.reduce((s, c) => s + c.population, 0) || 1;
  return d.cohorts.reduce((s, c) => s + pick(c) * c.population, 0) / count;
}

/** How well a Civic Institution suits this District in this year, about 0.5 to 1.4. */
export function projectFit(state: GameState, id: DistrictId, kind: CivicInstitutionKind): number {
  const d = state.districts[id];
  const count = d.cohorts.reduce((s, c) => s + c.population, 0);
  const crowding = count / Math.max(100, d.housingCapacity);
  const shutOut = Math.max(0, ...d.cohorts.map((c) => c.statusExclusion));
  const workers = mean(d, (c) =>
    c.socialClass === 'wage-laborer' || c.socialClass === 'artisan-yeoman' ? 100 : 0,
  );
  const need = {
    'public-health': (66 - d.housingQuality) / 60 + (crowding - 0.8) * 0.5,
    'mutual-aid': (shutOut - 24) / 90 + (44 - mean(d, (c) => c.wages)) / 120,
    school: (60 - mean(d, (c) => c.institutionalAccess)) / 80,
    press: (56 - d.publicSphere) / 70,
    meetinghouse: (52 - d.publicSphere) / 90 + (d.segregationIndex - 34) / 120,
    church: (d.anomie - 16) / 60,
    guild: (workers - 60) / 160 + (50 - mean(d, (c) => c.wages)) / 120,
    'ward-club': (d.anomie - 20) / 80,
  }[kind];
  return clamp(alongYears(LEANING[kind], state.year) + clamp(need, -0.3, 0.3), 0.5, 1.4);
}

function effortKey(action: StewardAction): string {
  return action.type === 'found-institution' ? action.kind : action.type;
}

function placeKey(action: StewardAction): string {
  return 'districtId' in action ? `${effortKey(action)}@${action.districtId}` : effortKey(action);
}

/** Share of its full good this project would do now, after recent work of the same kind. 0..1. */
export function projectReturns(state: GameState, action: StewardAction): number {
  if (action.type === 'build-corridor') return 1;
  const { effort } = recordOf(state);
  const everywhere = effort[effortKey(action)] ?? 0;
  const here = effort[placeKey(action)] ?? 0;
  return 1 / (1 + 0.75 * here + 0.1 * Math.max(0, everywhere - here));
}

export const EFFORT_FADES = 0.91;

/** What recent building and trade inspection cost to keep up each turn, until the work settles in. */
export function worksUpkeep(state: GameState): number {
  const { effort } = recordOf(state);
  return (effort['invest-housing'] ?? 0) * 0.9 + (effort['curb-exclusion'] ?? 0) * 0.5;
}

/** Call once for each project carried out. Mutates the step's own copy of the record. */
export function noteProject(state: GameState, action: StewardAction): void {
  const record = editRecord(state);
  const kind = effortKey(action);
  record.built[kind] = (record.built[kind] ?? 0) + 1;
  record.effort[kind] = (record.effort[kind] ?? 0) + 1;
  if ('districtId' in action) {
    const place = placeKey(action);
    record.effort[place] = (record.effort[place] ?? 0) + 1;
  }
  if (action.type === 'build-corridor') {
    const corridor = state.corridors.find((c) => c.id === action.corridorId);
    if (corridor) {
      remember(record, {
        year: state.year,
        kind: 'project',
        weight: 3,
        text: `${corridor.name} opened between ${state.districts[corridor.from].name} and ${state.districts[corridor.to].name}.`,
      });
    }
  }
}

const NEW_STRENGTH = 62;

/**
 * Founds a Civic Institution, or renews the one of its kind already here, and
 * returns the share of a full founding's lift that neighbors feel.
 */
export function foundOrRenew(
  state: GameState,
  district: District,
  created: Omit<District['institutions'][number], 'strength'>,
): number {
  const returns = projectReturns(state, {
    type: 'found-institution',
    districtId: district.id,
    kind: created.kind,
  });
  const fit = projectFit(state, district.id, created.kind);
  const existing = district.institutions.find((i) => i.kind === created.kind);
  if (existing) {
    const room = (100 - existing.strength) / 100;
    existing.strength = round1(
      clamp(existing.strength + NEW_STRENGTH * fit * returns * room, 0, 98),
    );
    existing.inclusivity = Math.max(existing.inclusivity, created.inclusivity);
    // A bigger hall costs more to keep, up to twice a new one.
    existing.upkeep = round1(Math.min(created.upkeep * 2, existing.upkeep + created.upkeep * 0.25));
    return Math.min(1, fit) * returns * room;
  }
  const crowd = 1 + 0.06 * Math.max(0, district.institutions.length - 1);
  district.institutions.push({
    ...created,
    strength: round1(clamp((NEW_STRENGTH * fit * (0.35 + 0.65 * returns)) / crowd, 18, 90)),
  });
  return Math.min(1, fit) * returns;
}

/** Homes one housing project adds. A bigger District gets a bigger project. */
export function homesBuilt(district: District, returns: number): number {
  const count = district.cohorts.reduce((s, c) => s + c.population, 0);
  // Homes nobody has come to fill are finished slowly.
  const empty = district.housingCapacity > Math.max(700, count * 1.25) ? 0.35 : 1;
  const size = Math.max(110, district.housingCapacity * 0.14);
  return Math.round(size * returns * empty);
}
