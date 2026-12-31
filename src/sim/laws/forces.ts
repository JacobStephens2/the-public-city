import { purseShare, taxFactor } from '../campaign/turn';
import { clamp, round1 } from '../rng';
import type { Cohort, District, DistrictCivics, DistrictId, GameState } from '../types';
import { ensureCivics, usualCivics, usualFranchise } from './civics';
import { MECHANISMS, type CityLever, type Effect, type Lever, type Mechanism } from './mechanisms';
import { clauseShare, placeDistricts, targetShare, type Target } from './scope';
import type { Law, LawClause, LawLedger } from './types';

/** One clause at work this turn. */
interface ActiveClause {
  law: Law;
  clause: LawClause;
  mechanism: Mechanism;
  sign: 1 | -1;
  /** Everything but the push itself: force, obedience, the year, whether there is money to run it. */
  carry: number;
  size: number;
  age: number;
  places: Set<DistrictId>;
  /** Undefined means everybody. */
  who?: LawClause['who'];
}

const CITY = new Set<Lever>(['patronage', 'inertia', 'standing', 'capital']);
const PEOPLE = new Set<Lever>(['burden', 'wage', 'access', 'material', 'health', 'belong', 'dignity', 'voice', 'people', 'exclusion', 'vote']);
/** The most all Laws together can move each lever. Nearing it, each new Law adds less. */
const LIMIT: Record<Lever, number> = {
  rent: 26, anomie: 26, solidarity: 28, sphere: 30, trust: 26, separation: 30, safety: 34, sanitation: 40, learning: 40, ownership: 42,
  quality: 40, homes: 60, jobs: 45, budget: 75, burden: 30, wage: 24, access: 24, material: 26, health: 32, belong: 30, dignity: 42, voice: 34,
  people: 60, exclusion: 32, vote: 90, patronage: 32, inertia: 24, standing: 1.1, capital: 1,
};
/** How fast each lever closes on its shift every two years. The rest of the engine pulls the same way. */
export const PACE: Partial<Record<Lever, number>> = {
  rent: 0.28, wage: 0.35, anomie: 0.35, solidarity: 0.35, trust: 0.32, sphere: 0.3, separation: 0.3, access: 0.25,
  safety: 0.24, sanitation: 0.24, learning: 0.2, ownership: 0.2, material: 0.6, health: 0.6, belong: 0.6, dignity: 0.6, voice: 0.6, vote: 0.45, burden: 1,
};
/** The engine pushes back on these, so the account of what a Law did fades a little each turn. */
const ACCOUNT_FADES: Partial<Record<Lever, number>> = { exclusion: 0.1, patronage: 0.1, inertia: 0.1, standing: 0.05 };
/** These add up year by year instead of settling. */
export const COUNTED = new Set<Lever>(['homes', 'jobs', 'people', 'budget', 'quality']);

/** How much a point on each lever matters to the people who live with it. */
export const FELT: Partial<Record<Lever, number>> = {
  burden: -0.45, wage: 0.55, material: 0.5, health: 0.4, belong: 0.35, dignity: 0.55, voice: 0.4, access: 0.2, exclusion: -0.6, vote: 0.12,
  people: 0.25, jobs: 0.15, homes: 0.06, quality: 0.12, safety: 0.25, sanitation: 0.12, learning: 0.12, ownership: 0.18, anomie: -0.15,
  solidarity: 0.12, sphere: 0.08, budget: 0.06, rent: -0.08,
};
/** Payers and rivals lose by a rule even when it only names the people it helps. */
const BYSTANDER = new Set<Target | undefined>(['rich', 'artisans', 'insiders']);

export const soften = (x: number, limit: number): number => limit * Math.tanh(x / limit);
const peopleIn = (d: District) => d.cohorts.reduce((s, c) => s + c.population, 0);

export function arrival(effect: Effect, age: number): number {
  const up = clamp((age - effect.after) / effect.over, 0, 1);
  if (!effect.fades) return up;
  return up * (1 - clamp((age - effect.after - effect.over) / effect.fades, 0, 1));
}

