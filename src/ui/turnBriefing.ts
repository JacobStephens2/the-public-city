import {
  formatCurrency,
  formatSignedCurrency,
  getEraDef,
} from '../sim/eras';
import type {
  AutonomousCivicEvent,
  Cohort,
  District,
  DistrictId,
  GameState,
  StreetVoice,
} from '../sim/types';
import { residentsLabel } from '../sim/campaign';
import { formatSignedDelta, shortDistrictName } from './actionFeedback';
import { getEraPresentation } from './eraPresentation';

export interface OutlierVoice {
  tone: 'positive' | 'strain';
  districtId: DistrictId;
  districtName: string;
  shortDistrictName: string;
  cohortLabel: string;
  origin: string;
  socialClass: string;
  flourishing: number;
  flourishingDelta: number;
  reasonBadge: string;
  quote: string;
}

export interface BriefingMigrationSummary {
  fromId: DistrictId;
  fromName: string;
  toId: DistrictId;
  toName: string;
  amount: number;
  /** The same people as every screen counts them. Missing in older saves. */
  people?: string;
  cohortLabel: string;
}

export interface TurnBriefing {
  turn: number;
  year: number;
  yearsElapsed: number;
  archetype: string;
  headline: string;
  treasury: number;
  treasuryDelta: number;
  meanFlourishing: number;
  flourishingDelta: number;
  equityFloor: number;
  floorDelta: number;
  solidarityIndex: number;
  solidarityDelta: number;
  politicalCapital: number;
  maxPoliticalCapital: number;
  positiveVoice: OutlierVoice;
  strainVoice: OutlierVoice;
  autonomousEvents: AutonomousCivicEvent[];
  migrations: BriefingMigrationSummary[];
  guideIntro: string;
}

interface CandidateCohort {
  district: District;
  cohort: Cohort;
  flourishingDelta: number;
}

function round1(n: number): number {
  return Math.round(n * 10) / 10;
}

function findMatchingVoice(
  turn: number,
  district: District,
  cohort: Cohort,
  state: GameState,
  aiVoicesCache?: Record<string, StreetVoice[]>,
): StreetVoice | undefined {
  const pool =
    aiVoicesCache?.[`${turn}:${district.id}`] ??
    state.streetVoices[district.id] ??
    [];
  return pool.find((v) => v.cohortLabel === cohort.label);
}

function buildPositiveQuote(
  c: CandidateCohort,
  state: GameState,
  aiVoicesCache?: Record<string, StreetVoice[]>,
): string {
  const existing = findMatchingVoice(
    state.turn,
    c.district,
    c.cohort,
    state,
    aiVoicesCache,
  );
  if (
    existing &&
    existing.triggerTag !== 'anomie-strain' &&
    existing.triggerTag !== 'rent-pressure' &&
    existing.triggerTag !== 'status-closure' &&
    existing.triggerTag !== 'overcrowding'
  ) {
    return existing.quote;
  }

  const ward = shortDistrictName(c.district.name);
  if (c.flourishingDelta >= 1.5) {
    return `"Our halls and workshops in ${ward} found firmer footing these past years—shared trust holds steady even as new ships and settlers arrive (${Math.round(c.cohort.flourishing.overall)}/100 Flourishing)."`;
  }
  if (c.district.solidarity >= 66) {
    return `"Between meetinghouse, trade bench, and mutual aid in ${ward}, neighbors look out for one another and keep common order warm (${Math.round(c.district.solidarity)} Solidarity)."`;
  }
  return `"Trade and household life hold fair balance here in ${ward}; wages stretch cleanly against rent (${Math.round(c.cohort.wages)} wages · ${Math.round(c.cohort.flourishing.overall)} Flourishing)."`;
}

function buildStrainQuote(
  c: CandidateCohort,
  state: GameState,
  aiVoicesCache?: Record<string, StreetVoice[]>,
): string {
  const existing = findMatchingVoice(
    state.turn,
    c.district,
    c.cohort,
    state,
    aiVoicesCache,
  );
  if (
    existing &&
    (existing.triggerTag === 'anomie-strain' ||
      existing.triggerTag === 'rent-pressure' ||
      existing.triggerTag === 'status-closure' ||
      existing.triggerTag === 'disciplinary-watch' ||
      existing.triggerTag === 'overcrowding')
  ) {
    return existing.quote;
  }

  const ward = shortDistrictName(c.district.name);
  if (c.cohort.statusExclusion >= 35) {
    return `"Closed guild rolls and ward distinctions in ${ward} keep capable hands outside the gate, weighting our daily dignity (Exclusion ${Math.round(c.cohort.statusExclusion)})."`;
  }
  if (c.cohort.rentBurden >= 48) {
    return `"Land rents in ${ward} eat hard into a week's wages—families pack tighter into back lanes while landlords raise the key (Rent Burden ${Math.round(c.cohort.rentBurden)})."`;
  }
  if (c.district.anomie >= 35) {
    return `"Folks drift in and out of ${ward} faster than parish halls can greet them; old shared rules no longer anchor the street (Anomie ${Math.round(c.district.anomie)})."`;
  }
  return `"Our households in ${ward} lag behind the wealthier wharves—each turn counts if our Equity Floor is to lift (${c.cohort.flourishing.overall} Flourishing)."`;
}

