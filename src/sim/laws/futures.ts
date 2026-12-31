import { advanceQuietly, applyStewardAction, resolveInflectionChoice, transitionToNextEra } from '../engine';
import { computeCityPortrait } from '../flourishing';
import { localProjects, petitionFloor, urgentPetition } from '../petitions';
import { round1 } from '../rng';
import type { DistrictId, GameState, PetitionMeasure, StewardAction } from '../types';
import { enactLaw } from './politics';
import type { LawFuturePoint, LawFutures, LawReading } from './types';

/**
 * Both futures share one Steward and one run of luck. The Steward keeps a reserve, answers whatever is urgent in the city
 * in front of them, and otherwise does the same public works on the same dates in both. Luck is drawn by name (see
 * `rollFor`), so the same storms and booms come to both. What is left between the two lines is the Law.
 * A few such pairs, each with other luck, are averaged so that no one lucky year draws the picture.
 */
const PAIRS = 3;
const RESERVE = 110;
/** The Steward puts a little more by each turn, and lets a Law draw on it before giving up any public work. */
const SAVING = 7;
const BARE = 30;
const HELPS: Record<PetitionMeasure, 'housing' | 'aid' | 'trades'> = { bodilyHealth: 'housing', socialBelonging: 'aid', civicVoice: 'trades' };
type Works = Map<number, StewardAction>;

function answerUrgent(state: GameState): GameState {
  const need = urgentPetition(state);
  if (!need) return state;
  const works = localProjects(need.districtId);
  const usual = applyStewardAction(state, works[HELPS[need.measure]]);
  if (usual !== state && petitionFloor(usual.districts[need.districtId], need.measure) >= need.target) return usual;
  // The usual answer falls short. Take whichever single project does most.
  let best = usual;
  for (const action of Object.values(works)) {
    const next = applyStewardAction(state, action);
    if (petitionFloor(next.districts[need.districtId], need.measure) > petitionFloor(best.districts[need.districtId], need.measure)) best = next;
  }
  return best;
}

/** One modest project for the worst-off Cohort, if there is money to spare. */
function publicWork(state: GameState, turn: number): StewardAction | undefined {
  if (turn % 2 || state.treasury < RESERVE + 30 + SAVING * turn || state.politicalCapital < 4) return undefined;
  let worst: { id: DistrictId; score: number; measure: PetitionMeasure } | undefined;
  for (const d of Object.values(state.districts)) {
    for (const c of d.cohorts) {
      if (c.population < 40 || (worst && c.flourishing.overall >= worst.score)) continue;
      const f = c.flourishing;
      const measure = f.bodilyHealth <= f.socialBelonging && f.bodilyHealth <= f.civicVoice ? 'bodilyHealth' : f.socialBelonging <= f.civicVoice ? 'socialBelonging' : 'civicVoice';
      worst = { id: d.id, score: f.overall, measure };
    }
  }
  if (!worst) return undefined;
  const works = localProjects(worst.id);
  const full = state.districts[worst.id].institutions.length >= 4;
  return full && worst.measure === 'socialBelonging' ? works.trades : works[HELPS[worst.measure]];
}

/** Gets past anything waiting for the player, so that time can move. Null when the campaign is over. */
function ready(state: GameState, salt: number): GameState | null {
  let s: GameState | null = state;
  for (let i = 0; s && i < 4; i++) {
    if (s.failure) return null;
    if (s.pendingInflection) s = resolveInflectionChoice(s, s.pendingInflection.options[0].id);
    else if (s.eraComplete) { s = transitionToNextEra(s); if (s) s = { ...s, rngState: s.rngState ^ salt }; } else return s;
  }
  return s;
}

interface Frame { point: LawFuturePoint; rent: Record<string, number>; flourishing: Record<string, number> }

function look(state: GameState): Frame {
  const portrait = computeCityPortrait(state.districts, state.factions, state.stewardLegitimacy);
  const rent: Record<string, number> = {};
  const flourishing: Record<string, number> = {};
  let people = 0;
  let burden = 0;
  let apart = 0;
  for (const d of Object.values(state.districts)) {
    let here = 0;
    let r = 0;
    let f = 0;
    for (const c of d.cohorts) { here += c.population; r += c.rentBurden * c.population; f += c.flourishing.overall * c.population; }
    rent[d.id] = here ? r / here : 0;
    flourishing[d.id] = here ? f / here : 0;
    people += here;
    burden += r;
    apart += d.segregationIndex * here;
  }
  return {
    rent, flourishing,
    point: {
      year: state.year, equityFloor: portrait.equityFloor, flourishing: portrait.meanFlourishing, rentBurden: burden / Math.max(1, people),
      separation: apart / Math.max(1, people), population: people, treasury: state.treasury, legitimacy: state.stewardLegitimacy,
    },
  };
}