/** Who a clause narrows itself to, once the people it is always about are set aside. */
export function narrowTo(clause: LawClause, mechanism: Mechanism): LawClause['who'] {
  if (!clause.who?.length || clause.who.some((g) => mechanism.audience.includes(g))) return undefined;
  return clause.who;
}

export function clauseRuns(clause: LawClause, year: number): boolean {
  return year >= (clause.startsYear ?? -Infinity) && year < (clause.endsYear ?? Infinity);
}

const costs = (m: Mechanism, sign: 1 | -1) =>
  m.effects.reduce((s, x) => s + (x.lever === 'budget' ? (sign > 0 ? x.plus : x.minus) : 0), 0) < -5;

function overlaps(a: ActiveClause, b: ActiveClause): boolean {
  if (a.who && b.who && !a.who.some((g) => b.who!.includes(g))) return false;
  for (const id of a.places) if (b.places.has(id)) return true;
  return false;
}

/** The clauses at work, already discounted for each other: like Laws add less and less, opposite Laws cancel. */
function activeClauses(state: GameState, laws: readonly Law[], foreseenAge?: number): ActiveClause[] {
  const active: ActiveClause[] = [];
  for (const law of laws) {
    if (law.status !== 'standing') continue;
    for (const clause of law.reading.clauses) {
      const mechanism = MECHANISMS[clause.instrument];
      if (!mechanism || !clause.push || (foreseenAge === undefined && !clauseRuns(clause, state.year))) continue;
      const sign = clause.push > 0 ? 1 : -1;
      const funded = !costs(mechanism, sign) || state.treasury >= 20 ? 1 : state.treasury >= -20 ? 0.7 : 0.35;
      const carry = law.force * (law.compliance / 100) * mechanism.era(Math.max(state.year, foreseenAge === undefined ? 0 : (clause.startsYear ?? 0)), sign) * funded;
      if (carry <= 0) continue;
      active.push({
        law, clause, mechanism, sign, carry, size: (Math.min(100, Math.abs(clause.push)) / 100) * carry,
        age: foreseenAge ?? state.year - Math.max(law.year, clause.startsYear ?? -Infinity),
        places: placeDistricts(state, clause.where), who: narrowTo(clause, mechanism),
      });
    }
  }
  const share = active.map((a) => {
    let sameBefore = 0;
    let same = 0;
    let against = 0;
    const rivals = active.filter((b) => b.clause.instrument === a.clause.instrument && overlaps(a, b)).sort((x, y) => y.size - x.size);
    let sameSeen = 0;
    let againstSeen = 0;
    for (const b of rivals) {
      if (b.sign === a.sign) {
        if (b === a) sameBefore = sameSeen;
        same += b.size * 0.5 ** sameSeen++;
      } else against += b.size * 0.5 ** againstSeen++;
    }
    return 0.5 ** sameBefore * Math.max(0, 1 - against / Math.max(same, 1e-9));
  });
  active.forEach((a, i) => { a.carry *= share[i]; a.size *= share[i]; });
  return active.filter((a) => a.carry > 1e-4);
}

export interface Push { law: Law; lever: Lever; value: number; district?: District; cohort?: Cohort }

function amount(a: ActiveClause, effect: Effect, step: number, trust?: (effect: Effect) => number): number {
  const full = a.sign > 0 ? effect.plus : effect.minus;
  if (!full) return 0;
  const push = Math.min(100, Math.abs(a.clause.push)) / 100;
  const size = full * a.carry * (effect.bend ? push ** effect.bend : push);
  if (trust) return size * trust(effect);
  // Counted levers move by what arrived since last turn, so a Law makes its mark once and the mark stays.
  if (COUNTED.has(effect.lever) && effect.lever !== 'budget') return size * (arrival(effect, a.age) - arrival(effect, a.age - step));
  return size * arrival(effect, a.age);
}

