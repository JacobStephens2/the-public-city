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
  titleMenuOpen?: boolean;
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
  menuTheme: string | null;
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
  titleMenuOpen = false,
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

  const resumeTimeRef = useRef<number | null>(
    savedPrefs &&
      typeof savedPrefs.currentTime === 'number' &&
      savedPrefs.currentTime > 0 &&
      savedPrefs.trackId === (savedPrefs.trackId ?? ERA1_MUSIC_TRACKS[0].id)
      ? savedPrefs.currentTime
      : null,
  );
  const lastSavedTimeRef = useRef(0);
  const effectiveVolume = ducked ? volume * 0.3 : volume;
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

  // Keep the title theme's playback position separate from the saved game.
  useLoop(
    '/audio/bells-over-the-delaware.mp3',
    enabled && titleMenuOpen && !suspended,
    volume,
  );
  const audioRef = useLoop(
    activeTrack.src,
    enabled && !titleMenuOpen && !suspended,
    effectiveVolume,
    resumeTimeRef,
  );

  useEffect(() => {
    saveMusicPrefs({
      enabled,
      autoMood,
      volume,
      trackId,
      currentTime: resumeTimeRef.current ?? audioRef.current?.currentTime ?? 0,
    });
  }, [enabled, autoMood, volume, trackId]);

  // Keep unmount/timeupdate persistence synced with latest prefs
  const latestPrefsRef = useRef({ enabled, autoMood, volume, trackId });
  latestPrefsRef.current = { enabled, autoMood, volume, trackId };
  useEffect(() => {
    const el = audioRef.current;
    if (!el) return;
    const flush = (force: boolean) => {
      const now = Date.now();
      if (!force && now - lastSavedTimeRef.current < 1200) return;
      lastSavedTimeRef.current = now;
      const p = latestPrefsRef.current;
      saveMusicPrefs({
        ...p,
        currentTime: resumeTimeRef.current ?? el.currentTime,
      });
    };
    const onTime = () => flush(false);
    const onPause = () => flush(true);
    const onUnload = () => flush(true);
    el.addEventListener('timeupdate', onTime);
    el.addEventListener('pause', onPause);
    window.addEventListener('pagehide', onUnload);
    window.addEventListener('beforeunload', onUnload);
    return () => {
      flush(true);
      el.removeEventListener('timeupdate', onTime);
      el.removeEventListener('pause', onPause);
      window.removeEventListener('pagehide', onUnload);
      window.removeEventListener('beforeunload', onUnload);
    };
  }, []);

  const selectTrack = (id: string) => {
    resumeTimeRef.current = null;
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
    menuTheme: titleMenuOpen ? 'Bells Over the Delaware' : null,
    tracks: ERA1_MUSIC_TRACKS,
  };
}

function useLoop(
  src: string,
  playing: boolean,
  effectiveVolume: number,
  resumeTimeRef?: { current: number | null },
) {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const fadeTimerRef = useRef<number | null>(null);
  const volumeRef = useRef(effectiveVolume);
  volumeRef.current = effectiveVolume;

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const el = new Audio();
    el.loop = true;
    el.preload = 'metadata';
    audioRef.current = el;
    return () => {
      if (fadeTimerRef.current) {
        window.clearInterval(fadeTimerRef.current);
        fadeTimerRef.current = null;
      }
      el.pause();
      el.removeAttribute('src');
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

    if (!playing) {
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
      const resolvedUrl = new URL(src, window.location.origin).href;
      if (el.src !== resolvedUrl) {
        el.src = src;
      }

      const applySavedResumePosition = () => {
        if (!resumeTimeRef) return;
        const target = resumeTimeRef.current;
        if (target === null || target <= 0) return;
        const seekNow = () => {
          resumeTimeRef.current = null;
          if (Number.isFinite(el.duration) && el.duration > 1) {
            el.currentTime = Math.min(target, Math.max(0, el.duration - 0.5));
          } else {
            el.currentTime = target;
          }
        };
        if (el.readyState >= 1) {
          seekNow();
        } else {
          el.addEventListener('loadedmetadata', seekNow, { once: true });
        }
      };

      applySavedResumePosition();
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
    const resolvedUrl = new URL(src, window.location.origin).href;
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
  }, [playing, src]);

  useEffect(() => {
    if (audioRef.current && playing && !fadeTimerRef.current) {
      audioRef.current.volume = effectiveVolume;
    }
  }, [effectiveVolume, playing]);

  return audioRef;
}
