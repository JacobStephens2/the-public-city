import { useId, useState } from 'react';
import { formatCurrency } from '../sim/eras';
import type {
  CivicInstitutionKind,
  CurrencySymbol,
  District,
  GameState,
  GovernanceMode,
  StewardAction,
  TransitCorridor,
} from '../sim/types';
import { type ActionReceipt, formatSignedDelta, shortDistrictName } from './actionFeedback';
import {
  interestTriggerProps,
  LeverPopoverCard,
  type LeverPopoverSpec,
} from './LeverPopover';

function dismissLeverPopovers(): void {
  if (typeof document === 'undefined') return;
  document.querySelectorAll('.lever-popover').forEach((el) => {
    try {
      (el as HTMLElement & { hidePopover?: () => void }).hidePopover?.();
    } catch {
      // Ignore if already closed or unsupported
    }
  });
}

interface StewardControlsProps {
  state: GameState;
  district: District;
  open?: boolean;
  highlightCharter?: boolean;
  readyToAdvanceTurn?: boolean;
  recentAction?: ActionReceipt | null;
  onOpen?: () => void;
  onClose?: () => void;
  onAdvanceTurn?: () => void;
  onDismissRecentAction?: () => void;
  onAction: (action: StewardAction) => void;
}

interface InstitutionOptionSpec {
  kind: CivicInstitutionKind;
  shortLabel: string;
  label: string;
  cost: number;
  upkeep: number;
  inclusivity: number;
  summary: string;
  impacts: string[];
}

function formatInstImpacts(opt: InstitutionOptionSpec, sym: CurrencySymbol): string[] {
  return opt.impacts.map((line) => line.replaceAll('£', sym));
}

const INSTITUTION_OPTIONS: InstitutionOptionSpec[] = [
  {
    kind: 'mutual-aid',
    shortLabel: 'Mutual-Aid',
    label: 'Mutual-Aid Society',
    cost: 24,
    upkeep: 4,
    inclusivity: 78,
    summary:
      'Durkheim & Du Bois: Cooperative sick-relief, burial aid, and mutual credit binding immigrant and Black households against anomie.',
    impacts: [
      'Solidarity +10 · Plausibility +9 · Anomie −9',
      'Public Sphere +8 · Cohort Access +8 · Exclusion −4',
      'Inclusivity 78/100 · Ongoing upkeep ~£2.1/turn',
    ],
  },
  {
    kind: 'school',
    shortLabel: 'Civic School',
    label: 'Public & Civic School',
    cost: 28,
    upkeep: 5,
    inclusivity: 76,
    summary:
      'Sen, Nussbaum & Simmel: Neighborhood school cultivating literacy, mixed-cohort acquaintance, and equal civic standing.',
    impacts: [
      'Solidarity +10 · Plausibility +9 · Anomie −9',
      'Public Sphere +8 · Cohort Access +8 · Exclusion −4',
      'Inclusivity 76/100 · Ongoing upkeep ~£2.6/turn',
    ],
  },
  {
    kind: 'public-health',
    shortLabel: 'Sanitation',
    label: 'Sanitation & Dispensary',
    cost: 30,
    upkeep: 5,
    inclusivity: 80,
    summary:
      'Foucault & 1793 Yellow Fever response: Clean wells, dispensary medicine, and street sanitation protecting every ward resident.',
    impacts: [
      'Solidarity +10 · Plausibility +9 · Anomie −9',
      'Public Sphere +8 · Cohort Access +8 · Exclusion −4',
      'Highest inclusivity (80/100) · Ongoing upkeep ~£2.6/turn',
    ],
  },
  {
    kind: 'press',
    shortLabel: 'Reading Room',
    label: 'Broadside & Reading Room',
    cost: 22,
    upkeep: 4,
    inclusivity: 72,
    summary:
      'Berger & Luckmann: Neighborhood printing press and coffeehouse reading room sustaining shared civic reality and open debate.',
    impacts: [
      'Solidarity +10 · Plausibility +9 · Anomie −9',
      'Public Sphere +8 · Cohort Access +8 · Exclusion −4',
      'Most affordable inclusive charter (£22) · Upkeep ~£2.1/turn',
    ],
  },
  {
    kind: 'guild',
    shortLabel: 'Guild Hall',
    label: 'Artisans Guild Hall',
    cost: 26,
    upkeep: 4,
    inclusivity: 46,
    summary:
      'Weber & Tilly: Craft brotherhood upholding trade standards and master-apprentice solidarity with closed insider boundaries.',
    impacts: [
      'Solidarity +10 · Plausibility +9 · Anomie −9',
      'Closed membership (Inclusivity 46): does not raise Public Sphere or lower Exclusion',
      'Ongoing upkeep ~£2.1/turn',
    ],
  },
  {
    kind: 'ward-club',
    shortLabel: 'Ward Club',
    label: 'Ward Political Club',
    cost: 18,
    upkeep: 3,
    inclusivity: 38,
    summary:
      'Weberian machine politics: Fast electoral patronage loyalty and cheap ward organization at the cost of open civic debate.',
    impacts: [
      'Solidarity +4 · Anomie −3',
      'Public Sphere −2 (narrower open debate)',
      'All Factions Patronage +4 · Inertia +2 · Upkeep ~£1.6/turn',
    ],
  },
];

