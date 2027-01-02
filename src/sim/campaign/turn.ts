import { clamp, nextRandom, round1 } from '../rng';
import type { DistrictId, GameState, HistoricalCurrent } from '../types';
import { alongYears, cityCount, growCity } from './population';
import { EFFORT_FADES } from './projects';
import { editRecord, moveTrust, noteYear, recordOf, remember } from './record';
import type { Difficulty } from './types';

export interface DifficultyRules {
  label: string;
  /** What the player is told. */
  promise: string;
  /** Multiplies tax income. */
  taxes: number;
  /** Added to what each generation expects for its worst-off neighbors. */
  expects: number;
  /** Multiplies Legitimacy lost. */
  blame: number;
  /** Multiplies how fast homes and halls wear out. */
  wear: number;
  /** Chance a turn that trade goes slack. */
  slumps: number;
}

/** Years between the end of one turn of trade and the next, so a city can refill its chest. */
const CALM = 8;
/** Chance a turn that trade turns brisk. */
const BOOMS = 0.06;

export const DIFFICULTY: Record<Difficulty, DifficultyRules> = {
  gentle: {
    label: 'Gentle',
    promise: 'Fuller taxes, fewer slumps, and neighbors who forgive.',
    taxes: 1.12, expects: -5, blame: 0.7, wear: 0.8, slumps: 0.05,
  },
  normal: {
    label: 'Normal',
    promise: 'Good judgment usually reaches 2050. Careless rule does not.',
    taxes: 1, expects: 0, blame: 1, wear: 1, slumps: 0.095,
  },
  stern: {
    label: 'Stern',
    promise: 'Thin taxes, hard slumps, and a city that remembers every slight.',
    taxes: 0.93, expects: 3, blame: 1.25, wear: 1.15, slumps: 0.125,
  },
};

export const rulesOf = (state: GameState): DifficultyRules =>
  DIFFICULTY[state.campaign?.difficulty ?? 'normal'];

/* ---- Money ------------------------------------------------------------------
 * The Treasury is the Steward's own purse: what is left to decide on after the
 * city's routine work is paid. A bigger city raises far more, and spends nearly
 * all of it on itself, so the purse grows slowly while project prices hold still.
 */

/** Multiplies taxes and policing paid per head. 1 in 1682, falling as the city grows. */
export function purseShare(state: GameState): number {
  return (3330 / Math.max(1500, cityCount(state))) ** 0.65;
}

export const FULL_CHEST = 240;

/** How trade is running: 0 in ordinary years, down to -1 in the worst slump, up to 1 in the best boom. */
export function tradeSwing(state: GameState): number {
  const trade = recordOf(state).trade;
  return trade && trade.until >= state.year ? trade.swing : 0;
}

export function taxFactor(state: GameState): number {
  const swing = tradeSwing(state);
  return rulesOf(state).taxes * (1 + swing * (swing < 0 ? 0.48 : 0.25));
}

/** Share of its upkeep a hall is paid each turn. A city in debt pays late, and halls wither. */
export function upkeepPaid(state: GameState): number {
  return state.treasury < 0 ? 0.34 : 0.52;
}

/** Costs beyond halls, corridors and patrols. A chest left full draws hands. */
export function idleChestCost(state: GameState): number {
  return Math.max(0, state.treasury - FULL_CHEST) * 0.15;
}

/** Pennsylvania's pound was worth 7s. 6d. to the dollar: $2.67 to £1. */
const DOLLARS_PER_POUND = 2.67;
/** The new city also took on the debts of the towns it swallowed. */
const DEBTS_TAKEN_ON = 0.6;

export function poundsToDollars(pounds: number): number {
  return Math.round(pounds * DOLLARS_PER_POUND * (1 - DEBTS_TAKEN_ON));
}

/* ---- The turn ---------------------------------------------------------------- */

