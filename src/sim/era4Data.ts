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

export const ERA4_HISTORICAL_CURRENTS: HistoricalCurrent[] = [
  {
    id: 'postindustrial-trough',
    title: 'Post-Industrial Hollowing & 1991 Fiscal Crisis',
    startYear: 1980,
    endYear: 1998,
    summary:
      'Manufacturing drops to 5% of city employment while population bottoms out near 1.52 million and PICA receivership tightens municipal budgets.',
    sourceIds: ['move-commission-1985', 'mckee-problem-of-jobs'],
    migrationPulse: -0.025,
    tradePulse: 0.02,
    industrialPulse: -0.05,
  },
  {
    id: 'eds-meds-center-city',
    title: '"Eds & Meds" Anchor Growth & Cosmopolitan Canopies',
    startYear: 1994,
    endYear: 2018,
    summary:
      'Universities and hospitals replace factories as Philadelphia’s largest private employers while Center City grows around shared civic canopies.',
    sourceIds: ['eds-meds-pilot-abatement', 'anderson-cosmopolitan-canopy'],
    migrationPulse: 0.03,
    tradePulse: 0.06,
    industrialPulse: 0.03,
  },
  {
    id: 'tax-abatement-gentrification',
    title: '10-Year Abatement Infill & Neighborhood Displacement',
    startYear: 2002,
    endYear: 2024,
    summary:
      'Tax-abated rowhouses transform Graduate Hospital, Point Breeze, and Fishtown, straining longtime renters until LOOP caps homeowner spikes.',
    sourceIds: ['eds-meds-pilot-abatement', 'marx-harvey', 'schelling-segregation'],
    migrationPulse: 0.04,
    tradePulse: 0.05,
    industrialPulse: 0.02,
  },
  {
    id: 'climate-transit-commons',
    title: 'SEPTA Fiscal Cliffs, Extreme Heat & 2026–2050 Commons',
    startYear: 2020,
    endYear: 2050,
    summary:
      '5–6% canopy wards face worsening urban heat waves alongside state-local transit funding battles and a push toward a green equitable city.',
    sourceIds: ['philly-heat-septa-commons', 'sen-nussbaum-vanderweele'],
    migrationPulse: 0.025,
    tradePulse: 0.04,
    industrialPulse: 0.04,
  },
];

