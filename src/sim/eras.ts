import {
  ERA1_HISTORICAL_CURRENTS,
  ERA1_INFLECTION_POINTS,
  createEra1Corridors,
  createEra1Districts,
  createEra1Factions,
} from './era1Data';
import {
  ERA2_HISTORICAL_CURRENTS,
  ERA2_INFLECTION_POINTS,
  createEra2Corridors,
  createEra2Districts,
  createEra2Factions,
  resolveEra2Inflection,
} from './era2Data';
import {
  ERA3_HISTORICAL_CURRENTS,
  ERA3_INFLECTION_POINTS,
  createEra3Corridors,
  createEra3Districts,
  createEra3Factions,
  resolveEra3Inflection,
} from './era3Data';
import {
  ERA4_HISTORICAL_CURRENTS,
  ERA4_INFLECTION_POINTS,
  createEra4Corridors,
  createEra4Districts,
  createEra4Factions,
  resolveEra4Inflection,
} from './era4Data';
import { makeCohort } from './eraDataHelpers';
import type {
  CurrencySymbol,
  EraId,
  EraSimDefinition,
  GameState,
  HistoricalCurrent,
} from './types';

export const ERA_ORDER: EraId[] = ['era1', 'era2', 'era3', 'era4'];

export function eraNumberFromId(eraId: EraId): 1 | 2 | 3 | 4 {
  switch (eraId) {
    case 'era1':
      return 1;
    case 'era2':
      return 2;
    case 'era3':
      return 3;
    case 'era4':
      return 4;
  }
}

export function formatCurrency(
  amount: number,
  symbol: CurrencySymbol = '£',
): string {
  const rounded = Math.round(amount);
  return rounded < 0 ? `-${symbol}${Math.abs(rounded)}` : `${symbol}${rounded}`;
}

export function formatSignedCurrency(
  amount: number,
  symbol: CurrencySymbol = '£',
): string {
  const rounded = Math.round(amount);
  return `${rounded >= 0 ? '+' : '−'}${symbol}${Math.abs(rounded)}`;
}

function clampLocal(v: number, lo: number, hi: number): number {
  return Math.max(lo, Math.min(hi, v));
}

