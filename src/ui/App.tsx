import {
  type CSSProperties,
  type PointerEvent as ReactPointerEvent,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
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
import {
  type ActionReceipt,
  buildActionReceipt,
  hasAnyAvailableLever,
} from './actionFeedback';
import {
  type AlmanacTab,
  CivicAlmanacModal,
} from './CivicAlmanacModal';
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
  DEFAULT_COCKPIT_LAYOUT,
  loadCockpitLayout,
  loadSavedGame,
  type SavedCockpitLayout,
  saveCockpitLayout,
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
  const [almanacOpen, setAlmanacOpen] = useState(false);
  const [almanacTab, setAlmanacTab] = useState<AlmanacTab>('portrait');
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
  const [recentAction, setRecentAction] = useState<ActionReceipt | null>(null);
  const [cockpitLayout, setCockpitLayout] = useState<SavedCockpitLayout>(() =>
    loadCockpitLayout(),
  );
  const [holmeCollapsed, setHolmeCollapsed] = useState(false);
  const rightRailRef = useRef<HTMLDivElement>(null);
  const mainContainerRef = useRef<HTMLElement>(null);
  const actionSeqRef = useRef(0);
  const actionTimerRef = useRef<number | null>(null);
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
    saveCockpitLayout(cockpitLayout);
  }, [cockpitLayout]);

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
    return () => {
      if (actionTimerRef.current !== null) {
        window.clearTimeout(actionTimerRef.current);
      }
    };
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

  const startCockpitDrag = (
    e: ReactPointerEvent<HTMLDivElement>,
    axis: 'x' | 'y',
    onDrag: (deltaPx: number) => void,
  ) => {
    e.preventDefault();
    const startPos = axis === 'x' ? e.clientX : e.clientY;
    const onMove = (moveEvt: PointerEvent) => {
      const curPos = axis === 'x' ? moveEvt.clientX : moveEvt.clientY;
      onDrag(curPos - startPos);
    };
    const cleanup = () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', cleanup);
      window.removeEventListener('pointercancel', cleanup);
    };
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', cleanup);
    window.addEventListener('pointercancel', cleanup);
  };

  const clampRightRailWidth = (w: number): number => {
    const maxW = mainContainerRef.current
      ? Math.max(460, Math.min(760, mainContainerRef.current.clientWidth - 420))
      : 740;
    return Math.max(340, Math.min(maxW, Math.round(w)));
  };

  const clampHolmeHeight = (h: number): number => {
    const reserved =
      (cockpitLayout.inspectorOpen ? 160 : 40) +
      (cockpitLayout.leversOpen ? 160 : 40);
    const maxH = rightRailRef.current
      ? Math.max(220, rightRailRef.current.clientHeight - reserved)
      : 640;
    return Math.max(150, Math.min(maxH, Math.round(h)));
  };

  const clampLeversHeight = (h: number): number => {
    const maxH = rightRailRef.current
      ? Math.max(200, Math.min(460, rightRailRef.current.clientHeight - 240))
      : 440;
    return Math.max(130, Math.min(maxH, Math.round(h)));
  };

  const clearRecentAction = () => {
    if (actionTimerRef.current !== null) {
      window.clearTimeout(actionTimerRef.current);
      actionTimerRef.current = null;
    }
    setRecentAction(null);
  };

  const handleAction = (action: StewardAction) => {
    const next = applyStewardAction(state, action);
    if (next === state) return;

    setPrevPortrait({
      meanFlourishing: state.portrait.meanFlourishing,
      equityFloor: state.portrait.equityFloor,
      solidarityIndex: state.portrait.solidarityIndex,
    });
    setState(next);

    const receipt = buildActionReceipt(
      state,
      next,
      action,
      ++actionSeqRef.current,
    );
    setRecentAction(receipt);
    if (actionTimerRef.current !== null) {
      window.clearTimeout(actionTimerRef.current);
    }
    actionTimerRef.current = window.setTimeout(() => {
      setRecentAction(null);
      actionTimerRef.current = null;
    }, 10000);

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
  };

  const handleAdvance = (turns: number) => {
    clearRecentAction();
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

  const openAlmanac = (tab: AlmanacTab) => {
    setAlmanacTab(tab);
    setAlmanacOpen(true);
  };

  const handleResetGame = () => {
    clearRecentAction();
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
  const readyToAdvanceTurn =
    !state.failure &&
    !state.pendingInflection &&
    !state.eraComplete &&
    !hasAnyAvailableLever(state);

  return (
    <div
      data-era-phase={eraPhase.id}
      className="atlas-surface min-h-screen lg:h-dvh lg:overflow-hidden flex flex-col"
    >
      {/* Sticky Civic Overview Masthead */}
      <header className="shrink-0 sticky top-0 z-20 atlas-masthead-rule bg-[var(--paper-card)]/96 backdrop-blur-sm px-4 py-1.5 shadow-sm">
        <div className="mx-auto max-w-[1600px] flex flex-wrap lg:flex-nowrap items-center justify-between gap-2">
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
                <span
                  title="1 Turn = 2 years. Each turn settles taxes & upkeep, refills +2–3 Political Capital, updates migration, rent, Solidarity & Anomie, and refreshes Street Voices."
                  className="rounded-full border border-[var(--paper-rule)] bg-[var(--paper-inset)] px-2 py-0.5 text-[11px] font-semibold font-mono-data text-[var(--ink-primary)] whitespace-nowrap cursor-help"
                >
                  {state.year} · Turn {state.turn}
                </span>
                <button
                  type="button"
                  onClick={() => openAlmanac('era')}
                  title="Click to explain this historical era and visual Atlas style"
                  className="rounded-full border border-[var(--paper-rule)] bg-[var(--philly-accent-soft)] px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-[var(--philly-accent)] hover:ring-1 hover:ring-[var(--philly-accent)] whitespace-nowrap cursor-pointer"
                >
                  {eraPhase.label} ?
                </button>
                {state.consolidated1854 && (
                  <span className="rounded-full bg-[var(--philly-pine)] px-2 py-0.5 text-[11px] font-semibold text-white whitespace-nowrap">
                    Consolidated 1854
                  </span>
                )}
              </div>
              <p className="text-[11px] text-[var(--ink-secondary)] mt-0.5 truncate">
                Portrait:{' '}
                <button
                  type="button"
                  onClick={() => openAlmanac('portrait')}
                  title="Click to see why Philadelphia holds this City Portrait and how it shifts"
                  className="font-semibold text-[var(--ink-primary)] underline decoration-dotted underline-offset-2 hover:text-[var(--philly-brick)] cursor-pointer"
                >
                  {state.portrait.archetype}
                </button>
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
            <div
              className="rounded border border-[var(--paper-rule)] bg-[var(--paper-bg)] px-2 py-1 min-w-[152px] cursor-help"
              title="Mean Human Flourishing across all Philadelphia residents (top green bar) vs. Equity Floor of your worst-off Cohort (bottom brick bar)."
            >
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

            <div
              className="rounded border border-[var(--paper-rule)] bg-[var(--paper-bg)] px-2 py-1 cursor-help"
              title="Weighted average Ward Solidarity (0–100) and Steward civic Legitimacy (0–100)."
            >
              <div className="text-[10px] uppercase tracking-wide text-[var(--ink-secondary)]">
                Solidarity · Legitimacy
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
              key={
                recentAction &&
                (recentAction.treasuryDelta !== 0 ||
                  recentAction.politicalCapitalDelta !== 0)
                  ? `resource-${recentAction.id}`
                  : 'resource-idle'
              }
              className={`rounded border px-2 py-1 cursor-help ${
                recentAction &&
                (recentAction.treasuryDelta !== 0 ||
                  recentAction.politicalCapitalDelta !== 0)
                  ? 'border-[var(--philly-pine)] bg-[#e6f1ea] animate-metric-flash'
                  : readyToAdvanceTurn
                    ? 'border-[#b78c3a] bg-[#f8f0dc]'
                    : 'border-[var(--paper-rule)] bg-[var(--paper-bg)]'
              }`}
              title="Treasury (£) funds charters & corridors; Political Capital (PC) limits how many decrees a Steward can enact per turn."
            >
              <div className="text-[10px] uppercase tracking-wide text-[var(--ink-secondary)]">
                Treasury · Political Capital
              </div>
              <div className="font-bold font-mono-data text-[var(--ink-primary)]">
                £{state.treasury}
                {recentAction && recentAction.treasuryDelta !== 0 && (
                  <span className="ml-1 text-[10px] font-semibold text-[#943724]">
                    (−£{Math.abs(recentAction.treasuryDelta)})
                  </span>
                )}{' '}
                ·{' '}
                <span
                  className={
                    state.politicalCapital === 0 ? 'text-[#943724]' : undefined
                  }
                >
                  {state.politicalCapital}/{state.maxPoliticalCapital}
                </span>
                {recentAction && recentAction.politicalCapitalDelta !== 0 && (
                  <span className="ml-1 text-[10px] font-semibold text-[#943724]">
                    (−{Math.abs(recentAction.politicalCapitalDelta)} PC)
                  </span>
                )}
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
              data-turn-ready={readyToAdvanceTurn ? 'true' : undefined}
              disabled={Boolean(
                state.pendingInflection || state.failure || state.eraComplete,
              )}
              title="Advance 1 Turn (2 years): settle taxes & upkeep, refill +2–3 Political Capital, simulate migration, rent, Solidarity & Anomie, and refresh Street Voices."
              onClick={() => handleAdvance(1)}
              className={`inline-flex items-center gap-1.5 rounded bg-[#2c4c3e] px-2.5 py-1.5 text-xs font-semibold text-[#faf6ed] hover:bg-[#20392e] disabled:opacity-40 cursor-pointer whitespace-nowrap ${
                readyToAdvanceTurn
                  ? 'advance-turn-ready ring-2 ring-[#9b7034] ring-offset-2 ring-offset-[#faf6ed]'
                  : highlightTarget === 'advance-btn'
                    ? 'ring-2 ring-[#2c4c3e] ring-offset-2 ring-offset-[#faf6ed]'
                    : ''
              }`}
            >
              {readyToAdvanceTurn && (
                <span
                  aria-hidden="true"
                  className="h-2 w-2 rounded-full bg-[#f0c76e] animate-pulse"
                />
              )}
              <span>Advance 2 Years</span>
            </button>

            <button
              type="button"
              disabled={Boolean(
                state.pendingInflection || state.failure || state.eraComplete,
              )}
              title="Advance 5 Turns (10 years). Automatically pauses if a Historical Inflection Point requires your decision."
              onClick={() => handleAdvance(5)}
              className={`rounded border bg-[#faf6ed] px-2 py-1.5 text-xs font-semibold text-[#2c4c3e] hover:bg-[#e9f0ec] disabled:opacity-40 cursor-pointer whitespace-nowrap ${
                readyToAdvanceTurn
                  ? 'border-[#9b7034] ring-1 ring-[#9b7034]/60'
                  : 'border-[#2c4c3e]'
              }`}
            >
              +10 Years
            </button>
          </div>
        </div>
      </header>

      {/* Sociological Lens Selector */}
      <nav
        aria-label="Sociological Lenses"
        className={`shrink-0 border-b border-[var(--paper-rule)] bg-[var(--paper-inset)] px-4 py-1 ${
          highlightTarget === 'lens-bar' ? 'ring-2 ring-inset ring-[var(--philly-accent)]' : ''
        }`}
      >
        <div className="mx-auto max-w-[1600px] flex flex-wrap lg:flex-nowrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1 shrink-0">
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
          <div className="text-[11px] text-[#4a4238] flex items-center gap-2 min-w-0">
            <span className="truncate">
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
        <div className="shrink-0 mx-auto max-w-[1600px] w-full px-3 pt-2">
          {state.failure && (
            <div className="rounded-lg border border-[#b4503a] bg-[#f8e6e1] p-2.5 text-xs text-[#602114]">
              <strong>Civic Collapse ({state.failure.year}):</strong>{' '}
              {state.failure.title} — {state.failure.description}
            </div>
          )}
          {state.eraComplete && !state.failure && (
            <div className="rounded-lg border border-[#2c4c3e] bg-[#e5efe8] p-2.5 text-xs text-[#1a3428]">
              <strong>Era 1 Complete (1854):</strong> Philadelphia reached the Consolidation milestone as a{' '}
              <strong>{state.portrait.archetype}</strong> (Mean Human Flourishing{' '}
              <strong>{state.portrait.meanFlourishing}</strong>, Equity Floor{' '}
              <strong>{state.portrait.equityFloor}</strong>).{' '}
              <span>{state.portrait.summary}</span>
            </div>
          )}
        </div>
      )}

      {/* Full-Viewport Strategy Cockpit */}
      <main
        ref={mainContainerRef}
        className="flex-1 min-h-0 mx-auto max-w-[1600px] w-full p-2.5 flex flex-col lg:flex-row gap-2.5 lg:gap-0 lg:overflow-hidden"
      >
        {/* Left/Center Map Stage (Map stays visible beside pinned Controls) */}
        <div className="flex-1 min-w-0 min-h-0 lg:h-full flex flex-col gap-2">
          <PhillyMap
            districts={state.districts}
            corridors={state.corridors}
            selectedDistrictId={selectedDistrictId}
            activeLens={activeLens}
            year={state.year}
            highlightDistrictId={
              highlightTarget === 'kensington' ? 'kensington' : null
            }
            recentAction={recentAction}
            onSelectDistrict={setSelectedDistrictId}
          />

          {/* Compact Single-Row Civic Briefing & Sub-Pages Bar */}
          <section
            aria-label="Civic Almanac Summary"
            className="shrink-0 atlas-card rounded-lg px-3 py-2 flex flex-wrap items-center justify-between gap-2"
          >
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2 text-[11px]">
                <span className="font-semibold uppercase tracking-wider text-[var(--philly-brick)] shrink-0">
                  Dispatch · {state.chronicle[0]?.year ?? state.year}
                </span>
                <span className="font-atlas text-xs font-bold text-[var(--ink-primary)] truncate">
                  {state.chronicle[0]?.headline ?? 'Charter Founded'}
                </span>
              </div>
              {state.chronicle[0] && (
                <p className="text-[11px] text-[var(--ink-secondary)] truncate">
                  {state.chronicle[0].kind !== 'inflection'
                    ? (aiDispatchNote[state.chronicle[0].turn] ??
                      state.chronicle[0].sociologicalNote)
                    : state.chronicle[0].sociologicalNote}
                </p>
              )}
            </div>
            <div className="flex flex-wrap items-center gap-1.5 text-[11px] shrink-0">
              <button
                type="button"
                onClick={() => openAlmanac('portrait')}
                className="rounded border border-[var(--paper-rule)] bg-[var(--paper-bg)] px-2 py-1 font-medium hover:bg-[var(--paper-inset)] cursor-pointer"
              >
                Portrait
              </button>
              <button
                type="button"
                onClick={() => openAlmanac('era')}
                className="rounded border border-[var(--paper-rule)] bg-[var(--paper-bg)] px-2 py-1 font-medium hover:bg-[var(--paper-inset)] cursor-pointer"
              >
                Currents ({activeCurrentObjs.length})
              </button>
              <button
                type="button"
                onClick={() => openAlmanac('factions')}
                className="rounded border border-[var(--paper-rule)] bg-[var(--paper-bg)] px-2 py-1 font-medium hover:bg-[var(--paper-inset)] cursor-pointer"
              >
                Factions ({state.factions.length})
              </button>
              <button
                type="button"
                onClick={() => openAlmanac('chronicle')}
                className="rounded border border-[var(--paper-rule)] bg-[var(--paper-bg)] px-2 py-1 font-medium hover:bg-[var(--paper-inset)] cursor-pointer"
              >
                Chronicle ({state.chronicle.length})
              </button>
              <button
                type="button"
                onClick={() => setPrologueOpen(true)}
                className="rounded border border-[var(--paper-rule)] bg-[var(--paper-bg)] px-2 py-1 font-medium hover:bg-[var(--paper-inset)] cursor-pointer"
              >
                Prologue
              </button>
            </div>
          </section>
        </div>

        {/* Vertical Resizer between Map Stage and Right Command Rail */}
        <div
          role="separator"
          aria-orientation="vertical"
          aria-label="Resize map and side panel"
          title="Drag horizontally to widen or narrow the side panel (double-click to reset)"
          tabIndex={0}
          onPointerDown={(e) => {
            const origin = cockpitLayout.rightRailWidth;
            startCockpitDrag(e, 'x', (dx) => {
              setCockpitLayout((prev) => ({
                ...prev,
                rightRailWidth: clampRightRailWidth(origin - dx),
              }));
            });
          }}
          onKeyDown={(e) => {
            if (e.key === 'ArrowLeft') {
              e.preventDefault();
              setCockpitLayout((prev) => ({
                ...prev,
                rightRailWidth: clampRightRailWidth(prev.rightRailWidth + 24),
              }));
            } else if (e.key === 'ArrowRight') {
              e.preventDefault();
              setCockpitLayout((prev) => ({
                ...prev,
                rightRailWidth: clampRightRailWidth(prev.rightRailWidth - 24),
              }));
            }
          }}
          onDoubleClick={() =>
            setCockpitLayout((prev) => ({
              ...prev,
              rightRailWidth: DEFAULT_COCKPIT_LAYOUT.rightRailWidth,
            }))
          }
          className="hidden lg:block cockpit-splitter-v"
        />

        {/* Right Command Rail: Holme + Scrollable District Inspector + Pinned Levers */}
        <div
          ref={rightRailRef}
          style={
            {
              '--right-rail-w': `${cockpitLayout.rightRailWidth}px`,
              '--holme-h': `${cockpitLayout.holmeHeight}px`,
              '--levers-h': cockpitLayout.leversHeight
                ? `${cockpitLayout.leversHeight}px`
                : 'auto',
            } as CSSProperties
          }
          className="w-full lg:w-[var(--right-rail-w)] shrink-0 min-h-0 lg:h-full flex flex-col"
        >
          {(() => {
            const holmeExpanded = guideOpen && !holmeCollapsed;
            const anyLowerOpen =
              cockpitLayout.inspectorOpen || cockpitLayout.leversOpen;
            const holmeContainerClass = !holmeExpanded
              ? 'shrink-0 flex flex-col'
              : anyLowerOpen
                ? 'shrink-0 flex flex-col lg:h-[var(--holme-h)]'
                : 'flex-1 min-h-0 flex flex-col';

            return (
              <>
                <div className={holmeContainerClass}>
                  <TutorialGuide
                    key={resetNonce}
                    open={guideOpen}
                    suspended={prologueOpen}
                    llmReady={llmStatusLoaded}
                    onOpen={() => {
                      setGuideOpen(true);
                      if (typeof window !== 'undefined') {
                        window.localStorage.setItem(
                          'philly-tutorial-dismissed',
                          'false',
                        );
                      }
                    }}
                    onClose={() => {
                      setGuideOpen(false);
                      if (typeof window !== 'undefined') {
                        window.localStorage.setItem(
                          'philly-tutorial-dismissed',
                          'true',
                        );
                      }
                    }}
                    onCollapsedChange={setHolmeCollapsed}
                    state={state}
                    selectedDistrict={selectedDistrict}
                    selectedDistrictId={selectedDistrictId}
                    activeLens={activeLens}
                    recentAction={recentAction}
                    llmAvailable={llmStatus.available && liveAiEnabled}
                    onOpenSource={(id) => openCodex(id)}
                    onHighlightChange={setHighlightTarget}
                    onInspectMedia={setLightboxItem}
                    onSpeakingChange={setHolmeSpeaking}
                  />
                </div>

                {holmeExpanded && anyLowerOpen ? (
                  <div
                    role="separator"
                    aria-orientation="horizontal"
                    aria-label="Resize Thomas Holme panel"
                    title="Drag vertically to resize Thomas Holme (double-click to reset)"
                    tabIndex={0}
                    onPointerDown={(e) => {
                      const origin = cockpitLayout.holmeHeight;
                      startCockpitDrag(e, 'y', (dy) => {
                        setCockpitLayout((prev) => ({
                          ...prev,
                          holmeHeight: clampHolmeHeight(origin + dy),
                        }));
                      });
                    }}
                    onKeyDown={(e) => {
                      if (e.key === 'ArrowDown') {
                        e.preventDefault();
                        setCockpitLayout((prev) => ({
                          ...prev,
                          holmeHeight: clampHolmeHeight(prev.holmeHeight + 24),
                        }));
                      } else if (e.key === 'ArrowUp') {
                        e.preventDefault();
                        setCockpitLayout((prev) => ({
                          ...prev,
                          holmeHeight: clampHolmeHeight(prev.holmeHeight - 24),
                        }));
                      }
                    }}
                    onDoubleClick={() =>
                      setCockpitLayout((prev) => ({
                        ...prev,
                        holmeHeight: DEFAULT_COCKPIT_LAYOUT.holmeHeight,
                      }))
                    }
                    className="hidden lg:block cockpit-splitter-h"
                  />
                ) : (
                  <div className="h-2 shrink-0" />
                )}

                <div
                  className={
                    cockpitLayout.inspectorOpen
                      ? 'flex-1 min-h-0 lg:overflow-y-auto cockpit-scroll lg:pr-0.5'
                      : 'shrink-0'
                  }
                >
                  <DistrictInspector
                    district={selectedDistrict}
                    voices={activeVoices}
                    open={cockpitLayout.inspectorOpen}
                    recentAction={recentAction}
                    onOpen={() =>
                      setCockpitLayout((prev) => ({
                        ...prev,
                        inspectorOpen: true,
                      }))
                    }
                    onClose={() =>
                      setCockpitLayout((prev) => ({
                        ...prev,
                        inspectorOpen: false,
                      }))
                    }
                    onOpenSource={(id) => openCodex(id)}
                  />
                </div>

                {cockpitLayout.inspectorOpen && cockpitLayout.leversOpen ? (
                  <div
                    role="separator"
                    aria-orientation="horizontal"
                    aria-label="Resize Levers panel"
                    title="Drag vertically to resize Levers (double-click to fit content)"
                    tabIndex={0}
                    onPointerDown={(e) => {
                      const origin =
                        cockpitLayout.leversHeight ?? 260;
                      startCockpitDrag(e, 'y', (dy) => {
                        setCockpitLayout((prev) => ({
                          ...prev,
                          leversHeight: clampLeversHeight(origin - dy),
                        }));
                      });
                    }}
                    onKeyDown={(e) => {
                      if (e.key === 'ArrowUp') {
                        e.preventDefault();
                        setCockpitLayout((prev) => ({
                          ...prev,
                          leversHeight: clampLeversHeight(
                            (prev.leversHeight ?? 260) + 24,
                          ),
                        }));
                      } else if (e.key === 'ArrowDown') {
                        e.preventDefault();
                        setCockpitLayout((prev) => ({
                          ...prev,
                          leversHeight: clampLeversHeight(
                            (prev.leversHeight ?? 260) - 24,
                          ),
                        }));
                      }
                    }}
                    onDoubleClick={() =>
                      setCockpitLayout((prev) => ({
                        ...prev,
                        leversHeight: null,
                      }))
                    }
                    className="hidden lg:block cockpit-splitter-h"
                  />
                ) : (
                  <div className="h-2 shrink-0" />
                )}

                <div
                  className={
                    !cockpitLayout.leversOpen
                      ? 'shrink-0'
                      : !cockpitLayout.inspectorOpen && !holmeExpanded
                        ? 'flex-1 min-h-0'
                        : cockpitLayout.leversHeight !== null
                          ? 'shrink-0 lg:h-[var(--levers-h)]'
                          : 'shrink-0'
                  }
                >
                  <StewardControls
                    state={state}
                    district={selectedDistrict}
                    open={cockpitLayout.leversOpen}
                    highlightCharter={highlightTarget === 'charter-btn'}
                    readyToAdvanceTurn={readyToAdvanceTurn}
                    recentAction={recentAction}
                    onOpen={() =>
                      setCockpitLayout((prev) => ({
                        ...prev,
                        leversOpen: true,
                      }))
                    }
                    onClose={() =>
                      setCockpitLayout((prev) => ({
                        ...prev,
                        leversOpen: false,
                      }))
                    }
                    onAdvanceTurn={() => handleAdvance(1)}
                    onDismissRecentAction={clearRecentAction}
                    onAction={handleAction}
                  />
                </div>
              </>
            );
          })()}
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

      <CivicAlmanacModal
        open={almanacOpen}
        initialTab={almanacTab}
        onClose={() => setAlmanacOpen(false)}
        state={state}
        activeCurrents={activeCurrentObjs}
        aiDispatchNote={aiDispatchNote}
        onOpenSource={(id) => {
          setAlmanacOpen(false);
          openCodex(id);
        }}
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

      <footer className="lg:hidden mt-2 border-t border-[var(--paper-rule)] bg-[var(--paper-card)] px-4 py-3 text-xs text-[var(--ink-secondary)]">
        <div className="mx-auto max-w-[1400px] flex flex-wrap items-center justify-between gap-2">
          <div>
            <strong className="font-atlas text-[var(--ink-primary)]">
              The Public City
            </strong>{' '}
            · A Sociological Atlas of Philadelphia (1682–1854)
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => openAlmanac('chronicle')}
              className="underline hover:text-[var(--ink-primary)] cursor-pointer"
            >
              Civic Almanac
            </button>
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
            <button
              type="button"
              onClick={() => setSettingsOpen(true)}
              className="underline hover:text-[var(--ink-primary)] cursor-pointer"
            >
              Settings
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
}
