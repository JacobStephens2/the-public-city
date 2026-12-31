import { residentsLabel } from '../sim/campaign';
import { formatSignedCurrency } from '../sim/eras';
import type {
  CurrencySymbol,
  District,
  DistrictId,
  GameState,
  StewardAction,
} from '../sim/types';

export type MetricDeltaKey =
  | 'landRent'
  | 'solidarity'
  | 'anomie'
  | 'plausibilityStructure'
  | 'publicSphere'
  | 'segregationIndex';

export interface MetricDelta {
  key: MetricDeltaKey;
  label: string;
  shortLabel: string;
  delta: number;
  positiveIsGood: boolean;
}

export interface ActionReceipt {
  id: number;
  actionType: StewardAction['type'];
  districtId: DistrictId | null;
  districtName: string;
  shortDistrictName: string;
  headline: string;
  mapCallout: string;
  costSummary: string;
  treasuryDelta: number;
  politicalCapitalDelta: number;
  metricDeltas: MetricDelta[];
  otherHighlights: string[];
  newInstitutionId: string | null;
  newInstitutionName: string | null;
  holmeReaction: string;
}

const METRIC_SPECS: {
  key: MetricDeltaKey;
  label: string;
  shortLabel: string;
  positiveIsGood: boolean;
}[] = [
  { key: 'solidarity', label: 'Solidarity', shortLabel: 'Sol', positiveIsGood: true },
  {
    key: 'plausibilityStructure',
    label: 'Plausibility',
    shortLabel: 'Plaus',
    positiveIsGood: true,
  },
  { key: 'anomie', label: 'Anomie', shortLabel: 'Anm', positiveIsGood: false },
  { key: 'publicSphere', label: 'Public Sphere', shortLabel: 'Sph', positiveIsGood: true },
  { key: 'landRent', label: 'Land Rent', shortLabel: 'Rent', positiveIsGood: false },
  {
    key: 'segregationIndex',
    label: 'Segregation',
    shortLabel: 'Seg',
    positiveIsGood: false,
  },
];

/** Strip historic parenthetical ward subtitles for compact cockpit labels. */
export function shortDistrictName(name: string): string {
  return name
    .replace(' (Shackamaxon)', '')
    .replace(' (Dock Ward)', '')
    .replace(' (Blockley)', '')
    .replace(' (The Neck)', '');
}

/** Format a signed integer delta using a crisp typographic minus sign. */
export function formatSignedDelta(delta: number): string {
  if (delta > 0) return `+${delta}`;
  if (delta < 0) return `−${Math.abs(delta)}`;
  return '0';
}

function titleCase(word: string): string {
  return word.charAt(0).toUpperCase() + word.slice(1);
}

function computeDistrictMetricDeltas(
  prev: District,
  next: District,
): MetricDelta[] {
  const deltas: MetricDelta[] = [];
  for (const spec of METRIC_SPECS) {
    const delta = Math.round(next[spec.key]) - Math.round(prev[spec.key]);
    if (delta !== 0) {
      deltas.push({
        key: spec.key,
        label: spec.label,
        shortLabel: spec.shortLabel,
        delta,
        positiveIsGood: spec.positiveIsGood,
      });
    }
  }
  return deltas;
}

function formatCostSummary(
  treasuryDelta: number,
  politicalCapitalDelta: number,
  currencySymbol: CurrencySymbol = '£',
): string {
  const parts: string[] = [];
  if (treasuryDelta !== 0) {
    parts.push(formatSignedCurrency(treasuryDelta, currencySymbol));
  }
  if (politicalCapitalDelta !== 0) {
    parts.push(
      `${politicalCapitalDelta < 0 ? '−' : '+'}${Math.abs(politicalCapitalDelta)} PC`,
    );
  }
  return parts.join(' · ') || 'No spend';
}

function avgCohortField(
  district: District,
  field: 'statusExclusion' | 'institutionalAccess',
): number {
  if (district.cohorts.length === 0) return 0;
  return (
    district.cohorts.reduce((sum, c) => sum + c[field], 0) /
    district.cohorts.length
  );
}

function compactMetricSummary(deltas: MetricDelta[], limit = 3): string {
  return deltas
    .slice(0, limit)
    .map((d) => `${d.shortLabel} ${formatSignedDelta(d.delta)}`)
    .join(' · ');
}

