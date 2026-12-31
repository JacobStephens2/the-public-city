import { collapseThreshold, openUrgentPetitions, resultPayoff, settlePetition, urgentPetition } from './petitions';
import { formatSignedCurrency, getEraDef } from './eras';
import { computeCityPortrait, computeCohortFlourishing } from './flourishing';
import { runIncidents } from './incidents';
import { ensureCivics, votingWeight } from './laws/civics';
import { lawBudget } from './laws/forces';
import { carryLaws, lawTurn } from './laws/turn';
import { clamp, nextRandom, pickFor, rollFor, round1 } from './rng';
import type {
  AutonomousCivicEvent,
  CivicInstitution,
  CivicInstitutionKind,
  Cohort,
  CulturalVector,
  District,
  DistrictId,
  EraId,
  GameState,
  HistoricalCurrent,
  StewardAction,
  StreetVoice,
  TransitCorridor,
  TurnMigrationFlow,
} from './types';

function cloneDistricts(
  districts: Record<DistrictId, District>,
): Record<DistrictId, District> {
  const copy = {} as Record<DistrictId, District>;
  for (const [id, d] of Object.entries(districts) as [DistrictId, District][]) {
    copy[id] = {
      ...d,
      labelPos: { ...d.labelPos },
      cohorts: d.cohorts.map((c) => ({
        ...c,
        culturalVector: { ...c.culturalVector },
        flourishing: { ...c.flourishing },
      })),
      institutions: d.institutions.map((i) => ({
        ...i,
        sourceIds: [...i.sourceIds],
      })),
    };
  }
  return copy;
}

function getActiveCurrentsForYear(
  year: number,
  eraId: EraId = 'era1',
): HistoricalCurrent[] {
  return getEraDef(eraId).historicalCurrents.filter(
    (c) => year >= c.startYear && year <= c.endYear,
  );
}

function getConnectedDistricts(
  districtId: DistrictId,
  corridors: TransitCorridor[],
): DistrictId[] {
  const neighbors: DistrictId[] = [];
  for (const c of corridors) {
    if (!c.built) continue;
    if (c.from === districtId) neighbors.push(c.to);
    if (c.to === districtId) neighbors.push(c.from);
  }
  return neighbors;
}

function defaultInstitutionMeta(kind: CivicInstitutionKind): {
  title: string;
  cost: number;
  upkeep: number;
  inclusivity: number;
  sourceIds: string[];
} {
  switch (kind) {
    case 'mutual-aid':
      return {
        title: 'Mutual-Aid & Beneficial Society',
        cost: 24,
        upkeep: 4,
        inclusivity: 78,
        sourceIds: ['dubois-philly-negro', 'durkheim-division'],
      };
    case 'school':
      return {
        title: 'Public & Civic School',
        cost: 28,
        upkeep: 5,
        inclusivity: 76,
        sourceIds: ['sen-nussbaum-vanderweele', 'simmel-metropolis'],
      };
    case 'public-health':
      return {
        title: 'Sanitation & Dispensary Board',
        cost: 30,
        upkeep: 5,
        inclusivity: 80,
        sourceIds: ['foucault-biopolitics', 'yellow-fever-1793'],
      };
    case 'press':
      return {
        title: 'Neighborhood Broadside & Reading Room',
        cost: 22,
        upkeep: 4,
        inclusivity: 72,
        sourceIds: ['berger-luckmann', 'simmel-metropolis'],
      };
    case 'guild':
      return {
        title: 'Artisans & Mechanics Hall',
        cost: 26,
        upkeep: 4,
        inclusivity: 46,
        sourceIds: ['weber-city', 'tilly-inequality'],
      };
    case 'ward-club':
      return {
        title: 'Ward Political Club',
        cost: 18,
        upkeep: 3,
        inclusivity: 38,
        sourceIds: ['weber-city', 'victoria3-frostpunk-hegemony'],
      };
    case 'church':
      return {
        title: 'Parish Congregation & Fellowship',
        cost: 22,
        upkeep: 3,
        inclusivity: 64,
        sourceIds: ['dubois-philly-negro', 'berger-luckmann'],
      };
    case 'meetinghouse':
      return {
        title: 'Civic Meetinghouse',
        cost: 25,
        upkeep: 4,
        inclusivity: 74,
        sourceIds: ['penn-holme-1683', 'berger-luckmann'],
      };
  }
}

function generateDeterministicVoicesForDistrict(
  district: District,
  year: number,
): StreetVoice[] {
  const voices: StreetVoice[] = [];
  const totalPop = district.cohorts.reduce((s, c) => s + c.population, 0);
  const topCohorts = [...district.cohorts].sort(
    (a, b) => b.population - a.population,
  );

  const usedTags = new Set<string>();
  for (const cohort of topCohorts.slice(0, 2)) {
    let quote = `${cohort.label} in ${district.name} steady their households around local trade and meeting halls (${year}).`;
    let triggerTag = 'steady-order';

    if (district.anomie >= 42 && !usedTags.has('anomie-strain')) {
      quote = `"Everything shifted too fast in ${district.name}—old rules no longer bind the street, and no hall speaks for newcomers."`;
      triggerTag = 'anomie-strain';
    } else if (cohort.rentBurden >= 55 && !usedTags.has('rent-pressure')) {
      quote = `"Rents in ${district.name} climb faster than a week's wages; working families are looking down the corridor for cheaper roofs."`;
      triggerTag = 'rent-pressure';
    } else if (cohort.statusExclusion >= 45 && !usedTags.has('status-closure')) {
      quote = `"The guilds and ward offices bar our sons at the door, so our own beneficial society must carry the weight."`;
      triggerTag = 'status-closure';
    } else if (
      district.policingMode === 'disciplinary' &&
      cohort.socialClass !== 'proprietor-merchant' &&
      !usedTags.has('disciplinary-watch')
    ) {
      quote = `"Constables patrol the alleys like an occupying watch—order is kept, yet trust in City Hall thins."`;
      triggerTag = 'disciplinary-watch';
    } else if (
      district.solidarity >= 65 &&
      district.publicSphere >= 58 &&
      !usedTags.has('crosscutting-solidarity')
    ) {
      quote = `"Between the meetinghouse, school, and ferry, neighbors from different parishes actually know one another by name."`;
      triggerTag = 'crosscutting-solidarity';
    } else if (totalPop > district.housingCapacity * 1.05) {
      quote = `"Every cellar and garret in ${district.name} is packed two families deep."`;
      triggerTag = 'overcrowding';
    }
    usedTags.add(triggerTag);

    voices.push({
      id: `voice-${district.id}-${cohort.id}-${year}`,
      districtId: district.id,
      cohortId: cohort.id,
      cohortLabel: cohort.label,
      quote,
      source: 'sim',
      triggerTag,
    });
  }
  return voices;
}

function recalculateAll(
  state: GameState,
): GameState {
  ensureCivics(state);
  const streetVoices = {} as Record<DistrictId, StreetVoice[]>;
  for (const district of Object.values(state.districts)) {
    district.cohorts = district.cohorts.map((c) => ({
      ...c,
      flourishing: computeCohortFlourishing(c, district),
    }));
    streetVoices[district.id] = generateDeterministicVoicesForDistrict(
      district,
      state.year,
    );
  }
  const portrait = computeCityPortrait(
    state.districts,
    state.factions,
    state.stewardLegitimacy,
  );
  return {
    ...state,
    streetVoices,
    portrait,
  };
}