function pushes(state: GameState, laws: readonly Law[], step: number, wanted: (lever: Lever) => boolean, trust?: (effect: Effect) => number): Push[] {
  const out: Push[] = [];
  for (const a of activeClauses(state, laws, trust ? 0 : undefined)) {
    const named = new Map<Cohort, number>();
    const reachOf = new Map<District, number>();
    for (const d of Object.values(state.districts)) {
      if (!a.places.has(d.id) || d.cohorts.length === 0) continue;
      let reached = 0;
      for (const c of d.cohorts) {
        const share = clauseShare(c, a.who, state.era, state.year);
        named.set(c, share);
        reached += share * c.population;
      }
      reachOf.set(d, reached > 0 ? (reached / Math.max(1, peopleIn(d))) ** 0.7 : 0);
    }
    const cityReach = Object.values(state.districts).reduce((s, d) => s + (reachOf.get(d) ?? 0) * peopleIn(d), 0) /
      Math.max(1, Object.values(state.districts).reduce((s, d) => s + peopleIn(d), 0));
    for (const effect of a.mechanism.effects) {
      if (!wanted(effect.lever)) continue;
      const value = amount(a, effect, step, trust);
      if (!value) continue;
      if (CITY.has(effect.lever)) { out.push({ law: a.law, lever: effect.lever, value: value * cityReach }); continue; }
      for (const [d, reach] of reachOf) {
        if (!reach) continue;
        if (!PEOPLE.has(effect.lever)) { out.push({ law: a.law, lever: effect.lever, value: value * reach, district: d }); continue; }
        for (const c of d.cohorts) {
          const share = targetShare(c, effect.target, state.era, a.sign < 0) * (BYSTANDER.has(effect.target) ? reach : named.get(c)!);
          if (share > 0.01) out.push({ law: a.law, lever: effect.lever, value: value * share, district: d, cohort: c });
        }
      }
    }
  }
  return out;
}

/** Everything a Law would be pushing on once it is `age` years old, whole and before limits. Changes nothing. */
export function foresee(state: GameState, law: Law, age: number): Push[] {
  return pushes(state, [law], age, () => true, (effect) => arrival(effect, age));
}

/** The same, as people judge it: by what they see in the first years, and half trusting what is said to come later. */
export function foreseeAsJudged(state: GameState, law: Law): Push[] {
  return pushes(state, [law], 4, (l) => l in FELT, (effect) => 0.65 * arrival(effect, 4) + 0.35 * arrival(effect, 16));
}

/** Money a foreseen push is worth over one turn. */
export function foreseenMoney(state: GameState, seen: readonly Push[]): number {
  return seen.reduce((s, p) => s + (p.lever === 'budget' ? (p.value * taxes(state, p.district!)) / 100 : 0), 0);
}

/** What each Law (by id) moved this turn: lever, then District, in the lever's own units. */
export type Moves = Map<string, Map<Lever, Map<DistrictId | 'city', number>>>;

function note(moves: Moves, p: Push, moved: number, weight = 1): void {
  let levers = moves.get(p.law.id);
  if (!levers) moves.set(p.law.id, (levers = new Map()));
  let places = levers.get(p.lever);
  if (!places) levers.set(p.lever, (places = new Map()));
  const place = p.district?.id ?? 'city';
  places.set(place, (places.get(place) ?? 0) + moved * weight);
}

/** Adds up every push on the same thing, bends the total at its limit, and shares it back among the Laws. */
function settle<K>(list: Push[], key: (p: Push) => K, act: (sample: Push, total: number, share: (p: Push) => number, all: Push[]) => void): void {
  const groups = new Map<K, Push[]>();
  for (const p of list) {
    const k = key(p);
    const g = groups.get(k);
    if (g) g.push(p); else groups.set(k, [p]);
  }
  for (const g of groups.values()) {
    const raw = g.reduce((s, p) => s + p.value, 0);
    const total = soften(raw, LIMIT[g[0].lever]);
    const ratio = Math.abs(raw) > 1e-9 ? total / raw : 0;
    act(g[0], total, (p) => p.value * ratio, g);
  }
}

const byLever = (list: Push[]) => {
  const out = new Map<Lever, Push[]>();
  for (const p of list) {
    const l = out.get(p.lever);
    if (l) l.push(p); else out.set(p.lever, [p]);
  }
  return out;
};

