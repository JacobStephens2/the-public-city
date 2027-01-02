import type { CampaignRecord } from './campaign/types';
import type { Household } from './households/types';
import type { IncidentRecord } from './incidents/types';
import type { Law } from './laws/types';

export type EraId = 'era1' | 'era2' | 'era3' | 'era4';

export type CurrencySymbol = '£' | '$';

export type DistrictId =
  | 'old-city'
  | 'center-square'
  | 'southwark'
  | 'moyamensing'
  | 'northern-liberties'
  | 'kensington'
  | 'spring-garden'
  | 'germantown'
  | 'frankford'
  | 'manayunk'
  | 'west-philly'
  | 'passyunk';

export type SocialClass =
  | 'proprietor-merchant'
  | 'artisan-yeoman'
  | 'wage-laborer'
  | 'precarious-poor';

export type CivicInstitutionKind =
  | 'meetinghouse'
  | 'church'
  | 'mutual-aid'
  | 'guild'
  | 'school'
  | 'ward-club'
  | 'public-health'
  | 'press';

export type GovernanceMode = 'sovereign' | 'disciplinary' | 'biopolitical';

export type SociologicalLens =
  | 'flourishing'
  | 'material'
  | 'cohesion'
  | 'power'
  | 'sorting';

export type TransitCorridorKind =
  | 'river-ferry'
  | 'turnpike'
  | 'canal'
  | 'rail-horsecar'
  | 'streetcar'
  | 'subway-el'
  | 'regional-rail'
  | 'expressway'
  | 'brt-greenway';

export type JurisdictionType =
  | 'city'
  | 'county-independent'
  | 'lenape-treaty';

export type SourceCategory =
  | 'sociology'
  | 'economics'
  | 'flourishing'
  | 'philadelphia-history'
  | 'game-design';

export interface SourceEntry {
  id: string;
  title: string;
  author: string;
  year: string;
  category: SourceCategory;
  citation: string;
  identifier: string;
  url: string;
  provenance: string;
  howUsedInSim: string;
}

/**
 * Evolving Axelrod-style cultural feature vector (values 0..3).
 * Traits are NOT fixed onto origins; they drift through contact and institutions.
 */
export interface CulturalVector {
  economicEthos: number; // 0: agrarian/commons <-> 3: commercial/industrial market
  civicOrder: number; // 0: autonomous/mutualist <-> 3: hierarchical/centralized
  confessionalOpenness: number; // 0: tight enclave <-> 3: pluralist/universalist
  communalTies: number; // 0: individualized contract <-> 3: dense mutual obligation
}

export interface FlourishingBreakdown {
  materialSecurity: number; // 0..100
  bodilyHealth: number; // 0..100
  socialBelonging: number; // 0..100
  dignityInclusion: number; // 0..100
  civicVoice: number; // 0..100
  overall: number; // 0..100 weighted humanist index
}

export interface Cohort {
  id: string;
  districtId: DistrictId;
  label: string;
  origin: string;
  religionWorldview: string;
  socialClass: SocialClass;
  population: number;
  culturalVector: CulturalVector;
  wages: number; // index 0..100
  rentBurden: number; // 0..100 (rent relative to wages)
  statusExclusion: number; // 0..100 (Weber/Tilly/Memmi closure against this cohort)
  institutionalAccess: number; // 0..100
  politicalAlignment: string; // FactionId
  /** 0..100, share of adults who may vote. Absent in older saves. */
  franchise?: number;
  /** What standing Laws, and conditions unlike the usual for the year, add to each part of this Cohort's Flourishing. */
  underLaw?: Partial<Record<Exclude<keyof FlourishingBreakdown, 'overall'>, number>>;
  flourishing: FlourishingBreakdown;
}

export interface CivicInstitution {
  id: string;
  districtId: DistrictId;
  name: string;
  kind: CivicInstitutionKind;
  strength: number; // 0..100
  inclusivity: number; // 0..100 (higher = builds crosscutting circles across origins)
  upkeep: number;
  sourceIds: string[];
}

