import type { GuideChatMessage } from '../llm/client';
import { getEraDef } from '../sim/eras';
import type {
  DistrictId,
  EraId,
  GameState,
  SociologicalLens,
  StreetVoice,
} from '../sim/types';
import type { TurnBriefing } from './turnBriefing';

const GAME_SAVE_KEY = 'the-public-city:save:v1';
const SAVE_SLOTS_KEY = 'the-public-city:slots:v1';
const TUTORIAL_SAVE_KEY = 'the-public-city:tutorial:v1';
const TUTORIAL_ERA_SAVE_PREFIX = 'the-public-city:tutorial:v2:';
const NARRATION_SPEED_KEY = 'the-public-city:narration-speed:v1';
const MUSIC_SAVE_KEY = 'the-public-city:music:v1';
const SFX_SAVE_KEY = 'the-public-city:sfx:v1';
const COCKPIT_LAYOUT_KEY = 'the-public-city:cockpit:v1';
const TURN_BRIEFING_PREF_KEY = 'the-public-city:turn-briefing:v1';
const MAP_MURMURS_PREF_KEY = 'the-public-city:map-murmurs:v1';
const STREET_TICKER_PREF_KEY = 'the-public-city:street-ticker:v1';

export interface SavedCockpitLayout {
  inspectorOpen: boolean;
  leversOpen: boolean;
  rightRailWidth: number;
  holmeDrawerWidth: number;
  holmeHeight: number;
  leversHeight: number | null;
}

export const DEFAULT_COCKPIT_LAYOUT: SavedCockpitLayout = {
  inspectorOpen: false,
  leversOpen: false,
  rightRailWidth: 450,
  holmeDrawerWidth: 304,
  holmeHeight: 245,
  leversHeight: null,
};

function clampNumber(val: unknown, min: number, max: number, fallback: number): number {
  if (typeof val !== 'number' || !Number.isFinite(val)) return fallback;
  return Math.max(min, Math.min(max, Math.round(val)));
}

export interface SavedGameSnapshot {
  petitionView?: boolean;
  urgentStart?: GameState;
  /** Earlier years of this Era, to go back to after a loss. */
  wayBack?: GameState[];
  state: GameState;
  selectedDistrictId: DistrictId;
  activeLens: SociologicalLens;
  aiVoicesCache: Record<string, StreetVoice[]>;
  aiDispatchNote: Record<number, string>;
  latestTurnBriefing?: TurnBriefing | null;
}

export interface SavedTutorialState {
  tab: 'tour' | 'chat';
  stepIdx: number;
  completedSteps: number[];
  quizAnswer: string | null;
  autoVoice: boolean;
  dockDismissed: boolean;
  chatHistory: GuideChatMessage[];
}

export interface SavedMusicPrefs {
  enabled: boolean;
  autoMood: boolean;
  volume: number;
  trackId: string;
  currentTime?: number;
}

export interface SavedSfxPrefs {
  enabled: boolean;
  volume: number;
}

function isResetRequested(): boolean {
  if (typeof window === 'undefined') return false;
  return new URLSearchParams(window.location.search).get('reset') === '1';
}

export function hasResumableSave(state: GameState | null): boolean {
  if (!state) return false;
  return (
    state.turn > 0 ||
    state.actionsTakenThisTurn > 0 ||
    Boolean(state.petitions?.active) ||
    Boolean(state.laws?.length) ||
    (state.eraId ?? 'era1') !== 'era1' ||
    Object.keys(state.eraFlags ?? {}).length > 0
  );
}

function hydrateLegacyState(rawState: GameState): GameState {
  const eraId: EraId = rawState.eraId ?? 'era1';
  const def = getEraDef(eraId);
  return {
    ...rawState,
    eraId: def.id,
    era: rawState.era ?? def.eraNumber,
    eraLabel: rawState.eraLabel ?? def.label,
    currencySymbol: rawState.currencySymbol ?? def.currencySymbol,
    eraFlags: rawState.eraFlags ?? {},
    lastTurnMigrations: Array.isArray(rawState.lastTurnMigrations)
      ? rawState.lastTurnMigrations
      : [],
    lastTurnEvents: Array.isArray(rawState.lastTurnEvents)
      ? rawState.lastTurnEvents
      : [],
  };
}

