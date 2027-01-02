// The machine players used by scripts/playtest.ts and scripts/campaign.ts.
import { advanceTurn, applyStewardAction, estimateNextTurnTreasury } from '../src/sim/engine';
import { pendingIncident, resolveIncident } from '../src/sim/incidents';
import { enactLaw, type LawReading } from '../src/sim/laws';
import {
  petitionFloor,
  petitionMedal,
  petitionOffers,
  pledgePetition,
  urgentPetition,
} from '../src/sim/petitions';
import { nextRandom } from '../src/sim/rng';
import type {
  CivicInstitutionKind,
  DistrictId,
  GameState,
  GovernanceMode,
  InflectionPoint,
  StewardAction,
} from '../src/sim/types';
import { suggestedResponses } from '../src/ui/petitionPresentation';
import { LAWBOOK } from './lawbook';

export interface Strategy {
  name: string;
  family: 'idle' | 'petition' | 'spam' | 'themed' | 'greedy' | 'search' | 'random' | 'laws';
  govern: (city: GameState, run: number) => GameState;
  /** Which way to go at an Inflection Point. Left out: the choices rotate with the run. */
  decide?: (point: InflectionPoint, city: GameState) => number;
}

/** How a player answers the question on the desk: idle players never do, careless ones take what comes. */
export function answerIncident(city: GameState, player: Strategy, run: number): GameState {
  const asked = pendingIncident(city);
  if (!asked || player.family === 'idle') return city;
  if (player.family === 'petition' || player.family === 'random' || player.name.startsWith('only '))
    return resolveIncident(city, (city.turn + run) % asked.choices.length);
  const worth = (c: GameState) =>
    c.portrait.meanFlourishing * 3 + c.portrait.equityFloor + c.stewardLegitimacy * 0.15 + c.treasury * 0.04 + c.politicalCapital * 0.2;
  const outcomes = asked.choices.map((_, i) => resolveIncident(city, i));
  return outcomes.reduce((best, next) => (worth(next) > worth(best) ? next : best));
}

const RETRY_YEARS = 24;

/** The same player, who also keeps these Laws on the books, signing again some years after one falls. */
export function withLaws(player: Strategy, laws: readonly LawReading[], name = laws.map((l) => l.title).join(' + ')): Strategy {
  return {
    ...player, name, family: 'laws',
    govern: (city, run) => {
      if (city.turn > 0) {
        for (const reading of laws) {
          const last = city.laws?.findLast((l) => l.reading.title === reading.title);
          if (last && (last.status === 'standing' || city.year - last.year < RETRY_YEARS)) continue;
          city = enactLaw(city, reading.title, reading);
        }
      }
      return player.govern(city, run);
    },
  };
}

/* ---- The plans that came with the first playtest ---- */

export const petitionPlans = [
  'pass', 'opening only', 'stop at Bronze', 'Old City only', 'urgent only', 'Atlas relief',
  'every third turn', 'cheapest', 'largest gain', 'bold', 'keep reserves',
] as const;
export type PetitionPlan = (typeof petitionPlans)[number];

export function followPetitions(city: GameState, plan: PetitionPlan): GameState {
  const urgent = urgentPetition(city);
  if (
    plan === 'pass' ||
    (plan === 'opening only' && city.turn > 0) ||
    (plan === 'stop at Bronze' && petitionMedal(city)) ||
    (plan === 'every third turn' && city.turn % 3 !== 0) ||
    ((plan === 'urgent only' || plan === 'Atlas relief') && !urgent)
  )
    return city;
  if (plan === 'Old City only') {
    return city.turn % 2 === 0
      ? applyStewardAction(city, { type: 'invest-housing', districtId: 'old-city' })
      : city;
  }
  const [regular, bold] = petitionOffers(city);
  const offer = city.petitions?.active ?? (plan === 'bold' && city.turn && bold ? bold : regular);
  if (!offer) return city;
  const { districtId, measure, target } = offer;
  const initial = city;
  while (true) {
    const now = petitionFloor(city.districts[districtId], measure);
    if (now >= target) return city;
    const best = suggestedResponses(city, offer)
      .filter((r) => !r.unavailable && r.value > now)
      .sort((a, b) => (plan === 'cheapest' ? a.cost - b.cost : b.value - a.value))[0];
    if (!best || (plan === 'keep reserves' && !urgent && city.treasury - best.cost < 40)) return city;
    if (city === initial && plan !== 'Atlas relief') city = pledgePetition(city, districtId);
    city = applyStewardAction(city, best.action);
    if (plan === 'cheapest' || plan === 'every third turn') return city;
  }
}

