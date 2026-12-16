import type { GuideChatMessage } from '../llm/client';
import type {
  DistrictId,
  GameState,
  SociologicalLens,
  StreetVoice,
} from '../sim/types';

const GAME_SAVE_KEY = 'the-public-city:save:v1';
const TUTORIAL_SAVE_KEY = 'the-public-city:tutorial:v1';
const MUSIC_SAVE_KEY = 'the-public-city:music:v1';

export interface SavedGameSnapshot {
  state: GameState;
  selectedDistrictId: DistrictId;
  activeLens: SociologicalLens;
  aiVoicesCache: Record<string, StreetVoice[]>;
  aiDispatchNote: Record<number, string>;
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
      state: parsed.state,
      selectedDistrictId: parsed.selectedDistrictId ?? 'old-city',
      activeLens: parsed.activeLens ?? 'flourishing',
      aiVoicesCache: parsed.aiVoicesCache ?? {},
      aiDispatchNote: parsed.aiDispatchNote ?? {},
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

export function clearSavedGame(): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.removeItem(GAME_SAVE_KEY);
    window.localStorage.removeItem(TUTORIAL_SAVE_KEY);
  } catch {
    // Ignore storage errors
  }
}
