import type { GuideChatMessage } from '../llm/client';
import type {
  DistrictId,
  GameState,
  SociologicalLens,
  StreetVoice,
} from '../sim/types';
import type { TurnBriefing } from './turnBriefing';

const GAME_SAVE_KEY = 'the-public-city:save:v1';
const TUTORIAL_SAVE_KEY = 'the-public-city:tutorial:v1';
const MUSIC_SAVE_KEY = 'the-public-city:music:v1';
const SFX_SAVE_KEY = 'the-public-city:sfx:v1';
const COCKPIT_LAYOUT_KEY = 'the-public-city:cockpit:v1';
const TURN_BRIEFING_PREF_KEY = 'the-public-city:turn-briefing:v1';

export interface SavedCockpitLayout {
  inspectorOpen: boolean;
  leversOpen: boolean;
  rightRailWidth: number;
  holmeHeight: number;
  leversHeight: number | null;
}

export const DEFAULT_COCKPIT_LAYOUT: SavedCockpitLayout = {
  inspectorOpen: true,
  leversOpen: true,
  rightRailWidth: 465,
  holmeHeight: 245,
  leversHeight: null,
};

function clampNumber(val: unknown, min: number, max: number, fallback: number): number {
  if (typeof val !== 'number' || !Number.isFinite(val)) return fallback;
  return Math.max(min, Math.min(max, Math.round(val)));
}

export interface SavedGameSnapshot {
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

export function loadSavedGame(): SavedGameSnapshot | null {
  if (typeof window === 'undefined' || isResetRequested()) return null;
  try {
    const raw = window.localStorage.getItem(GAME_SAVE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<SavedGameSnapshot>;
    if (
      !parsed ||
      !parsed.state ||
      typeof parsed.state.year !== 'number' ||
      !parsed.state.districts ||
      !parsed.state.portrait
    ) {
      return null;
    }
    return {
      state: {
        ...parsed.state,
        lastTurnMigrations: Array.isArray(parsed.state.lastTurnMigrations)
          ? parsed.state.lastTurnMigrations
          : [],
        lastTurnEvents: Array.isArray(parsed.state.lastTurnEvents)
          ? parsed.state.lastTurnEvents
          : [],
      },
      selectedDistrictId: parsed.selectedDistrictId ?? 'old-city',
      activeLens: parsed.activeLens ?? 'flourishing',
      aiVoicesCache: parsed.aiVoicesCache ?? {},
      aiDispatchNote: parsed.aiDispatchNote ?? {},
      latestTurnBriefing: parsed.latestTurnBriefing ?? null,
    };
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

export function loadTutorialProgress(): SavedTutorialState | null {
  if (typeof window === 'undefined' || isResetRequested()) return null;
  try {
    const raw = window.localStorage.getItem(TUTORIAL_SAVE_KEY);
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
        typeof parsed.autoVoice === 'boolean' ? parsed.autoVoice : true,
      dockDismissed: Boolean(parsed.dockDismissed),
      chatHistory: Array.isArray(parsed.chatHistory) ? parsed.chatHistory : [],
    };
  } catch {
    return null;
  }
}

export function saveTutorialProgress(state: SavedTutorialState): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(TUTORIAL_SAVE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota errors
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
        typeof parsed.inspectorOpen === 'boolean' ? parsed.inspectorOpen : true,
      leversOpen:
        typeof parsed.leversOpen === 'boolean' ? parsed.leversOpen : true,
      rightRailWidth: clampNumber(
        parsed.rightRailWidth,
        340,
        740,
        DEFAULT_COCKPIT_LAYOUT.rightRailWidth,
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

export function clearSavedGame(): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.removeItem(GAME_SAVE_KEY);
    window.localStorage.removeItem(TUTORIAL_SAVE_KEY);
  } catch {
    // Ignore storage errors
  }
}
