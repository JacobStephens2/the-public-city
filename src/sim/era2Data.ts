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

export const ERA2_HISTORICAL_CURRENTS: HistoricalCurrent[] = [
  {
    id: 'workshop-of-the-world',
    title: 'Workshop of the World (Locomotives, Textiles & Steel)',
    startYear: 1854,
    endYear: 1889,
    summary:
      'Consolidated Philadelphia pairs Baldwin Locomotive Works and Midvale Steel with hundreds of Kensington and Manayunk specialty mills.',
    sourceIds: ['warner-private-city-1968', 'alonso-forrester-tiebout'],
    migrationPulse: 0.03,
    tradePulse: 0.06,
    industrialPulse: 0.08,
  },
  {
    id: 'new-immigration-machines',
    title: 'Southern & Eastern European Immigration & Contractor Machines',
    startYear: 1890,
    endYear: 1913,
    summary:
      'Italian, Jewish, Polish, and Russian newcomers fill Southwark, Moyamensing, and Port Richmond while the Vare contractor combine trades patronage for votes.',
    sourceIds: ['warner-private-city-1968', 'dubois-philly-negro', 'weber-city'],
    migrationPulse: 0.06,
    tradePulse: 0.05,
    industrialPulse: 0.06,
  },
  {
    id: 'seventh-ward-institutional-bloom',
    title: 'The Seventh Ward & Black Institutional Reconstruction',
    startYear: 1865,
    endYear: 1919,
    summary:
      'Facing craft-union closure, Black Philadelphians anchor 106 beneficial societies, Mother Bethel, St. Thomas, and the Institute for Colored Youth.',
    sourceIds: ['dubois-philly-negro', 'dubois-study-1898', 'catto-streetcars-1867-1871'],
    migrationPulse: 0.025,
    tradePulse: 0.03,
    industrialPulse: 0.03,
  },
  {
    id: 'wartime-mobilization-1918',
    title: 'WWI Shipyard Surge, Early Great Migration & 1918 Contagion',
    startYear: 1914,
    endYear: 1920,
    summary:
      'Hog Island shipyards and war mills draw tens of thousands north while crowded tenements face the 1918 influenza crisis.',
    sourceIds: ['alexander-migrant-families-1921', 'foucault-biopolitics'],
    migrationPulse: 0.07,
    tradePulse: 0.07,
    industrialPulse: 0.08,
  },
];

