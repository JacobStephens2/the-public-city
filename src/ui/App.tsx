import { useEffect, useState } from 'react';
import {
  fetchLiveSociologicalDispatch,
  fetchLiveStreetVoices,
  fetchLlmStatus,
  type LlmStatus,
} from '../llm/client';
import {
  advanceTurn,
  applyStewardAction,
  createInitialState,
  resolveInflectionChoice,
} from '../sim/engine';
import {
  ERA1_HISTORICAL_CURRENTS,
  ERA1_INFLECTION_POINTS,
} from '../sim/era1Data';
import type {
  DistrictId,
  GameState,
  SociologicalLens,
  StewardAction,
  StreetVoice,
} from '../sim/types';
import { DistrictInspector } from './DistrictInspector';
import { InflectionModal } from './InflectionModal';
import { MusicPlayer } from './MusicPlayer';
import { PhillyMap } from './PhillyMap';
import { PrologueIntro } from './PrologueIntro';
import { SourcesCodexModal } from './SourcesCodexModal';
import { StewardControls } from './StewardControls';
import {
  TutorialGuide,
  type TutorialHighlightTarget,
} from './TutorialGuide';

const LENS_DEFS: {
  id: SociologicalLens;
  label: string;
  theorists: string;
  description: string;
  sourceId: string;
}[] = [
  {
    id: 'flourishing',
    label: 'Human Flourishing',
    theorists: 'Sen · Nussbaum · VanderWeele',
    description:
      'Composite Cohort capabilities across material security, health, belonging, dignity, and civic voice.',
    sourceId: 'sen-nussbaum-vanderweele',
  },
  {
    id: 'material',
    label: 'Material & Rent',
    theorists: 'Marx · Harvey · Alonso · Forrester',
    description:
      'Land-rent gradients, housing quality aging, and wage-to-rent displacement pressures.',
    sourceId: 'marx-harvey',
  },
  {
    id: 'cohesion',
    label: 'Cohesion & Plausibility',
    theorists: 'Durkheim · Berger · Du Bois',
    description:
      'Solidarity & Plausibility Structures anchored by Civic Institutions vs. turnover Anomie.',
    sourceId: 'berger-luckmann',
  },
  {
    id: 'power',
    label: 'Power & Closure',
    theorists: 'Weber · Tilly · Memmi · Foucault',
    description:
      'Sovereign/disciplinary/biopolitical modes, status exclusion, and bureaucratic vs. machine power.',
    sourceId: 'foucault-biopolitics',
  },
  {
    id: 'sorting',
    label: 'Contact & Sorting',
    theorists: 'Simmel · Schelling · Axelrod',
    description:
      'Crosscutting Public Spheres vs. neighborhood tipping segregation across Transit Corridors.',
    sourceId: 'schelling-segregation',
  },
];

function shouldShowPrologueOnLoad(): boolean {
  if (typeof window === 'undefined') return false;
  const params = new URLSearchParams(window.location.search);
  if (params.get('intro') === '1') return true;
  if (params.get('skipIntro') === '1' || params.get('ai') === 'off') {
    return false;
  }
  return window.localStorage.getItem('philly-prologue-seen') !== 'true';
}

function DeltaTag({ delta }: { delta: number | null }) {
  if (delta === null || Math.abs(delta) < 0.1) return null;
  const up = delta > 0;
  return (
    <span
      className={`ml-1 text-[10px] font-semibold ${
        up ? 'text-[#2c5e3b]' : 'text-[#9c3b28]'
      }`}
    >
      {up ? '▲' : '▼'}
      {Math.abs(Math.round(delta * 10) / 10)}
    </span>
  );
}