export const ERA4_INFLECTION_POINTS: InflectionPoint[] = [
  {
    id: 'move-osage-1985',
    year: 1985,
    title: '1985 Osage Avenue Crisis & Municipal Legitimacy Shock',
    prompt:
      'Police drop explosives onto 6221 Osage Avenue in West Philadelphia, burning 61 homes and killing 11 residents. The Special Investigation Commission condemns "gross negligence" as contractor fraud stalls rebuilding.',
    standpoints: [
      {
        cohortLabel: 'Osage Neighbors & Civil Oversight Coalition',
        argument:
          'Rebuild all 61 homes directly with public audit, end militarized street raids, and establish independent police accountability.',
      },
      {
        cohortLabel: 'Police Leadership & Hardline Factions',
        argument:
          'Close ranks around coercive containment and defer structural policing reforms.',
      },
    ],
    sourceIds: ['move-commission-1985', 'foucault-biopolitics'],
    options: [
      {
        id: 'oversight-and-restitution',
        label: 'Rehouse Families Directly & Enact Civilian Policing Oversight',
        summary:
          'Audit contractor rebuilding, restore Osage homes cleanly, and pivot West Philadelphia toward biopolitical community safety.',
        modeTag: 'biopolitical',
        sociologicalTradeoff:
          'Begins repairing shattered Steward legitimacy and curbs exclusionary street surveillance at sharp treasury cost.',
        treasuryDelta: -36,
        politicalCapitalDelta: 2,
      },
      {
        id: 'closed-ranks-containment',
        label: 'Maintain Disciplinary Patrols & Delay Restitution',
        summary:
          'Shield command staff and rely on defensive policing across distressed wards.',
        modeTag: 'disciplinary',
        sociologicalTradeoff:
          'Hardens policing inertia and deepens community alienation for a decade.',
        treasuryDelta: -8,
        politicalCapitalDelta: -2,
      },
    ],
  },
  {
    id: 'eds-meds-pilot-1994',
    year: 1994,
    title: 'Eds & Meds Anchor Expansion & Nonprofit PILOTs',
    prompt:
      'Universities and hospital systems become Philadelphia’s dominant employers—yet charitable tax exemptions strip millions from neighborhood schools unless anchored institutions pay voluntary PILOTs.',
    standpoints: [
      {
        cohortLabel: 'Public Schools & Neighborhood Civic Unions',
        argument:
          'Tie institutional zoning approvals to durable PILOT payments and local union hiring across West Philly & North Broad.',
      },
      {
        cohortLabel: 'University & Hospital Trustees',
        argument:
          'Warn that mandatory PILOTs discourage lab expansion and offer selective research-corridor amenities instead.',
      },
    ],
    sourceIds: ['eds-meds-pilot-abatement', 'anderson-cosmopolitan-canopy'],
    options: [
      {
        id: 'negotiate-pilot-schools',
        label: 'Enact Long-Term Eds & Meds PILOTs for Neighborhood Schools',
        summary:
          'Secure steady PILOT revenue to fund public schools, clinics, and local hiring in West Philly & Center Square.',
        modeTag: 'pluralist',
        sociologicalTradeoff:
          'Stabilizes city treasury and lifts neighborhood institutional trust while keeping anchor jobs growing.',
        treasuryDelta: 28,
        politicalCapitalDelta: 1,
      },
      {
        id: 'unconditional-tax-exemption',
        label: 'Grant Broad Campus Tax Exemptions to Lure Expansion',
        summary:
          'Accelerate biomedical campus construction with minimal local revenue obligations.',
        modeTag: 'sovereign',
        sociologicalTradeoff:
          'Adds high-skill jobs, yet deepens Anderson’s "Village vs. Northton" inequality and school funding shortfalls.',
        treasuryDelta: -12,
        politicalCapitalDelta: 0,
      },
    ],
  },
  {
    id: 'abatement-loop-2014',
    year: 2014,
    title: '10-Year Tax Abatement & Longtime Owner Relief (LOOP)',
    prompt:
      'Infill building under the 10-year tax abatement transforms Graduate Hospital, Fishtown, and Point Breeze while reassessed property taxes threaten 10+ year residents—triggering 25,000+ LOOP applications.',
    standpoints: [
      {
        cohortLabel: 'Longtime Rowhouse Homeowners & Tenants',
        argument:
          'Phase down developer abatements, expand LOOP caps for 10+ year residents, and reserve infill land for mixed-income housing.',
      },
      {
        cohortLabel: 'Building Industry Association',
        argument:
          'Preserve the full 10-year abatement untouched to maximize infill construction volume.',
      },
    ],
    sourceIds: ['eds-meds-pilot-abatement', 'marx-harvey'],
    options: [
      {
        id: 'loop-and-abatement-rebalance',
        label: 'Fund LOOP Relief & Rebalance Developer Abatement',
        summary:
          'Fully fund 10-year homeowner tax caps and fold reclaimed abatement dollars into Southwark/Moyamensing/Kensington affordable rowhouses.',
        modeTag: 'biopolitical',
        sociologicalTradeoff:
          'Protects neighborhood continuity and slows speculative rent sorting while keeping moderate growth.',
        treasuryDelta: -18,
        politicalCapitalDelta: 2,
      },
      {
        id: 'keep-full-abatement-market',
        label: 'Keep Full Abatement Uncapped; Cap LOOP Outlays',
        summary:
          'Prioritize market infill velocity across center neighborhoods even as legacy households face assessment shock.',
        modeTag: 'sovereign',
        sociologicalTradeoff:
          'Raises aggregate land values while accelerating displacement out of central wards.',
        treasuryDelta: 22,
        politicalCapitalDelta: -1,
      },
    ],
  },
  {
    id: 'septa-heat-cliff-2025',
    year: 2026,
    title: 'SEPTA Fiscal Cliff, 2026 Semiquincentennial & Urban Canopy Plan',
    prompt:
      'While Philadelphia hosts 2026 Semiquincentennial crowds, SEPTA faces severe service cuts after federal relief ends—and 5–6% tree canopy neighborhoods in Kensington & Point Breeze swelter far hotter than Chestnut Hill.',
    standpoints: [
      {
        cohortLabel: 'Transit Riders & Philly Tree Plan Coalition',
        argument:
          'Guarantee dedicated regional transit funding, build rapid bus corridors, and target the 30% tree canopy goal into hottest blocks first.',
      },
      {
        cohortLabel: 'Fiscal Hawks & Suburban Caucus',
        argument:
          'Trim outer bus routes and ask fareboxes to cover operating deficits.',
      },
    ],
    sourceIds: ['philly-heat-septa-commons', 'anderson-cosmopolitan-canopy'],
    options: [
      {
        id: 'transit-canopy-green-compact',
        label: 'Save SEPTA Corridors & Launch Low-Canopy Cooling Equity',
        summary:
          'Back dedicated regional transit funding and invest heavily in Kensington, Moyamensing, and Frankford urban canopy & cooling centers.',
        modeTag: 'biopolitical',
        sociologicalTradeoff:
          'Prevents transit-cut isolation, lowers heat mortality across low-canopy wards, and strengthens Cosmopolitan Canopies.',
        treasuryDelta: -36,
        politicalCapitalDelta: 2,
      },
      {
        id: 'doomsday-service-cuts',
        label: 'Enact Fare Hikes & Route Cuts to Balance Budget',
        summary:
          'Protect municipal cash reserves by cutting 20% of bus routes and freezing canopy capital outlays.',
        modeTag: 'sovereign',
        sociologicalTradeoff:
          'Saves budget reserves on paper while stranding lower-wage commuters and widening environmental health disparities.',
        treasuryDelta: 18,
        politicalCapitalDelta: -2,
      },
    ],
  },
  {
    id: 'philly-commons-2050',
    year: 2046,
    title: '2050 Civic Commons Settlement',
    prompt:
      'Approaching the middle of the 21st century—over 360 years after Holme drew Penn’s two-river grid—Philadelphia defines its enduring urban compact.',
    standpoints: [
      {
        cohortLabel: 'Neighborhood Land Trusts & Commons Assembly',
        argument:
          'Lock permanently affordable community land trusts, clean electric transit, and climate resilience into municipal law.',
      },
      {
        cohortLabel: 'Speculative Waterfront Consortia',
        argument:
          'Liberalize riverfront luxury zoning to attract global capital without inclusionary mandates.',
      },
    ],
    sourceIds: ['sen-nussbaum-vanderweele', 'philly-heat-septa-commons'],
    options: [
      {
        id: 'charter-2050-commons',
        label: 'Charter Citywide Community Land Trusts & Climate Commons',
        summary:
          'Bind anti-displacement trusts, high-canopy cooling, and integrated regional rail across all 12 districts.',
        modeTag: 'pluralist',
        sociologicalTradeoff:
          'Delivers high Equity Floor, civic voice, and ecological health as Philadelphia closes four centuries of growth.',
        treasuryDelta: -26,
        politicalCapitalDelta: 2,
      },
      {
        id: 'market-skyline-growth',
        label: 'Adopt Global-Capital Skyline Liberalization',
        summary:
          'Deregulate riverfront development to maximize high-end tax base without land-trust mandates.',
        modeTag: 'sovereign',
        sociologicalTradeoff:
          'Expands core wealth while widening the Equity Gap between affluent corridors and outer wards.',
        treasuryDelta: 30,
        politicalCapitalDelta: 0,
      },
    ],
  },
];

