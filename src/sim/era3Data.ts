import { openingScale } from './campaign/population';
import { buildDistrict, finalizeDistricts, makeCohort } from './eraDataHelpers';
import { clamp } from './rng';
import type {
  District,
  DistrictId,
  Faction,
  GameState,
  HistoricalCurrent,
  InflectionPoint,
  TransitCorridor,
} from './types';

export const ERA3_HISTORICAL_CURRENTS: HistoricalCurrent[] = [
  {
    id: 'great-migration-boom',
    title: 'Great Migration & Segregated Rent Strain',
    startYear: 1920,
    endYear: 1945,
    summary:
      'Tens of thousands of Southern Black families seek industrial wages across Philadelphia while white neighborhood exclusion concentrates rents.',
    sourceIds: ['alexander-migrant-families-1921', 'burgess-city'],
    migrationPulse: 0.06,
    tradePulse: 0.04,
    industrialPulse: 0.05,
  },
  {
    id: 'redlining-and-suburbanization',
    title: '1937 HOLC Redlining & Postwar Suburban Tiebout Exit',
    startYear: 1936,
    endYear: 1962,
    summary:
      'Federal HOLC Grade D credit starvation drains older rowhouse wards just as FHA highways subsidize suburban white flight.',
    sourceIds: ['holc-philadelphia-1937', 'alonso-forrester-tiebout', 'schelling-segregation'],
    migrationPulse: 0.03,
    tradePulse: 0.03,
    industrialPulse: -0.02,
  },
  {
    id: 'home-rule-and-renewal',
    title: '1951 Home Rule Charter, Bacon Renewal & Selective Patronage',
    startYear: 1948,
    endYear: 1969,
    summary:
      'Civic reformers break the 67-year machine while Society Hill renewal collides with Black civil-rights job and housing campaigns.',
    sourceIds: ['charter-1951-countryman', 'bacon-crosstown-hodos'],
    migrationPulse: 0.02,
    tradePulse: 0.04,
    industrialPulse: -0.04,
  },
  {
    id: 'deindustrialization-shock',
    title: 'Postwar Deindustrialization (350K to 135K Factory Jobs)',
    startYear: 1968,
    endYear: 1980,
    summary:
      'Plant shutdowns ripple across Kensington, North Philly, and Manayunk as municipal budgets squeeze under tax-base erosion.',
    sourceIds: ['mckee-problem-of-jobs', 'marx-harvey'],
    migrationPulse: -0.02,
    tradePulse: 0.01,
    industrialPulse: -0.08,
  },
];