export interface Faction {
  id: string;
  name: string;
  orientation: string;
  power: number; // 0..100
  legitimacy: number; // 0..100 (support for Steward)
  patronageBias: number; // 0..100 (Weber patrimonial vs rational-legal)
  institutionalInertia: number; // 0..100 (Foucault apparatus resistance)
  favoredMode: GovernanceMode;
}

export interface TransitCorridor {
  id: string;
  name: string;
  from: DistrictId;
  to: DistrictId;
  kind: TransitCorridorKind;
  capacity: number; // 0..100
  built: boolean;
  buildCost: number;
  unlockYear: number;
}

export interface District {
  id: DistrictId;
  name: string;
  historicalNote: string;
  svgPath: string;
  labelPos: { x: number; y: number };
  settled: boolean;
  jurisdiction: JurisdictionType;
  distanceFromCore: number; // 0..5 for Alonso-Muth-Mills bid-rent
  jobs: number;
  marSpecialization: number; // 0..100
  jacobsDiversity: number; // 0..100
  housingCapacity: number;
  housingQuality: number; // 0..100 (Forrester aging chain)
  landRent: number; // 0..100
  anomie: number; // 0..100 (Durkheim)
  solidarity: number; // 0..100 (Durkheim/Du Bois)
  plausibilityStructure: number; // 0..100 (Berger)
  publicSphere: number; // 0..100 (crosscutting deliberation)
  policingMode: GovernanceMode; // Foucault sovereign / disciplinary / biopolitical
  targetPolicingMode: GovernanceMode;
  segregationIndex: number; // 0..100 (Schelling concentration / polarization)
  cohorts: Cohort[];
  institutions: CivicInstitution[];
  civics?: DistrictCivics;
}

export interface HistoricalCurrent {
  id: string;
  title: string;
  startYear: number;
  endYear: number;
  summary: string;
  sourceIds: string[];
  migrationPulse: number;
  tradePulse: number;
  industrialPulse: number;
}

export interface InflectionOption {
  id: string;
  label: string;
  summary: string;
  modeTag: GovernanceMode | 'pluralist';
  sociologicalTradeoff: string;
  treasuryDelta: number;
  politicalCapitalDelta: number;
}

export interface InflectionPoint {
  id: string;
  year: number;
  title: string;
  prompt: string;
  standpoints: { cohortLabel: string; argument: string }[];
  sourceIds: string[];
  options: InflectionOption[];
  resolvedOptionId?: string;
}

export interface StreetVoice {
  id: string;
  districtId: DistrictId;
  cohortId: string;
  cohortLabel: string;
  quote: string;
  source: 'sim' | 'ai';
  triggerTag: string;
}

export interface TurnSummary {
  turn: number;
  year: number;
  kind?: 'turn' | 'inflection';
  headline: string;
  sociologicalNote: string;
  keyDeltas: string[];
  activeCurrents: string[];
}

export interface CityPortrait {
  archetype: string;
  summary: string;
  meanFlourishing: number; // 0..100
  equityFloor: number; // lowest cohort flourishing 0..100
  equityGap: number; // max - min cohort flourishing
  solidarityIndex: number;
  stewardLegitimacy: number;
  bureaucraticRationality: number; // 0 = patrimonial machine, 100 = rational-legal
}

export interface FailureState {
  id: 'insolvency' | 'anomic-breakdown' | 'legitimacy-collapse';
  title: string;
  description: string;
  year: number;
}

export type StewardAction =
  | {
      type: 'found-institution';
      districtId: DistrictId;
      kind: CivicInstitutionKind;
      name?: string;
    }
  | {
      type: 'build-corridor';
      corridorId: string;
    }
  | {
      type: 'shift-governance-mode';
      districtId: DistrictId;
      mode: GovernanceMode;
    }
  | {
      type: 'invest-housing';
      districtId: DistrictId;
    }
  | {
      type: 'curb-exclusion';
      districtId: DistrictId;
    }
  | {
      type: 'civil-service-reform';
    };