export function createInitialState(
  seed?: number,
  eraId: EraId = 'era1',
): GameState {
  const eraDef = getEraDef(eraId);
  const actualSeed = seed ?? eraDef.defaultSeed;
  const districts = eraDef.createInitialDistricts();
  const corridors = eraDef.createInitialCorridors();
  const factions = eraDef.createInitialFactions();
  const year = eraDef.startYear;
  const activeCurrents = getActiveCurrentsForYear(year, eraDef.id).map(
    (c) => c.id,
  );

  const initial: GameState = {
    seed: actualSeed,
    rngState: actualSeed | 0,
    turn: 0,
    year,
    eraId: eraDef.id,
    era: eraDef.eraNumber,
    eraLabel: eraDef.label,
    currencySymbol: eraDef.currencySymbol,
    eraFlags: {},
    treasury: eraDef.startingTreasury,
    politicalCapital: eraDef.startingPoliticalCapital,
    maxPoliticalCapital: eraDef.maxPoliticalCapital,
    stewardLegitimacy: eraDef.startingLegitimacy,
    consolidated1854: false,
    actionsTakenThisTurn: 0,
    districts,
    corridors,
    factions,
    activeCurrents,
    pendingInflection: null,
    resolvedInflections: [],
    chronicle: [
      {
        turn: 0,
        year,
        headline: eraDef.turnZeroChronicle.headline,
        sociologicalNote: eraDef.turnZeroChronicle.sociologicalNote,
        keyDeltas: [...eraDef.turnZeroChronicle.keyDeltas],
        activeCurrents,
      },
    ],
    lastTurnMigrations: [],
    lastTurnEvents: [],
    streetVoices: {} as Record<DistrictId, StreetVoice[]>,
    portrait: computeCityPortrait(districts, factions, 70),
    failure: null,
    eraComplete: false,
  };

  return recalculateAll(initial);
}

export function applyStewardAction(
  prevState: GameState,
  action: StewardAction,
): GameState {
  if (prevState.failure || prevState.pendingInflection || prevState.eraComplete) {
    return prevState;
  }

  const state: GameState = {
    ...prevState,
    districts: cloneDistricts(prevState.districts),
    corridors: prevState.corridors.map((c) => ({ ...c })),
    factions: prevState.factions.map((f) => ({ ...f })),
    chronicle: [...prevState.chronicle],
  };

  if (action.type === 'found-institution') {
    const meta = defaultInstitutionMeta(action.kind);
    if (state.treasury < meta.cost || state.politicalCapital < 1) {
      return prevState;
    }
    const district = state.districts[action.districtId];
    state.treasury -= meta.cost;
    state.politicalCapital -= 1;
    state.actionsTakenThisTurn += 1;

    const newInst = {
      id: `inst-${action.districtId}-${action.kind}-${state.turn}-${district.institutions.length}`,
      districtId: action.districtId,
      name: action.name ?? `${district.name.split(' ')[0]} ${meta.title}`,
      kind: action.kind,
      strength: 62,
      inclusivity: meta.inclusivity,
      upkeep: meta.upkeep,
      sourceIds: meta.sourceIds,
    };
    district.institutions.push(newInst);
    if (action.kind === 'ward-club') {
      district.solidarity = clamp(district.solidarity + 4, 0, 100);
      district.anomie = clamp(district.anomie - 3, 0, 100);
      district.publicSphere = clamp(district.publicSphere - 2, 0, 100);
      for (const f of state.factions) {
        f.patronageBias = clamp(f.patronageBias + 4, 5, 100);
        f.institutionalInertia = clamp(f.institutionalInertia + 2, 10, 100);
      }
    } else {
      district.solidarity = clamp(district.solidarity + 10, 0, 100);
      district.plausibilityStructure = clamp(
        district.plausibilityStructure + 9,
        0,
        100,
      );
      district.anomie = clamp(district.anomie - 9, 0, 100);
      if (meta.inclusivity >= 65) {
        district.publicSphere = clamp(district.publicSphere + 8, 0, 100);
        for (const c of district.cohorts) {
          c.institutionalAccess = clamp(c.institutionalAccess + 8, 0, 100);
          if (c.statusExclusion > 8) {
            c.statusExclusion = clamp(c.statusExclusion - 4, 0, 100);
          }
        }
      }
    }
  } else if (action.type === 'build-corridor') {
    const corridor = state.corridors.find((c) => c.id === action.corridorId);
    if (
      !corridor ||
      corridor.built ||
      state.year < corridor.unlockYear ||
      state.treasury < corridor.buildCost ||
      state.politicalCapital < 1
    ) {
      return prevState;
    }
    corridor.built = true;
    state.treasury -= corridor.buildCost;
    state.politicalCapital -= 1;
    state.actionsTakenThisTurn += 1;

    for (const id of [corridor.from, corridor.to]) {
      const d = state.districts[id];
      d.settled = true;
      d.jobs = Math.round(d.jobs * 1.12 + 25);
      d.jacobsDiversity = clamp(d.jacobsDiversity + 5, 0, 100);
      d.publicSphere = clamp(d.publicSphere + 4, 0, 100);
    }
  } else if (action.type === 'shift-governance-mode') {
    if (state.politicalCapital < 1) return prevState;
    const district = state.districts[action.districtId];
    if (district.targetPolicingMode === action.mode && district.policingMode === action.mode) {
      return prevState;
    }
    state.politicalCapital -= 1;
    state.actionsTakenThisTurn += 1;
    district.targetPolicingMode = action.mode;

    // Foucault institutional inertia: high average faction inertia delays immediate shift
    const avgInertia =
      state.factions.reduce((s, f) => s + f.institutionalInertia, 0) /
      state.factions.length;
    if (avgInertia < 55 || action.mode === 'disciplinary') {
      district.policingMode = action.mode;
    }
    if (action.mode === 'disciplinary') {
      district.anomie = round1(clamp(district.anomie - 6, 2, 95));
      district.publicSphere = clamp(district.publicSphere - 4, 0, 100);
      for (const c of district.cohorts) {
        if (c.socialClass !== 'proprietor-merchant') {
          c.statusExclusion = clamp(c.statusExclusion + 4, 0, 85);
        }
      }
      for (const f of state.factions) {
        f.institutionalInertia = clamp(f.institutionalInertia + 2, 10, 100);
        if (f.favoredMode === 'disciplinary') {
          f.legitimacy = round1(clamp(f.legitimacy + 3, 0, 100));
        }
      }
    }
  } else if (action.type === 'invest-housing') {
    const cost = 26;
    if (state.treasury < cost || state.politicalCapital < 1) return prevState;
    const district = state.districts[action.districtId];
    state.treasury -= cost;
    state.politicalCapital -= 1;
    state.actionsTakenThisTurn += 1;
    district.housingCapacity += 110;
    district.housingQuality = clamp(district.housingQuality + 12, 0, 100);
    district.landRent = clamp(district.landRent - 4, 10, 100);
  } else if (action.type === 'curb-exclusion') {
    const cost = 18;
    if (state.treasury < cost || state.politicalCapital < 2) return prevState;
    const district = state.districts[action.districtId];
    state.treasury -= cost;
    state.politicalCapital -= 2;
    state.actionsTakenThisTurn += 1;
    for (const c of district.cohorts) {
      c.statusExclusion = clamp(c.statusExclusion - 12, 0, 100);
      c.institutionalAccess = clamp(c.institutionalAccess + 7, 0, 100);
    }
    district.publicSphere = clamp(district.publicSphere + 7, 0, 100);
    // Entrenched closure factions push back slightly
    const closureIds = getEraDef(state.eraId).incumbentClosureFactionIds;
    for (const closureId of closureIds) {
      const incumbentFaction = state.factions.find((f) => f.id === closureId);
      if (incumbentFaction) {
        incumbentFaction.legitimacy = clamp(
          incumbentFaction.legitimacy - 4,
          0,
          100,
        );
      }
    }
  } else if (action.type === 'civil-service-reform') {
    const cost = 30;
    if (state.treasury < cost || state.politicalCapital < 2) return prevState;
    state.treasury -= cost;
    state.politicalCapital -= 2;
    state.actionsTakenThisTurn += 1;
    for (const f of state.factions) {
      f.patronageBias = clamp(f.patronageBias - 10, 5, 100);
      f.institutionalInertia = clamp(f.institutionalInertia - 6, 10, 100);
    }
    state.stewardLegitimacy = clamp(state.stewardLegitimacy + 4, 0, 100);
  }

  return recalculateAll(state);
}

