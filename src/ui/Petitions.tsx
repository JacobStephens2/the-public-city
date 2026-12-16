import { useEffect, useRef } from 'react';
import {
  petitionActions,
  petitionAppeal,
  resultLabel,
  topics,
} from './petitionPresentation';
import {
  brokenPromiseCost,
  collapseThreshold,
  urgentCost,
  urgentPetition,
  urgentReward,
  earnedSeals,
  petitionFloor,
  petitionOffers,
  resultPayoff,
  sealGoal,
  stretchGrant,
  stretchWins,
  petitionMedal,
} from '../sim/petitions';
import type {
  DistrictId,
  GameState,
  Petition,
  StewardAction,
} from '../sim/types';
import { shortDistrictName } from './actionFeedback';
import { getEraDef } from '../sim/eras';

export function UrgentNotice({ state }: { state: GameState }) {
  const need = urgentPetition(state);
  if (!need) return null;
  const lastTurn =
    state.year + getEraDef(state.eraId).yearsPerTurn >= need.deadline;
  const atRisk = state.stewardLegitimacy - urgentCost <= collapseThreshold;
  const alternatives = (state.petitions?.urgentOffers?.length ?? 0) > 1;
  return (
    <div
      role="status"
      className="bg-[#7c2f21] text-[#fff7e6] px-3 py-2 sm:px-4 sm:py-3 border-b-4 border-double border-[#dbad69]"
    >
      <div className="flex items-baseline justify-between gap-2 font-bold">
        <span className="font-atlas text-lg">Urgent petition</span>
        <span className="text-xs text-[#ffe1ab]">
          {lastTurn ? 'Last turn' : '2 turns'} · {need.deadline}
        </span>
      </div>
      <p className="text-sm leading-snug">
        Meet {alternatives ? 'either' : 'the'} target for up to +{urgentReward}{' '}
        Legitimacy. A miss costs {urgentCost}
        {atRisk ? <strong> and could end your term.</strong> : '.'}
      </p>
    </div>
  );
}

function Progress({
  state,
  petition: p,
}: {
  state: GameState;
  petition: Petition;
}) {
  const d = state.districts[p.districtId];
  const value = petitionFloor(d, p.measure);
  const cohort = d.cohorts.find(
    (c) => c.population > 0 && c.flourishing[p.measure] === value,
  );
  return (
    <div className="space-y-1">
      <div className="text-xs text-[var(--ink-secondary)]">{cohort?.label}</div>
      <div className="flex justify-between text-sm font-semibold">
        {topics[p.measure].name}{' '}
        <span>
          {value} / {p.target}
        </span>
      </div>
      <div className="relative h-2 rounded-full bg-[var(--paper-rule)]">
        <div
          className="h-full rounded-full bg-[var(--philly-pine)] transition-all"
          style={{ width: value + '%' }}
        />
        <div
          className="absolute -top-1 h-4 border-l-2 border-[var(--philly-brick)]"
          style={{ left: p.target + '%' }}
        />
      </div>
    </div>
  );
}

function Options({
  state,
  petition: p,
  onAction,
}: {
  state: GameState;
  petition: Petition;
  onAction: (action: StewardAction) => void;
}) {
  return (
    <div className="space-y-1.5">
      <div className="flex flex-wrap justify-between text-sm font-bold">
        <span>Act in {state.districts[p.districtId].name}</span>
        <span>
          {state.currencySymbol}
          {state.treasury} · {state.politicalCapital} PC
        </span>
      </div>
      {petitionActions(state, p).map(
        ({ name, action, value, cost, capital, pending, unavailable }) => {
          return (
            <button
              key={name}
              disabled={unavailable}
              onClick={() => onAction(action)}
              className="flex flex-wrap items-center justify-between gap-2 w-full rounded border border-[var(--paper-rule)] py-2 px-3 text-xs disabled:opacity-60 enabled:hover:bg-[var(--philly-accent-soft)] enabled:cursor-pointer"
            >
              <b>{name}</b>
              {unavailable ? (
                <span>
                  {pending ? 'Already selected' : 'Insufficient funds or PC'}
                </span>
              ) : (
                <>
                  <span className="ml-auto">
                    {state.currencySymbol}
                    {cost} · {capital} PC
                  </span>
                  <b className="min-w-16 text-right text-[var(--philly-pine)]">
                    → {value}
                    {value >= p.target && ' ✓'}
                  </b>
                </>
              )}
            </button>
          );
        },
      )}
      <p className="text-xs text-[var(--ink-secondary)]">
        Arrows show the immediate score. Migration and events can change it
        before the turn ends. Civic Institutions also cost upkeep each turn.
      </p>
    </div>
  );
}

