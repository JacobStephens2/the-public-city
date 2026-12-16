import { useEffect, useMemo, useRef, useState } from 'react';
import type { GameState } from '../sim/types';
import {
  ERA1_MUSIC_TRACKS,
  type MusicMood,
  type MusicTrack,
} from './musicTracks';
import { loadMusicPrefs, saveMusicPrefs } from './storage';

export interface UseSoundtrackOptions {
  state: GameState;
  suspended?: boolean;
  defaultEnabled?: boolean;
  ducked?: boolean;
}

export interface SoundtrackController {
  enabled: boolean;
  setEnabled: (next: boolean | ((prev: boolean) => boolean)) => void;
  autoMood: boolean;
  setAutoMood: (next: boolean | ((prev: boolean) => boolean)) => void;
  volume: number;
  setVolume: (vol: number) => void;
  trackId: string;
  selectTrack: (id: string) => void;
  activeTrack: MusicTrack;
  tracks: MusicTrack[];
}

function selectMoodForState(state: GameState): MusicMood {
  if (
    state.pendingInflection ||
    state.failure ||
    state.portrait.meanFlourishing < 52
  ) {
    return 'tension';
  }
  const districts = Object.values(state.districts);
  const totalPop = districts.reduce(
    (s, d) => s + d.cohorts.reduce((cs, c) => cs + c.population, 0),
    0,
  );
  const meanAnomie =
    totalPop > 0
      ? districts.reduce(
          (s, d) =>
            s + d.anomie * d.cohorts.reduce((cs, c) => cs + c.population, 0),
          0,
        ) / totalPop
      : 20;

  if (meanAnomie >= 42) return 'tension';
  if (state.eraComplete || state.portrait.meanFlourishing >= 66) {
    return 'flourishing';
  }
  return 'pastoral';
}

export function useSoundtrack({
  state,
  suspended = false,
  defaultEnabled = true,
  ducked = false,
}: UseSoundtrackOptions): SoundtrackController {
  const savedPrefs = useMemo(() => loadMusicPrefs(), []);
  const [enabled, setEnabled] = useState(
    () => savedPrefs?.enabled ?? defaultEnabled,
  );
  const [autoMood, setAutoMood] = useState(
    () => savedPrefs?.autoMood ?? true,
  );
  const [volume, setVolume] = useState(() => savedPrefs?.volume ?? 0.35);
  const [trackId, setTrackId] = useState(
    () => savedPrefs?.trackId ?? ERA1_MUSIC_TRACKS[0].id,
  );

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const fadeTimerRef = useRef<number | null>(null);
  const effectiveVolume = ducked ? volume * 0.3 : volume;
  const volumeRef = useRef(effectiveVolume);
  volumeRef.current = effectiveVolume;

  useEffect(() => {
    saveMusicPrefs({ enabled, autoMood, volume, trackId });
  }, [enabled, autoMood, volume, trackId]);

  const desiredTrackId = autoMood
    ? ERA1_MUSIC_TRACKS.find((t) => t.mood === selectMoodForState(state))?.id ??
      ERA1_MUSIC_TRACKS[0].id
    : trackId;

  const activeTrack =
    ERA1_MUSIC_TRACKS.find((t) => t.id === desiredTrackId) ??
    ERA1_MUSIC_TRACKS[0];

  useEffect(() => {
    if (autoMood && desiredTrackId !== trackId) {
      setTrackId(desiredTrackId);
    }
  }, [autoMood, desiredTrackId, trackId]);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const el = new Audio();
    el.loop = true;
    el.preload = 'none';
    audioRef.current = el;
    return () => {
      if (fadeTimerRef.current) {
        window.clearInterval(fadeTimerRef.current);
        fadeTimerRef.current = null;
      }
      el.pause();
      el.src = '';
      audioRef.current = null;
    };
  }, []);

  // Manage audio playback, smooth fade-in, Prologue suspension, and browser autoplay unlock
  useEffect(() => {
    const el = audioRef.current;
    if (!el) return;

    let gestureCleanup: (() => void) | null = null;
    let cancelled = false;

    const clearFade = () => {
      if (fadeTimerRef.current) {
        window.clearInterval(fadeTimerRef.current);
        fadeTimerRef.current = null;
      }
    };

    if (!enabled || suspended) {
      clearFade();
      el.pause();
      return;
    }

    const fadeIn = () => {
      clearFade();
      el.volume = 0;
      let step = 0;
      const steps = 12;
      fadeTimerRef.current = window.setInterval(() => {
        step += 1;
        el.volume = Math.min(volumeRef.current, (volumeRef.current * step) / steps);
        if (step >= steps) {
          clearFade();
        }
      }, 45);
    };

    const startPlayback = () => {
      if (cancelled) return;
      const resolvedUrl = new URL(activeTrack.src, window.location.origin).href;
      if (el.src !== resolvedUrl) {
        el.src = activeTrack.src;
      }
      el.volume = 0;
      void el
        .play()
        .then(() => {
          if (cancelled) {
            el.pause();
            return;
          }
          fadeIn();
        })
        .catch(() => {
          if (cancelled || gestureCleanup) return;
          const retryOnGesture = () => {
            if (gestureCleanup) {
              gestureCleanup();
              gestureCleanup = null;
            }
            if (!cancelled) {
              startPlayback();
            }
          };
          window.addEventListener('pointerdown', retryOnGesture, { once: true });
          window.addEventListener('keydown', retryOnGesture, { once: true });
          gestureCleanup = () => {
            window.removeEventListener('pointerdown', retryOnGesture);
            window.removeEventListener('keydown', retryOnGesture);
          };
        });
    };

    clearFade();
    const resolvedUrl = new URL(activeTrack.src, window.location.origin).href;
    if (el.src && el.src !== resolvedUrl && !el.paused) {
      const startVol = el.volume;
      let step = 0;
      const steps = 8;
      fadeTimerRef.current = window.setInterval(() => {
        step += 1;
        el.volume = Math.max(0, startVol * (1 - step / steps));
        if (step >= steps) {
          clearFade();
          startPlayback();
        }
      }, 35);
    } else {
      startPlayback();
    }

    return () => {
      cancelled = true;
      clearFade();
      if (gestureCleanup) {
        gestureCleanup();
        gestureCleanup = null;
      }
    };
  }, [enabled, suspended, activeTrack.src]);

  useEffect(() => {
    if (audioRef.current && enabled && !suspended && !fadeTimerRef.current) {
      audioRef.current.volume = effectiveVolume;
    }
  }, [effectiveVolume, enabled, suspended]);

  const selectTrack = (id: string) => {
    setAutoMood(false);
    setTrackId(id);
  };

  return {
    enabled,
    setEnabled,
    autoMood,
    setAutoMood,
    volume,
    setVolume,
    trackId,
    selectTrack,
    activeTrack,
    tracks: ERA1_MUSIC_TRACKS,
  };
}