const GOVERNANCE_MODE_INFO: Record<
  GovernanceMode,
  {
    title: string;
    upkeepLabel: string;
    summary: string;
    impacts: string[];
  }
> = {
  sovereign: {
    title: 'Sovereign Governance',
    upkeepLabel: 'Lowest policing upkeep (0.42×/pop)',
    summary:
      'Foucault: Traditional charter magistrates and night watch maintaining customary order with minimal fiscal overhead.',
    impacts: [
      'Preserves current Public Sphere & Cohort Exclusion unchanged',
      'No automatic housing-quality repair each turn',
      'Switchable later in any ward (1 Political Capital)',
    ],
  },
  disciplinary: {
    title: 'Disciplinary Governance',
    upkeepLabel: '£0 upfront · Highest upkeep (0.85×/pop)',
    summary:
      'Foucault: Tightened street surveillance, curfews, and magistrate patrols—an immediate coercive brake on disorder at a steep cost to dignity and civic freedom.',
    impacts: [
      'Upside: Activates immediately (bypasses Faction inertia) · District Anomie −6 now & −7 target/Turn',
      'Upside: Suppresses autonomous street-strain eruptions here · +3 Legitimacy with order-aligned Factions',
      'Cost: Public Sphere −4 · non-merchant Exclusion +4 (−8 Dignity if >25) · All Factions Inertia +2',
    ],
  },
  biopolitical: {
    title: 'Biopolitical Governance',
    upkeepLabel: 'Moderate policing upkeep (0.70×/pop)',
    summary:
      'Foucault: Civic hygiene boards, sanitation oversight, and population-wide housing & health administration.',
    impacts: [
      'Ongoing: +1.1 Housing Quality per Turn in this District',
      'Supports Cohort Bodily Health against overcrowding decay',
      'Switchable later in any ward (1 Political Capital)',
    ],
  },
};

