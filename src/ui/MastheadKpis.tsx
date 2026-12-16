import { useId } from 'react';
import { estimateNextTurnTreasury } from '../sim/engine';
import { collapseThreshold, secureEquityFloor, urgentCost, urgentFloor, urgentReward } from '../sim/petitions';
import { formatCurrency, formatSignedCurrency } from '../sim/eras';
import type { GameState } from '../sim/types';
import type { ActionReceipt } from './actionFeedback';
import {
  LeverPopoverCard,
  type LeverPopoverSpec,
  toggletipTriggerProps,
} from './LeverPopover';

interface PortraitSnapshot {
  meanFlourishing: number;
  equityFloor: number;
  solidarityIndex: number;
}

interface MastheadKpisProps {
  state: GameState;
  prevPortrait: PortraitSnapshot | null;
  recentAction: ActionReceipt | null;
  readyToAdvanceTurn: boolean;
}

export function DeltaTag({ delta }: { delta: number | null }) {
  if (delta === null || Math.abs(delta) < 0.1) return null;
  const up = delta > 0;
  return (
    <span
      className={`hidden sm:inline ml-1 text-[10px] font-semibold ${
        up ? 'text-[#2c5e3b]' : 'text-[#9c3b28]'
      }`}
    >
      {up ? '▲' : '▼'}
      {Math.abs(Math.round(delta * 10) / 10)}
    </span>
  );
}