export function resolveEra4Inflection(
  state: GameState,
  inflectionId: string,
  optionId: string,
): void {
  if (inflectionId === 'move-osage-1985') {
    const wp = state.districts['west-philly'];
    if (optionId === 'oversight-and-restitution') {
      wp.policingMode = 'biopolitical';
      wp.targetPolicingMode = 'biopolitical';
      wp.housingQuality = clamp(wp.housingQuality + 12, 0, 100);
      wp.solidarity = clamp(wp.solidarity + 10, 0, 100);
      state.stewardLegitimacy = clamp(state.stewardLegitimacy + 8, 0, 100);
    } else {
      wp.policingMode = 'disciplinary';
      wp.targetPolicingMode = 'disciplinary';
      wp.anomie = clamp(wp.anomie + 14, 0, 100);
      state.stewardLegitimacy = clamp(state.stewardLegitimacy - 10, 0, 100);
    }
  } else if (inflectionId === 'eds-meds-pilot-1994') {
    for (const d of [state.districts['west-philly'], state.districts['center-square']]) {
      if (optionId === 'negotiate-pilot-schools') {
        d.publicSphere = clamp(d.publicSphere + 10, 0, 100);
        for (const c of d.cohorts) {
          c.institutionalAccess = clamp(c.institutionalAccess + 10, 0, 100);
        }
      } else {
        d.segregationIndex = clamp(d.segregationIndex + 10, 0, 100);
        d.landRent = clamp(d.landRent + 8, 0, 100);
      }
    }
  } else if (inflectionId === 'abatement-loop-2014') {
    for (const d of [
      state.districts.southwark,
      state.districts.moyamensing,
      state.districts.kensington,
      state.districts['northern-liberties'],
    ]) {
      if (optionId === 'loop-and-abatement-rebalance') {
        d.solidarity = clamp(d.solidarity + 10, 0, 100);
        d.landRent = clamp(d.landRent - 8, 10, 100);
        d.housingQuality = clamp(d.housingQuality + 8, 0, 100);
      } else {
        d.landRent = clamp(d.landRent + 12, 10, 100);
        d.segregationIndex = clamp(d.segregationIndex + 10, 0, 100);
      }
    }
  } else if (inflectionId === 'septa-heat-cliff-2025') {
    for (const d of Object.values(state.districts)) {
      if (optionId === 'transit-canopy-green-compact') {
        d.housingQuality = clamp(d.housingQuality + 10, 0, 100);
        d.publicSphere = clamp(d.publicSphere + 8, 0, 100);
        d.solidarity = clamp(d.solidarity + 8, 0, 100);
      } else {
        d.housingQuality = clamp(d.housingQuality - 10, 0, 100);
        d.anomie = clamp(d.anomie + 10, 0, 100);
      }
    }
  } else if (inflectionId === 'philly-commons-2050') {
    for (const d of Object.values(state.districts)) {
      if (optionId === 'charter-2050-commons') {
        d.solidarity = clamp(d.solidarity + 12, 0, 100);
        d.publicSphere = clamp(d.publicSphere + 10, 0, 100);
        for (const c of d.cohorts) {
          c.statusExclusion = clamp(c.statusExclusion - 12, 0, 100);
          c.institutionalAccess = clamp(c.institutionalAccess + 10, 0, 100);
        }
      } else {
        d.landRent = clamp(d.landRent + 10, 10, 100);
        d.segregationIndex = clamp(d.segregationIndex + 8, 0, 100);
      }
    }
  }
}