export function resolveInflectionChoice(
  prevState: GameState,
  optionId: string,
): GameState {
  const pending = prevState.pendingInflection;
  if (!pending) return prevState;
  const option = pending.options.find((o) => o.id === optionId);
  if (!option) return prevState;

  const state: GameState = {
    ...prevState,
    districts: cloneDistricts(prevState.districts),
    corridors: prevState.corridors.map((c) => ({ ...c })),
    factions: prevState.factions.map((f) => ({ ...f })),
    resolvedInflections: [...prevState.resolvedInflections, pending.id],
    pendingInflection: null,
    chronicle: [...prevState.chronicle],
  };

  state.treasury += option.treasuryDelta;
  state.politicalCapital = clamp(
    state.politicalCapital + option.politicalCapitalDelta,
    0,
    state.maxPoliticalCapital,
  );

  // Branching sociological consequences per Inflection Point
  if (pending.id === 'walking-purchase-1737') {
    const kens = state.districts.kensington;
    const lenape = kens.cohorts.find((c) => c.id === 'kensington-lenape');
    if (option.id === 'honor-shackamaxon') {
      if (lenape) {
        lenape.statusExclusion = clamp(lenape.statusExclusion - 14, 0, 100);
        lenape.institutionalAccess = clamp(lenape.institutionalAccess + 16, 0, 100);
      }
      kens.solidarity = clamp(kens.solidarity + 12, 0, 100);
      kens.plausibilityStructure = clamp(kens.plausibilityStructure + 10, 0, 100);
      state.stewardLegitimacy = clamp(state.stewardLegitimacy + 5, 0, 100);
    } else if (option.id === 'enforce-purchase') {
      kens.jurisdiction = 'county-independent';
      if (lenape) {
        lenape.population = Math.max(45, Math.round(lenape.population * 0.45));
        lenape.statusExclusion = clamp(lenape.statusExclusion + 28, 0, 100);
      }
      kens.anomie = clamp(kens.anomie + 16, 0, 100);
      kens.plausibilityStructure = clamp(kens.plausibilityStructure - 14, 0, 100);
      state.districts['old-city'].jobs += 60;
    } else {
      kens.segregationIndex = clamp(kens.segregationIndex + 12, 0, 100);
      if (lenape) lenape.statusExclusion = clamp(lenape.statusExclusion + 10, 0, 100);
    }
  } else if (pending.id === 'free-african-society-1788') {
    for (const d of Object.values(state.districts)) {
      for (const c of d.cohorts) {
        if (c.origin.includes('African')) {
          if (option.id === 'charter-mutual-inclusion') {
            c.statusExclusion = clamp(c.statusExclusion - 20, 0, 100);
            c.institutionalAccess = clamp(c.institutionalAccess + 20, 0, 100);
            c.wages = clamp(c.wages + 10, 0, 100);
          } else if (option.id === 'separate-toleration') {
            c.institutionalAccess = clamp(c.institutionalAccess + 10, 0, 100);
          } else {
            c.statusExclusion = clamp(c.statusExclusion + 18, 0, 100);
            c.institutionalAccess = clamp(c.institutionalAccess - 10, 0, 100);
          }
        }
      }
    }
    if (option.id === 'charter-mutual-inclusion') {
      state.districts.southwark.institutions.push({
        id: 'inst-free-african-society',
        districtId: 'southwark',
        name: 'Free African Society & St. Thomas Mutual Aid',
        kind: 'mutual-aid',
        strength: 74,
        inclusivity: 84,
        upkeep: 4,
        sourceIds: ['dubois-philly-negro', 'yellow-fever-1793'],
      });
    }
  } else if (pending.id === 'yellow-fever-1793') {
    if (option.id === 'biopolitical-sanitation-alliance') {
      for (const d of [
        state.districts['old-city'],
        state.districts['center-square'],
        state.districts.southwark,
      ]) {
        d.targetPolicingMode = 'biopolitical';
        d.policingMode = 'biopolitical';
        d.housingQuality = clamp(d.housingQuality + 10, 0, 100);
        d.solidarity = clamp(d.solidarity + 10, 0, 100);
      }
      state.districts['center-square'].institutions.push({
        id: 'inst-center-waterworks',
        districtId: 'center-square',
        name: 'Center Square Public Waterworks & Health Board',
        kind: 'public-health',
        strength: 76,
        inclusivity: 82,
        upkeep: 6,
        sourceIds: ['yellow-fever-1793', 'foucault-biopolitics'],
      });
    } else if (option.id === 'disciplinary-cordon') {
      for (const d of [state.districts['old-city'], state.districts.southwark]) {
        d.policingMode = 'disciplinary';
        d.targetPolicingMode = 'disciplinary';
        d.anomie = clamp(d.anomie + 10, 0, 100);
      }
      for (const f of state.factions) {
        f.institutionalInertia = clamp(f.institutionalInertia + 10, 0, 100);
      }
    } else {
      for (const d of [state.districts['old-city'], state.districts.southwark]) {
        d.anomie = clamp(d.anomie + 18, 0, 100);
        d.housingQuality = clamp(d.housingQuality - 8, 0, 100);
        for (const c of d.cohorts) {
          if (c.socialClass === 'proprietor-merchant') {
            c.population = Math.max(50, Math.round(c.population * 0.78));
          }
        }
      }
      state.districts.germantown.cohorts[0].population += 65;
    }
  } else if (pending.id === 'nativist-crisis-1844') {
    const targets = [
      state.districts.kensington,
      state.districts.southwark,
      state.districts.moyamensing,
    ];
    if (option.id === 'civic-mediation-charter') {
      for (const d of targets) {
        d.anomie = clamp(d.anomie - 16, 0, 100);
        d.publicSphere = clamp(d.publicSphere + 14, 0, 100);
        d.solidarity = clamp(d.solidarity + 12, 0, 100);
        for (const c of d.cohorts) {
          c.statusExclusion = clamp(c.statusExclusion - 14, 0, 100);
        }
      }
    } else if (option.id === 'militia-crackdown') {
      for (const d of targets) {
        d.policingMode = 'disciplinary';
        d.targetPolicingMode = 'disciplinary';
        d.segregationIndex = clamp(d.segregationIndex + 16, 0, 100);
        d.publicSphere = clamp(d.publicSphere - 10, 0, 100);
      }
      for (const f of state.factions) {
        f.institutionalInertia = clamp(f.institutionalInertia + 12, 0, 100);
      }
    } else {
      for (const d of targets) {
        d.anomie = clamp(d.anomie - 8, 0, 100);
        d.segregationIndex = clamp(d.segregationIndex + 10, 0, 100);
      }
      for (const f of state.factions) {
        f.patronageBias = clamp(f.patronageBias + 18, 0, 100);
      }
    }
  } else if (pending.id === 'consolidation-1854') {
    if (option.id === 'rational-legal-consolidation') {
      state.consolidated1854 = true;
      for (const d of Object.values(state.districts)) {
        d.jurisdiction = 'city';
        d.publicSphere = clamp(d.publicSphere + 8, 0, 100);
      }
      for (const f of state.factions) {
        f.patronageBias = clamp(f.patronageBias - 18, 0, 100);
      }
      state.stewardLegitimacy = clamp(state.stewardLegitimacy + 6, 0, 100);
    } else if (option.id === 'contractor-machine-consolidation') {
      state.consolidated1854 = true;
      for (const d of Object.values(state.districts)) {
        d.jurisdiction = 'city';
        d.jobs += 45;
      }
      for (const f of state.factions) {
        f.patronageBias = clamp(f.patronageBias + 20, 0, 100);
        f.institutionalInertia = clamp(f.institutionalInertia + 12, 0, 100);
      }
    } else {
      state.consolidated1854 = false;
      for (const d of Object.values(state.districts)) {
        if (d.distanceFromCore > 2) {
          d.landRent = clamp(d.landRent + 6, 0, 100);
        } else {
          d.anomie = clamp(d.anomie + 8, 0, 100);
        }
      }
    }
    state.eraComplete = true;
  } else if ((state.eraId ?? 'era1') !== 'era1') {
    getEraDef(state.eraId).resolveInflection(state, pending.id, option.id);
  }

  const eraDef = getEraDef(state.eraId);
  if (state.year >= eraDef.endYear && !state.pendingInflection) {
    state.eraComplete = true;
  }

  state.chronicle.unshift({
    turn: state.turn,
    year: state.year,
    kind: 'inflection',
    headline: `${pending.title} — ${option.label}`,
    sociologicalNote: option.sociologicalTradeoff,
    keyDeltas: [
      `Treasury ${formatSignedCurrency(option.treasuryDelta, eraDef.currencySymbol)}`,
      `Political Capital ${option.politicalCapitalDelta >= 0 ? '+' : ''}${option.politicalCapitalDelta}`,
    ],
    activeCurrents: state.activeCurrents,
  });
  state.chronicle = state.chronicle.slice(0, 16);

  return recalculateAll(state);
}