export const ERA3_INFLECTION_POINTS: InflectionPoint[] = [
  {
    id: 'holc-redlining-1937',
    year: 1937,
    title: '1937 HOLC Redlining Maps & Mortgage Credit Freeze',
    prompt:
      'Federal HOLC appraisers grade Southwark, Moyamensing, Kensington, Northern Liberties, and Spring Garden "Grade D (Hazardous)" for racial and immigrant mixture, choking off home-repair loans across most of the city.',
    standpoints: [
      {
        cohortLabel: 'Sadie Alexander & Neighborhood Credit Unions',
        argument:
          'Counter credit starvation with municipal housing repair funds, Black-led Building & Loans, and anti-discrimination credit pledges.',
      },
      {
        cohortLabel: 'FHA Lenders & Suburban Developers',
        argument:
          'Concentrate insured capital on "Grade A/B" outer edges while clearing "obsolescent" core blocks later.',
      },
    ],
    sourceIds: ['holc-philadelphia-1937', 'alexander-migrant-families-1921', 'tilly-inequality'],
    options: [
      {
        id: 'municipal-cooperative-credit',
        label: 'Back Neighborhood Repair Loans & Building-and-Loan Associations',
        summary:
          'Offset Grade D mortgage starvation across Spring Garden, Moyamensing, Kensington & Southwark via public rehab credit.',
        modeTag: 'biopolitical',
        sociologicalTradeoff:
          'Slows physical housing decay and eases minority rent burden despite sustained fiscal outlay.',
        treasuryDelta: -36,
        politicalCapitalDelta: 1,
      },
      {
        id: 'endorse-redline-suburbs',
        label: 'Align Municipal Zoning with HOLC Security Grades',
        summary:
          'Channel infrastructure strictly into Grade A/B Northwest & West suburbs while letting Grade D core landlords cut maintenance.',
        modeTag: 'sovereign',
        sociologicalTradeoff:
          'Saves short-term city cash, yet accelerates Schelling segregation and core physical blight.',
        treasuryDelta: 16,
        politicalCapitalDelta: 0,
      },
    ],
  },
  {
    id: 'transit-strike-1944',
    year: 1944,
    title: '1944 Wartime Transit Strike',
    prompt:
      'When wartime agencies upgrade eight Black streetcar workers to motormen, white transit unionists paralyze Philadelphia trolleys across every war-production ward.',
    standpoints: [
      {
        cohortLabel: 'Fair Employment Advocates',
        argument:
          'Stand firm on integrated skilled motorman posts and protect riders heading to Kensington and Navy Yard plants.',
      },
      {
        cohortLabel: 'Defensive Shop Closures',
        argument:
          'Delay upgrades until after the war to restore immediate streetcar service.',
      },
    ],
    sourceIds: ['charter-1951-countryman', 'tilly-inequality'],
    options: [
      {
        id: 'uphold-integrated-operators',
        label: 'Enforce Integrated Transit Hiring & Federal Protection',
        summary:
          'Back Fair Employment rules unconditionally, keep upgraded Black motormen at the controls, and prosecute sabotage.',
        modeTag: 'pluralist',
        sociologicalTradeoff:
          'Delivers landmark workplace desegregation and boosts civic dignity across Philadelphia wards.',
        treasuryDelta: -14,
        politicalCapitalDelta: 1,
      },
      {
        id: 'defer-promotions-settlement',
        label: 'Pause Upgrades to Reopen Cars Quickly',
        summary:
          'Retreat into segregated job classifications to clear immediate commuter bottlenecks.',
        modeTag: 'sovereign',
        sociologicalTradeoff:
          'Ends the standstill overnight, yet entrenches Tilly opportunity hoarding in skilled unions.',
        treasuryDelta: 6,
        politicalCapitalDelta: -1,
      },
    ],
  },
  {
    id: 'home-rule-charter-1951',
    year: 1951,
    title: '1951 Home Rule Charter & Commission on Human Relations',
    prompt:
      'Sadie Tanner Mossell Alexander drafts a landmark anti-discrimination clause into Philadelphia’s proposed 1951 Home Rule Charter alongside reformers Joe Clark and Richardson Dilworth—dismantling 67 years of one-party machine patronage.',
    standpoints: [
      {
        cohortLabel: 'Charter Reform & Alexander Committee',
        argument:
          'Establish the Commission on Human Relations (CHR) and strict merit civil service in every city office and contract.',
      },
      {
        cohortLabel: 'Old Guard Machine Wards',
        argument:
          'Protect county patronage payrolls as neighborhood welfare rather than trusting distant reform boards.',
      },
    ],
    sourceIds: ['charter-1951-countryman', 'weber-city'],
    options: [
      {
        id: 'adopt-alexander-charter',
        label: 'Pass 1951 Charter with Full Civil Rights Commission',
        summary:
          'Adopt Sadie Alexander’s nation-leading anti-discrimination text, empower CHR investigations, and install civil-service hiring.',
        modeTag: 'pluralist',
        sociologicalTradeoff:
          'Slashes patronage bias across City Hall, raises rational-legal legitimacy, and opens public jobs.',
        treasuryDelta: -22,
        politicalCapitalDelta: 2,
      },
      {
        id: 'merit-without-chr',
        label: 'Adopt Budget Reform Only; Water Down CHR Enforcement',
        summary:
          'Trim patronage contracts while leaving housing and job discrimination enforcement toothless.',
        modeTag: 'sovereign',
        sociologicalTradeoff:
          'Clean accounting without solving opportunity hoarding across neighborhoods.',
        treasuryDelta: 10,
        politicalCapitalDelta: 0,
      },
    ],
  },
  {
    id: 'selective-patronage-1964',
    year: 1964,
    title: 'Selective Patronage, OIC & Post-Industrial Jobs Squeeze',
    prompt:
      'Rev. Leon Sullivan’s "Don’t Buy Where You Don’t Work" Selective Patronage wins jobs at 200+ firms and launches OIC in North Philadelphia just as manufacturing decentralization accelerates.',
    standpoints: [
      {
        cohortLabel: 'Rev. Leon Sullivan & OIC',
        argument:
          'Pair industrial-training OIC centers with non-discriminatory hiring pacts before automation leaves Black workers behind.',
      },
      {
        cohortLabel: 'Downtown PIDC Growth Boosters',
        argument:
          'Focus public subsidies purely on downtown corporate office towers and expressway belts.',
      },
    ],
    sourceIds: ['mckee-problem-of-jobs', 'charter-1951-countryman'],
    options: [
      {
        id: 'fund-oic-unified-jobs',
        label: 'Unify PIDC Industrial Aid with OIC Neighborhood Training',
        summary:
          'Bridge McKee’s "two tracks" by funding OIC job training inside Kensington, Spring Garden, and West Philly.',
        modeTag: 'biopolitical',
        sociologicalTradeoff:
          'Raises wages and cushions deindustrialization anomie across endangered working-class wards.',
        treasuryDelta: -34,
        politicalCapitalDelta: 1,
      },
      {
        id: 'pidc-downtown-only',
        label: 'Fund Downtown Commercial Renewal Only',
        summary:
          'Leave neighborhood job training to philanthropy while subsidizing central-city business districts.',
        modeTag: 'sovereign',
        sociologicalTradeoff:
          'Boosts Center City tax receipts temporarily while widening neighborhood racial exclusion and unemployment.',
        treasuryDelta: 18,
        politicalCapitalDelta: -1,
      },
    ],
  },
  {
    id: 'crosstown-expressway-1971',
    year: 1971,
    title: 'Society Hill Renewal & The Crosstown Expressway (I-695) Battle',
    prompt:
      'Edmund Bacon’s 1947 expressway plan aims an 8-lane sunken highway trench across South & Bainbridge Streets—threatening 6,000 homes and Hawthorne’s Black community—until a multiracial coalition fights back.',
    standpoints: [
      {
        cohortLabel: 'Hawthorne & South Street Coalition',
        argument:
          'Kill the Crosstown Expressway, keep families in place, and turn urban renewal into small-scale neighborhood rehab.',
      },
      {
        cohortLabel: 'Highway Engineers & Downtown Retailers',
        argument:
          'Complete the Center City highway loop to whisk suburban shoppers straight into Market Street.',
      },
    ],
    sourceIds: ['bacon-crosstown-hodos', 'marx-harvey'],
    options: [
      {
        id: 'cancel-crosstown-neighborhood-rehab',
        label: 'Cancel Crosstown Expressway & Fund Small-Scale Rehab',
        summary:
          'Side with Alice Lipscomb and South Street organizers; scrap I-695 and rehabilitate Southwark/Center Square homes.',
        modeTag: 'pluralist',
        sociologicalTradeoff:
          'Preserves cross-race neighborhood fabric and lifts Public Sphere solidarity as Philadelphia enters 1980.',
        treasuryDelta: -24,
        politicalCapitalDelta: 2,
      },
      {
        id: 'build-expressway-trench',
        label: 'Drive the 8-Lane Expressway Through South–Bainbridge',
        summary:
          'Clear 6,000 rowhouses for a highway trench linking I-95 and the Schuylkill.',
        modeTag: 'disciplinary',
        sociologicalTradeoff:
          'Wipes out neighborhoods, spikes displacement anomie, and permanently scars South Philly cohesion.',
        treasuryDelta: 14,
        politicalCapitalDelta: -2,
      },
    ],
  },
];