const cohortWeight = (p: Push) => p.cohort!.population / Math.max(1, peopleIn(p.district!));
/** What a District pays into the Steward's purse over a turn, on the same scale as the Treasury. */
export const taxes = (state: GameState, d: District) =>
  d.cohorts.reduce((s, c) => s + c.population * (c.wages / 100), 0) * 0.028 * (0.85 + (state.stewardLegitimacy / 100) * 0.25) *
  purseShare(state) * taxFactor(state);

/** Money the standing Laws bring in or cost over one turn. Changes nothing. */
export function lawBudget(state: GameState, laws: readonly Law[] = state.laws ?? [], share?: Map<string, number>): number {
  if (!laws.length) return 0;
  let money = 0;
  settle(pushes(state, laws, 2, (l) => l === 'budget'), (p) => p.district, (p, total, part, all) => {
    const base = taxes(state, p.district!) / 100;
    money += total * base;
    if (share) for (const x of all) share.set(x.law.id, (share.get(x.law.id) ?? 0) + part(x) * base);
  });
  return money;
}

/** Small gaps from the usual are only lag as the city changes. People notice what goes beyond them. */
const noticed = (gap: number): number => Math.sign(gap) * Math.max(0, Math.abs(gap) - 2);
const pace = (lever: Lever, step: number) => Math.min(1, (PACE[lever] ?? 1) * (step / 2));

/** Homes, work, pay, rent and people. Runs right after the engine sets them. */
export function applyMaterial(state: GameState, step: number, moves: Moves): void {
  ensureCivics(state);
  for (const d of Object.values(state.districts)) {
    // Schooling lifts pay and owning a home shelters a family from rent, measured against what is usual for the year.
    const usual = usualCivics(d, state.year);
    const pay = noticed(d.civics!.learning - usual.learning) * 0.09 * pace('wage', step);
    const shelter = noticed(d.civics!.ownership - usual.ownership) * 0.14;
    if (Math.abs(pay) < 0.05 && Math.abs(shelter) < 0.05) continue;
    for (const c of d.cohorts) {
      if (c.socialClass === 'proprietor-merchant') continue;
      c.wages = round1(clamp(c.wages + pay, 20, 98));
      c.rentBurden = round1(clamp(c.rentBurden - shelter, 5, 96));
    }
  }
  if (!state.laws?.length) return;
  const material = new Set<Lever>(['rent', 'burden', 'wage', 'quality', 'homes', 'jobs', 'people']);
  for (const [lever, list] of byLever(pushes(state, state.laws, step, (l) => material.has(l)))) {
    settle<unknown>(list, (p) => p.cohort ?? p.district, (p, total, part, all) => {
      const d = p.district!;
      const c = p.cohort;
      const rate = pace(lever, step);
      if (lever === 'rent') d.landRent = round1(clamp(d.landRent + total * rate, 5, 98));
      else if (lever === 'quality') d.housingQuality = clamp(round1(d.housingQuality + total), 20, 98);
      else if (lever === 'homes') d.housingCapacity = Math.max(60, Math.round(d.housingCapacity * (1 + total / 100)));
      else if (lever === 'jobs') d.jobs = Math.max(20, Math.round(d.jobs * (1 + total / 100)));
      else if (lever === 'burden') c!.rentBurden = round1(clamp(c!.rentBurden + total, 5, 96));
      else if (lever === 'wage') c!.wages = round1(clamp(c!.wages + total * rate, 20, 98));
      else if (lever === 'people') c!.population = Math.max(20, Math.round(c!.population * (1 + total / 100)));
      for (const x of all) {
        const v = part(x);
        if (lever === 'homes') note(moves, x, (d.housingCapacity * v) / 100);
        else if (lever === 'jobs') note(moves, x, (d.jobs * v) / 100);
        else if (lever === 'people') note(moves, x, (x.cohort!.population * v) / 100);
        else note(moves, x, v * rate, x.cohort ? cohortWeight(x) : 1);
      }
    });
  }
}

