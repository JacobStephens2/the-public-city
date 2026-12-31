import { ERA_ORDER, getEraDef } from '../../sim/eras';
import type { InstrumentId, Law, LawClause } from '../../sim/laws/types';
import type { CivicInstitutionKind, District, DistrictId, EraId, GameState } from '../../sim/types';
import { type Plat, type Point, chance, hashText, platFor } from './plat';

/** The parts of the game the map draws. A whole `GameState` fits. */
export type FabricCity = Pick<GameState, 'year' | 'districts' | 'corridors'> &
  Partial<Pick<GameState, 'seed' | 'eraId' | 'laws' | 'incidents'>>;

/** What stands on a lot. */
export const LOT = {
  land: 0, house: 1, row: 2, tall: 3, shuttered: 4, vacant: 5, burnt: 6, garden: 7, solar: 8,
} as const;

/** What a whole block is given over to. */
export const USE = { lots: 0, square: 1, mark: 2 } as const;

/** What unbuilt ground is. */
export const LAND = { meadow: 0, field: 1, orchard: 2, wood: 3 } as const;

export type Glyph =
  | CivicInstitutionKind
  // Work and homes
  | 'works' | 'works-shut' | 'loft' | 'mill' | 'tower' | 'court'
  // Laws you can see
  | 'polling' | 'schoolhouse' | 'library' | 'watch' | 'fort' | 'fountain' | 'maypole' | 'prison'
  | 'market' | 'council-elm' | 'parking' | 'clinic' | 'signpost' | 'crowd'
  // The city's own
  | 'state-house' | 'steeple' | 'city-hall' | 'penitentiary' | 'waterworks' | 'museum' | 'stadium' | 'elm';

export interface Mark {
  id: string;
  glyph: Glyph;
  /** Middle of the building's foot. */
  x: number;
  y: number;
  /** Height for towers, count for crowds, 0..1 condition for institutions. */
  size: number;
  name?: string;
  /** Chartered by the player, so it flies a flag. */
  founded?: boolean;
  block?: number;
}

export interface DistrictSurvey {
  id: DistrictId;
  plat: Plat;
  lots: Uint8Array;
  use: Uint8Array;
  land: Uint8Array;
  marks: Mark[];
  /** Shares from 0 to 1. */
  trees: number;
  smoke: number;
  shutters: number;
  broadsides: number;
  lamps: number;
  counts: { homes: number; shuttered: number; vacant: number; gardens: number; burnt: number; works: number; idleWorks: number; towers: number; courts: number };
}

export interface CitySurvey {
  year: number;
  era: 1 | 2 | 3 | 4;
  seed: number;
  districts: DistrictSurvey[];
  corridors: FabricCity['corridors'];
  /** Ships at the wharves and in the stream. */
  ships: number;
  wharves: number;
}

const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));
/** 0 before `from`, 1 after `to`. */
const ramp = (year: number, from: number, to: number) => clamp((year - from) / (to - from), 0, 1);

/** Each Era restarts the count of homes, so growth is measured against that Era's own start. */
const starts = new Map<EraId, Record<DistrictId, { capacity: number; people: number; industry: number }>>();
function startOf(era: EraId) {
  let found = starts.get(era);
  if (!found) {
    found = Object.fromEntries(
      Object.values(getEraDef(era).createInitialDistricts()).map((d) => [d.id, {
        capacity: d.housingCapacity,
        people: peopleIn(d),
        industry: d.jobs * d.marSpecialization,
      }]),
    ) as Record<DistrictId, { capacity: number; people: number; industry: number }>;
    starts.set(era, found);
  }
  return found;
}

const peopleIn = (d: District) => d.cohorts.reduce((s, c) => s + c.population, 0);

const eraOf = (city: FabricCity): EraId =>
  city.eraId ?? (city.year < 1854 ? 'era1' : city.year < 1920 ? 'era2' : city.year < 1980 ? 'era3' : 'era4');

/** A campaign passes through each Era's own default seed; the ground under it must not move. */
function groundSeed(seed: number | undefined): number {
  return seed === undefined || ERA_ORDER.some((id) => getEraDef(id).defaultSeed === seed) ? 1682 : seed;
}

