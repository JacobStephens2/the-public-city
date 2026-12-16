import { useEffect, useMemo, useRef, useState } from 'react';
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
import { logGameEvent, resetSessionId } from '../telemetry/client';
import { AdminDashboard } from './AdminDashboard';
import { DistrictInspector } from './DistrictInspector';
import { InflectionModal } from './InflectionModal';
import { type ArchivalMediaItem, MediaLightbox } from './MediaLightbox';
import { PhillyMap } from './PhillyMap';
import { PrologueIntro } from './PrologueIntro';
import { SettingsModal } from './SettingsModal';
import { SourcesCodexModal } from './SourcesCodexModal';
import { StewardControls } from './StewardControls';
import { getVisualEraPhase } from './theme';
import {
  clearSavedGame,
  loadSavedGame,
  saveGame,
} from './storage';
import {
  TutorialGuide,
  type TutorialHighlightTarget,
} from './TutorialGuide';
import { useSoundtrack } from './useSoundtrack';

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

function isAdminHash(): boolean {
  if (typeof window === 'undefined') return false;
  return window.location.hash.toLowerCase().startsWith('#admin');
}

export function App() {
  const initialSave = useMemo(() => loadSavedGame(), []);
  const [adminView, setAdminView] = useState<boolean>(() => isAdminHash());
  const [resetNonce, setResetNonce] = useState(0);
  const [state, setState] = useState<GameState>(
    () => initialSave?.state ?? createInitialState(1682),
  );
  const [prevPortrait, setPrevPortrait] = useState<{
    meanFlourishing: number;
    equityFloor: number;
    solidarityIndex: number;
  } | null>(null);
  const [prologueOpen, setPrologueOpen] = useState<boolean>(() =>
    initialSave ? false : shouldShowPrologueOnLoad(),
  );
  const [lightboxItem, setLightboxItem] = useState<ArchivalMediaItem | null>(
    null,
  );
  const [selectedDistrictId, setSelectedDistrictId] = useState<DistrictId>(
    () => initialSave?.selectedDistrictId ?? 'old-city',
  );
  const [activeLens, setActiveLens] = useState<SociologicalLens>(
    () => initialSave?.activeLens ?? 'flourishing',
  );
  const [codexOpen, setCodexOpen] = useState(false);
  const [codexSourceId, setCodexSourceId] = useState<string | null>(null);
  const [settingsOpen, setSettingsOpen] = useState(false);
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
  const [llmStatusLoaded, setLlmStatusLoaded] = useState(false);
  const [holmeSpeaking, setHolmeSpeaking] = useState(false);
  const [liveAiEnabled, setLiveAiEnabled] = useState(true);
  const [aiVoicesCache, setAiVoicesCache] = useState<
    Record<string, StreetVoice[]>
  >(() => initialSave?.aiVoicesCache ?? {});
  const [aiDispatchNote, setAiDispatchNote] = useState<Record<number, string>>(
    () => initialSave?.aiDispatchNote ?? {},
  );
  const sessionLoggedRef = useRef(false);

  const soundtrack = useSoundtrack({
    state,
    suspended: prologueOpen,
    ducked: holmeSpeaking,
  });

  useEffect(() => {
    saveGame({
      state,
      selectedDistrictId,
      activeLens,
      aiVoicesCache,
      aiDispatchNote,
    });
  }, [state, selectedDistrictId, activeLens, aiVoicesCache, aiDispatchNote]);

  useEffect(() => {
    const onHash = () => setAdminView(isAdminHash());
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, []);

  useEffect(() => {
    if (sessionLoggedRef.current) return;
    sessionLoggedRef.current = true;
    logGameEvent({
      type: 'session_start',
      year: state.year,
      turn: state.turn,
      archetype: state.portrait.archetype,
      meanFlourishing: state.portrait.meanFlourishing,
      equityFloor: state.portrait.equityFloor,
      solidarityIndex: state.portrait.solidarityIndex,
      treasury: state.treasury,
      politicalCapital: state.politicalCapital,
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    void fetchLlmStatus()
      .then((s) => setLlmStatus(s))
      .finally(() => setLlmStatusLoaded(true));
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
    setState((prev) => {
      const next = applyStewardAction(prev, action);
      if (next !== prev) {
        logGameEvent({
          type: 'steward_action',
          year: next.year,
          turn: next.turn,
          archetype: next.portrait.archetype,
          meanFlourishing: next.portrait.meanFlourishing,
          equityFloor: next.portrait.equityFloor,
          treasury: next.treasury,
          politicalCapital: next.politicalCapital,
          districtId: 'districtId' in action ? action.districtId : undefined,
          actionSummary:
            action.type === 'found-institution'
              ? `charter:${action.kind}`
              : action.type === 'shift-governance-mode'
                ? `mode:${action.mode}`
                : action.type === 'build-corridor'
                  ? `corridor:${action.corridorId}`
                  : action.type,
        });
      }
      return next;
    });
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
      if (cur !== prev) {
        logGameEvent({
          type: cur.failure
            ? 'failure'
            : cur.eraComplete
              ? 'era_complete'
              : 'turn_advance',
          year: cur.year,
          turn: cur.turn,
          archetype: cur.portrait.archetype,
          meanFlourishing: cur.portrait.meanFlourishing,
          equityFloor: cur.portrait.equityFloor,
          solidarityIndex: cur.portrait.solidarityIndex,
          treasury: cur.treasury,
          politicalCapital: cur.politicalCapital,
          note: cur.chronicle[0]?.headline,
        });
      }
      return cur;
    });
  };

  const openCodex = (sourceId: string | null = null) => {
    setCodexSourceId(sourceId);
    setCodexOpen(true);
  };

  const handleResetGame = () => {
    setPrevPortrait(null);
    clearSavedGame();
    resetSessionId();
    const fresh = createInitialState(1682);
    setState(fresh);
    setSelectedDistrictId('old-city');
    setActiveLens('flourishing');
    setAiVoicesCache({});
    setAiDispatchNote({});
    setGuideOpen(true);
    if (typeof window !== 'undefined') {
      window.localStorage.setItem('philly-tutorial-dismissed', 'false');
    }
    setResetNonce((n) => n + 1);
    logGameEvent({
      type: 'reset',
      year: fresh.year,
      turn: fresh.turn,
      archetype: fresh.portrait.archetype,
      meanFlourishing: fresh.portrait.meanFlourishing,
      equityFloor: fresh.portrait.equityFloor,
      treasury: fresh.treasury,
    });
  };

  if (adminView) {
    return (
      <AdminDashboard
        onBack={() => {
          if (typeof window !== 'undefined') {
            window.location.hash = '';
          }
          setAdminView(false);
        }}
      />
    );
  }

  const eraPhase = getVisualEraPhase(state.year);

  return (
    <div data-era-phase={eraPhase.id} className="atlas-surface min-h-screen">
      {/* Sticky Civic Overview Masthead */}
      <header className="sticky top-0 z-20 atlas-masthead-rule bg-[var(--paper-card)]/96 backdrop-blur-sm px-4 py-2 shadow-sm">
        <div className="mx-auto max-w-[1400px] flex flex-wrap lg:flex-nowrap items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            {/* Penn-Holme Grid & River Crest */}
            <svg
              viewBox="0 0 36 36"
              aria-hidden="true"
              className="hidden sm:block h-9 w-9 shrink-0 rounded border border-[var(--paper-rule)] bg-[var(--paper-inset)] p-1"
            >
              <path
                d="M11 3v30M25 3v30M3 12h30M3 24h30"
                stroke="var(--philly-pine)"
                strokeWidth="2"
              />
              <circle
                cx="18"
                cy="18"
                r="4"
                fill="var(--philly-brick)"
                stroke="var(--paper-card)"
                strokeWidth="1.5"
              />
            </svg>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-1.5">
                <h1 className="font-atlas text-lg sm:text-xl font-bold tracking-tight text-[var(--ink-primary)] whitespace-nowrap">
                  The Public City
                </h1>
                <span className="hidden 2xl:inline text-xs italic font-atlas text-[var(--ink-secondary)] whitespace-nowrap">
                  A Sociological Atlas of Philadelphia
                </span>
                <span className="rounded-full border border-[var(--paper-rule)] bg-[var(--paper-inset)] px-2 py-0.5 text-[11px] font-semibold font-mono-data text-[var(--ink-primary)] whitespace-nowrap">
                  {state.year} · Turn {state.turn}
                </span>
                <span className="rounded-full border border-[var(--paper-rule)] bg-[var(--philly-accent-soft)] px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-[var(--philly-accent)] whitespace-nowrap">
                  {eraPhase.label}
                </span>
                {state.consolidated1854 && (
                  <span className="rounded-full bg-[var(--philly-pine)] px-2 py-0.5 text-[11px] font-semibold text-white whitespace-nowrap">
                    Consolidated 1854
                  </span>
                )}
              </div>
              <p className="text-[11px] text-[var(--ink-secondary)] mt-0.5 truncate">
                Portrait:{' '}
                <strong className="text-[var(--ink-primary)]">
                  {state.portrait.archetype}
                </strong>
                {nextInflection && (
                  <span className="ml-2 text-[var(--ink-muted)]">
                    · Next Inflection: ~{nextInflection.year}
                  </span>
                )}
              </p>
            </div>
          </div>

          {/* Core Humanist & Civic KPIs with Du Bois micro-bars */}
          <div className="flex flex-wrap items-center gap-1.5 text-xs shrink-0">
            <div className="rounded border border-[var(--paper-rule)] bg-[var(--paper-bg)] px-2 py-1 min-w-[146px]">
              <div className="text-[10px] uppercase tracking-wide text-[var(--ink-secondary)]">
                Human Flourishing
              </div>
              <div className="font-bold font-mono-data text-[var(--ink-primary)]">
                {state.portrait.meanFlourishing}
                <DeltaTag
                  delta={
                    prevPortrait
                      ? state.portrait.meanFlourishing -
                        prevPortrait.meanFlourishing
                      : null
                  }
                />{' '}
                <span className="font-normal text-[var(--ink-secondary)]">
                  (Flr {state.portrait.equityFloor}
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
                    style={{ width: `${Math.min(100, state.portrait.meanFlourishing)}%` }}
                  />
                </div>
                <div className="h-1 w-full rounded-full bg-[#dcd1ba] overflow-hidden">
                  <div
                    className="h-full bg-[var(--philly-brick)]"
                    style={{ width: `${Math.min(100, state.portrait.equityFloor)}%` }}
                  />
                </div>
              </div>
            </div>

            <div className="rounded border border-[var(--paper-rule)] bg-[var(--paper-bg)] px-2 py-1">
              <div className="text-[10px] uppercase tracking-wide text-[var(--ink-secondary)]">
                Solidarity · Legit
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
                />{' '}
                · {state.portrait.stewardLegitimacy}
              </div>
            </div>

            <div
              className="rounded border border-[var(--paper-rule)] bg-[var(--paper-bg)] px-2 py-1 cursor-help"
              title="Revenue scales with Cohort wages & Steward Legitimacy; upkeep covers Civic Institutions, built Transit Corridors, and District policing modes."
            >
              <div className="text-[10px] uppercase tracking-wide text-[var(--ink-secondary)]">
                Treasury · Pol Cap
              </div>
              <div className="font-bold font-mono-data text-[var(--ink-primary)]">
                £{state.treasury} · {state.politicalCapital}/{state.maxPoliticalCapital}
              </div>
            </div>
          </div>

          {/* Primary Civic Controls (secondary items live in Settings) */}
          <div className="flex flex-wrap items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => openCodex(null)}
              className="rounded border border-[#8f7e63] bg-[#efe7d6] px-2.5 py-1.5 text-xs font-semibold text-[#1f1c18] hover:bg-[#e4d9c0] cursor-pointer whitespace-nowrap"
            >
              Sources Codex
            </button>

            <button
              type="button"
              onClick={() => setSettingsOpen(true)}
              aria-label="Open Settings"
              className="inline-flex items-center gap-1.5 rounded border border-[#8f7e63] bg-[#efe7d6] px-2.5 py-1.5 text-xs font-semibold text-[#1f1c18] hover:bg-[#e4d9c0] cursor-pointer whitespace-nowrap"
            >
              <svg
                viewBox="0 0 16 16"
                className="h-3.5 w-3.5 text-[#3a332b]"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.5"
                aria-hidden="true"
              >
                <circle cx="8" cy="8" r="2.3" />
                <path d="M8 1.5v1.6M8 12.9v1.6M1.5 8h1.6M12.9 8h1.6M3.4 3.4l1.1 1.1M11.5 11.5l1.1 1.1M12.6 3.4l-1.1 1.1M4.5 11.5l-1.1 1.1" strokeLinecap="round" />
              </svg>
              <span>Settings</span>
              {soundtrack.enabled && (
                <span
                  title="Soundtrack playing"
                  className="h-2 w-2 rounded-full bg-[#26473a]"
                />
              )}
            </button>

            <button
              type="button"
              disabled={Boolean(
                state.pendingInflection || state.failure || state.eraComplete,
              )}
              onClick={() => handleAdvance(1)}
              className={`rounded bg-[#2c4c3e] px-2.5 py-1.5 text-xs font-semibold text-[#faf6ed] hover:bg-[#20392e] disabled:opacity-40 cursor-pointer whitespace-nowrap ${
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
              className="rounded border border-[#2c4c3e] bg-[#faf6ed] px-2 py-1.5 text-xs font-semibold text-[#2c4c3e] hover:bg-[#e9f0ec] disabled:opacity-40 cursor-pointer whitespace-nowrap"
            >
              +10 yrs
            </button>
          </div>
        </div>
      </header>

      {/* Sociological Lens Selector */}
      <nav
        aria-label="Sociological Lenses"
        className={`border-b border-[var(--paper-rule)] bg-[var(--paper-inset)] px-4 py-2 ${
          highlightTarget === 'lens-bar' ? 'ring-2 ring-inset ring-[var(--philly-accent)]' : ''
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
                  onClick={() => {
                    setActiveLens(lens.id);
                    logGameEvent({
                      type: 'lens_change',
                      year: state.year,
                      turn: state.turn,
                      lens: lens.id,
                      districtId: selectedDistrictId,
                    });
                  }}
                  className={`rounded-md px-3 py-1 text-xs font-medium transition-colors cursor-pointer ${
                    active
                      ? 'bg-[var(--philly-accent)] text-white shadow-xs'
                      : 'border border-[var(--paper-rule)] bg-[var(--paper-card)] text-[var(--ink-primary)] hover:bg-[var(--paper-bg)]'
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
            key={resetNonce}
            open={guideOpen}
            suspended={prologueOpen}
            llmReady={llmStatusLoaded}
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
            onInspectMedia={setLightboxItem}
            onSpeakingChange={setHolmeSpeaking}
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
          setState((prev) => {
            const inf = prev.pendingInflection;
            const choice = inf?.options.find((o) => o.id === optId);
            const next = resolveInflectionChoice(prev, optId);
            if (inf && choice) {
              logGameEvent({
                type: 'inflection_choice',
                year: next.year,
                turn: next.turn,
                archetype: next.portrait.archetype,
                meanFlourishing: next.portrait.meanFlourishing,
                equityFloor: next.portrait.equityFloor,
                treasury: next.treasury,
                inflectionId: inf.id,
                choiceTitle: choice.label,
              });
            }
            return next;
          })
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
        onInspectMedia={setLightboxItem}
        onFinish={() => {
          setPrologueOpen(false);
          if (typeof window !== 'undefined') {
            window.localStorage.setItem('philly-prologue-seen', 'true');
          }
        }}
      />

      <MediaLightbox item={lightboxItem} onClose={() => setLightboxItem(null)} />

      <SettingsModal
        open={settingsOpen}
        onClose={() => setSettingsOpen(false)}
        soundtrack={soundtrack}
        guideOpen={guideOpen}
        onToggleGuide={() => {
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
        llmStatus={llmStatus}
        liveAiEnabled={liveAiEnabled}
        onToggleLiveAi={() => setLiveAiEnabled((v) => !v)}
        onOpenPrologue={() => setPrologueOpen(true)}
        onOpenAdmin={() => {
          if (typeof window !== 'undefined') {
            window.location.hash = 'admin';
          }
          setAdminView(true);
        }}
        onResetGame={handleResetGame}
      />

      <footer className="mt-4 border-t border-[var(--paper-rule)] bg-[var(--paper-card)] px-4 py-3 text-xs text-[var(--ink-secondary)]">
        <div className="mx-auto max-w-[1400px] flex flex-wrap items-center justify-between gap-2">
          <div>
            <strong className="font-atlas text-[var(--ink-primary)]">
              The Public City
            </strong>{' '}
            · {eraPhase.motifNote}
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => setPrologueOpen(true)}
              className="underline hover:text-[var(--ink-primary)] cursor-pointer"
            >
              Prologue: Between Two Rivers
            </button>
            <button
              type="button"
              onClick={() => openCodex(null)}
              className="underline hover:text-[var(--ink-primary)] cursor-pointer"
            >
              Sources Codex
            </button>
            <a
              href="#admin"
              onClick={(e) => {
                e.preventDefault();
                if (typeof window !== 'undefined') {
                  window.location.hash = 'admin';
                }
                setAdminView(true);
              }}
              className="underline hover:text-[var(--ink-primary)] font-mono-data"
            >
              Admin &amp; OTLP Telemetry
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
}