/**
 * Build a unified, factual summary of what a Steward Lever action changed
 * across treasury, district metrics, institutions, and the Era Guide's commentary.
 */
export function buildActionReceipt(
  prev: GameState,
  next: GameState,
  action: StewardAction,
  id: number,
): ActionReceipt {
  const treasuryDelta = next.treasury - prev.treasury;
  const politicalCapitalDelta = next.politicalCapital - prev.politicalCapital;
  const costSummary = formatCostSummary(
    treasuryDelta,
    politicalCapitalDelta,
    next.currencySymbol ?? '£',
  );

  if (action.type === 'civil-service-reform') {
    const legitimacyDelta =
      next.stewardLegitimacy - prev.stewardLegitimacy;
    const prevPatronage =
      prev.factions.reduce((s, f) => s + f.patronageBias, 0) /
      Math.max(1, prev.factions.length);
    const nextPatronage =
      next.factions.reduce((s, f) => s + f.patronageBias, 0) /
      Math.max(1, next.factions.length);
    const patronageDelta = Math.round(nextPatronage - prevPatronage);

    const prevInertia =
      prev.factions.reduce((s, f) => s + f.institutionalInertia, 0) /
      Math.max(1, prev.factions.length);
    const nextInertia =
      next.factions.reduce((s, f) => s + f.institutionalInertia, 0) /
      Math.max(1, next.factions.length);
    const inertiaDelta = Math.round(nextInertia - prevInertia);

    const otherHighlights: string[] = [];
    if (legitimacyDelta !== 0) {
      otherHighlights.push(`Legitimacy ${formatSignedDelta(legitimacyDelta)}`);
    }
    if (patronageDelta !== 0) {
      otherHighlights.push(
        `Faction Patronage ${formatSignedDelta(patronageDelta)}`,
      );
    }
    if (inertiaDelta !== 0) {
      otherHighlights.push(`Inertia ${formatSignedDelta(inertiaDelta)}`);
    }

    return {
      id,
      actionType: action.type,
      districtId: null,
      districtName: 'Philadelphia',
      shortDistrictName: 'City-Wide',
      headline: 'Enacted City-Wide Civil Service Reform',
      mapCallout: `Civil Service · Legitimacy ${formatSignedDelta(legitimacyDelta)}`,
      costSummary,
      treasuryDelta,
      politicalCapitalDelta,
      metricDeltas: [],
      otherHighlights,
      newInstitutionId: null,
      newInstitutionName: null,
      holmeReaction: `A worthy ordinance, Friend Steward. Civil Service Reform lifts city Legitimacy to ${next.stewardLegitimacy} and curbs private Faction patronage (${formatSignedDelta(patronageDelta)}), clearing the way for swifter public administration.`,
    };
  }

  if (action.type === 'build-corridor') {
    const corridor = next.corridors.find((c) => c.id === action.corridorId);
    const fromDistrict = corridor ? next.districts[corridor.from] : null;
    const toDistrict = corridor ? next.districts[corridor.to] : null;
    const prevFrom = corridor ? prev.districts[corridor.from] : null;
    const targetId = corridor?.from ?? null;
    const metricDeltas =
      prevFrom && fromDistrict
        ? computeDistrictMetricDeltas(prevFrom, fromDistrict)
        : [];
    const jobsGainFrom =
      prevFrom && fromDistrict ? fromDistrict.jobs - prevFrom.jobs : 0;

    const otherHighlights: string[] = [];
    if (corridor) {
      otherHighlights.push('Corridor Opened');
    }
    if (jobsGainFrom > 0 && fromDistrict && toDistrict) {
      otherHighlights.push(
        `${shortDistrictName(fromDistrict.name)} Jobs +${jobsGainFrom}`,
      );
    }

    return {
      id,
      actionType: action.type,
      districtId: targetId,
      districtName: corridor?.name ?? 'Transit Corridor',
      shortDistrictName: fromDistrict
        ? shortDistrictName(fromDistrict.name)
        : 'Corridor',
      headline: `Opened ${corridor?.name ?? 'Transit Corridor'}`,
      mapCallout: `${corridor?.name ?? 'Corridor'} Opened`,
      costSummary,
      treasuryDelta,
      politicalCapitalDelta,
      metricDeltas,
      otherHighlights,
      newInstitutionId: null,
      newInstitutionName: null,
      holmeReaction: corridor
        ? `Our draught grows closer-knit, Friend Steward. Opening ${corridor.name} joins ${shortDistrictName(fromDistrict?.name ?? corridor.from)} with ${shortDistrictName(toDistrict?.name ?? corridor.to)}, swelling trade, jobs, and cross-ward fellowship in the Public Sphere.`
        : 'The new transit corridor now binds neighboring wards together.',
    };
  }

  const districtId = action.districtId;
  const prevDistrict = prev.districts[districtId];
  const nextDistrict = next.districts[districtId];
  const shortName = shortDistrictName(nextDistrict.name);
  const metricDeltas = computeDistrictMetricDeltas(prevDistrict, nextDistrict);
  const metricSummary = compactMetricSummary(metricDeltas);

  if (action.type === 'found-institution') {
    const newInst =
      nextDistrict.institutions[nextDistrict.institutions.length - 1];
    const exclusionDelta = Math.round(
      avgCohortField(nextDistrict, 'statusExclusion') -
        avgCohortField(prevDistrict, 'statusExclusion'),
    );
    const otherHighlights = [
      `Civic Institutions ${prevDistrict.institutions.length} → ${nextDistrict.institutions.length}`,
    ];
    if (exclusionDelta !== 0) {
      otherHighlights.push(`Exclusion ${formatSignedDelta(exclusionDelta)}`);
    }

    const solDelta = metricDeltas.find((m) => m.key === 'solidarity')?.delta;
    const anmDelta = metricDeltas.find((m) => m.key === 'anomie')?.delta;
    const isWardClub = action.kind === 'ward-club';

    const holmeReaction = isWardClub
      ? `The ${newInst?.name ?? 'Ward Political Club'} is now chartered in ${shortName}, Friend Steward. Solidarity rises to ${Math.round(nextDistrict.solidarity)} (${formatSignedDelta(solDelta ?? 0)}), though partisan clubs narrow the open Public Sphere somewhat.`
      : `Well done, Friend Steward! Chartering ${newInst?.name ?? 'the institution'} anchors ${shortName}: Solidarity reaches ${Math.round(nextDistrict.solidarity)} (${formatSignedDelta(solDelta ?? 0)}), Plausibility strengthens to ${Math.round(nextDistrict.plausibilityStructure)}, and Anomie eases to ${Math.round(nextDistrict.anomie)} (${formatSignedDelta(anmDelta ?? 0)}). Inspect the updated ledger above.`;

    return {
      id,
      actionType: action.type,
      districtId,
      districtName: nextDistrict.name,
      shortDistrictName: shortName,
      headline: `Chartered ${newInst?.name ?? 'Civic Institution'}`,
      mapCallout: `+ Institution${metricSummary ? ` · ${metricSummary}` : ''}`,
      costSummary,
      treasuryDelta,
      politicalCapitalDelta,
      metricDeltas,
      otherHighlights,
      newInstitutionId: newInst?.id ?? null,
      newInstitutionName: newInst?.name ?? null,
      holmeReaction,
    };
  }

  if (action.type === 'invest-housing') {
    const housingDelta =
      nextDistrict.housingCapacity - prevDistrict.housingCapacity;
    const qualityDelta =
      Math.round(nextDistrict.housingQuality) -
      Math.round(prevDistrict.housingQuality);
    const otherHighlights = [`Homes for ${residentsLabel(next, housingDelta)} more`];
    if (qualityDelta !== 0) {
      otherHighlights.push(`Quality ${formatSignedDelta(qualityDelta)}`);
    }

    return {
      id,
      actionType: action.type,
      districtId,
      districtName: nextDistrict.name,
      shortDistrictName: shortName,
      headline: `Built Rowhouses in ${shortName}`,
      mapCallout: `Homes for ${residentsLabel(next, housingDelta)} more${metricSummary ? ` · ${metricSummary}` : ''}`,
      costSummary,
      treasuryDelta,
      politicalCapitalDelta,
      metricDeltas,
      otherHighlights,
      newInstitutionId: null,
      newInstitutionName: null,
      holmeReaction: `Sound masonry work in ${shortName}, Friend Steward. Adding +${housingDelta} Housing eases Land Rent to ${Math.round(nextDistrict.landRent)} and lifts Housing Quality to ${Math.round(nextDistrict.housingQuality)}/100 for working families.`,
    };
  }

  if (action.type === 'curb-exclusion') {
    const exclusionDelta = Math.round(
      avgCohortField(nextDistrict, 'statusExclusion') -
        avgCohortField(prevDistrict, 'statusExclusion'),
    );
    const accessDelta = Math.round(
      avgCohortField(nextDistrict, 'institutionalAccess') -
        avgCohortField(prevDistrict, 'institutionalAccess'),
    );
    const otherHighlights: string[] = [];
    if (exclusionDelta !== 0) {
      otherHighlights.push(`Exclusion ${formatSignedDelta(exclusionDelta)}`);
    }
    if (accessDelta !== 0) {
      otherHighlights.push(`Access ${formatSignedDelta(accessDelta)}`);
    }

    return {
      id,
      actionType: action.type,
      districtId,
      districtName: nextDistrict.name,
      shortDistrictName: shortName,
      headline: `Opened Guilds & Trades in ${shortName}`,
      mapCallout: `Exclusion ${formatSignedDelta(exclusionDelta)}${metricSummary ? ` · ${metricSummary}` : ''}`,
      costSummary,
      treasuryDelta,
      politicalCapitalDelta,
      metricDeltas,
      otherHighlights,
      newInstitutionId: null,
      newInstitutionName: null,
      holmeReaction: `A fair opening of the gates in ${shortName}, Friend Steward. Opening guilds and trades lowers Cohort Exclusion (${formatSignedDelta(exclusionDelta)}) and widens the Public Sphere to ${Math.round(nextDistrict.publicSphere)}.`,
    };
  }

  // shift-governance-mode
  const modeLabel = titleCase(action.mode);
  const delayedByInertia = nextDistrict.policingMode !== action.mode;
  const otherHighlights = [
    delayedByInertia
      ? `Shifting toward ${modeLabel} (inertia holds ${titleCase(nextDistrict.policingMode)})`
      : `Mode now ${modeLabel}`,
  ];
  if (action.mode === 'disciplinary') {
    otherHighlights.push('Order Factions Legitimacy +3');
    otherHighlights.push('Blocks local street-strain events');
  }

  return {
    id,
    actionType: action.type,
    districtId,
    districtName: nextDistrict.name,
    shortDistrictName: shortName,
    headline: `Governance Mode → ${modeLabel}`,
    mapCallout: `Mode → ${modeLabel}${metricSummary ? ` · ${metricSummary}` : ''}`,
    costSummary,
    treasuryDelta,
    politicalCapitalDelta,
    metricDeltas,
    otherHighlights,
    newInstitutionId: null,
    newInstitutionName: null,
    holmeReaction: delayedByInertia
      ? `Your decree sets ${shortName} toward ${modeLabel} governance, Friend Steward, though Faction inertia keeps ${titleCase(nextDistrict.policingMode)} rules active until the coming reckoning.`
      : `${shortName} now operates under ${modeLabel} governance, Friend Steward${metricSummary ? ` (${metricSummary})` : ''}.`,
  };
}

