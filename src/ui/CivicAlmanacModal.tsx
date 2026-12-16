import { useEffect, useMemo, useRef, useState } from 'react';
import { getEraDef } from '../sim/eras';
import { explainCityPortrait } from '../sim/flourishing';
import type { GameState, HistoricalCurrent } from '../sim/types';
import { getEraPresentation } from './eraPresentation';
import { getVisualEraPhase } from './theme';

export type AlmanacTab = 'portrait' | 'era' | 'factions' | 'chronicle';

interface CivicAlmanacModalProps {
  open: boolean;
  initialTab: AlmanacTab;
  onClose: () => void;
  state: GameState;
  activeCurrents: HistoricalCurrent[];
  aiDispatchNote: Record<number, string>;
  onOpenSource: (sourceId: string) => void;
}

const ERA_PHASES_GUIDE = [
  {
    id: 'proprietary',
    label: 'Proprietary Copperplate',
    period: '1682–1764',
    summary:
      'William Penn’s founding charter and Thomas Holme’s 1683 engraved copperplate Portraiture. Warm rag paper, Pine Square green, and old-style serif survey cartography reflect an agrarian-mercantile river town negotiating treaties with the Lenape.',
  },
  {
    id: 'federal',
    label: 'Federal Broadsheet & Brick',
    period: '1765–1824',
    summary:
      'Revolutionary printing presses, constitutional debate, yellow fever boards of health, and Philadelphia rowhouse clay brick. Editorial terracotta rules and crisp broadsheet stock reflect heightened civic contestation and public health institutions.',
  },
  {
    id: 'industrial',
    label: 'Pre-Consolidation Lithograph',
    period: '1825–1853',
    summary:
      'Schuylkill coal canals, Kensington textile mills, parish riots, and the 1854 Act of Consolidation uniting 28 divided townships into one city.',
  },
  {
    id: 'workshop',
    label: 'Workshop Foundry & Tabular Folio',
    period: '1854–1919',
    summary:
      'Baldwin locomotives, Catto’s streetcar fight, and W.E.B. Du Bois’s empirical Seventh Ward survey ledger contrasting Broad Street wealth against alley distress.',
  },
  {
    id: 'redline',
    label: 'Federal Survey & Credit Map',
    period: '1920–1950',
    summary:
      'Great Migration tenements, 1937 HOLC redlining grades, and interwar civil-rights mobilization under wartime transit and defense pressure.',
  },
  {
    id: 'modernist',
    label: 'Home Rule Charter Blueprint',
    period: '1951–1979',
    summary:
      'The 1951 Home Rule Charter, Edmund Bacon’s Center City blueprint, OIC selective patronage, and the South Street Crosstown defense.',
  },
  {
    id: 'postindustrial',
    label: 'Eds & Meds Anchor Gazette',
    period: '1980–2019',
    summary:
      'Clean archival stock reflecting university-hospital anchors, 10-year tax abatements, LOOP homeowner relief, and global immigrant corridors.',
  },
  {
    id: 'commons',
    label: 'Public Commons & Canopy Atlas',
    period: '2020–2050',
    summary:
      'River-green broadsheet built around SEPTA fiscal lifelines, a 30% urban tree canopy target, and climate-resilient shared commons.',
  },
] as const;