export function resolveEra3Inflection(
  state: GameState,
  inflectionId: string,
  optionId: string,
): void {
  if (inflectionId === 'holc-redlining-1937') {
    const redlined = [
      state.districts.southwark,
      state.districts.moyamensing,
      state.districts.kensington,
      state.districts['northern-liberties'],
      state.districts['spring-garden'],
      state.districts.passyunk,
    ];
    for (const d of redlined) {
      if (optionId === 'municipal-cooperative-credit') {
        d.housingQuality = clamp(d.housingQuality + 12, 0, 100);
        d.solidarity = clamp(d.solidarity + 8, 0, 100);
        for (const c of d.cohorts) {
          c.statusExclusion = clamp(c.statusExclusion - 10, 0, 100);
        }
      } else {
        d.housingQuality = clamp(d.housingQuality - 12, 0, 100);
        d.segregationIndex = clamp(d.segregationIndex + 12, 0, 100);
        for (const c of d.cohorts) {
          c.statusExclusion = clamp(c.statusExclusion + 10, 0, 100);
        }
      }
    }
  } else if (inflectionId === 'transit-strike-1944') {
    for (const d of Object.values(state.districts)) {
      if (optionId === 'uphold-integrated-operators') {
        d.publicSphere = clamp(d.publicSphere + 8, 0, 100);
        for (const c of d.cohorts) {
          if (c.origin.includes('African')) {
            c.statusExclusion = clamp(c.statusExclusion - 12, 0, 100);
            c.wages = clamp(c.wages + 8, 0, 100);
          }
        }
      } else {
        for (const c of d.cohorts) {
          if (c.origin.includes('African')) {
            c.statusExclusion = clamp(c.statusExclusion + 8, 0, 100);
          }
        }
      }
    }
  } else if (inflectionId === 'home-rule-charter-1951') {
    if (optionId === 'adopt-alexander-charter') {
      state.stewardLegitimacy = clamp(state.stewardLegitimacy + 10, 0, 100);
      for (const f of state.factions) {
        f.patronageBias = clamp(f.patronageBias - 20, 5, 100);
        f.institutionalInertia = clamp(f.institutionalInertia - 12, 10, 100);
      }
      for (const d of Object.values(state.districts)) {
        d.publicSphere = clamp(d.publicSphere + 8, 0, 100);
        for (const c of d.cohorts) {
          c.institutionalAccess = clamp(c.institutionalAccess + 10, 0, 100);
        }
      }
    } else {
      for (const f of state.factions) {
        f.patronageBias = clamp(f.patronageBias - 6, 5, 100);
      }
    }
  } else if (inflectionId === 'selective-patronage-1964') {
    for (const d of [
      state.districts['spring-garden'],
      state.districts.kensington,
      state.districts['west-philly'],
    ]) {
      if (optionId === 'fund-oic-unified-jobs') {
        d.jobs += 490;
        d.anomie = clamp(d.anomie - 12, 0, 100);
        for (const c of d.cohorts) {
          c.wages = clamp(c.wages + 10, 0, 100);
          c.institutionalAccess = clamp(c.institutionalAccess + 10, 0, 100);
        }
      } else {
        d.anomie = clamp(d.anomie + 10, 0, 100);
        for (const c of d.cohorts) {
          if (c.origin.includes('African')) {
            c.statusExclusion = clamp(c.statusExclusion + 10, 0, 100);
          }
        }
      }
    }
  } else if (inflectionId === 'crosstown-expressway-1971') {
    for (const d of [
      state.districts['center-square'],
      state.districts.southwark,
      state.districts.moyamensing,
    ]) {
      if (optionId === 'cancel-crosstown-neighborhood-rehab') {
        d.solidarity = clamp(d.solidarity + 12, 0, 100);
        d.publicSphere = clamp(d.publicSphere + 10, 0, 100);
        d.housingQuality = clamp(d.housingQuality + 8, 0, 100);
      } else {
        d.housingCapacity = Math.max(400, d.housingCapacity - 760);
        d.anomie = clamp(d.anomie + 18, 0, 100);
        d.segregationIndex = clamp(d.segregationIndex + 16, 0, 100);
      }
    }
  }
}