function maybeInjectCurrentCohorts(
  state: GameState,
  activeCurrents: HistoricalCurrent[],
): void {
  const year = state.year;
  const eraId = state.eraId ?? 'era1';
  const eraDef = getEraDef(eraId);
  // Palatine German arrival into Germantown & Northern Liberties
  if (eraId === 'era1' && year === 1724) {
    state.districts.germantown.settled = true;
    state.districts.germantown.cohorts.push({
      id: 'germantown-palatine-newcomers',
      districtId: 'germantown',
      label: 'Palatine Apprentices & Farmers',
      origin: 'German Palatine',
      religionWorldview: 'Lutheran / Reformed',
      socialClass: 'wage-laborer',
      population: 140,
      culturalVector: {
        economicEthos: 1,
        civicOrder: 1,
        confessionalOpenness: 1,
        communalTies: 3,
      },
      wages: 50,
      rentBurden: 30,
      statusExclusion: 18,
      institutionalAccess: 52,
      politicalAlignment: 'artisan-guilds',
      flourishing: {
        materialSecurity: 50,
        bodilyHealth: 50,
        socialBelonging: 50,
        dignityInclusion: 50,
        civicVoice: 50,
        overall: 50,
      },
    });
  }

  // Erie Canal / industrial locomotive & mill surge (1826+)
  if (eraId === 'era1' && year === 1826) {
    state.districts.manayunk.settled = true;
    state.districts.manayunk.jobs += 240;
    state.districts['spring-garden'].settled = true;
    state.districts['spring-garden'].jobs += 220;
    state.districts.kensington.jobs += 200;
  }

  // 1840s Irish Catholic & German Famine Migration multi-turn waves (1840, 1844, 1848)
  if (eraId === 'era1' && (year === 1840 || year === 1844 || year === 1848)) {
    const waveScale = year === 1840 ? 1 : year === 1844 ? 0.7 : 0.55;
    const waveTargets: { id: DistrictId; label: string; pop: number }[] = [
      {
        id: 'kensington',
        label: 'Irish Catholic Handloom Weavers',
        pop: Math.round(180 * waveScale),
      },
      {
        id: 'moyamensing',
        label: 'Irish Famine Dock & Canal Laborers',
        pop: Math.round(190 * waveScale),
      },
      {
        id: 'manayunk',
        label: 'Irish & English Textile Hands',
        pop: Math.round(140 * waveScale),
      },
    ];
    for (const wt of waveTargets) {
      const d = state.districts[wt.id];
      d.settled = true;
      const existing = d.cohorts.find((c) => c.id === `${wt.id}-irish-1840`);
      if (existing) {
        existing.population += wt.pop;
      } else {
        d.cohorts.push({
          id: `${wt.id}-irish-1840`,
          districtId: wt.id,
          label: wt.label,
          origin: 'Irish',
          religionWorldview: 'Roman Catholic',
          socialClass: 'wage-laborer',
          population: wt.pop,
          culturalVector: {
            economicEthos: 2,
            civicOrder: 1,
            confessionalOpenness: 1,
            communalTies: 3,
          },
          wages: 40,
          rentBurden: 50,
          statusExclusion: 44,
          institutionalAccess: 36,
          politicalAlignment: 'frontier-labor',
          flourishing: {
            materialSecurity: 42,
            bodilyHealth: 42,
            socialBelonging: 42,
            dignityInclusion: 42,
            civicVoice: 42,
            overall: 42,
          },
        });
      }
    }
  }

  if (eraId !== 'era1') {
    for (const hook of eraDef.milestoneHooks) {
      if (year === hook.year) {
        hook.apply(state);
      }
    }
  }

  // Apply continuous migration/industrial pulses from active currents
  const totalMigration = activeCurrents.reduce(
    (s, c) => s + c.migrationPulse,
    0,
  );
  const totalIndustrial = activeCurrents.reduce(
    (s, c) => s + c.industrialPulse,
    0,
  );

  for (const d of Object.values(state.districts)) {
    if (d.settled || d.distanceFromCore <= 2.2) {
      d.jobs = Math.round(d.jobs * (1 + totalIndustrial * 0.014) + 3);
      for (const c of d.cohorts) {
        const isBoosted =
          eraId === 'era1'
            ? c.districtId === 'old-city' || c.districtId === 'kensington'
            : eraDef.coreGrowthDistrictIds.includes(c.districtId);
        const growthRate = 0.011 + totalMigration * (isBoosted ? 0.36 : 0.22);
        c.population = Math.max(25, Math.round(c.population * (1 + growthRate)));
      }
    }
  }
}

function shortWardName(name: string): string {
  return name.replace(/\s*\([^)]*\)$/, '');
}

/**
 * Deterministic autonomous civic dynamics so Philadelphia visibly acts,
 * self-organizes, booms, and contests power even without Steward decrees.
 */