function formatPositiveReason(c: CandidateCohort): string {
  if (c.flourishingDelta >= 1) {
    return `Flourishing +${round1(c.flourishingDelta)} (${Math.round(c.cohort.flourishing.overall)}/100)`;
  }
  if (c.district.solidarity >= 68) {
    return `Solidarity ${Math.round(c.district.solidarity)} · Flr ${Math.round(c.cohort.flourishing.overall)}`;
  }
  return `High Flourishing (${Math.round(c.cohort.flourishing.overall)}/100)`;
}

function formatStrainReason(c: CandidateCohort): string {
  if (c.cohort.statusExclusion >= 35) {
    return `Status Exclusion ${Math.round(c.cohort.statusExclusion)} (High ↓)`;
  }
  if (c.cohort.rentBurden >= 50) {
    return `Rent Burden ${Math.round(c.cohort.rentBurden)}/100`;
  }
  if (c.district.anomie >= 35) {
    return `Ward Anomie ${Math.round(c.district.anomie)}/100`;
  }
  return `Equity Floor Strain · Flr ${c.cohort.flourishing.overall}`;
}

/**
 * Select one thriving Cohort outlier and one strained Cohort outlier across Philadelphia
 * plus a grounded Thomas Holme situation briefing for the newly opened Turn.
 */