/** A `vote` push this large opens the vote to everyone, or closes it to everyone. */
const FULL_VOTE = 40;
const FEELINGS = { material: 'materialSecurity', health: 'bodilyHealth', belong: 'socialBelonging', dignity: 'dignityInclusion', voice: 'civicVoice' } as const;
const CIVICS: (keyof DistrictCivics)[] = ['safety', 'sanitation', 'learning', 'ownership'];
const joined = (state: GameState, d: District) => state.corridors.some((c) => c.built && (c.from === d.id || c.to === d.id));

/** Trust, Legitimacy, health, voice, the vote and the four civics. Runs after the engine's own layers of cohesion and power. */
export function applyCivic(state: GameState, step: number, moves: Moves): void {
  const target = new Map<District, DistrictCivics>();
  const usuals = new Map<District, DistrictCivics>();
  for (const d of Object.values(state.districts)) {
    const usual = usualCivics(d, state.year);
    const c = d.civics!;
    d.anomie = round1(clamp(d.anomie - noticed(c.safety - usual.safety) * 0.17 * pace('anomie', step), 2, 95));
    target.set(d, { ...usual });
    usuals.set(d, usual);
  }
  const felt = new Map<Cohort, Record<keyof typeof FEELINGS, number>>();
  const votes = new Map<Cohort, number>();
  const list = pushes(state, state.laws ?? [], step, (l) => !['rent', 'burden', 'wage', 'quality', 'homes', 'jobs', 'people', 'budget'].includes(l));
  for (const [lever, some] of byLever(list)) {
    settle<unknown>(some, (p) => p.cohort ?? p.district ?? 'city', (p, total, part, all) => {
      const d = p.district;
      const c = p.cohort;
      const rate = pace(lever, step);
      let scale = rate;
      if (d && !c) {
        if (lever === 'anomie') d.anomie = round1(clamp(d.anomie + total * rate, 2, 95));
        else if (lever === 'solidarity') d.solidarity = round1(clamp(d.solidarity + total * rate, 5, 98));
        else if (lever === 'trust') d.plausibilityStructure = round1(clamp(d.plausibilityStructure + total * rate, 8, 98));
        else if (lever === 'sphere') d.publicSphere = round1(clamp(d.publicSphere + total * rate, 8, 98));
        // Only joined Districts sort themselves, so only they have a number that settles.
        else if (lever === 'separation') { if (joined(state, d)) d.segregationIndex = round1(clamp(d.segregationIndex + total * rate, 5, 95)); else scale = 0; }
        else target.get(d)![lever as keyof DistrictCivics] = clamp(target.get(d)![lever as keyof DistrictCivics] + total, 2, 98);
      } else if (c) {
        if (lever === 'access') c.institutionalAccess = round1(clamp(c.institutionalAccess + total * rate, 5, 98));
        else if (lever === 'exclusion') {
          const before = c.statusExclusion;
          // A small slight closes a few doors. Only a rule made to shut people out can close nearly all of them.
          const gap = total > 0 ? Math.min(88, 20 + total * 4.5) - before : before - Math.max(2, 30 + total * 3.5);
          c.statusExclusion = round1(clamp(before + (Math.max(0, gap) * total * (step / 2)) / 100, 2, 90));
          scale = Math.abs(total) > 1e-9 ? (c.statusExclusion - before) / total : 0;
        } else if (lever === 'vote') {
          votes.set(c, total);
          const usual = usualFranchise(c, state.year);
          scale = (rate * (total > 0 ? 98 - usual : usual)) / FULL_VOTE;
        }
        else {
          const f = felt.get(c) ?? { material: 0, health: 0, belong: 0, dignity: 0, voice: 0 };
          f[lever as keyof typeof FEELINGS] += total;
          felt.set(c, f);
        }
      } else if (lever === 'standing') {
        // Nobody loses the city to a sulk: a disliked Law stops costing Legitimacy as it runs low.
        const room = total < 0 ? clamp((state.stewardLegitimacy - 28) / 25, 0, 1) : 1;
        state.stewardLegitimacy = round1(clamp(state.stewardLegitimacy + total * room * (step / 2), 0, 100));
        scale = room * (step / 2);
      } else if (lever === 'capital') {
        state.politicalCapital = clamp(state.politicalCapital + Math.round(total), 0, state.maxPoliticalCapital);
        scale = 1;
      } else {
        const key = lever as Extract<CityLever, 'patronage' | 'inertia'>;
        for (const f of state.factions) {
          const now = key === 'patronage' ? f.patronageBias : f.institutionalInertia;
          // A push also has a reach: only a hard one can make a guild all favors, or rid it of them.
          const gap = total > 0 ? Math.min(92, 45 + total * 2.5) - now : now - Math.max(6, 42 + total * 2.2);
          const next = round1(clamp(now + (Math.max(0, gap) * total * (step / 2)) / 100, 5, 95));
          if (key === 'patronage') f.patronageBias = next; else f.institutionalInertia = next;
        }
        scale = 0.4;
      }
      for (const x of all) note(moves, x, part(x) * scale, x.cohort ? cohortWeight(x) : 1);
    });
  }
  for (const d of Object.values(state.districts)) {
    const next = target.get(d)!;
    const now = d.civics!;
    const was = usuals.get(d)!;
    const moved = {} as DistrictCivics;
    for (const k of CIVICS) moved[k] = round1(now[k] + (next[k] - now[k]) * pace(k, step));
    d.civics = moved;
    for (const c of d.cohorts) {
      const usual = usualFranchise(c, state.year);
      const v = clamp((votes.get(c) ?? 0) / FULL_VOTE, -1, 1);
      const open = v > 0 ? usual + (98 - usual) * v : usual * (1 + v);
      c.franchise = round1(clamp((c.franchise ?? usual) + (open - (c.franchise ?? usual)) * pace('vote', step), 0, 98));
      const f = felt.get(c);
      const unlike = {
        material: noticed(moved.ownership - was.ownership) * 0.09, health: noticed(moved.sanitation - was.sanitation) * 0.18 + noticed(moved.safety - was.safety) * 0.07,
        belong: noticed(moved.safety - was.safety) * 0.13, dignity: 0, voice: noticed(c.franchise - usual) * 0.1 + noticed(moved.learning - was.learning) * 0.09,
      };
      const rate = pace('health', step);
      const under: NonNullable<Cohort['underLaw']> = {};
      let any = false;
      for (const [k, name] of Object.entries(FEELINGS) as [keyof typeof FEELINGS, (typeof FEELINGS)[keyof typeof FEELINGS]][]) {
        const old = c.underLaw?.[name] ?? 0;
        const value = round1(old + ((f?.[k] ?? 0) + unlike[k] - old) * rate);
        if (Math.abs(value) >= 0.3) { under[name] = value; any = true; }
      }
      if (any) c.underLaw = under; else delete c.underLaw;
    }
  }
}