export function App() {
  const [state, setState] = useState<GameState>(() => createInitialState(1682));
  const [prevPortrait, setPrevPortrait] = useState<{
    meanFlourishing: number;
    equityFloor: number;
    solidarityIndex: number;
  } | null>(null);
  const [prologueOpen, setPrologueOpen] = useState<boolean>(() =>
    shouldShowPrologueOnLoad(),
  );
  const [selectedDistrictId, setSelectedDistrictId] =
    useState<DistrictId>('old-city');
  const [activeLens, setActiveLens] = useState<SociologicalLens>('flourishing');
  const [codexOpen, setCodexOpen] = useState(false);
  const [codexSourceId, setCodexSourceId] = useState<string | null>(null);
  const [guideOpen, setGuideOpen] = useState(() => {
    if (typeof window === 'undefined') return true;
    return window.localStorage.getItem('philly-tutorial-dismissed') !== 'true';
  });
  const [highlightTarget, setHighlightTarget] =
    useState<TutorialHighlightTarget>(null);

  const [llmStatus, setLlmStatus] = useState<LlmStatus>({
    available: false,
    provider: 'none',
    voiceModel: '',
    dispatchModel: '',
  });
  const [liveAiEnabled, setLiveAiEnabled] = useState(true);
  const [aiVoicesCache, setAiVoicesCache] = useState<
    Record<string, StreetVoice[]>
  >({});
  const [aiDispatchNote, setAiDispatchNote] = useState<Record<number, string>>(
    {},
  );

  useEffect(() => {
    void fetchLlmStatus().then((s) => setLlmStatus(s));
  }, []);

  const selectedDistrict = state.districts[selectedDistrictId];
  const voiceCacheKey = `${state.turn}:${selectedDistrictId}`;

  useEffect(() => {
    if (!llmStatus.available || !liveAiEnabled) return;
    if (aiVoicesCache[voiceCacheKey]) return;

    let cancelled = false;
    void fetchLiveStreetVoices(state, selectedDistrict).then((voices) => {
      if (!cancelled && voices) {
        setAiVoicesCache((prev) => ({ ...prev, [voiceCacheKey]: voices }));
      }
    });
    return () => {
      cancelled = true;
    };
  }, [
    llmStatus.available,
    liveAiEnabled,
    voiceCacheKey,
    state,
    selectedDistrict,
    aiVoicesCache,
  ]);

  useEffect(() => {
    if (!llmStatus.available || !liveAiEnabled || state.turn === 0) return;
    if (aiDispatchNote[state.turn]) return;

    let cancelled = false;
    void fetchLiveSociologicalDispatch(state).then((note) => {
      if (!cancelled && note) {
        setAiDispatchNote((prev) => ({ ...prev, [state.turn]: note }));
      }
    });
    return () => {
      cancelled = true;
    };
  }, [llmStatus.available, liveAiEnabled, state, aiDispatchNote]);

  const activeVoices =
    liveAiEnabled && aiVoicesCache[voiceCacheKey]
      ? aiVoicesCache[voiceCacheKey]
      : state.streetVoices[selectedDistrictId] ?? [];

  const currentLensInfo = LENS_DEFS.find((l) => l.id === activeLens)!;
  const activeCurrentObjs = ERA1_HISTORICAL_CURRENTS.filter((c) =>
    state.activeCurrents.includes(c.id),
  );
  const nextInflection = ERA1_INFLECTION_POINTS.find(
    (ip) => !state.resolvedInflections.includes(ip.id),
  );

  const handleAction = (action: StewardAction) => {
    setState((prev) => applyStewardAction(prev, action));
  };

  const handleAdvance = (turns: number) => {
    setPrevPortrait({
      meanFlourishing: state.portrait.meanFlourishing,
      equityFloor: state.portrait.equityFloor,
      solidarityIndex: state.portrait.solidarityIndex,
    });
    setState((prev) => {
      let cur = prev;
      for (let i = 0; i < turns; i++) {
        if (cur.pendingInflection || cur.failure || cur.eraComplete) break;
        cur = advanceTurn(cur);
      }
      return cur;
    });
  };

  const openCodex = (sourceId: string | null = null) => {
    setCodexSourceId(sourceId);
    setCodexOpen(true);
  };

  return (
    <div className="min-h-screen bg-[#f4efe4] text-[#1f1c18]">
      {/* Top Civic Header */}
      <header className="border-b border-[#cfc3ab] bg-[#faf6ed] px-4 py-3 shadow-xs">
        <div className="mx-auto max-w-[1400px] flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <h1 className="font-atlas text-xl font-bold tracking-tight text-[#1f1c18]">
                Philadelphia: Sociological City Atlas
              </h1>
              <span className="rounded-full border border-[#c6b79b] bg-[#efe7d6] px-2.5 py-0.5 text-xs font-semibold text-[#3a332b]">
                {state.year} · Turn {state.turn}
              </span>
              {state.consolidated1854 && (
                <span className="rounded-full bg-[#2c4c3e] px-2.5 py-0.5 text-xs font-semibold text-[#faf6ed]">
                  Consolidated 1854
                </span>
              )}
            </div>
            <p className="text-xs text-[#585046] mt-0.5">
              {state.eraLabel} · City Portrait:{' '}
              <strong className="text-[#1f1c18]">
                {state.portrait.archetype}
              </strong>
              {nextInflection && (
                <span className="ml-2 text-[#6b5d4d]">
                  · Next Inflection: ~{nextInflection.year}
                </span>
              )}
            </p>
          </div>

          {/* Core Humanist & Civic KPIs */}
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <div className="rounded border border-[#cfc3ab] bg-[#f4efe4] px-2.5 py-1">
              <div className="text-[10px] uppercase text-[#585046]">
                Human Flourishing
              </div>
              <div className="font-bold text-[#1f1c18]">
                {state.portrait.meanFlourishing}
                <DeltaTag
                  delta={
                    prevPortrait
                      ? state.portrait.meanFlourishing -
                        prevPortrait.meanFlourishing
                      : null
                  }
                />{' '}
                <span className="font-normal text-[#585046]">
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
            </div>

            <div className="rounded border border-[#cfc3ab] bg-[#f4efe4] px-2.5 py-1">
              <div className="text-[10px] uppercase text-[#585046]">
                Solidarity · Legitimacy
              </div>
              <div className="font-bold text-[#1f1c18]">
                {state.portrait.solidarityIndex}
                <DeltaTag
                  delta={
                    prevPortrait
                      ? state.portrait.solidarityIndex -
                        prevPortrait.solidarityIndex
                      : null
                  }
                />{' '}
                · {state.portrait.stewardLegitimacy}
              </div>
            </div>

            <div
              className="rounded border border-[#cfc3ab] bg-[#f4efe4] px-2.5 py-1 cursor-help"
              title="Revenue scales with Cohort wages & Steward Legitimacy; upkeep covers Civic Institutions, built Transit Corridors, and District policing modes."
            >
              <div className="text-[10px] uppercase text-[#585046]">
                Treasury · Pol Cap
              </div>
              <div className="font-bold text-[#1f1c18]">
                £{state.treasury} · {state.politicalCapital}/{state.maxPoliticalCapital}
              </div>
            </div>
          </div>

          {/* Turn Controls, Soundtrack & Codex */}
          <div className="flex flex-wrap items-center gap-2">
            <MusicPlayer state={state} />

            <button
              type="button"
              onClick={() => setPrologueOpen(true)}
              className="rounded border border-[#8f7e63] bg-[#efe7d6] px-2.5 py-1.5 text-xs font-semibold text-[#1f1c18] hover:bg-[#e4d9c0] cursor-pointer"
            >
              Prologue
            </button>

            {llmStatus.available && (
              <button
                type="button"
                onClick={() => setLiveAiEnabled((v) => !v)}
                className={`rounded border px-2.5 py-1.5 text-xs font-medium cursor-pointer ${
                  liveAiEnabled
                    ? 'border-[#2c4c3e] bg-[#e5efe8] text-[#1f3b2e]'
                    : 'border-[#cfc3ab] bg-[#f4efe4] text-[#585046]'
                }`}
              >
                AI Voices: {liveAiEnabled ? 'On' : 'Off'}
              </button>
            )}

            <button
              type="button"
              onClick={() => {
                setGuideOpen((v) => {
                  const next = !v;
                  if (typeof window !== 'undefined') {
                    window.localStorage.setItem(
                      'philly-tutorial-dismissed',
                      next ? 'false' : 'true',
                    );
                  }
                  return next;
                });
              }}
              className={`rounded border px-3 py-1.5 text-xs font-semibold cursor-pointer ${
                guideOpen
                  ? 'border-[#2c4c3e] bg-[#e5efe8] text-[#1f3b2e]'
                  : 'border-[#8f7e63] bg-[#efe7d6] text-[#1f1c18] hover:bg-[#e4d9c0]'
              }`}
            >
              Guide: Thomas Holme
            </button>

            <button
              type="button"
              onClick={() => openCodex(null)}
              className="rounded border border-[#8f7e63] bg-[#efe7d6] px-3 py-1.5 text-xs font-semibold text-[#1f1c18] hover:bg-[#e4d9c0] cursor-pointer"
            >
              Sources Codex
            </button>

            <button
              type="button"
              disabled={Boolean(
                state.pendingInflection || state.failure || state.eraComplete,
              )}
              onClick={() => handleAdvance(1)}
              className={`rounded bg-[#2c4c3e] px-3 py-1.5 text-xs font-semibold text-[#faf6ed] hover:bg-[#20392e] disabled:opacity-40 cursor-pointer ${
                highlightTarget === 'advance-btn'
                  ? 'ring-2 ring-[#2c4c3e] ring-offset-2 ring-offset-[#faf6ed]'
                  : ''
              }`}
            >
              Advance 2 Years
            </button>

            <button
              type="button"
              disabled={Boolean(
                state.pendingInflection || state.failure || state.eraComplete,
              )}
              onClick={() => handleAdvance(5)}
              className="rounded border border-[#2c4c3e] bg-[#faf6ed] px-2.5 py-1.5 text-xs font-semibold text-[#2c4c3e] hover:bg-[#e9f0ec] disabled:opacity-40 cursor-pointer"
            >
              +10 yrs
            </button>

            <button
              type="button"
              onClick={() => {
                setPrevPortrait(null);
                setState(createInitialState(1682));
                setAiVoicesCache({});
                setAiDispatchNote({});
              }}
              className="rounded border border-[#cfc3ab] px-2.5 py-1.5 text-xs text-[#585046] hover:bg-[#ebe3d2] cursor-pointer"
            >
              Reset
            </button>
          </div>
        </div>
      </header>

      {/* Sociological Lens Selector */}
      <nav
        aria-label="Sociological Lenses"
        className={`border-b border-[#dcd1ba] bg-[#efe7d6] px-4 py-2 ${
          highlightTarget === 'lens-bar' ? 'ring-2 ring-inset ring-[#2c4c3e]' : ''
        }`}
      >
        <div className="mx-auto max-w-[1400px] flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1.5">
            {LENS_DEFS.map((lens) => {
              const active = lens.id === activeLens;
              return (
                <button
                  key={lens.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setActiveLens(lens.id)}
                  className={`rounded-md px-3 py-1 text-xs font-medium transition-colors cursor-pointer ${
                    active
                      ? 'bg-[#1f1c18] text-[#faf6ed] shadow-xs'
                      : 'border border-[#cfc3ab] bg-[#faf6ed] text-[#3a332b] hover:bg-[#e8decb]'
                  }`}
                >
                  {lens.label}
                </button>
              );
            })}
          </div>
          <div className="text-xs text-[#4a4238] flex items-center gap-2">
            <span>
              <strong>{currentLensInfo.theorists}:</strong>{' '}
              {currentLensInfo.description}
            </span>
            <button
              type="button"
              onClick={() => openCodex(currentLensInfo.sourceId)}
              className="underline text-[#2c4c3e] hover:text-[#1f1c18] shrink-0 cursor-pointer"
            >
              source
            </button>
          </div>
        </div>
      </nav>

      {/* Status Banners: Failure or Era Complete */}
      {(state.failure || state.eraComplete) && (
        <div className="mx-auto max-w-[1400px] px-4 pt-3">
          {state.failure && (
            <div className="rounded-lg border border-[#b4503a] bg-[#f8e6e1] p-3 text-sm text-[#602114]">
              <strong>Civic Collapse ({state.failure.year}):</strong>{' '}
              {state.failure.title} — {state.failure.description}
            </div>
          )}
          {state.eraComplete && !state.failure && (
            <div className="rounded-lg border border-[#2c4c3e] bg-[#e5efe8] p-3 text-sm text-[#1a3428]">
              <strong>Era 1 Complete (1854):</strong> Philadelphia reached the Consolidation milestone as a{' '}
              <strong>{state.portrait.archetype}</strong> (Mean Human Flourishing{' '}
              <strong>{state.portrait.meanFlourishing}</strong>, Equity Floor{' '}
              <strong>{state.portrait.equityFloor}</strong>).{' '}
              <span className="text-xs">{state.portrait.summary}</span>
            </div>
          )}
        </div>
      )}

      {/* Main Workspace */}
      <main className="mx-auto max-w-[1400px] p-4 grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
        {/* Left/Center: Map + Historical Currents + Chronicle */}
        <div className="lg:col-span-7 space-y-4">
          <PhillyMap
            districts={state.districts}
            corridors={state.corridors}
            selectedDistrictId={selectedDistrictId}
            activeLens={activeLens}
            year={state.year}
            highlightDistrictId={
              highlightTarget === 'kensington' ? 'kensington' : null
            }
            onSelectDistrict={setSelectedDistrictId}
          />

          {/* Historical Currents & Factions Summary */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <section className="rounded-lg border border-[#cfc3ab] bg-[#faf6ed] p-3 shadow-xs">
              <h2 className="font-atlas text-sm font-bold text-[#1f1c18] mb-1.5">
                Exogenous Historical Currents
              </h2>
              <div className="space-y-1.5 text-xs">
                {activeCurrentObjs.map((cur) => (
                  <div
                    key={cur.id}
                    className="rounded border border-[#e2d7c1] bg-[#f4efe4] p-2"
                  >
                    <div className="font-semibold text-[#1f1c18]">
                      {cur.title} ({cur.startYear}–{cur.endYear})
                    </div>
                    <p className="text-[11px] text-[#585046] mt-0.5">
                      {cur.summary}
                    </p>
                  </div>
                ))}
              </div>
            </section>

            <section className="rounded-lg border border-[#cfc3ab] bg-[#faf6ed] p-3 shadow-xs">
              <div className="flex items-center justify-between mb-1.5">
                <h2 className="font-atlas text-sm font-bold text-[#1f1c18]">
                  Factions &amp; Institutional Inertia
                </h2>
                <span className="text-[11px] text-[#585046]">
                  Rational-Legal: {state.portrait.bureaucraticRationality}/100
                </span>
              </div>
              <div className="space-y-1.5 text-xs">
                {state.factions.map((f) => (
                  <div
                    key={f.id}
                    className="flex items-center justify-between rounded border border-[#e2d7c1] bg-[#f4efe4] px-2 py-1.5"
                  >
                    <div>
                      <div className="font-semibold text-[#1f1c18]">
                        {f.name}
                      </div>
                      <div className="text-[10px] text-[#585046]">
                        {f.orientation}
                      </div>
                    </div>
                    <div className="text-right shrink-0 text-[10px] text-[#3a332b]">
                      <div>
                        Power <strong>{Math.round(f.power)}%</strong>
                      </div>
                      <div>
                        Inertia {Math.round(f.institutionalInertia)}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          </div>

          {/* Turn Chronicle */}
          <section className="rounded-lg border border-[#cfc3ab] bg-[#faf6ed] p-3 shadow-xs">
            <h2 className="font-atlas text-sm font-bold text-[#1f1c18] mb-2">
              Civic Chronicle &amp; Sociological Dispatch
            </h2>
            <div className="space-y-2 max-h-56 overflow-y-auto pr-1">
              {state.chronicle.map((entry) => (
                <div
                  key={`${entry.turn}-${entry.headline}`}
                  className="rounded border border-[#e2d7c1] bg-[#f4efe4] p-2.5 text-xs"
                >
                  <div className="flex items-center justify-between font-semibold text-[#1f1c18]">
                    <span>{entry.headline}</span>
                    <span className="text-[10px] text-[#585046]">
                      {entry.year}
                    </span>
                  </div>
                  <p className="mt-1 text-[#3a332b]">
                    {entry.kind !== 'inflection'
                      ? (aiDispatchNote[entry.turn] ?? entry.sociologicalNote)
                      : entry.sociologicalNote}
                  </p>
                  <div className="mt-1 flex flex-wrap gap-2 text-[10px] text-[#585046]">
                    {entry.keyDeltas.map((d) => (
                      <span
                        key={d}
                        className="rounded bg-[#e6dcc8] px-1.5 py-0.5"
                      >
                        {d}
                      </span>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </section>
        </div>

        {/* Right: Guided Tutorial + District Inspector + Steward Controls */}
        <div className="lg:col-span-5 space-y-4">
          <TutorialGuide
            open={guideOpen}
            onClose={() => {
              setGuideOpen(false);
              if (typeof window !== 'undefined') {
                window.localStorage.setItem('philly-tutorial-dismissed', 'true');
              }
            }}
            state={state}
            selectedDistrict={selectedDistrict}
            selectedDistrictId={selectedDistrictId}
            activeLens={activeLens}
            llmAvailable={llmStatus.available && liveAiEnabled}
            onOpenSource={(id) => openCodex(id)}
            onHighlightChange={setHighlightTarget}
          />
          <DistrictInspector
            district={selectedDistrict}
            voices={activeVoices}
            onOpenSource={(id) => openCodex(id)}
          />
          <StewardControls
            state={state}
            district={selectedDistrict}
            highlightCharter={highlightTarget === 'charter-btn'}
            onAction={handleAction}
          />
        </div>
      </main>

      <InflectionModal
        inflection={state.pendingInflection}
        onChoose={(optId) =>
          setState((prev) => resolveInflectionChoice(prev, optId))
        }
        onOpenSource={(id) => openCodex(id)}
      />

      <SourcesCodexModal
        open={codexOpen}
        initialSourceId={codexSourceId}
        onClose={() => setCodexOpen(false)}
      />

      <PrologueIntro
        open={prologueOpen}
        onFinish={() => {
          setPrologueOpen(false);
          if (typeof window !== 'undefined') {
            window.localStorage.setItem('philly-prologue-seen', 'true');
          }
        }}
      />
    </div>
  );
}