function runAutonomousCivicLife(
  state: GameState,
  luck: number,
): AutonomousCivicEvent[] {
  const pickDistrict = (purpose: string, pool: District[]) => pickFor(luck, purpose, pool, (d) => d.id);

  const settledIds = (Object.keys(state.districts) as DistrictId[])
    .sort()
    .filter((id) => state.districts[id].settled && state.districts[id].cohorts.length > 0);
  if (settledIds.length === 0) {
    return [];
  }

  const settled = settledIds.map((id) => state.districts[id]);
  const events: AutonomousCivicEvent[] = [];
  const usedDistricts = new Set<DistrictId>();

  // 1. Constructive self-organization (grassroots mutual aid OR organic workshop/trade boom)
  const grassrootsPool = settled.filter(
    (d) => d.solidarity >= 58 || d.cohorts.some((c) => c.statusExclusion >= 34),
  );
  const boomPool = settled.filter(
    (d) => d.housingQuality >= 54 && d.anomie <= 34,
  );

  const constructiveModes: ('grassroots' | 'boom')[] = [];
  if (grassrootsPool.length > 0) constructiveModes.push('grassroots');
  if (boomPool.length > 0) constructiveModes.push('boom');

  if (constructiveModes.length > 0) {
    const mode = pickFor(luck, 'constructive', constructiveModes, String);
    if (mode === 'grassroots') {
      const target = pickDistrict('grassroots', grassrootsPool);
      usedDistricts.add(target.id);
      target.solidarity = round1(clamp(target.solidarity + 3, 0, 100));
      target.plausibilityStructure = round1(
        clamp(target.plausibilityStructure + 2, 0, 100),
      );
      target.publicSphere = round1(clamp(target.publicSphere + 2, 0, 100));
      const excludedCohort = [...target.cohorts]
        .filter((c) => c.statusExclusion >= 34)
        .sort((a, b) => b.statusExclusion - a.statusExclusion)[0];
      if (excludedCohort) {
        excludedCohort.statusExclusion = round1(
          clamp(excludedCohort.statusExclusion - 3, 0, 100),
        );
      }
      const leadCohort = excludedCohort ?? target.cohorts[0];
      events.push({
        id: `auto-${state.turn}-grassroots-${target.id}`,
        districtId: target.id,
        kind: 'grassroots',
        headline: excludedCohort
          ? `${shortWardName(target.name)} families form mutual-aid circle`
          : `${shortWardName(target.name)} neighbors convene crafts & reading bench`,
        detail: `${leadCohort.label} strengthened shared parish & neighborhood ties without a Steward charter.`,
        deltaLabel: excludedCohort
          ? 'Sol +3 · Sphere +2 · Excl −3'
          : 'Sol +3 · Sphere +2',
      });
    } else {
      const target = pickDistrict('boom', boomPool);
      usedDistricts.add(target.id);
      target.jobs = Math.round(target.jobs + 18);
      target.landRent = round1(clamp(target.landRent + 2, 10, 100));
      const mainCohort = [...target.cohorts].sort(
        (a, b) => b.population - a.population,
      )[0];
      mainCohort.population += 10;
      mainCohort.wages = round1(clamp(mainCohort.wages + 1.5, 10, 100));
      events.push({
        id: `auto-${state.turn}-boom-${target.id}`,
        districtId: target.id,
        kind: 'boom',
        headline: `${shortWardName(target.name)} benches & river trade expand`,
        detail: `${mainCohort.label} drew new apprentices and raised local land values organically.`,
        deltaLabel: 'Jobs +18 · Rent +2',
      });
    }
  }

  // 2. Contesting urban pressure (faction closure/patronage OR unsteered rent/anomic friction)
  const factionPool = [...state.factions]
    .filter(
      (f) =>
        f.power >= 52 &&
        (f.patronageBias >= 40 || f.institutionalInertia >= 52),
    )
    .sort((a, b) => b.power - a.power);

  const otherSettled = settled.filter((d) => !usedDistricts.has(d.id));
  const candidatePool = otherSettled.length > 0 ? otherSettled : settled;
  const tensionPool = candidatePool.filter(
    (d) =>
      d.policingMode !== 'disciplinary' &&
      (d.anomie >= 32 ||
        d.cohorts.some((c) => c.rentBurden >= 46 || c.statusExclusion >= 44)),
  );

  const contestingModes: ('faction' | 'tension')[] = [];
  if (factionPool.length > 0) contestingModes.push('faction');
  if (tensionPool.length > 0) contestingModes.push('tension');

  if (contestingModes.length > 0) {
    const mode = pickFor(luck, 'contesting', contestingModes, String);
    if (mode === 'faction') {
      const faction = pickFor(luck, 'faction', factionPool, (f) => f.id);
      const target = pickDistrict('faction-ward', candidatePool);
      usedDistricts.add(target.id);
      faction.patronageBias = round1(clamp(faction.patronageBias + 1.5, 0, 100));
      const targetCohort = [...target.cohorts].sort(
        (a, b) => b.statusExclusion - a.statusExclusion,
      )[0];
      let deltaLabel = 'Rent +2 · Sphere −2';
      if (targetCohort && targetCohort.statusExclusion >= 20) {
        targetCohort.statusExclusion = round1(
          clamp(targetCohort.statusExclusion + 3, 0, 100),
        );
        target.publicSphere = round1(clamp(target.publicSphere - 2, 0, 100));
        deltaLabel = 'Excl +3 · Sphere −2';
      } else {
        target.landRent = round1(clamp(target.landRent + 2, 10, 100));
        target.publicSphere = round1(clamp(target.publicSphere - 1.5, 0, 100));
      }
      events.push({
        id: `auto-${state.turn}-faction-${target.id}`,
        districtId: target.id,
        kind: 'faction',
        headline: `${faction.name} tightens ${shortWardName(target.name)} favors`,
        detail: `Without Steward counter-reform, patronage brokers carved quieter access in ${shortWardName(target.name)}.`,
        deltaLabel,
      });
    } else {
      const target = pickDistrict('tension', tensionPool);
      usedDistricts.add(target.id);
      target.anomie = round1(clamp(target.anomie + 2.5, 0, 100));
      target.solidarity = round1(clamp(target.solidarity - 2, 0, 100));
      events.push({
        id: `auto-${state.turn}-tension-${target.id}`,
        districtId: target.id,
        kind: 'tension',
        headline: `${shortWardName(target.name)} feels back-lane rent & turnover strain`,
        detail: `Rapid arrivals and housing pinch nudged street anomie upward in ${shortWardName(target.name)}.`,
        deltaLabel: 'Anomie +3 · Sol −2',
      });
    }
  } else if (events.length === 0) {
    // Guarantee at least one organic civic pulse per turn
    const target = pickDistrict('ward', settled);
    target.solidarity = round1(clamp(target.solidarity + 1.5, 0, 100));
    events.push({
      id: `auto-${state.turn}-grassroots-${target.id}`,
      districtId: target.id,
      kind: 'grassroots',
      headline: `${shortWardName(target.name)} ward committees tend local streets`,
      detail: `Residents maintained everyday street order independently between official charters.`,
      deltaLabel: 'Sol +2',
    });
  }

  return events;
}

export interface TreasuryProjection {
  taxIncome: number;
  institutionUpkeep: number;
  corridorUpkeep: number;
  policingUpkeep: number;
  totalUpkeep: number;
  /** What standing Laws bring in (positive) or cost (negative). */
  laws: number;
  netDelta: number;
  projectedTreasury: number;
}

/** Estimate next-turn (2-year) Treasury inflow, upkeep breakdown, and net balance from current city state. */
export function estimateNextTurnTreasury(state: GameState): TreasuryProjection {
  const taxEff = 0.85 + (state.stewardLegitimacy / 100) * 0.25;
  let taxIncome = 0;
  let policingUpkeep = 0;
  let institutionUpkeep = 0;

  for (const d of Object.values(state.districts)) {
    const distPop = d.cohorts.reduce((s, c) => s + c.population, 0);
    const policingCostRate =
      d.policingMode === 'disciplinary'
        ? 0.0085
        : d.policingMode === 'biopolitical'
          ? 0.007
          : 0.0042;
    policingUpkeep += distPop * policingCostRate;
    institutionUpkeep += d.institutions.reduce((s, i) => s + i.upkeep, 0) * 0.52;

    for (const c of d.cohorts) {
      taxIncome += c.population * (c.wages / 100) * 0.028 * taxEff;
    }
  }

  const corridorUpkeep = state.corridors.filter((c) => c.built).length * 2.0;
  const totalUpkeep = institutionUpkeep + corridorUpkeep + policingUpkeep;
  const laws = lawBudget(state);
  const netDelta = Math.round(taxIncome - totalUpkeep + laws);

  return {
    taxIncome: round1(taxIncome),
    institutionUpkeep: round1(institutionUpkeep),
    corridorUpkeep: round1(corridorUpkeep),
    policingUpkeep: round1(policingUpkeep),
    totalUpkeep: round1(totalUpkeep),
    laws: round1(laws),
    netDelta,
    projectedTreasury: Math.round(state.treasury + netDelta),
  };
}

export function advanceTurn(prevState: GameState): GameState {
  const next = advanceQuietly(prevState);
  return next === prevState ? prevState : runIncidents(prevState, next);
}