/** Plays on. Give it `works` from another run to repeat that run's public works. */
function playOn(start: GameState, turns: number, salt: number, works?: Works): { frames: Frame[]; works: Works; end: GameState; fell?: LawFuturesFall } {
  const frames = [look(start)];
  const done: Works = new Map();
  let state = start;
  let step = 2;
  let fell: LawFuturesFall | undefined;
  let over = false;
  for (let turn = 0; turn < turns; turn++) {
    const next: GameState | null = over ? null : ready(state, salt);
    if (!next) {
      if (!over && !state.failure) break;
      over = true;
      // The city has slipped from the Steward's hands. Its last numbers stand.
      frames.push({ ...frames[frames.length - 1], point: { ...frames[frames.length - 1].point, year: frames[frames.length - 1].point.year + step } });
      continue;
    }
    const urgent = answerUrgent(next);
    const work = works ? works.get(turn) : publicWork(urgent, turn);
    if (work) done.set(turn, work);
    const after = work ? applyStewardAction(urgent, work) : urgent;
    const paid = after.treasury >= BARE ? after : urgent;
    state = advanceQuietly(paid);
    step = state.year - next.year || step;
    if (state.failure) fell = { year: state.year, title: state.failure.title };
    frames.push(look(state));
  }
  return { frames, works: done, end: state, fell };
}

type LawFuturesFall = NonNullable<LawFutures['fallsWith']>;

/** Two cities under the same Steward and the same luck, for checking what one Law does. */
export function playPair(without: GameState, withLaw: GameState, years: number): [GameState, GameState] {
  const turns = Math.ceil(years / 2);
  const plain = playOn(without, turns, 0);
  return [plain.end, playOn(withLaw, turns, 0, plain.works).end];
}

/** Plays the city forward twice. Deterministic, no input from the player. */
export function lawFutures(input: GameState, text: string, reading: LawReading, years: number): LawFutures {
  const today = ready(input, 0) ?? input;
  // The question is what the law would do, so a Steward short of Political Capital may still ask it.
  const signed = enactLaw({ ...today, politicalCapital: Math.max(today.politicalCapital, 8) }, text, reading);
  const law: GameState = signed.laws === today.laws ? today
    : { ...signed, politicalCapital: Math.max(0, signed.politicalCapital - Math.max(0, 8 - today.politicalCapital)) };
  const turns = Math.max(1, Math.ceil(years / 2));
  const standing = today.laws?.filter((l) => l.status === 'standing').length ?? 0;
  const pairs = standing > 8 ? 1 : standing > 3 ? 2 : PAIRS;
  const runs = Array.from({ length: pairs }, (_, i) => {
    const salt = i === 0 ? 0 : Math.imul(i, 0x9e3779b1) | 0;
    const without = playOn({ ...today, rngState: today.rngState ^ salt }, turns, salt);
    const withLaw = playOn({ ...law, rngState: law.rngState ^ salt }, turns, salt, without.works);
    return { without, withLaw };
  });
  const length = Math.min(...runs.flatMap((r) => [r.without.frames.length, r.withLaw.frames.length]));
  const mean = (value: (r: (typeof runs)[number]) => number) => round1(runs.reduce((s, r) => s + value(r), 0) / runs.length);
  const point = (side: 'without' | 'withLaw', i: number): LawFuturePoint => {
    const of = (key: keyof LawFuturePoint) => mean((r) => r[side].frames[i].point[key]);
    return {
      year: runs[0][side].frames[i].point.year, equityFloor: of('equityFloor'), flourishing: of('flourishing'), rentBurden: of('rentBurden'), separation: of('separation'),
      population: Math.round(of('population')), treasury: Math.round(of('treasury')), legitimacy: of('legitimacy'),
    };
  };
  const steps = Array.from({ length }, (_, i) => i);
  const frames = steps.map((i) => ({
    year: runs[0].without.frames[i].point.year,
    byDistrict: Object.fromEntries((Object.keys(today.districts) as DistrictId[]).map((id) => [id, {
      rentWith: mean((r) => r.withLaw.frames[i].rent[id] ?? 0), rentWithout: mean((r) => r.without.frames[i].rent[id] ?? 0),
      flourishingWith: mean((r) => r.withLaw.frames[i].flourishing[id] ?? 0), flourishingWithout: mean((r) => r.without.frames[i].flourishing[id] ?? 0),
    }])) as LawFutures['byDistrict'],
  }));
  return {
    withLaw: steps.map((i) => point('withLaw', i)), withoutLaw: steps.map((i) => point('without', i)), byDistrict: frames[frames.length - 1].byDistrict, frames,
    ...(runs[0].withLaw.fell && { fallsWith: runs[0].withLaw.fell }), ...(runs[0].without.fell && { fallsWithout: runs[0].without.fell }),
  };
}