export function loadSavedGame(): SavedGameSnapshot | null {
  if (typeof window === 'undefined' || isResetRequested()) return null;
  try {
    const raw = window.localStorage.getItem(GAME_SAVE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<SavedGameSnapshot>;
    return normalizeSnapshot(parsed);
  } catch {
    return null;
  }
}

export function saveGame(snapshot: SavedGameSnapshot): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(GAME_SAVE_KEY, JSON.stringify(snapshot));
  } catch {
    // Ignore storage quota / private-mode errors
  }
}

export function loadTutorialProgress(eraId: EraId = 'era1'): SavedTutorialState | null {
  if (typeof window === 'undefined' || isResetRequested()) return null;
  try {
    const key = `${TUTORIAL_ERA_SAVE_PREFIX}${eraId}`;
    const raw =
      window.localStorage.getItem(key) ??
      (eraId === 'era1' ? window.localStorage.getItem(TUTORIAL_SAVE_KEY) : null);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<SavedTutorialState>;
    if (typeof parsed.stepIdx !== 'number') return null;
    return {
      tab: parsed.tab === 'chat' ? 'chat' : 'tour',
      stepIdx: Math.max(0, Math.min(4, parsed.stepIdx)),
      completedSteps: Array.isArray(parsed.completedSteps)
        ? parsed.completedSteps
        : [],
      quizAnswer:
        typeof parsed.quizAnswer === 'string' ? parsed.quizAnswer : null,
      autoVoice:
        typeof parsed.autoVoice === 'boolean' ? parsed.autoVoice : false,
      dockDismissed: Boolean(parsed.dockDismissed),
      chatHistory: Array.isArray(parsed.chatHistory) ? parsed.chatHistory : [],
    };
  } catch {
    return null;
  }
}

export function saveTutorialProgress(
  state: SavedTutorialState,
  eraId: EraId = 'era1',
): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(
      `${TUTORIAL_ERA_SAVE_PREFIX}${eraId}`,
      JSON.stringify(state),
    );
    if (eraId === 'era1') {
      window.localStorage.setItem(TUTORIAL_SAVE_KEY, JSON.stringify(state));
    }
  } catch {
    // Ignore storage quota errors
  }
}

export const NARRATION_SPEEDS = [0.75, 1, 1.25, 1.5, 2] as const;
export type NarrationSpeed = (typeof NARRATION_SPEEDS)[number];

export function loadNarrationSpeed(): NarrationSpeed {
  if (typeof window === 'undefined') return 1;
  try {
    const savedSpeed = Number(window.localStorage.getItem(NARRATION_SPEED_KEY));
    return NARRATION_SPEEDS.find((speed) => speed === savedSpeed) ?? 1;
  } catch {
    return 1;
  }
}

export function saveNarrationSpeed(speed: NarrationSpeed): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(NARRATION_SPEED_KEY, String(speed));
  } catch {
    // The setting still works for the current session.
  }
}

export function loadMusicPrefs(): Partial<SavedMusicPrefs> | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(MUSIC_SAVE_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as Partial<SavedMusicPrefs>;
  } catch {
    return null;
  }
}

export function saveMusicPrefs(prefs: SavedMusicPrefs): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(MUSIC_SAVE_KEY, JSON.stringify(prefs));
  } catch {
    // Ignore storage quota errors
  }
}

export function loadSfxPrefs(): Partial<SavedSfxPrefs> | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(SFX_SAVE_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as Partial<SavedSfxPrefs>;
  } catch {
    return null;
  }
}

export function saveSfxPrefs(prefs: SavedSfxPrefs): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(SFX_SAVE_KEY, JSON.stringify(prefs));
  } catch {
    // Ignore storage quota errors
  }
}