export function createEra3Districts(): Record<DistrictId, District> {
  const raw: Record<DistrictId, District> = {
    manayunk: buildDistrict('manayunk', {
      name: 'Manayunk',
      historicalNote:
        'Steep mill-town rows (HOLC D5 flanked by B17/C5 uplands): 70% homeownership among Polish Catholic mill hands steadied by parish schools.',
      settled: true,
      jurisdiction: 'city',
      jobs: 460,
      marSpecialization: 72,
      jacobsDiversity: 38,
      housingCapacity: 480,
      housingQuality: 54,
      landRent: 38,
      anomie: 18,
      solidarity: 68,
      plausibilityStructure: 70,
      publicSphere: 50,
      policingMode: 'sovereign',
      targetPolicingMode: 'sovereign',
      segregationIndex: 42,
      cohorts: [
        makeCohort({
          id: 'era3-manayunk-polish',
          districtId: 'manayunk',
          label: 'Polish & Irish Mill Homeowners',
          origin: 'Polish & Irish',
          religionWorldview: 'Roman Catholic',
          socialClass: 'wage-laborer',
          population: 380,
          culturalVector: { economicEthos: 2, civicOrder: 2, confessionalOpenness: 1, communalTies: 3 },
          wages: 58,
          rentBurden: 30,
          statusExclusion: 24,
          institutionalAccess: 60,
          politicalAlignment: 'ward-machine-bloc',
        }),
      ],
      institutions: [
        {
          id: 'inst-era3-manayunk-catholic',
          districtId: 'manayunk',
          name: 'Canal St. Catholic Parish Schools',
          kind: 'school',
          strength: 76,
          inclusivity: 48,
          upkeep: 4,
          sourceIds: ['holc-philadelphia-1937'],
        },
      ],
    }),
    germantown: buildDistrict('germantown', {
      name: 'Germantown',
      historicalNote:
        'Graded from A3 (Chestnut Hill) & B5 down to C4 & D4b Black/mill enclaves along Chew and Chelten Avenues—sharp class-line juxtaposition.',
      settled: true,
      jurisdiction: 'city',
      jobs: 420,
      marSpecialization: 40,
      jacobsDiversity: 66,
      housingCapacity: 540,
      housingQuality: 72,
      landRent: 52,
      anomie: 18,
      solidarity: 62,
      plausibilityStructure: 66,
      publicSphere: 60,
      policingMode: 'sovereign',
      targetPolicingMode: 'sovereign',
      segregationIndex: 44,
      cohorts: [
        makeCohort({
          id: 'era3-germantown-affluent',
          districtId: 'germantown',
          label: 'West Mt. Airy & Grade A/B Homeowners',
          origin: 'Native-Born White & Jewish',
          religionWorldview: 'Pluralist',
          socialClass: 'proprietor-merchant',
          population: 250,
          culturalVector: { economicEthos: 3, civicOrder: 2, confessionalOpenness: 2, communalTies: 2 },
          wages: 84,
          rentBurden: 26,
          statusExclusion: 8,
          institutionalAccess: 84,
          politicalAlignment: 'charter-reformers',
        }),
        makeCohort({
          id: 'era3-germantown-east',
          districtId: 'germantown',
          label: 'East Germantown Mill & Migrant Households',
          origin: 'African American & Italian',
          religionWorldview: 'Baptist / Catholic',
          socialClass: 'wage-laborer',
          population: 230,
          culturalVector: { economicEthos: 2, civicOrder: 2, confessionalOpenness: 2, communalTies: 3 },
          wages: 50,
          rentBurden: 44,
          statusExclusion: 36,
          institutionalAccess: 52,
          politicalAlignment: 'civil-rights-oic',
        }),
      ],
      institutions: [
        {
          id: 'inst-era3-germantown-council',
          districtId: 'germantown',
          name: 'Germantown Neighbors Civic Council',
          kind: 'meetinghouse',
          strength: 68,
          inclusivity: 72,
          upkeep: 4,
          sourceIds: ['holc-philadelphia-1937'],
        },
      ],
    }),
    frankford: buildDistrict('frankford', {
      name: 'Frankford',
      historicalNote:
        'Frankford & Orthodox corridor (HOLC D7) flanked by B15/C10 factory workers along the elevated line to Sears & riverfront plants.',
      settled: true,
      jurisdiction: 'city',
      jobs: 480,
      marSpecialization: 66,
      jacobsDiversity: 52,
      housingCapacity: 500,
      housingQuality: 58,
      landRent: 40,
      anomie: 22,
      solidarity: 58,
      plausibilityStructure: 60,
      publicSphere: 52,
      policingMode: 'sovereign',
      targetPolicingMode: 'sovereign',
      segregationIndex: 40,
      cohorts: [
        makeCohort({
          id: 'era3-frankford-workers',
          districtId: 'frankford',
          label: 'Arsenal & Northeast Factory Hands',
          origin: 'White Ethnic & African American',
          religionWorldview: 'Mixed',
          socialClass: 'artisan-yeoman',
          population: 410,
          culturalVector: { economicEthos: 2, civicOrder: 2, confessionalOpenness: 2, communalTies: 2 },
          wages: 60,
          rentBurden: 36,
          statusExclusion: 24,
          institutionalAccess: 62,
          politicalAlignment: 'industrial-labor-pac',
        }),
      ],
      institutions: [],
    }),
    kensington: buildDistrict('kensington', {
      name: 'Kensington',
      historicalNote:
        'Grade D9 / D16 / D10 under HOLC 1937: elevated shops above textile mills already seeing early industrial stagnation and rising relief loads.',
      settled: true,
      jurisdiction: 'city',
      jobs: 640,
      marSpecialization: 76,
      jacobsDiversity: 46,
      housingCapacity: 660,
      housingQuality: 46,
      landRent: 44,
      anomie: 30,
      solidarity: 60,
      plausibilityStructure: 56,
      publicSphere: 48,
      policingMode: 'sovereign',
      targetPolicingMode: 'sovereign',
      segregationIndex: 48,
      cohorts: [
        makeCohort({
          id: 'era3-kensington-mill',
          districtId: 'kensington',
          label: 'Hosiery Mill Hands & Port Richmond Workers',
          origin: 'Irish, English & Polish',
          religionWorldview: 'Catholic / Protestant',
          socialClass: 'wage-laborer',
          population: 580,
          culturalVector: { economicEthos: 2, civicOrder: 2, confessionalOpenness: 1, communalTies: 3 },
          wages: 54,
          rentBurden: 42,
          statusExclusion: 26,
          institutionalAccess: 58,
          politicalAlignment: 'industrial-labor-pac',
        }),
      ],
      institutions: [
        {
          id: 'inst-era3-kensington-union',
          districtId: 'kensington',
          name: 'Hosiery Workers’ Local Hall',
          kind: 'guild',
          strength: 72,
          inclusivity: 44,
          upkeep: 4,
          sourceIds: ['mckee-problem-of-jobs'],
        },
      ],
    }),
    'spring-garden': buildDistrict('spring-garden', {
      name: 'Spring Garden & North Broad',
      historicalNote:
        'Sadie Mossell Alexander surveyed 100 Great Migration families in the 29th Ward nearby; Baldwin demolishes Broad St. works (1937) as HOLC grades D12/D14.',
      settled: true,
      jurisdiction: 'city',
      jobs: 540,
      marSpecialization: 52,
      jacobsDiversity: 64,
      housingCapacity: 560,
      housingQuality: 44,
      landRent: 58,
      anomie: 34,
      solidarity: 58,
      plausibilityStructure: 56,
      publicSphere: 54,
      policingMode: 'sovereign',
      targetPolicingMode: 'sovereign',
      segregationIndex: 52,
      cohorts: [
        makeCohort({
          id: 'era3-sg-migrants',
          districtId: 'spring-garden',
          label: 'Great Migration Households & Laborers',
          origin: 'Southern African American',
          religionWorldview: 'Baptist / A.M.E.',
          socialClass: 'wage-laborer',
          population: 380,
          culturalVector: { economicEthos: 2, civicOrder: 2, confessionalOpenness: 2, communalTies: 3 },
          wages: 46,
          rentBurden: 64,
          statusExclusion: 54,
          institutionalAccess: 46,
          politicalAlignment: 'civil-rights-oic',
        }),
        makeCohort({
          id: 'era3-sg-shopkeepers',
          districtId: 'spring-garden',
          label: 'Columbia Ave. Merchants & Shopkeepers',
          origin: 'Jewish & German',
          religionWorldview: 'Jewish / Mixed',
          socialClass: 'proprietor-merchant',
          population: 140,
          culturalVector: { economicEthos: 3, civicOrder: 2, confessionalOpenness: 2, communalTies: 2 },
          wages: 72,
          rentBurden: 34,
          statusExclusion: 14,
          institutionalAccess: 74,
          politicalAlignment: 'charter-reformers',
        }),
      ],
      institutions: [
        {
          id: 'inst-era3-zion-baptist',
          districtId: 'spring-garden',
          name: 'North Broad Churches & Migrant Aid Circle',
          kind: 'mutual-aid',
          strength: 72,
          inclusivity: 78,
          upkeep: 4,
          sourceIds: ['alexander-migrant-families-1921', 'charter-1951-countryman'],
        },
      ],
    }),
    'northern-liberties': buildDistrict('northern-liberties', {
      name: 'Northern Liberties',
      historicalNote:
        'HOLC Grade D15 where Jewish, Polish, Slavic, and Black workers share small factories; mortgage credit explicitly restricted.',
      settled: true,
      jurisdiction: 'city',
      jobs: 420,
      marSpecialization: 48,
      jacobsDiversity: 66,
      housingCapacity: 440,
      housingQuality: 42,
      landRent: 48,
      anomie: 32,
      solidarity: 54,
      plausibilityStructure: 52,
      publicSphere: 52,
      policingMode: 'sovereign',
      targetPolicingMode: 'sovereign',
      segregationIndex: 44,
      cohorts: [
        makeCohort({
          id: 'era3-nl-workers',
          districtId: 'northern-liberties',
          label: 'Factory Hands & Immigrant Families',
          origin: 'Eastern European & African American',
          religionWorldview: 'Pluralist',
          socialClass: 'wage-laborer',
          population: 380,
          culturalVector: { economicEthos: 2, civicOrder: 2, confessionalOpenness: 2, communalTies: 2 },
          wages: 46,
          rentBurden: 52,
          statusExclusion: 40,
          institutionalAccess: 48,
          politicalAlignment: 'industrial-labor-pac',
        }),
      ],
      institutions: [],
    }),
    'center-square': buildDistrict('center-square', {
      name: 'Center City & Seventh Ward',
      historicalNote:
        'Downtown offices, Rittenhouse (C16), and Lombard–South (D17)—epicenter of Edmund Bacon’s Penn Center & Society Hill renewal vs. Hawthorne displacement.',
      settled: true,
      jurisdiction: 'city',
      jobs: 860,
      marSpecialization: 46,
      jacobsDiversity: 82,
      housingCapacity: 600,
      housingQuality: 60,
      landRent: 76,
      anomie: 26,
      solidarity: 60,
      plausibilityStructure: 64,
      publicSphere: 70,
      policingMode: 'sovereign',
      targetPolicingMode: 'sovereign',
      segregationIndex: 46,
      cohorts: [
        makeCohort({
          id: 'era3-cs-executives',
          districtId: 'center-square',
          label: 'Downtown Planners & Corporate Counsel',
          origin: 'Native-Born White & Reform',
          religionWorldview: 'Mainline / Reform Civic',
          socialClass: 'proprietor-merchant',
          population: 260,
          culturalVector: { economicEthos: 3, civicOrder: 3, confessionalOpenness: 2, communalTies: 2 },
          wages: 88,
          rentBurden: 36,
          statusExclusion: 6,
          institutionalAccess: 90,
          politicalAlignment: 'renewal-planners',
        }),
        makeCohort({
          id: 'era3-cs-hawthorne',
          districtId: 'center-square',
          label: 'South St. & Seventh Ward Residents',
          origin: 'African American',
          religionWorldview: 'Baptist / A.M.E.',
          socialClass: 'wage-laborer',
          population: 310,
          culturalVector: { economicEthos: 2, civicOrder: 2, confessionalOpenness: 2, communalTies: 3 },
          wages: 48,
          rentBurden: 64,
          statusExclusion: 52,
          institutionalAccess: 50,
          politicalAlignment: 'civil-rights-oic',
        }),
      ],
      institutions: [
        {
          id: 'inst-era3-planning-commission',
          districtId: 'center-square',
          name: 'Fellowship Commission & Charter Bureau',
          kind: 'press',
          strength: 74,
          inclusivity: 78,
          upkeep: 5,
          sourceIds: ['charter-1951-countryman'],
        },
      ],
    }),
    'old-city': buildDistrict('old-city', {
      name: 'Old City & Society Hill',
      historicalNote:
        'Targeted for post-1950 Society Hill historic preservation and high-rise renewal, raising property values 250% while displacing working households.',
      settled: true,
      jurisdiction: 'city',
      jobs: 720,
      marSpecialization: 54,
      jacobsDiversity: 74,
      housingCapacity: 480,
      housingQuality: 62,
      landRent: 72,
      anomie: 22,
      solidarity: 58,
      plausibilityStructure: 64,
      publicSphere: 64,
      policingMode: 'sovereign',
      targetPolicingMode: 'sovereign',
      segregationIndex: 44,
      cohorts: [
        makeCohort({
          id: 'era3-oldcity-renewal',
          districtId: 'old-city',
          label: 'Society Hill Professionals & Wharf Clerks',
          origin: 'Mixed White & Wholesale',
          religionWorldview: 'Pluralist',
          socialClass: 'proprietor-merchant',
          population: 360,
          culturalVector: { economicEthos: 3, civicOrder: 2, confessionalOpenness: 2, communalTies: 2 },
          wages: 82,
          rentBurden: 40,
          statusExclusion: 14,
          institutionalAccess: 82,
          politicalAlignment: 'renewal-planners',
        }),
      ],
      institutions: [],
    }),
    southwark: buildDistrict('southwark', {
      name: 'Southwark',
      historicalNote:
        'HOLC Grade D17 rowhouse district east of Broad, balancing long-settled Italian and Polish families with machine ward loyalty.',
      settled: true,
      jurisdiction: 'city',
      jobs: 460,
      marSpecialization: 48,
      jacobsDiversity: 60,
      housingCapacity: 500,
      housingQuality: 46,
      landRent: 48,
      anomie: 26,
      solidarity: 64,
      plausibilityStructure: 62,
      publicSphere: 52,
      policingMode: 'sovereign',
      targetPolicingMode: 'sovereign',
      segregationIndex: 48,
      cohorts: [
        makeCohort({
          id: 'era3-southwark-ethnic',
          districtId: 'southwark',
          label: 'South Philly Dock & Apparel Workers',
          origin: 'Italian, Polish & Black',
          religionWorldview: 'Catholic / Protestant',
          socialClass: 'wage-laborer',
          population: 480,
          culturalVector: { economicEthos: 2, civicOrder: 2, confessionalOpenness: 1, communalTies: 3 },
          wages: 50,
          rentBurden: 48,
          statusExclusion: 38,
          institutionalAccess: 52,
          politicalAlignment: 'ward-machine-bloc',
        }),
      ],
      institutions: [
        {
          id: 'inst-era3-southwark-settlement',
          districtId: 'southwark',
          name: 'Southwark Settlement House',
          kind: 'mutual-aid',
          strength: 66,
          inclusivity: 72,
          upkeep: 4,
          sourceIds: ['holc-philadelphia-1937'],
        },
      ],
    }),
    moyamensing: buildDistrict('moyamensing', {
      name: 'Moyamensing (Hawthorne)',
      historicalNote:
        'HOLC Grade D18: dense Black and Italian working-class blocks slated for blight demolition unless residents defeat crosstown highways.',
      settled: true,
      jurisdiction: 'city',
      jobs: 340,
      marSpecialization: 44,
      jacobsDiversity: 54,
      housingCapacity: 430,
      housingQuality: 40,
      landRent: 46,
      anomie: 32,
      solidarity: 60,
      plausibilityStructure: 54,
      publicSphere: 48,
      policingMode: 'disciplinary',
      targetPolicingMode: 'disciplinary',
      segregationIndex: 56,
      cohorts: [
        makeCohort({
          id: 'era3-moya-black-italian',
          districtId: 'moyamensing',
          label: 'Hawthorne & South Philly Working Families',
          origin: 'African American & Italian',
          religionWorldview: 'Baptist / Catholic',
          socialClass: 'precarious-poor',
          population: 410,
          culturalVector: { economicEthos: 2, civicOrder: 2, confessionalOpenness: 1, communalTies: 3 },
          wages: 42,
          rentBurden: 54,
          statusExclusion: 52,
          institutionalAccess: 42,
          politicalAlignment: 'civil-rights-oic',
        }),
      ],
      institutions: [],
    }),
    passyunk: buildDistrict('passyunk', {
      name: 'Passyunk & Navy Yard',
      historicalNote:
        'Broad Street Subway to Snyder holds Girard Estate values while Philadelphia Navy Yard employs thousands across HOLC Grade D19.',
      settled: true,
      jurisdiction: 'city',
      jobs: 480,
      marSpecialization: 56,
      jacobsDiversity: 50,
      housingCapacity: 460,
      housingQuality: 54,
      landRent: 38,
      anomie: 20,
      solidarity: 64,
      plausibilityStructure: 62,
      publicSphere: 54,
      policingMode: 'sovereign',
      targetPolicingMode: 'sovereign',
      segregationIndex: 42,
      cohorts: [
        makeCohort({
          id: 'era3-passyunk-navyyard',
          districtId: 'passyunk',
          label: 'Navy Yard Riggers & South Broad Clerks',
          origin: 'Italian, Irish & African American',
          religionWorldview: 'Mixed',
          socialClass: 'artisan-yeoman',
          population: 380,
          culturalVector: { economicEthos: 2, civicOrder: 2, confessionalOpenness: 2, communalTies: 3 },
          wages: 60,
          rentBurden: 36,
          statusExclusion: 24,
          institutionalAccess: 60,
          politicalAlignment: 'industrial-labor-pac',
        }),
      ],
      institutions: [],
    }),
    'west-philly': buildDistrict('west-philly', {
      name: 'West Philadelphia',
      historicalNote:
        'Sharply divided on the 1937 HOLC map between Grade B19 Spruce Hill/Osage, Grade C14 Cedar Park, and Grade D20/D21 Mantua & Woodland.',
      settled: true,
      jurisdiction: 'city',
      jobs: 540,
      marSpecialization: 40,
      jacobsDiversity: 72,
      housingCapacity: 620,
      housingQuality: 60,
      landRent: 54,
      anomie: 24,
      solidarity: 64,
      plausibilityStructure: 64,
      publicSphere: 64,
      policingMode: 'sovereign',
      targetPolicingMode: 'sovereign',
      segregationIndex: 44,
      cohorts: [
        makeCohort({
          id: 'era3-wp-black-middle',
          districtId: 'west-philly',
          label: 'Cedar Park & Mantua Black Families',
          origin: 'African American',
          religionWorldview: 'A.M.E. / Baptist',
          socialClass: 'artisan-yeoman',
          population: 340,
          culturalVector: { economicEthos: 2, civicOrder: 2, confessionalOpenness: 2, communalTies: 3 },
          wages: 54,
          rentBurden: 48,
          statusExclusion: 42,
          institutionalAccess: 56,
          politicalAlignment: 'civil-rights-oic',
        }),
        makeCohort({
          id: 'era3-wp-campus',
          districtId: 'west-philly',
          label: 'University & Hospital Professionals',
          origin: 'White & Jewish',
          religionWorldview: 'Pluralist',
          socialClass: 'proprietor-merchant',
          population: 220,
          culturalVector: { economicEthos: 3, civicOrder: 2, confessionalOpenness: 3, communalTies: 2 },
          wages: 80,
          rentBurden: 34,
          statusExclusion: 10,
          institutionalAccess: 82,
          politicalAlignment: 'charter-reformers',
        }),
      ],
      institutions: [
        {
          id: 'inst-era3-wp-bnaib',
          districtId: 'west-philly',
          name: 'West Philly Interracial Civic Forum',
          kind: 'meetinghouse',
          strength: 66,
          inclusivity: 78,
          upkeep: 4,
          sourceIds: ['anderson-cosmopolitan-canopy', 'holc-philadelphia-1937'],
        },
      ],
    }),
  };

  return finalizeDistricts(raw, openingScale('era3'));
}