export function createEra4Districts(): Record<DistrictId, District> {
  const raw: Record<DistrictId, District> = {
    manayunk: buildDistrict('manayunk', {
      name: 'Manayunk & Wissahickon',
      historicalNote:
        'Canal-side textile lofts converted into young-professional apartments beside legacy steep-street rowhouse families; greener tree canopy along the Wissahickon.',
      settled: true,
      jurisdiction: 'city',
      jobs: 420,
      marSpecialization: 36,
      jacobsDiversity: 66,
      housingCapacity: 480,
      housingQuality: 70,
      landRent: 56,
      anomie: 18,
      solidarity: 60,
      plausibilityStructure: 64,
      publicSphere: 62,
      policingMode: 'sovereign',
      targetPolicingMode: 'sovereign',
      segregationIndex: 34,
      cohorts: [
        makeCohort({
          id: 'era4-manayunk-loft',
          districtId: 'manayunk',
          label: 'Canal Loft Commuters & Legacy Families',
          origin: 'Mixed Polish Heritage & Regional',
          religionWorldview: 'Pluralist',
          socialClass: 'artisan-yeoman',
          population: 380,
          culturalVector: { economicEthos: 3, civicOrder: 2, confessionalOpenness: 2, communalTies: 2 },
          wages: 68,
          rentBurden: 44,
          statusExclusion: 14,
          institutionalAccess: 72,
          politicalAlignment: 'transit-climate-commons',
        }),
      ],
      institutions: [],
    }),
    germantown: buildDistrict('germantown', {
      name: 'Germantown & Hunting Park Edge',
      historicalNote:
        'Elijah Anderson’s Germantown Avenue continuum: shaded Chestnut Hill at the top, starkly low tree canopy (5–6%) and urban heat stress around Hunting Park below.',
      settled: true,
      jurisdiction: 'city',
      jobs: 400,
      marSpecialization: 34,
      jacobsDiversity: 68,
      housingCapacity: 540,
      housingQuality: 54,
      landRent: 46,
      anomie: 26,
      solidarity: 62,
      plausibilityStructure: 60,
      publicSphere: 60,
      policingMode: 'sovereign',
      targetPolicingMode: 'sovereign',
      segregationIndex: 48,
      cohorts: [
        makeCohort({
          id: 'era4-germantown-residents',
          districtId: 'germantown',
          label: 'Germantown & Hunting Park Households',
          origin: 'African American & Latino',
          religionWorldview: 'Pluralist',
          socialClass: 'wage-laborer',
          population: 340,
          culturalVector: { economicEthos: 2, civicOrder: 2, confessionalOpenness: 2, communalTies: 3 },
          wages: 48,
          rentBurden: 48,
          statusExclusion: 34,
          institutionalAccess: 52,
          politicalAlignment: 'housing-land-trusts',
        }),
        makeCohort({
          id: 'era4-germantown-nw',
          districtId: 'germantown',
          label: 'Mt. Airy Educators & Canopy Homeowners',
          origin: 'Mixed Heritage',
          religionWorldview: 'Progressive Civic',
          socialClass: 'proprietor-merchant',
          population: 180,
          culturalVector: { economicEthos: 3, civicOrder: 2, confessionalOpenness: 3, communalTies: 2 },
          wages: 82,
          rentBurden: 28,
          statusExclusion: 8,
          institutionalAccess: 84,
          politicalAlignment: 'transit-climate-commons',
        }),
      ],
      institutions: [
        {
          id: 'inst-era4-mt-airy-cdc',
          districtId: 'germantown',
          name: 'Northwest Integrated Canopy & Civic Trust',
          kind: 'meetinghouse',
          strength: 70,
          inclusivity: 80,
          upkeep: 4,
          sourceIds: ['anderson-cosmopolitan-canopy', 'philly-heat-septa-commons'],
        },
      ],
    }),
    frankford: buildDistrict('frankford', {
      name: 'Frankford & Northeast',
      historicalNote:
        'Post-industrial rowhouses balancing heavy SEPTA bus reliance along Frankford Terminal with immigrant small businesses and canopy shortages.',
      settled: true,
      jurisdiction: 'city',
      jobs: 420,
      marSpecialization: 44,
      jacobsDiversity: 60,
      housingCapacity: 520,
      housingQuality: 50,
      landRent: 38,
      anomie: 30,
      solidarity: 56,
      plausibilityStructure: 54,
      publicSphere: 54,
      policingMode: 'sovereign',
      targetPolicingMode: 'sovereign',
      segregationIndex: 42,
      cohorts: [
        makeCohort({
          id: 'era4-frankford-workers',
          districtId: 'frankford',
          label: 'Transit Commuters & Northeast Small Shops',
          origin: 'African American, Latino & White',
          religionWorldview: 'Pluralist',
          socialClass: 'wage-laborer',
          population: 440,
          culturalVector: { economicEthos: 2, civicOrder: 2, confessionalOpenness: 2, communalTies: 2 },
          wages: 50,
          rentBurden: 46,
          statusExclusion: 30,
          institutionalAccess: 52,
          politicalAlignment: 'public-sector-unions',
        }),
      ],
      institutions: [],
    }),
    kensington: buildDistrict('kensington', {
      name: 'Kensington & Fishtown',
      historicalNote:
        'Sharp split between Fishtown/El creative infill abatement booms and Kensington’s low-canopy post-industrial blocks facing acute health & wage trauma.',
      settled: true,
      jurisdiction: 'city',
      jobs: 460,
      marSpecialization: 38,
      jacobsDiversity: 66,
      housingCapacity: 600,
      housingQuality: 46,
      landRent: 56,
      anomie: 40,
      solidarity: 54,
      plausibilityStructure: 48,
      publicSphere: 52,
      policingMode: 'disciplinary',
      targetPolicingMode: 'disciplinary',
      segregationIndex: 46,
      cohorts: [
        makeCohort({
          id: 'era4-kensington-legacy',
          districtId: 'kensington',
          label: 'Kensington Working & Precarious Households',
          origin: 'Puerto Rican, White Ethnic & Black',
          religionWorldview: 'Pluralist',
          socialClass: 'precarious-poor',
          population: 380,
          culturalVector: { economicEthos: 2, civicOrder: 2, confessionalOpenness: 2, communalTies: 3 },
          wages: 40,
          rentBurden: 58,
          statusExclusion: 44,
          institutionalAccess: 40,
          politicalAlignment: 'housing-land-trusts',
        }),
        makeCohort({
          id: 'era4-fishtown-infill',
          districtId: 'kensington',
          label: 'Fishtown Creative & Abatement Buyers',
          origin: 'Regional Newcomers',
          religionWorldview: 'Secular / Pluralist',
          socialClass: 'artisan-yeoman',
          population: 210,
          culturalVector: { economicEthos: 3, civicOrder: 2, confessionalOpenness: 3, communalTies: 2 },
          wages: 74,
          rentBurden: 40,
          statusExclusion: 10,
          institutionalAccess: 78,
          politicalAlignment: 'tax-abatement-developers',
        }),
      ],
      institutions: [
        {
          id: 'inst-era4-kensington-clinic',
          districtId: 'kensington',
          name: 'Kensington Street-Medicine & Canopy Collective',
          kind: 'public-health',
          strength: 60,
          inclusivity: 84,
          upkeep: 5,
          sourceIds: ['philly-heat-septa-commons'],
        },
      ],
    }),
    'spring-garden': buildDistrict('spring-garden', {
      name: 'Spring Garden & Fairmount',
      historicalNote:
        'Art Museum greenways and Community College corridors bordering fast-gentrifying blocks north of Vine Street.',
      settled: true,
      jurisdiction: 'city',
      jobs: 540,
      marSpecialization: 34,
      jacobsDiversity: 72,
      housingCapacity: 560,
      housingQuality: 68,
      landRent: 68,
      anomie: 22,
      solidarity: 60,
      plausibilityStructure: 64,
      publicSphere: 66,
      policingMode: 'sovereign',
      targetPolicingMode: 'sovereign',
      segregationIndex: 38,
      cohorts: [
        makeCohort({
          id: 'era4-sg-mixed',
          districtId: 'spring-garden',
          label: 'Educators, Students & Rowhouse Renters',
          origin: 'Diverse Regional',
          religionWorldview: 'Pluralist',
          socialClass: 'artisan-yeoman',
          population: 480,
          culturalVector: { economicEthos: 3, civicOrder: 2, confessionalOpenness: 3, communalTies: 2 },
          wages: 66,
          rentBurden: 48,
          statusExclusion: 18,
          institutionalAccess: 70,
          politicalAlignment: 'transit-climate-commons',
        }),
      ],
      institutions: [],
    }),
    'northern-liberties': buildDistrict('northern-liberties', {
      name: 'Northern Liberties',
      historicalNote:
        'Former industrial lofts reinvented into dense mixed-use restaurants, tech studios, and tax-abated townhomes along the Spring Garden–Girard corridor.',
      settled: true,
      jurisdiction: 'city',
      jobs: 520,
      marSpecialization: 32,
      jacobsDiversity: 76,
      housingCapacity: 500,
      housingQuality: 74,
      landRent: 72,
      anomie: 20,
      solidarity: 58,
      plausibilityStructure: 64,
      publicSphere: 68,
      policingMode: 'sovereign',
      targetPolicingMode: 'sovereign',
      segregationIndex: 36,
      cohorts: [
        makeCohort({
          id: 'era4-nl-professionals',
          districtId: 'northern-liberties',
          label: 'Studio Designers & Hospitality Workers',
          origin: 'Mixed Regional',
          religionWorldview: 'Pluralist',
          socialClass: 'artisan-yeoman',
          population: 430,
          culturalVector: { economicEthos: 3, civicOrder: 2, confessionalOpenness: 3, communalTies: 2 },
          wages: 72,
          rentBurden: 50,
          statusExclusion: 14,
          institutionalAccess: 74,
          politicalAlignment: 'tax-abatement-developers',
        }),
      ],
      institutions: [],
    }),
    'center-square': buildDistrict('center-square', {
      name: 'Center City & Reading Terminal',
      historicalNote:
        'One Liberty Place, Reading Terminal Market’s Cosmopolitan Canopy, and Graduate Hospital where Black share fell from 78.5% (1990) under abatement infill.',
      settled: true,
      jurisdiction: 'city',
      jobs: 980,
      marSpecialization: 46,
      jacobsDiversity: 86,
      housingCapacity: 660,
      housingQuality: 78,
      landRent: 84,
      anomie: 20,
      solidarity: 62,
      plausibilityStructure: 70,
      publicSphere: 78,
      policingMode: 'biopolitical',
      targetPolicingMode: 'biopolitical',
      segregationIndex: 40,
      cohorts: [
        makeCohort({
          id: 'era4-cs-meds-law',
          districtId: 'center-square',
          label: 'Center City Physicians, Counsel & Analysts',
          origin: 'Diverse National & Regional',
          religionWorldview: 'Pluralist',
          socialClass: 'proprietor-merchant',
          population: 340,
          culturalVector: { economicEthos: 3, civicOrder: 2, confessionalOpenness: 3, communalTies: 2 },
          wages: 90,
          rentBurden: 40,
          statusExclusion: 6,
          institutionalAccess: 90,
          politicalAlignment: 'eds-meds-anchors',
        }),
        makeCohort({
          id: 'era4-cs-service',
          districtId: 'center-square',
          label: 'Transit, Market & Legacy Grad Hospital Neighbors',
          origin: 'African American, Amish & Immigrant',
          religionWorldview: 'Pluralist',
          socialClass: 'wage-laborer',
          population: 280,
          culturalVector: { economicEthos: 2, civicOrder: 2, confessionalOpenness: 3, communalTies: 3 },
          wages: 50,
          rentBurden: 64,
          statusExclusion: 32,
          institutionalAccess: 56,
          politicalAlignment: 'housing-land-trusts',
        }),
      ],
      institutions: [
        {
          id: 'inst-era4-reading-terminal',
          districtId: 'center-square',
          name: 'Reading Terminal Market Canopy',
          kind: 'meetinghouse',
          strength: 84,
          inclusivity: 88,
          upkeep: 5,
          sourceIds: ['anderson-cosmopolitan-canopy'],
        },
      ],
    }),
    'old-city': buildDistrict('old-city', {
      name: 'Old City & Waterfront',
      historicalNote:
        'Historic waterfront capped between Independence Mall, I-95, and thriving tech/arts loft corridors toward Penn’s Landing.',
      settled: true,
      jurisdiction: 'city',
      jobs: 720,
      marSpecialization: 40,
      jacobsDiversity: 78,
      housingCapacity: 520,
      housingQuality: 76,
      landRent: 78,
      anomie: 18,
      solidarity: 60,
      plausibilityStructure: 68,
      publicSphere: 70,
      policingMode: 'sovereign',
      targetPolicingMode: 'sovereign',
      segregationIndex: 34,
      cohorts: [
        makeCohort({
          id: 'era4-oldcity-tech',
          districtId: 'old-city',
          label: 'Hospitality, Design & Heritage Stewards',
          origin: 'Mixed Regional',
          religionWorldview: 'Pluralist',
          socialClass: 'proprietor-merchant',
          population: 380,
          culturalVector: { economicEthos: 3, civicOrder: 2, confessionalOpenness: 3, communalTies: 2 },
          wages: 80,
          rentBurden: 42,
          statusExclusion: 10,
          institutionalAccess: 82,
          politicalAlignment: 'eds-meds-anchors',
        }),
      ],
      institutions: [],
    }),
    southwark: buildDistrict('southwark', {
      name: 'Southwark & Italian Market',
      historicalNote:
        'Vibrant Southeast Asian, Mexican, and Italian food corridors along 9th Street balancing cultural vitality with soaring rowhouse prices.',
      settled: true,
      jurisdiction: 'city',
      jobs: 480,
      marSpecialization: 36,
      jacobsDiversity: 76,
      housingCapacity: 520,
      housingQuality: 60,
      landRent: 64,
      anomie: 22,
      solidarity: 68,
      plausibilityStructure: 64,
      publicSphere: 66,
      policingMode: 'sovereign',
      targetPolicingMode: 'sovereign',
      segregationIndex: 36,
      cohorts: [
        makeCohort({
          id: 'era4-southwark-new',
          districtId: 'southwark',
          label: 'Mexican, Vietnamese & Legacy Vendors',
          origin: 'Latin American, Southeast Asian & Italian',
          religionWorldview: 'Catholic / Buddhist / Pluralist',
          socialClass: 'wage-laborer',
          population: 460,
          culturalVector: { economicEthos: 2, civicOrder: 2, confessionalOpenness: 2, communalTies: 3 },
          wages: 52,
          rentBurden: 54,
          statusExclusion: 28,
          institutionalAccess: 56,
          politicalAlignment: 'housing-land-trusts',
        }),
      ],
      institutions: [
        {
          id: 'inst-era4-italian-market',
          districtId: 'southwark',
          name: '9th Street Immigrant Market Cooperative',
          kind: 'mutual-aid',
          strength: 72,
          inclusivity: 80,
          upkeep: 4,
          sourceIds: ['anderson-cosmopolitan-canopy'],
        },
      ],
    }),
    moyamensing: buildDistrict('moyamensing', {
      name: 'Moyamensing & Point Breeze',
      historicalNote:
        'Tripled infill permit counts under the 10-year abatement collide with 5–6% low tree canopy heat stress and longtime homeowner assessment spikes.',
      settled: true,
      jurisdiction: 'city',
      jobs: 360,
      marSpecialization: 34,
      jacobsDiversity: 60,
      housingCapacity: 480,
      housingQuality: 52,
      landRent: 66,
      anomie: 30,
      solidarity: 60,
      plausibilityStructure: 56,
      publicSphere: 56,
      policingMode: 'sovereign',
      targetPolicingMode: 'sovereign',
      segregationIndex: 44,
      cohorts: [
        makeCohort({
          id: 'era4-pb-longtime',
          districtId: 'moyamensing',
          label: 'Point Breeze Longtime Homeowners',
          origin: 'African American',
          religionWorldview: 'Baptist / A.M.E.',
          socialClass: 'wage-laborer',
          population: 310,
          culturalVector: { economicEthos: 2, civicOrder: 2, confessionalOpenness: 2, communalTies: 3 },
          wages: 48,
          rentBurden: 60,
          statusExclusion: 36,
          institutionalAccess: 50,
          politicalAlignment: 'housing-land-trusts',
        }),
        makeCohort({
          id: 'era4-pb-abatement',
          districtId: 'moyamensing',
          label: 'Tax-Abated Rowhouse Arrivals',
          origin: 'Mixed Regional',
          religionWorldview: 'Pluralist',
          socialClass: 'proprietor-merchant',
          population: 160,
          culturalVector: { economicEthos: 3, civicOrder: 2, confessionalOpenness: 2, communalTies: 2 },
          wages: 78,
          rentBurden: 38,
          statusExclusion: 8,
          institutionalAccess: 78,
          politicalAlignment: 'tax-abatement-developers',
        }),
      ],
      institutions: [],
    }),
    passyunk: buildDistrict('passyunk', {
      name: 'Passyunk & Navy Yard Commons',
      historicalNote:
        'Reborn clean-tech Navy Yard campus and lively East Passyunk corridor facing Delaware tidal surge adaptation toward 2050.',
      settled: true,
      jurisdiction: 'city',
      jobs: 540,
      marSpecialization: 52,
      jacobsDiversity: 68,
      housingCapacity: 500,
      housingQuality: 68,
      landRent: 56,
      anomie: 18,
      solidarity: 66,
      plausibilityStructure: 64,
      publicSphere: 64,
      policingMode: 'sovereign',
      targetPolicingMode: 'sovereign',
      segregationIndex: 32,
      cohorts: [
        makeCohort({
          id: 'era4-passyunk-mixed',
          districtId: 'passyunk',
          label: 'Navy Yard Technicians & Passyunk Merchants',
          origin: 'Italian, Asian & African American',
          religionWorldview: 'Pluralist',
          socialClass: 'artisan-yeoman',
          population: 410,
          culturalVector: { economicEthos: 3, civicOrder: 2, confessionalOpenness: 2, communalTies: 2 },
          wages: 64,
          rentBurden: 42,
          statusExclusion: 16,
          institutionalAccess: 68,
          politicalAlignment: 'public-sector-unions',
        }),
      ],
      institutions: [],
    }),
    'west-philly': buildDistrict('west-philly', {
      name: 'West Philadelphia & University City',
      historicalNote:
        'HUP/CHOP/Penn Eds & Meds powerhouse beside Anderson’s "Village" vs. Mantua/Cobbs Creek porches grappling with Osage aftermath and campus land growth.',
      settled: true,
      jurisdiction: 'city',
      jobs: 840,
      marSpecialization: 56,
      jacobsDiversity: 78,
      housingCapacity: 640,
      housingQuality: 60,
      landRent: 68,
      anomie: 26,
      solidarity: 62,
      plausibilityStructure: 60,
      publicSphere: 66,
      policingMode: 'sovereign',
      targetPolicingMode: 'sovereign',
      segregationIndex: 44,
      cohorts: [
        makeCohort({
          id: 'era4-wp-hospital',
          districtId: 'west-philly',
          label: 'Hospital Staff, Nurses & University Techs',
          origin: 'Diverse National & Immigrant',
          religionWorldview: 'Pluralist',
          socialClass: 'artisan-yeoman',
          population: 340,
          culturalVector: { economicEthos: 3, civicOrder: 2, confessionalOpenness: 3, communalTies: 2 },
          wages: 72,
          rentBurden: 44,
          statusExclusion: 12,
          institutionalAccess: 78,
          politicalAlignment: 'eds-meds-anchors',
        }),
        makeCohort({
          id: 'era4-wp-cobbs',
          districtId: 'west-philly',
          label: 'Cobbs Creek & Mantua Rowhouse Residents',
          origin: 'African American',
          religionWorldview: 'Baptist / A.M.E.',
          socialClass: 'wage-laborer',
          population: 280,
          culturalVector: { economicEthos: 2, civicOrder: 2, confessionalOpenness: 2, communalTies: 3 },
          wages: 48,
          rentBurden: 54,
          statusExclusion: 38,
          institutionalAccess: 50,
          politicalAlignment: 'housing-land-trusts',
        }),
      ],
      institutions: [
        {
          id: 'inst-era4-west-clinic',
          districtId: 'west-philly',
          name: 'West Philly Community Health & Porch Network',
          kind: 'public-health',
          strength: 68,
          inclusivity: 78,
          upkeep: 4,
          sourceIds: ['eds-meds-pilot-abatement', 'move-commission-1985'],
        },
      ],
    }),
  };

  return finalizeDistricts(raw, openingScale('era4'));
}