/** A turn without Incidents. Forecasts use it, so two futures differ by their Laws and not by chance stories. */
export function advanceQuietly(prevState: GameState): GameState {
  if (prevState.failure || prevState.pendingInflection || prevState.eraComplete) {
    return prevState;
  }

  const eraId = prevState.eraId ?? 'era1';
  const eraDef = getEraDef(eraId);

  let state: GameState = {
    ...prevState,
    eraId: eraDef.id,
    era: eraDef.eraNumber,
    eraLabel: eraDef.label,
    currencySymbol: prevState.currencySymbol ?? eraDef.currencySymbol,
    eraFlags: { ...(prevState.eraFlags ?? {}) },
    turn: prevState.turn + 1,
    year: prevState.year + eraDef.yearsPerTurn,
    actionsTakenThisTurn: 0,
    districts: cloneDistricts(prevState.districts),
    corridors: prevState.corridors.map((c) => ({ ...c })),
    factions: prevState.factions.map((f) => ({ ...f })),
    chronicle: [...prevState.chronicle],
  };

  const activeCurrentsObj = getActiveCurrentsForYear(state.year, eraDef.id);
  state.activeCurrents = activeCurrentsObj.map((c) => c.id);

  // Inject milestone demographic shifts + continuous historical currents
  maybeInjectCurrentCohorts(state, activeCurrentsObj);

  // One seed a turn. Each use draws from it by name, so a Law never changes the luck of unrelated events.
  const luck = state.rngState;
  const laws = lawTurn(state, eraDef.yearsPerTurn);
  let cityTaxRevenue = 0;
  let cityUpkeep = 0;
  let totalAnomieWeighted = 0;
  let totalPopCity = 0;

  // Snapshot pre-step populations for Burgess metabolic turnover
  const prevPopByDistrict = new Map<DistrictId, number>();
  for (const d of Object.values(state.districts)) {
    prevPopByDistrict.set(
      d.id,
      d.cohorts.reduce((s, c) => s + c.population, 0),
    );
  }

  // =========================================================================
  // LAYER 1: MATERIAL BASE (Marx/Harvey, Alonso-Muth-Mills, Forrester)
  // =========================================================================
  const taxEff = 0.85 + (state.stewardLegitimacy / 100) * 0.25;
  const builtCorridorCount = state.corridors.filter((c) => c.built).length;
  cityUpkeep += builtCorridorCount * 2.0;

  for (const d of Object.values(state.districts)) {
    const distPop = d.cohorts.reduce((s, c) => s + c.population, 0);
    const connectedCount = getConnectedDistricts(d.id, state.corridors).length;
    const effectiveDistance = Math.max(
      0.2,
      d.distanceFromCore - connectedCount * 0.35,
    );
    const agglomerationBonus =
      1 + (d.marSpecialization * 0.0022 + d.jacobsDiversity * 0.0028);

    // Organic private/artisan housing expansion when land rent signals demand
    if (d.landRent >= 32 && d.housingQuality >= 40 && distPop > d.housingCapacity * 0.68) {
      d.housingCapacity += Math.round(distPop * 0.026);
    }

    const demandPressure =
      distPop > 0 ? (distPop / Math.max(80, d.housingCapacity)) * 24 : 0;
    const targetRent = clamp(
      58 - effectiveDistance * 9.0 + demandPressure * 0.82,
      12,
      96,
    );
    d.landRent = round1(d.landRent * 0.72 + targetRent * 0.28);

    // Forrester housing aging chain (buffered by healthy solidarity & low anomie)
    const crowdingRatio = distPop / Math.max(100, d.housingCapacity);
    const qualityDrift =
      crowdingRatio > 1.08
        ? -1.8
        : d.anomie >= 42
          ? -1.1
          : d.solidarity >= 62 && d.anomie <= 24
            ? 0.2
            : -0.25;
    const biopolRepair = d.policingMode === 'biopolitical' ? 1.1 : 0;
    d.housingQuality = clamp(
      round1(d.housingQuality + qualityDrift + biopolRepair),
      20,
      98,
    );

    const policingCostRate =
      d.policingMode === 'disciplinary'
        ? 0.0085
        : d.policingMode === 'biopolitical'
          ? 0.007
          : 0.0042;
    cityUpkeep += distPop * policingCostRate;

    const jobRatio = clamp(d.jobs / Math.max(80, distPop), 0.65, 1.48);
    for (const c of d.cohorts) {
      const classBaseWage =
        c.socialClass === 'proprietor-merchant'
          ? 78
          : c.socialClass === 'artisan-yeoman'
            ? 60
            : c.socialClass === 'wage-laborer'
              ? 46
              : 35;
      const targetWage = clamp(
        classBaseWage * jobRatio * agglomerationBonus - c.statusExclusion * 0.1,
        24,
        98,
      );
      c.wages = round1(c.wages * 0.65 + targetWage * 0.35);

      const rentStress =
        c.socialClass === 'proprietor-merchant'
          ? d.landRent * 0.32
          : d.landRent * (66 / Math.max(44, c.wages + 18));
      c.rentBurden = round1(clamp(rentStress, 8, 96));

      cityTaxRevenue += c.population * (c.wages / 100) * 0.028 * taxEff;
    }
  }

  laws.material();

  // =========================================================================
  // LAYER 2: COHESION & PLAUSIBILITY (Durkheim, Berger & Luckmann, Du Bois, Burgess)
  // =========================================================================
  for (const d of Object.values(state.districts)) {
    const distPop = d.cohorts.reduce((s, c) => s + c.population, 0);
    const prevPop = prevPopByDistrict.get(d.id) || distPop;
    const turnoverRate = Math.abs(distPop - prevPop) / Math.max(100, prevPop);

    const instUpkeep = d.institutions.reduce((s, i) => s + i.upkeep, 0);
    cityUpkeep += instUpkeep * 0.52;

    const instBuffer = d.institutions.reduce(
      (s, i) => s + (i.kind === 'ward-club' ? (i.strength / 100) * 5 : (i.strength / 100) * 14),
      0,
    );
    const inclusiveBuffer = d.institutions.reduce(
      (s, i) => s + (i.strength * i.inclusivity) / 1000,
      0,
    );
    const avgRentBurden =
      distPop > 0
        ? d.cohorts.reduce((s, c) => s + c.rentBurden * c.population, 0) / distPop
        : 20;

    // Burgess social metabolism + Durkheim moral density mismatch (offset temporarily by disciplinary patrols)
    const disciplinarySuppression = d.policingMode === 'disciplinary' ? 7 : 0;
    const katabolicShock =
      turnoverRate * 85 + Math.max(0, avgRentBurden - 44) * 0.45;
    const targetAnomie = clamp(
      18 + katabolicShock - instBuffer * 0.72 - disciplinarySuppression,
      4,
      92,
    );
    d.anomie = round1(clamp(d.anomie * 0.65 + targetAnomie * 0.35, 2, 95));

    const targetSolidarity = clamp(
      34 + instBuffer * 1.15 - d.anomie * 0.42,
      10,
      96,
    );
    d.solidarity = round1(
      clamp(d.solidarity * 0.65 + targetSolidarity * 0.35, 5, 98),
    );

    // Berger plausibility structure: anchored by institutions, eroded by acute anomie
    const targetPlausibility = clamp(
      38 + instBuffer * 1.05 - d.anomie * 0.35,
      12,
      96,
    );
    d.plausibilityStructure = round1(
      clamp(d.plausibilityStructure * 0.68 + targetPlausibility * 0.32, 8, 98),
    );

    const connectedCount = getConnectedDistricts(d.id, state.corridors).length;
    const targetPublicSphere = clamp(
      28 + inclusiveBuffer * 2.2 + connectedCount * 4 - d.segregationIndex * 0.28,
      10,
      96,
    );
    d.publicSphere = round1(
      clamp(d.publicSphere * 0.7 + targetPublicSphere * 0.3, 8, 98),
    );

    totalAnomieWeighted += d.anomie * distPop;
    totalPopCity += distPop;
  }

  // =========================================================================
  // LAYER 3: STRATIFICATION & INSTITUTIONAL POWER (Weber, Tilly, Memmi, Foucault)
  // =========================================================================
  const factionWeightedPower = new Map<string, number>();
  for (const f of state.factions) factionWeightedPower.set(f.id, 0);

  for (const d of Object.values(state.districts)) {
    for (const c of d.cohorts) {
      const classWeight =
        c.socialClass === 'proprietor-merchant'
          ? 2.2
          : c.socialClass === 'artisan-yeoman'
            ? 1.3
            : c.socialClass === 'wage-laborer'
              ? 0.85
              : 0.6;
      const cur = factionWeightedPower.get(c.politicalAlignment) ?? 0;
      factionWeightedPower.set(
        c.politicalAlignment,
        cur + c.population * classWeight * votingWeight(c, state.year),
      );
    }
  }

  const totalFactionWeight =
    Array.from(factionWeightedPower.values()).reduce((s, v) => s + v, 0) || 1;
  for (const f of state.factions) {
    const share = ((factionWeightedPower.get(f.id) ?? 0) / totalFactionWeight) * 100;
    f.power = round1(clamp(f.power * 0.6 + share * 0.4, 4, 70));
  }

  const avgInertia =
    state.factions.reduce((s, f) => s + f.institutionalInertia, 0) /
    state.factions.length;
  const avgPatronage =
    state.factions.reduce((s, f) => s + f.patronageBias * f.power, 0) /
    (state.factions.reduce((s, f) => s + f.power, 0) || 1);

  for (const d of Object.values(state.districts)) {
    // Foucault apparatus inertia: pending mode transitions resolve slowly if inertia is high
    if (d.policingMode !== d.targetPolicingMode) {
      const transitionProb = clamp(1 - avgInertia / 120, 0.25, 0.9);
      if (rollFor(luck, `mode-${d.id}`) < transitionProb) {
        d.policingMode = d.targetPolicingMode;
      }
    }

    // Tilly/Memmi opportunity hoarding: high patronage + low public sphere slowly widens exclusion
    const hoardingDrift = (avgPatronage - 42) * 0.04 - (d.publicSphere - 52) * 0.03;
    for (const c of d.cohorts) {
      if (c.socialClass !== 'proprietor-merchant') {
        c.statusExclusion = round1(
          clamp(c.statusExclusion + hoardingDrift, 2, 85),
        );
      }
      const instInclusivityMean =
        d.institutions.length > 0
          ? d.institutions.reduce((s, i) => s + i.inclusivity, 0) /
            d.institutions.length
          : 45;
      c.institutionalAccess = round1(
        clamp(
          c.institutionalAccess * 0.75 +
            (instInclusivityMean + d.publicSphere * 0.25 - c.statusExclusion * 0.32) * 0.25,
          14,
          96,
        ),
      );
    }
  }

  laws.civic();

  // =========================================================================
  // LAYER 4: SPATIAL CONTACT & SORTING (Simmel, Axelrod, Schelling)
  // =========================================================================
  // 4A. Axelrod cultural convergence across Transit Corridors + inclusive institutions
  const featureKeys: (keyof CulturalVector)[] = [
    'economicEthos',
    'civicOrder',
    'confessionalOpenness',
    'communalTies',
  ];
  for (const corridor of state.corridors) {
    if (!corridor.built) continue;
    const dA = state.districts[corridor.from];
    const dB = state.districts[corridor.to];
    if (dA.cohorts.length === 0 || dB.cohorts.length === 0) continue;

    const cA = dA.cohorts[0];
    const cB = dB.cohorts[0];
    let matches = 0;
    const diffs: (keyof CulturalVector)[] = [];
    for (const k of featureKeys) {
      if (cA.culturalVector[k] === cB.culturalVector[k]) matches += 1;
      else diffs.push(k);
    }
    const similarity = matches / featureKeys.length;
    // Simmelian institutions raise contact odds slightly above strict homophily
    const contactProb = clamp(
      similarity + (dA.publicSphere + dB.publicSphere) / 800,
      0,
      1,
    );
    if (diffs.length > 0 && rollFor(luck, `contact-${corridor.id}`) < contactProb) {
      const feat = pickFor(luck, `custom-${corridor.id}`, diffs, String);
      cA.culturalVector[feat] = cB.culturalVector[feat];
    }
  }

  // 4B. Schelling tipping & rent-burden migration across connected Districts
  const migrations: {
    cohort: Cohort;
    fromId: DistrictId;
    toId: DistrictId;
    amount: number;
  }[] = [];

  for (const d of Object.values(state.districts)) {
    const distPop = d.cohorts.reduce((s, c) => s + c.population, 0) || 1;
    const neighbors = getConnectedDistricts(d.id, state.corridors);
    if (neighbors.length === 0) continue;

    // Update Schelling polarization index from largest cohort concentration
    const maxShare = Math.max(...d.cohorts.map((c) => c.population / distPop));
    const schellingBase = d.cohorts.length <= 1 ? 30 : maxShare * 72;
    d.segregationIndex = round1(
      clamp(
        d.segregationIndex * 0.7 +
          (schellingBase - d.publicSphere * 0.25) * 0.3,
        8,
        92,
      ),
    );

    for (const c of d.cohorts) {
      if (c.population < 70) continue;
      const share = c.population / distPop;
      const tippingPressure =
        d.cohorts.length > 1 && share < 0.25 && c.statusExclusion > 38 ? 0.06 : 0;
      const rentPush = c.rentBurden > 56 ? (c.rentBurden - 56) * 0.0025 : 0;
      const moveRatio = clamp(tippingPressure + rentPush, 0, 0.14);
      if (moveRatio <= 0.01) continue;

      // Pick best connected destination (lower rent + lower exclusion or existing affinity)
      const destId = [...neighbors].sort((a, b) => {
        const da = state.districts[a];
        const db = state.districts[b];
        const scoreA = da.landRent - da.publicSphere * 0.4;
        const scoreB = db.landRent - db.publicSphere * 0.4;
        return scoreA - scoreB;
      })[0];

      const amount = Math.round(c.population * moveRatio);
      if (amount >= 10) {
        migrations.push({ cohort: c, fromId: d.id, toId: destId, amount });
      }
    }
  }

  for (const m of migrations) {
    m.cohort.population = Math.max(20, m.cohort.population - m.amount);
    const dest = state.districts[m.toId];
    dest.settled = true;
    const existing = dest.cohorts.find(
      (c) =>
        c.origin === m.cohort.origin && c.socialClass === m.cohort.socialClass,
    );
    if (existing) {
      existing.population += m.amount;
    } else {
      dest.cohorts.push({
        ...m.cohort,
        id: `${m.toId}-migrant-${m.cohort.id}-${state.turn}`,
        districtId: m.toId,
        population: m.amount,
        culturalVector: { ...m.cohort.culturalVector },
        flourishing: { ...m.cohort.flourishing },
      });
    }
  }

  const flowMap = new Map<string, TurnMigrationFlow>();
  for (const m of migrations) {
    const key = `${m.fromId}->${m.toId}:${m.cohort.label}`;
    const prevFlow = flowMap.get(key);
    if (prevFlow) {
      prevFlow.amount += m.amount;
    } else {
      flowMap.set(key, {
        fromId: m.fromId,
        toId: m.toId,
        amount: m.amount,
        cohortLabel: m.cohort.label,
      });
    }
  }
  state.lastTurnMigrations = [...flowMap.values()]
    .sort((a, b) => b.amount - a.amount)
    .slice(0, 6);

  // =========================================================================
  // 4C. AUTONOMOUS CIVIC LIFE (grassroots aid, organic booms, faction/street pressure)
  // =========================================================================
  state.lastTurnEvents = runAutonomousCivicLife(state, luck);

  // =========================================================================
  // FISCAL, POLITICAL CAPITAL, INFLECTION TRIGGERS & COLLAPSE CHECKS
  // =========================================================================
  state.rngState = nextRandom(luck).nextState;
  const netFiscal = Math.round(cityTaxRevenue - cityUpkeep + laws.money());
  state.treasury = Math.round(state.treasury + netFiscal);

  const meanAnomie = totalPopCity > 0 ? totalAnomieWeighted / totalPopCity : 20;
  const legitimacyDrift =
    meanAnomie > 48 ? -3 : meanAnomie < 24 && !urgentPetition(prevState) ? 1.5 : 0;
  state.stewardLegitimacy = round1(
    clamp(state.stewardLegitimacy + legitimacyDrift, 0, 100),
  );

  state = recalculateAll(state);
  const lawNews = laws.news(state);
  state = settlePetition(lawNews.length ? recalculateAll(state) : state);
  const result = state.petitions?.results[0];

  // Replenish Political Capital (Steward actions per turn)
  const capGain = state.stewardLegitimacy >= 60 ? 3 : 2;
  state.politicalCapital = clamp(
    state.politicalCapital + capGain,
    0,
    state.maxPoliticalCapital,
  );

  // Trigger next Inflection Point if year reached
  const nextInflection = eraDef.inflectionPoints.find(
    (ip) =>
      state.year >= ip.year && !state.resolvedInflections.includes(ip.id),
  );
  if (nextInflection) {
    state.pendingInflection = {
      ...nextInflection,
      standpoints: nextInflection.standpoints.map((s) => ({ ...s })),
      sourceIds: [...nextInflection.sourceIds],
      options: nextInflection.options.map((o) => ({ ...o })),
    };
  }

  // Check collapse / capture failure states
  if (state.treasury <= -120) {
    state.failure = {
      id: 'insolvency',
      title:
        eraDef.failureTitles?.insolvency ??
        'Municipal Insolvency & Proprietary Receivership',
      description:
        'Chronic fiscal deficits forced creditors to strip civic authority from the Steward.',
      year: state.year,
    };
  } else if (meanAnomie >= 75) {
    state.failure = {
      id: 'anomic-breakdown',
      title:
        eraDef.failureTitles?.['anomic-breakdown'] ??
        'Prolonged Anomic & Sectarian Breakdown',
      description:
        'Mediating institutions collapsed under rapid turnover and status violence across Philadelphia.',
      year: state.year,
    };
  } else if (state.stewardLegitimacy <= collapseThreshold) {
    state.failure = {
      id: 'legitimacy-collapse',
      title:
        eraDef.failureTitles?.['legitimacy-collapse'] ??
        'Total Institutional Capture & Legitimacy Collapse',
      description: result?.urgent && result.year === state.year && !result.kept
        ? `An urgent petition went unanswered. Legitimacy fell to ${state.stewardLegitimacy}. Meet one urgent target by its deadline to stay above ${collapseThreshold}.`
        : 'Entrenched factions and ward machines neutralized the Steward’s mandate.',
      year: state.year,
    };
  }

  if (
    state.year >= eraDef.endYear &&
    !state.pendingInflection &&
    !state.failure
  ) {
    state.eraComplete = true;
  }

  if (state.failure) state.pendingInflection = null;
  state = openUrgentPetitions(state, applyStewardAction);
  const urgent = urgentPetition(state);
  const petitionUpdates: string[] = [];
  if (result?.year === state.year) {
    const kind = result.urgent ? 'urgent petition' : 'petition';
    petitionUpdates.push(
      `${state.districts[result.districtId].name} ${kind} ${result.kept ? 'met' : 'missed'} · ${resultPayoff(state, result)}`,
    );
  }
  if (urgent) petitionUpdates.push(`Urgent petition · meet one target by ${urgent.deadline}`);
  const currentNames = activeCurrentsObj.map((c) => c.title).join(' · ');

  state.chronicle.unshift({
    turn: state.turn,
    year: state.year,
    kind: 'turn',
    headline: `Turn ${state.turn} (${state.year}) — ${state.portrait.archetype}`,
    sociologicalNote:
      migrations.length > 0
        ? `${migrations.length} Cohort migration stream(s) shifted along connected corridors under rent and tipping pressures.`
        : currentNames || 'Civic institutions metabolize steady urban growth.',
    keyDeltas: [
      ...petitionUpdates,
      ...lawNews.slice(0, 2).map((n) => n.headline),
      `Net Treasury: ${formatSignedCurrency(state.treasury - prevState.treasury, eraDef.currencySymbol)}`,
      `Flourishing: ${state.portrait.meanFlourishing} (Floor ${state.portrait.equityFloor})`,
      `Solidarity: ${state.portrait.solidarityIndex}`,
    ],
    activeCurrents: state.activeCurrents,
  });
  state.chronicle = state.chronicle.slice(0, 16);

  return state;
}

