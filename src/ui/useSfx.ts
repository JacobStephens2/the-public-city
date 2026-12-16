import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { loadSfxPrefs, saveSfxPrefs } from './storage';

export type SfxId =
  | 'select-ward'
  | 'switch-lens'
  | 'charter-institution'
  | 'build-corridor'
  | 'policy-decree'
  | 'turn-advance'
  | 'inflection-alert'
  | 'ui-open';

export interface SfxController {
  enabled: boolean;
  setEnabled: (next: boolean | ((prev: boolean) => boolean)) => void;
  volume: number;
  setVolume: (vol: number) => void;
  play: (id: SfxId) => void;
}

/**
 * Plays crisp pre-rendered ElevenLabs archival SFX cues for player actions and turns.
 * Silently ignores browser autoplay restrictions or environments without Web Audio playback.
 */
export function useSfx(): SfxController {
  const saved = useMemo(() => loadSfxPrefs(), []);
  const [enabled, setEnabled] = useState(() => saved?.enabled ?? true);
  const [volume, setVolume] = useState(() =>
    typeof saved?.volume === 'number' ? saved.volume : 0.45,
  );
  const enabledRef = useRef(enabled);
  const volumeRef = useRef(volume);
  enabledRef.current = enabled;
  volumeRef.current = volume;

  useEffect(() => {
    saveSfxPrefs({ enabled, volume });
  }, [enabled, volume]);

  const play = useCallback((id: SfxId) => {
    if (!enabledRef.current || volumeRef.current <= 0) return;
    if (typeof window === 'undefined' || typeof Audio === 'undefined') return;
    try {
      const audio = new Audio(`/audio/sfx/${id}.mp3`);
      audio.volume = Math.max(0, Math.min(1, volumeRef.current));
      void audio.play().catch(() => {
        // Ignore headless or pre-gesture playback blocks cleanly
      });
    } catch {
      // Ignore Audio instantiation issues in non-browser tests
    }
  }, []);

  return {
    enabled,
    setEnabled,
    volume,
    setVolume,
    play,
  };
}