export function CivicAlmanacModal({
  open,
  initialTab,
  onClose,
  state,
  activeCurrents,
  aiDispatchNote,
  onOpenSource,
}: CivicAlmanacModalProps) {
  const dialogRef = useRef<HTMLDialogElement | null>(null);
  const [tab, setTab] = useState<AlmanacTab>(initialTab);

  useEffect(() => {
    setTab(initialTab);
  }, [initialTab, open]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (open && !dialog.open) {
      dialog.showModal();
    } else if (!open && dialog.open) {
      dialog.close();
    }
  }, [open]);

  // Mandatory Safari light-dismiss fallback per Modern Web Guidance
  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if ('closedBy' in HTMLDialogElement.prototype) return;

    const handleClick = (event: MouseEvent) => {
      if (event.target !== dialog) return;
      const rect = dialog.getBoundingClientRect();
      const insideContent =
        rect.top <= event.clientY &&
        event.clientY <= rect.top + rect.height &&
        rect.left <= event.clientX &&
        event.clientX <= rect.left + rect.width;
      if (!insideContent) {
        dialog.close();
      }
    };

    dialog.addEventListener('click', handleClick);
    return () => dialog.removeEventListener('click', handleClick);
  }, []);

  const explanation = useMemo(
    () =>
      explainCityPortrait(
        state.districts,
        state.factions,
        state.stewardLegitimacy,
      ),
    [state.districts, state.factions, state.stewardLegitimacy],
  );

  const currentEraPhase = getVisualEraPhase(state.year);

  if (!open) {
    return (
      <dialog
        ref={dialogRef}
        {...({ closedby: 'any' } as Record<string, string>)}
        onClose={onClose}
        aria-label="Civic Almanac"
        className="hidden"
      />
    );
  }

  return (
    <dialog
      ref={dialogRef}
      {...({ closedby: 'any' } as Record<string, string>)}
      onClose={onClose}
      aria-labelledby="almanac-title"
      className="m-auto w-[min(94vw,860px)] max-h-[88vh] overflow-y-auto rounded-xl border-2 border-[var(--philly-brass)] bg-[var(--paper-card)] p-0 text-[var(--ink-primary)] shadow-2xl"
    >
      <div className="sticky top-0 z-10 border-b border-[var(--paper-rule)] bg-[var(--paper-inset)] px-5 py-3.5">
        <div className="flex items-start justify-between gap-4">
          <div>
            <div className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[var(--philly-brick)]">
              Philadelphia Civic Almanac · {state.year}
            </div>
            <h2
              id="almanac-title"
              className="font-atlas text-xl font-bold text-[var(--ink-primary)]"
            >
              {tab === 'portrait' && `City Portrait: ${state.portrait.archetype}`}
              {tab === 'era' && `Era Style & Currents: ${currentEraPhase.label}`}
              {tab === 'factions' && 'Factions & Institutional Inertia'}
              {tab === 'chronicle' && 'Civic Chronicle & Dispatches'}
            </h2>
          </div>
          <button
            type="button"
            onClick={() => dialogRef.current?.close()}
            className="rounded border border-[var(--paper-rule)] bg-[var(--paper-card)] px-3 py-1 text-xs font-semibold hover:bg-[var(--paper-bg)] cursor-pointer"
          >
            Close
          </button>
        </div>

        {/* Navigation Tabs */}
        <div
          role="tablist"
          aria-label="Civic Almanac sections"
          className="mt-3 flex flex-wrap gap-1.5 text-xs"
        >
          {(
            [
              ['portrait', 'City Portrait'],
              ['era', 'Era & Style'],
              ['factions', 'Factions & Inertia'],
              ['chronicle', `Civic Chronicle (${state.chronicle.length})`],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              role="tab"
              aria-selected={tab === id}
              onClick={() => setTab(id)}
              className={`rounded-md px-3 py-1.5 font-semibold cursor-pointer ${
                tab === id
                  ? 'bg-[var(--philly-accent)] text-white shadow-xs'
                  : 'border border-[var(--paper-rule)] bg-[var(--paper-card)] text-[var(--ink-secondary)] hover:bg-[var(--paper-bg)]'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      <div className="p-5 space-y-4 bg-[var(--paper-bg)] text-xs">
        {/* TAB 1: CITY PORTRAIT EXPLANATION */}
        {tab === 'portrait' && (
          <div className="space-y-4">
            <section className="atlas-card rounded-lg p-4 space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <span className="text-[11px] font-semibold uppercase tracking-wider text-[var(--philly-brick)]">
                    Active Classification
                  </span>
                  <h3 className="font-atlas text-lg font-bold text-[var(--ink-primary)]">
                    {explanation.portrait.archetype}
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => onOpenSource('sen-nussbaum-vanderweele')}
                  className="text-xs underline text-[var(--philly-pine)] hover:text-[var(--ink-primary)] cursor-pointer"
                >
                  Human Flourishing Methodology →
                </button>
              </div>
              <p className="text-xs text-[var(--ink-secondary)] leading-relaxed">
                {explanation.portrait.summary}
              </p>
              <div className="rounded border border-[var(--philly-brass)]/50 bg-[var(--paper-inset)] p-3 text-xs text-[var(--ink-primary)] leading-relaxed">
                <strong className="text-[var(--philly-brick)]">Why this is the current portrait:</strong>{' '}
                {explanation.matchedReason}
              </div>

              {explanation.highestCohort && explanation.lowestCohort && (
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 pt-1">
                  <div className="rounded border border-[var(--paper-rule)] bg-[var(--paper-bg)] p-2.5">
                    <div className="text-[10px] uppercase text-[var(--ink-muted)]">
                      Highest-Flourishing Cohort
                    </div>
                    <div className="font-semibold text-[var(--ink-primary)] mt-0.5">
                      {explanation.highestCohort.label}
                    </div>
                    <div className="text-[11px] text-[var(--ink-secondary)]">
                      {explanation.highestCohort.districtName} · Score{' '}
                      <strong className="font-mono-data">
                        {explanation.highestCohort.overall}
                      </strong>
                    </div>
                  </div>
                  <div className="rounded border border-[var(--paper-rule)] bg-[var(--paper-bg)] p-2.5">
                    <div className="text-[10px] uppercase text-[var(--ink-muted)]">
                      Equity Floor (Lowest Cohort)
                    </div>
                    <div className="font-semibold text-[var(--ink-primary)] mt-0.5">
                      {explanation.lowestCohort.label}
                    </div>
                    <div className="text-[11px] text-[var(--ink-secondary)]">
                      {explanation.lowestCohort.districtName} · Score{' '}
                      <strong className="font-mono-data">
                        {explanation.lowestCohort.overall}
                      </strong>
                    </div>
                  </div>
                  <div className="rounded border border-[var(--paper-rule)] bg-[var(--paper-bg)] p-2.5">
                    <div className="text-[10px] uppercase text-[var(--ink-muted)]">
                      Inequality Spread
                    </div>
                    <div className="font-bold font-mono-data text-base text-[var(--philly-brick)] mt-0.5">
                      {explanation.portrait.equityGap} pts
                    </div>
                    <div className="text-[11px] text-[var(--ink-secondary)]">
                      Max − Floor across wards
                    </div>
                  </div>
                </div>
              )}
            </section>

            <section className="space-y-2">
              <h3 className="font-atlas text-sm font-bold text-[var(--ink-primary)]">
                How City Portraits Are Determined (Evaluated in Priority Order)
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                {explanation.rules.map((rule) => (
                  <div
                    key={rule.archetype}
                    className={`rounded-lg border p-3 ${
                      rule.isCurrent
                        ? 'border-[var(--philly-brick)] bg-[var(--paper-card)] ring-1 ring-[var(--philly-brick)]/40'
                        : 'border-[var(--paper-rule)] bg-[var(--paper-card)]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-atlas font-bold text-sm text-[var(--ink-primary)]">
                        {rule.archetype}
                      </span>
                      {rule.isCurrent && (
                        <span className="rounded-full bg-[var(--philly-brick)] px-2 py-0.5 text-[10px] font-semibold uppercase text-white">
                          Current
                        </span>
                      )}
                    </div>
                    <p className="mt-1 text-[11px] text-[var(--ink-secondary)]">
                      {rule.summary}
                    </p>
                    {rule.criteria.length > 0 && (
                      <div className="mt-2 space-y-1">
                        {rule.criteria.map((c) => (
                          <div
                            key={c.label}
                            className="flex items-center justify-between rounded bg-[var(--paper-bg)] px-2 py-1 text-[11px]"
                          >
                            <span className="text-[var(--ink-secondary)]">{c.label}</span>
                            <span className="font-mono-data font-semibold">
                              {c.current}{' '}
                              <span
                                className={
                                  c.met ? 'text-[var(--philly-pine)]' : 'text-[var(--ink-muted)]'
                                }
                              >
                                ({c.target} {c.met ? '✓' : '·'})
                              </span>
                            </span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </section>
          </div>
        )}

        {/* TAB 2: ERA PHASE & EXOGENOUS CURRENTS */}
        {tab === 'era' && (
          <div className="space-y-4">
            <section className="atlas-card rounded-lg p-4 space-y-2">
              <div className="text-[11px] font-semibold uppercase tracking-wider text-[var(--philly-pine)]">
                Visual Periods · {getEraDef(state.eraId).label}
              </div>
              <p className="text-xs leading-relaxed text-[var(--ink-secondary)]">
                As you guide Philadelphia across the{' '}
                {getEraPresentation(state.eraId).yearsLabel} era (starting with{' '}
                {getEraPresentation(state.eraId).guide.name}), both the
                city&rsquo;s institutions and the Atlas&rsquo;s visual register
                evolve across four centuries of urban cartography.
              </p>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5 pt-2">
                {ERA_PHASES_GUIDE.map((phase) => {
                  const active = phase.id === currentEraPhase.id;
                  return (
                    <div
                      key={phase.id}
                      className={`rounded-lg border p-3 ${
                        active
                          ? 'border-[var(--philly-accent)] bg-[var(--philly-accent-soft)]'
                          : 'border-[var(--paper-rule)] bg-[var(--paper-bg)]'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-1">
                        <span className="font-mono-data text-[11px] font-semibold text-[var(--ink-muted)]">
                          {phase.period}
                        </span>
                        {active && (
                          <span className="rounded bg-[var(--philly-accent)] px-1.5 py-0.5 text-[10px] font-semibold text-white">
                            Active ({state.year})
                          </span>
                        )}
                      </div>
                      <div className="mt-1 font-atlas text-sm font-bold text-[var(--ink-primary)]">
                        {phase.label}
                      </div>
                      <p className="mt-1 text-[11px] leading-relaxed text-[var(--ink-secondary)]">
                        {phase.summary}
                      </p>
                    </div>
                  );
                })}
              </div>
            </section>

            <section className="atlas-card rounded-lg p-4 space-y-2.5">
              <h3 className="font-atlas text-sm font-bold text-[var(--ink-primary)]">
                Active Exogenous Historical Currents ({state.year})
              </h3>
              <p className="text-[11px] text-[var(--ink-secondary)]">
                Regional and Atlantic forces acting upon Philadelphia from outside, leaving local institutional responses open to alternate history.
              </p>
              <div className="space-y-2">
                {activeCurrents.map((cur) => (
                  <div
                    key={cur.id}
                    className="rounded border border-[var(--paper-rule)] bg-[var(--paper-bg)] p-3"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-semibold text-[var(--ink-primary)]">
                        {cur.title} ({cur.startYear}–{cur.endYear})
                      </span>
                      {cur.sourceIds[0] && (
                        <button
                          type="button"
                          onClick={() => onOpenSource(cur.sourceIds[0])}
                          className="text-[11px] underline text-[var(--philly-pine)] cursor-pointer"
                        >
                          primary source
                        </button>
                      )}
                    </div>
                    <p className="mt-1 text-xs text-[var(--ink-secondary)] leading-relaxed">
                      {cur.summary}
                    </p>
                  </div>
                ))}
              </div>
            </section>
          </div>
        )}

        {/* TAB 3: FACTIONS & INSTITUTIONAL INERTIA */}
        {tab === 'factions' && (
          <section className="atlas-card rounded-lg p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--paper-rule)] pb-2">
              <div>
                <h3 className="font-atlas text-base font-bold text-[var(--ink-primary)]">
                  Factions &amp; Institutional Inertia
                </h3>
                <p className="text-[11px] text-[var(--ink-secondary)]">
                  Organized coalitions contest municipal legitimacy. Higher inertia resists sudden governance shifts.
                </p>
              </div>
              <div className="text-right">
                <div className="text-[10px] uppercase text-[var(--ink-muted)]">
                  Rational-Legal Civil Service
                </div>
                <div className="font-mono-data text-sm font-bold text-[var(--ink-primary)]">
                  {state.portrait.bureaucraticRationality}/100
                </div>
              </div>
            </div>

            <div className="space-y-2">
              {state.factions.map((f) => (
                <div
                  key={f.id}
                  className="rounded border border-[var(--paper-rule)] bg-[var(--paper-bg)] p-3 flex flex-wrap items-center justify-between gap-3"
                >
                  <div className="min-w-[220px] flex-1">
                    <div className="font-semibold text-sm text-[var(--ink-primary)]">
                      {f.name}
                    </div>
                    <div className="text-xs text-[var(--ink-secondary)] mt-0.5">
                      {f.orientation}
                    </div>
                  </div>
                  <div className="flex flex-wrap gap-3 text-xs font-mono-data">
                    <div className="rounded bg-[var(--paper-inset)] px-2.5 py-1">
                      Power <strong>{Math.round(f.power)}%</strong>
                    </div>
                    <div
                      className="rounded bg-[var(--paper-inset)] px-2.5 py-1 cursor-help"
                      title="Institutional Inertia: how strongly this faction slows sudden shifts in District governance modes."
                    >
                      Inertia <strong>{Math.round(f.institutionalInertia)}</strong>
                    </div>
                    <div
                      className="rounded bg-[var(--paper-inset)] px-2.5 py-1 cursor-help"
                      title="Patronage Bias: tendency toward personal favors over impartial civil service (lowered by Civil Service Reform)."
                    >
                      Patronage <strong>{Math.round(f.patronageBias)}</strong>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* TAB 4: CIVIC CHRONICLE */}
        {tab === 'chronicle' && (
          <section className="atlas-card rounded-lg p-4 space-y-3">
            <div>
              <h3 className="font-atlas text-base font-bold text-[var(--ink-primary)]">
                Civic Chronicle &amp; Sociological Dispatch
              </h3>
              <p className="text-[11px] text-[var(--ink-secondary)]">
                Permanent ledger of turns, Historical Currents, and Inflection Point decisions since {getEraDef(state.eraId).startYear}.
              </p>
            </div>
            <div className="space-y-2.5">
              {state.chronicle.map((entry) => (
                <div
                  key={`${entry.turn}-${entry.headline}`}
                  className="rounded border border-[var(--paper-rule)] bg-[var(--paper-bg)] p-3 text-xs"
                >
                  <div className="flex items-center justify-between font-semibold text-[var(--ink-primary)]">
                    <span>{entry.headline}</span>
                    <span className="font-mono-data text-[11px] text-[var(--ink-muted)]">
                      {entry.year}
                    </span>
                  </div>
                  <p className="mt-1 text-[var(--ink-secondary)] leading-relaxed">
                    {entry.kind !== 'inflection'
                      ? (aiDispatchNote[entry.turn] ?? entry.sociologicalNote)
                      : entry.sociologicalNote}
                  </p>
                  <div className="mt-2 flex flex-wrap gap-1.5 text-[11px] font-mono-data text-[var(--ink-secondary)]">
                    {entry.keyDeltas.map((d) => (
                      <span
                        key={d}
                        className="rounded bg-[var(--paper-inset)] px-2 py-0.5"
                      >
                        {d}
                      </span>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}
      </div>
    </dialog>
  );
}