export const ERA_REGISTRY: Record<EraId, EraSimDefinition> = {
  era1: {
    id: 'era1',
    eraNumber: 1,
    label: 'Era 1 · Proprietary Town to Consolidated Metropolis (1682–1854)',
    startYear: 1682,
    endYear: 1854,
    yearsPerTurn: 2,
    currencySymbol: '£',
    startingTreasury: 220,
    startingPoliticalCapital: 6,
    maxPoliticalCapital: 8,
    startingLegitimacy: 70,
    defaultSeed: 1682,
    turnZeroChronicle: {
      headline: 'Penn’s Charter & Holme’s Two-River Grid',
      sociologicalNote:
        'Settlement hugs the Delaware wharves of Old City while Lenape councils hold Shackamaxon and German weavers gather north.',
      keyDeltas: ['Starting Treasury: £220', 'Political Capital: 6'],
    },
    incumbentClosureFactionIds: ['artisan-guilds'],
    coreGrowthDistrictIds: [
      'old-city',
      'center-square',
      'northern-liberties',
      'southwark',
      'moyamensing',
      'kensington',
      'spring-garden',
    ],
    historicalCurrents: ERA1_HISTORICAL_CURRENTS,
    inflectionPoints: ERA1_INFLECTION_POINTS,
    milestoneHooks: [],
    resolveInflection: () => {
      // Era 1 inflections are executed by the canonical Era 1 block in engine.ts.
    },
    createInitialDistricts: createEra1Districts,
    createInitialCorridors: createEra1Corridors,
    createInitialFactions: createEra1Factions,
    nextEraId: 'era2',
    factionCarryoverMap: {
      'quaker-proprietary': 'civic-reformers',
      'anglican-gentry': 'industrial-manufacturers',
      'artisan-guilds': 'craft-trade-unions',
      'civic-mutual-aid': 'seventh-ward-mutual-aid',
      'frontier-labor': 'contractor-machine',
    },
  },
  era2: {
    id: 'era2',
    eraNumber: 2,
    label: 'Era 2 · Consolidated Workshop & The Seventh Ward (1854–1920)',
    startYear: 1854,
    endYear: 1920,
    yearsPerTurn: 2,
    currencySymbol: '$',
    startingTreasury: 260,
    startingPoliticalCapital: 6,
    maxPoliticalCapital: 8,
    startingLegitimacy: 68,
    defaultSeed: 1854,
    turnZeroChronicle: {
      headline: 'Twenty-Eight Jurisdictions Unified into Industrial Metropolis',
      sociologicalNote:
        'Consolidated wards span from League Island docks to Germantown mills as Octavius Catto organizes equal-rights transit campaigns and W.E.B. Du Bois prepares to survey the Seventh Ward.',
      keyDeltas: ['Starting Treasury: $260', 'Political Capital: 6'],
    },
    failureTitles: {
      'legitimacy-collapse': 'Civic Charter Collapse — Machine Receivership',
      'anomic-breakdown': 'Terminal Industrial Anomie — General Lockout',
      insolvency: 'Municipal Bond Default — Syndicate Control',
    },
    incumbentClosureFactionIds: [
      'craft-trade-unions',
      'contractor-machine',
    ],
    coreGrowthDistrictIds: [
      'center-square',
      'old-city',
      'kensington',
      'northern-liberties',
      'southwark',
      'moyamensing',
      'west-philly',
      'spring-garden',
    ],
    historicalCurrents: ERA2_HISTORICAL_CURRENTS,
    inflectionPoints: ERA2_INFLECTION_POINTS,
    milestoneHooks: [
      {
        year: 1882,
        apply: (state: GameState) => {
          const arrivals = [
            {
              districtId: 'southwark' as const,
              cohort: makeCohort({
                id: 'southwark-italian-1882',
                districtId: 'southwark',
                label: 'Southern Italian & Sicilian Dockers',
                origin: 'Southern Italy & Sicily',
                religionWorldview: 'Roman Catholic',
                socialClass: 'wage-laborer',
                population: 340,
                culturalVector: { economicEthos: 2, civicOrder: 2, confessionalOpenness: 1, communalTies: 3 },
                wages: 46,
                rentBurden: 48,
                statusExclusion: 44,
                institutionalAccess: 42,
                politicalAlignment: 'contractor-machine',
              }),
            },
            {
              districtId: 'moyamensing' as const,
              cohort: makeCohort({
                id: 'moyamensing-jewish-1882',
                districtId: 'moyamensing',
                label: 'Eastern European Jewish Garment Tailors',
                origin: 'Eastern Europe',
                religionWorldview: 'Jewish',
                socialClass: 'artisan-yeoman',
                population: 320,
                culturalVector: { economicEthos: 2, civicOrder: 2, confessionalOpenness: 2, communalTies: 3 },
                wages: 50,
                rentBurden: 46,
                statusExclusion: 46,
                institutionalAccess: 44,
                politicalAlignment: 'craft-trade-unions',
              }),
            },
          ];
          for (const item of arrivals) {
            const d = state.districts[item.districtId];
            if (!d.cohorts.some((c) => c.id === item.cohort.id)) {
              d.cohorts.push(item.cohort);
              d.anomie = clampLocal(d.anomie + 5, 0, 100);
            }
          }
        },
      },
      {
        year: 1916,
        apply: (state: GameState) => {
          for (const target of [
            { id: 'moyamensing' as const, popAdd: 360 },
            { id: 'spring-garden' as const, popAdd: 280 },
            { id: 'west-philly' as const, popAdd: 240 },
          ]) {
            const d = state.districts[target.id];
            const existing = d.cohorts.find((c) => c.origin.includes('African'));
            if (existing) {
              existing.population += target.popAdd;
            } else {
              d.cohorts.push(
                makeCohort({
                  id: `${target.id}-great-migration-1916`,
                  districtId: target.id,
                  label: 'Southern Black Rail & Shipyard Arrivals',
                  origin: 'Virginia, Georgia & Carolinas',
                  religionWorldview: 'African American Protestant',
                  socialClass: 'wage-laborer',
                  population: target.popAdd,
                  culturalVector: { economicEthos: 2, civicOrder: 2, confessionalOpenness: 3, communalTies: 3 },
                  wages: 44,
                  rentBurden: 54,
                  statusExclusion: 56,
                  institutionalAccess: 36,
                  politicalAlignment: 'seventh-ward-mutual-aid',
                }),
              );
            }
            d.anomie = clampLocal(d.anomie + 6, 0, 100);
          }
        },
      },
    ],
    resolveInflection: resolveEra2Inflection,
    createInitialDistricts: createEra2Districts,
    createInitialCorridors: createEra2Corridors,
    createInitialFactions: createEra2Factions,
    nextEraId: 'era3',
    factionCarryoverMap: {
      'civic-reformers': 'charter-reformers',
      'industrial-manufacturers': 'renewal-planners',
      'seventh-ward-mutual-aid': 'civil-rights-oic',
      'contractor-machine': 'ward-machine-bloc',
      'craft-trade-unions': 'industrial-labor-pac',
    },
  },
  era3: {
    id: 'era3',
    eraNumber: 3,
    label: 'Era 3 · Redlines, Charter Reform & Crosstown (1920–1980)',
    startYear: 1920,
    endYear: 1980,
    yearsPerTurn: 2,
    currencySymbol: '$',
    startingTreasury: 300,
    startingPoliticalCapital: 6,
    maxPoliticalCapital: 8,
    startingLegitimacy: 66,
    defaultSeed: 1920,
    turnZeroChronicle: {
      headline: 'Great Migration Metropolis & Contested Credit Lines',
      sociologicalNote:
        'Sadie Tanner Mossell Alexander documents one hundred Black migrant families in the Twenty-Ninth Ward as streetcar suburbs grow, redlining maps harden credit boundaries, and reform coalitions organize.',
      keyDeltas: ['Starting Treasury: $300', 'Political Capital: 6'],
    },
    failureTitles: {
      'legitimacy-collapse': 'Charter Coalition Breakdown — Emergency Receivership',
      'anomic-breakdown': 'Terminal Structural Anomie — Segregated Flight',
      insolvency: 'PICA-Era Fiscal Insolvency — State Oversight',
    },
    incumbentClosureFactionIds: ['ward-machine-bloc', 'industrial-labor-pac'],
    coreGrowthDistrictIds: [
      'west-philly',
      'germantown',
      'frankford',
      'spring-garden',
      'passyunk',
      'center-square',
    ],
    historicalCurrents: ERA3_HISTORICAL_CURRENTS,
    inflectionPoints: ERA3_INFLECTION_POINTS,
    milestoneHooks: [
      {
        year: 1954,
        apply: (state: GameState) => {
          const nl = state.districts['northern-liberties'];
          if (!nl.cohorts.some((c) => c.id === 'nl-puerto-rican-1954')) {
            nl.cohorts.push(
              makeCohort({
                id: 'nl-puerto-rican-1954',
                districtId: 'northern-liberties',
                label: 'Puerto Rican Bakers, Garment & Farm-Loop Families',
                origin: 'Puerto Rico',
                religionWorldview: 'Catholic & Pentecostal',
                socialClass: 'wage-laborer',
                population: 340,
                culturalVector: { economicEthos: 2, civicOrder: 2, confessionalOpenness: 2, communalTies: 3 },
                wages: 46,
                rentBurden: 50,
                statusExclusion: 48,
                institutionalAccess: 38,
                politicalAlignment: 'civil-rights-oic',
              }),
            );
            nl.solidarity = clampLocal(nl.solidarity + 4, 0, 100);
          }
        },
      },
    ],
    resolveInflection: resolveEra3Inflection,
    createInitialDistricts: createEra3Districts,
    createInitialCorridors: createEra3Corridors,
    createInitialFactions: createEra3Factions,
    nextEraId: 'era4',
    factionCarryoverMap: {
      'renewal-planners': 'eds-meds-anchors',
      'ward-machine-bloc': 'tax-abatement-developers',
      'civil-rights-oic': 'housing-land-trusts',
      'industrial-labor-pac': 'public-sector-unions',
      'charter-reformers': 'transit-climate-commons',
    },
  },
  era4: {
    id: 'era4',
    eraNumber: 4,
    label: 'Era 4 · Post-Industrial Reinvention & The Public Commons (1980–2050)',
    startYear: 1980,
    endYear: 2050,
    yearsPerTurn: 2,
    currencySymbol: '$',
    startingTreasury: 340,
    startingPoliticalCapital: 6,
    maxPoliticalCapital: 8,
    startingLegitimacy: 65,
    defaultSeed: 1980,
    turnZeroChronicle: {
      headline: 'Eds & Meds Anchor City in the Post-Industrial Transition',
      sociologicalNote:
        'Factory shells give way to university hospitals, Reading Terminal market commons, Southeast Asian & Latin American corridor revivals, and fierce debates over LOOP housing protections, transit operations, and urban heat.',
      keyDeltas: ['Starting Treasury: $340', 'Political Capital: 6'],
    },
    failureTitles: {
      'legitimacy-collapse': 'Civic Trust Exhaustion — State Intervention',
      'anomic-breakdown': 'Fragmented Enclave Anomie — Commons Breakdown',
      insolvency: 'Municipal Fiscal Cliff — Essential Service Freeze',
    },
    incumbentClosureFactionIds: ['tax-abatement-developers'],
    coreGrowthDistrictIds: [
      'center-square',
      'west-philly',
      'northern-liberties',
      'southwark',
      'passyunk',
      'frankford',
    ],
    historicalCurrents: ERA4_HISTORICAL_CURRENTS,
    inflectionPoints: ERA4_INFLECTION_POINTS,
    milestoneHooks: [
      {
        year: 2000,
        apply: (state: GameState) => {
          const pw = state.districts.passyunk;
          if (!pw.cohorts.some((c) => c.id === 'passyunk-se-asian-mexican-2000')) {
            pw.cohorts.push(
              makeCohort({
                id: 'passyunk-se-asian-mexican-2000',
                districtId: 'passyunk',
                label: 'Cambodian, Vietnamese & Mexican Small Business Households',
                origin: 'Southeast Asia & Puebla, Mexico',
                religionWorldview: 'Buddhist & Catholic',
                socialClass: 'artisan-yeoman',
                population: 380,
                culturalVector: { economicEthos: 3, civicOrder: 2, confessionalOpenness: 2, communalTies: 3 },
                wages: 54,
                rentBurden: 42,
                statusExclusion: 38,
                institutionalAccess: 48,
                politicalAlignment: 'housing-land-trusts',
              }),
            );
            pw.solidarity = clampLocal(pw.solidarity + 5, 0, 100);
          }
        },
      },
    ],
    resolveInflection: resolveEra4Inflection,
    createInitialDistricts: createEra4Districts,
    createInitialCorridors: createEra4Corridors,
    createInitialFactions: createEra4Factions,
    nextEraId: null,
  },
};

export function getEraDef(eraId: EraId | undefined): EraSimDefinition {
  if (eraId && eraId in ERA_REGISTRY) {
    return ERA_REGISTRY[eraId];
  }
  return ERA_REGISTRY.era1;
}

export function getAllHistoricalCurrents(): HistoricalCurrent[] {
  return [
    ...ERA1_HISTORICAL_CURRENTS,
    ...ERA2_HISTORICAL_CURRENTS,
    ...ERA3_HISTORICAL_CURRENTS,
    ...ERA4_HISTORICAL_CURRENTS,
  ];
}
