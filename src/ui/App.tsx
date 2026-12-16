import { PetitionView } from './PetitionView';
import { needsFunds } from './petitionPresentation';
import { Petitions } from './Petitions';
import { earnedSeals, pledgePetition, petitionMedal, petitionOffers, urgentPetition } from '../sim/petitions';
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
  transitionToNextEra,
} from '../sim/engine';
import { getEraDef } from '../sim/eras';
import { LENS_SOURCES } from '../sim/sources';
import type {
  DistrictId,
  EraId,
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
import { DistrictHistoryModal } from './DistrictHistoryModal';
import { DistrictInspector } from './DistrictInspector';
import { InflectionModal } from './InflectionModal';
import { MastheadKpis } from './MastheadKpis';
import { type ArchivalMediaItem, MediaLightbox } from './MediaLightbox';
import { PhillyMap } from './PhillyMap';
import { PrologueIntro } from './PrologueIntro';
import { SaveLoadModal } from './SaveLoadModal';
import { SettingsModal } from './SettingsModal';
import { SourcesCodexModal } from './SourcesCodexModal';
import { StewardControls } from './StewardControls';
import { getVisualEraPhase } from './theme';
import {
  clearSavedGame,
  DEFAULT_COCKPIT_LAYOUT,
  hasResumableSave,
  loadCockpitLayout,
  loadMapMurmursPref,
  loadSavedGame,
  loadTurnBriefingPref,
  type SavedCockpitLayout,
  type SavedGameSnapshot,
  saveCockpitLayout,
  saveGame,
  saveMapMurmursPref,
  saveTurnBriefingPref,
} from './storage';
import { buildTurnBriefing, type TurnBriefing } from './turnBriefing';
import { TurnBriefingModal } from './TurnBriefingModal';
import {
  TutorialGuide,
  type TutorialHighlightTarget,
} from './TutorialGuide';
import { getEraPresentation } from './eraPresentation';
import { TitleMenu } from './TitleMenu';
import { useColorScheme } from './useColorScheme';
import { useSoundtrack } from './useSoundtrack';
import { useSfx } from './useSfx';
import {
  collectTickerVoices,
  LENS_POPOVER_DETAILS,
  LensBarMurmurTicker,
} from './LensBarMurmurTicker';
import {
  interestTriggerProps,
  LeverPopoverCard,
  type LeverPopoverSpec,
} from './LeverPopover';

const LENS_DEFS: {
  id: SociologicalLens;
  label: string;
}[] = (Object.entries(LENS_SOURCES) as [SociologicalLens, (typeof LENS_SOURCES)[SociologicalLens]][]).map(
  ([id, meta]) => ({
    id,
    label: meta.label,
  }),
);

function shouldShowTitleMenuOnLoad(): boolean {
  if (typeof window === 'undefined') return false;
  if (window.location.hash.toLowerCase().startsWith('#admin')) return false;
  const params = new URLSearchParams(window.location.search);
  if (
    params.get('skipIntro') === '1' ||
    params.get('ai') === 'off' ||
    params.get('intro') === '1'
  ) {
    return false;
  }
  return true;
}

function shouldShowPrologueOnLoad(initialSave: SavedGameSnapshot | null): boolean {
  if (typeof window === 'undefined') return false;
  if (shouldShowTitleMenuOnLoad()) return false;
  const params = new URLSearchParams(window.location.search);
  if (params.get('intro') === '1') return true;
  if (params.get('skipIntro') === '1' || params.get('ai') === 'off') {
    return false;
  }
  if (window.localStorage.getItem('philly-prologue-seen') === 'true') {
    return false;
  }
  if (
    initialSave &&
    (initialSave.state.turn > 0 || initialSave.state.actionsTakenThisTurn > 0)
  ) {
    return false;
  }
  return true;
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
  const [petitionView, setPetitionView] = useState(initialSave?.petitionView ?? false);
  const focused = petitionView && !state.eraComplete;
  const [urgentStart, setUrgentStart] = useState(initialSave?.urgentStart);
  const urgent = urgentPetition(state);
  const [petitionsOpen, setPetitionsOpen] = useState(false);
  const [undoStack, setUndoStack] = useState<GameState[]>([]);
  const seals = earnedSeals(state);
  const [prevPortrait, setPrevPortrait] = useState<{
    meanFlourishing: number;
    equityFloor: number;
    solidarityIndex: number;
  } | null>(null);
  const [titleMenuOpen, setTitleMenuOpen] = useState<boolean>(() =>
    shouldShowTitleMenuOnLoad(),
  );
  const [prologueOpen, setPrologueOpen] = useState<boolean>(() =>
    shouldShowPrologueOnLoad(initialSave),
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
  const [codexLens, setCodexLens] = useState<SociologicalLens | null>(null);
  const [almanacOpen, setAlmanacOpen] = useState(false);
  const [almanacTab, setAlmanacTab] = useState<AlmanacTab>('portrait');
  const [historyDistrictId, setHistoryDistrictId] = useState<DistrictId | null>(
    null,
  );
  const [saveLoadOpen, setSaveLoadOpen] = useState(false);
  const [lastSavedAt, setLastSavedAt] = useState<string | null>(() =>
    initialSave ? new Date().toISOString() : null,
  );
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [guideOpen, setGuideOpen] = useState(() => {
    if (typeof window === 'undefined') return true;
    return !initialSave?.petitionView && window.localStorage.getItem('philly-tutorial-dismissed') !== 'true';
  });
  const [guidedTourActive, setGuidedTourActive] = useState(guideOpen);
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
  const [latestTurnBriefing, setLatestTurnBriefing] =
    useState<TurnBriefing | null>(
      () =>
        initialSave?.latestTurnBriefing ??
        (initialSave && initialSave.state.turn > 0
          ? buildTurnBriefing(
              initialSave.state,
              initialSave.state,
              initialSave.aiVoicesCache,
            )
          : null),
    );
  const [turnBriefingOpen, setTurnBriefingOpen] = useState(false);
  const [turnBriefingEnabled, setTurnBriefingEnabled] = useState<boolean>(() =>
    loadTurnBriefingPref(),
  );
  const [mapMurmursEnabled, setMapMurmursEnabled] = useState<boolean>(() =>
    loadMapMurmursPref(),
  );
  const [cockpitLayout, setCockpitLayout] = useState<SavedCockpitLayout>(() =>
    loadCockpitLayout(),
  );
  const [menuOpen, setMenuOpen] = useState(false);
  const mastheadMenuTriggerRef = useRef<HTMLButtonElement>(null);
  const mastheadMenuRef = useRef<HTMLDivElement>(null);
  const mastheadMenuGroupRef = useRef<HTMLDivElement>(null);
  const enterMenuOnOpenRef = useRef(false);
  const railOpen = cockpitLayout.inspectorOpen || cockpitLayout.leversOpen;
  const rightRailRef = useRef<HTMLDivElement>(null);
  const mainContainerRef = useRef<HTMLElement>(null);
  const actionSeqRef = useRef(0);
  const actionTimerRef = useRef<number | null>(null);
  const sessionLoggedRef = useRef(false);

  const colorScheme = useColorScheme();
  const [tickerVoiceIdx, setTickerVoiceIdx] = useState(0);
  const tickerVoices = collectTickerVoices(state.districts, state.streetVoices);
  const activeTickerVoice =
    tickerVoices.length > 0
      ? tickerVoices[
          ((tickerVoiceIdx % tickerVoices.length) + tickerVoices.length) %
            tickerVoices.length
        ]
      : null;
  const soundtrack = useSoundtrack({
    state,
    suspended: prologueOpen,
    titleMenuOpen,
    ducked: holmeSpeaking,
  });
  const sfx = useSfx();

  useEffect(() => {
    if (prologueOpen && state.turn === 0 && state.actionsTakenThisTurn === 0) {
      return;
    }
    saveGame({
      state,
      petitionView,
      urgentStart,
      selectedDistrictId,
      activeLens,
      aiVoicesCache,
      aiDispatchNote,
      latestTurnBriefing,
    });
    setLastSavedAt(new Date().toISOString());
  }, [
    prologueOpen,
    state,
    petitionView,
    urgentStart,
    selectedDistrictId,
    activeLens,
    aiVoicesCache,
    aiDispatchNote,
    latestTurnBriefing,
  ]);

  useEffect(() => {
    saveCockpitLayout(cockpitLayout);
  }, [cockpitLayout]);

  useEffect(() => {
    const onHash = () => setAdminView(isAdminHash());
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, []);

  useEffect(() => {
    const menuEl = mastheadMenuRef.current;
    const groupEl = mastheadMenuGroupRef.current;
    if (!menuEl || !groupEl) return;

    const getMenuItems = () =>
      Array.from(groupEl.querySelectorAll<HTMLButtonElement>('button')).filter(
        (b) => !b.disabled,
      );

    const onToggle = (evt: Event) => {
      const open =
        (evt as Event & { newState?: string }).newState === 'open' ||
        menuEl.matches(':popover-open');
      setMenuOpen(open);
      if (open && enterMenuOnOpenRef.current) {
        enterMenuOnOpenRef.current = false;
        window.requestAnimationFrame(() => {
          getMenuItems()[0]?.focus({ preventScroll: true });
        });
      }
      if (!open) {
        enterMenuOnOpenRef.current = false;
      }
    };

    const hasNativeFocusgroup = 'focusGroup' in HTMLElement.prototype;
    if (!hasNativeFocusgroup) {
      groupEl.setAttribute('role', 'menu');
      getMenuItems().forEach((b) => b.setAttribute('role', 'menuitem'));
    }

    const onGroupKeyDown = (event: KeyboardEvent) => {
      const items = getMenuItems();
      const idx = items.indexOf(document.activeElement as HTMLButtonElement);
      if (event.key === 'Tab') {
        try {
          menuEl.hidePopover();
        } catch {
          // Ignore unsupported environments
        }
        return;
      }
      if (hasNativeFocusgroup) return;
      if (!['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(event.key)) return;
      if (items.length === 0) return;
      event.preventDefault();
      event.stopPropagation();
      const next =
        event.key === 'Home'
          ? 0
          : event.key === 'End'
            ? items.length - 1
            : idx < 0
              ? 0
              : (idx + (event.key === 'ArrowUp' ? -1 : 1) + items.length) %
                items.length;
      items[next]?.focus({ preventScroll: true });
    };

    menuEl.addEventListener('toggle', onToggle);
    groupEl.addEventListener('keydown', onGroupKeyDown, true);
    return () => {
      menuEl.removeEventListener('toggle', onToggle);
      groupEl.removeEventListener('keydown', onGroupKeyDown, true);
    };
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
    if (focused || !llmStatus.available || !liveAiEnabled) return;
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
    focused,
    llmStatus.available,
    liveAiEnabled,
    voiceCacheKey,
    state,
    selectedDistrict,
    aiVoicesCache,
  ]);

  useEffect(() => {
    if (focused || !llmStatus.available || !liveAiEnabled || state.turn === 0) return;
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
  }, [focused, llmStatus.available, liveAiEnabled, state, aiDispatchNote]);

  const activeVoices =
    liveAiEnabled && aiVoicesCache[voiceCacheKey]
      ? aiVoicesCache[voiceCacheKey]
      : state.streetVoices[selectedDistrictId] ?? [];

  const eraDef = getEraDef(state.eraId);
  const eraPres = getEraPresentation(state.eraId);
  const activeCurrentObjs = eraDef.historicalCurrents.filter((c) =>
    state.activeCurrents.includes(c.id),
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
    const leftReserved = guideOpen ? cockpitLayout.holmeDrawerWidth + 16 : 64;
    const maxW = mainContainerRef.current
      ? Math.max(400, Math.min(720, mainContainerRef.current.clientWidth - leftReserved - 340))
      : 720;
    return Math.max(340, Math.min(maxW, Math.round(w)));
  };

  const clampHolmeDrawerWidth = (w: number): number => {
    const rightReserved = railOpen ? cockpitLayout.rightRailWidth + 16 : 0;
    const maxW = mainContainerRef.current
      ? Math.max(280, Math.min(440, mainContainerRef.current.clientWidth - rightReserved - 340))
      : 420;
    return Math.max(250, Math.min(maxW, Math.round(w)));
  };

  const clampLeversHeight = (h: number): number => {
    const maxH = rightRailRef.current
      ? Math.max(200, Math.min(540, rightRailRef.current.clientHeight - 180))
      : 480;
    return Math.max(130, Math.min(maxH, Math.round(h)));
  };

  const clearRecentAction = () => {
    if (actionTimerRef.current !== null) {
      window.clearTimeout(actionTimerRef.current);
      actionTimerRef.current = null;
    }
    setRecentAction(null);
  };

  const undo = undoStack.length ? () => {
    clearRecentAction();
    setPrevPortrait(null);
    setState(undoStack[undoStack.length - 1]);
    setUndoStack(stack => stack.slice(0, -1));
  } : undefined;

  const handleAction = (action: StewardAction, pledge?: DistrictId) => {
    // Funding a petition and making the promise are one undoable choice.
    const before = pledge && !state.petitions?.active ? pledgePetition(state, pledge) : state;
    if (pledge && before.petitions?.active?.districtId !== pledge) return;
    const next = applyStewardAction(before, action);
    if (next === before) return;
    if (pledge) setSelectedDistrictId(pledge);

    setPrevPortrait({
      meanFlourishing: state.portrait.meanFlourishing,
      equityFloor: state.portrait.equityFloor,
      solidarityIndex: state.portrait.solidarityIndex,
    });
    setUndoStack(stack => [...stack, state]);
    setState(next);

    if (action.type === 'found-institution' || action.type === 'curb-exclusion') {
      sfx.play('charter-institution');
    } else if (action.type === 'invest-housing' || action.type === 'build-corridor') {
      sfx.play('build-corridor');
    } else {
      sfx.play('policy-decree');
    }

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
    setUndoStack([]);
    let cur = state;
    for (let i = 0; i < turns; i++) {
      if (cur.pendingInflection || cur.failure || cur.eraComplete) break;
      cur = advanceTurn(cur);
      // Always yield control as soon as a deadline appears, on its final
      // turn, and on resolution, including when advancing a decade.
      if (urgent || urgentPetition(cur)) break;
      if (state.petitions?.active && !cur.petitions?.active) break;
      if (focused && turns > 1 && !needsFunds(cur)) break;
    }
    if (cur === state) return;
    if (!urgent && urgentPetition(cur)) setUrgentStart(cur);
    else if (!urgentPetition(cur) && !cur.failure) setUrgentStart(undefined);

    setPrevPortrait({
      meanFlourishing: state.portrait.meanFlourishing,
      equityFloor: state.portrait.equityFloor,
      solidarityIndex: state.portrait.solidarityIndex,
    });
    setState(cur);

    sfx.play(cur.pendingInflection || (!urgent && urgentPetition(cur)) ? 'inflection-alert' : 'turn-advance');

    const briefing = buildTurnBriefing(state, cur, aiVoicesCache);
    setLatestTurnBriefing(briefing);
    if (
      !focused && turnBriefingEnabled &&
      !cur.pendingInflection &&
      !cur.failure &&
      !cur.eraComplete
    ) {
      setTurnBriefingOpen(true);
    }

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
  };

  const ambientActive =
    !adminView &&
    !titleMenuOpen &&
    !prologueOpen &&
    !turnBriefingOpen &&
    !petitionsOpen &&
    !settingsOpen &&
    !codexOpen &&
    !almanacOpen &&
    !historyDistrictId &&
    !saveLoadOpen &&
    !lightboxItem &&
    !state.pendingInflection &&
    !state.failure &&
    !state.eraComplete;

  const openCodex = (sourceId: string | null = null) => {
    sfx.play('ui-open');
    setCodexLens(null);
    setCodexSourceId(sourceId);
    setCodexOpen(true);
  };

  const openCodexForLens = (lens: SociologicalLens) => {
    sfx.play('ui-open');
    setCodexSourceId(null);
    setCodexLens(lens);
    setCodexOpen(true);
  };

  const openAlmanac = (tab: AlmanacTab) => {
    sfx.play('ui-open');
    setAlmanacTab(tab);
    setAlmanacOpen(true);
  };

  const selectLens = (lensId: SociologicalLens) => {
    if (lensId !== activeLens) sfx.play('switch-lens');
    setActiveLens(lensId);
    logGameEvent({
      type: 'lens_change',
      year: state.year,
      turn: state.turn,
      lens: lensId,
      districtId: selectedDistrictId,
    });
  };

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey || e.repeat) return;
      if (e.key < '1' || e.key > '5') return;
      if (!ambientActive || focused) return;
      const target = e.target as HTMLElement | null;
      const el = (document.activeElement as HTMLElement | null) ?? target;
      const checkEl = target ?? el;
      if (
        checkEl &&
        (checkEl.tagName === 'INPUT' ||
          checkEl.tagName === 'TEXTAREA' ||
          checkEl.tagName === 'SELECT' ||
          checkEl.isContentEditable ||
          Boolean(checkEl.closest('[contenteditable="true"]')))
      ) {
        return;
      }
      const lens = LENS_DEFS[Number(e.key) - 1];
      if (!lens) return;
      e.preventDefault();
      selectLens(lens.id);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  });

  const handleSelectDistrict = (id: DistrictId) => {
    if (id !== selectedDistrictId) {
      sfx.play('select-ward');
    }
    setSelectedDistrictId(id);
  };

  const handleOpenTurnBriefing = () => {
    sfx.play('ui-open');
    if (!latestTurnBriefing) {
      setLatestTurnBriefing(buildTurnBriefing(state, state, aiVoicesCache));
    }
    setTurnBriefingOpen(true);
  };

  const handleLoadSnapshot = (snap: SavedGameSnapshot) => {
    clearRecentAction();
    setUndoStack([]);
    setPrevPortrait(null);
    setResetNonce(n => n + 1);
    setState(snap.state);
    setUrgentStart(snap.urgentStart);
    setPetitionView(snap.petitionView ?? false);
    if (snap.petitionView) setGuideOpen(false);
    setTitleMenuOpen(false);
    setPrologueOpen(false);
    setSelectedDistrictId(snap.selectedDistrictId);
    setActiveLens(snap.activeLens);
    setAiVoicesCache(snap.aiVoicesCache);
    setAiDispatchNote(snap.aiDispatchNote);
    setLatestTurnBriefing(
      snap.latestTurnBriefing ??
        (snap.state.turn > 0
          ? buildTurnBriefing(snap.state, snap.state, snap.aiVoicesCache)
          : null),
    );
    setSaveLoadOpen(false);
    sfx.play('ui-open');
  };

  const launchEra = (eraId: EraId, simple = false) => {
    setUrgentStart(undefined);
    setPetitionView(simple);
    clearRecentAction();
    setUndoStack([]);
    setLatestTurnBriefing(null);
    setTurnBriefingOpen(false);
    setPrevPortrait(null);
    resetSessionId();
    const nextPres = getEraPresentation(eraId);
    const fresh = createInitialState(undefined, eraId);
    setState(fresh);
    const start = simple ? petitionOffers(fresh)[0]?.districtId : undefined;
    setSelectedDistrictId(start ?? nextPres.guide.defaultFocusDistrictId);
    setActiveLens('flourishing');
    setAiVoicesCache({});
    setAiDispatchNote({});
    setGuideOpen(!simple);
    setTitleMenuOpen(false);
    setPrologueOpen(!simple);
    setResetNonce((n) => n + 1);
    logGameEvent({
      type: 'session_start',
      year: fresh.year,
      turn: fresh.turn,
      archetype: fresh.portrait.archetype,
      meanFlourishing: fresh.portrait.meanFlourishing,
      equityFloor: fresh.portrait.equityFloor,
      treasury: fresh.treasury,
    });
  };

  const handleContinueNextEra = () => {
    const nextState = transitionToNextEra(state);
    if (!nextState) return;
    setUrgentStart(undefined);
    const nextPres = getEraPresentation(nextState.eraId);
    clearRecentAction();
    setUndoStack([]);
    setLatestTurnBriefing(null);
    setTurnBriefingOpen(false);
    setPrevPortrait(null);
    setState(nextState);
    setSelectedDistrictId(nextPres.guide.defaultFocusDistrictId);
    setActiveLens('flourishing');
    setAiVoicesCache({});
    setAiDispatchNote({});
    setGuideOpen(true);
    setPrologueOpen(true);
    setResetNonce((n) => n + 1);
    sfx.play('inflection-alert');
  };

  const handleResetGame = () => {
    setUrgentStart(undefined);
    const activeEraId = state.eraId ?? 'era1';
    const nextPres = getEraPresentation(activeEraId);
    clearRecentAction();
    setUndoStack([]);
    setLatestTurnBriefing(null);
    setTurnBriefingOpen(false);
    setPrevPortrait(null);
    clearSavedGame();
    resetSessionId();
    const fresh = createInitialState(undefined, activeEraId);
    setState(fresh);
    setSelectedDistrictId(nextPres.guide.defaultFocusDistrictId);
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
  const retry = state.failure && urgentStart && (
    <button
      type="button"
      className="petition-primary"
      onClick={() => handleLoadSnapshot({
        state: urgentStart,
        urgentStart,
        petitionView,
        selectedDistrictId: urgentPetition(urgentStart)?.districtId ?? selectedDistrictId,
        activeLens,
        aiVoicesCache: {},
        aiDispatchNote: {},
      })}
    >
      Retry from {urgentStart.year} →
    </button>
  );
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
      <header inert={titleMenuOpen} className="shrink-0 sticky top-0 z-20 atlas-masthead-rule bg-[var(--paper-card)]/96 backdrop-blur-sm px-4 py-1.5 shadow-sm">
        <div className="mx-auto max-w-[1600px] flex flex-wrap lg:flex-nowrap items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            {/* Du Bois Interlocking Cohorts Emblem */}
            <svg
              viewBox="0 0 36 36"
              data-testid="masthead-emblem"
              aria-hidden="true"
              className="hidden sm:block h-9 w-9 shrink-0 rounded-lg shadow-xs"
            >
              <rect width="36" height="36" rx="8" fill="#1e1a15" />
              <circle cx="14" cy="14" r="8" fill="#468567" fillOpacity="0.88" />
              <circle cx="22" cy="14" r="8" fill="#c9543b" fillOpacity="0.86" />
              <circle cx="14" cy="22" r="8" fill="#598ba6" fillOpacity="0.86" />
              <circle cx="22" cy="22" r="8" fill="#d4a046" fillOpacity="0.88" />
              <circle
                cx="18"
                cy="18"
                r="4.2"
                fill="#faf6ed"
                stroke="#1e1a15"
                strokeWidth="1.3"
              />
            </svg>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-1.5">
                <h1 className="font-atlas text-lg sm:text-xl font-bold tracking-tight text-[var(--ink-primary)] whitespace-nowrap">
                  The Public City
                </h1>
                {!focused && <>
                <span className="hidden 2xl:inline text-xs italic font-atlas text-[var(--ink-secondary)] whitespace-nowrap">
                  A Sociological Atlas of Philadelphia
                </span>
                <button
                  type="button"
                  onClick={handleOpenTurnBriefing}
                  aria-label={`Reopen Turn ${state.turn} (${state.year}) Briefing`}
                  title="Click to open the Turn Briefing (1 Turn = 2 years: taxes & upkeep, +2–3 Political Capital, migration, rent, Solidarity & Anomie)"
                  className="rounded-full border border-[var(--paper-rule)] bg-[var(--paper-inset)] px-2 py-0.5 text-[11px] font-semibold font-mono-data text-[var(--ink-primary)] hover:border-[#8f7e63] hover:bg-[#e4d9c0] whitespace-nowrap cursor-pointer"
                >
                  {state.year} · Turn {state.turn}
                </button>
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
                </>}
              </div>
              {!focused && <p className="text-[11px] text-[var(--ink-secondary)] mt-0.5 truncate">
                Portrait:{' '}
                <button
                  type="button"
                  onClick={() => openAlmanac('portrait')}
                  title="Click to see why Philadelphia holds this City Portrait and how it shifts"
                  className="font-semibold text-[var(--ink-primary)] underline decoration-dotted underline-offset-2 hover:text-[var(--philly-brick)] cursor-pointer"
                >
                  {state.portrait.archetype}
                </button>
              </p>}
            </div>
          </div>

          {/* Core Humanist & Civic KPIs with individual hover/click explanations */}
          {focused ? (
            <div className="max-sm:order-last flex gap-x-3 sm:gap-x-5 gap-y-1 flex-wrap text-sm tabular-nums text-[var(--ink-secondary)]">
              <span className="sm:hidden"><b>{state.year}</b></span>
              <span>Treasury <b>{state.currencySymbol}{state.treasury}</b></span>
              {state.turn >= 1 && <span>Political Capital <b>{state.politicalCapital}/{state.maxPoliticalCapital}</b></span>}
              {(state.turn >= 3 || state.stewardLegitimacy < 40) && <span>Legitimacy <b>{state.stewardLegitimacy}</b></span>}
            </div>
          ) : <MastheadKpis
            state={state}
            prevPortrait={prevPortrait}
            recentAction={recentAction}
            readyToAdvanceTurn={readyToAdvanceTurn}
          />}

          {/* Primary Civic Controls: Sources -> Turn Advance -> Menu (far right) */}
          <div className="flex flex-wrap items-center gap-1.5 shrink-0">
            {focused ? (
              <button
                type="button"
                onClick={() => setPetitionView(false)}
                className="cursor-pointer rounded border border-[var(--paper-rule)] px-3 py-1.5 text-xs font-semibold hover:bg-[var(--paper-inset)]"
              >
                Full Atlas
              </button>
            ) : <>
            <button
              type="button"
              onClick={() => openCodexForLens(activeLens)}
              title="Open Sources Codex for the active Sociological Lens & full bibliography"
              className="inline-flex items-center rounded border border-[#8f7e63] bg-[#efe7d6] px-2.5 py-1.5 text-xs font-semibold text-[#1f1c18] hover:bg-[#e4d9c0] cursor-pointer whitespace-nowrap transition-colors"
            >
              Sources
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
              title="Advance up to 10 years. Stops for urgent petitions, petition results and Inflection Points."
              onClick={() => handleAdvance(5)}
              className={`rounded border bg-[#faf6ed] px-2 py-1.5 text-xs font-semibold text-[#2c4c3e] hover:bg-[#e9f0ec] disabled:opacity-40 cursor-pointer whitespace-nowrap ${
                readyToAdvanceTurn
                  ? 'border-[#9b7034] ring-1 ring-[#9b7034]/60'
                  : 'border-[#2c4c3e]'
              }`}
            >
              +10 Years
            </button>
            </>}

            <button
              ref={mastheadMenuTriggerRef}
              id="masthead-menu-trigger"
              type="button"
              aria-haspopup="menu"
              aria-expanded={menuOpen}
              {...({
                commandfor: 'masthead-menu',
                command: 'toggle-popover',
              } as Record<string, string>)}
              onClick={() => {
                const supportsCommand =
                  typeof HTMLButtonElement !== 'undefined' &&
                  'commandForElement' in HTMLButtonElement.prototype;
                if (!supportsCommand) {
                  const menuEl = mastheadMenuRef.current as
                    | (HTMLDivElement & {
                        togglePopover?: (opts?: { source?: HTMLElement }) => void;
                      })
                    | null;
                  menuEl?.togglePopover?.({
                    source: mastheadMenuTriggerRef.current ?? undefined,
                  });
                }
              }}
              onKeyDown={(e) => {
                if (e.key === 'ArrowDown' || e.key === 'Enter' || e.key === ' ') {
                  enterMenuOnOpenRef.current = true;
                  if (e.key === 'ArrowDown') {
                    e.preventDefault();
                    if (!menuOpen) {
                      mastheadMenuTriggerRef.current?.click();
                    } else {
                      const first = mastheadMenuGroupRef.current?.querySelector<HTMLButtonElement>(
                        'button',
                      );
                      first?.focus({ preventScroll: true });
                    }
                  }
                }
              }}
              className={`inline-flex items-center gap-1.5 rounded border px-2.5 py-1.5 text-xs font-semibold cursor-pointer whitespace-nowrap transition-colors ${
                menuOpen
                  ? 'border-[#2c4c3e] bg-[#e4d9c0] text-[#1f1c18]'
                  : 'border-[#8f7e63] bg-[#efe7d6] text-[#1f1c18] hover:bg-[#e4d9c0]'
              }`}
            >
              <svg
                viewBox="0 0 16 16"
                className="h-3.5 w-3.5 text-[#3a332b]"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.6"
                aria-hidden="true"
              >
                <path d="M2.5 4.2h11M2.5 8h11M2.5 11.8h11" strokeLinecap="round" />
              </svg>
              <span>Menu</span>
              {soundtrack.enabled && (
                <span
                  title="Soundtrack playing"
                  className="h-2 w-2 rounded-full bg-[#26473a]"
                />
              )}
            </button>
            <div
              id="masthead-menu"
              ref={mastheadMenuRef}
              popover="auto"
              className="masthead-menu-popover"
            >
              <div
                ref={mastheadMenuGroupRef}
                aria-labelledby="masthead-menu-trigger"
                {...({ focusgroup: 'menu nomemory' } as Record<string, string>)}
              >
                <button
                  type="button"
                  onClick={() => {
                    try {
                      mastheadMenuRef.current?.hidePopover();
                    } catch {
                      // Ignore
                    }
                    sfx.play('ui-open');
                    setSettingsOpen(true);
                  }}
                >
                  <span>Settings</span>
                  <span className="menu-hint" aria-hidden="true">
                    {soundtrack.enabled ? 'Music On' : 'Audio & AI'}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    try {
                      mastheadMenuRef.current?.hidePopover();
                    } catch {
                      // Ignore
                    }
                    openCodex(null);
                  }}
                >
                  <span>Sources Codex</span>
                  <span className="menu-hint" aria-hidden="true">
                    Bibliography
                  </span>
                </button>
                {!focused && <button
                  type="button"
                  onClick={() => {
                    mastheadMenuRef.current?.hidePopover();
                    setPetitionView(true);
                  }}
                  disabled={Boolean(state.failure || state.eraComplete)}
                >
                  <span>Petition view</span>
                  <span className="menu-hint" aria-hidden="true">Fewer controls</span>
                </button>}
                {!focused && <button
                  type="button"
                  aria-pressed={mapMurmursEnabled}
                  onClick={() => {
                    const next = !mapMurmursEnabled;
                    setMapMurmursEnabled(next);
                    saveMapMurmursPref(next);
                    sfx.play('ui-open');
                  }}
                >
                  <span>Map Street Voices</span>
                  <span className="menu-hint" aria-hidden="true">
                    {mapMurmursEnabled ? 'On' : 'Off'}
                  </span>
                </button>}
                <button
                  type="button"
                  onClick={() => {
                    colorScheme.cyclePref();
                    sfx.play('ui-open');
                  }}
                >
                  <span>Theme</span>
                  <span className="menu-hint" aria-hidden="true">
                    {colorScheme.pref === 'system'
                      ? `System (${colorScheme.systemScheme === 'dark' ? 'Dark' : 'Light'})`
                      : colorScheme.pref === 'dark'
                        ? 'Dark'
                        : 'Light'}
                  </span>
                </button>
                <hr
                  aria-hidden="true"
                  className="my-1 border-[var(--paper-rule)]/70"
                />
                <button
                  type="button"
                  onClick={() => {
                    try {
                      mastheadMenuRef.current?.hidePopover();
                    } catch {
                      // Ignore
                    }
                    sfx.play('ui-open');
                    setSaveLoadOpen(true);
                  }}
                >
                  <span>Save & Load Progress</span>
                  <span className="menu-hint" aria-hidden="true">
                    Timelines
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    try {
                      mastheadMenuRef.current?.hidePopover();
                    } catch {
                      // Ignore
                    }
                    openAlmanac('portrait');
                  }}
                >
                  <span>Civic Almanac</span>
                  <span className="menu-hint" aria-hidden="true">
                    Portrait & Era
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    try {
                      mastheadMenuRef.current?.hidePopover();
                    } catch {
                      // Ignore
                    }
                    sfx.play('ui-open');
                    setTitleMenuOpen(true);
                  }}
                >
                  <span>Title Screen · Switch Era</span>
                  <span className="menu-hint" aria-hidden="true">
                    1682–2050
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    try {
                      mastheadMenuRef.current?.hidePopover();
                    } catch {
                      // Ignore
                    }
                    sfx.play('ui-open');
                    setPrologueOpen(true);
                  }}
                >
                  <span>Opening Prologue</span>
                  <span className="menu-hint" aria-hidden="true">
                    Replay Intro
                  </span>
                </button>
              </div>
            </div>
          </div>
        </div>
      </header>

      {/* Sociological Lens Selector */}
      {!focused && <nav inert={titleMenuOpen}
        aria-label="Sociological Lenses"
        className={`shrink-0 border-b border-[var(--paper-rule)] bg-[var(--paper-inset)] px-4 py-1 ${
          highlightTarget === 'lens-bar' ? 'ring-2 ring-inset ring-[var(--philly-accent)]' : ''
        }`}
      >
        <div className="mx-auto max-w-[1600px] flex flex-wrap lg:flex-nowrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1 shrink-0 kpi-toggletip-group">
            {LENS_DEFS.map((lens, idx) => {
              const active = lens.id === activeLens;
              const shortcut = String(idx + 1);
              const detail = LENS_POPOVER_DETAILS[lens.id];
              const lensPopoverSpec: LeverPopoverSpec = {
                id: `lens-tip-${lens.id}`,
                title: `${lens.label} Lens`,
                natureBadge: 'Atlas Map Overlay',
                natureTone: 'mode',
                upkeepLabel: `Shortcut: Key ${shortcut}`,
                summary: detail.summary,
                impacts: detail.bullets,
                statusNote: detail.tip,
              };
              return (
                <div key={lens.id} className="contents">
                  <button
                    type="button"
                    aria-pressed={active}
                    aria-keyshortcuts={shortcut}
                    onClick={() => selectLens(lens.id)}
                    {...interestTriggerProps(lensPopoverSpec.id)}
                    className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer ${
                      active
                        ? 'bg-[var(--philly-accent)] text-white shadow-xs'
                        : 'border border-[var(--paper-rule)] bg-[var(--paper-card)] text-[var(--ink-primary)] hover:bg-[var(--paper-bg)]'
                    }`}
                  >
                    <kbd
                      aria-hidden="true"
                      className={`rounded border px-1 font-mono-data text-[10px] leading-tight ${
                        active
                          ? 'border-white/35 bg-white/15 text-white'
                          : 'border-[var(--paper-rule)] bg-[var(--paper-inset)] text-[var(--ink-muted)]'
                      }`}
                    >
                      {shortcut}
                    </kbd>
                    <span>{lens.label}</span>
                  </button>
                  <LeverPopoverCard placement="below" spec={lensPopoverSpec} />
                </div>
              );
            })}
          </div>
          <LensBarMurmurTicker
            samples={tickerVoices}
            activeIdx={tickerVoiceIdx}
            onStepIdx={(delta) => setTickerVoiceIdx((i) => i + delta)}
            onSelectDistrict={handleSelectDistrict}
            autoRotate={ambientActive && !guidedTourActive && state.turn > 0}
          />
        </div>
      </nav>}

      {/* Status Banners: Failure or Era Complete */}
      {!focused && (state.failure || state.eraComplete) && (
        <div className="shrink-0 mx-auto max-w-[1600px] w-full px-3 pt-2">
          {state.failure && (
            <div className="rounded-lg border border-[#b4503a] bg-[#f8e6e1] p-2.5 text-xs text-[#602114]">
              <strong>Civic Collapse ({state.failure.year}):</strong>{' '}
              {state.failure.title} — {state.failure.description}
              {retry}
            </div>
          )}
          {state.eraComplete && !state.failure && (
            <div className="rounded-lg border border-[#2c4c3e] bg-[#e5efe8] p-2.5 text-xs text-[#1a3428] flex flex-wrap items-center justify-between gap-2">
              <div>
                <strong>
                  Era {eraDef.eraNumber} Complete ({state.year}):
                </strong>{' '}
                Philadelphia concluded this chapter as a{' '}
                <strong>{state.portrait.archetype}</strong> (Mean Human Flourishing{' '}
                <strong>{state.portrait.meanFlourishing}</strong>, Equity Floor{' '}
                <strong>{state.portrait.equityFloor}</strong>).{' '}
                <span>{state.portrait.summary}</span>{' '}
                <strong>{seals.size} District seals · {petitionMedal(state) ?? 'Challenge incomplete'}</strong>
              </div>
              {eraDef.nextEraId && (
                <button
                  type="button"
                  data-testid="continue-next-era-btn"
                  onClick={handleContinueNextEra}
                  className="shrink-0 rounded-md bg-[#2c4c3e] px-3.5 py-1.5 text-xs font-semibold text-[#faf6ed] shadow hover:bg-[#223c31] cursor-pointer"
                >
                  Continue into Era {eraDef.eraNumber + 1} →
                </button>
              )}
            </div>
          )}
        </div>
      )}

      {/* Full-Viewport Strategy Cockpit (Left Holme Push Drawer · Center Map · Right Inspector & Levers) */}
      {focused && state.failure ? (
        <main inert={titleMenuOpen} className="m-auto max-w-lg px-4 py-6">
          <section className="atlas-card rounded-lg p-6 space-y-4">
            <p className="petition-kicker">Philadelphia · {state.year} · {seals.size} District seals</p>
            <h2 className="font-atlas font-bold text-3xl">{state.failure.title}</h2>
            <p>{state.failure.description}</p>
            {retry || (
              <button className="petition-primary" onClick={() => launchEra(state.eraId, true)}>
                Restart Era {eraDef.eraNumber} →
              </button>
            )}
          </section>
        </main>
      ) : focused ? (
        <PetitionView
          key={`${resetNonce}-${state.eraId}-${state.turn}`}
          hidden={titleMenuOpen}
          state={state}
          selected={selectedDistrictId}
          onSelect={handleSelectDistrict}
          onAdvance={handleAdvance}
          onFund={handleAction}
          onUndo={undo}
          onBriefing={handleOpenTurnBriefing}
          onInspect={id => {
            handleSelectDistrict(id);
            setCockpitLayout(prev => ({ ...prev, inspectorOpen: true }));
            setPetitionView(false);
          }}
        />
      ) : <main inert={titleMenuOpen}
        ref={mainContainerRef}
        className="flex-1 min-h-0 mx-auto max-w-[1600px] w-full p-2.5 flex flex-col lg:flex-row gap-2.5 lg:gap-0 lg:overflow-hidden"
      >
        {/* Left Slide-Out Push Drawer: Thomas Holme Guided Tour & Chat */}
        <div
          style={
            {
              '--holme-w': `${cockpitLayout.holmeDrawerWidth}px`,
            } as CSSProperties
          }
          className={
            guideOpen
              ? 'w-full lg:w-[var(--holme-w)] shrink-0 min-h-0 lg:h-full flex flex-col'
              : 'w-full lg:w-12 shrink-0 lg:h-full flex flex-col lg:mr-2'
          }
        >
          <TutorialGuide
            key={`${resetNonce}-${state.eraId ?? 'era1'}`}
            open={guideOpen}
            suspended={petitionsOpen || prologueOpen || turnBriefingOpen || titleMenuOpen}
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
            state={state}
            selectedDistrict={selectedDistrict}
            selectedDistrictId={selectedDistrictId}
            activeLens={activeLens}
            recentAction={recentAction}
            latestTurnBriefing={latestTurnBriefing}
            llmAvailable={llmStatus.available && liveAiEnabled}
            onOpenSource={(id) => openCodex(id)}
            onHighlightChange={setHighlightTarget}
            onInspectMedia={setLightboxItem}
            onSpeakingChange={setHolmeSpeaking}
            onTourActiveChange={setGuidedTourActive}
          />
        </div>

        {guideOpen && (
          <div
            role="separator"
            aria-orientation="vertical"
            aria-label="Resize Thomas Holme panel"
            title="Drag horizontally to widen or narrow Thomas Holme drawer (double-click to reset)"
            tabIndex={0}
            onPointerDown={(e) => {
              const origin = cockpitLayout.holmeDrawerWidth;
              startCockpitDrag(e, 'x', (dx) => {
                setCockpitLayout((prev) => ({
                  ...prev,
                  holmeDrawerWidth: clampHolmeDrawerWidth(origin + dx),
                }));
              });
            }}
            onKeyDown={(e) => {
              if (e.key === 'ArrowRight') {
                e.preventDefault();
                setCockpitLayout((prev) => ({
                  ...prev,
                  holmeDrawerWidth: clampHolmeDrawerWidth(
                    prev.holmeDrawerWidth + 24,
                  ),
                }));
              } else if (e.key === 'ArrowLeft') {
                e.preventDefault();
                setCockpitLayout((prev) => ({
                  ...prev,
                  holmeDrawerWidth: clampHolmeDrawerWidth(
                    prev.holmeDrawerWidth - 24,
                  ),
                }));
              }
            }}
            onDoubleClick={() =>
              setCockpitLayout((prev) => ({
                ...prev,
                holmeDrawerWidth: DEFAULT_COCKPIT_LAYOUT.holmeDrawerWidth,
              }))
            }
            className="hidden lg:block cockpit-splitter-v"
          />
        )}

        {/* Center Map Stage (automatically narrows/expands with Holme drawer & Right rail) */}
        <div className="flex-1 min-w-0 min-h-0 lg:h-full flex flex-col gap-2">
          <div className={`grid grid-cols-1 shrink-0 gap-2 ${railOpen ? '' : 'lg:grid-cols-[minmax(0,1fr)_auto]'}`}>
            <Petitions
              state={state}
              open={petitionsOpen}
              onOpen={setPetitionsOpen}
              onPledge={id => {
                setUndoStack(stack => [...stack, state]);
                setState(pledgePetition(state, id));
                handleSelectDistrict(id);
                sfx.play('policy-decree');
              }}
              onAction={handleAction}
              onUndo={undo}
            />
            {!railOpen && (
              <div className="atlas-card rounded-lg flex items-center gap-2 px-3 py-2 min-w-0">
                <span className="font-atlas text-sm font-semibold truncate flex-1 lg:max-w-44" title={selectedDistrict.name}>
                  {selectedDistrict.name}
                </span>
                <button
                  type="button"
                  onClick={() => setCockpitLayout(prev => ({ ...prev, inspectorOpen: true }))}
                  className="shrink-0 rounded border border-[var(--paper-rule)] px-2 py-1 text-xs font-semibold hover:bg-[var(--paper-inset)] cursor-pointer"
                >
                  Show Inspector
                </button>
                <button
                  type="button"
                  onClick={() => setCockpitLayout(prev => ({ ...prev, leversOpen: true }))}
                  className={`shrink-0 rounded bg-[#26473a] text-[#fff6df] px-2 py-1 text-xs font-semibold hover:bg-[#20392e] cursor-pointer ${highlightTarget === 'charter-btn' ? 'ring-2 ring-offset-2 ring-[#9b7034]' : ''}`}
                >
                  Show Levers
                </button>
              </div>
            )}
          </div>
          <PhillyMap
            seals={seals}
            pledgeId={state.petitions?.active?.districtId}
            districts={state.districts}
            corridors={state.corridors}
            selectedDistrictId={selectedDistrictId}
            activeLens={activeLens}
            year={state.year}
            highlightDistrictId={
              highlightTarget === 'kensington' ? 'kensington' : null
            }
            recentAction={recentAction}
            lastTurnEvents={state.lastTurnEvents}
            lastTurnMigrations={state.lastTurnMigrations}
            streetVoices={state.streetVoices}
            ambientPaused={!ambientActive}
            murmursEnabled={mapMurmursEnabled && state.turn > 0 && !guidedTourActive}
            speakingDistrictId={activeTickerVoice?.districtId ?? null}
            onSelectDistrict={handleSelectDistrict}
          />

          {/* Compact Single-Row Civic Briefing & Sub-Pages Bar */}
          <section
            aria-label="Civic Almanac Summary"
            className="shrink-0 atlas-card rounded-lg px-3 py-2 flex flex-wrap items-center justify-between gap-2"
          >
            <div className="min-w-0 flex-1 overflow-hidden">
              <div className="flex items-center gap-2 text-[11px] min-w-0">
                <span className="font-semibold uppercase tracking-wider text-[var(--philly-brick)] shrink-0">
                  Dispatch · {state.chronicle[0]?.year ?? state.year}
                </span>
                <span className="font-atlas text-xs font-bold text-[var(--ink-primary)] truncate">
                  {state.chronicle[0]?.headline ?? 'Charter Founded'}
                </span>
                {state.lastTurnEvents[0] && (
                  <button
                    type="button"
                    onClick={() =>
                      handleSelectDistrict(state.lastTurnEvents[0].districtId)
                    }
                    title={`${state.lastTurnEvents[0].detail} (${state.lastTurnEvents[0].deltaLabel})`}
                    className="hidden sm:inline-flex items-center gap-1 rounded border border-[#cfc3ab] bg-[#f4efe4] px-1.5 py-0.5 text-[10px] font-medium text-[#2f2922] hover:bg-[#e7decb] truncate max-w-[260px] cursor-pointer"
                  >
                    <span
                      aria-hidden="true"
                      className={`h-1.5 w-1.5 shrink-0 rounded-full ${
                        state.lastTurnEvents[0].kind === 'grassroots' ||
                        state.lastTurnEvents[0].kind === 'boom'
                          ? 'bg-[#26473a]'
                          : 'bg-[#943724]'
                      }`}
                    />
                    <span className="truncate">
                      {state.lastTurnEvents[0].headline}
                    </span>
                  </button>
                )}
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
              {latestTurnBriefing && (
                <button
                  type="button"
                  onClick={handleOpenTurnBriefing}
                  className="rounded border border-[#9cb9a8] bg-[#e6f1ea] px-2 py-1 font-semibold text-[#1a3428] hover:bg-[#d5e7dc] cursor-pointer"
                >
                  Briefing
                </button>
              )}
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
          className={railOpen ? 'hidden lg:block cockpit-splitter-v' : 'hidden'}
        />

        {/* Right Command Rail: Scrollable District Inspector + Pinned Levers */}
        <div
          ref={rightRailRef}
          style={
            {
              '--right-rail-w': `${cockpitLayout.rightRailWidth}px`,
              '--levers-h': cockpitLayout.leversHeight
                ? `${cockpitLayout.leversHeight}px`
                : 'auto',
            } as CSSProperties
          }
          className={railOpen ? 'w-full lg:w-[var(--right-rail-w)] shrink-0 min-h-0 lg:h-full flex flex-col' : 'hidden'}
        >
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
              onOpenHistory={(id) => {
                sfx.play('ui-open');
                setHistoryDistrictId(id);
              }}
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
                : !cockpitLayout.inspectorOpen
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
        </div>
      </main>}

      <TurnBriefingModal
        petitionView={focused}
        open={turnBriefingOpen && !state.pendingInflection}
        briefing={latestTurnBriefing}
        state={state}
        selectedDistrict={selectedDistrict}
        activeLens={activeLens}
        aiDispatchNote={
          latestTurnBriefing ? aiDispatchNote[latestTurnBriefing.turn] : undefined
        }
        llmAvailable={llmStatus.available && liveAiEnabled}
        autoShow={turnBriefingEnabled}
        onToggleAutoShow={(next) => {
          setTurnBriefingEnabled(next);
          saveTurnBriefingPref(next);
        }}
        onPetitions={() => {
          setTurnBriefingOpen(false);
          if (!focused) setPetitionsOpen(true);
        }}
        onInspectDistrict={(id) => {
          setPetitionView(false);
          setSelectedDistrictId(id);
          setCockpitLayout((prev) => ({ ...prev, inspectorOpen: true }));
          setTurnBriefingOpen(false);
        }}
        onClose={() => setTurnBriefingOpen(false)}
      />

      <InflectionModal
        inflection={state.pendingInflection}
        currencySymbol={state.currencySymbol}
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
        initialLens={codexLens}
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

      <DistrictHistoryModal
        district={historyDistrictId ? state.districts[historyDistrictId] : null}
        state={state}
        activeLens={activeLens}
        onClose={() => setHistoryDistrictId(null)}
        onOpenSource={(id) => {
          setHistoryDistrictId(null);
          openCodex(id);
        }}
      />

      <PrologueIntro
        open={prologueOpen}
        musicVolume={soundtrack.enabled ? soundtrack.volume : 0}
        eraId={state.eraId}
        onInspectMedia={setLightboxItem}
        onReturnToMenu={() => {
          setPrologueOpen(false);
          setTitleMenuOpen(true);
        }}
        onFinish={() => {
          setPrologueOpen(false);
          if (typeof window !== 'undefined') {
            window.localStorage.setItem('philly-prologue-seen', 'true');
            const url = new URL(window.location.href);
            if (url.searchParams.has('intro')) {
              url.searchParams.delete('intro');
              window.history.replaceState({}, '', url.toString());
            }
          }
        }}
      />

      <MediaLightbox item={lightboxItem} onClose={() => setLightboxItem(null)} />

      <SettingsModal
        open={settingsOpen}
        eraId={state.eraId}
        onClose={() => setSettingsOpen(false)}
        colorScheme={colorScheme}
        soundtrack={soundtrack}
        sfx={sfx}
        guideOpen={guideOpen && !focused}
        onToggleGuide={() => {
          if (focused) {
            setPetitionView(false);
            setGuideOpen(true);
            return;
          }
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
        mapMurmursEnabled={mapMurmursEnabled}
        onToggleMapMurmurs={() => {
          setMapMurmursEnabled((v) => {
            const next = !v;
            saveMapMurmursPref(next);
            return next;
          });
        }}
        llmStatus={llmStatus}
        liveAiEnabled={liveAiEnabled}
        onToggleLiveAi={() => setLiveAiEnabled((v) => !v)}
        onOpenPrologue={() => setPrologueOpen(true)}
        onOpenSaveLoad={() => {
          sfx.play('ui-open');
          setSaveLoadOpen(true);
        }}
        onOpenAdmin={() => {
          if (typeof window !== 'undefined') {
            window.location.hash = 'admin';
          }
          setAdminView(true);
        }}
        onResetGame={handleResetGame}
      />

      <SaveLoadModal
        open={saveLoadOpen}
        currentSnapshot={{
          state,
          petitionView,
          urgentStart,
          selectedDistrictId,
          activeLens,
          aiVoicesCache,
          aiDispatchNote,
          latestTurnBriefing,
        }}
        lastSavedAt={lastSavedAt}
        onLoadSnapshot={handleLoadSnapshot}
        onClose={() => setSaveLoadOpen(false)}
      />

      {titleMenuOpen && (
        <TitleMenu
          saveSummary={{
            hasSavedGame: hasResumableSave(state),
            eraId: state.eraId ?? 'era1',
            eraRoman: eraPres.roman,
            year: state.year,
            turn: state.turn,
            archetype: state.portrait.archetype,
            meanFlourishing: state.portrait.meanFlourishing,
            equityFloor: state.portrait.equityFloor,
          }}
          onResume={() => {
            setTitleMenuOpen(false);
          }}
          onLaunchEra={launchEra}
          onOpenLoad={() => {
            sfx.play('ui-open');
            setSaveLoadOpen(true);
          }}
          onOpenCodex={() => openCodex(null)}
          onOpenSettings={() => setSettingsOpen(true)}
          onInspectMedia={setLightboxItem}
        />
      )}

      {!focused && <footer inert={titleMenuOpen} className="lg:hidden mt-2 border-t border-[var(--paper-rule)] bg-[var(--paper-card)] px-4 py-3 text-xs text-[var(--ink-secondary)]">
        <div className="mx-auto max-w-[1400px] flex flex-wrap items-center justify-between gap-2">
          <div>
            <strong className="font-atlas text-[var(--ink-primary)]">
              The Public City
            </strong>{' '}
            · A Sociological Atlas of Philadelphia ({eraPres.yearsLabel})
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
              Prologue: {eraPres.prologueTitle}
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
      </footer>}
    </div>
  );
}