/* ---- Shared helpers ---- */

export const kinds: CivicInstitutionKind[] = [
  'meetinghouse', 'church', 'mutual-aid', 'guild', 'school', 'ward-club', 'public-health', 'press',
];
const ids = (city: GameState) => Object.keys(city.districts) as DistrictId[];
const count = (city: GameState, id: DistrictId) =>
  city.districts[id].cohorts.reduce((s, c) => s + c.population, 0);
const lowest = (city: GameState, id: DistrictId) =>
  Math.min(100, ...city.districts[id].cohorts.map((c) => c.flourishing.overall));
const shutOut = (city: GameState, id: DistrictId) =>
  Math.max(0, ...city.districts[id].cohorts.map((c) => c.statusExclusion));
const by = (city: GameState, score: (id: DistrictId) => number) =>
  ids(city).sort((a, b) => score(a) - score(b));
const worstOff = (city: GameState) => by(city, (id) => lowest(city, id))[0];
const strength = (city: GameState, id: DistrictId, kind: CivicInstitutionKind) =>
  city.districts[id].institutions.filter((i) => i.kind === kind).reduce((s, i) => s + i.strength, 0);

const found = (districtId: DistrictId, kind: CivicInstitutionKind): StewardAction => ({
  type: 'found-institution', districtId, kind,
});

/** Reads the balance the game shows: would this still leave the chest above water in ten years? */
function affords(city: GameState, reserve: number): boolean {
  const { netDelta } = estimateNextTurnTreasury(city);
  return netDelta >= 0 || city.treasury + netDelta * 5 >= reserve * 0.5;
}

/** Tries each action in turn while money above `reserve` and capital last. */
function work(city: GameState, plan: ((city: GameState) => StewardAction | undefined)[], reserve: number) {
  for (const next of plan) {
    const action = next(city);
    if (!action) continue;
    const after = applyStewardAction(city, action);
    if (after !== city && after.treasury >= reserve && affords(after, reserve)) city = after;
  }
  return city;
}

/** Meets an urgent petition with whatever helps it most. */
function answerUrgent(city: GameState): GameState {
  return urgentPetition(city) ? followPetitions(city, 'Atlas relief') : city;
}

const thinnest = (kind: CivicInstitutionKind) => (city: GameState) =>
  found(by(city, (id) => strength(city, id, kind) - count(city, id) / 200)[0], kind);
const buildHomes = (city: GameState): StewardAction => ({
  type: 'invest-housing',
  districtId: by(city, (id) => {
    const d = city.districts[id];
    return d.housingQuality - (count(city, id) / d.housingCapacity) * 40;
  })[0],
});
const openTrades = (city: GameState): StewardAction => ({
  type: 'curb-exclusion', districtId: by(city, (id) => -shutOut(city, id))[0],
});
const openLine = (city: GameState): StewardAction | undefined => {
  const line = city.corridors.find((c) => !c.built && c.unlockYear <= city.year);
  return line && { type: 'build-corridor', corridorId: line.id };
};
const govern = (mode: GovernanceMode) => (city: GameState): StewardAction | undefined => {
  const id = by(city, (x) => -count(city, x)).find((x) => city.districts[x].targetPolicingMode !== mode);
  return id && { type: 'shift-governance-mode', districtId: id, mode };
};
const reform = (): StewardAction => ({ type: 'civil-service-reform' });
const every = (n: number, at: number, make: (c: GameState) => StewardAction | undefined) =>
  (city: GameState) => (city.turn % n === at ? make(city) : undefined);