export const ERA2_INFLECTION_POINTS: InflectionPoint[] = [
  {
    id: 'streetcar-act-1867',
    year: 1867,
    title: '1867 Streetcar Desegregation Struggle',
    prompt:
      'After passenger polls ejected Black riders from streetcars, Caroline Le Count, Octavius V. Catto, and William Still win PA’s March 22, 1867 Act outlawing railway color bars—yet conductors refuse notice at 9th & Lombard.',
    standpoints: [
      {
        cohortLabel: 'Equal Rights League & ICY',
        argument:
          'Serve certified state statutes on magistrates, fine defiant conductors $100, and defend integrated public transit across all wards.',
      },
      {
        cohortLabel: 'Traction Company Shareholders',
        argument:
          'Private rail franchises insist separate cars preserve profitable traffic and warn against state interference in company rules.',
      },
    ],
    sourceIds: ['catto-streetcars-1867-1871', 'simmel-metropolis'],
    options: [
      {
        id: 'enforce-integrated-streetcars',
        label: 'Enforce the 1867 Civil Rights Act on Every Line',
        summary:
          'Back Caroline Le Count’s magistrate test cases, prosecute exclusionary conductors, and charter integrated transit access citywide.',
        modeTag: 'pluralist',
        sociologicalTradeoff:
          'Cuts transit exclusion dramatically and expands cross-ward Public Sphere contact, though traction interests cool.',
        treasuryDelta: -10,
        politicalCapitalDelta: 1,
      },
      {
        id: 'compromise-late-cars',
        label: 'Allow Quiet Segregated "Rear Platforms" & Extra Cars',
        summary:
          'Permit private streetcar lines to post unwritten segregation customs in return for lower municipal transit fees.',
        modeTag: 'sovereign',
        sociologicalTradeoff:
          'Calms company lobbying briefly, yet institutionalizes caste closure and deepens neighborhood bitterness.',
        treasuryDelta: 12,
        politicalCapitalDelta: 0,
      },
      {
        id: 'municipal-franchise-oversight',
        label: 'Tie City Franchise Charters to Public-Service Standards',
        summary:
          'Establish rational-legal transit inspection under City Hall with fines for refusal of service.',
        modeTag: 'biopolitical',
        sociologicalTradeoff:
          'Steadies bureaucratic governance and transit equity simultaneously at moderate municipal expense.',
        treasuryDelta: -18,
        politicalCapitalDelta: 1,
      },
    ],
  },
  {
    id: 'election-riot-1871',
    year: 1871,
    title: '1871 Fifth Ward Riot & Catto Assassination Crisis',
    prompt:
      'Following Fifteenth Amendment ratification, Democratic ward-machine toughs under William McMullen threaten Black voters along 4th, 5th, and 7th Ward polls—culminating in the murder of Octavius V. Catto on South Street.',
    standpoints: [
      {
        cohortLabel: 'National Hall Civic Coalition',
        argument:
          'Prosecute machine violence rigorously, integrate Ward policing protection, and guard every citizen’s ballot regardless of party.',
      },
      {
        cohortLabel: 'Partisan Machine Ward Bosses',
        argument:
          'Dismiss the bloodshed as stray street brawls and shield fourth-ward allies from grand jury indictments.',
      },
    ],
    sourceIds: ['catto-streetcars-1867-1871', 'dubois-philly-negro'],
    options: [
      {
        id: 'special-prosecution-reform',
        label: 'Convene Independent Poll Watch & Ward Police Reform',
        summary:
          'Back National Hall reformers, clean corrupt ward constables from 5th & 7th Ward polls, and protect voting rights.',
        modeTag: 'pluralist',
        sociologicalTradeoff:
          'Restores Steward legitimacy, raises Black civic voice and dignity, and trims machine patronage bias.',
        treasuryDelta: -20,
        politicalCapitalDelta: 1,
      },
      {
        id: 'disciplinary-militia-patrols',
        label: 'Impose Heavy Curfews & State Militia Cordons',
        summary:
          'Blanket Southwark, Moyamensing, and Center Square with armed patrols until election week passes.',
        modeTag: 'disciplinary',
        sociologicalTradeoff:
          'Suppresses immediate street clashes, yet deepens Foucault disciplinary distrust across working wards.',
        treasuryDelta: -12,
        politicalCapitalDelta: 0,
      },
      {
        id: 'let-courts-drop-indictments',
        label: 'Acquiesce to Machine Impunity for Quiet Peace',
        summary:
          'Look away while ward bosses bury prosecutions to keep the peace with party bosses.',
        modeTag: 'sovereign',
        sociologicalTradeoff:
          'Avoids bruising party battles, but cements Du Bois’s "Paradox of Reform" and machine capture.',
        treasuryDelta: 0,
        politicalCapitalDelta: -1,
      },
    ],
  },
  {
    id: 'contractor-machine-1896',
    year: 1896,
    title: 'Seventh Ward Survey & Contractor Machine Debate',
    prompt:
      'While W.E.B. Du Bois interviews 5,000+ Seventh Ward neighbors showing how trade-union bars and reform hypocrisy trap workers in ward patronage, William and Edwin Vare’s Republican contractor machine bids to run City Hall streets and trash routes.',
    standpoints: [
      {
        cohortLabel: 'Vare Contractor Machine',
        argument:
          'Only ward captains deliver paving jobs, winter coal, and steady city paychecks while polite reformers ignore hungry workers.',
      },
      {
        cohortLabel: 'Du Bois & Seventh Ward Societies',
        argument:
          'Open real merit trades, fund Octavia Hill housing rehabilitation, and free workers from both union exclusion and machine serfdom.',
      },
    ],
    sourceIds: ['dubois-philly-negro', 'dubois-study-1898', 'warner-private-city-1968'],
    options: [
      {
        id: 'merit-trades-and-housing',
        label: 'Break "Paradox of Reform": Open Merit Trades & Housing Aid',
        summary:
          'Pair civil service hiring with anti-closure apprenticeships and Octavia Hill tenement upgrades across Southwark & Center Square.',
        modeTag: 'pluralist',
        sociologicalTradeoff:
          'Directly lowers exclusion and patronage serfdom without leaving working families adrift; heavy fiscal investment.',
        treasuryDelta: -36,
        politicalCapitalDelta: 1,
      },
      {
        id: 'vare-public-works-compact',
        label: 'Award Paving & Ash Contracts to Vare Machine',
        summary:
          'Let ward bosses pave South Philly alleys and distribute jobs in exchange for rapid growth and political peace.',
        modeTag: 'sovereign',
        sociologicalTradeoff:
          'Spurs jobs and short-term treasury flow, while hardening patronage bias and bureaucratic inertia.',
        treasuryDelta: 24,
        politicalCapitalDelta: 1,
      },
      {
        id: 'municipal-league-austerity',
        label: 'Charter Watchdog Audit Without Job Programs',
        summary:
          'Clean city contracts along formal Weberian rules while trusting private charity for tenement poverty.',
        modeTag: 'biopolitical',
        sociologicalTradeoff:
          'Improves formal honesty yet validates Du Bois’s warning: formal reform alone leaves poor families shut out.',
        treasuryDelta: -8,
        politicalCapitalDelta: 0,
      },
    ],
  },
  {
    id: 'textile-strikes-1910',
    year: 1910,
    title: 'Kensington Mill & Streetcar General Strike',
    prompt:
      'Tilly’s repertoires of contention erupt across Kensington, Frankford, and Manayunk as handloom weavers, carmen, and immigrant mill hands demand shorter hours and recognition from Baldwin and traction owners.',
    standpoints: [
      {
        cohortLabel: 'United Textile & Carmen Unions',
        argument:
          'Mediate through neutral wage boards and open union halls so workers share in Philadelphia’s industrial wealth.',
      },
      {
        cohortLabel: 'Manufacturers’ Association',
        argument:
          'Break the sympathy walkout with mounted police before regional rail orders flee to non-union towns.',
      },
    ],
    sourceIds: ['warner-private-city-1968', 'tilly-inequality'],
    options: [
      {
        id: 'arbitration-union-halls',
        label: 'Broker Tripartite Wage Board & Inclusive Union Halls',
        summary:
          'Establish impartial wage arbitration, raise mill wages across industrial districts, and invite immigrant helpers into halls.',
        modeTag: 'pluralist',
        sociologicalTradeoff:
          'Raises working-class material flourishing and cuts strike anomie; costs employer support.',
        treasuryDelta: -22,
        politicalCapitalDelta: 1,
      },
      {
        id: 'police-cordon-open-shop',
        label: 'Deploy Mounted Police & Break Picket Lines',
        summary:
          'Enforce disciplinary street bans across Kensington and Northern Liberties to restore immediate traction service.',
        modeTag: 'disciplinary',
        sociologicalTradeoff:
          'Protects corporate output today, yet spikes worker alienation and institutional inertia.',
        treasuryDelta: 12,
        politicalCapitalDelta: -1,
      },
    ],
  },
  {
    id: 'influenza-1918',
    year: 1918,
    title: '1918 Wartime Influenza & Liberty Loan Crisis',
    prompt:
      'In September 1918, warships and crowded tenements ignite influenza outbreaks while City Hall prepares a massive Broad Street Liberty Loan parade.',
    standpoints: [
      {
        cohortLabel: 'Public Health Physicians & Nurses',
        argument:
          'Cancel mass parades immediately, expand neighborhood clinics, and fund emergency home-nursing across crowded wards.',
      },
      {
        cohortLabel: 'Wartime Liberty Loan Committee',
        argument:
          'Keep parades marching for bond quotas and avoid alarming wartime factory shifts.',
      },
    ],
    sourceIds: ['foucault-biopolitics', 'sen-nussbaum-vanderweele'],
    options: [
      {
        id: 'cancel-parade-biopolitical-clinics',
        label: 'Cancel Parade & Mobilize Ward Public-Health Clinics',
        summary:
          'Halt mass gatherings, open emergency dispensaries in Southwark, Moyamensing, and Kensington, and pay sick relief.',
        modeTag: 'biopolitical',
        sociologicalTradeoff:
          'Saves thousands of lives and preserves institutional trust despite steep emergency outlays.',
        treasuryDelta: -32,
        politicalCapitalDelta: 2,
      },
      {
        id: 'march-parade-delayed-response',
        label: 'Proceed with Broad Street Parade',
        summary:
          'Prioritize wartime bond optics while relying on overcrowded charity hospitals after cases spike.',
        modeTag: 'sovereign',
        sociologicalTradeoff:
          'Sparks devastating health loss across dense working wards and shakes city legitimacy before 1920.',
        treasuryDelta: 8,
        politicalCapitalDelta: -1,
      },
    ],
  },
];