/** Before the city moves: people arrive or leave, things wear, trade may go slack. */
export function openTurn(
  state: GameState,
  currents: HistoricalCurrent[],
  coreGrowthIds: DistrictId[],
): void {
  const record = editRecord(state);
  const rules = rulesOf(state);
  growCity(state, currents, coreGrowthIds);

  for (const key of Object.keys(record.effort)) {
    const left = Math.round(record.effort[key] * EFFORT_FADES * 1000) / 1000;
    if (left < 0.03) delete record.effort[key];
    else record.effort[key] = left;
  }

  const unpaid = state.treasury < 0;
  const swing = tradeSwing(state);
  const slump = Math.max(0, -swing);
  for (const d of Object.values(state.districts)) {
    const count = d.cohorts.reduce((s, c) => s + c.population, 0);
    const empty = count < d.housingCapacity * 0.8 ? 0.5 : 0;
    // Owners keep a poor house standing; a fine one takes money every year.
    const upkept = clamp((d.housingQuality - 18) / 34, 0.1, 1.3);
    d.housingQuality = round1(
      clamp(d.housingQuality - (0.5 + empty) * upkept * rules.wear, 20, 98),
    );
    for (const i of d.institutions) {
      i.strength = round1(i.strength * (1 - (unpaid ? 0.06 : 0.018) * rules.wear) - 0.1);
    }
    const closed = d.institutions.filter((i) => i.strength < 16);
    if (closed.length) {
      d.institutions = d.institutions.filter((i) => i.strength >= 16);
      for (const i of closed) {
        remember(record, {
          year: state.year, kind: 'project', weight: 1,
          text: `${i.name} closed its doors after years without help.`,
        });
      }
    }
    // A big District with no halls has nothing to hold it together, least of all in a slump.
    const held = clamp(d.institutions.reduce((s, i) => s + i.strength, 0) / 55, 0, 1);
    const size = clamp((count - 600) / 1200, 0, 1);
    d.anomie = round1(clamp(d.anomie + (1 - held) * size * 11 + slump * (1 + 4 * (1 - held)), 2, 95));
    if (swing) for (const c of d.cohorts) c.wages = round1(clamp(c.wages + swing * (slump ? 7 : 4), 20, 98));
    // Old habits return when nobody pushes against them.
    for (const c of d.cohorts) {
      if (c.socialClass === 'proprietor-merchant') continue;
      const pull = c.statusExclusion < 30 ? (30 - c.statusExclusion) * 0.02 : 0;
      c.statusExclusion = round1(clamp(c.statusExclusion + pull * rules.wear, 2, 85));
    }
  }

  if (!record.trade || record.trade.until + CALM < state.year) {
    const chance = nextRandom(state.rngState);
    const length = nextRandom(chance.nextState);
    const depth = nextRandom(length.nextState);
    state.rngState = depth.nextState;
    const slack = chance.value < rules.slumps;
    if (record.turns > 5 && (slack || chance.value > 1 - BOOMS)) {
      const size = 0.35 + depth.value * 0.65;
      record.trade = {
        until: state.year + 2 * Math.floor(1 + length.value * 3),
        swing: Math.round((slack ? -size : size) * 100) / 100,
      };
      remember(record, {
        year: state.year, kind: 'trade', weight: 2,
        text: slack
          ? `Trade went slack and taxes ran thin until ${record.trade.until}.`
          : `Trade was brisk and wages rose until ${record.trade.until}.`,
      });
    }
  }
}

/** What people think the least their worst-off neighbors should have, 0..100. */
const EXPECTED: [number, number][] = [
  [1682, 34], [1750, 37], [1800, 40], [1854, 42], [1900, 44], [1950, 47], [2000, 50], [2050, 53],
];

export function expectedFloor(state: GameState): number {
  return alongYears(EXPECTED, state.year) + rulesOf(state).expects;
}

/** After the city has moved: people judge the Steward, and the record is kept. */
export function closeTurn(state: GameState, prev: GameState): GameState {
  const next = { ...state };
  const record = editRecord(next);
  const rules = rulesOf(next);
  const { equityFloor, meanFlourishing, bureaucraticRationality } = next.portrait;

  const result = next.petitions?.results[0];
  if (result && result !== prev.petitions?.results[0]) {
    if (result.urgent) record.promises[result.kept ? 'urgentKept' : 'urgentMissed'] += 1;
    else record.promises[result.kept ? 'kept' : 'missed'] += 1;
    const cause = result.kept ? 'answered-petition' : 'missed-petition';
    record.trust[cause] = round1((record.trust[cause] ?? 0) + (result.legitimacyDelta ?? 0));
    if (result.urgent && !result.kept) {
      remember(record, {
        year: next.year, kind: 'petition', weight: 3,
        text: `${next.districts[result.districtId].name} asked for urgent help and did not get it.`,
      });
    }
  }

  // Yesterday's thanks fade.
  next.stewardLegitimacy = round1(next.stewardLegitimacy - Math.max(0, next.stewardLegitimacy - 40) * 0.07);

  const short = expectedFloor(next) - equityFloor;
  if (short > 0) moveTrust(next, record, 'left-behind', -Math.min(4, short * 0.16) * rules.blame);
  else if (meanFlourishing >= 58) moveTrust(next, record, 'well-kept', Math.min(1, -short * 0.06));
  if (next.treasury < 0) moveTrust(next, record, 'debt', -1.5 * rules.blame);
  if (bureaucraticRationality < 40) {
    moveTrust(next, record, 'favors', -(40 - bureaucraticRationality) * 0.05 * rules.blame);
  }
  const count = cityCount(next) || 1;
  const policed = Object.values(next.districts)
    .filter((d) => d.policingMode === 'disciplinary')
    .reduce((s, d) => s + d.cohorts.reduce((n, c) => n + c.population, 0), 0) / count;
  if (policed > 0.25) moveTrust(next, record, 'heavy-hand', -(policed - 0.25) * 2.5 * rules.blame);

  for (const cause of Object.keys(record.trust) as (keyof typeof record.trust)[]) {
    record.trust[cause] = Math.trunc((record.trust[cause] ?? 0) * 9) / 10;
  }
  next.portrait = { ...next.portrait, stewardLegitimacy: next.stewardLegitimacy };
  noteYear(next, record);
  return next;
}