export function createEra4Corridors(): TransitCorridor[] {
  return [
    {
      id: 'era4-cor-cccc-rail',
      name: 'Center City Commuter Tunnel',
      from: 'old-city',
      to: 'center-square',
      kind: 'regional-rail',
      capacity: 95,
      built: true,
      buildCost: 24,
      unlockYear: 1980,
    },
    {
      id: 'era4-cor-30th-univ',
      name: 'Schuylkill River Regional & Airport Rail',
      from: 'center-square',
      to: 'west-philly',
      kind: 'regional-rail',
      capacity: 95,
      built: true,
      buildCost: 24,
      unlockYear: 1980,
    },
    {
      id: 'era4-cor-mfl-kensington',
      name: 'Market–Frankford Line (River Wards)',
      from: 'old-city',
      to: 'kensington',
      kind: 'subway-el',
      capacity: 88,
      built: true,
      buildCost: 22,
      unlockYear: 1980,
    },
    {
      id: 'era4-cor-mfl-frankford',
      name: 'Frankford Transportation Center El',
      from: 'kensington',
      to: 'frankford',
      kind: 'subway-el',
      capacity: 85,
      built: true,
      buildCost: 22,
      unlockYear: 1980,
    },
    {
      id: 'era4-cor-bsl-north',
      name: 'Broad St. Subway & Bus Revolution North',
      from: 'center-square',
      to: 'spring-garden',
      kind: 'subway-el',
      capacity: 90,
      built: true,
      buildCost: 22,
      unlockYear: 1980,
    },
    {
      id: 'era4-cor-bsl-south',
      name: 'Broad St. Express to NRG / Navy Yard',
      from: 'moyamensing',
      to: 'passyunk',
      kind: 'subway-el',
      capacity: 82,
      built: true,
      buildCost: 22,
      unlockYear: 1980,
    },
    {
      id: 'era4-cor-delaware-greenway',
      name: 'Delaware River Trail & Electric BRT',
      from: 'old-city',
      to: 'southwark',
      kind: 'brt-greenway',
      capacity: 80,
      built: false,
      buildCost: 28,
      unlockYear: 1996,
    },
    {
      id: 'era4-cor-roosevelt-blvd',
      name: 'Roosevelt Blvd. & Frankford BRT Metro',
      from: 'spring-garden',
      to: 'frankford',
      kind: 'brt-greenway',
      capacity: 90,
      built: false,
      buildCost: 36,
      unlockYear: 2016,
    },
    {
      id: 'era4-cor-germantown-electric',
      name: 'Zero-Emission Germantown Ave. Greenway',
      from: 'spring-garden',
      to: 'germantown',
      kind: 'brt-greenway',
      capacity: 82,
      built: false,
      buildCost: 30,
      unlockYear: 2010,
    },
    {
      id: 'era4-cor-schuylkill-trail',
      name: 'Schuylkill River Trail & Manayunk Electric Rail',
      from: 'spring-garden',
      to: 'manayunk',
      kind: 'brt-greenway',
      capacity: 78,
      built: false,
      buildCost: 28,
      unlockYear: 2004,
    },
    {
      id: 'era4-cor-southphilly-crosstown',
      name: 'South Philly Canopy & Crosstown BRT',
      from: 'center-square',
      to: 'moyamensing',
      kind: 'brt-greenway',
      capacity: 80,
      built: false,
      buildCost: 26,
      unlockYear: 1992,
    },
  ];
}

