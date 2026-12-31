import { clamp, round1 } from './rng';
import type {
  CityPortrait,
  Cohort,
  District,
  DistrictId,
  Faction,
  FlourishingBreakdown,
} from './types';

export function computeCohortFlourishing(
  cohort: Cohort,
  district: District,
): FlourishingBreakdown {
  // Standing Laws, and safety, water, schooling, ownership and the vote where they differ from what is usual that year.
  // `laws/forces.ts` settles these each turn. Absent in older saves.
  const law = cohort.underLaw;

  // Material security: wages offset by rent burden + job availability
  const materialSecurity = clamp(
    cohort.wages * 0.65 +
      (100 - cohort.rentBurden) * 0.35 -
      district.anomie * 0.12 +
      (law?.materialSecurity ?? 0),
    0,
    100,
  );

  // Bodily health: housing quality + biopolitical/public-health mitigation - overcrowding
  const crowding =
    district.housingCapacity > 0
      ? Math.max(
          0,
          (district.cohorts.reduce((s, c) => s + c.population, 0) /
            district.housingCapacity -
            1) *
            40,
        )
      : 20;
  const biopolBonus = district.policingMode === 'biopolitical' ? 10 : 0;
  const publicHealthStrength = district.institutions
    .filter((i) => i.kind === 'public-health' || i.kind === 'mutual-aid')
    .reduce((sum, i) => sum + i.strength * 0.14, 0);

  const bodilyHealth = clamp(
    district.housingQuality * 0.58 +
      biopolBonus +
      publicHealthStrength +
      materialSecurity * 0.2 -
      crowding -
      district.anomie * 0.15 +
      (law?.bodilyHealth ?? 0),
    0,
    100,
  );

  // Social belonging: District solidarity + plausibility structure + institutional access - anomie
  const socialBelonging = clamp(
    district.solidarity * 0.42 +
      district.plausibilityStructure * 0.23 +
      cohort.institutionalAccess * 0.35 -
      district.anomie * 0.32 +
      (law?.socialBelonging ?? 0),
    0,
    100,
  );

  // Dignity & non-humiliation (Tilly/Memmi/Nussbaum): inverse of statusExclusion + disciplinary drag
  const disciplinaryPenalty =
    district.policingMode === 'disciplinary' && cohort.statusExclusion > 25 ? 8 : 0;
  const dignityInclusion = clamp(
    100 - cohort.statusExclusion * 0.85 - disciplinaryPenalty + district.publicSphere * 0.1 + (law?.dignityInclusion ?? 0),
    0,
    100,
  );

  // Civic voice: publicSphere + institutionalAccess + inverse of statusExclusion
  const civicVoice = clamp(
    district.publicSphere * 0.45 +
      cohort.institutionalAccess * 0.35 +
      (100 - cohort.statusExclusion) * 0.2 +
      (law?.civicVoice ?? 0),
    0,
    100,
  );

  const overall = round1(
    (materialSecurity + bodilyHealth + socialBelonging + dignityInclusion + civicVoice) / 5,
  );

  return {
    materialSecurity: round1(materialSecurity),
    bodilyHealth: round1(bodilyHealth),
    socialBelonging: round1(socialBelonging),
    dignityInclusion: round1(dignityInclusion),
    civicVoice: round1(civicVoice),
    overall,
  };
}