/** Five individually hoverable & clickable masthead KPI toggletips. */
export function MastheadKpis({
  state,
  prevPortrait,
  recentAction,
  readyToAdvanceTurn,
}: MastheadKpisProps) {
  const uid = useId();
  const sym = state.currencySymbol ?? '£';
  const nextPcRefill = state.stewardLegitimacy >= 60 ? 3 : 2;
  const taxEffPct = Math.round((0.85 + (state.stewardLegitimacy / 100) * 0.25) * 100);
  const fiscal = estimateNextTurnTreasury(state);
  const netFiscalLabel = formatSignedCurrency(fiscal.netDelta, sym);
  const spendActive = Boolean(
    recentAction &&
      (recentAction.treasuryDelta !== 0 ||
        recentAction.politicalCapitalDelta !== 0),
  );

  const flourishingSpec: LeverPopoverSpec = {
    id: `${uid}-flourishing`,
    title: 'Human Flourishing & Equity Floor',
    natureBadge: 'Primary Goal Metric',
    natureTone: 'mode',
    costLabel: `${state.portrait.meanFlourishing}/100`,
    summary:
      'Sen, Nussbaum & VanderWeele: City-wide composite capabilities across Material Security, Bodily Health, Social Belonging, Dignity, and Civic Voice.',
    impacts: [
      `City Mean (${state.portrait.meanFlourishing}): population-weighted across every Cohort`,
      `Equity Floor (${state.portrait.equityFloor}): worst-off Cohort across Philadelphia (brick bar)`,
      `Inequality Spread: ${state.portrait.equityGap} pts between highest and lowest Cohorts`,
    ],
    statusNote:
      'Raise Flourishing & the Equity Floor by chartering inclusive Civic Institutions, easing rent with Rowhouses, and curbing guild Exclusion.',
  };

  const solidaritySpec: LeverPopoverSpec = {
    id: `${uid}-solidarity`,
    title: 'City-Wide Solidarity',
    natureBadge: 'Social Cohesion (0–100)',
    natureTone: 'mode',
    costLabel: `${state.portrait.solidarityIndex}/100`,
    summary:
      'Durkheim & Du Bois: Population-weighted mutual trust, shared norms, and neighborly reciprocity across Philadelphia wards.',
    impacts: [
      'Built by Chartering Civic Institutions (+4 to +10 immediately)',
      'Eroded by high Anomie during rapid migration or severe rent stress',
      'High Solidarity (≥62 with low Anomie) protects housing quality from aging',
    ],
    statusNote:
      'Inspect individual ward scores using the Cohesion & Plausibility Lens.',
  };

  const legitimacySpec: LeverPopoverSpec = {
    id: `${uid}-legitimacy`,
    title: 'Steward Legitimacy',
    natureBadge: 'Governing Mandate (0–100)',
    natureTone: 'mode',
    costLabel: `${state.portrait.stewardLegitimacy}/100`,
    summary:
      'Weber: Public confidence in the Steward’s civic charter across Philadelphia.',
    impacts: [
      `Currently refills +${nextPcRefill} PC/turn (≥60 Legitimacy yields +3 PC vs. +2 PC)`,
      `Tax collection efficiency: ${taxEffPct}% (scales between 85% and 110%)`,
      'Low Anomie (under 24) adds 1.5 per turn outside urgent petitions. High Anomie (over 48) costs 3. Civil Service Reform adds 4.',
      `Urgent petitions can arise when the Equity Floor is below ${secureEquityFloor} and a local need is below ${urgentFloor}. Meet one target for +${urgentReward} or lose ${urgentCost}.`,
    ],
    statusNote:
      `Your term ends at ${collapseThreshold} Legitimacy or less.`,
  };

  const treasurySpec: LeverPopoverSpec = {
    id: `${uid}-treasury`,
    title: 'Municipal Treasury',
    natureBadge:
      fiscal.netDelta > 0
        ? 'Projected Surplus Next 2 Years'
        : fiscal.netDelta < 0
          ? 'Projected Deficit Next 2 Years'
          : 'Balanced Next 2 Years',
    natureTone: fiscal.netDelta >= 0 ? 'mode' : 'decree',
    costLabel: `${formatCurrency(state.treasury, sym)} (${netFiscalLabel}/2y)`,
    upkeepLabel: `Next turn est.: ${formatCurrency(fiscal.projectedTreasury, sym)}`,
    summary:
      'Municipal funds spent to charter Civic Institutions, build Housing, curb exclusion, open Corridors, and reform Civil Service.',
    impacts: [
      `Projected Net (next 2 yrs): ${netFiscalLabel} (${formatCurrency(state.treasury, sym)} → ${formatCurrency(fiscal.projectedTreasury, sym)})`,
      `Wage Tax Income (${taxEffPct}% eff.): +${sym}${fiscal.taxIncome.toFixed(1)}`,
      `Civic Institutions Upkeep: −${sym}${fiscal.institutionUpkeep.toFixed(1)}`,
      `Ward Policing Upkeep: −${sym}${fiscal.policingUpkeep.toFixed(1)}`,
      `Built Corridors Upkeep: −${sym}${fiscal.corridorUpkeep.toFixed(1)}`,
    ],
    statusNote:
      `Warning: Falling to −${sym}120 triggers Municipal Insolvency & Collapse. Final tax shifts slightly with growth & migration.`,
  };

  const pcSpec: LeverPopoverSpec = {
    id: `${uid}-pc`,
    title: 'Political Capital (PC)',
    natureBadge: 'Turn Action Budget',
    natureTone: 'mode',
    costLabel: `${state.politicalCapital}/${state.maxPoliticalCapital} PC`,
    summary:
      'Limited governing bandwidth available to enact Levers before ending the current 2-year Turn.',
    impacts: [
      '1 PC: Charter Institution, Switch Governance Mode, Build Rowhouses, Open Corridor',
      '2 PC: Open Guilds & Trades, City-Wide Civil Service Reform',
      `Refills +${nextPcRefill} PC each 2-year Turn (up to max ${state.maxPoliticalCapital})`,
    ],
    statusNote:
      state.politicalCapital === 0
        ? '0 Political Capital left this turn—click Advance 2 Years to settle taxes and refill PC.'
        : `${state.politicalCapital} Political Capital remaining this turn.`,
  };

  return (
    <div className="kpi-toggletip-group grid grid-cols-[1fr_auto] w-full sm:w-auto sm:flex flex-wrap items-stretch gap-1.5 text-xs shrink-0 max-w-full max-sm:[&_button]:px-1">
      {/* KPI 1: Human Flourishing */}
      <button
        type="button"
        {...toggletipTriggerProps(flourishingSpec.id)}
        className="rounded border border-[var(--paper-rule)] bg-[var(--paper-bg)] px-2 py-1 row-span-2 sm:min-w-[152px] text-left hover:bg-[#ebe2cf] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--philly-accent)] cursor-help transition-colors"
      >
        <div className="text-[10px] uppercase tracking-wide text-[var(--ink-secondary)]">
          Human Flourishing
        </div>
        <div className="font-bold font-mono-data text-[var(--ink-primary)]">
          {state.portrait.meanFlourishing}
          <DeltaTag
            delta={
              prevPortrait
                ? state.portrait.meanFlourishing - prevPortrait.meanFlourishing
                : null
            }
          />{' '}
          <span className="font-normal text-[var(--ink-secondary)]">
            (Floor {state.portrait.equityFloor}
            <DeltaTag
              delta={
                prevPortrait
                  ? state.portrait.equityFloor - prevPortrait.equityFloor
                  : null
              }
            />
            )
          </span>
        </div>
        <div className="mt-0.5 space-y-0.5" aria-hidden="true">
          <div className="h-1 w-full rounded-full bg-[#dcd1ba] overflow-hidden">
            <div
              className="h-full bg-[var(--philly-pine)]"
              style={{
                width: `${Math.min(100, state.portrait.meanFlourishing)}%`,
              }}
            />
          </div>
          <div className="h-1 w-full rounded-full bg-[#dcd1ba] overflow-hidden">
            <div
              className="h-full bg-[var(--philly-brick)]"
              style={{ width: `${Math.min(100, state.portrait.equityFloor)}%` }}
            />
          </div>
        </div>
      </button>
      <LeverPopoverCard spec={flourishingSpec} placement="below" />

      {/* KPI 2 & 3: Solidarity & Legitimacy (individually interactive) */}
      <div className="rounded border border-[var(--paper-rule)] bg-[var(--paper-bg)] flex items-stretch overflow-hidden">
        <button
          type="button"
          {...toggletipTriggerProps(solidaritySpec.id)}
          className="px-2 py-1 text-left border-r border-[var(--paper-rule)]/70 hover:bg-[#ebe2cf] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[var(--philly-accent)] cursor-help transition-colors"
        >
          <div className="text-[10px] uppercase tracking-wide text-[var(--ink-secondary)]">
            Solidarity
          </div>
          <div className="font-bold font-mono-data text-[var(--ink-primary)]">
            {state.portrait.solidarityIndex}
            <DeltaTag
              delta={
                prevPortrait
                  ? state.portrait.solidarityIndex -
                    prevPortrait.solidarityIndex
                  : null
              }
            />
          </div>
        </button>
        <LeverPopoverCard spec={solidaritySpec} placement="below" />

        <button
          type="button"
          {...toggletipTriggerProps(legitimacySpec.id)}
          className="px-2 py-1 text-left hover:bg-[#ebe2cf] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[var(--philly-accent)] cursor-help transition-colors"
        >
          <div className="text-[10px] uppercase tracking-wide text-[var(--ink-secondary)]">
            Legitimacy
          </div>
          <div className="font-bold font-mono-data text-[var(--ink-primary)]">
            {state.portrait.stewardLegitimacy}
          </div>
        </button>
        <LeverPopoverCard spec={legitimacySpec} placement="below" />
      </div>

      {/* KPI 4 & 5: Treasury & Political Capital (individually interactive) */}
      <div
        key={spendActive ? `resource-${recentAction!.id}` : 'resource-idle'}
        className={`rounded border flex items-stretch overflow-hidden ${
          spendActive
            ? 'border-[var(--philly-pine)] bg-[#e6f1ea] animate-metric-flash'
            : readyToAdvanceTurn
              ? 'border-[#b78c3a] bg-[#f8f0dc]'
              : 'border-[var(--paper-rule)] bg-[var(--paper-bg)]'
        }`}
      >
        <button
          type="button"
          {...toggletipTriggerProps(treasurySpec.id)}
          className="px-2 py-1 text-left border-r border-[var(--paper-rule)]/70 hover:bg-black/5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[var(--philly-accent)] cursor-help transition-colors"
        >
          <div className="text-[10px] uppercase tracking-wide text-[var(--ink-secondary)]">
            Treasury
          </div>
          <div className="font-bold font-mono-data text-[var(--ink-primary)] whitespace-nowrap">
            {formatCurrency(state.treasury, sym)}
            {recentAction && recentAction.treasuryDelta !== 0 && (
              <span className="hidden sm:inline ml-1 text-[10px] font-semibold text-[#943724]">
                ({formatSignedCurrency(recentAction.treasuryDelta, sym)})
              </span>
            )}
          </div>
        </button>
        <LeverPopoverCard spec={treasurySpec} placement="below" />

        <button
          type="button"
          {...toggletipTriggerProps(pcSpec.id)}
          className="px-2 py-1 text-left hover:bg-black/5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[var(--philly-accent)] cursor-help transition-colors"
        >
          <div className="text-[10px] uppercase tracking-wide text-[var(--ink-secondary)] whitespace-nowrap">
            Political Capital
          </div>
          <div className="font-bold font-mono-data text-[var(--ink-primary)] whitespace-nowrap">
            <span
              className={
                state.politicalCapital === 0 ? 'text-[#943724]' : undefined
              }
            >
              {state.politicalCapital}/{state.maxPoliticalCapital}
            </span>
            {recentAction && recentAction.politicalCapitalDelta !== 0 && (
              <span className="hidden sm:inline ml-1 text-[10px] font-semibold text-[#943724]">
                (−{Math.abs(recentAction.politicalCapitalDelta)} PC)
              </span>
            )}
          </div>
        </button>
        <LeverPopoverCard spec={pcSpec} placement="below" />
      </div>
    </div>
  );
}