export function PetitionNews({ state }: { state: GameState }) {
  const result = state.petitions?.results[0];
  const active = state.petitions?.active;
  if (result?.year === state.year)
    return (
      <div className="text-sm font-semibold">
        {resultLabel(result)} · {state.districts[result.districtId].name} ·{' '}
        {topics[result.measure].name} {result.value} / {result.target} ·{' '}
        {resultPayoff(state, result)}
        {petitionMedal(state) && ' · ★ ' + petitionMedal(state)}
        <UrgentNotice state={state} />
      </div>
    );
  if (urgentPetition(state)) return <UrgentNotice state={state} />;
  if (!active) return null;
  return (
    <div className="text-sm font-semibold">
      Due {active.deadline} · {state.districts[active.districtId].name} ·{' '}
      {topics[active.measure].name}{' '}
      {petitionFloor(state.districts[active.districtId], active.measure)} /{' '}
      {active.target}
    </div>
  );
}

interface Props {
  state: GameState;
  open: boolean;
  onOpen: (open: boolean) => void;
  onPledge: (id: DistrictId) => void;
  onAction: (action: StewardAction) => void;
  onUndo?: () => void;
}

export function Petitions({
  state,
  open,
  onOpen,
  onPledge,
  onAction,
  onUndo,
}: Props) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    if (open) ref.current?.showModal();
    else ref.current?.close();
  }, [open]);
  const active = state.petitions?.active;
  const offers = petitionOffers(state);
  const results = state.petitions?.results ?? [];
  const latest = results[0];
  const urgent = urgentPetition(state);
  const seals = earnedSeals(state);
  const medal = petitionMedal(state);
  const score = medal
    ? '★ ' + medal + ' · ' + seals.size + ' seals'
    : seals.size + ' / ' + sealGoal + ' seals';
  const undo = onUndo && (
    <button
      onClick={onUndo}
      className="cursor-pointer px-2 py-1 text-xs font-semibold underline underline-offset-2"
    >
      ↶ Undo
    </button>
  );
  const summary = urgent
    ? (active ? [active] : offers)
        .map((p) => shortDistrictName(state.districts[p.districtId].name))
        .join(' or ') +
      ' · due ' +
      urgent.deadline +
      ' · ' +
      urgentCost +
      ' Legitimacy at risk'
    : active
      ? shortDistrictName(state.districts[active.districtId].name) +
        ' · ' +
        topics[active.measure].name +
        ' ' +
        petitionFloor(state.districts[active.districtId], active.measure) +
        ' / ' +
        active.target +
        ' by ' +
        active.deadline
      : latest?.year === state.year
        ? resultLabel(latest) + ' · ' + resultPayoff(state, latest)
        : offers.length
          ? offers
              .map((o) => shortDistrictName(state.districts[o.districtId].name))
              .join(' or ')
          : 'Your record';
  return (
    <>
      <div
        className={`shrink-0 flex items-center rounded-lg ${urgent ? 'bg-[#7c2f21]' : 'bg-[#203f35]'} text-[#fff6df] shadow-sm px-2 border border-[#526657]`}
      >
        <button
          className="flex items-center gap-2 py-1.5 px-1 min-w-0 flex-1 text-left cursor-pointer hover:brightness-125"
          onClick={() => onOpen(true)}
        >
          <span aria-hidden className="petition-seal">
            ✦
          </span>
          <span className="min-w-0 flex-1" aria-live="polite">
            <span className="block text-[10px] sm:tracking-widest uppercase font-bold text-[#f3ce89]">
              {urgent ? 'Urgent petition' : 'District petitions'} · {score}
            </span>
            <span className="block lg:truncate font-atlas font-bold text-sm">
              {summary}
            </span>
          </span>
          <span className="text-xs font-semibold">
            {active ? 'Act' : 'Review'} →
          </span>
        </button>
        {undo}
      </div>
      <dialog
        ref={ref}
        aria-label="District petitions"
        onCancel={() => onOpen(false)}
        className="m-auto max-h-[90dvh] w-[min(94vw,680px)] rounded-xl bg-[var(--paper-bg)] text-[var(--ink-primary)] shadow-2xl backdrop:bg-black/55 overflow-y-auto overscroll-contain"
      >
        <header className="bg-[#203f35] text-[#fff6df] px-5 py-4 flex items-center gap-3">
          <span className="petition-seal" aria-hidden>
            ✦
          </span>
          <div className="flex-1">
            <div className="text-[10px] uppercase tracking-widest text-[#f3ce89] font-bold">
              Philadelphia · {state.year} · {score}
            </div>
            <h2 className="font-atlas text-xl font-bold">District petitions</h2>
          </div>
          {undo}
          <button
            className="text-xs cursor-pointer border border-[#a6b9aa] rounded px-2 py-1"
            onClick={() => onOpen(false)}
          >
            Atlas →
          </button>
        </header>
        <div className="p-5 space-y-4">
          {urgent && <UrgentNotice state={state} />}
          {!active && !urgent && (
            <div className="text-center space-y-2">
              <div className="flex justify-center gap-1 sm:gap-2" aria-hidden>
                {Array.from({ length: 12 }, (_, i) => (
                  <span
                    key={i}
                    className={
                      i < seals.size ? 'petition-seal earned' : 'empty-seal'
                    }
                  >
                    ✦
                  </span>
                ))}
              </div>
              <p className="text-xs font-semibold">
                {medal === 'Gold'
                  ? 'Gold won! Every District has a seal.'
                  : 'Bronze at 8 Districts · Silver at 12 · Gold at 12 with 5 bold pledges (' +
                    stretchWins(state) +
                    '/5)'}
              </p>
            </div>
          )}
          {urgent && !active && (
            <p className="text-sm">
              Atlas projects count automatically. Pledge to a District and only
              its target counts.
            </p>
          )}
          {!urgent && (active || offers.length > 0) && (
            <p className="text-sm">
              {!active && 'Pick one petition or let both pass for free. '}
              Raise the lowest value among the District’s Cohorts. Hit the
              target after a turn to earn a seal and the grant. Miss the
              deadline and lose {brokenPromiseCost} Legitimacy.
            </p>
          )}
          <div className={active ? '' : 'grid sm:grid-cols-2 gap-3'}>
            {(active ? [active] : offers).map((p) => (
              <article
                key={p.districtId}
                className="atlas-card rounded-lg p-4 flex flex-col gap-3"
              >
                <div>
                  <div className="text-[11px] font-bold uppercase tracking-wide text-[var(--philly-brick)]">
                    {state.districts[p.districtId].name}
                  </div>
                  <h3 className="font-atlas font-bold text-lg">
                    {topics[p.measure].title}
                  </h3>
                </div>
                <p className="font-atlas italic text-sm flex-1">
                  “{petitionAppeal(p)}”
                </p>
                <Progress state={state} petition={p} />
                <div className="text-xs font-semibold flex justify-between gap-2">
                  <span>
                    By {p.deadline} (
                    {p.deadline - state.year === 2 ? 'last turn' : '2 turns'}) ·
                    +{state.currencySymbol}
                    {p.grant}
                  </span>
                  <span>
                    {seals.has(p.districtId) ? 'Already sealed' : '✦ New seal'}
                  </span>
                </div>
                {!active && (
                  <button
                    className="bg-[#244a3c] text-[#fff6df] hover:bg-[#173328] cursor-pointer py-2 rounded text-sm font-semibold"
                    onClick={() => {
                      onPledge(p.districtId);
                      ref.current?.scrollTo(0, 0);
                    }}
                  >
                    {p.grant === stretchGrant ? 'Bold pledge' : 'Pledge'} +
                    {Math.round(p.target - p.baseline)} {topics[p.measure].name}
                  </button>
                )}
              </article>
            ))}
          </div>
          {active && (
            <>
              {open && (
                <Options state={state} petition={active} onAction={onAction} />
              )}
              <button
                className="w-full bg-[#244a3c] rounded text-[#fff6df] p-2 text-sm font-semibold cursor-pointer"
                onClick={() => onOpen(false)}
              >
                Return to Atlas to advance time →
              </button>
            </>
          )}
          {results.length > 0 && (
            <details>
              <summary className="cursor-pointer text-sm font-bold">
                Petition ledger · {results.filter((r) => r.kept).length} met of{' '}
                {results.length}
              </summary>
              {results.map((r) => (
                <div
                  key={r.year}
                  className="border-t border-[var(--paper-rule)] py-1 text-xs"
                >
                  {r.year} · {resultLabel(r)} ·{' '}
                  {state.districts[r.districtId].name} ·{' '}
                  {topics[r.measure].name} {r.value} / {r.target} ·{' '}
                  {resultPayoff(state, r)}
                </div>
              ))}
            </details>
          )}
        </div>
      </dialog>
    </>
  );
}