export function buildTurnBriefing(
  prev: GameState,
  next: GameState,
  aiVoicesCache?: Record<string, StreetVoice[]>,
): TurnBriefing {
  const candidates: CandidateCohort[] = [];
  for (const district of Object.values(next.districts)) {
    const prevDistrict = prev.districts[district.id];
    for (const cohort of district.cohorts) {
      const prevCohort = prevDistrict?.cohorts.find((c) => c.id === cohort.id);
      const flourishingDelta = prevCohort
        ? round1(cohort.flourishing.overall - prevCohort.flourishing.overall)
        : 0;
      candidates.push({ district, cohort, flourishingDelta });
    }
  }

  const positiveSorted = [...candidates].sort((a, b) => {
    const scoreA =
      a.flourishingDelta * 5 +
      (a.cohort.flourishing.overall - 50) * 0.45 +
      (a.district.solidarity - 55) * 0.25 -
      a.district.anomie * 0.2;
    const scoreB =
      b.flourishingDelta * 5 +
      (b.cohort.flourishing.overall - 50) * 0.45 +
      (b.district.solidarity - 55) * 0.25 -
      b.district.anomie * 0.2;
    return scoreB - scoreA;
  });

  const best = positiveSorted[0];

  const strainPool = candidates.filter(
    (c) =>
      c.district.id !== best?.district.id ||
      candidates.every((other) => other.district.id === best?.district.id),
  );
  const strainSorted = [...strainPool].sort((a, b) => {
    const scoreA =
      Math.max(0, 65 - a.cohort.flourishing.overall) * 1.4 +
      (a.cohort.statusExclusion >= 30
        ? a.cohort.statusExclusion * 1.15
        : a.cohort.statusExclusion * 0.4) +
      Math.max(0, a.cohort.rentBurden - 30) * 0.9 +
      a.district.anomie * 0.65 -
      a.flourishingDelta * 2;
    const scoreB =
      Math.max(0, 65 - b.cohort.flourishing.overall) * 1.4 +
      (b.cohort.statusExclusion >= 30
        ? b.cohort.statusExclusion * 1.15
        : b.cohort.statusExclusion * 0.4) +
      Math.max(0, b.cohort.rentBurden - 30) * 0.9 +
      b.district.anomie * 0.65 -
      b.flourishingDelta * 2;
    return scoreB - scoreA;
  });

  const strained = strainSorted[0] ?? best;

  const treasuryDelta = Math.round(next.treasury - prev.treasury);
  const flourishingDelta = round1(
    next.portrait.meanFlourishing - prev.portrait.meanFlourishing,
  );
  const floorDelta = round1(
    next.portrait.equityFloor - prev.portrait.equityFloor,
  );
  const solidarityDelta = round1(
    next.portrait.solidarityIndex - prev.portrait.solidarityIndex,
  );
  const yearsElapsed = Math.max(2, next.year - prev.year);

  const positiveVoice: OutlierVoice = {
    tone: 'positive',
    districtId: best.district.id,
    districtName: best.district.name,
    shortDistrictName: shortDistrictName(best.district.name),
    cohortLabel: best.cohort.label,
    origin: best.cohort.origin,
    socialClass: best.cohort.socialClass,
    flourishing: best.cohort.flourishing.overall,
    flourishingDelta: best.flourishingDelta,
    reasonBadge: formatPositiveReason(best),
    quote: buildPositiveQuote(best, next, aiVoicesCache),
  };

  const strainVoice: OutlierVoice = {
    tone: 'strain',
    districtId: strained.district.id,
    districtName: strained.district.name,
    shortDistrictName: shortDistrictName(strained.district.name),
    cohortLabel: strained.cohort.label,
    origin: strained.cohort.origin,
    socialClass: strained.cohort.socialClass,
    flourishing: strained.cohort.flourishing.overall,
    flourishingDelta: strained.flourishingDelta,
    reasonBadge: formatStrainReason(strained),
    quote: buildStrainQuote(strained, next, aiVoicesCache),
  };

  const eraDef = getEraDef(next.eraId);
  const eraPres = getEraPresentation(next.eraId);
  const sym = next.currencySymbol ?? eraDef.currencySymbol;
  const activeCurrent =
    next.activeCurrents.length > 0
      ? eraDef.historicalCurrents.find(
          (c) => c.id === next.activeCurrents[next.activeCurrents.length - 1],
        )
      : undefined;

  const treasuryPhrase = formatSignedCurrency(treasuryDelta, sym);
  const flrMove =
    flourishingDelta > 0
      ? `rising by ${flourishingDelta}`
      : flourishingDelta < 0
        ? `easing by ${Math.abs(flourishingDelta)}`
        : 'holding steady';

  const strainActionCue =
    strained.cohort.statusExclusion >= 35
      ? 'Open Guilds & Trades or an inclusive Charter there will ease their exclusion'
      : strained.cohort.rentBurden >= 48
        ? 'Building Rowhouses there will relieve rent strain'
        : 'Chartering a local Civic Institution there will anchor Solidarity and curb Anomie';

  const autonomousEvents = next.lastTurnEvents ?? [];
  const migrations: BriefingMigrationSummary[] = (
    next.lastTurnMigrations ?? []
  ).map((m) => ({
    fromId: m.fromId,
    fromName: shortDistrictName(next.districts[m.fromId]?.name ?? m.fromId),
    toId: m.toId,
    toName: shortDistrictName(next.districts[m.toId]?.name ?? m.toId),
    amount: m.amount,
    people: residentsLabel(next, m.amount),
    cohortLabel: m.cohortLabel,
  }));

  const autoClause = autonomousEvents[0]
    ? ` Meanwhile, on its own initiative, ${autonomousEvents[0].headline}.`
    : '';

  const guideIntro = `Here stands our reckoning for ${next.year}, ${eraPres.guide.closingSalutation} (Turn ${next.turn}). Over the past ${yearsElapsed} years, Treasury shifted ${treasuryPhrase} to ${formatCurrency(next.treasury, sym)}, Political Capital now stands at ${next.politicalCapital}/${next.maxPoliticalCapital}, and Mean Human Flourishing sits at ${next.portrait.meanFlourishing} (${flrMove}; Equity Floor ${next.portrait.equityFloor}${
    floorDelta !== 0 ? `, ${formatSignedDelta(Math.round(floorDelta * 10) / 10)}` : ''
  }). ${
    activeCurrent ? `Under ${activeCurrent.title}, ` : ''
  }${positiveVoice.shortDistrictName} steadies the city (${positiveVoice.reasonBadge}), while ${strainVoice.shortDistrictName} calls for our care (${strainVoice.reasonBadge})—${strainActionCue}.${autoClause}`;

  return {
    turn: next.turn,
    year: next.year,
    yearsElapsed,
    archetype: next.portrait.archetype,
    headline: next.chronicle[0]?.headline ?? `Turn ${next.turn} (${next.year})`,
    treasury: next.treasury,
    treasuryDelta,
    meanFlourishing: next.portrait.meanFlourishing,
    flourishingDelta,
    equityFloor: next.portrait.equityFloor,
    floorDelta,
    solidarityIndex: next.portrait.solidarityIndex,
    solidarityDelta,
    politicalCapital: next.politicalCapital,
    maxPoliticalCapital: next.maxPoliticalCapital,
    positiveVoice,
    strainVoice,
    autonomousEvents,
    migrations,
    guideIntro,
  };
}