/** Leans to the option whose tag comes first in the list. */
const lean = (...tags: string[]) => (point: InflectionPoint) => {
  for (const t of tags) {
    const i = point.options.findIndex((o) => o.modeTag === t);
    if (i >= 0) return i;
  }
  return 0;
};
const richest = (point: InflectionPoint) =>
  point.options.reduce((best, o, i) => (o.treasuryDelta > point.options[best].treasuryDelta ? i : best), 0);
const first = () => 0;

/* ---- Every action a Steward could take now ---- */

export function choices(city: GameState): StewardAction[] {
  const out: StewardAction[] = [{ type: 'civil-service-reform' }];
  for (const id of ids(city)) {
    for (const kind of kinds) out.push(found(id, kind));
    out.push({ type: 'invest-housing', districtId: id }, { type: 'curb-exclusion', districtId: id });
    for (const mode of ['biopolitical', 'disciplinary'] as const) {
      if (city.districts[id].targetPolicingMode !== mode)
        out.push({ type: 'shift-governance-mode', districtId: id, mode });
    }
  }
  for (const c of city.corridors) if (!c.built) out.push({ type: 'build-corridor', corridorId: c.id });
  return out;
}

type Goal = (city: GameState) => number;
const lifeOf = (key: 'materialSecurity' | 'bodilyHealth' | 'socialBelonging' | 'dignityInclusion' | 'civicVoice') =>
  (city: GameState) => {
    let sum = 0, people = 0;
    for (const d of Object.values(city.districts))
      for (const c of d.cohorts) {
        sum += c.flourishing[key] * c.population;
        people += c.population;
      }
    return sum / people;
  };
export const goals: Record<string, Goal> = {
  'everyone (mean)': (c) => c.portrait.meanFlourishing,
  'the worst-off (floor)': (c) => c.portrait.equityFloor + c.portrait.meanFlourishing * 0.3,
  health: (c) => lifeOf('bodilyHealth')(c) + lifeOf('materialSecurity')(c) * 0.5,
  'voice and dignity': (c) => lifeOf('civicVoice')(c) + lifeOf('dignityInclusion')(c),
  belonging: lifeOf('socialBelonging'),
};

/** Takes the action that helps `goal` most for its price, again and again. */
function greedy(city: GameState, goal: Goal, reserve: number): GameState {
  city = answerUrgent(city);
  while (city.politicalCapital > 0 && city.treasury > reserve + 18) {
    const now = goal(city);
    let best = city, gain = 0.02;
    for (const action of choices(city)) {
      const next = applyStewardAction(city, action);
      if (next === city || next.treasury < reserve || !affords(next, reserve)) continue;
      const g = (goal(next) - now) / (18 + city.treasury - next.treasury);
      if (g * 20 > gain) { gain = g * 20; best = next; }
    }
    if (best === city) break;
    city = best;
  }
  return city;
}

/** Looks `turns` ahead: tries the best few actions, plays each on without acting, keeps the best city. */
function lookAhead(city: GameState, goal: Goal, turns: number, reserve: number): GameState {
  city = answerUrgent(city);
  const settle = (c: GameState) => {
    let end = c;
    for (let i = 0; i < turns; i++) end = advanceTurn(end);
    const broke = Math.min(0, estimateNextTurnTreasury(end).projectedTreasury - reserve);
    return goal(end) + end.stewardLegitimacy * 0.12 + broke * 0.2 - (end.failure ? 100 : 0);
  };
  for (let n = 0; n < 3 && city.politicalCapital > 0; n++) {
    const now = goal(city);
    const tries = choices(city)
      .map((action) => applyStewardAction(city, action))
      .filter((next) => next !== city && next.treasury >= reserve && affords(next, reserve))
      .map((next) => ({ next, quick: goal(next) - now }))
      .sort((a, b) => b.quick - a.quick)
      .slice(0, 7);
    let best = city, score = settle(city) + 0.1;
    for (const { next } of tries) {
      const s = settle(next);
      if (s > score) { score = s; best = next; }
    }
    if (best === city) break;
    city = best;
  }
  return city;
}