const RIVER_DISTRICTS: DistrictId[] = ['old-city', 'southwark', 'northern-liberties', 'kensington', 'frankford', 'manayunk', 'passyunk'];

function reaches(clause: LawClause, d: District, poorest: DistrictId[]): boolean {
  const where = clause.where;
  if (!where) return true;
  if (Array.isArray(where)) return where.includes(d.id);
  if (where === 'core') return d.distanceFromCore <= 1.2;
  if (where === 'outer') return d.distanceFromCore > 1.2;
  if (where === 'river') return RIVER_DISTRICTS.includes(d.id);
  return poorest.includes(d.id);
}

type Sway = (instrument: InstrumentId) => number;

/** How hard standing Laws press one way in a District: the rule as written, times how far it is obeyed. */
function swayIn(laws: Law[], d: District, poorest: DistrictId[], year: number): Sway {
  const total = new Map<InstrumentId, number>();
  for (const law of laws) {
    if (law.status !== 'standing') continue;
    for (const c of law.reading.clauses) {
      if (c.startsYear !== undefined && year < c.startsYear) continue;
      if (c.endsYear !== undefined && year > c.endsYear) continue;
      if (!reaches(c, d, poorest)) continue;
      total.set(c.instrument, (total.get(c.instrument) ?? 0) + (c.push / 100) * (law.compliance / 100) * law.force);
    }
  }
  return (id) => clamp(total.get(id) ?? 0, -1, 1);
}

/** The most works a District ever held, most of them along the rivers and rails. */
const MOST_WORKS: Record<DistrictId, number> = {
  kensington: 9, manayunk: 5, 'spring-garden': 6, 'northern-liberties': 5, frankford: 5, southwark: 4,
  germantown: 4, passyunk: 4, moyamensing: 3, 'old-city': 3, 'center-square': 2, 'west-philly': 3,
};
/** Creeks that turned mill wheels before steam. */
const MILL_STREAMS: DistrictId[] = ['germantown', 'frankford', 'manayunk'];
const TOWER_CLAIM: Record<DistrictId, [share: number, from: number]> = {
  'center-square': [1.05, 1894], 'old-city': [0.6, 1902], 'spring-garden': [0.1, 1958], 'west-philly': [0.09, 1962],
  'northern-liberties': [0.16, 2004], kensington: [0.1, 2014], southwark: [0.1, 1960], moyamensing: [0.07, 1962],
  germantown: [0.06, 1962], frankford: [0.05, 1966], manayunk: [0.05, 2012], passyunk: [0.12, 2010],
};

/** Buildings of the city's own that a Philadelphian would look for. Dates are when they are first drawn. */
const LANDMARKS: Partial<Record<DistrictId, { glyph: Glyph; x: number; y: number; from: number; to?: number; size?: number }[]>> = {
  'old-city': [
    { glyph: 'steeple', x: 436, y: 376, from: 1754, size: 15 }, // Christ Church
    { glyph: 'state-house', x: 371, y: 432, from: 1748 },
  ],
  'center-square': [{ glyph: 'city-hall', x: 278, y: 378, from: 1894 }],
  'spring-garden': [
    { glyph: 'waterworks', x: 225, y: 340, from: 1822 },
    { glyph: 'penitentiary', x: 240, y: 256, from: 1829 },
    { glyph: 'museum', x: 226, y: 322, from: 1928 },
  ],
  passyunk: [{ glyph: 'stadium', x: 256, y: 578, from: 1926 }],
  // The Treaty Elm stood at Shackamaxon until a storm in 1810.
  kensington: [{ glyph: 'elm', x: 466, y: 252, from: 1600, to: 1810 }],
};

const BURNS = /fire|burn|blaze|arson|riot|bomb/;