export function createEra3Corridors(): TransitCorridor[] {
  return [
    {
      id: 'era3-cor-market-el',
      name: 'Market–Frankford Subway–Elevated',
      from: 'old-city',
      to: 'center-square',
      kind: 'subway-el',
      capacity: 90,
      built: true,
      buildCost: 22,
      unlockYear: 1920,
    },
    {
      id: 'era3-cor-mfl-west',
      name: 'Market St. El to 69th Street',
      from: 'center-square',
      to: 'west-philly',
      kind: 'subway-el',
      capacity: 90,
      built: true,
      buildCost: 24,
      unlockYear: 1920,
    },
    {
      id: 'era3-cor-mfl-frankford',
      name: 'Frankford Elevated Extension',
      from: 'kensington',
      to: 'frankford',
      kind: 'subway-el',
      capacity: 85,
      built: true,
      buildCost: 24,
      unlockYear: 1922,
    },
    {
      id: 'era3-cor-broad-subway-north',
      name: 'Broad Street Subway (North Line)',
      from: 'center-square',
      to: 'spring-garden',
      kind: 'subway-el',
      capacity: 90,
      built: false,
      buildCost: 34,
      unlockYear: 1928,
    },
    {
      id: 'era3-cor-broad-subway-south',
      name: 'Broad Street Subway (South to Snyder)',
      from: 'center-square',
      to: 'moyamensing',
      kind: 'subway-el',
      capacity: 85,
      built: false,
      buildCost: 34,
      unlockYear: 1938,
    },
    {
      id: 'era3-cor-passyunk-extension',
      name: 'South Broad Subway to Navy Yard',
      from: 'moyamensing',
      to: 'passyunk',
      kind: 'subway-el',
      capacity: 75,
      built: false,
      buildCost: 36,
      unlockYear: 1954,
    },
    {
      id: 'era3-cor-kensington-el',
      name: 'Front St. Elevated Link',
      from: 'old-city',
      to: 'kensington',
      kind: 'subway-el',
      capacity: 80,
      built: true,
      buildCost: 22,
      unlockYear: 1920,
    },
    {
      id: 'era3-cor-germantown-rail',
      name: 'Chestnut Hill East–West Commuter Rail',
      from: 'spring-garden',
      to: 'germantown',
      kind: 'regional-rail',
      capacity: 78,
      built: true,
      buildCost: 22,
      unlockYear: 1920,
    },
    {
      id: 'era3-cor-manayunk-rail',
      name: 'Norristown Schuylkill Commuter Line',
      from: 'spring-garden',
      to: 'manayunk',
      kind: 'regional-rail',
      capacity: 70,
      built: true,
      buildCost: 22,
      unlockYear: 1920,
    },
    {
      id: 'era3-cor-southwark-trolley',
      name: 'South St. & Moyamensing Bus Line',
      from: 'center-square',
      to: 'southwark',
      kind: 'streetcar',
      capacity: 68,
      built: true,
      buildCost: 18,
      unlockYear: 1920,
    },
    {
      id: 'era3-cor-nl-girard',
      name: 'Route 15 Girard Ave. Trolley',
      from: 'northern-liberties',
      to: 'spring-garden',
      kind: 'streetcar',
      capacity: 72,
      built: true,
      buildCost: 18,
      unlockYear: 1920,
    },
  ];
}