function atRandom(city: GameState): GameState {
  let rng = city.rngState ^ 0x5bd1e995;
  for (let n = 0; n < 2; n++) {
    const all = choices(city);
    const r = nextRandom(rng);
    rng = r.nextState;
    city = applyStewardAction(city, all[Math.floor(r.value * all.length)]);
  }
  return city;
}

/* ---- The players ---- */

const spam = (name: string, make: (city: GameState) => StewardAction | undefined): Strategy => ({
  name: `only ${name}`,
  family: 'spam',
  govern: (city) => {
    for (let n = 0; n < 8; n++) {
      const action = make(city);
      const next = action ? applyStewardAction(city, action) : city;
      if (next === city) return city;
      city = next;
    }
    return city;
  },
});

type Plan = ((city: GameState) => StewardAction | undefined)[];

const themed = (
  name: string,
  reserve: number,
  decide: Strategy['decide'],
  plan: Plan,
  answer: (city: GameState) => GameState,
): Strategy => ({
  name, family: 'themed', decide,
  govern: (city) => work(answer(city), plan, reserve),
});

/** Answers urgent petitions, and pledges to an ordinary one when the player's own kind of work would keep it. */
const pledging = (...own: string[]) => (city: GameState): GameState => {
  if (urgentPetition(city)) return answerUrgent(city);
  if (city.petitions?.active || city.turn < 1) return city;
  for (const offer of petitionOffers(city)) {
    const fit = suggestedResponses(city, offer).find(({ action, unavailable, value }) =>
      !unavailable && value >= offer.target &&
      own.includes(action.type === 'found-institution' ? action.kind : action.type));
    if (fit && city.treasury - fit.cost >= 30)
      return applyStewardAction(pledgePetition(city, offer.districtId), fit.action);
  }
  return city;
};