function surveyDistrict(city: FabricCity, d: District, laws: Law[], poorest: DistrictId[], seed: number): DistrictSurvey {
  const plat = platFor(d, seed);
  const { year } = city;
  const era = eraOf(city);
  const def = getEraDef(era);
  const start = startOf(era)[d.id];
  const sway = swayIn(laws, d, poorest, year);
  const people = peopleIn(d);
  const crowding = people / Math.max(60, d.housingCapacity);

  // Growth: the year each lot opens, read against how far ahead of or behind the usual pace this District is.
  const pace = 1.0105 ** Math.max(0, year - def.startYear);
  const size = (d.housingCapacity * 0.6 + people * 0.4) / (start.capacity * 0.6 + start.people * 0.4) / pace;
  const building = sway('home-building');
  const ahead = clamp(34 * Math.log(Math.max(0.2, size)), -32, 32) + Math.max(0, building) * 18 - (d.settled || year > 1854 ? 0 : 22);
  const reached = year + ahead;
  const squeeze = Math.max(0, crowding - 1);

  // Loss: homes left empty once people go, mostly after 1950, in patches, and least where land is dear.
  const emptied = clamp((0.91 - crowding) * 3.1, 0, 0.6) * clamp(1.5 - d.landRent / 72, 0.3, 1);
  const neglect = clamp((46 - d.housingQuality) / 100, 0, 0.3) + clamp((d.anomie - 32) / 130, 0, 0.3);
  const repair = 1 - clamp(sway('housing-standards') + sway('home-ownership') * 0.5, 0, 0.8);
  const loss = clamp((emptied + neglect * 0.6) * ramp(year, 1944, 1976) * repair + (year < 1944 ? neglect * 0.12 : 0), 0, 0.6);
  const tended = clamp((d.solidarity - 45) / 70 + sway('parks') + sway('common-ownership') * 0.5, 0, 1) * ramp(year, 1965, 1995);

  const park = sway('parks');
  const solar = clamp((year - 2018) / 38, 0, 0.82) + clamp(sway('clean-air'), 0, 1) * ramp(year, 1985, 2020) * 0.5;

  // Fire: recent burnings leave a black patch, then open ground.
  const burns = (city.incidents?.log ?? [])
    .filter((e) => e.districtId === d.id && year - e.year <= 14 && BURNS.test(e.incidentId))
    .map((e) => {
      const b = plat.blocks[Math.floor(chance(hashText(e.incidentId), e.year) * plat.blocks.length)];
      return { at: b.center, age: year - e.year };
    });

  const use = new Uint8Array(plat.blocks.length);
  const marks: Mark[] = [];
  const foot = (block: number): Point => {
    const [, , se, sw] = plat.blocks[block].quad;
    return { x: (se.x + sw.x) / 2, y: (se.y + sw.y) / 2 };
  };
  const place = (block: number, glyph: Glyph, id: string, markSize: number, more?: Partial<Mark>) => {
    use[block] = USE.mark;
    marks.push({ id, glyph, ...foot(block), size: markSize, block, ...more });
  };

  // The city's own landmarks take the nearest block.
  for (const l of LANDMARKS[d.id] ?? []) {
    if (year < l.from || (l.to && year > l.to)) continue;
    let near = 0;
    plat.blocks.forEach((b, i) => {
      if (Math.hypot(b.center.x - l.x, b.center.y - l.y + 4) < Math.hypot(plat.blocks[near].center.x - l.x, plat.blocks[near].center.y - l.y + 4)) near = i;
    });
    use[near] = USE.mark;
    marks.push({ id: `${d.id}:${l.glyph}`, glyph: l.glyph, x: l.x, y: l.y, size: l.size ?? 1, block: near });
  }

  const squareCount = Math.round(clamp(
    (d.id === 'old-city' || d.id === 'center-square' ? 2 : 0) + ramp(year, 1860, 1915) * 1.4 + park * 3.2, 0, plat.squares.length));
  for (const b of plat.squares.slice(0, squareCount)) if (!use[b]) use[b] = USE.square;

  // Civic Institutions: each keeps its site for as long as it stands.
  const sites = plat.civic.filter((b) => !use[b]);
  const seated = new Set<number>();
  const seat = (id: string): number | undefined => {
    if (seated.size >= sites.length) return undefined;
    // Early sites first, so a new charter lands where people already live.
    const reach = Math.min(sites.length, 7);
    let at = hashText(id) % reach;
    while (seated.has(at)) at = (at + 1) % sites.length;
    seated.add(at);
    return sites[at];
  };
  for (const inst of d.institutions) {
    const block = seat(inst.id);
    if (block === undefined) break;
    place(block, inst.kind, inst.id, clamp(inst.strength / 100, 0, 1), {
      name: inst.name, founded: new RegExp(`^inst-${d.id}-${inst.kind}-\\d`).test(inst.id),
    });
  }

  // Laws that put something on the street, strongest first.
  const learning = d.civics?.learning ?? 0;
  const wishes: [Glyph, number][] = [
    ['polling', sway('voting') + sway('womens-rights') * 0.4],
    ['schoolhouse', sway('schools') + Math.max(0, learning - 66) / 90],
    ['library', sway('arts')],
    ['watch', Math.max(sway('patrols'), sway('curfew') * 0.9)],
    ['fort', sway('defense')],
    ['fountain', sway('clean-water')],
    ['clinic', sway('doctors') + Math.max(0, sway('quarantine')) * 0.7],
    ['maypole', sway('festivals')],
    ['prison', sway('harsh-punishment') * 0.8],
    ['market', Math.max(sway('safe-food'), sway('price-limits'), sway('open-trade') * 0.6)],
    ['council-elm', d.jurisdiction === 'lenape-treaty' || d.distanceFromCore > 2 ? sway('lenape-rights') : 0],
    ['parking', year > 1915 ? sway('motor-traffic') : 0],
    ['signpost', Math.abs(sway('symbol'))],
  ];
  wishes.filter(([, w]) => w >= 0.22).sort((a, b) => b[1] - a[1]).slice(0, 4).forEach(([glyph, w]) => {
    const block = seat(`${d.id}:law:${glyph}`);
    if (block !== undefined) place(block, glyph, `${d.id}:law:${glyph}`, clamp(w, 0, 1));
  });

  // People in the street: a protest named by a Law's own record, or a Law resisted hard here.
  const protest = laws.reduce((most, law) => {
    if (law.status !== 'standing') return most;
    const here = law.events.some((e) => e.kind === 'protest' && year - e.year <= 6 && (!e.districtId || e.districtId === d.id));
    return here ? Math.max(most, 0.45 + law.resistance / 180) : most;
  }, 0);
  if (protest > 0) {
    const block = seat(`${d.id}:crowd`);
    if (block !== undefined) place(block, 'crowd', `${d.id}:crowd`, clamp(protest, 0, 1));
  }

  // Works, towers and courts share what is left.
  const pool = plat.trade.filter((b) => !use[b]);
  const mills = (industry: number) => Math.min(Math.ceil(pool.length * 0.34), MOST_WORKS[d.id] * clamp(industry / Math.max(9000, startOf('era2')[d.id].industry), 0, 1.15));
  const age = MILL_STREAMS.includes(d.id) ? 0.22 + ramp(year, 1810, 1862) * 0.78 : ramp(year, 1808, 1868);
  const industry = year < 1920 ? 1 : 1 - ramp(year, 1950, 1990) * 0.62;
  const running = Math.round(mills(d.jobs * d.marSpecialization) * age * industry);
  const peak = Math.round(mills(startOf('era3')[d.id].industry));
  const idle = year < 1950 ? 0 : Math.max(0, peak - running);
  const idleNow = Math.round(idle * ramp(year, 1950, 1972));
  const reused = Math.round(idleNow * ramp(year, 1992, 2030));
  const byWorks = [...pool].sort((a, b) => plat.blocks[a].chance - plat.blocks[b].chance);
  for (let i = 0; i < running + idleNow; i += 1) {
    const b = byWorks.pop();
    if (b === undefined) break;
    const glyph: Glyph = i < running ? (year < 1820 ? 'mill' : 'works') : i < running + reused ? 'loft' : 'works-shut';
    place(b, glyph, `${d.id}:works:${b}`, clamp(0.4 + plat.blocks[b].chance * 0.6, 0, 1));
  }

  const lowRise = clamp(-building * 1.5, 0, 1);
  const [claim, from] = TOWER_CLAIM[d.id];
  const boom = ramp(year, from, from + 38) * 0.34 + ramp(year, 1956, 1986) * 0.24 + ramp(year, 1986, 2040) * 0.62;
  const towers = Math.round(pool.length * claim * boom * clamp(d.landRent / 72, 0.4, 1.3) * (1 - lowRise) * (1 + Math.max(0, building) * 0.4));
  const towardHigh = d.labelPos.y < 404 ? -0.4 : 0.4;
  const forTowers = byWorks
    .filter((b) => plat.blocks[b].headroom >= 12 && !marks.some((m) => m.size === 1 && !m.name && Math.abs(m.x - plat.blocks[b].center.x) < 11 && plat.blocks[b].center.y > m.y - 8 && plat.blocks[b].center.y < m.y + 26))
    .sort((a, b) => plat.blocks[a].center.y * towardHigh + plat.blocks[a].chance * 14 - plat.blocks[b].center.y * towardHigh - plat.blocks[b].chance * 14);
  for (const b of forTowers.slice(0, towers)) {
    // Nothing rose above Penn's hat on City Hall until 1987.
    const tallest = year < 1987 ? 9 + ramp(year, 1895, 1935) * 5 : 15 + ramp(year, 1987, 2030) * 15 * claim ** 0.35;
    const r = chance(seed, b, 31);
    const height = Math.min(plat.blocks[b].headroom, (0.45 + r * 0.55) * tallest);
    byWorks.splice(byWorks.indexOf(b), 1);
    place(b, 'tower', `${d.id}:tower:${b}`, Math.round(height * 2) / 2);
  }

  const publicHomes = clamp(building, 0, 1) * 0.5 + clamp(sway('common-ownership'), 0, 1) * 0.7 + clamp(sway('housing-standards'), 0, 1) * 0.25;
  const courts = publicHomes > 0.25 && building > -0.1 ? Math.round(publicHomes * Math.min(5, byWorks.length * 0.3)) : 0;
  for (let i = 0; i < courts; i += 1) {
    const b = byWorks.shift();
    if (b !== undefined) place(b, 'court', `${d.id}:court:${b}`, 1);
  }

  // Lots.
  const { lots } = plat;
  const stands = new Uint8Array(lots.count);
  const counts = { homes: 0, shuttered: 0, vacant: 0, gardens: 0, burnt: 0, works: running, idleWorks: idleNow - reused, towers: Math.min(towers, forTowers.length), courts };
  const old = year < 1772;
  const built = new Uint8Array(plat.blocks.length);
  for (const row of plat.rows) {
    if (use[row.block]) continue;
    const alleyPull = row.alley ? squeeze * 46 + (year > 1900 ? -30 : 0) : 0;
    const center = plat.blocks[row.block].center;
    const burn = burns.find((f) => Math.hypot(f.at.x - center.x, f.at.y - center.y) < 13);
    // Back-alley houses were cleared from about 1900 on, sooner where homes must meet a standard.
    const cleared = row.alley ? ramp(year, 1895, 1965) * 0.7 + clamp(sway('housing-standards'), 0, 1) * 0.5 : 0;
    for (let i = row.first; i < row.first + row.count; i += 1) {
      const r = lots.chance[i];
      if (lots.opens[i] > reached + alleyPull) continue;
      if (cleared && r < cleared) continue;
      let what: number = LOT.row;
      const village = plat.style === 'village' && lots.opens[i] < 1846;
      if ((old && (r < 0.62 || year < 1735)) || (village && year < 1900)) what = LOT.house;
      else if (!row.alley && lots.opens[i] < 1880 && r < 0.12 + squeeze * 0.7 + d.landRent / 420) what = LOT.tall;
      const wear = lots.patch[i] * 0.82 + r * 0.18;
      if (burn) what = burn.age <= 5 ? LOT.burnt : LOT.vacant;
      else if (wear < loss) {
        what = wear < loss * 0.6 ? (r < tended * 0.75 ? LOT.garden : LOT.vacant) : LOT.shuttered;
      } else if (lowRise > 0.3 && what === LOT.tall) what = LOT.row;
      if (solar && (what === LOT.row || what === LOT.tall) && chance(seed, i, 53) < solar) what = LOT.solar;
      stands[i] = what;
      if (what === LOT.shuttered) counts.shuttered += 1;
      else if (what === LOT.vacant) counts.vacant += 1;
      else if (what === LOT.garden) counts.gardens += 1;
      else if (what === LOT.burnt) counts.burnt += 1;
      else counts.homes += 1;
      built[row.block] = 1;
    }
  }

  // Ground not yet built on: woods first, then cleared for fields and orchards.
  const land = new Uint8Array(plat.blocks.length);
  const woods = clamp(0.74 - ramp(year, 1682, 1790) * 0.58 - ramp(year, 1790, 1880) * 0.1 + park * 0.35, 0.03, 0.9);
  plat.blocks.forEach((b, i) => {
    const wild = chance(seed + 3, Math.round(b.center.x / 21), Math.round(b.center.y / 17)) * 0.7 + b.chance * 0.3;
    // Land just ahead of the houses is cleared first.
    const cleared = clamp(1 - (b.opens - reached) / 70, 0, 1) * 0.4;
    land[i] = wild < woods - cleared ? LAND.wood : b.chance < 0.2 ? LAND.orchard : b.chance < 0.82 ? LAND.field : LAND.meadow;
    if (built[i]) land[i] = LAND.meadow;
  });

  const leafy = plat.style === 'row' ? 0.07 : plat.style === 'twin' ? 0.42 : 0.36;
  marks.sort((a, b) => a.y - b.y);
  return {
    id: d.id, plat, lots: stands, use, land, marks, counts,
    trees: clamp(leafy + park * 0.75 + sway('streets') * 0.3 + sway('clean-air') * 0.2 + ramp(year, 2005, 2050) * 0.6 + ((d.civics?.sanitation ?? 50) - 50) / 400, 0, 1),
    smoke: clamp(ramp(year, 1800, 1870) * (1 - ramp(year, 1950, 1995) * 0.85) - sway('clean-air') * 0.9, 0, 1.4),
    shutters: clamp(sway('curfew') * 1.3 + sway('moral-codes') * 0.35 + (d.policingMode === 'disciplinary' ? 0.12 : 0), 0, 1),
    broadsides: clamp(protest + Math.max(0, sway('free-speech')) * 0.55, 0, 1),
    lamps: clamp(ramp(year, 1750, 1800) * 0.35 + sway('streets') * 0.5, 0, 1),
  };
}

