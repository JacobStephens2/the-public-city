import { type ReactNode, useEffect, useRef, useState } from 'react';
import { estimateNextTurnTreasury } from '../sim/engine';
import { getEraDef } from '../sim/eras';
import {
  brokenPromiseCost,
  earnedSeals,
  petitionFloor,
  petitionMedal,
  petitionOffers,
  resultPayoff,
  sealGoal,
  stretchGrant,
  stretchWins,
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
import { getEraPresentation } from './eraPresentation';
import {
  needsFunds,
  petitionAppeal,
  resultLabel,
  suggestedResponses,
  topics,
} from './petitionPresentation';
import { PhillyMap } from './PhillyMap';
import { UrgentNotice } from './Petitions';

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
  onBriefing: () => void;
  onInspect: (id: DistrictId) => void;
  /** What the city made of the Steward's Laws, pinned on the map. */
  lawEvents?: AutonomousCivicEvent[];
  family?: (id: DistrictId) => ReactNode;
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
            ← Compare petitions
          </button>
        ) : (
          <p className="petition-kicker">
            {pledged ? 'Your promise to' : 'A petition from'}
          </p>
        )}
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
                !pledged &&
                onCompare &&
                'Spending commits you to this District.'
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

function Outcome({ state }: { state: GameState }) {
  const result = state.petitions?.results[0];
  if (!result || result.year !== state.year) return null;
  const name = shortDistrictName(state.districts[result.districtId].name);
  return (
    <div
      role="status"
      className="flex items-center gap-3 border-b border-[var(--paper-rule)] pb-4"
    >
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

export function PetitionView({
  state,
  hidden,
  selected,
  onSelect,
  onAdvance,
  onUndo,
  onFund,
  onInspect,
  onBriefing,
  lawEvents,
  family,
}: Props) {
  const [reading, setReading] = useState<DistrictId | null>(null);
  const letter = useRef<HTMLElement>(null);
  const active = state.petitions?.active;
  const urgent = urgentPetition(state);
  const offers = petitionOffers(state);
  const first = !state.turn && !state.actionsTakenThisTurn;
  const choices = first ? offers.slice(0, 1) : offers;
  const requests = active ? [active] : choices;
  // On a phone the letter sits above the map. Bring the response back
  // into view when a player taps a District or advances time.
  useEffect(() => {
    if (hidden || !letter.current) return;
    letter.current.scrollTop = 0;
    if (window.matchMedia('(max-width: 800px)').matches) window.scrollTo(0, 0);
    letter.current.focus({ preventScroll: true });
  }, [reading, state, hidden]);
  const current =
    reading ??
    active?.districtId ??
    (choices.length === 1 ? choices[0].districtId : null);
  const request = requests.find((r) => r.districtId === current);
  const seals = earnedSeals(state);
  const medal = petitionMedal(state);
  const district = current && state.districts[current];
  const nextYear = state.year + getEraDef(state.eraId).yearsPerTurn;
  const showFlourishing = state.turn >= 2;
  const projection = estimateNextTurnTreasury(state);
  const waitForFunds = !onUndo && needsFunds(state);
  const art = getEraPresentation(state.eraId).prologueSlides;
  const read = (id: DistrictId) => {
    if (id === reading) {
      letter.current?.scrollIntoView({ block: 'center' });
      return;
    }
    onSelect(id);
    setReading(id);
  };
  return (
    <main inert={hidden} className="petition-play" aria-label="Petition view">
      <section className="petition-map" aria-label="Philadelphia Districts">
        <div className="flex items-center justify-between gap-2 text-sm">
          <h2 className="font-atlas font-bold text-xl">
            Philadelphia · {state.year}
          </h2>
          {state.turn >= 3 && (
            <button className="petition-link" onClick={onBriefing}>
              Read full briefing
            </button>
          )}
        </div>
        <PhillyMap
          city={state}
          districts={state.districts}
          corridors={state.corridors}
          seals={seals}
          selectedDistrictId={current ?? selected}
          petitionMap={{
            requests: requests.map((p) => p.districtId),
            showFlourishing,
          }}
          year={state.year}
          activeLens="flourishing"
          murmursEnabled={false}
          lastTurnEvents={lawEvents}
          onSelectDistrict={read}
        />
        <p className="text-center text-sm text-[var(--ink-secondary)]">
          {showFlourishing
            ? 'Human Flourishing · Higher numbers mean better conditions on average.'
            : 'Select a District to learn about it.'}
        </p>
      </section>
      <section
        ref={letter}
        tabIndex={-1}
        className="petition-letter atlas-card outline-none"
        aria-label="District requests"
      >
        {urgent && (!reading || request) ? (
          <UrgentNotice state={state} />
        ) : current ? (
          <DistrictPlate era={state.eraId} district={current} />
        ) : (
          <img
            className="petition-plate"
            src={art[state.eraId === 'era1' ? 2 : 0].imageSrc}
            alt=""
          />
        )}
        <div className="petition-copy">
          {reading && !request && district ? (
            <>
              <h2 className="font-atlas font-bold text-3xl">{district.name}</h2>
              <p>{district.historicalNote}</p>
              <p>
                Population{' '}
                {district.cohorts
                  .reduce((n, c) => n + c.population, 0)
                  .toLocaleString()}
              </p>
              {family?.(reading)}
              <button
                className="petition-link"
                onClick={() => onInspect(reading)}
              >
                Inspect in full Atlas →
              </button>
              <button
                className="petition-primary"
                onClick={() => setReading(null)}
              >
                Back to petitions
              </button>
            </>
          ) : (
            <>
              {(!request || (urgent && !reading)) && <Outcome state={state} />}
              {waitForFunds ? (
                <>
                  <h2 className="font-atlas font-bold text-2xl">
                    The Treasury is running low
                  </h2>
                  <p>
                    No petition is affordable. Open the full Atlas to change
                    policy or wait for tax revenue. Waiting stops when you can
                    fund a project or face a historical decision.
                  </p>
                </>
              ) : request ? (
                <Request
                  state={state}
                  p={request}
                  onFund={onFund}
                  onCompare={
                    !active && choices.length > 1
                      ? () => setReading(null)
                      : undefined
                  }
                />
              ) : (
                <>
                  <div>
                    <p className="petition-kicker">
                      {medal ? '★ ' + medal + ' · ' : ''}
                      {seals.size} / {medal ? 12 : sealGoal} District seals
                    </p>
                    <h2 className="font-atlas font-bold text-2xl">
                      {choices.length
                        ? 'Who will you help next?'
                        : 'No new petitions'}
                    </h2>
                    {!urgent && (
                      <p className="text-sm mt-1">
                        {medal
                          ? medal === 'Gold'
                            ? 'Every District has a seal.'
                            : 'Earn all 12 seals for Silver and keep five bold promises for Gold (' +
                              stretchWins(state) +
                              '/5).'
                          : 'Keep a promise in eight different Districts to earn Bronze.'}
                      </p>
                    )}
                  </div>
                  {choices.map((p) => (
                    <button
                      className="petition-choice"
                      key={p.districtId}
                      onClick={() => read(p.districtId)}
                    >
                      <span className="petition-kicker">
                        {p.grant === stretchGrant ? 'Bold · ' : ''}
                        {topics[p.measure].name} ·{' '}
                        {seals.has(p.districtId) ? 'Sealed' : 'New seal'}
                      </span>
                      <span className="font-atlas text-xl font-bold block">
                        {shortDistrictName(state.districts[p.districtId].name)}{' '}
                        →
                      </span>
                      <span className="text-sm">
                        Raise{' '}
                        {petitionFloor(
                          state.districts[p.districtId],
                          p.measure,
                        )}{' '}
                        to {p.target} by {p.deadline} · +{state.currencySymbol}
                        {p.grant}
                      </span>
                    </button>
                  ))}
                  {state.turn === 1 && (
                    <p className="text-sm text-[var(--ink-secondary)]">
                      Compare both before you spend. A bold petition asks for a
                      bigger change and pays a larger grant.
                    </p>
                  )}
                </>
              )}
              {projection.projectedTreasury < lowFundsThreshold && (
                <p className="text-sm text-[var(--philly-brick)]">
                  Expect about {state.currencySymbol}
                  {projection.projectedTreasury} next turn before grants.{' '}
                  {projection.netDelta < 0 ? 'Upkeep exceeds tax income.' : ''}
                </p>
              )}
              <div className="flex items-center justify-between gap-4">
                {onUndo && (
                  <button className="petition-link" onClick={onUndo}>
                    ↶ Undo
                  </button>
                )}
                <button
                  className={
                    active || waitForFunds
                      ? 'petition-primary flex-1'
                      : 'petition-link'
                  }
                  onClick={() => onAdvance(waitForFunds ? 5 : 1)}
                >
                  {waitForFunds
                    ? 'Wait for funds · up to 10 years →'
                    : active
                      ? 'Advance to ' + nextYear + ' →'
                      : urgent
                        ? nextYear >= urgent.deadline
                          ? 'Pass · risk losing ' + urgentCost + ' Legitimacy →'
                          : 'Pass · one turn will remain →'
                        : 'Pass without pledging · ' + nextYear + ' →'}
                </button>
              </div>
            </>
          )}
        </div>
      </section>
    </main>
  );
}
