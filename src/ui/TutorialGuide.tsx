import { useEffect, useMemo, useRef, useState } from 'react';
import {
  fetchGuideSpeech,
  sendGuideChat,
  type GuideChatMessage,
} from '../llm/client';
import type {
  District,
  DistrictId,
  GameState,
  SociologicalLens,
} from '../sim/types';
import { logGameEvent } from '../telemetry/client';
import type { ActionReceipt } from './actionFeedback';
import { getEraPresentation } from './eraPresentation';
import type { ArchivalMediaItem } from './MediaLightbox';
import type { TurnBriefing } from './turnBriefing';
import {
  loadTutorialProgress,
  saveTutorialProgress,
} from './storage';
import { useVoiceInput } from './useVoiceInput';
import { NarrationSpeedSelect, type NarrationSpeedProps } from './NarrationSpeedSelect';
import { VoiceMicButton } from './VoiceMicButton';

export type TutorialHighlightTarget =
  | 'kensington'
  | 'lens-bar'
  | 'charter-btn'
  | 'advance-btn'
  | null;

interface TutorialGuideProps extends NarrationSpeedProps {
  open: boolean;
  suspended?: boolean;
  llmReady?: boolean;
  onOpen?: () => void;
  onClose: () => void;
  state: GameState;
  selectedDistrict: District;
  selectedDistrictId: DistrictId;
  activeLens: SociologicalLens;
  recentAction?: ActionReceipt | null;
  latestTurnBriefing?: TurnBriefing | null;
  llmAvailable: boolean;
  onOpenSource: (sourceId: string) => void;
  onHighlightChange: (target: TutorialHighlightTarget) => void;
  onInspectMedia?: (item: ArchivalMediaItem) => void;
  onSpeakingChange?: (speaking: boolean) => void;
  onTourActiveChange?: (active: boolean) => void;
}

function dedupeConsecutiveHolmeMessages(
  messages: GuideChatMessage[],
): GuideChatMessage[] {
  const out: GuideChatMessage[] = [];
  for (const msg of messages) {
    const prev = out[out.length - 1];
    if (
      prev &&
      prev.role === 'holme' &&
      msg.role === 'holme' &&
      prev.text === msg.text
    ) {
      continue;
    }
    out.push(msg);
  }
  return out;
}