export interface TurnMigrationFlow {
  fromId: DistrictId;
  toId: DistrictId;
  amount: number;
  cohortLabel: string;
}

export type AutonomousEventKind =
  | 'grassroots'
  | 'faction'
  | 'boom'
  | 'tension';

export interface AutonomousCivicEvent {
  id: string;
  districtId: DistrictId;
  kind: AutonomousEventKind;
  headline: string;
  detail: string;
  deltaLabel: string;
}

/** Civic conditions the laws act on, 0..100. Absent in saves made before laws existed. */
export interface DistrictCivics {
  /** Freedom from crime, riot and official violence. */
  safety: number;
  /** Clean water, streets and air. */
  sanitation: number;
  /** Schooling and reading. */
  learning: number;
  /** Share of households owning their home or land. */
  ownership: number;
}

export interface GameState {
  laws?: Law[];
  households?: Household[];
  incidents?: IncidentRecord;
  /** Difficulty and the memory of the whole campaign. Absent in older saves. */
  campaign?: CampaignRecord;
  petitions?: PetitionRecord;
  seed: number;
  rngState: number;
  turn: number;
  year: number;
  eraId: EraId;
  era: 1 | 2 | 3 | 4;
  eraLabel: string;
  currencySymbol: CurrencySymbol;
  treasury: number;
  politicalCapital: number;
  maxPoliticalCapital: number;
  stewardLegitimacy: number; // 0..100
  consolidated1854: boolean;
  eraFlags: Record<string, boolean | string>;
  actionsTakenThisTurn: number;
  districts: Record<DistrictId, District>;
  corridors: TransitCorridor[];
  factions: Faction[];
  activeCurrents: string[];
  pendingInflection: InflectionPoint | null;
  resolvedInflections: string[];
  chronicle: TurnSummary[];
  lastTurnMigrations: TurnMigrationFlow[];
  lastTurnEvents: AutonomousCivicEvent[];
  streetVoices: Record<DistrictId, StreetVoice[]>;
  portrait: CityPortrait;
  failure: FailureState | null;
  eraComplete: boolean;
}

export interface EraMilestoneHook {
  year: number;
  apply: (state: GameState) => void;
}

export type EraInflectionResolver = (
  state: GameState,
  inflectionId: string,
  optionId: string,
) => void;

export interface EraSimDefinition {
  id: EraId;
  eraNumber: 1 | 2 | 3 | 4;
  label: string;
  startYear: number;
  endYear: number;
  yearsPerTurn: number;
  currencySymbol: CurrencySymbol;
  startingTreasury: number;
  startingPoliticalCapital: number;
  maxPoliticalCapital: number;
  startingLegitimacy: number;
  defaultSeed: number;
  turnZeroChronicle: Omit<TurnSummary, 'turn' | 'year' | 'activeCurrents'>;
  failureTitles?: Partial<Record<FailureState['id'], string>>;
  incumbentClosureFactionIds: string[];
  coreGrowthDistrictIds: DistrictId[];
  historicalCurrents: HistoricalCurrent[];
  inflectionPoints: InflectionPoint[];
  milestoneHooks: EraMilestoneHook[];
  resolveInflection: EraInflectionResolver;
  createInitialDistricts: () => Record<DistrictId, District>;
  createInitialCorridors: () => TransitCorridor[];
  createInitialFactions: () => Faction[];
  nextEraId: EraId | null;
  factionCarryoverMap?: Record<string, string>;
}

export type PetitionMeasure = 'bodilyHealth' | 'civicVoice' | 'socialBelonging';

export interface Petition {
  urgent?: boolean;
  districtId: DistrictId;
  measure: PetitionMeasure;
  baseline: number;
  target: number;
  deadline: number;
  grant: number;
}

export interface PetitionResult extends Petition {
  year: number;
  value: number;
  kept: boolean;
  legitimacyDelta?: number;
}

export interface PetitionRecord {
  // Urgent alternatives share one deadline. Picking one replaces both with active.
  urgentOffers?: Petition[];
  active?: Petition;
  results: PetitionResult[];
}