export function resolveEra2Inflection(
  state: GameState,
  inflectionId: string,
  optionId: string,
): void {
  if (inflectionId === 'streetcar-act-1867') {
    for (const d of Object.values(state.districts)) {
      if (optionId === 'enforce-integrated-streetcars') {
        d.publicSphere = clamp(d.publicSphere + 10, 0, 100);
        for (const c of d.cohorts) {
          if (c.origin.includes('African') || c.statusExclusion >= 30) {
            c.statusExclusion = clamp(c.statusExclusion - 14, 0, 100);
            c.institutionalAccess = clamp(c.institutionalAccess + 12, 0, 100);
          }
        }
      } else if (optionId === 'municipal-franchise-oversight') {
        d.publicSphere = clamp(d.publicSphere + 6, 0, 100);
        for (const c of d.cohorts) {
          c.statusExclusion = clamp(c.statusExclusion - 8, 0, 100);
        }
      } else {
        d.segregationIndex = clamp(d.segregationIndex + 10, 0, 100);
        for (const c of d.cohorts) {
          if (c.origin.includes('African')) {
            c.statusExclusion = clamp(c.statusExclusion + 10, 0, 100);
          }
        }
      }
    }
  } else if (inflectionId === 'election-riot-1871') {
    const targets = [
      state.districts['center-square'],
      state.districts.southwark,
      state.districts.moyamensing,
    ];
    if (optionId === 'special-prosecution-reform') {
      state.stewardLegitimacy = clamp(state.stewardLegitimacy + 7, 0, 100);
      for (const d of targets) {
        d.anomie = clamp(d.anomie - 12, 0, 100);
        d.publicSphere = clamp(d.publicSphere + 10, 0, 100);
        for (const c of d.cohorts) {
          c.statusExclusion = clamp(c.statusExclusion - 10, 0, 100);
        }
      }
      for (const f of state.factions) {
        f.patronageBias = clamp(f.patronageBias - 10, 5, 100);
      }
    } else if (optionId === 'disciplinary-militia-patrols') {
      for (const d of targets) {
        d.policingMode = 'disciplinary';
        d.targetPolicingMode = 'disciplinary';
        d.publicSphere = clamp(d.publicSphere - 8, 0, 100);
      }
    } else {
      state.stewardLegitimacy = clamp(state.stewardLegitimacy - 8, 0, 100);
      for (const f of state.factions) {
        f.patronageBias = clamp(f.patronageBias + 14, 5, 100);
        f.institutionalInertia = clamp(f.institutionalInertia + 10, 10, 100);
      }
    }
  } else if (inflectionId === 'contractor-machine-1896') {
    if (optionId === 'merit-trades-and-housing') {
      for (const d of [
        state.districts['center-square'],
        state.districts.southwark,
        state.districts.moyamensing,
      ]) {
        d.housingQuality = clamp(d.housingQuality + 12, 0, 100);
        d.solidarity = clamp(d.solidarity + 10, 0, 100);
        for (const c of d.cohorts) {
          c.statusExclusion = clamp(c.statusExclusion - 14, 0, 100);
          c.institutionalAccess = clamp(c.institutionalAccess + 12, 0, 100);
        }
      }
      for (const f of state.factions) {
        f.patronageBias = clamp(f.patronageBias - 12, 5, 100);
      }
    } else if (optionId === 'vare-public-works-compact') {
      for (const d of [state.districts.southwark, state.districts.moyamensing, state.districts.passyunk]) {
        d.jobs += 285;
      }
      for (const f of state.factions) {
        f.patronageBias = clamp(f.patronageBias + 18, 5, 100);
        f.institutionalInertia = clamp(f.institutionalInertia + 12, 10, 100);
      }
    } else {
      for (const f of state.factions) {
        f.patronageBias = clamp(f.patronageBias - 10, 5, 100);
      }
    }
  } else if (inflectionId === 'textile-strikes-1910') {
    for (const d of [
      state.districts.kensington,
      state.districts.frankford,
      state.districts.manayunk,
    ]) {
      if (optionId === 'arbitration-union-halls') {
        d.anomie = clamp(d.anomie - 14, 0, 100);
        d.solidarity = clamp(d.solidarity + 12, 0, 100);
        for (const c of d.cohorts) {
          if (c.socialClass === 'wage-laborer') {
            c.wages = clamp(c.wages + 10, 0, 100);
          }
        }
      } else {
        d.policingMode = 'disciplinary';
        d.targetPolicingMode = 'disciplinary';
        d.anomie = clamp(d.anomie + 10, 0, 100);
        for (const f of state.factions) {
          f.institutionalInertia = clamp(f.institutionalInertia + 8, 10, 100);
        }
      }
    }
  } else if (inflectionId === 'influenza-1918') {
    for (const d of Object.values(state.districts)) {
      if (optionId === 'cancel-parade-biopolitical-clinics') {
        d.policingMode = 'biopolitical';
        d.targetPolicingMode = 'biopolitical';
        d.housingQuality = clamp(d.housingQuality + 8, 0, 100);
        d.solidarity = clamp(d.solidarity + 6, 0, 100);
      } else {
        d.anomie = clamp(d.anomie + 12, 0, 100);
        d.housingQuality = clamp(d.housingQuality - 10, 0, 100);
      }
    }
    if (optionId !== 'cancel-parade-biopolitical-clinics') {
      state.stewardLegitimacy = clamp(state.stewardLegitimacy - 14, 0, 100);
    }
  }
}