export function TutorialGuide({
  open,
  narrationSpeed,
  onNarrationSpeedChange,
  suspended = false,
  llmReady = true,
  onOpen,
  onClose,
  state,
  selectedDistrict,
  selectedDistrictId,
  activeLens,
  recentAction = null,
  latestTurnBriefing = null,
  llmAvailable,
  onOpenSource,
  onHighlightChange,
  onInspectMedia,
  onSpeakingChange,
  onTourActiveChange,
}: TutorialGuideProps) {
  const eraId = state.eraId ?? 'era1';
  const eraPres = getEraPresentation(eraId);
  const guide = eraPres.guide;
  const tourSteps = guide.tourSteps;
  const quizOptions = guide.quizOptions;
  const sym = state.currencySymbol ?? '£';

  const savedTutorial = useMemo(() => loadTutorialProgress(eraId), [eraId]);
  const [tab, setTab] = useState<'tour' | 'chat'>(
    () => savedTutorial?.tab ?? 'tour',
  );
  useEffect(() => {
    onTourActiveChange?.(open && tab === 'tour');
  }, [open, tab, onTourActiveChange]);
  const [stepIdx, setStepIdx] = useState(() => savedTutorial?.stepIdx ?? 0);
  const [completedSteps, setCompletedSteps] = useState<number[]>(
    () => savedTutorial?.completedSteps ?? [],
  );
  const [quizAnswer, setQuizAnswer] = useState<string | null>(
    () => savedTutorial?.quizAnswer ?? null,
  );

  const [autoVoice, setAutoVoice] = useState(
    () => savedTutorial?.autoVoice ?? false,
  );
  const [voiceState, setVoiceState] = useState<'idle' | 'playing' | 'paused'>('idle');
  const speaking = voiceState === 'playing';
  const [dockDismissed, setDockDismissed] = useState(
    () => savedTutorial?.dockDismissed ?? false,
  );
  const asideRef = useRef<HTMLElement | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const narrationSpeedRef = useRef(narrationSpeed);
  useEffect(() => {
    narrationSpeedRef.current = narrationSpeed;
    if (audioRef.current) audioRef.current.playbackRate = narrationSpeed;
  }, [narrationSpeed]);
  const speechCacheRef = useRef<Map<string, string>>(new Map());
  const speakTokenRef = useRef(0);
  const gestureCleanupRef = useRef<(() => void) | null>(null);
  const synthTimeoutRef = useRef<number | null>(null);
  const lastNarratedStepRef = useRef<number | null>(
    savedTutorial &&
      (savedTutorial.stepIdx > 0 || savedTutorial.completedSteps.length > 0)
      ? savedTutorial.stepIdx
      : null,
  );

  const initialChatHistory = useMemo<GuideChatMessage[]>(
    () =>
      savedTutorial && savedTutorial.chatHistory.length > 0
        ? dedupeConsecutiveHolmeMessages(savedTutorial.chatHistory)
        : [
            {
              role: 'holme',
              text:
                eraId === 'era1'
                  ? 'Well met, Friend Steward. I am Thomas Holme, Surveyor-General of Penn’s 1682 draught of Philadelphia. Ask me what any reckoning signifies, why a ward grows strained, or what course may best serve the public good.'
                  : `${guide.tourSteps[0]?.text ?? ''} Ask me what any reckoning signifies, why a ward grows strained, or what policy levers best serve ${eraPres.yearsLabel} Philadelphia.`,
              source: 'sim',
            },
          ],
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [],
  );
  const [chatHistory, setChatHistory] =
    useState<GuideChatMessage[]>(initialChatHistory);
  const [chatInput, setChatInput] = useState('');
  const [chatBusy, setChatBusy] = useState(false);
  const chatEndRef = useRef<HTMLDivElement>(null);
  const lastReactedActionIdRef = useRef<number>(0);
  const lastBriefedTurnRef = useRef<number>(
    latestTurnBriefing &&
      initialChatHistory.some(
        (m) => m.role === 'holme' && m.text === latestTurnBriefing.guideIntro,
      )
      ? latestTurnBriefing.turn
      : 0,
  );

  useEffect(() => {
    if (!recentAction || recentAction.id === lastReactedActionIdRef.current) {
      return;
    }
    lastReactedActionIdRef.current = recentAction.id;
    setChatHistory((prev) => [
      ...prev,
      { role: 'holme', text: recentAction.holmeReaction, source: 'sim' },
    ]);
    if (open && !suspended && tab === 'chat' && autoVoice && llmReady) {
      void speakText(recentAction.holmeReaction, undefined, 'auto');
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [recentAction]);

  useEffect(() => {
    if (!latestTurnBriefing) {
      lastBriefedTurnRef.current = 0;
      return;
    }
    if (latestTurnBriefing.turn <= lastBriefedTurnRef.current) {
      return;
    }
    lastBriefedTurnRef.current = latestTurnBriefing.turn;
    setChatHistory((prev) => {
      if (
        prev.some(
          (m) => m.role === 'holme' && m.text === latestTurnBriefing.guideIntro,
        )
      ) {
        return prev;
      }
      return [
        ...prev,
        { role: 'holme', text: latestTurnBriefing.guideIntro, source: 'sim' },
      ];
    });
  }, [latestTurnBriefing]);

  useEffect(() => {
    saveTutorialProgress(
      {
        tab,
        stepIdx,
        completedSteps,
        quizAnswer,
        autoVoice,
        dockDismissed,
        chatHistory,
      },
      eraId,
    );
  }, [
    eraId,
    tab,
    stepIdx,
    completedSteps,
    quizAnswer,
    autoVoice,
    dockDismissed,
    chatHistory,
  ]);

  const currentStep = tourSteps[stepIdx] ?? tourSteps[0];

  useEffect(() => {
    if (open && tab === 'chat') {
      chatEndRef.current?.scrollIntoView({ block: 'nearest' });
    }
  }, [open, tab, chatHistory.length, chatBusy]);

  // Auto-detect real gameplay milestones to advance the tour naturally
  useEffect(() => {
    if (!open) return;
    if (stepIdx === 0 && selectedDistrictId === 'kensington') {
      setCompletedSteps((prev) => (prev.includes(0) ? prev : [...prev, 0]));
      setStepIdx(1);
    } else if (stepIdx === 1 && activeLens !== 'flourishing') {
      setCompletedSteps((prev) => (prev.includes(1) ? prev : [...prev, 1]));
      setStepIdx(2);
    } else if (stepIdx === 2 && state.actionsTakenThisTurn > 0) {
      setCompletedSteps((prev) => (prev.includes(2) ? prev : [...prev, 2]));
      setStepIdx(3);
    } else if (stepIdx === 3 && state.turn >= 1) {
      setCompletedSteps((prev) => (prev.includes(3) ? prev : [...prev, 3]));
      setStepIdx(4);
    }
  }, [
    open,
    stepIdx,
    selectedDistrictId,
    activeLens,
    state.actionsTakenThisTurn,
    state.turn,
  ]);

  // Notify App which UI element to highlight
  useEffect(() => {
    if (!open || tab !== 'tour') {
      onHighlightChange(null);
      return;
    }
    onHighlightChange(currentStep.target);
    return () => onHighlightChange(null);
  }, [open, tab, currentStep.target, onHighlightChange]);

  const stopSpeech = () => {
    speakTokenRef.current += 1;
    if (gestureCleanupRef.current) {
      gestureCleanupRef.current();
      gestureCleanupRef.current = null;
    }
    if (synthTimeoutRef.current !== null) {
      window.clearTimeout(synthTimeoutRef.current);
      synthTimeoutRef.current = null;
    }
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current = null;
    }
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    setVoiceState('idle');
  };

  const pauseSpeech = () => {
    if (audioRef.current && !audioRef.current.paused) {
      audioRef.current.pause();
      setVoiceState('paused');
      return;
    }
    if (
      typeof window !== 'undefined' &&
      'speechSynthesis' in window &&
      window.speechSynthesis.speaking
    ) {
      window.speechSynthesis.pause();
      setVoiceState('paused');
      return;
    }
    setVoiceState('idle');
  };

  const resumeSpeech = () => {
    if (audioRef.current) {
      setVoiceState('playing');
      void audioRef.current.play().catch(() => setVoiceState('idle'));
      return;
    }
    if (
      typeof window !== 'undefined' &&
      'speechSynthesis' in window &&
      window.speechSynthesis.paused
    ) {
      window.speechSynthesis.resume();
      setVoiceState('playing');
      return;
    }
    void replayCurrentSpeech();
  };

  const replayCurrentSpeech = () => {
    if (tab === 'tour') {
      return speakText(currentStep.text, currentStep.audioSrc);
    }
    return speakText(chatHistory[chatHistory.length - 1]?.text ?? '');
  };

  useEffect(() => {
    onSpeakingChange?.(speaking);
  }, [speaking, onSpeakingChange]);

  const voiceInput = useVoiceInput({
    onTranscript: (text) => setChatInput(text),
    onStartListening: () => stopSpeech(),
  });

  useEffect(() => {
    return () => {
      onSpeakingChange?.(false);
      stopSpeech();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const speakText = async (
    text: string,
    staticAudioSrc?: string,
    playback: 'manual' | 'auto' = 'manual',
  ) => {
    stopSpeech();
    const clean = text.trim();
    if (!clean) return;
    const token = speakTokenRef.current;
    setVoiceState('playing');

    const playAudioUrl = (url: string, onLoadError?: () => void) => {
      if (token !== speakTokenRef.current) return;
      const el = new Audio(url);
      el.playbackRate = narrationSpeedRef.current;
      audioRef.current = el;
      el.onended = () => {
        if (token === speakTokenRef.current) {
          audioRef.current = null;
          setVoiceState('idle');
        }
      };
      el.onerror = () => {
        if (token !== speakTokenRef.current) return;
        if (onLoadError) {
          onLoadError();
          return;
        }
        audioRef.current = null;
        setVoiceState('idle');
      };
      void el.play().catch(() => {
        if (token !== speakTokenRef.current) return;
        audioRef.current = null;
        setVoiceState('idle');
        const retryOnGesture = () => {
          gestureCleanupRef.current?.();
          gestureCleanupRef.current = null;
          if (token === speakTokenRef.current) {
            void speakText(clean, staticAudioSrc, playback);
          }
        };
        window.addEventListener('click', retryOnGesture, { once: true });
        window.addEventListener('keydown', retryOnGesture, { once: true });
        gestureCleanupRef.current = () => {
          window.removeEventListener('click', retryOnGesture);
          window.removeEventListener('keydown', retryOnGesture);
        };
      });
    };

    try {
      if (staticAudioSrc) {
        playAudioUrl(staticAudioSrc, () => {
          // Prerecorded clip unavailable: fall back without failing
          void speakText(clean, undefined, playback);
        });
        return;
      }

      let url = speechCacheRef.current.get(clean);
      if (!url && llmAvailable) {
        const audio = await fetchGuideSpeech(clean, eraId, guide.ttsVoice);
        if (token !== speakTokenRef.current) return;
        if (audio) {
          const binary = atob(audio.audioBase64);
          const bytes = new Uint8Array(binary.length);
          for (let i = 0; i < binary.length; i++) {
            bytes[i] = binary.charCodeAt(i);
          }
          const blob = new Blob([bytes], { type: audio.mimeType });
          url = URL.createObjectURL(blob);
          speechCacheRef.current.set(clean, url);
        }
      }

      if (token !== speakTokenRef.current) return;

      if (url) {
        playAudioUrl(url);
        return;
      }

      // OS speech can play outside a muted browser. Require an explicit listen action.
      if (playback === 'manual' && 'speechSynthesis' in window) {
        const utter = new SpeechSynthesisUtterance(clean);
        const speed = narrationSpeedRef.current;
        utter.rate = 0.96 * speed;
        utter.onend = () => {
          if (synthTimeoutRef.current !== null) {
            window.clearTimeout(synthTimeoutRef.current);
            synthTimeoutRef.current = null;
          }
          if (token === speakTokenRef.current) setVoiceState('idle');
        };
        utter.onerror = () => {
          if (synthTimeoutRef.current !== null) {
            window.clearTimeout(synthTimeoutRef.current);
            synthTimeoutRef.current = null;
          }
          if (token === speakTokenRef.current) setVoiceState('idle');
        };
        window.speechSynthesis.speak(utter);
        synthTimeoutRef.current = window.setTimeout(() => {
          if (token === speakTokenRef.current) setVoiceState('idle');
        }, Math.max(4000, (clean.length * 65) / speed));
        return;
      }
      setVoiceState('idle');
    } catch {
      if (token === speakTokenRef.current) setVoiceState('idle');
    }
  };

  useEffect(() => {
    if (suspended || !open) {
      stopSpeech();
      return;
    }
    if (lastNarratedStepRef.current === stepIdx) {
      return;
    }
    if (tab === 'tour' && autoVoice && llmReady) {
      // Closing a dialog should not replay the same lesson from the beginning.
      lastNarratedStepRef.current = stepIdx;
      void speakText(currentStep.text, currentStep.audioSrc, 'auto');
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [stepIdx, autoVoice, open, suspended, llmReady]);

  const handleSendChat = async (textToSend?: string) => {
    const trimmed = (textToSend ?? chatInput).trim();
    if (!trimmed || chatBusy) return;
    voiceInput.stop();

    const nextHistory: GuideChatMessage[] = [
      ...chatHistory,
      { role: 'user', text: trimmed },
    ];
    setChatHistory(nextHistory);
    if (!textToSend) setChatInput('');
    setChatBusy(true);

    const token = speakTokenRef.current;
    const res = await sendGuideChat(
      trimmed,
      nextHistory,
      state,
      selectedDistrict,
      activeLens,
      currentStep.title,
    );
    logGameEvent({
      type: 'guide_chat',
      year: state.year,
      turn: state.turn,
      districtId: selectedDistrictId,
      lens: activeLens,
      prompt: trimmed,
      reply: res.reply,
      note: res.source,
    });
    setChatHistory((prev) => [
      ...prev,
      { role: 'holme', text: res.reply, source: res.source },
    ]);
    setChatBusy(false);

    if (autoVoice && token === speakTokenRef.current) {
      void speakText(res.reply, undefined, 'auto');
    }
  };

  if (!open) {
    return (
      <div
        role="region"
        aria-label={`Restore ${guide.name} Guide`}
        className="w-full lg:w-12 lg:h-full shrink-0 flex lg:flex-col items-center justify-between gap-2 atlas-card rounded-lg p-1.5"
      >
        {onOpen ? (
          <button
            type="button"
            onClick={() => {
              setTab('tour');
              onOpen();
            }}
            aria-label={`Open tutorial with ${guide.name}`}
            title={`Resume the tutorial with ${guide.name}`}
            className="flex lg:flex-col items-center gap-2 w-full rounded-md py-1.5 hover:bg-[#efe7d6] cursor-pointer"
          >
            <img
              src={guide.portraitSrc}
              alt=""
              aria-hidden="true"
              className="h-8 w-8 rounded-full border border-[#7b6748] object-cover object-top shrink-0"
            />
            <span className="font-atlas text-[10px] font-bold uppercase tracking-wider text-[#26473a] lg:[writing-mode:vertical-rl] lg:rotate-180">
              Tutorial →
            </span>
          </button>
        ) : (
          <div className="flex items-center gap-2 min-w-0">
            <img
              src={guide.portraitSrc}
              alt=""
              aria-hidden="true"
              className="h-7 w-7 rounded-full border border-[#7b6748] object-cover object-top shrink-0"
            />
          </div>
        )}
      </div>
    );
  }

  const selectedQuiz = quizOptions.find((q) => q.id === quizAnswer);
  const spotlightActive = stepIdx === 0 || speaking;
  const showBottomDock = !suspended && !dockDismissed && (stepIdx === 0 || speaking);
  const spokenSummary =
    tab === 'chat'
      ? [...chatHistory].reverse().find((m) => m.role === 'holme')?.text ??
        currentStep.text
      : currentStep.text;

  return (
    <>
      <aside
        ref={asideRef}
        aria-label={`${guide.name} Guided Tutorial`}
        className={`h-full flex flex-col min-h-0 rounded-xl border-2 bg-[var(--paper-card)] text-[var(--ink-primary)] transition-shadow duration-300 ${
          spotlightActive
            ? 'holme-spotlight'
            : 'border-[#7b6748] shadow-sm'
        }`}
      >
        {/* Portrait Header */}
        <div className="relative flex items-center gap-2.5 border-b border-[var(--paper-rule)] bg-[var(--paper-inset)] px-3 py-2 rounded-t-[10px]">
          <button
            type="button"
            onClick={() =>
              onInspectMedia?.({
                src: guide.portraitSrc,
                alt: guide.portraitAlt,
                title: `${guide.name} (${guide.dates})`,
                subtitle: `${guide.role} · ${eraPres.yearsLabel}`,
                caption: guide.quote,
                credit: 'Archival studio portrait · The Public City',
              })
            }
            aria-label={`Inspect ${guide.name} portrait in full detail`}
            title={`Click to enlarge ${guide.name}'s portrait`}
            className="group relative shrink-0 rounded-full focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--philly-accent)] cursor-pointer"
          >
            <img
              src={guide.portraitSrc}
              alt={guide.portraitAlt}
              className={`h-11 w-11 rounded-full object-cover object-top border-2 bg-[var(--paper-bg)] transition-transform duration-200 group-hover:scale-105 ${
                speaking ? 'border-[var(--philly-brick)]' : 'border-[var(--philly-brass)]'
              }`}
            />
          </button>
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-1.5 pr-9">
              <span className="font-atlas text-sm font-bold leading-tight text-[#1f1c18]">
                {guide.name}
              </span>
              {spotlightActive && (
                <span className="inline-flex items-center gap-1 rounded-full bg-[var(--philly-brick)] px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-white">
                  {speaking ? (
                    <>
                      <span className="inline-flex items-end gap-0.5 h-2.5" aria-hidden="true">
                        <span className="voice-eq-bar-1 w-0.5 h-2.5 bg-white rounded-full" />
                        <span className="voice-eq-bar-2 w-0.5 h-2.5 bg-white rounded-full" />
                        <span className="voice-eq-bar-3 w-0.5 h-2.5 bg-white rounded-full" />
                      </span>
                      Speaking
                    </>
                  ) : (
                    'Start Here'
                  )}
                </span>
              )}
            </div>
            <div className="pr-9 text-[11px] text-[#585046]">
              {guide.role} · {eraPres.startYear} Field Guide
            </div>
            <div className="-mr-2 mt-1 flex flex-wrap items-center gap-[3px]">
              {voiceState === 'idle' ? (
                <button
                  type="button"
                  onClick={() => void replayCurrentSpeech()}
                  aria-label="Speak Aloud"
                  className="rounded border border-[#8f7e63] bg-[#faf6ed] px-1 py-0.5 text-[10px] font-semibold hover:bg-[#e6dcc8] cursor-pointer"
                >
                  Speak
                </button>
              ) : (
                <>
                  <button
                    type="button"
                    onClick={voiceState === 'playing' ? pauseSpeech : resumeSpeech}
                    aria-label={voiceState === 'playing' ? 'Pause Voice' : 'Resume Voice'}
                    className={`rounded border px-1 py-0.5 text-[10px] font-semibold cursor-pointer ${
                      voiceState === 'paused'
                        ? 'border-[#2c4c3e] bg-[#2c4c3e] text-[#faf6ed] hover:bg-[#223c31]'
                        : 'border-[#8f7e63] bg-[#faf6ed] text-[#1f1c18] hover:bg-[#e6dcc8]'
                    }`}
                  >
                    {voiceState === 'playing' ? 'Pause' : 'Resume'}
                  </button>
                  <button
                    type="button"
                    onClick={() => void replayCurrentSpeech()}
                    aria-label="Restart"
                    title="Restart voice narration from the beginning"
                    className="rounded border border-[#cfc3ab] bg-[#faf6ed] px-1 py-0.5 text-[10px] font-medium text-[#585046] hover:bg-[#e6dcc8] hover:text-[#1f1c18] cursor-pointer"
                  >
                    <span aria-hidden="true">↻</span>
                  </button>
                </>
              )}
              <button
                type="button"
                aria-pressed={autoVoice}
                aria-label={`Auto-Voice: ${autoVoice ? 'On' : 'Off'}`}
                onClick={() => {
                  if (autoVoice) stopSpeech();
                  else lastNarratedStepRef.current = null;
                  setAutoVoice(!autoVoice);
                }}
                className={`rounded border px-1 py-0.5 text-[10px] font-medium cursor-pointer ${
                  autoVoice
                    ? 'border-[#2c4c3e] bg-[#e5efe8] text-[#1f3b2e]'
                    : 'border-[#cfc3ab] bg-[#faf6ed] text-[#585046]'
                }`}
              >
                Auto {autoVoice ? 'On' : 'Off'}
              </button>
              <NarrationSpeedSelect
                compact
                narrationSpeed={narrationSpeed}
                onNarrationSpeedChange={onNarrationSpeedChange}
              />
            </div>
          </div>

        <div className="absolute right-3 top-2">
          <button
            type="button"
            onClick={() => {
              stopSpeech();
              onClose();
            }}
            aria-label="Minimize guide"
            title="Slide drawer shut to widen map"
            className="rounded border border-[#cfc3ab] bg-[#faf6ed] px-2 py-0.5 text-[11px] font-semibold text-[#585046] hover:bg-[#e5dcc9] cursor-pointer"
          >
            ←
          </button>
        </div>
      </div>

      {/* Mode Tabs */}
      <div className="shrink-0 flex border-b border-[#e2d7c1] bg-[#f4efe4] text-xs font-medium">
        <button
          type="button"
          onClick={() => setTab('tour')}
          className={`flex-1 py-1 cursor-pointer ${
            tab === 'tour'
              ? 'border-b-2 border-[#2c4c3e] bg-[#faf6ed] font-semibold text-[#1f1c18]'
              : 'text-[#585046] hover:text-[#1f1c18]'
          }`}
        >
          Guided Tour ({Math.min(stepIdx + 1, tourSteps.length)}/{tourSteps.length})
        </button>
        <button
          type="button"
          onClick={() => setTab('chat')}
          className={`flex-1 py-1 cursor-pointer ${
            tab === 'chat'
              ? 'border-b-2 border-[#2c4c3e] bg-[#faf6ed] font-semibold text-[#1f1c18]'
              : 'text-[#585046] hover:text-[#1f1c18]'
          }`}
        >
          Consult {guide.shortName}
        </button>
      </div>

      {/* Guided Tour Tab */}
      {tab === 'tour' && (
        <div className="p-2.5 space-y-1.5 text-xs flex-1 min-h-0 overflow-y-auto cockpit-scroll">
          {recentAction && (
            <div
              key={`holme-note-${recentAction.id}`}
              className="animate-metric-flash rounded border border-[#9cb9a8] bg-[#e6f1ea] px-2 py-1 text-[11px] leading-snug text-[#1a3428]"
            >
              <strong className="font-semibold">{guide.name} notes:</strong>{' '}
              {recentAction.holmeReaction}
            </div>
          )}

          {/* Progress dots */}
          <div className="flex items-center gap-1.5">
            {tourSteps.map((s, idx) => {
              const done = completedSteps.includes(idx);
              const active = idx === stepIdx;
              return (
                <button
                  key={s.id}
                  type="button"
                  aria-label={`Step ${idx + 1}: ${s.title}`}
                  onClick={() => setStepIdx(idx)}
                  className={`h-2 flex-1 rounded-full cursor-pointer ${
                    done
                      ? 'bg-[#2c4c3e]'
                      : active
                        ? 'bg-[#8f7e63]'
                        : 'bg-[#dfd5c1]'
                  }`}
                />
              );
            })}
          </div>

          <h2 className="font-atlas text-sm font-bold text-[#1f1c18]">
            {currentStep.title}
          </h2>
          <p className="leading-relaxed text-[#3a332b]">{currentStep.text}</p>

          {stepIdx === 3 && (
            <div className="rounded border border-[#dcd1ba] bg-[#f4efe4] px-2.5 py-1.5 text-[11px] text-[#3a332b] space-y-1">
              <div className="font-semibold text-[#1f1c18]">
                What happens each 2-year Turn:
              </div>
              <ul className="list-disc pl-4 space-y-0.5 leading-snug">
                <li>
                  <strong>Before advancing:</strong> Use Levers across any District while you have Treasury ({sym}) &amp; Political Capital (PC).
                </li>
                <li>
                  <strong>Treasury &amp; PC:</strong> Collect tax revenue minus institution &amp; policing upkeep; refill +3 PC (+2 PC if Legitimacy &lt; 60, max 8).
                </li>
                <li>
                  <strong>City dynamics:</strong> Cohorts grow, earn wages, pay rent, migrate along built corridors, and recalculate Solidarity, Plausibility, Anomie, Segregation &amp; Human Flourishing.
                </li>
                <li>
                  <strong>History &amp; voices:</strong> Active Historical Currents progress, Street Voices &amp; the Chronicle refresh, and milestone Inflection Points pause time for your decision.
                </li>
              </ul>
            </div>
          )}

          {stepIdx < 4 ? (
            <div className="rounded border border-[#b7cfb4] bg-[#ebf2ea] px-2.5 py-1.5 text-[11px] font-medium text-[#1f3b2e]">
              Next action: {currentStep.taskLabel}
            </div>
          ) : (
            <div className="space-y-1.5">
              {quizOptions.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => {
                    setQuizAnswer(opt.id);
                    if (opt.correct) {
                      setCompletedSteps((prev) =>
                        prev.includes(4) ? prev : [...prev, 4],
                      );
                    }
                  }}
                  className={`w-full rounded border px-2.5 py-1.5 text-left text-[11px] cursor-pointer ${
                    quizAnswer === opt.id
                      ? opt.correct
                        ? 'border-[#2c4c3e] bg-[#e5efe8] font-semibold'
                        : 'border-[#b4503a] bg-[#f8e6e1]'
                      : 'border-[#cfc3ab] bg-[#f4efe4] hover:bg-[#eae2d0]'
                  }`}
                >
                  {opt.text}
                </button>
              ))}
              {selectedQuiz && (
                <div className="rounded border border-[#dcd1ba] bg-[#f1eadc] p-2 text-[11px] text-[#3a332b]">
                  {selectedQuiz.feedback}{' '}
                  <button
                    type="button"
                    onClick={() => onOpenSource('durkheim-division')}
                    className="underline font-medium text-[#2c4c3e] cursor-pointer"
                  >
                    Read Durkheim in Codex
                  </button>
                </div>
              )}
            </div>
          )}

          <div className="flex items-center justify-between pt-1">
            <button
              type="button"
              disabled={stepIdx === 0}
              onClick={() => setStepIdx((i) => Math.max(0, i - 1))}
              className="rounded border border-[#cfc3ab] px-2.5 py-1 text-[11px] text-[#585046] hover:bg-[#ebe3d2] disabled:opacity-40 cursor-pointer"
            >
              Back
            </button>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setTab('chat')}
                className="rounded border border-[#8f7e63] px-2.5 py-1 text-[11px] font-medium text-[#3a332b] hover:bg-[#ebe3d2] cursor-pointer"
              >
                Ask {guide.shortName}
              </button>
              {stepIdx < tourSteps.length - 1 ? (
                <button
                  type="button"
                  onClick={() =>
                    setStepIdx((i) => Math.min(tourSteps.length - 1, i + 1))
                  }
                  className="rounded bg-[#2c4c3e] px-2.5 py-1 text-[11px] font-semibold text-[#faf6ed] hover:bg-[#223c31] cursor-pointer"
                >
                  Next
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    stopSpeech();
                    onClose();
                  }}
                  className="rounded bg-[#2c4c3e] px-2.5 py-1 text-[11px] font-semibold text-[#faf6ed] hover:bg-[#223c31] cursor-pointer"
                >
                  Finish Tour
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Consult Holme Chat Tab */}
      {tab === 'chat' && (
        <div className="p-2.5 gap-1.5 text-xs flex flex-col flex-1 min-h-0">
          <div className="flex-1 min-h-0 overflow-y-auto cockpit-scroll space-y-1.5 pr-1">
            {chatHistory.map((msg, idx) => (
              <div
                key={`${msg.role}-${idx}`}
                className={`rounded p-2 ${
                  msg.role === 'holme'
                    ? 'border border-[#dcd1ba] bg-[#f4efe4] text-[#1f1c18]'
                    : 'ml-6 bg-[#2c4c3e] text-[#faf6ed]'
                }`}
              >
                <div className="flex items-center justify-between text-[10px] opacity-75 mb-0.5">
                  <span>{msg.role === 'holme' ? guide.name : 'Steward'}</span>
                  {msg.role === 'holme' && (
                    <button
                      type="button"
                      onClick={() => void speakText(msg.text)}
                      className="underline cursor-pointer"
                    >
                      listen
                    </button>
                  )}
                </div>
                <p className="leading-relaxed">{msg.text}</p>
              </div>
            ))}
            {chatBusy && (
              <div className="text-[11px] italic text-[#585046]">
                {guide.name} is consulting the survey ledger...
              </div>
            )}
            <div ref={chatEndRef} />
          </div>

          <div className="flex flex-wrap gap-1">
            {guide.suggestedQuestions.map((q) => (
              <button
                key={q}
                type="button"
                onClick={() => void handleSendChat(q)}
                className="rounded-full border border-[#cfc3ab] bg-[#f4efe4] px-2 py-0.5 text-[10px] text-[#3a332b] hover:bg-[#e6dcc8] cursor-pointer"
              >
                {q}
              </button>
            ))}
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              void handleSendChat();
            }}
            className="flex gap-1.5"
          >
            <input
              id="ask-holme-input"
              name="askHolme"
              type="text"
              value={chatInput}
              onChange={(e) => setChatInput(e.target.value)}
              placeholder={
                voiceInput.listening
                  ? 'Listening… speak your question'
                  : `Ask ${guide.shortName} about Philadelphia or the simulation...`
              }
              aria-label={`Ask ${guide.name}`}
              className="flex-1 rounded border border-[#cfc3ab] bg-[#f4efe4] px-2.5 py-1.5 text-xs text-[#1f1c18]"
            />
            <VoiceMicButton
              supported={voiceInput.supported}
              listening={voiceInput.listening}
              disabled={chatBusy}
              guideName={guide.name}
              onClick={() => voiceInput.toggle(chatInput)}
            />
            <button
              type="submit"
              disabled={chatBusy || !chatInput.trim()}
              className="rounded bg-[#2c4c3e] px-3 py-1.5 text-xs font-semibold text-[#faf6ed] hover:bg-[#223c31] disabled:opacity-40 cursor-pointer"
            >
              Ask
            </button>
          </form>
          {voiceInput.error && (
            <p className="text-[10.5px] text-[#8c2f1b]">{voiceInput.error}</p>
          )}
        </div>
      )}
      </aside>

      {/* Bottom-of-screen arrival & live voice advisor dock */}
      {showBottomDock && (
        <div
          role="region"
          aria-label={`${guide.name} Live Advisor`}
          className="lg:hidden fixed bottom-3 left-3 z-30 w-[min(94vw,540px)] rounded-xl border border-[#cbb894]/75 bg-[#1a1511]/95 px-3 py-2 text-[#faf6ed] shadow-2xl backdrop-blur-md"
        >
          <div className="flex items-start gap-3">
            <img
              src={guide.portraitSrc}
              alt={guide.portraitAlt}
              className="h-10 w-10 shrink-0 rounded-full object-cover object-top border border-[#d6b984]"
            />
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-atlas text-xs font-bold uppercase tracking-wider text-[#e2c992]">
                  {speaking ? `${guide.name} · Speaking` : `${guide.name} · First Step`}
                </span>
                {speaking && (
                  <span className="inline-flex items-end gap-0.5 h-2.5" aria-hidden="true">
                    <span className="voice-eq-bar-1 w-0.5 h-2.5 bg-[#e2c992] rounded-full" />
                    <span className="voice-eq-bar-2 w-0.5 h-2.5 bg-[#e2c992] rounded-full" />
                    <span className="voice-eq-bar-3 w-0.5 h-2.5 bg-[#e2c992] rounded-full" />
                  </span>
                )}
              </div>
              <p className="mt-0.5 text-xs leading-snug text-[#f4efe4] line-clamp-2">
                {spokenSummary}
              </p>
            </div>
            <div className="flex shrink-0 items-center gap-1.5 text-[11px]">
              <button
                type="button"
                onClick={() =>
                  voiceState === 'playing'
                    ? pauseSpeech()
                    : voiceState === 'paused'
                      ? resumeSpeech()
                      : tab === 'tour'
                        ? void speakText(currentStep.text, currentStep.audioSrc)
                        : void speakText(spokenSummary)
                }
                className="rounded border border-[#cbb894]/60 bg-[#2a221a] px-2 py-1 font-semibold hover:bg-[#3a2f24] cursor-pointer"
              >
                {voiceState === 'playing'
                  ? 'Pause Voice'
                  : voiceState === 'paused'
                    ? 'Resume Voice'
                    : 'Hear Aloud'}
              </button>
              <button
                type="button"
                onClick={() => {
                  asideRef.current?.scrollIntoView({
                    behavior: 'smooth',
                    block: 'nearest',
                  });
                }}
                className="rounded bg-[#26473a] px-2 py-1 font-semibold text-white hover:bg-[#315b4b] cursor-pointer"
              >
                Focus Guide
              </button>
              <button
                type="button"
                aria-label="Dismiss bottom advisor"
                onClick={() => setDockDismissed(true)}
                className="rounded px-1.5 py-1 text-[#cbb894] hover:text-white cursor-pointer"
              >
                ×
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
