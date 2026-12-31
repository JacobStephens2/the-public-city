import type { DistrictId } from '../types';
import { INSTRUMENT_BY_ID } from './instruments';
import type { InstrumentId, LawClause, LawGroup, LawPlace, LawReading } from './types';

const GROUPS: Record<LawGroup, true> = {
  landlords: true, merchants: true, artisans: true, laborers: true, poor: true, excluded: true, newcomers: true,
  women: true, children: true, elders: true, 'faith-minorities': true, enslaved: true, lenape: true,
};
const DISTRICTS: Record<DistrictId, true> = {
  'old-city': true, 'center-square': true, southwark: true, moyamensing: true, 'northern-liberties': true, kensington: true,
  'spring-garden': true, germantown: true, frankford: true, manayunk: true, 'west-philly': true, passyunk: true,
};
const AREAS = ['core', 'outer', 'river', 'poorest'] as const;
const MAX_CLAUSES = 5;
const MAX_CANNOT = 3;

type Loose = Record<string, unknown>;

const isObject = (value: unknown): value is Loose => typeof value === 'object' && value !== null && !Array.isArray(value);

/** One line of plain text, no control characters, cut at a word. */
function line(value: unknown, max: number): string {
  if (typeof value !== 'string') return '';
  const flat = value.replace(/[\p{Cc}\p{Cf}\s]+/gu, ' ').trim();
  if (flat.length <= max) return flat;
  const cut = flat.slice(0, max - 1);
  const space = cut.lastIndexOf(' ');
  return `${(space > max / 2 ? cut.slice(0, space) : cut).trimEnd()}…`;
}

function year(value: unknown): number | undefined {
  const n = typeof value === 'string' && value.trim() ? Number(value) : value;
  return typeof n === 'number' && Number.isFinite(n) && n >= 1600 && n <= 2400 ? Math.round(n) : undefined;
}

function place(value: unknown): LawPlace | undefined {
  if (typeof value === 'string') {
    const area = AREAS.find((a) => a === value);
    return area ?? (Object.hasOwn(DISTRICTS, value) ? [value as DistrictId] : undefined);
  }
  if (!Array.isArray(value)) return undefined;
  const ids = [...new Set(value)].filter((id): id is DistrictId => typeof id === 'string' && Object.hasOwn(DISTRICTS, id));
  if (ids.length > 0) return ids.length === Object.keys(DISTRICTS).length ? undefined : ids;
  return AREAS.find((a) => a === value[0]);
}

function clause(value: unknown): LawClause | undefined {
  if (!isObject(value)) return undefined;
  const { instrument } = value;
  if (typeof instrument !== 'string' || !Object.hasOwn(INSTRUMENT_BY_ID, instrument)) return undefined;
  const push = typeof value.push === 'string' && value.push.trim() ? Number(value.push) : value.push;
  if (typeof push !== 'number' || Number.isNaN(push)) return undefined;
  const size = Math.round(Math.max(-100, Math.min(100, push)));
  if (size === 0) return undefined;
  const who = (Array.isArray(value.who) ? value.who : [value.who]).filter((g): g is LawGroup => typeof g === 'string' && Object.hasOwn(GROUPS, g));
  const where = place(value.where);
  const startsYear = year(value.startsYear);
  let endsYear = year(value.endsYear);
  if (startsYear !== undefined && endsYear !== undefined && endsYear <= startsYear) endsYear = undefined;
  return {
    instrument: instrument as InstrumentId,
    push: size,
    ...(who.length > 0 ? { who: [...new Set(who)] } : {}),
    ...(where ? { where } : {}),
    ...(startsYear !== undefined ? { startsYear } : {}),
    ...(endsYear !== undefined ? { endsYear } : {}),
    words: line(value.words, 200),
  };
}

/**
 * Checks and repairs a Reading from any source: a model, a save, the clerk.
 * Returns undefined only when there is nothing in it to use.
 */
export function normalizeReading(json: unknown): LawReading | undefined {
  if (!isObject(json)) return undefined;
  const clauses: LawClause[] = [];
  for (const item of Array.isArray(json.clauses) ? json.clauses : []) {
    const good = clause(item);
    // One Instrument, one clause, unless it differs by group or place.
    const key = (c: LawClause) => `${c.instrument}|${c.who?.join() ?? ''}|${c.where?.toString() ?? ''}`;
    if (good && clauses.length < MAX_CLAUSES && !clauses.some((c) => key(c) === key(good))) clauses.push(good);
  }
  const reader = json.reader === 'live' ? 'live' : 'clerk';
  const cannot = (Array.isArray(json.cannot) ? json.cannot : []).map((c) => line(c, 160)).filter(Boolean).slice(0, MAX_CANNOT);
  const reply = line(json.reply, 240);

  if (json.kind === 'not-a-law')
    return { title: line(json.title, 48) || 'Not a law', kind: 'not-a-law', clauses: [], cannot: [], reply: reply || 'The clerk can find no law in that.', reader };
  if (clauses.length === 0) return undefined;
  return {
    title: line(json.title, 48) || 'A new law',
    kind: clauses.every((c) => c.instrument === 'symbol') ? 'symbolic' : 'law',
    clauses,
    cannot,
    ...(reply ? { reply } : {}),
    reader,
  };
}