/** Keeps each Law's own account of what it has moved, so the city can say so later. */
export function keepLedger(state: GameState, moves: Moves, money: Map<string, number>, step: number): void {
  if (!state.laws?.length) return;
  const all = Object.values(state.districts).reduce((s, d) => s + peopleIn(d), 0) || 1;
  state.laws = state.laws.map((law) => {
    if (law.status !== 'standing' && !law.ledger) return law;
    const shifts: LawLedger['shifts'] = {};
    const old = law.ledger?.shifts ?? {};
    const mine = moves.get(law.id);
    for (const lever of new Set<Lever>([...(Object.keys(old) as Lever[]), ...(mine?.keys() ?? [])])) {
      let now = 0;
      for (const [place, v] of mine?.get(lever) ?? []) {
        now += COUNTED.has(lever) && lever !== 'quality' || place === 'city' ? v : (v * peopleIn(state.districts[place])) / all;
      }
      const kept = 1 - (PACE[lever] === undefined ? (ACCOUNT_FADES[lever] ?? 0) : pace(lever, step));
      const value = (old[lever] ?? 0) * kept + now;
      if (Math.abs(value) >= 0.05) shifts[lever] = Math.round(value * 100) / 100;
    }
    return { ...law, ledger: { money: Math.round(((law.ledger?.money ?? 0) + (money.get(law.id) ?? 0)) * 10) / 10, shifts } };
  });
}