export function createEra2Districts(): Record<DistrictId, District> {
  const raw: Record<DistrictId, District> = {
    manayunk: buildDistrict('manayunk', {
      name: 'Manayunk',
      historicalNote:
        'Mill-race valley packed with woollen and cotton textile plants; Polish, Irish, and English mill workers climbing steep Canal Street rows.',
      settled: true,
      jurisdiction: 'city',
      jobs: 420,
      marSpecialization: 78,
      jacobsDiversity: 36,
      housingCapacity: 460,
      housingQuality: 54,
      landRent: 34,
      anomie: 22,
      solidarity: 62,
      plausibilityStructure: 64,
      publicSphere: 48,
      policingMode: 'sovereign',
      targetPolicingMode: 'sovereign',
      segregationIndex: 36,
      cohorts: [
        makeCohort({
          id: 'era2-manayunk-polish',
          districtId: 'manayunk',
          label: 'Polish & Irish Textile Hands',
          origin: 'Polish & Irish',
          religionWorldview: 'Roman Catholic',
          socialClass: 'wage-laborer',
          population: 290,
          culturalVector: { economicEthos: 2, civicOrder: 2, confessionalOpenness: 1, communalTies: 3 },
          wages: 50,
          rentBurden: 38,
          statusExclusion: 28,
          institutionalAccess: 52,
          politicalAlignment: 'contractor-machine',
        }),
        makeCohort({
          id: 'era2-manayunk-owners',
          districtId: 'manayunk',
          label: 'Mill Proprietors & Foremen',
          origin: 'English & Welsh',
          religionWorldview: 'Protestant',
          socialClass: 'artisan-yeoman',
          population: 120,
          culturalVector: { economicEthos: 3, civicOrder: 2, confessionalOpenness: 2, communalTies: 2 },
          wages: 74,
          rentBurden: 22,
          statusExclusion: 8,
          institutionalAccess: 78,
          politicalAlignment: 'industrial-manufacturers',
        }),
      ],
      institutions: [
        {
          id: 'inst-era2-manayunk-parish',
          districtId: 'manayunk',
          name: 'Canal St. Parish & Mill Union Hall',
          kind: 'church',
          strength: 72,
          inclusivity: 52,
          upkeep: 4,
          sourceIds: ['warner-private-city-1968'],
        },
      ],
    }),
    germantown: buildDistrict('germantown', {
      name: 'Germantown',
      historicalNote:
        'Streetcar commuter beltway of Chestnut Hill villas, historic German Pietist homesteads, and Black & Italian mill pockets along Chelten Avenue.',
      settled: true,
      jurisdiction: 'city',
      jobs: 360,
      marSpecialization: 42,
      jacobsDiversity: 58,
      housingCapacity: 480,
      housingQuality: 74,
      landRent: 46,
      anomie: 14,
      solidarity: 66,
      plausibilityStructure: 72,
      publicSphere: 64,
      policingMode: 'sovereign',
      targetPolicingMode: 'sovereign',
      segregationIndex: 32,
      cohorts: [
        makeCohort({
          id: 'era2-germantown-commuters',
          districtId: 'germantown',
          label: 'Main Line & Chestnut Hill Professionals',
          origin: 'English & German',
          religionWorldview: 'Mainline Protestant / Quaker',
          socialClass: 'proprietor-merchant',
          population: 220,
          culturalVector: { economicEthos: 3, civicOrder: 2, confessionalOpenness: 2, communalTies: 2 },
          wages: 84,
          rentBurden: 26,
          statusExclusion: 6,
          institutionalAccess: 86,
          politicalAlignment: 'civic-reformers',
        }),
        makeCohort({
          id: 'era2-germantown-knitter',
          districtId: 'germantown',
          label: 'Knitters & Black Household Workers',
          origin: 'Italian & African American',
          religionWorldview: 'Catholic / A.M.E. / Baptist',
          socialClass: 'wage-laborer',
          population: 190,
          culturalVector: { economicEthos: 2, civicOrder: 2, confessionalOpenness: 2, communalTies: 3 },
          wages: 50,
          rentBurden: 42,
          statusExclusion: 30,
          institutionalAccess: 52,
          politicalAlignment: 'seventh-ward-mutual-aid',
        }),
      ],
      institutions: [
        {
          id: 'inst-era2-germantown-academy',
          districtId: 'germantown',
          name: 'Germantown Mechanics’ Reading Room',
          kind: 'press',
          strength: 70,
          inclusivity: 68,
          upkeep: 4,
          sourceIds: ['simmel-metropolis'],
        },
      ],
    }),
    frankford: buildDistrict('frankford', {
      name: 'Frankford',
      historicalNote:
        'Northeast manufacturing hub anchored by Frankford Arsenal, chemical works, and growing trolley suburbs.',
      settled: true,
      jurisdiction: 'city',
      jobs: 400,
      marSpecialization: 64,
      jacobsDiversity: 50,
      housingCapacity: 460,
      housingQuality: 60,
      landRent: 34,
      anomie: 18,
      solidarity: 60,
      plausibilityStructure: 64,
      publicSphere: 56,
      policingMode: 'sovereign',
      targetPolicingMode: 'sovereign',
      segregationIndex: 30,
      cohorts: [
        makeCohort({
          id: 'era2-frankford-arsenal',
          districtId: 'frankford',
          label: 'Arsenal Machinists & Carpet Weavers',
          origin: 'English, German & Polish',
          religionWorldview: 'Mixed Protestant / Catholic',
          socialClass: 'artisan-yeoman',
          population: 340,
          culturalVector: { economicEthos: 2, civicOrder: 2, confessionalOpenness: 2, communalTies: 2 },
          wages: 60,
          rentBurden: 32,
          statusExclusion: 18,
          institutionalAccess: 64,
          politicalAlignment: 'craft-trade-unions',
        }),
      ],
      institutions: [
        {
          id: 'inst-era2-frankford-hall',
          districtId: 'frankford',
          name: 'Frankford Loom Guild Hall',
          kind: 'guild',
          strength: 66,
          inclusivity: 54,
          upkeep: 4,
          sourceIds: ['tilly-inequality'],
        },
      ],
    }),
    kensington: buildDistrict('kensington', {
      name: 'Kensington (Workshop District)',
      historicalNote:
        'Heart of Philadelphia’s "Workshop of the World": carpet mills, Cramp Shipyards along Port Richmond, and proud yet exclusionary craft unions.',
      settled: true,
      jurisdiction: 'city',
      jobs: 680,
      marSpecialization: 82,
      jacobsDiversity: 48,
      housingCapacity: 640,
      housingQuality: 50,
      landRent: 46,
      anomie: 30,
      solidarity: 64,
      plausibilityStructure: 60,
      publicSphere: 52,
      policingMode: 'sovereign',
      targetPolicingMode: 'sovereign',
      segregationIndex: 42,
      cohorts: [
        makeCohort({
          id: 'era2-kensington-weavers',
          districtId: 'kensington',
          label: 'Kensington Textile & Shipyard Hands',
          origin: 'Irish, English & Scottish',
          religionWorldview: 'Catholic / Presbyterian',
          socialClass: 'wage-laborer',
          population: 440,
          culturalVector: { economicEthos: 2, civicOrder: 2, confessionalOpenness: 1, communalTies: 3 },
          wages: 56,
          rentBurden: 44,
          statusExclusion: 22,
          institutionalAccess: 60,
          politicalAlignment: 'craft-trade-unions',
        }),
        makeCohort({
          id: 'era2-kensington-polish',
          districtId: 'kensington',
          label: 'Port Richmond & Polish Foundry Laborers',
          origin: 'Polish & Lithuanian',
          religionWorldview: 'Roman Catholic',
          socialClass: 'wage-laborer',
          population: 220,
          culturalVector: { economicEthos: 2, civicOrder: 2, confessionalOpenness: 1, communalTies: 3 },
          wages: 44,
          rentBurden: 48,
          statusExclusion: 38,
          institutionalAccess: 42,
          politicalAlignment: 'contractor-machine',
        }),
      ],
      institutions: [
        {
          id: 'inst-era2-kensington-unions',
          districtId: 'kensington',
          name: 'Kensington Carpet Weavers’ Assembly',
          kind: 'guild',
          strength: 74,
          inclusivity: 38,
          upkeep: 4,
          sourceIds: ['dubois-philly-negro', 'tilly-inequality'],
        },
      ],
    }),
    'spring-garden': buildDistrict('spring-garden', {
      name: 'Spring Garden',
      historicalNote:
        'Anchored by massive Baldwin Locomotive Works at Broad Street alongside German brewers and growing Black neighborhood clusters.',
      settled: true,
      jurisdiction: 'city',
      jobs: 640,
      marSpecialization: 62,
      jacobsDiversity: 64,
      housingCapacity: 580,
      housingQuality: 58,
      landRent: 56,
      anomie: 26,
      solidarity: 56,
      plausibilityStructure: 60,
      publicSphere: 58,
      policingMode: 'sovereign',
      targetPolicingMode: 'sovereign',
      segregationIndex: 38,
      cohorts: [
        makeCohort({
          id: 'era2-sg-machinists',
          districtId: 'spring-garden',
          label: 'Baldwin Locomotive Machinists',
          origin: 'German & Native-Born',
          religionWorldview: 'Lutheran / Protestant',
          socialClass: 'artisan-yeoman',
          population: 380,
          culturalVector: { economicEthos: 3, civicOrder: 2, confessionalOpenness: 2, communalTies: 2 },
          wages: 68,
          rentBurden: 42,
          statusExclusion: 14,
          institutionalAccess: 70,
          politicalAlignment: 'industrial-manufacturers',
        }),
        makeCohort({
          id: 'era2-sg-newcomers',
          districtId: 'spring-garden',
          label: 'Service & Metal-Shop Laborers',
          origin: 'African American & Jewish',
          religionWorldview: 'Baptist / Jewish',
          socialClass: 'wage-laborer',
          population: 210,
          culturalVector: { economicEthos: 2, civicOrder: 2, confessionalOpenness: 2, communalTies: 3 },
          wages: 44,
          rentBurden: 56,
          statusExclusion: 42,
          institutionalAccess: 44,
          politicalAlignment: 'seventh-ward-mutual-aid',
        }),
      ],
      institutions: [
        {
          id: 'inst-era2-spring-institute',
          districtId: 'spring-garden',
          name: 'Spring Garden Mechanics Institute',
          kind: 'school',
          strength: 72,
          inclusivity: 64,
          upkeep: 4,
          sourceIds: ['warner-private-city-1968'],
        },
      ],
    }),
    'northern-liberties': buildDistrict('northern-liberties', {
      name: 'Northern Liberties',
      historicalNote:
        'Dense older industrial wards absorbing Jewish, Slavic, and German workshops around Callowhill and Girard Avenues.',
      settled: true,
      jurisdiction: 'city',
      jobs: 480,
      marSpecialization: 54,
      jacobsDiversity: 70,
      housingCapacity: 470,
      housingQuality: 48,
      landRent: 56,
      anomie: 32,
      solidarity: 54,
      plausibilityStructure: 52,
      publicSphere: 54,
      policingMode: 'sovereign',
      targetPolicingMode: 'sovereign',
      segregationIndex: 42,
      cohorts: [
        makeCohort({
          id: 'era2-nl-garment',
          districtId: 'northern-liberties',
          label: 'Garment Tailors & Small-Shop Hands',
          origin: 'Eastern European Jewish & German',
          religionWorldview: 'Jewish / Lutheran',
          socialClass: 'wage-laborer',
          population: 440,
          culturalVector: { economicEthos: 2, civicOrder: 2, confessionalOpenness: 2, communalTies: 3 },
          wages: 46,
          rentBurden: 54,
          statusExclusion: 34,
          institutionalAccess: 48,
          politicalAlignment: 'craft-trade-unions',
        }),
      ],
      institutions: [
        {
          id: 'inst-era2-nl-arbeiter',
          districtId: 'northern-liberties',
          name: 'Callowhill Workmen’s Reading Society',
          kind: 'mutual-aid',
          strength: 64,
          inclusivity: 66,
          upkeep: 4,
          sourceIds: ['burgess-city'],
        },
      ],
    }),
    'center-square': buildDistrict('center-square', {
      name: 'Center Square & Seventh Ward',
      historicalNote:
        'Commercial City Hall hub bordering the historic Seventh Ward (Spruce to South, 7th to Schuylkill) surveyed door-to-door by W.E.B. Du Bois in 1896–1897.',
      settled: true,
      jurisdiction: 'city',
      jobs: 720,
      marSpecialization: 48,
      jacobsDiversity: 76,
      housingCapacity: 610,
      housingQuality: 54,
      landRent: 72,
      anomie: 28,
      solidarity: 66,
      plausibilityStructure: 64,
      publicSphere: 64,
      policingMode: 'sovereign',
      targetPolicingMode: 'sovereign',
      segregationIndex: 46,
      cohorts: [
        makeCohort({
          id: 'era2-cs-seventh-ward',
          districtId: 'center-square',
          label: 'Seventh Ward Black Households & Artisans',
          origin: 'African American',
          religionWorldview: 'A.M.E. / Episcopal / Baptist',
          socialClass: 'wage-laborer',
          population: 340,
          culturalVector: { economicEthos: 2, civicOrder: 2, confessionalOpenness: 2, communalTies: 3 },
          wages: 46,
          rentBurden: 64,
          statusExclusion: 52,
          institutionalAccess: 50,
          politicalAlignment: 'seventh-ward-mutual-aid',
        }),
        makeCohort({
          id: 'era2-cs-commercial',
          districtId: 'center-square',
          label: 'Broad St. Clerks & Rittenhouse Merchants',
          origin: 'English & Native-Born',
          religionWorldview: 'Protestant / Reform Civic',
          socialClass: 'proprietor-merchant',
          population: 250,
          culturalVector: { economicEthos: 3, civicOrder: 3, confessionalOpenness: 2, communalTies: 2 },
          wages: 84,
          rentBurden: 38,
          statusExclusion: 8,
          institutionalAccess: 86,
          politicalAlignment: 'civic-reformers',
        }),
      ],
      institutions: [
        {
          id: 'inst-era2-mother-bethel',
          districtId: 'center-square',
          name: 'Mother Bethel & Seventh Ward Beneficial League',
          kind: 'mutual-aid',
          strength: 78,
          inclusivity: 76,
          upkeep: 4,
          sourceIds: ['dubois-philly-negro', 'dubois-study-1898'],
        },
        {
          id: 'inst-era2-icy',
          districtId: 'center-square',
          name: 'Institute for Colored Youth (ICY)',
          kind: 'school',
          strength: 76,
          inclusivity: 82,
          upkeep: 5,
          sourceIds: ['catto-streetcars-1867-1871', 'dubois-philly-negro'],
        },
      ],
    }),
    'old-city': buildDistrict('old-city', {
      name: 'Old City (Merchant Core)',
      historicalNote:
        'Historic wholesale, printing, and waterfront countinghouse district around Independence Hall and Dock Street produce markets.',
      settled: true,
      jurisdiction: 'city',
      jobs: 760,
      marSpecialization: 62,
      jacobsDiversity: 72,
      housingCapacity: 520,
      housingQuality: 58,
      landRent: 76,
      anomie: 24,
      solidarity: 58,
      plausibilityStructure: 66,
      publicSphere: 68,
      policingMode: 'sovereign',
      targetPolicingMode: 'sovereign',
      segregationIndex: 38,
      cohorts: [
        makeCohort({
          id: 'era2-oldcity-merchants',
          districtId: 'old-city',
          label: 'Banking Houses, Printers & Brokers',
          origin: 'English & Quaker Heritage',
          religionWorldview: 'Episcopal / Quaker',
          socialClass: 'proprietor-merchant',
          population: 260,
          culturalVector: { economicEthos: 3, civicOrder: 3, confessionalOpenness: 2, communalTies: 2 },
          wages: 88,
          rentBurden: 28,
          statusExclusion: 6,
          institutionalAccess: 88,
          politicalAlignment: 'industrial-manufacturers',
        }),
        makeCohort({
          id: 'era2-oldcity-porters',
          districtId: 'old-city',
          label: 'Dockside Porters & Garment Hands',
          origin: 'Irish, Jewish & African American',
          religionWorldview: 'Pluralist',
          socialClass: 'wage-laborer',
          population: 260,
          culturalVector: { economicEthos: 2, civicOrder: 1, confessionalOpenness: 2, communalTies: 2 },
          wages: 48,
          rentBurden: 64,
          statusExclusion: 38,
          institutionalAccess: 46,
          politicalAlignment: 'contractor-machine',
        }),
      ],
      institutions: [
        {
          id: 'inst-era2-board-trade',
          districtId: 'old-city',
          name: 'Philadelphia Board of Trade & Exchange',
          kind: 'guild',
          strength: 76,
          inclusivity: 42,
          upkeep: 4,
          sourceIds: ['warner-private-city-1968'],
        },
      ],
    }),
    southwark: buildDistrict('southwark', {
      name: 'Southwark',
      historicalNote:
        'Bustling Southern & Eastern European immigrant gateway along Italian Market and Delaware piers—stronghold of the Vare brothers’ machine.',
      settled: true,
      jurisdiction: 'city',
      jobs: 540,
      marSpecialization: 52,
      jacobsDiversity: 62,
      housingCapacity: 520,
      housingQuality: 44,
      landRent: 54,
      anomie: 34,
      solidarity: 60,
      plausibilityStructure: 56,
      publicSphere: 50,
      policingMode: 'disciplinary',
      targetPolicingMode: 'disciplinary',
      segregationIndex: 48,
      cohorts: [
        makeCohort({
          id: 'era2-southwark-immigrants',
          districtId: 'southwark',
          label: 'Italian, Jewish & Dock Labor Families',
          origin: 'Italian & Russian Jewish',
          religionWorldview: 'Catholic / Jewish',
          socialClass: 'wage-laborer',
          population: 430,
          culturalVector: { economicEthos: 2, civicOrder: 2, confessionalOpenness: 1, communalTies: 3 },
          wages: 44,
          rentBurden: 54,
          statusExclusion: 40,
          institutionalAccess: 48,
          politicalAlignment: 'contractor-machine',
        }),
        makeCohort({
          id: 'era2-southwark-black',
          districtId: 'southwark',
          label: 'South St. Mariners & Domestic Workers',
          origin: 'African American',
          religionWorldview: 'A.M.E. / Baptist',
          socialClass: 'precarious-poor',
          population: 140,
          culturalVector: { economicEthos: 2, civicOrder: 2, confessionalOpenness: 2, communalTies: 3 },
          wages: 38,
          rentBurden: 58,
          statusExclusion: 58,
          institutionalAccess: 36,
          politicalAlignment: 'seventh-ward-mutual-aid',
        }),
      ],
      institutions: [
        {
          id: 'inst-era2-vare-club',
          districtId: 'southwark',
          name: 'First Ward Vare Contractor Club',
          kind: 'ward-club',
          strength: 76,
          inclusivity: 40,
          upkeep: 4,
          sourceIds: ['warner-private-city-1968'],
        },
      ],
    }),
    moyamensing: buildDistrict('moyamensing', {
      name: 'Moyamensing',
      historicalNote:
        'Low-lying South Philadelphia rows housing dense Black, Irish, and Italian laborers; acute tenement crowding and intense ward politics.',
      settled: true,
      jurisdiction: 'city',
      jobs: 360,
      marSpecialization: 46,
      jacobsDiversity: 50,
      housingCapacity: 410,
      housingQuality: 42,
      landRent: 48,
      anomie: 36,
      solidarity: 58,
      plausibilityStructure: 52,
      publicSphere: 46,
      policingMode: 'disciplinary',
      targetPolicingMode: 'disciplinary',
      segregationIndex: 52,
      cohorts: [
        makeCohort({
          id: 'era2-moya-workers',
          districtId: 'moyamensing',
          label: 'Street Pavers, Haulers & Seamstresses',
          origin: 'Irish, Italian & African American',
          religionWorldview: 'Catholic / A.M.E.',
          socialClass: 'precarious-poor',
          population: 390,
          culturalVector: { economicEthos: 2, civicOrder: 2, confessionalOpenness: 1, communalTies: 3 },
          wages: 40,
          rentBurden: 54,
          statusExclusion: 48,
          institutionalAccess: 42,
          politicalAlignment: 'contractor-machine',
        }),
      ],
      institutions: [
        {
          id: 'inst-era2-octavia-hill',
          districtId: 'moyamensing',
          name: 'St. Mary St. Tenement Reform Association',
          kind: 'public-health',
          strength: 58,
          inclusivity: 70,
          upkeep: 4,
          sourceIds: ['dubois-philly-negro'],
        },
      ],
    }),
    passyunk: buildDistrict('passyunk', {
      name: 'Passyunk (Southward Expansion)',
      historicalNote:
        'Rapidly filling rowhouse pastures below Snyder Avenue, mixed brick kilns, Girard Estate tracts, and South Broad transit extension.',
      settled: true,
      jurisdiction: 'city',
      jobs: 310,
      marSpecialization: 46,
      jacobsDiversity: 48,
      housingCapacity: 420,
      housingQuality: 58,
      landRent: 32,
      anomie: 20,
      solidarity: 60,
      plausibilityStructure: 58,
      publicSphere: 50,
      policingMode: 'sovereign',
      targetPolicingMode: 'sovereign',
      segregationIndex: 34,
      cohorts: [
        makeCohort({
          id: 'era2-passyunk-families',
          districtId: 'passyunk',
          label: 'South Philly Bricklayers & Rowhouse Owners',
          origin: 'Italian & Irish',
          religionWorldview: 'Roman Catholic',
          socialClass: 'artisan-yeoman',
          population: 310,
          culturalVector: { economicEthos: 2, civicOrder: 2, confessionalOpenness: 1, communalTies: 3 },
          wages: 54,
          rentBurden: 34,
          statusExclusion: 22,
          institutionalAccess: 58,
          politicalAlignment: 'contractor-machine',
        }),
      ],
      institutions: [],
    }),
    'west-philly': buildDistrict('west-philly', {
      name: 'West Philadelphia',
      historicalNote:
        'Linked across the Schuylkill by horsecar and Market St. El lines; burgeoning Penn campus, streetcar suburbs, and Mantua brick rows.',
      settled: true,
      jurisdiction: 'city',
      jobs: 420,
      marSpecialization: 38,
      jacobsDiversity: 68,
      housingCapacity: 520,
      housingQuality: 70,
      landRent: 46,
      anomie: 16,
      solidarity: 62,
      plausibilityStructure: 66,
      publicSphere: 64,
      policingMode: 'sovereign',
      targetPolicingMode: 'sovereign',
      segregationIndex: 34,
      cohorts: [
        makeCohort({
          id: 'era2-wp-clerks',
          districtId: 'west-philly',
          label: 'Streetcar Clerks & University Staff',
          origin: 'English, Irish & African American',
          religionWorldview: 'Pluralist',
          socialClass: 'artisan-yeoman',
          population: 380,
          culturalVector: { economicEthos: 3, civicOrder: 2, confessionalOpenness: 2, communalTies: 2 },
          wages: 66,
          rentBurden: 38,
          statusExclusion: 16,
          institutionalAccess: 70,
          politicalAlignment: 'civic-reformers',
        }),
      ],
      institutions: [
        {
          id: 'inst-era2-wp-college',
          districtId: 'west-philly',
          name: 'West Philadelphia College Settlement House',
          kind: 'school',
          strength: 66,
          inclusivity: 72,
          upkeep: 4,
          sourceIds: ['dubois-philly-negro'],
        },
      ],
    }),
  };

  return finalizeDistricts(raw, openingScale('era2'));
}

