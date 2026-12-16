import { useEffect, useRef, useState } from 'react';
import type { GameState } from '../sim/types';
import { ERA1_MUSIC_TRACKS, type MusicMood } from './musicTracks';

interface MusicPlayerProps {
  state: GameState;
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

export function MusicPlayer({ state }: MusicPlayerProps) {
  const [playing, setPlaying] = useState(false);
  const [autoMood, setAutoMood] = useState(true);
  const [volume, setVolume] = useState(0.35);
  const [trackId, setTrackId] = useState(ERA1_MUSIC_TRACKS[0].id);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const fadeTimerRef = useRef<number | null>(null);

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

  // Manage audio playback and smooth volume crossfade on track change
  useEffect(() => {
    const el = audioRef.current;
    if (!el) return;

    if (!playing) {
      el.pause();
      return;
    }

    if (fadeTimerRef.current) {
      window.clearInterval(fadeTimerRef.current);
      fadeTimerRef.current = null;
    }

    const resolvedUrl = new URL(activeTrack.src, window.location.origin).href;
    const switchTrack = () => {
      if (el.src !== resolvedUrl) {
        el.src = activeTrack.src;
      }
      el.volume = 0;
      void el
        .play()
        .then(() => {
          let step = 0;
          const steps = 12;
          fadeTimerRef.current = window.setInterval(() => {
            step += 1;
            el.volume = Math.min(volume, (volume * step) / steps);
            if (step >= steps && fadeTimerRef.current) {
              window.clearInterval(fadeTimerRef.current);
              fadeTimerRef.current = null;
            }
          }, 45);
        })
        .catch(() => {
          setPlaying(false);
        });
    };

    if (el.src && el.src !== resolvedUrl && !el.paused) {
      const startVol = el.volume;
      let step = 0;
      const steps = 8;
      fadeTimerRef.current = window.setInterval(() => {
        step += 1;
        el.volume = Math.max(0, startVol * (1 - step / steps));
        if (step >= steps) {
          if (fadeTimerRef.current) window.clearInterval(fadeTimerRef.current);
          switchTrack();
        }
      }, 35);
    } else {
      switchTrack();
    }

    return () => {
      if (fadeTimerRef.current) {
        window.clearInterval(fadeTimerRef.current);
        fadeTimerRef.current = null;
      }
    };
  }, [playing, activeTrack.src, volume]);

  useEffect(() => {
    if (audioRef.current && playing && !fadeTimerRef.current) {
      audioRef.current.volume = volume;
    }
  }, [volume, playing]);

  return (
    <div
      aria-label="Chamber Soundtrack Player"
      className="flex items-center gap-1.5 rounded border border-[#cfc3ab] bg-[#f4efe4] px-2 py-1 text-xs"
    >
      <audio ref={audioRef} loop preload="none" />
      <button
        type="button"
        onClick={() => setPlaying((p) => !p)}
        aria-label={playing ? 'Pause music' : 'Play music'}
        className={`rounded px-2 py-0.5 text-[11px] font-semibold cursor-pointer ${
          playing
            ? 'bg-[#2c4c3e] text-[#faf6ed]'
            : 'bg-[#e6dcc8] text-[#1f1c18] hover:bg-[#d9ccb3]'
        }`}
      >
        {playing ? 'Pause Music' : 'Play Music'}
      </button>

      <select
        id="music-track-select"
        name="musicTrack"
        aria-label="Select soundtrack theme"
        value={activeTrack.id}
        onChange={(e) => {
          setAutoMood(false);
          setTrackId(e.target.value);
        }}
        className="max-w-[205px] rounded border border-[#cfc3ab] bg-[#faf6ed] px-1.5 py-0.5 text-[11px] text-[#1f1c18]"
      >
        {ERA1_MUSIC_TRACKS.map((t) => (
          <option key={t.id} value={t.id}>
            {t.title}
          </option>
        ))}
      </select>

      <button
        type="button"
        aria-pressed={autoMood}
        onClick={() => setAutoMood((v) => !v)}
        title="Automatically adapt music mood to city Anomie, Flourishing, and Inflection Points"
        className={`rounded border px-1.5 py-0.5 text-[10px] font-medium cursor-pointer ${
          autoMood
            ? 'border-[#2c4c3e] bg-[#e5efe8] text-[#1f3b2e]'
            : 'border-[#cfc3ab] bg-[#faf6ed] text-[#585046]'
        }`}
      >
        Auto
      </button>

      <input
        id="music-volume"
        name="musicVolume"
        type="range"
        min={0}
        max={1}
        step={0.05}
        value={volume}
        aria-label="Music volume"
        onChange={(e) => setVolume(Number(e.target.value))}
        className="w-14 accent-[#2c4c3e] cursor-pointer"
      />
    </div>
  );
}