/**
 * Returns true when at least one legal Lever action remains this turn
 * given current Treasury, Political Capital, and blocking game state.
 */
export function hasAnyAvailableLever(state: GameState): boolean {
  if (
    state.failure ||
    state.pendingInflection ||
    state.eraComplete ||
    state.politicalCapital < 1
  ) {
    return false;
  }

  // Cheapest Civic Institution ('ward-club') costs £18 + 1 PC
  if (state.treasury >= 18) return true;
  // Build Rowhouses costs £26 + 1 PC; Curb Exclusion costs £18 + 2 PC; Reform costs £30 + 2 PC
  if (state.treasury >= 26) return true;
  if (state.politicalCapital >= 2 && state.treasury >= 18) return true;

  // Unbuilt, unlocked Transit Corridor costing <= treasury + 1 PC
  if (
    state.corridors.some(
      (c) => !c.built && state.year >= c.unlockYear && state.treasury >= c.buildCost,
    )
  ) {
    return true;
  }

  // Shifting Governance Mode costs £0 + 1 PC if any alternate mode is unselected
  const modes = ['sovereign', 'disciplinary', 'biopolitical'] as const;
  return Object.values(state.districts).some((d) =>
    modes.some((m) => d.targetPolicingMode !== m || d.policingMode !== m),
  );
}