export function createEra3Factions(): Faction[] {
  return [
    {
      id: 'charter-reformers',
      name: '1951 Charter & Civil Service Reformers',
      orientation: 'Rational-Legal Governance, Commission on Human Relations & Merit Hiring',
      power: 22,
      legitimacy: 72,
      patronageBias: 16,
      institutionalInertia: 30,
      favoredMode: 'biopolitical',
    },
    {
      id: 'renewal-planners',
      name: 'Urban Renewal Planners & Downtown Movement',
      orientation: 'Center City Reinvestment, Society Hill Towers & Regional Highways',
      power: 24,
      legitimacy: 64,
      patronageBias: 36,
      institutionalInertia: 50,
      favoredMode: 'biopolitical',
    },
    {
      id: 'civil-rights-oic',
      name: 'Civil Rights Coalition, NAACP & OIC',
      orientation: 'Selective Patronage, Desegregated Trades & Fair Housing',
      power: 20,
      legitimacy: 70,
      patronageBias: 14,
      institutionalInertia: 26,
      favoredMode: 'biopolitical',
    },
    {
      id: 'ward-machine-bloc',
      name: 'Old Guard Ward Machine',
      orientation: 'County Patronage Payrolls & Defensive Neighborhood Turf',
      power: 20,
      legitimacy: 56,
      patronageBias: 76,
      institutionalInertia: 72,
      favoredMode: 'disciplinary',
    },
    {
      id: 'industrial-labor-pac',
      name: 'Industrial & Transit Labor Unions',
      orientation: 'Union Wage Floors, Seniority Rules & Plant Retention',
      power: 14,
      legitimacy: 62,
      patronageBias: 38,
      institutionalInertia: 54,
      favoredMode: 'sovereign',
    },
  ];
}