export function createEra2Corridors(): TransitCorridor[] {
  return [
    {
      id: 'era2-cor-market-horsecar',
      name: 'Market St. Traction Streetcar',
      from: 'old-city',
      to: 'center-square',
      kind: 'streetcar',
      capacity: 75,
      built: true,
      buildCost: 20,
      unlockYear: 1854,
    },
    {
      id: 'era2-cor-west-el',
      name: 'Market St. Elevated Railway',
      from: 'center-square',
      to: 'west-philly',
      kind: 'subway-el',
      capacity: 85,
      built: false,
      buildCost: 34,
      unlockYear: 1858,
    },
    {
      id: 'era2-cor-front-el',
      name: 'Frankford–Kensington Traction El',
      from: 'old-city',
      to: 'kensington',
      kind: 'subway-el',
      capacity: 80,
      built: true,
      buildCost: 26,
      unlockYear: 1854,
    },
    {
      id: 'era2-cor-frankford-trolley',
      name: 'Frankford Ave. Trolley Extension',
      from: 'kensington',
      to: 'frankford',
      kind: 'streetcar',
      capacity: 70,
      built: false,
      buildCost: 28,
      unlockYear: 1872,
    },
    {
      id: 'era2-cor-broad-north',
      name: 'North Broad & Spring Garden Line',
      from: 'center-square',
      to: 'spring-garden',
      kind: 'streetcar',
      capacity: 72,
      built: true,
      buildCost: 22,
      unlockYear: 1854,
    },
    {
      id: 'era2-cor-germantown-rail',
      name: 'Reading Commuter Steam Line',
      from: 'spring-garden',
      to: 'germantown',
      kind: 'regional-rail',
      capacity: 76,
      built: true,
      buildCost: 24,
      unlockYear: 1854,
    },
    {
      id: 'era2-cor-manayunk-rail',
      name: 'Schuylkill Valley Mill Rail',
      from: 'spring-garden',
      to: 'manayunk',
      kind: 'regional-rail',
      capacity: 68,
      built: false,
      buildCost: 30,
      unlockYear: 1864,
    },
    {
      id: 'era2-cor-lombard-streetcar',
      name: '9th & Lombard Crosstown Car',
      from: 'center-square',
      to: 'southwark',
      kind: 'streetcar',
      capacity: 65,
      built: true,
      buildCost: 20,
      unlockYear: 1854,
    },
    {
      id: 'era2-cor-southbroad-moya',
      name: 'South Broad Streetcar Line',
      from: 'center-square',
      to: 'moyamensing',
      kind: 'streetcar',
      capacity: 70,
      built: false,
      buildCost: 26,
      unlockYear: 1868,
    },
    {
      id: 'era2-cor-passyunk-trolley',
      name: 'Passyunk Navy Yard Trolley',
      from: 'moyamensing',
      to: 'passyunk',
      kind: 'streetcar',
      capacity: 60,
      built: false,
      buildCost: 26,
      unlockYear: 1882,
    },
    {
      id: 'era2-cor-nl-callowhill',
      name: 'Girard Ave. Industrial Trolley',
      from: 'northern-liberties',
      to: 'spring-garden',
      kind: 'streetcar',
      capacity: 65,
      built: true,
      buildCost: 20,
      unlockYear: 1854,
    },
  ];
}