export function loadCockpitLayout(): SavedCockpitLayout {
  if (typeof window === 'undefined' || isResetRequested()) {
    return { ...DEFAULT_COCKPIT_LAYOUT };
  }
  try {
    const raw = window.localStorage.getItem(COCKPIT_LAYOUT_KEY);
    if (!raw) return { ...DEFAULT_COCKPIT_LAYOUT };
    const parsed = JSON.parse(raw) as Partial<SavedCockpitLayout>;
    return {
      inspectorOpen:
        typeof parsed.inspectorOpen === 'boolean' ? parsed.inspectorOpen : DEFAULT_COCKPIT_LAYOUT.inspectorOpen,
      leversOpen:
        typeof parsed.leversOpen === 'boolean' ? parsed.leversOpen : DEFAULT_COCKPIT_LAYOUT.leversOpen,
      rightRailWidth: clampNumber(
        parsed.rightRailWidth,
        340,
        740,
        DEFAULT_COCKPIT_LAYOUT.rightRailWidth,
      ),
      holmeDrawerWidth: clampNumber(
        parsed.holmeDrawerWidth,
        250,
        420,
        DEFAULT_COCKPIT_LAYOUT.holmeDrawerWidth,
      ),
      holmeHeight: clampNumber(
        parsed.holmeHeight,
        150,
        640,
        DEFAULT_COCKPIT_LAYOUT.holmeHeight,
      ),
      leversHeight:
        parsed.leversHeight === null || parsed.leversHeight === undefined
          ? null
          : clampNumber(parsed.leversHeight, 130, 440, 260),
    };
  } catch {
    return { ...DEFAULT_COCKPIT_LAYOUT };
  }
}

export function saveCockpitLayout(layout: SavedCockpitLayout): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(COCKPIT_LAYOUT_KEY, JSON.stringify(layout));
  } catch {
    // Ignore storage quota errors
  }
}

export function loadTurnBriefingPref(): boolean {
  if (typeof window === 'undefined') return true;
  try {
    return window.localStorage.getItem(TURN_BRIEFING_PREF_KEY) !== 'false';
  } catch {
    return true;
  }
}

export function saveTurnBriefingPref(enabled: boolean): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(TURN_BRIEFING_PREF_KEY, enabled ? 'true' : 'false');
  } catch {
    // Ignore storage errors
  }
}

function loadOptIn(key: string): boolean {
  if (typeof window === 'undefined') return false;
  try {
    return window.localStorage.getItem(key) === 'true';
  } catch {
    return false;
  }
}

function saveOptIn(key: string, enabled: boolean): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(key, String(enabled));
  } catch {
    // Ignore storage errors
  }
}

export const loadMapMurmursPref = () => loadOptIn(MAP_MURMURS_PREF_KEY);
export const saveMapMurmursPref = (enabled: boolean) => saveOptIn(MAP_MURMURS_PREF_KEY, enabled);
export const loadStreetTickerPref = () => loadOptIn(STREET_TICKER_PREF_KEY);
export const saveStreetTickerPref = (enabled: boolean) => saveOptIn(STREET_TICKER_PREF_KEY, enabled);

export function clearSavedGame(): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.removeItem(GAME_SAVE_KEY);
    window.localStorage.removeItem(TUTORIAL_SAVE_KEY);
    for (const id of ['era1', 'era2', 'era3', 'era4'] as const) {
      window.localStorage.removeItem(`${TUTORIAL_ERA_SAVE_PREFIX}${id}`);
    }
  } catch {
    // Ignore storage errors
  }
}

export interface SavedSlotEntry {
  id: string;
  name: string;
  savedAt: string;
  year: number;
  turn: number;
  archetype: string;
  meanFlourishing: number;
  equityFloor: number;
  snapshot: SavedGameSnapshot;
}

