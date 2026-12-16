import { useEffect, useRef } from 'react';
import { applyStewardAction } from '../sim/engine';
import {
  brokenPromiseCost,
  earnedSeals,
  petitionFloor,
  petitionOffers,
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

const topics = {
  bodilyHealth: {
    name: 'Bodily Health',
    title: 'Room to breathe',
    appeals: [
      'When one of us falls ill, the whole household is at risk. Give us room to live and somewhere to turn for care.',
      'The children sleep three to a bed. A few more houses would give the sick a room of their own.',
      'A day spent looking for help is a day without wages. Bring care within walking distance.',
      'We take turns sitting with the sick. Help us organize a society so no household carries that weight alone.',
    ],
  },
  civicVoice: {
    name: 'Civic Voice',
    title: 'A seat at the table',
    appeals: [
      'Decisions are made behind doors we cannot open. Let us join the trades and speak in public.',
      'By the time we hear of a meeting, the vote is over. Give us a place to read the notices and print our reply.',
      'Our apprentices do the work. Let them have a say in the rules of the trade.',
      'When a petition comes around, the same few names appear on it. Open the meeting to the rest of us.',
    ],
  },
  socialBelonging: {
    name: 'Social Belonging',
    title: 'A place to gather',
    appeals: [
      'We pass each other every day and barely know a name. Help us build a place where neighbors can meet.',
      'Last winter we pooled our savings to help a family through a bad month. Help us make that promise last.',
      'The old gathering places have no room for newcomers. Where can we meet as equals?',
      'We share a street, but little else. A reading room would give us a reason to linger and talk.',
    ],
  },
};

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
  const districtId = p.districtId;
  const options: [string, StewardAction][] = [
    ['Rowhouses', { type: 'invest-housing', districtId }],
    [
      'Mutual aid',
      { type: 'found-institution', districtId, kind: 'mutual-aid' },
    ],
    ['Reading room', { type: 'found-institution', districtId, kind: 'press' }],
    ['Open trades', { type: 'curb-exclusion', districtId }],
    [
      'Biopolitical governance',
      { type: 'shift-governance-mode', districtId, mode: 'biopolitical' },
    ],
  ];
  return (
    <div className="space-y-1.5">
      <div className="flex flex-wrap justify-between text-sm font-bold">
        <span>Act in {state.districts[districtId].name}</span>
        <span>
          {state.currencySymbol}
          {state.treasury} · {state.politicalCapital} PC
        </span>
      </div>
      {options.map(([name, action]) => {
        const next = applyStewardAction(state, action);
        const value = petitionFloor(next.districts[districtId], p.measure);
        const pending =
          action.type === 'shift-governance-mode' &&
          state.districts[districtId].targetPolicingMode === action.mode;
        const unavailable = pending || next === state;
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
                  {state.treasury - next.treasury} ·{' '}
                  {state.politicalCapital - next.politicalCapital} PC
                </span>
                <b className="min-w-16 text-right text-[var(--philly-pine)]">
                  → {value}
                  {value >= p.target && ' ✓'}
                </b>
              </>
            )}
          </button>
        );
      })}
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
        {result.kept ? '✓ Promise kept' : 'Promise missed'} ·{' '}
        {state.districts[result.districtId].name} ·{' '}
        {topics[result.measure].name} {result.value} / {result.target} ·{' '}
        {result.kept
          ? '+' + state.currencySymbol + result.grant
          : '−' + brokenPromiseCost + ' Legitimacy'}
        {petitionMedal(state) && ' · ★ ' + petitionMedal(state)}
      </div>
    );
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
  const summary = active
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
      ? latest.kept
        ? '✓ Promise kept · +' + state.currencySymbol + latest.grant
        : 'Promise missed · −' + brokenPromiseCost + ' Legitimacy'
      : offers.length
        ? offers
            .map((o) => shortDistrictName(state.districts[o.districtId].name))
            .join(' or ')
        : 'Your record';
  return (
    <>
      <div className="shrink-0 flex items-center rounded-lg bg-[#203f35] text-[#fff6df] shadow-sm px-2 border border-[#526657]">
        <button
          className="flex items-center gap-2 py-1.5 px-1 min-w-0 flex-1 text-left cursor-pointer hover:brightness-125"
          onClick={() => onOpen(true)}
        >
          <span aria-hidden className="petition-seal">
            ✦
          </span>
          <span className="min-w-0 flex-1" aria-live="polite">
            <span className="block text-[10px] tracking-widest uppercase font-bold text-[#f3ce89]">
              District petitions · {score}
            </span>
            <span className="block truncate font-atlas font-bold text-sm">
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
          {!active && (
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
          {(active || offers.length > 0) && (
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
                  “
                  {
                    topics[p.measure].appeals[
                      (Math.floor(p.deadline / 2) + p.districtId.length) %
                        topics[p.measure].appeals.length
                    ]
                  }
                  ”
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
                Petition ledger · {results.filter((r) => r.kept).length} kept of{' '}
                {results.length}
              </summary>
              {results.map((r) => (
                <div
                  key={r.year}
                  className="border-t border-[var(--paper-rule)] py-1 text-xs"
                >
                  {r.year} · {r.kept ? 'Kept' : 'Missed'} ·{' '}
                  {state.districts[r.districtId].name} ·{' '}
                  {topics[r.measure].name} {r.value} / {r.target}
                </div>
              ))}
            </details>
          )}
        </div>
      </dialog>
    </>
  );
}