export function createEra2Factions(): Faction[] {
  return [
    {
      id: 'contractor-machine',
      name: 'Vare Contractor & Ward Machine',
      orientation: 'Public-Works Patronage, Paving Contracts & Ward Loyalties',
      power: 32,
      legitimacy: 64,
      patronageBias: 72,
      institutionalInertia: 62,
      favoredMode: 'sovereign',
    },
    {
      id: 'industrial-manufacturers',
      name: 'Baldwin & Textile Manufacturers’ League',
      orientation: 'Protective Tariffs, Private Enterprise & Traction Charters',
      power: 28,
      legitimacy: 66,
      patronageBias: 42,
      institutionalInertia: 54,
      favoredMode: 'sovereign',
    },
    {
      id: 'craft-trade-unions',
      name: 'Kensington Craft & Loom Unions',
      orientation: 'Eight-Hour Wages, Shop Security & Apprentice Closure',
      power: 18,
      legitimacy: 62,
      patronageBias: 36,
      institutionalInertia: 46,
      favoredMode: 'sovereign',
    },
    {
      id: 'seventh-ward-mutual-aid',
      name: 'Seventh Ward Churches & Equal Rights League',
      orientation: 'Civil Rights Law, Mutual-Aid Societies & Anti-Closure',
      power: 12,
      legitimacy: 68,
      patronageBias: 16,
      institutionalInertia: 28,
      favoredMode: 'biopolitical',
    },
    {
      id: 'civic-reformers',
      name: 'Municipal League & Housing Reformers',
      orientation: 'Bullitt Charter Reform, Merit Civil Service & Tenement Inspection',
      power: 10,
      legitimacy: 60,
      patronageBias: 14,
      institutionalInertia: 34,
      favoredMode: 'biopolitical',
    },
  ];
}