function normalizeSnapshot(
  raw: Partial<SavedGameSnapshot> | null | undefined,
): SavedGameSnapshot | null {
  if (
    !raw ||
    !raw.state ||
    typeof raw.state.year !== 'number' ||
    typeof raw.state.turn !== 'number' ||
    !raw.state.districts ||
    !raw.state.portrait
  ) {
    return null;
  }
  return {
    state: hydrateLegacyState(raw.state),
    petitionView: raw.petitionView === true,
    urgentStart: raw.urgentStart?.petitions?.urgentOffers?.length &&
      raw.urgentStart.eraId === raw.state.eraId && raw.urgentStart.year <= raw.state.year &&
      raw.urgentStart.districts && raw.urgentStart.portrait
      ? raw.urgentStart : undefined,
    wayBack: Array.isArray(raw.wayBack)
      ? raw.wayBack.filter((s) => s?.eraId === raw.state!.eraId && s.year <= raw.state!.year && s.districts && s.portrait).slice(0, 4).map(hydrateLegacyState)
      : undefined,
    selectedDistrictId: raw.selectedDistrictId ?? 'old-city',
    activeLens: raw.activeLens ?? 'flourishing',
    aiVoicesCache: raw.aiVoicesCache ?? {},
    aiDispatchNote: raw.aiDispatchNote ?? {},
    latestTurnBriefing: raw.latestTurnBriefing ?? null,
  };
}

export function loadSaveSlots(): SavedSlotEntry[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(SAVE_SLOTS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return [];
    const valid: SavedSlotEntry[] = [];
    for (const item of parsed) {
      if (!item || typeof item !== 'object') continue;
      const entry = item as Partial<SavedSlotEntry>;
      const snap = normalizeSnapshot(entry.snapshot);
      if (!snap || typeof entry.id !== 'string' || typeof entry.name !== 'string') {
        continue;
      }
      valid.push({
        id: entry.id,
        name: entry.name,
        savedAt:
          typeof entry.savedAt === 'string'
            ? entry.savedAt
            : new Date().toISOString(),
        year: snap.state.year,
        turn: snap.state.turn,
        archetype: snap.state.portrait.archetype,
        meanFlourishing: snap.state.portrait.meanFlourishing,
        equityFloor: snap.state.portrait.equityFloor,
        snapshot: snap,
      });
    }
    return valid;
  } catch {
    return [];
  }
}

export function saveNamedSlot(
  name: string,
  snapshot: SavedGameSnapshot,
): SavedSlotEntry {
  const cleanName = name.trim() || `${snapshot.state.year} · Turn ${snapshot.state.turn}`;
  const entry: SavedSlotEntry = {
    id: `slot-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    name: cleanName,
    savedAt: new Date().toISOString(),
    year: snapshot.state.year,
    turn: snapshot.state.turn,
    archetype: snapshot.state.portrait.archetype,
    meanFlourishing: snapshot.state.portrait.meanFlourishing,
    equityFloor: snapshot.state.portrait.equityFloor,
    snapshot,
  };
  if (typeof window !== 'undefined') {
    const next = [entry, ...loadSaveSlots()].slice(0, 8);
    try {
      window.localStorage.setItem(SAVE_SLOTS_KEY, JSON.stringify(next));
    } catch {
      // Ignore storage quota errors
    }
  }
  return entry;
}

export function deleteSaveSlot(id: string): SavedSlotEntry[] {
  const next = loadSaveSlots().filter((s) => s.id !== id);
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(SAVE_SLOTS_KEY, JSON.stringify(next));
    } catch {
      // Ignore storage errors
    }
  }
  return next;
}

export function serializeSaveFile(snapshot: SavedGameSnapshot): string {
  return JSON.stringify(
    {
      format: 'the-public-city-save-v1',
      exportedAt: new Date().toISOString(),
      snapshot,
    },
    null,
    2,
  );
}

export function parseSaveFile(raw: string): SavedGameSnapshot | null {
  try {
    const parsed = JSON.parse(raw) as {
      format?: string;
      snapshot?: Partial<SavedGameSnapshot>;
    } & Partial<SavedGameSnapshot>;
    if (parsed && parsed.snapshot) {
      return normalizeSnapshot(parsed.snapshot);
    }
    return normalizeSnapshot(parsed);
  } catch {
    return null;
  }
}