/** Works out everything standing in the city. Pure: the same city always gives the same survey. */
export function surveyCity(city: FabricCity): CitySurvey {
  const seed = groundSeed(city.seed);
  const list = Object.values(city.districts);
  const laws = city.laws ?? [];
  const comfort = (d: District) =>
    d.cohorts.reduce((s, c) => s + c.flourishing.materialSecurity * c.population, 0) / Math.max(1, peopleIn(d));
  const poorest = [...list].sort((a, b) => comfort(a) - comfort(b)).slice(0, 3).map((d) => d.id);
  const { year } = city;
  const port = city.districts['old-city'];
  const trade = port ? swayIn(laws, port, poorest, year)('open-trade') : 0;
  const reach = ramp(year, 1682, 1790) * 0.75 + ramp(year, 1790, 1890) * 0.55;
  const decline = 1 - ramp(year, 1948, 1985) * 0.72;
  return {
    year,
    era: year < 1854 ? 1 : year < 1920 ? 2 : year < 1980 ? 3 : 4,
    seed,
    districts: list.map((d) => surveyDistrict(city, d, laws, poorest, seed)),
    corridors: city.corridors,
    ships: Math.round(clamp((2 + reach * 15) * decline * (1 + trade * 0.7), 0, 26)),
    wharves: clamp((0.1 + reach * 0.9) * (1 + trade * 0.3), 0, 1),
  };
}

/** Where a District's Civic Institutions stand, for naming them on hover. */
export function institutionSites(survey: CitySurvey, id: DistrictId): Mark[] {
  return survey.districts.find((d) => d.id === id)?.marks.filter((m) => m.name) ?? [];
}

/** True when two surveys would print the same sheet. */
export function sameCity(a: CitySurvey, b: CitySurvey): boolean {
  return a.year === b.year && a.seed === b.seed && a.ships === b.ships && a.districts.length === b.districts.length &&
    a.corridors.every((c, i) => b.corridors[i]?.id === c.id && b.corridors[i].built === c.built) &&
    a.districts.every((d, i) => {
      const o = b.districts[i];
      return d.trees === o.trees && d.smoke === o.smoke && d.shutters === o.shutters && d.broadsides === o.broadsides &&
        d.marks.length === o.marks.length && d.marks.every((m, k) => m.id === o.marks[k].id && m.glyph === o.marks[k].glyph && m.size === o.marks[k].size) &&
        d.lots.length === o.lots.length && d.lots.every((l, k) => l === o.lots[k]) && d.use.every((u, k) => u === o.use[k]);
    });
}