export function StewardControls({
  state,
  district,
  open = true,
  highlightCharter = false,
  readyToAdvanceTurn = false,
  recentAction = null,
  onOpen,
  onClose,
  onAdvanceTurn,
  onDismissRecentAction,
  onAction,
}: StewardControlsProps) {
  const uid = useId();
  const sym = state.currencySymbol ?? '£';
  const [instKind, setInstKind] = useState<CivicInstitutionKind>('mutual-aid');
  const selectedInst = INSTITUTION_OPTIONS.find((o) => o.kind === instKind)!;
  const avgInertia =
    state.factions.reduce((s, f) => s + f.institutionalInertia, 0) /
    Math.max(1, state.factions.length);

  const connectedCorridors: TransitCorridor[] = state.corridors.filter(
    (c) =>
      !c.built &&
      state.year >= c.unlockYear &&
      (c.from === district.id || c.to === district.id),
  );

  const disabled = Boolean(
    state.failure || state.pendingInflection || state.eraComplete,
  );
  const charterDisabled =
    disabled ||
    state.treasury < selectedInst.cost ||
    state.politicalCapital < 1;
  const housingDisabled =
    disabled || state.treasury < 26 || state.politicalCapital < 1;
  const exclusionDisabled =
    disabled || state.treasury < 18 || state.politicalCapital < 2;
  const reformDisabled =
    disabled || state.treasury < 30 || state.politicalCapital < 2;

  const charterSpec: LeverPopoverSpec = {
    id: `${uid}-charter`,
    title: `Charter ${selectedInst.label}`,
    natureBadge: 'Immediate Decree · Ongoing Upkeep',
    natureTone: 'decree',
    costLabel: `${formatCurrency(selectedInst.cost, sym)} · 1 PC`,
    upkeepLabel: `Upkeep ~${sym}${(selectedInst.upkeep * 0.52).toFixed(1)}/turn`,
    summary:
      selectedInst.kind === 'ward-club'
        ? 'Partisan ward machine anchoring loyalist Solidarity while trading away open civic deliberation.'
        : 'Durkheim, Berger & Du Bois: Mediating civic institution buffering Anomie and strengthening shared Plausibility.',
    impacts:
      selectedInst.kind === 'ward-club'
        ? [
            'Solidarity +4 · Anomie −3 · Public Sphere −2',
            'All Factions Patronage +4 · Inertia +2',
          ]
        : selectedInst.inclusivity >= 65
          ? [
              'Solidarity +10 · Plausibility +9 · Anomie −9',
              'Public Sphere +8 · Cohort Access +8 · Exclusion −4',
            ]
          : [
              'Solidarity +10 · Plausibility +9 · Anomie −9',
              `Moderate inclusivity (${selectedInst.inclusivity}/100)`,
            ],
    statusNote: `Clicking spends ${formatCurrency(selectedInst.cost, sym)} & 1 PC immediately in ${district.name}.`,
  };

  const housingSpec: LeverPopoverSpec = {
    id: `${uid}-housing`,
    title: 'Build Rowhouses',
    natureBadge: 'Immediate Decree · Permanent Capacity',
    natureTone: 'decree',
    costLabel: `${formatCurrency(26, sym)} · 1 PC`,
    summary:
      'Marx, Harvey & Forrester: Adds brick rowhouse stock in this ward to relieve crowding and wage-to-rent pressure.',
    impacts: [
      'Housing Capacity +110 · Housing Quality +12',
      'Land Rent −4 immediately',
    ],
    statusNote: `Clicking spends ${formatCurrency(26, sym)} & 1 PC immediately in ${district.name}.`,
  };

  const exclusionSpec: LeverPopoverSpec = {
    id: `${uid}-exclusion`,
    title: 'Open Guilds & Trades',
    natureBadge: 'Immediate Decree · Spend',
    natureTone: 'decree',
    costLabel: `${formatCurrency(18, sym)} · 2 PC`,
    summary:
      'Tilly & Memmi: Breaks "social closure"—entrenched monopolies and legal barriers that shut immigrant or minority Cohorts out of skilled trades and civic offices.',
    impacts: [
      'District Cohorts: Exclusion −12 · Institutional Access +7',
      'Public Sphere +7 · Incumbent Closure Legitimacy −4',
    ],
    statusNote: `Clicking spends ${formatCurrency(18, sym)} & 2 PC immediately in ${district.name}.`,
  };

  const reformSpec: LeverPopoverSpec = {
    id: `${uid}-reform`,
    title: 'City-Wide Civil Service Reform',
    natureBadge: 'Immediate Decree · Spend',
    natureTone: 'decree',
    costLabel: `${formatCurrency(30, sym)} · 2 PC`,
    summary:
      'Weber: Replaces personal Faction patronage with rational-legal administration across every ward in Philadelphia.',
    impacts: [
      'All Factions Patronage −10 (curbs exclusion drift)',
      'All Factions Inertia −6 (faster Governance Mode shifts)',
      'Steward Legitimacy +4 (boosts tax yield & PC refill)',
    ],
    statusNote:
      `One-way city-wide decree: clicking spends ${formatCurrency(30, sym)} & 2 PC immediately (repeatable later if funds & PC permit).`,
  };

  if (!open) {
    return (
      <div
        role="region"
        aria-label="Restore Levers"
        className="shrink-0 flex items-center justify-between gap-2 rounded-lg border border-[#cfc3ab] bg-[#faf6ed] px-2.5 py-1.5 shadow-sm"
      >
        <div className="min-w-0 truncate text-xs font-atlas font-semibold text-[#1f1c18]">
          Levers · {shortDistrictName(district.name)}{' '}
          <span
            className={`font-sans text-[11px] font-normal ${
              state.politicalCapital === 0 ? 'font-semibold text-[#943724]' : 'text-[#585046]'
            }`}
          >
            · PC {state.politicalCapital}/{state.maxPoliticalCapital}
          </span>
        </div>
        <div className="flex shrink-0 items-center gap-1.5">
          {readyToAdvanceTurn && onAdvanceTurn && (
            <button
              type="button"
              onClick={onAdvanceTurn}
              className="advance-turn-ready rounded bg-[#2c4c3e] px-2 py-0.5 text-[11px] font-semibold text-[#faf6ed] hover:bg-[#20392e] ring-1 ring-[#9b7034] cursor-pointer whitespace-nowrap"
            >
              End Turn (+2 yrs) →
            </button>
          )}
          {onOpen && (
            <button
              type="button"
              onClick={onOpen}
              className={`rounded border border-[#2c4c3e] bg-[#e6f1ea] px-2.5 py-0.5 text-[11px] font-semibold text-[#1f3b2e] hover:bg-[#d5e7dc] cursor-pointer ${highlightCharter ? 'ring-2 ring-offset-2 ring-[#9b7034]' : ''}`}
            >
              Show Levers
            </button>
          )}
        </div>
      </div>
    );
  }

  return (
    <section
      aria-label="Levers"
      className="levers-group h-full overflow-y-auto cockpit-scroll rounded-lg border border-[#cfc3ab] bg-[#faf6ed] p-2.5 shadow-sm space-y-2"
    >
      <div className="flex items-center justify-between gap-2 border-b border-[#e2d7c1] pb-1">
        <h3 className="font-atlas text-xs font-bold uppercase tracking-wide text-[#1f1c18] truncate">
          Levers · {district.name}
        </h3>
        <div className="flex shrink-0 items-center gap-1.5">
          <span
            className={`text-[11px] cursor-help ${
              state.politicalCapital === 0
                ? 'font-semibold text-[#943724]'
                : 'text-[#585046]'
            }`}
            title="Political Capital (PC) limits how many decrees a Steward can enact before advancing turns."
          >
            Political Capital: <strong>{state.politicalCapital}</strong>/{state.maxPoliticalCapital}
          </span>
          {onClose && (
            <button
              type="button"
              onClick={onClose}
              aria-label="Hide Levers"
              className="rounded border border-[#cfc3ab] bg-[#f4efe4] px-1.5 py-0.5 text-[10px] text-[#585046] hover:bg-[#e5dcc9] cursor-pointer"
            >
              Hide
            </button>
          )}
        </div>
      </div>

      {readyToAdvanceTurn && (
        <div
          role="region"
          aria-label="Ready to advance turn"
          className="flex items-center justify-between gap-2 rounded border border-[#b78c3a] border-l-4 border-l-[#9b7034] bg-[#f8f0dc] px-2 py-1.5 text-[11px] text-[#3a2a12]"
        >
          <div className="min-w-0 leading-tight">
            <div className="font-semibold text-[#1f1c18]">
              No Political Capital left
            </div>
            <div className="text-[10px] text-[#58472e]">
              Advance time to collect taxes &amp; refill +2–3 PC.
            </div>
          </div>
          {onAdvanceTurn && (
            <button
              type="button"
              onClick={onAdvanceTurn}
              className="advance-turn-ready shrink-0 rounded bg-[#2c4c3e] px-2.5 py-1 text-[11px] font-semibold text-[#faf6ed] hover:bg-[#20392e] ring-1 ring-[#9b7034] cursor-pointer whitespace-nowrap"
            >
              End Turn (+2 yrs) →
            </button>
          )}
        </div>
      )}

      {recentAction && (
        <div
          key={recentAction.id}
          role="status"
          aria-live="polite"
          className="animate-metric-flash rounded border border-[#9cb9a8] border-l-4 border-l-[#26473a] bg-[#e6f1ea] px-2 py-1.5 text-[11px] text-[#1a3428]"
        >
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0 font-semibold leading-snug">
              <span aria-hidden="true">✓ </span>
              {recentAction.headline}{' '}
              <span className="font-mono-data text-[10px] font-normal text-[#3b5245]">
                ({recentAction.costSummary})
              </span>
            </div>
            {onDismissRecentAction && (
              <button
                type="button"
                onClick={onDismissRecentAction}
                aria-label="Dismiss action receipt"
                className="shrink-0 rounded px-1 text-[11px] leading-none text-[#3b5245] hover:bg-[#d5e7dc] cursor-pointer"
              >
                ×
              </button>
            )}
          </div>
          {(recentAction.metricDeltas.length > 0 ||
            recentAction.otherHighlights.length > 0) && (
            <div className="mt-1 flex flex-wrap gap-1">
              {recentAction.metricDeltas.map((m) => {
                const good = (m.delta > 0) === m.positiveIsGood;
                return (
                  <span
                    key={m.key}
                    className={`rounded px-1.5 py-0.5 text-[10px] font-medium font-mono-data ${
                      good
                        ? 'bg-[#d5e7dc] text-[#1a3428]'
                        : 'bg-[#f4ddd6] text-[#7a2a19]'
                    }`}
                  >
                    {m.label} {formatSignedDelta(m.delta)}
                  </span>
                );
              })}
              {recentAction.otherHighlights.map((item) => (
                <span
                  key={item}
                  className="rounded bg-[#faf6ed] px-1.5 py-0.5 text-[10px] font-medium text-[#3a332b] border border-[#cad9cf]"
                >
                  {item}
                </span>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Found Civic Institution */}
      <div className="space-y-1.5">
        <div className="flex items-center justify-between gap-2">
          <span
            id={`${uid}-inst-label`}
            title="Durkheim, Berger & Du Bois: Hover each institution option below to compare its sociological effects before chartering."
            className="text-[11px] font-semibold uppercase tracking-wide text-[#585046] cursor-help"
          >
            Charter Civic Institution
          </span>
          <button
            type="button"
            aria-disabled={charterDisabled}
            onClick={() => {
              if (charterDisabled) return;
              dismissLeverPopovers();
              onAction({
                type: 'found-institution',
                districtId: district.id,
                kind: instKind,
              });
            }}
            {...interestTriggerProps(charterSpec.id)}
            className={`rounded bg-[#2c4c3e] px-2.5 py-0.5 text-xs font-medium text-[#faf6ed] hover:bg-[#223c31] aria-disabled:opacity-45 aria-disabled:cursor-not-allowed cursor-pointer ${
              highlightCharter ? 'ring-2 ring-[#2c4c3e] ring-offset-2 ring-offset-[#faf6ed]' : ''
            }`}
          >
            Charter
          </button>
          <LeverPopoverCard spec={charterSpec} />
        </div>
        <div
          role="group"
          aria-labelledby={`${uid}-inst-label`}
          className="levers-group grid grid-cols-2 gap-1"
        >
          {INSTITUTION_OPTIONS.map((opt) => {
            const active = instKind === opt.kind;
            const instOptSpec: LeverPopoverSpec = {
              id: `${uid}-inst-${opt.kind}`,
              title: opt.label,
              natureBadge:
                opt.inclusivity >= 65
                  ? `Inclusive Charter · ${opt.inclusivity}/100`
                  : `Closed / Machine Charter · ${opt.inclusivity}/100`,
              natureTone: opt.kind === 'ward-club' ? 'decree' : 'mode',
              costLabel: `${formatCurrency(opt.cost, sym)} · 1 PC`,
              upkeepLabel: `Upkeep ~${sym}${(opt.upkeep * 0.52).toFixed(1)}/turn`,
              summary: opt.summary,
              impacts: formatInstImpacts(opt, sym),
              statusNote: active
                ? charterDisabled
                  ? `Selected (${opt.label}) — ${state.treasury < opt.cost ? `requires ${formatCurrency(opt.cost, sym)}` : 'requires 1 Political Capital'} to charter in ${district.name}.`
                  : `Selected (${opt.label}) — click again or click Charter above to found in ${district.name} (${formatCurrency(opt.cost, sym)} · 1 PC).`
                : `Click to select ${opt.label}, then Charter in ${district.name}.`,
            };
            return (
              <div key={opt.kind} className="contents">
                <button
                  type="button"
                  aria-pressed={active}
                  aria-label={`${opt.label} (${formatCurrency(opt.cost, sym)})`}
                  onClick={() => {
                    if (active) {
                      if (charterDisabled) return;
                      dismissLeverPopovers();
                      onAction({
                        type: 'found-institution',
                        districtId: district.id,
                        kind: opt.kind,
                      });
                    } else {
                      setInstKind(opt.kind);
                    }
                  }}
                  {...interestTriggerProps(instOptSpec.id)}
                  className={`flex items-center justify-between gap-1 rounded border px-2 py-1 text-[11px] font-medium transition-colors cursor-pointer ${
                    active
                      ? 'border-[#2c4c3e] bg-[#2c4c3e] text-[#faf6ed]'
                      : 'border-[#cfc3ab] bg-[#f4efe4] text-[#1f1c18] hover:bg-[#e8dec9]'
                  }`}
                >
                  <span className="truncate">{opt.shortLabel}</span>
                  <span
                    className={`shrink-0 font-mono-data text-[10px] ${
                      active ? 'text-[#d8e9df]' : 'text-[#6c6257]'
                    }`}
                  >
                    {formatCurrency(opt.cost, sym)}
                  </span>
                </button>
                <LeverPopoverCard spec={instOptSpec} />
              </div>
            );
          })}
        </div>
      </div>

      {/* Foucault Governance Mode */}
      <div className="space-y-1">
        <div className="text-[11px] font-semibold uppercase tracking-wide text-[#585046]">
          Governance Mode · 1 Political Capital
        </div>
        <div className="grid grid-cols-3 gap-1.5">
          {(['sovereign', 'disciplinary', 'biopolitical'] as GovernanceMode[]).map(
            (mode) => {
              const active = district.targetPolicingMode === mode;
              const liveActive = district.policingMode === mode;
              const modeDisabled = disabled || active || state.politicalCapital < 1;
              const info = GOVERNANCE_MODE_INFO[mode];
              const modeSpec: LeverPopoverSpec = {
                id: `${uid}-mode-${mode}`,
                title: info.title,
                natureBadge: 'Switchable Mode',
                natureTone: 'mode',
                costLabel: `${formatCurrency(0, sym)} · 1 PC`,
                upkeepLabel: info.upkeepLabel.replaceAll('£', sym),
                summary: info.summary,
                impacts: info.impacts,
                statusNote: liveActive
                  ? `Currently active in ${district.name}.`
                  : active
                    ? `Transition already queued toward ${info.title} in ${district.name}.`
                    : avgInertia < 55 || mode === 'disciplinary'
                      ? `Click to spend 1 PC and switch immediately (switchable again anytime).`
                      : `Faction inertia is high (${Math.round(avgInertia)}/100): clicking spends 1 PC and queues transition across upcoming turns.`,
              };

              return (
                <div key={mode} className="contents">
                  <button
                    type="button"
                    aria-disabled={modeDisabled}
                    onClick={() => {
                      if (modeDisabled) return;
                      dismissLeverPopovers();
                      onAction({
                        type: 'shift-governance-mode',
                        districtId: district.id,
                        mode,
                      });
                    }}
                    {...interestTriggerProps(modeSpec.id)}
                    className={`rounded border px-2 py-1 text-xs capitalize cursor-pointer ${
                      active
                        ? 'border-[#1f1c18] bg-[#e2d7c1] font-semibold text-[#1f1c18] aria-disabled:opacity-75'
                        : 'border-[#cfc3ab] bg-[#f4efe4] text-[#3a332b] hover:bg-[#ebe3d2] aria-disabled:opacity-45'
                    } aria-disabled:cursor-not-allowed`}
                  >
                    {mode}
                  </button>
                  <LeverPopoverCard spec={modeSpec} />
                </div>
              );
            },
          )}
        </div>
      </div>

      {/* District Housing & Exclusion Reforms */}
      <div className="grid grid-cols-2 gap-1.5">
        <button
          type="button"
          aria-disabled={housingDisabled}
          onClick={() => {
            if (housingDisabled) return;
            dismissLeverPopovers();
            onAction({ type: 'invest-housing', districtId: district.id });
          }}
          {...interestTriggerProps(housingSpec.id)}
          className="rounded border border-[#cfc3ab] bg-[#f4efe4] px-2 py-1 text-left text-xs hover:bg-[#ebe3d2] aria-disabled:opacity-45 aria-disabled:cursor-not-allowed cursor-pointer"
        >
          <div className="font-semibold text-[#1f1c18] leading-tight">Build Rowhouses</div>
          <div className="text-[10px] text-[#585046]">{formatCurrency(26, sym)} · 1 PC · eases rent</div>
        </button>
        <LeverPopoverCard spec={housingSpec} />

        <button
          type="button"
          aria-disabled={exclusionDisabled}
          onClick={() => {
            if (exclusionDisabled) return;
            dismissLeverPopovers();
            onAction({ type: 'curb-exclusion', districtId: district.id });
          }}
          {...interestTriggerProps(exclusionSpec.id)}
          className="rounded border border-[#cfc3ab] bg-[#f4efe4] px-2 py-1 text-left text-xs hover:bg-[#ebe3d2] aria-disabled:opacity-45 aria-disabled:cursor-not-allowed cursor-pointer"
        >
          <div className="font-semibold text-[#1f1c18] leading-tight">Open Guilds &amp; Trades</div>
          <div className="text-[10px] text-[#585046]">{formatCurrency(18, sym)} · 2 PC · lowers exclusion</div>
        </button>
        <LeverPopoverCard spec={exclusionSpec} />
      </div>

      {/* City-Wide Civil Service Reform */}
      <button
        type="button"
        aria-disabled={reformDisabled}
        onClick={() => {
          if (reformDisabled) return;
          dismissLeverPopovers();
          onAction({ type: 'civil-service-reform' });
        }}
        {...interestTriggerProps(reformSpec.id)}
        className="w-full rounded border border-[#cfc3ab] bg-[#efe7d6] px-2.5 py-1 text-left text-xs hover:bg-[#e5dbc5] aria-disabled:opacity-45 aria-disabled:cursor-not-allowed cursor-pointer"
      >
        <div className="flex items-center justify-between font-semibold text-[#1f1c18]">
          <span>City-Wide Civil Service Reform</span>
          <span>{formatCurrency(30, sym)} · 2 PC</span>
        </div>
        <div className="text-[10px] text-[#585046]">
          Immediate decree · −10 patronage · −6 inertia · +4 legitimacy
        </div>
      </button>
      <LeverPopoverCard spec={reformSpec} />

      {/* Transit Corridors touching this District */}
      {connectedCorridors.length > 0 && (
        <div className="space-y-1">
          <div
            title="Simmel & Alonso: Links neighboring Districts for migration, trade, and cross-ward contact."
            className="text-[11px] font-semibold uppercase tracking-wide text-[#585046] cursor-help"
          >
            Open Transit Corridor
          </div>
          {connectedCorridors.map((c) => {
            const corridorDisabled =
              disabled ||
              state.treasury < c.buildCost ||
              state.politicalCapital < 1;
            const corridorSpec: LeverPopoverSpec = {
              id: `${uid}-corridor-${c.id}`,
              title: c.name,
              natureBadge: 'Permanent Infrastructure · Spend',
              natureTone: 'decree',
              costLabel: `${formatCurrency(c.buildCost, sym)} · 1 PC`,
              upkeepLabel: `Corridor upkeep +${formatCurrency(2, sym)}/turn`,
              summary:
                'Simmel & Alonso: Permanently connects neighboring Districts for trade, jobs, migration, and cross-ward contact.',
              impacts: [
                'Settles both Districts · Jobs +12% (+25)',
                'Both Districts: Jacobs Diversity +5 · Public Sphere +4',
              ],
              statusNote: `Clicking builds ${c.name} permanently (${formatCurrency(c.buildCost, sym)} · 1 PC).`,
            };
            return (
              <div key={c.id} className="contents">
                <button
                  type="button"
                  aria-disabled={corridorDisabled}
                  onClick={() => {
                    if (corridorDisabled) return;
                    dismissLeverPopovers();
                    onAction({ type: 'build-corridor', corridorId: c.id });
                  }}
                  {...interestTriggerProps(corridorSpec.id)}
                  className="w-full flex items-center justify-between rounded border border-[#9cb4a6] bg-[#e9f0ec] px-2.5 py-1.5 text-xs hover:bg-[#dce8e1] aria-disabled:opacity-45 aria-disabled:cursor-not-allowed cursor-pointer"
                >
                  <span className="font-medium text-[#1f1c18]">{c.name}</span>
                  <span className="text-[11px] text-[#2c4c3e]">
                    {formatCurrency(c.buildCost, sym)} · 1 PC
                  </span>
                </button>
                <LeverPopoverCard spec={corridorSpec} />
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