export function computeCityPortrait(
  districts: Record<DistrictId, District>,
  factions: Faction[],
  stewardLegitimacy: number,
): CityPortrait {
  const allCohorts: Cohort[] = [];
  let totalPop = 0;
  let weightedFlourishing = 0;
  let weightedSolidarity = 0;
  let weightedAnomie = 0;
  let weightedSegregation = 0;

  for (const district of Object.values(districts)) {
    const distPop = district.cohorts.reduce((s, c) => s + c.population, 0);
    totalPop += distPop;
    weightedSolidarity += district.solidarity * distPop;
    weightedAnomie += district.anomie * distPop;
    weightedSegregation += district.segregationIndex * distPop;

    for (const cohort of district.cohorts) {
      allCohorts.push(cohort);
      weightedFlourishing += cohort.flourishing.overall * cohort.population;
    }
  }

  const meanFlourishing =
    totalPop > 0 ? round1(weightedFlourishing / totalPop) : 0;
  const solidarityIndex =
    totalPop > 0 ? round1(weightedSolidarity / totalPop) : 0;
  const meanAnomie = totalPop > 0 ? round1(weightedAnomie / totalPop) : 0;
  const meanSegregation =
    totalPop > 0 ? round1(weightedSegregation / totalPop) : 0;

  const activeCohorts = allCohorts.filter((c) => c.population >= 40);
  const scores = activeCohorts.map((c) => c.flourishing.overall);
  const equityFloor = scores.length > 0 ? round1(Math.min(...scores)) : 0;
  const maxScore = scores.length > 0 ? round1(Math.max(...scores)) : 0;
  const equityGap = round1(maxScore - equityFloor);

  const totalPower = factions.reduce((s, f) => s + f.power, 0) || 1;
  const weightedPatronage =
    factions.reduce((s, f) => s + f.patronageBias * f.power, 0) / totalPower;
  const bureaucraticRationality = round1(clamp(100 - weightedPatronage, 0, 100));

  let archetype = 'Mercantile Settlement';
  let summary =
    'A growing river port balancing proprietary charter ambitions against local self-rule.';

  if (meanAnomie >= 58) {
    archetype = 'Anomic Boomtown';
    summary =
      'Rapid churn and institutional lag have frayed shared norms across the wards.';
  } else if (
    meanFlourishing >= 66 &&
    equityFloor >= 50 &&
    equityGap <= 36 &&
    solidarityIndex >= 64
  ) {
    archetype = 'Pluralist Commonwealth';
    summary =
      'Dense civic institutions and cross-cutting corridors sustain broad-based human flourishing.';
  } else if (bureaucraticRationality <= 38) {
    archetype = 'Patronage Machine';
    summary =
      'Ward clubs and contractor-boss networks trade favors for order, sidelining impartial law.';
  } else if (meanSegregation >= 60 || equityGap >= 38) {
    archetype = 'Segregated Metropolis';
    summary =
      'Status closure and Schelling sorting divide affluent cores from excluded enclaves.';
  } else if (meanFlourishing >= 56 && equityGap >= 26) {
    archetype = 'Mercantile Oligarchy';
    summary =
      'Commercial wealth flourishes along the Delaware while working and excluded cohorts bear steep rents.';
  }

  return {
    archetype,
    summary,
    meanFlourishing,
    equityFloor,
    equityGap,
    solidarityIndex,
    stewardLegitimacy: round1(stewardLegitimacy),
    bureaucraticRationality,
  };
}

export interface CityPortraitCriterion {
  label: string;
  current: number;
  target: string;
  met: boolean;
}

export interface CityPortraitArchetypeRule {
  archetype: string;
  summary: string;
  isCurrent: boolean;
  criteria: CityPortraitCriterion[];
}

export interface CohortStandingSummary {
  label: string;
  districtName: string;
  overall: number;
}

export interface CityPortraitExplanation {
  portrait: CityPortrait;
  meanAnomie: number;
  meanSegregation: number;
  highestCohort: CohortStandingSummary | null;
  lowestCohort: CohortStandingSummary | null;
  matchedReason: string;
  rules: CityPortraitArchetypeRule[];
}