export function createEra4Factions(): Faction[] {
  return [
    {
      id: 'eds-meds-anchors',
      name: 'Eds & Meds Anchor Consortium',
      orientation: 'University/Hospital Campuses, Research Grants & Voluntary PILOTs',
      power: 30,
      legitimacy: 68,
      patronageBias: 24,
      institutionalInertia: 48,
      favoredMode: 'biopolitical',
    },
    {
      id: 'tax-abatement-developers',
      name: 'Infill Builders & Growth Alliance',
      orientation: '10-Year Tax Abatements, Market Rowhouse Density & Skyline Growth',
      power: 22,
      legitimacy: 58,
      patronageBias: 42,
      institutionalInertia: 44,
      favoredMode: 'sovereign',
    },
    {
      id: 'housing-land-trusts',
      name: 'Community Land Trusts & Tenant Unions',
      orientation: 'LOOP Homeowner Protections, Anti-Displacement & Porch Mutual Aid',
      power: 18,
      legitimacy: 68,
      patronageBias: 14,
      institutionalInertia: 26,
      favoredMode: 'biopolitical',
    },
    {
      id: 'public-sector-unions',
      name: 'Transit & Municipal Service Unions',
      orientation: 'SEPTA Operations Funding, City Workforce Standards & Safety',
      power: 16,
      legitimacy: 62,
      patronageBias: 40,
      institutionalInertia: 56,
      favoredMode: 'sovereign',
    },
    {
      id: 'transit-climate-commons',
      name: 'Canopy Equity & Transit Commons Network',
      orientation: '30% Tree Canopy Target, Cooling Justice & Zero-Emission Rail',
      power: 14,
      legitimacy: 70,
      patronageBias: 12,
      institutionalInertia: 22,
      favoredMode: 'biopolitical',
    },
  ];
}
