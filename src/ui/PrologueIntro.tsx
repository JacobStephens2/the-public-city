import { useEffect, useRef, useState } from 'react';
import type { EraId } from '../sim/types';
import { getEraPresentation } from './eraPresentation';
import { NarrationSpeedSelect, type NarrationSpeedProps } from './NarrationSpeedSelect';
import type { ArchivalMediaItem } from './MediaLightbox';

interface PrologueIntroProps extends NarrationSpeedProps {
  open: boolean;
  musicVolume: number;
  eraId?: EraId;
  onFinish: () => void;
  onReturnToMenu?: () => void;
  onInspectMedia?: (item: ArchivalMediaItem) => void;
}

export function PrologueIntro({
  open,
  narrationSpeed,
  onNarrationSpeedChange,
  musicVolume,
  eraId = 'era1',
  onFinish,
  onReturnToMenu,
  onInspectMedia,
}: PrologueIntroProps) {
  const eraPres = getEraPresentation(eraId);
  const slides = eraPres.prologueSlides;
  const [started, setStarted] = useState(false);
  const [slideIdx, setSlideIdx] = useState(0);
  const [paused, setPaused] = useState(false);
  const [muted, setMuted] = useState(false);
  const [audioBlocked, setAudioBlocked] = useState(false);
  const [finishedNarration, setFinishedNarration] = useState(false);
  const [progress, setProgress] = useState(0);

  const voiceRef = useRef<HTMLAudioElement | null>(null);
  const underscoreRef = useRef<HTMLAudioElement | null>(null);
  const advanceTimerRef = useRef<number | null>(null);
  const pausedFracRef = useRef(0);

  useEffect(() => {
    const voice = voiceRef.current;
    if (!voice) return;
    voice.defaultPlaybackRate = narrationSpeed;
    voice.playbackRate = narrationSpeed;
  }, [open, eraId, narrationSpeed]);

  const slide = slides[slideIdx] ?? slides[0];

  const clearTimer = () => {
    if (advanceTimerRef.current !== null) {
      window.clearTimeout(advanceTimerRef.current);
      advanceTimerRef.current = null;
    }
  };

  const stopAllAudio = () => {
    clearTimer();
    if (voiceRef.current) {
      voiceRef.current.pause();
      voiceRef.current.currentTime = 0;
    }
    if (underscoreRef.current) {
      underscoreRef.current.pause();
      underscoreRef.current.currentTime = 0;
    }
  };

  // Reset state whenever opened fresh
  useEffect(() => {
    if (!open) {
      stopAllAudio();
      return;
    }
    setStarted(false);
    setSlideIdx(0);
    setPaused(false);
    setAudioBlocked(false);
    setFinishedNarration(false);
    setProgress(0);
    pausedFracRef.current = 0;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, eraId]);

  // Reset subtitle progress cleanly when switching slides
  useEffect(() => {
    setProgress(0);
    setAudioBlocked(false);
    pausedFracRef.current = 0;
  }, [slideIdx]);

  const startSlidePlayback = (audioSrc: string, shouldResetTime: boolean) => {
    const voice = voiceRef.current;
    if (!voice) return;
    const targetUrl = new URL(audioSrc, window.location.origin).href;
    if (voice.src !== targetUrl) {
      voice.src = audioSrc;
      voice.currentTime = 0;
    } else if (shouldResetTime) {
      voice.currentTime = 0;
    }
    voice.muted = muted;
    voice.volume = 1;
    void voice
      .play()
      .then(() => setAudioBlocked(false))
      .catch(() => setAudioBlocked(true));
  };

  const handleBegin = () => {
    setStarted(true);
    setPaused(false);
    setFinishedNarration(false);
    startSlidePlayback(slides[0].audioSrc, true);
  };

  // Smoothly synchronize film subtitle cues with voice playback (or fallback timer)
  useEffect(() => {
    if (!open || !started || paused) return;

    let rafId = 0;
    const baseFrac = pausedFracRef.current;
    const startedAt = performance.now();

    const tick = (now: number) => {
      const voice = voiceRef.current;
      let nextFrac: number;
      if (
        voice &&
        Number.isFinite(voice.duration) &&
        voice.duration > 0 &&
        !voice.paused
      ) {
        nextFrac = Math.min(1, voice.currentTime / voice.duration);
      } else {
        const elapsed = now - startedAt;
        nextFrac = Math.min(1, baseFrac + elapsed / slide.fallbackDurationMs);
      }
      pausedFracRef.current = nextFrac;
      setProgress(nextFrac);
      if (nextFrac < 1) {
        rafId = window.requestAnimationFrame(tick);
      }
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [open, started, paused, slideIdx, slide.fallbackDurationMs]);

  // Start on the title plate. Begin retries blocked autoplay without seeking.
  useEffect(() => {
    const music = underscoreRef.current;
    if (!open || !music) return;
    music.volume = muted ? 0 : musicVolume * 0.4;
    if (paused || musicVolume === 0) {
      music.pause();
    } else if (music.paused) {
      void music.play().catch(() => {});
    }
  }, [open, started, paused, muted, musicVolume]);

  // Only narration and slide timing wait for Begin.
  useEffect(() => {
    if (!open || !started) return;

    clearTimer();
    const voice = voiceRef.current;
    if (!voice) return;

    const targetUrl = new URL(slide.audioSrc, window.location.origin).href;
    if (voice.src !== targetUrl) {
      voice.src = slide.audioSrc;
      voice.currentTime = 0;
    }
    voice.muted = muted;
    voice.volume = 1;

    if (paused) {
      voice.pause();
      return;
    }

    const scheduleAdvance = (delayMs: number) => {
      clearTimer();
      advanceTimerRef.current = window.setTimeout(() => {
        if (slideIdx < slides.length - 1) {
          setSlideIdx((i) => Math.min(slides.length - 1, i + 1));
        } else {
          setFinishedNarration(true);
        }
      }, delayMs);
    };

    voice.onended = () => {
      scheduleAdvance(950);
    };

    if (voice.paused) {
      void voice
        .play()
        .then(() => setAudioBlocked(false))
        .catch(() => {
          setAudioBlocked(true);
          // Fallback timer if browser blocks audio playback (e.g. headless or autoplay-restricted)
          scheduleAdvance(slide.fallbackDurationMs);
        });
    }

    return () => {
      clearTimer();
      voice.onended = null;
    };
  }, [open, started, slideIdx, paused, muted, slide.audioSrc, slide.fallbackDurationMs]);

  useEffect(() => {
    return () => stopAllAudio();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (!open) return null;

  const handleClose = () => {
    stopAllAudio();
    onFinish();
  };

  const cues = slide.cues;
  let activeCueIdx = 0;
  for (let i = 0; i < cues.length; i++) {
    if (progress >= cues[i].startFrac) activeCueIdx = i;
  }
  const currentCue = cues[activeCueIdx] ?? cues[0];
  const nextCueStart = cues[activeCueIdx + 1]?.startFrac ?? 1;
  const cueSpan = Math.max(0.08, nextCueStart - currentCue.startFrac);
  const cueProgress = Math.min(
    1,
    Math.max(0, (progress - currentCue.startFrac) / cueSpan),
  );
  const words = currentCue.text.split(' ');

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={eraPres.prologueTitle}
      className="fixed inset-0 z-50 flex flex-col justify-between bg-[#15120f] text-[#f4efe4] select-none overflow-hidden"
    >
      <audio
        ref={voiceRef}
        src={slides[0].audioSrc}
        preload="auto"
      />
      <audio
        ref={underscoreRef}
        src="/audio/colonial-delaware-pastoral.mp3"
        loop
        preload="auto"
      />

      {/* Full-bleed Ken Burns illustration canvas */}
      <div className="absolute inset-0 overflow-hidden">
        <img
          key={slide.id}
          src={slide.imageSrc}
          alt={slide.title}
          className={`h-full w-full object-cover transition-opacity duration-700 ${
            started && !paused ? slide.motionClass : 'scale-105'
          } ${started ? 'opacity-90' : 'opacity-45'}`}
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#0d0a08]/70 via-transparent to-[#0d0a08]/45" />
      </div>

      {/* Top Bar */}
      <div className="film-top-vignette relative z-10 flex items-center justify-between px-6 py-4 pb-8">
        <div className="rounded border border-[#d6c29c]/45 bg-[#120e0b]/82 backdrop-blur-sm px-3 py-1 text-xs font-semibold uppercase tracking-[0.2em] text-[#faf4e8] shadow-sm">
          {started ? slide.eraBadge : `Philadelphia · ${eraPres.yearsLabel}`}
        </div>
        <div className="flex items-center gap-2">
          {onReturnToMenu && (
            <button
              type="button"
              data-testid="prologue-main-menu-btn"
              onClick={() => {
                stopAllAudio();
                onReturnToMenu();
              }}
              className="rounded border border-[#cbb894]/65 bg-[#14100d]/88 px-3 py-1.5 text-xs font-medium text-[#faf6ed] hover:bg-[#2a221a] cursor-pointer"
            >
              ← Main Menu
            </button>
          )}
          {onInspectMedia && (
            <button
              type="button"
              onClick={() => {
                if (started) setPaused(true);
                onInspectMedia({
                  src: slide.imageSrc,
                  alt: slide.title,
                  title: slide.title,
                  subtitle: `${eraPres.prologueTitle} · ${slide.eraBadge}`,
                  caption: slide.subtitle,
                  credit: 'Archival prologue plate · The Public City',
                });
              }}
              className="rounded border border-[#cbb894]/65 bg-[#14100d]/88 px-3 py-1.5 text-xs font-medium text-[#faf6ed] hover:bg-[#2a221a] cursor-pointer"
            >
              Inspect Plate
            </button>
          )}
          <button
            type="button"
            onClick={handleClose}
            className="rounded border border-[#cbb894]/65 bg-[#14100d]/88 px-3 py-1.5 text-xs font-medium text-[#faf6ed] hover:bg-[#2a221a] cursor-pointer"
          >
            Skip to Atlas →
          </button>
        </div>
      </div>

      {/* Title Curtain (before user clicks Begin) */}
      {!started ? (
        <div className="relative z-10 mx-auto max-w-2xl px-6 text-center space-y-5">
          <div className="text-xs uppercase tracking-[0.25em] text-[#cbb894]">
            {eraPres.prologueSubtitle}
          </div>
          <h1
            id="prologue-title"
            className="font-atlas text-4xl md:text-5xl font-bold tracking-tight text-[#faf6ed] drop-shadow"
          >
            {eraPres.prologueTitle}
          </h1>
          <p className="text-sm md:text-base leading-relaxed text-[#e6dcc8]">
            {eraPres.description}
          </p>
          <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
            <button
              type="button"
              autoFocus
              onClick={handleBegin}
              className="rounded-lg bg-[#2c4c3e] px-6 py-3 text-sm font-semibold text-[#faf6ed] shadow-lg hover:bg-[#365f4d] cursor-pointer"
            >
              Begin Narrated Prologue
            </button>
            <button
              type="button"
              onClick={handleClose}
              className="rounded-lg border border-[#8f7e63] bg-[#1f1a15]/75 px-5 py-3 text-sm font-medium text-[#e6dcc8] hover:bg-[#302820] cursor-pointer"
            >
              Enter Atlas Directly
            </button>
            <NarrationSpeedSelect
              narrationSpeed={narrationSpeed}
              onNarrationSpeedChange={onNarrationSpeedChange}
            />
          </div>
        </div>
      ) : (
        <div aria-hidden="true" />
      )}

      {/* Bottom Documentary Lower-Third Title, Film Subtitles & Controls */}
      <div className="film-lower-third relative z-10 px-6 pb-6 pt-28">
        <div className="mx-auto max-w-4xl space-y-4">
          {started && (
            <div className="space-y-3 text-center">
              <div key={slide.id} className="film-title-enter space-y-1.5">
                <h2
                  id="prologue-title"
                  className="film-text-shadow font-atlas text-2xl md:text-3xl font-bold tracking-tight text-[#fffaf0]"
                >
                  {slide.title}
                </h2>
                <div className="mx-auto h-px w-16 bg-[#d6b984]/80" />
              </div>

              <div className="flex justify-center">
                <p
                  key={`${slide.id}-${activeCueIdx}`}
                  aria-live="polite"
                  className="film-cue-enter film-text-shadow inline-block max-w-3xl rounded-md bg-[#0d0a08]/58 px-5 py-2 text-base md:text-xl font-medium leading-relaxed text-[#fffaf0] backdrop-blur-[2px]"
                >
                  {words.map((word, idx) => {
                    const spoken = cueProgress * words.length >= idx;
                    return (
                      <span
                        key={`${idx}-${word}`}
                        className={`transition-opacity duration-200 ${
                          spoken ? 'opacity-100 text-[#fffdf7]' : 'opacity-80 text-[#e8dfd0]'
                        }`}
                      >
                        {word}
                        {idx < words.length - 1 ? ' ' : ''}
                      </span>
                    );
                  })}
                </p>
              </div>

              {/* Subtle cinema cue progress hairline */}
              <div className="mx-auto h-0.5 max-w-xs overflow-hidden rounded-full bg-[#faf4e8]/15">
                <div
                  className="h-full bg-[#d6b984]/85 transition-all duration-150"
                  style={{ width: `${Math.round(progress * 100)}%` }}
                />
              </div>
            </div>
          )}

          {started && (
            <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  disabled={slideIdx === 0}
                  onClick={() => {
                    const nextIdx = Math.max(0, slideIdx - 1);
                    setFinishedNarration(false);
                    setSlideIdx(nextIdx);
                    if (!paused) {
                      startSlidePlayback(slides[nextIdx].audioSrc, true);
                    }
                  }}
                  className="rounded border border-[#cbb894]/65 bg-[#14100d]/88 px-2.5 py-1 text-xs font-medium text-[#faf6ed] hover:bg-[#2a221a] disabled:opacity-50 cursor-pointer"
                >
                  Prev
                </button>
                <button
                  type="button"
                  onClick={() => setPaused((p) => !p)}
                  className="rounded border border-[#cbb894]/65 bg-[#14100d]/88 px-3 py-1 text-xs font-semibold text-[#faf6ed] hover:bg-[#2a221a] cursor-pointer"
                >
                  {paused ? 'Resume' : 'Pause'}
                </button>
                <button
                  type="button"
                  disabled={slideIdx === slides.length - 1}
                  onClick={() => {
                    const nextIdx = Math.min(slides.length - 1, slideIdx + 1);
                    setFinishedNarration(false);
                    setSlideIdx(nextIdx);
                    if (!paused) {
                      startSlidePlayback(slides[nextIdx].audioSrc, true);
                    }
                  }}
                  className="rounded border border-[#cbb894]/65 bg-[#14100d]/88 px-2.5 py-1 text-xs font-medium text-[#faf6ed] hover:bg-[#2a221a] disabled:opacity-50 cursor-pointer"
                >
                  Next
                </button>
                <button
                  type="button"
                  onClick={() => setMuted((m) => !m)}
                  className="rounded border border-[#cbb894]/65 bg-[#14100d]/88 px-2.5 py-1 text-xs font-medium text-[#faf6ed] hover:bg-[#2a221a] cursor-pointer"
                >
                  {muted ? 'Unmute' : 'Mute'}
                </button>
                <NarrationSpeedSelect
                  narrationSpeed={narrationSpeed}
                  onNarrationSpeedChange={onNarrationSpeedChange}
                />
                {audioBlocked && !paused && !muted && (
                  <button
                    type="button"
                    onClick={() => startSlidePlayback(slide.audioSrc, false)}
                    className="rounded border border-[#e2c992] bg-[#7c2716] px-2.5 py-1 text-xs font-semibold text-[#fffaf0] hover:bg-[#96311d] cursor-pointer"
                  >
                    Enable Narration Audio
                  </button>
                )}
              </div>

              {/* Chapter Dots */}
              <div className="flex items-center gap-2" aria-label="Prologue chapters">
                {slides.map((s, idx) => (
                  <button
                    key={s.id}
                    type="button"
                    aria-label={`Plate ${idx + 1}: ${s.title}`}
                    onClick={() => {
                      setFinishedNarration(false);
                      setSlideIdx(idx);
                      if (!paused) {
                        startSlidePlayback(s.audioSrc, true);
                      }
                    }}
                    className={`h-2.5 rounded-full transition-all cursor-pointer ${
                      idx === slideIdx
                        ? 'w-7 bg-[#e2c992]'
                        : 'w-2.5 bg-[#8f7e63]/60 hover:bg-[#cbb894]'
                    }`}
                  />
                ))}
              </div>

              <button
                type="button"
                onClick={handleClose}
                className={`rounded px-4 py-1.5 text-xs font-semibold cursor-pointer ${
                  finishedNarration || slideIdx === slides.length - 1
                    ? 'bg-[#2c4c3e] text-[#faf6ed] hover:bg-[#386350]'
                    : 'border border-[#8f7e63]/70 bg-[#1f1a15]/80 text-[#efe7d6] hover:bg-[#312920]'
                }`}
              >
                Enter Philadelphia Atlas →
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