export function explainCityPortrait(
  districts: Record<DistrictId, District>,
  factions: Faction[],
  stewardLegitimacy: number,
): CityPortraitExplanation {
  const portrait = computeCityPortrait(districts, factions, stewardLegitimacy);

  let totalPop = 0;
  let weightedAnomie = 0;
  let weightedSegregation = 0;
  const activeEntries: CohortStandingSummary[] = [];

  for (const district of Object.values(districts)) {
    const distPop = district.cohorts.reduce((s, c) => s + c.population, 0);
    totalPop += distPop;
    weightedAnomie += district.anomie * distPop;
    weightedSegregation += district.segregationIndex * distPop;
    for (const c of district.cohorts) {
      if (c.population >= 40) {
        activeEntries.push({
          label: c.label,
          districtName: district.name,
          overall: c.flourishing.overall,
        });
      }
    }
  }

  activeEntries.sort((a, b) => b.overall - a.overall);
  const highestCohort = activeEntries[0] ?? null;
  const lowestCohort =
    activeEntries.length > 0 ? activeEntries[activeEntries.length - 1] : null;
  const meanAnomie = totalPop > 0 ? round1(weightedAnomie / totalPop) : 0;
  const meanSegregation =
    totalPop > 0 ? round1(weightedSegregation / totalPop) : 0;

  let matchedReason =
    'Philadelphia does not yet trigger crisis thresholds and maintains balanced but uneven proprietary-era conditions.';
  if (portrait.archetype === 'Anomic Boomtown') {
    matchedReason = `City-wide Anomie averages ${meanAnomie}/100 (≥ 58 threshold), meaning rapid migration or instability has outpaced local Civic Institutions.`;
  } else if (portrait.archetype === 'Pluralist Commonwealth') {
    matchedReason = `Mean Flourishing (${portrait.meanFlourishing} ≥ 66), Equity Floor (${portrait.equityFloor} ≥ 50), Equity Gap (${portrait.equityGap} ≤ 36), and Solidarity (${portrait.solidarityIndex} ≥ 64) all meet commonwealth thresholds.`;
  } else if (portrait.archetype === 'Patronage Machine') {
    matchedReason = `Rational-Legal Bureaucracy sits at ${portrait.bureaucraticRationality}/100 (≤ 38 threshold), indicating high Faction patronage over impartial municipal rule.`;
  } else if (portrait.archetype === 'Segregated Metropolis') {
    matchedReason =
      meanSegregation >= 60
        ? `Mean District Segregation reached ${meanSegregation}/100 (≥ 60 threshold).`
        : `The Equity Gap between your highest- and lowest-flourishing Cohorts reached ${portrait.equityGap} points (≥ 38 threshold).`;
  } else if (portrait.archetype === 'Mercantile Oligarchy') {
    matchedReason = `Mean Human Flourishing is healthy (${portrait.meanFlourishing} ≥ 56), yet the Equity Gap between the highest and lowest Cohorts is ${portrait.equityGap} points (≥ 26)—showing prosperity that has not reached the worst-off neighbors.`;
  }

  const rules: CityPortraitArchetypeRule[] = [
    {
      archetype: 'Anomic Boomtown',
      summary: 'Rapid churn and institutional lag fray shared norms across wards.',
      isCurrent: portrait.archetype === 'Anomic Boomtown',
      criteria: [
        {
          label: 'City Mean Anomie',
          current: meanAnomie,
          target: '≥ 58',
          met: meanAnomie >= 58,
        },
      ],
    },
    {
      archetype: 'Pluralist Commonwealth',
      summary: 'Dense Civic Institutions and Transit Corridors sustain broad, equitable Human Flourishing.',
      isCurrent: portrait.archetype === 'Pluralist Commonwealth',
      criteria: [
        {
          label: 'Mean Human Flourishing',
          current: portrait.meanFlourishing,
          target: '≥ 66',
          met: portrait.meanFlourishing >= 66,
        },
        {
          label: 'Equity Floor (Lowest Cohort)',
          current: portrait.equityFloor,
          target: '≥ 50',
          met: portrait.equityFloor >= 50,
        },
        {
          label: 'Equity Gap (Max − Floor)',
          current: portrait.equityGap,
          target: '≤ 36',
          met: portrait.equityGap <= 36,
        },
        {
          label: 'Solidarity Index',
          current: portrait.solidarityIndex,
          target: '≥ 64',
          met: portrait.solidarityIndex >= 64,
        },
      ],
    },
    {
      archetype: 'Patronage Machine',
      summary: 'Ward clubs and contractor-boss networks eclipse rational-legal governance.',
      isCurrent: portrait.archetype === 'Patronage Machine',
      criteria: [
        {
          label: 'Rational-Legal Bureaucracy',
          current: portrait.bureaucraticRationality,
          target: '≤ 38',
          met: portrait.bureaucraticRationality <= 38,
        },
      ],
    },
    {
      archetype: 'Segregated Metropolis',
      summary: 'Status exclusion and neighborhood tipping separate affluent cores from excluded wards.',
      isCurrent: portrait.archetype === 'Segregated Metropolis',
      criteria: [
        {
          label: 'Mean District Segregation',
          current: meanSegregation,
          target: '≥ 60',
          met: meanSegregation >= 60,
        },
        {
          label: 'Equity Gap (Max − Floor)',
          current: portrait.equityGap,
          target: '≥ 38',
          met: portrait.equityGap >= 38,
        },
      ],
    },
    {
      archetype: 'Mercantile Oligarchy',
      summary: 'Commercial wealth thrives overall while precarious and excluded Cohorts bear high rents or closure.',
      isCurrent: portrait.archetype === 'Mercantile Oligarchy',
      criteria: [
        {
          label: 'Mean Human Flourishing',
          current: portrait.meanFlourishing,
          target: '≥ 56',
          met: portrait.meanFlourishing >= 56,
        },
        {
          label: 'Equity Gap (Max − Floor)',
          current: portrait.equityGap,
          target: '≥ 26',
          met: portrait.equityGap >= 26,
        },
      ],
    },
    {
      archetype: 'Mercantile Settlement',
      summary: 'Default early-settlement baseline when none of the specialized archetypes apply.',
      isCurrent: portrait.archetype === 'Mercantile Settlement',
      criteria: [],
    },
  ];

  return {
    portrait,
    meanAnomie,
    meanSegregation,
    highestCohort,
    lowestCohort,
    matchedReason,
    rules,
  };
}
