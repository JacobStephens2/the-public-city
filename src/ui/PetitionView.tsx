import { type ReactNode, useEffect, useRef, useState } from 'react';
import { getEraDef } from '../sim/eras';
import {
  brokenPromiseCost,
  earnedSeals,
  petitionFloor,
  petitionOffers,
  resultPayoff,
  urgentCost,
  urgentPetition,
} from '../sim/petitions';
import type {
  AutonomousCivicEvent,
  DistrictId,
  EraId,
  GameState,
  Petition,
  StewardAction,
} from '../sim/types';
import { shortDistrictName } from './actionFeedback';
import {
  needsFunds,
  petitionAppeal,
  resultLabel,
  suggestedResponses,
  topics,
} from './petitionPresentation';
import { residentsLabel } from '../sim/campaign';
import { Elsewhere } from './laws/LawColumn';
import { PhillyMap } from './PhillyMap';
import { UrgentNotice } from './Petitions';
import './cityPaper.css';

// Reserve enough for the least costly health response (mutual aid).
const lowFundsThreshold = 24;

interface Props {
  state: GameState;
  hidden: boolean;
  selected: DistrictId;
  onSelect: (id: DistrictId) => void;
  onFund: (action: StewardAction, district: DistrictId) => void;
  onAdvance: (turns: number) => void;
  onUndo?: () => void;
  onInspect: (id: DistrictId) => void;
  /** What the city made of the Steward's Laws, pinned on the map. */
  lawEvents?: AutonomousCivicEvent[];
  family?: (id: DistrictId) => ReactNode;
  /** The front of the city paper: the Laws, then a family. */
  laws?: ReactNode;
  families?: ReactNode;
  /** The city has come to its last page, or an Era's: how to turn it. */
  end?: { label: string; onTurn: () => void };
}

// Each illustrated sheet uses two columns with the same Districts in each row.
const districtFrames: Record<DistrictId, number> = {
  manayunk: 0, germantown: 1,
  frankford: 2, kensington: 3,
  'spring-garden': 4, 'northern-liberties': 5,
  'center-square': 6, 'old-city': 7,
  southwark: 8, moyamensing: 9,
  passyunk: 10, 'west-philly': 11,
};

// Measured row boundaries in each 1536 × 1024 illustration.
const districtRows: Record<EraId, number[]> = {
  era1: [0, 171, 342, 512, 683, 853, 1024],
  era2: [0, 179, 353, 512, 682, 852, 1024],
  era3: [0, 170, 342, 512, 682, 853, 1024],
  era4: [0, 188, 375, 549, 713, 873, 1024],
};

export function DistrictPlate({ era, district }: { era: EraId; district: DistrictId }) {
  const frame = districtFrames[district];
  // Inset the crop so adjacent scenes never bleed into the card when it resizes.
  const x = (frame % 2) * 768 + 8;
  const row = Math.floor(frame / 2);
  const rows = districtRows[era];
  const y = rows[row] + 6;
  const height = rows[row + 1] - rows[row] - 12;
  return (
    <svg
      className="petition-plate overflow-hidden"
      viewBox={`${x} ${y} 752 ${height}`}
      preserveAspectRatio="xMidYMid slice"
      aria-hidden="true"
    >
      <image href={`/assets/districts-${era}.webp`} width="1536" height="1024" />
    </svg>
  );
}

