import { clamp, round1 } from '../rng';
import type { GameState } from '../types';
import { cityCount, openingScale, residents } from './population';
import type { CampaignRecord, Difficulty, LifeSums, Moment, TrustCause } from './types';

export const noLife = (): LifeSums => ({
  floor: 0, mean: 0, gap: 0, material: 0, health: 0, belonging: 0, dignity: 0,
  voice: 0, housing: 0, segregation: 0, policed: 0, favors: 0, anomie: 0, debt: 0,
});

/** A new campaign's empty memory. */
export function openRecord(
  state: Pick<GameState, 'year' | 'eraId'>,
  difficulty: Difficulty = 'normal',
): CampaignRecord {
  return {
    difficulty,
    startYear: state.year,
    startEra: state.eraId ?? 'era1',
    turns: 0,
    sums: noLife(),
    era: { turns: 0, sums: noLife() },
    chapters: [],
    built: {},
    effort: {},
    promises: { kept: 0, missed: 0, urgentKept: 0, urgentMissed: 0 },
    decisions: [],
    peak: { year: state.year, residents: 0 },
    worst: { year: state.year, floor: 100, districtId: 'old-city', label: '' },
    worstAnomie: 0,
    trust: {},
    moments: [],
  };
}

/** The record, or a fresh one for a save that has none. Never mutate the result. */
export function recordOf(state: GameState): CampaignRecord {
  return state.campaign ?? openRecord(state);
}

/** Brings a save made before the campaign existed up to the people, homes and jobs its year calls for. */
export function adoptOldSave(state: GameState): void {
  const scale = openingScale(state.eraId ?? 'era1');
  const districts = { ...state.districts };
  for (const d of Object.values(districts)) {
    districts[d.id] = {
      ...d,
      jobs: Math.round(d.jobs * scale),
      housingCapacity: Math.round(d.housingCapacity * scale),
      cohorts: d.cohorts.map((c) => ({ ...c, population: Math.round(c.population * scale) })),
    };
  }
  state.districts = districts;
  state.campaign = openRecord(state);
}

/** A copy safe to change during one step. */
export function editRecord(state: GameState): CampaignRecord {
  if (!state.campaign) adoptOldSave(state);
  const r = recordOf(state);
  return (state.campaign = {
    ...r,
    sums: { ...r.sums },
    era: { turns: r.era.turns, sums: { ...r.era.sums } },
    chapters: [...r.chapters],
    built: { ...r.built },
    effort: { ...r.effort },
    promises: { ...r.promises },
    decisions: [...r.decisions],
    trust: { ...r.trust },
    moments: [...r.moments],
  });
}

const MOMENTS_KEPT = 60;

export function remember(record: CampaignRecord, moment: Moment): void {
  record.moments.push(moment);
  if (record.moments.length <= MOMENTS_KEPT) return;
  // Forget the slightest thing first, the older of two equals.
  let drop = 0;
  record.moments.forEach((m, i) => {
    if (m.weight < record.moments[drop].weight) drop = i;
  });
  record.moments.splice(drop, 1);
}

/** Moves Legitimacy and notes why, so a loss can be explained. */
export function moveTrust(
  state: GameState,
  record: CampaignRecord,
  cause: TrustCause,
  amount: number,
): void {
  const before = state.stewardLegitimacy;
  state.stewardLegitimacy = round1(clamp(before + amount, 0, 100));
  record.trust[cause] = round1((record.trust[cause] ?? 0) + state.stewardLegitimacy - before);
}

/** The whole city's daily life this turn, weighted by people. */
export function measureLife(state: GameState): LifeSums {
  const total = cityCount(state) || 1;
  const life = noLife();
  for (const d of Object.values(state.districts)) {
    const count = d.cohorts.reduce((s, c) => s + c.population, 0);
    // 100 with a sixth of the homes to spare, 0 when they are packed a third over.
    const room = clamp(100 - (count / Math.max(1, d.housingCapacity) - 0.85) * 200, 0, 100);
    for (const c of d.cohorts) {
      const w = c.population / total;
      life.material += c.flourishing.materialSecurity * w;
      life.health += c.flourishing.bodilyHealth * w;
      life.belonging += c.flourishing.socialBelonging * w;
      life.dignity += c.flourishing.dignityInclusion * w;
      life.voice += c.flourishing.civicVoice * w;
      life.housing += (d.housingQuality * 0.45 + (100 - c.rentBurden) * 0.35 + room * 0.2) * w;
      life.anomie += d.anomie * w;
      life.segregation += d.segregationIndex * w;
      if (d.policingMode === 'disciplinary') life.policed += 100 * w;
    }
  }
  life.floor = state.portrait.equityFloor;
  life.mean = state.portrait.meanFlourishing;
  life.gap = state.portrait.equityGap;
  life.favors = 100 - state.portrait.bureaucraticRationality;
  life.debt = state.treasury < 0 ? 100 : 0;
  return life;
}

/** Averages over the campaign or the current Era. */
export function averageLife(part: { turns: number; sums: LifeSums }): LifeSums {
  const out = noLife();
  for (const k of Object.keys(out) as (keyof LifeSums)[]) {
    out[k] = round1(part.sums[k] / Math.max(1, part.turns));
  }
  return out;
}

export function noteYear(state: GameState, record: CampaignRecord): void {
  const life = measureLife(state);
  record.turns += 1;
  record.era.turns += 1;
  for (const k of Object.keys(life) as (keyof LifeSums)[]) {
    record.sums[k] += life[k];
    record.era.sums[k] += life[k];
  }
  const people = residents(state);
  if (people > record.peak.residents) record.peak = { year: state.year, residents: people };
  record.worstAnomie = round1(Math.max(record.worstAnomie, life.anomie));
  if (life.floor < record.worst.floor) {
    for (const d of Object.values(state.districts)) {
      for (const c of d.cohorts) {
        if (c.population >= 40 && c.flourishing.overall <= life.floor + 0.05) {
          record.worst = { year: state.year, floor: life.floor, districtId: d.id, label: c.label };
        }
      }
    }
  }
}
