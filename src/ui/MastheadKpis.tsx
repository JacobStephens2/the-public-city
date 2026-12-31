import { useId } from 'react';
import { estimateNextTurnTreasury } from '../sim/engine';
import { residentsLabel } from '../sim/campaign';
import { collapseThreshold } from '../sim/petitions';
import { formatCurrency, formatSignedCurrency } from '../sim/eras';
import type { GameState } from '../sim/types';
import type { ActionReceipt } from './actionFeedback';
import {
  LeverPopoverCard,
  type LeverPopoverSpec,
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
      className={`hidden sm:inline ml-1 text-[11px] font-semibold ${
        up ? 'text-[#2c5e3b]' : 'text-[#9c3b28]'
      }`}
    >
      {up ? '▲' : '▼'}
      {Math.abs(Math.round(delta * 10) / 10)}
    </span>
  );
}

/** Opens on a click or a key press, never because the mouse happened to rest there. */
const clickTip = (id: string): Record<string, string> => ({
  popovertarget: id,
  popovertargetaction: 'toggle',
  'aria-expanded': 'false',
});

const howWell = (n: number) =>
  n >= 68 ? 'well' : n >= 56 ? 'fairly well' : n >= 44 ? 'not so well' : 'badly';

function Reading({
  name,
  value,
  delta,
  tone,
  children,
}: {
  name: string;
  value: number;
  delta: number | null;
  tone: 'pine' | 'brick';
  children: string;
}) {
  return (
    <li>
      <p className="flex items-baseline justify-between gap-3">
        <b className="font-atlas text-lg">{name}</b>
        <span className="tabular-nums">
          <b>{Math.round(value)}</b> of 100
          <DeltaTag delta={delta} />
        </span>
      </p>
      <div className="doing-bar" data-tone={tone} aria-hidden="true">
        <i style={{ width: `${Math.min(100, value)}%` }} />
      </div>
      <p>{children}</p>
    </li>
  );
}

/** What the Steward can spend, and one button for how the city is doing. */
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
  const { portrait } = state;
  const spendActive = Boolean(
    recentAction &&
      (recentAction.treasuryDelta !== 0 ||
        recentAction.politicalCapitalDelta !== 0),
  );
  const since = (now: number, before?: number) =>
    before === undefined ? null : now - before;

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
      ...(Math.abs(fiscal.laws) >= 0.5 ? [`Your Laws: ${formatSignedCurrency(Math.round(fiscal.laws), sym)}`] : []),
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
    <div className="kpi-toggletip-group city-figures">
      <div
        key={spendActive ? `resource-${recentAction!.id}` : 'resource-idle'}
        className={`flex rounded ${spendActive ? 'animate-metric-flash' : ''}`}
        data-spent={readyToAdvanceTurn || undefined}
      >
        <button type="button" {...clickTip(treasurySpec.id)}>
          Treasury <b>{formatCurrency(state.treasury, sym)}</b>
        </button>
        <LeverPopoverCard spec={treasurySpec} placement="below" />
        <button type="button" {...clickTip(pcSpec.id)}>
          Political Capital{' '}
          <b className={state.politicalCapital === 0 ? 'text-[var(--philly-brick)]' : undefined}>
            {state.politicalCapital}/{state.maxPoliticalCapital}
          </b>
        </button>
        <LeverPopoverCard spec={pcSpec} placement="below" />
      </div>
      <button type="button" {...clickTip(`${uid}-doing`)}>
        The city is doing <b>{howWell(portrait.meanFlourishing)}</b>{' '}
        <span aria-hidden="true">▾</span>
      </button>
      <div
        id={`${uid}-doing`}
        popover="auto"
        role="dialog"
        aria-label="How the city is doing"
        className="city-doing"
      >
        <h2 className="font-atlas">How the city is doing</h2>
        <p>
          {residentsLabel(state)} people live here in {state.year}.
        </p>
        <ul>
          <Reading
            name="Human Flourishing"
            value={portrait.meanFlourishing}
            delta={since(portrait.meanFlourishing, prevPortrait?.meanFlourishing)}
            tone="pine"
          >
            How well people live: money, health, belonging, dignity and a voice.
          </Reading>
          <Reading
            name="Equity Floor"
            value={portrait.equityFloor}
            delta={since(portrait.equityFloor, prevPortrait?.equityFloor)}
            tone="brick"
          >
            How the worst-off group lives. Help them first and the city stays calm.
          </Reading>
          <Reading
            name="Solidarity"
            value={portrait.solidarityIndex}
            delta={since(portrait.solidarityIndex, prevPortrait?.solidarityIndex)}
            tone="pine"
          >
            How far neighbors trust and help one another. Schools, halls and societies build it. High rent wears it away.
          </Reading>
          <Reading name="Legitimacy" value={state.stewardLegitimacy} delta={null} tone="pine">
            {`How far people trust you. At ${collapseThreshold} or less your term ends. At 60 or more you get 3 Political Capital a turn, not 2.`}
          </Reading>
        </ul>
      </div>
    </div>
  );
}