// A turn has one pending promise at most. Only the District being read is
// local UI state. All costs, objectives, progress and outcomes come from the save.
function Request({
  state,
  p,
  onFund,
  onCompare,
}: Pick<Props, 'state' | 'onFund'> & { p: Petition; onCompare?: () => void }) {
  const district = state.districts[p.districtId];
  const value = petitionFloor(district, p.measure);
  const group = district.cohorts.find(
    (c) => c.population > 0 && c.flourishing[p.measure] === value,
  );
  const pledged = !!state.petitions?.active;
  const reached = value >= p.target;
  const responses = suggestedResponses(state, p);
  const topic = topics[p.measure];
  const money = state.currencySymbol;
  const first = state.turn === 0 && !pledged;
  return (
    <>
      <div>
        {onCompare ? (
          <button className="petition-link" onClick={onCompare}>
            ← Back to the city
          </button>
        ) : null}
        <p className="petition-kicker mt-2">
          {pledged ? 'Your promise to' : 'A petition from'}
        </p>
        <h2 className="font-atlas font-bold text-3xl">
          {shortDistrictName(district.name)}
        </h2>
      </div>
      {!pledged && (
        <blockquote className="font-atlas text-lg italic leading-snug text-[var(--ink-secondary)]">
          “{petitionAppeal(p)}”
          <footer className="mt-1 text-xs not-italic font-sans">
            — {group?.label}
          </footer>
        </blockquote>
      )}
      <div aria-live="polite" className="space-y-2">
        <div className="flex items-baseline justify-between gap-2">
          <b>{topic.name}</b>
          <span className="tabular-nums text-sm text-right">
            {pledged && <>{p.baseline} → </>}
            <strong className="text-lg">{value}</strong> / {p.target} needed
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
        <p className="text-sm leading-snug">
          {reached ? (
            'Target reached. Advance time to see if it holds.'
          ) : (
            <>
              Bring every group to <b>{p.target}</b> by <b>{p.deadline}</b> to
              earn {money}
              {p.grant}.
            </>
          )}
        </p>
      </div>
      {!reached && (
        <div className="space-y-2">
          {!p.urgent && (
            <p className="petition-kicker">
              {pledged ? 'What else can you do?' : 'How will you help?'}
            </p>
          )}
          {responses.map(
            ({
              name,
              action,
              detail,
              unavailable,
              cost,
              capital,
              value: next,
              projected,
            }) => (
              <button
                key={name}
                className="petition-choice"
                disabled={unavailable}
                onClick={() => onFund(action, p.districtId)}
              >
                <span className="flex flex-wrap justify-between gap-x-2 items-baseline">
                  <span>
                    <b className="font-atlas text-lg">{name}</b>
                    {!unavailable && (
                      <span className="ml-2 text-sm">
                        {money}
                        {cost}
                        {!first && <> · {capital} PC</>}
                      </span>
                    )}
                  </span>
                  <span className="text-sm font-semibold text-[var(--philly-pine)]">
                    {unavailable ? (
                      'Unavailable'
                    ) : (
                      <>
                        {value} → {next}
                      </>
                    )}
                  </span>
                </span>
                <span className="block text-sm text-[var(--ink-secondary)]">
                  {detail}
                </span>
                {!unavailable && projected < lowFundsThreshold && (
                  <span className="block text-xs font-semibold text-[var(--philly-brick)]">
                    Low funds · about {money}
                    {projected} left next turn before grants
                  </span>
                )}
              </button>
            ),
          )}
          {responses.every((r) => r.unavailable) ? (
            <p className="text-sm">
              You lack funds or Political Capital. Advance time or try another
              policy in the full Atlas.
            </p>
          ) : (
            <p className="text-xs text-[var(--ink-secondary)]">
              {p.urgent ? (
                !pledged && 'Spending commits you to this District.'
              ) : (
                <>
                  {!first && 'Political Capital (PC) refills each turn. '}
                  {!pledged && 'Spending makes a promise. '}
                  Miss the deadline and lose {brokenPromiseCost} Legitimacy.
                </>
              )}
            </p>
          )}
        </div>
      )}
      {reached && (
        <p className="text-sm text-[var(--ink-secondary)]">
          If every group still meets the target in two years, you’ll receive{' '}
          {money}
          {p.grant} and{' '}
          {earnedSeals(state).has(p.districtId)
            ? 'keep your seal'
            : 'earn this District’s seal'}
          .
        </p>
      )}
    </>
  );
}

/** How the last promise turned out, told once in the year it was settled. */
function Outcome({ state }: { state: GameState }) {
  const result = state.petitions?.results[0];
  if (!result || result.year !== state.year) return null;
  const name = shortDistrictName(state.districts[result.districtId].name);
  return (
    <div role="status" className="paper-outcome">
      <span className="petition-seal" aria-hidden>
        {result.kept ? '✦' : '!'}
      </span>
      <div>
        <strong className="font-atlas text-xl">
          {resultLabel(result)} · {name}
        </strong>
        <p className="text-sm">
          {topics[result.measure].name} {result.baseline} → {result.value} (goal{' '}
          {result.target}) · {resultPayoff(state, result)}
        </p>
      </div>
    </div>
  );
}

/** The Steward's answer to a turning point, printed the year it was given. */
function Decided({ state }: { state: GameState }) {
  const moment = state.campaign?.moments.filter((m) => m.kind === 'decision' && m.year > state.year - getEraDef(state.eraId).yearsPerTurn).at(-1);
  return moment ? <p role="status" className="paper-decided font-atlas">{moment.text}</p> : null;
}