export const strategies: Strategy[] = [
  ...petitionPlans.map((plan): Strategy => ({
    name: plan,
    family: plan === 'pass' ? 'idle' : 'petition',
    govern: (city) => followPetitions(city, plan),
  })),
  {
    // Takes the bold petition when two projects could keep it, the ordinary one otherwise.
    name: 'bold but careful', family: 'petition', decide: first,
    govern: (city) => {
      const [regular, bold] = petitionOffers(city);
      if (urgentPetition(city) || city.petitions?.active || !bold) return followPetitions(city, 'largest gain');
      let tried = city;
      for (let n = 0; n < 2; n++) {
        const best = suggestedResponses(tried, bold).filter((r) => !r.unavailable).sort((a, b) => b.value - a.value)[0];
        if (best) tried = applyStewardAction(tried, best.action);
      }
      const reach = petitionFloor(tried.districts[bold.districtId], bold.measure) >= bold.target + 1;
      const plan = reach && affords(tried, 40) ? pledgePetition(city, bold.districtId) : pledgePetition(city, regular.districtId);
      return followPetitions(plan, 'largest gain');
    },
  },
  ...kinds.map((kind) => spam(kind, (city) => found(worstOff(city), kind))),
  spam('homes', (city) => ({ type: 'invest-housing', districtId: worstOff(city) })),
  spam('open trades', (city) => ({ type: 'curb-exclusion', districtId: worstOff(city) })),
  spam('reform', reform),
  spam('health government', govern('biopolitical')),

  // The same one project all the way, but played with care: urgent petitions answered, money kept back.
  ...([
    ['mutual aid', thinnest('mutual-aid')], ['homes', buildHomes], ['open trades', openTrades],
    ['clinics', thinnest('public-health')], ['reading rooms', thinnest('press')],
  ] as const).map(([name, make]): Strategy => ({
    ...themed(`always ${name}`, 60, first, [make, make], answerUrgent), family: 'spam',
  })),

  themed('home builder', 70, first, [buildHomes, every(8, 0, openLine), every(4, 1, thinnest('public-health')), every(4, 3, thinnest('church'))], pledging('invest-housing')),
  themed('open doors', 70, lean('pluralist', 'biopolitical'), [
    openTrades, every(3, 0, thinnest('press')), every(5, 1, reform), every(4, 2, thinnest('school')),
  ], pledging('curb-exclusion', 'press')),
  themed('healer', 70, lean('biopolitical', 'pluralist'), [
    govern('biopolitical'), every(2, 0, thinnest('public-health')), every(2, 1, thinnest('mutual-aid')), every(3, 0, buildHomes),
  ], pledging('mutual-aid', 'invest-housing')),
  themed('halls and schools', 70, first, [
    every(3, 0, thinnest('school')), every(3, 1, thinnest('guild')), every(3, 2, thinnest('meetinghouse')), every(4, 0, openTrades),
  ], pledging('mutual-aid', 'press')),
  themed('a bit of everything', 70, first, [
    every(4, 0, buildHomes), every(4, 1, thinnest('mutual-aid')), every(4, 2, openTrades), every(4, 3, thinnest('school')), every(6, 0, openLine), every(8, 5, reform),
  ], pledging('invest-housing', 'mutual-aid', 'curb-exclusion', 'press')),
  themed('ward boss', 60, richest, [every(2, 0, thinnest('ward-club')), every(2, 1, openTrades), openLine],
    (city) => followPetitions(city, 'keep reserves')),
  themed('kind boss', 70, first, [
    every(4, 0, buildHomes), every(4, 1, thinnest('mutual-aid')), every(4, 2, openTrades), every(3, 2, thinnest('ward-club')), every(6, 0, openLine),
  ], pledging('invest-housing', 'mutual-aid', 'curb-exclusion')),
  themed('iron hand', 60, lean('disciplinary', 'sovereign'), [every(2, 0, govern('disciplinary')), every(2, 1, openTrades), every(3, 0, thinnest('mutual-aid'))],
    (city) => followPetitions(city, 'keep reserves')),
  themed('bricks and a few halls', 60, first, [buildHomes, every(4, 1, thinnest('mutual-aid')), every(3, 0, openTrades)], answerUrgent),
  themed('merchant prince', 130, richest, [openLine, every(3, 0, buildHomes)], answerUrgent),

  ...Object.entries(goals).map(([name, goal]): Strategy => ({
    name: `greedy: ${name}`, family: 'greedy', decide: first,
    govern: (city) => greedy(city, goal, 60),
  })),
  {
    name: 'look ahead', family: 'search', decide: first,
    govern: (city) => lookAhead(city, goals['the worst-off (floor)'], 3, 60),
  },
  { name: 'random', family: 'random', govern: atRandom },
];

const named = (name: string) => strategies.find((s) => s.name === name)!;
const titled = (...titles: string[]) => titles.map((t) => LAWBOOK.find((l) => l.title === t)!);

/** Players who govern mostly by Law. */
export const lawmakers: Strategy[] = [
  withLaws(named('a bit of everything'), titled(
    'Tax the empty lots', 'One law for every neighbor', 'Everyone votes, women too', 'Water in every street', 'Open books and honest hiring',
  ), 'reformer'),
  withLaws(named('a bit of everything'), titled('Constables on every corner', 'The Steward decides', 'No unions', 'No more newcomers'), 'strong hand'),
  withLaws(named('urgent only'), titled(
    'Tax the empty lots', 'A doctor for everyone', 'One law for every neighbor', 'Open books and honest hiring', 'A living wage',
  ), 'laws and nothing else'),
];
/** One careful player with each Law alone. */
export const singleLaws: Strategy[] = LAWBOOK.map((l) => withLaws(named('a bit of everything'), [l], `law: ${l.title}`));