/**
 * Transitions a completed era into its successor era while preserving
 * civic institutions, governance posture, corridor connections, and bounded
 * ward social capital & segregation trajectories.
 */
export function transitionToNextEra(prevState: GameState): GameState | null {
  const prevDef = getEraDef(prevState.eraId);
  if (!prevDef.nextEraId) {
    return null;
  }
  const nextDef = getEraDef(prevDef.nextEraId);
  const next = createInitialState(nextDef.defaultSeed, nextDef.id);

  next.stewardLegitimacy = round1(
    clamp(
      next.stewardLegitimacy + (prevState.stewardLegitimacy - 70) * 0.4,
      25,
      95,
    ),
  );
  next.politicalCapital = clamp(
    Math.max(4, prevState.politicalCapital),
    0,
    nextDef.maxPoliticalCapital,
  );
  next.consolidated1854 = prevState.consolidated1854;
  next.eraFlags = {
    ...(prevState.eraFlags ?? {}),
    [`from_${prevDef.id}`]: true,
    consolidated1854: prevState.consolidated1854,
  };

  for (const id of Object.keys(next.districts) as DistrictId[]) {
    const prevD = prevState.districts[id];
    const nextD = next.districts[id];
    if (!prevD || !nextD) continue;

    nextD.solidarity = round1(
      clamp(
        nextD.solidarity + (prevD.solidarity - nextD.solidarity) * 0.35,
        10,
        95,
      ),
    );
    nextD.plausibilityStructure = round1(
      clamp(
        nextD.plausibilityStructure +
          (prevD.plausibilityStructure - nextD.plausibilityStructure) * 0.35,
        10,
        95,
      ),
    );
    nextD.anomie = round1(
      clamp(nextD.anomie + (prevD.anomie - nextD.anomie) * 0.35, 5, 90),
    );
    nextD.segregationIndex = round1(
      clamp(
        nextD.segregationIndex +
          (prevD.segregationIndex - nextD.segregationIndex) * 0.35,
        5,
        95,
      ),
    );
    nextD.housingQuality = round1(
      clamp(
        nextD.housingQuality +
          (prevD.housingQuality - nextD.housingQuality) * 0.3,
        10,
        95,
      ),
    );

    if (prevD.settled) {
      nextD.settled = true;
      nextD.policingMode = prevD.policingMode;
      nextD.targetPolicingMode = prevD.targetPolicingMode;
    }

    const existingIds = new Set(nextD.institutions.map((inst) => inst.id));
    const carriedInstitutions: CivicInstitution[] = prevD.institutions
      .filter((inst) => !existingIds.has(inst.id))
      .slice(0, 2)
      .map((inst) => ({
        ...inst,
        sourceIds: [...inst.sourceIds],
      }));
    if (carriedInstitutions.length > 0) {
      nextD.institutions = [
        ...nextD.institutions,
        ...carriedInstitutions,
      ].slice(0, 5);
    }
  }

  const openPairs = new Set(
    prevState.corridors
      .filter((c) => c.built)
      .flatMap((c) => [`${c.from}->${c.to}`, `${c.to}->${c.from}`]),
  );
  for (const c of next.corridors) {
    if (openPairs.has(`${c.from}->${c.to}`)) {
      c.built = true;
    }
  }

  if (prevDef.factionCarryoverMap) {
    const carryoverDeltas = new Map<
      string,
      { patronageDelta: number; inertiaDelta: number }
    >();
    for (const prevF of prevState.factions) {
      const targetId = prevDef.factionCarryoverMap[prevF.id];
      if (!targetId) continue;
      carryoverDeltas.set(targetId, {
        patronageDelta: (prevF.patronageBias - 45) * 0.25,
        inertiaDelta: (prevF.institutionalInertia - 45) * 0.25,
      });
    }
    for (const nextF of next.factions) {
      const delta = carryoverDeltas.get(nextF.id);
      if (delta) {
        nextF.patronageBias = round1(
          clamp(nextF.patronageBias + delta.patronageDelta, 5, 95),
        );
        nextF.institutionalInertia = round1(
          clamp(nextF.institutionalInertia + delta.inertiaDelta, 5, 95),
        );
      }
    }
  }

  const handoffEntry = {
    turn: 0,
    year: nextDef.startYear,
    kind: 'inflection' as const,
    headline: `Era ${nextDef.eraNumber} Begins: ${nextDef.turnZeroChronicle.headline}`,
    sociologicalNote: `Carried institutional endowment, governance posture, and spatial equity from ${prevDef.label}.`,
    keyDeltas: [
      `Starting Treasury: ${nextDef.currencySymbol}${nextDef.startingTreasury}`,
      `Legitimacy: ${Math.round(next.stewardLegitimacy)}`,
    ],
    activeCurrents: next.activeCurrents,
  };

  next.chronicle = [handoffEntry, ...prevState.chronicle.slice(0, 14)];
  carryLaws(prevState, next);
  return recalculateAll(next);
}