/** Petitions, one line each, among the rest of the news. */
function PetitionLines({
  state,
  petitions,
  onRead,
}: {
  state: GameState;
  petitions: Petition[];
  onRead: (id: DistrictId) => void;
}) {
  if (!petitions.length) return null;
  const pledged = !!state.petitions?.active;
  return (
    <section className="paper-petitions" aria-label="Petitions">
      <h3 className="law-kicker">
        {pledged ? 'Your promise' : petitions.length > 1 ? 'They ask for help' : 'A petition'}
      </h3>
      <ul>
        {petitions.map((p) => {
          const value = petitionFloor(state.districts[p.districtId], p.measure);
          return (
            <li key={p.districtId}>
              <button type="button" onClick={() => onRead(p.districtId)}>
                <span className="font-atlas">
                  {shortDistrictName(state.districts[p.districtId].name)} →
                </span>
                <small>
                  {pledged && value >= p.target
                    ? `${topics[p.measure].name} is up to ${value}. Now it must hold.`
                    : pledged
                      ? `${topics[p.measure].name} is ${value}. You promised ${p.target} by ${p.deadline}.`
                      : `“${petitionAppeal(p)}”`}
                </small>
              </button>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

/** The city at a glance: the living map, and beside it this year's paper. */
export function PetitionView({
  state,
  hidden,
  selected,
  onSelect,
  onAdvance,
  onUndo,
  onFund,
  onInspect,
  lawEvents,
  family,
  laws,
  families,
  end,
}: Props) {
  // A District stays open only for the turn it was opened in.
  const turnKey = `${state.eraId}-${state.turn}`;
  const [opened, setOpened] = useState<{ id: DistrictId; turn: string } | null>(null);
  const reading = opened?.turn === turnKey ? opened.id : null;
  const paper = useRef<HTMLDivElement>(null);
  const active = state.petitions?.active;
  const urgent = end ? undefined : urgentPetition(state);
  const offers = petitionOffers(state);
  const first = !state.turn && !state.actionsTakenThisTurn;
  const petitions = end ? [] : active ? [active] : first ? offers.slice(0, 1) : offers;
  const request = petitions.find((r) => r.districtId === reading);
  const district = reading && state.districts[reading];
  const nextYear = state.year + getEraDef(state.eraId).yearsPerTurn;
  const waitForFunds = !onUndo && needsFunds(state);

  useEffect(() => {
    paper.current?.scrollTo(0, 0);
  }, [turnKey, reading]);
  const read = (id: DistrictId | null) => {
    if (id) onSelect(id);
    setOpened(id ? { id, turn: turnKey } : null);
    window.requestAnimationFrame(() => {
      paper.current?.focus({ preventScroll: true });
      // On a phone the paper sits below the map.
      if (window.matchMedia('(max-width: 800px)').matches)
        paper.current?.scrollIntoView({ block: 'start' });
    });
  };
  const cost =
    urgent && !active && nextYear >= urgent.deadline
      ? `Unanswered, ${shortDistrictName(state.districts[urgent.districtId].name)} will cost you ${urgentCost} Legitimacy`
      : waitForFunds
        ? 'Until you can afford to help someone'
        : '';

  return (
    <main inert={hidden} className="petition-play" aria-label="The city">
      <section className="petition-map" aria-label="Philadelphia Districts">
        <PhillyMap
          city={state}
          districts={state.districts}
          corridors={state.corridors}
          seals={earnedSeals(state)}
          selectedDistrictId={reading ?? selected}
          petitionMap={{ requests: petitions.map((p) => p.districtId) }}
          year={state.year}
          activeLens="flourishing"
          murmursEnabled={false}
          lastTurnEvents={lawEvents}
          onSelectDistrict={read}
          people={(n) => residentsLabel(state, n)}
        />
        <p className="map-caption">
          <span aria-hidden="true">Harder lives</span>
          <i aria-hidden="true" />
          <span aria-hidden="true">Better lives</span>
          <span className="sr-only">
            Green Districts live better, red ones harder.
          </span>
          <span className="map-hint">Choose a District</span>
        </p>
      </section>
      <section className="petition-letter atlas-card" aria-label="City paper">
        <div ref={paper} tabIndex={-1} className="paper-scroll">
          {district && <DistrictPlate era={state.eraId} district={district.id} />}
          {district && request?.urgent && <UrgentNotice state={state} />}
          {!district && urgent && <UrgentNotice state={state} />}
          <div className="petition-copy">
            {request ? (
              <Request
                state={state}
                p={request}
                onFund={onFund}
                onCompare={() => read(null)}
              />
            ) : district ? (
              <>
                <button className="petition-link self-start" onClick={() => read(null)}>
                  ← Back to the city
                </button>
                <h2 className="font-atlas font-bold text-3xl">{district.name}</h2>
                <p>
                  {residentsLabel(
                    state,
                    district.cohorts.reduce((n, c) => n + c.population, 0),
                  )}{' '}
                  people live here. {district.historicalNote}
                </p>
                {family?.(district.id)}
                <button
                  className="petition-link self-start"
                  onClick={() => onInspect(district.id)}
                >
                  Inspect in full Atlas →
                </button>
              </>
            ) : (
              <>
                <h2 className="paper-title font-atlas">
                  <span>Philadelphia · {state.year}</span>
                  <small>{residentsLabel(state)} people</small>
                </h2>
                <Decided state={state} />
                <Outcome state={state} />
                {urgent && <PetitionLines state={state} petitions={petitions} onRead={read} />}
                {laws}
                {families}
                <Elsewhere state={state} onDistrict={read} />
                {!urgent && <PetitionLines state={state} petitions={petitions} onRead={read} />}
              </>
            )}
          </div>
        </div>
        <div className="paper-foot">
          {onUndo && !end && (
            <button className="law-plain" onClick={onUndo}>
              ↶ Undo
            </button>
          )}
          {end ? (
            <button className="law-go" onClick={end.onTurn}>{end.label}</button>
          ) : <button
            className="law-go"
            data-testid="next-year"
            onClick={() => onAdvance(waitForFunds ? 5 : 1)}
          >
            <span>
              {waitForFunds ? 'Wait for funds, up to 10 years →' : `On to ${nextYear} →`}
              {cost && <small>{cost}</small>}
            </span>
          </button>}
        </div>
      </section>
    </main>
  );
}
