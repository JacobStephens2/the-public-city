import { PetitionNews } from './Petitions';
import { type ReactNode, useEffect, useRef, useState } from 'react';
import {
  fetchGuideSpeech,
  sendGuideChat,
  type GuideChatMessage,
} from '../llm/client';
import { formatCurrency, formatSignedCurrency } from '../sim/eras';
import type {
  District,
  DistrictId,
  GameState,
  SociologicalLens,
} from '../sim/types';
import { logGameEvent } from '../telemetry/client';
import { formatSignedDelta } from './actionFeedback';
import { getEraPresentation } from './eraPresentation';
import type { OutlierVoice, TurnBriefing } from './turnBriefing';
import { useVoiceInput } from './useVoiceInput';
import { VoiceMicButton } from './VoiceMicButton';

interface TurnBriefingModalProps {
  petitionView?: boolean;
  open: boolean;
  briefing: TurnBriefing | null;
  state: GameState;
  selectedDistrict: District;
  activeLens: SociologicalLens;
  aiDispatchNote?: string;
  llmAvailable: boolean;
  autoShow: boolean;
  onToggleAutoShow: (next: boolean) => void;
  onPetitions: () => void;
  onInspectDistrict: (districtId: DistrictId) => void;
  onClose: () => void;
  /** News that comes before the figures. */
  children?: ReactNode;
}

function OutlierCard({
  voice,
  onInspect,
}: {
  voice: OutlierVoice;
  onInspect: (districtId: DistrictId) => void;
}) {
  const isPositive = voice.tone === 'positive';
  return (
    <div
      className={`rounded-lg border p-3.5 flex flex-col justify-between gap-2.5 ${
        isPositive
          ? 'border-[#9cb9a8] bg-[#e9f2ec]'
          : 'border-[#dfb2a3] bg-[#f8ece7]'
      }`}
    >
      <div className="space-y-1.5">
        <div className="flex flex-wrap items-center justify-between gap-1.5">
          <span
            className={`rounded px-1.5 py-0.5 text-[11px] font-bold uppercase tracking-wider ${
              isPositive
                ? 'bg-[#26473a] text-[#faf6ed]'
                : 'bg-[#943724] text-[#faf6ed]'
            }`}
          >
            {isPositive ? 'Bright Spot · Ward Outlier' : 'Strain Signal · Ward Outlier'}
          </span>
          <span
            className={`font-mono-data text-[11px] font-semibold ${
              isPositive ? 'text-[#1d4232]' : 'text-[#7c2716]'
            }`}
          >
            {voice.reasonBadge}
          </span>
        </div>

        <div className="text-xs font-semibold text-[#1f1c18]">
          {voice.districtName}{' '}
          <span className="font-normal text-[#585046]">
            — {voice.cohortLabel}
          </span>
        </div>

        <blockquote className="text-xs italic leading-relaxed text-[#2d2620]">
          {voice.quote}
        </blockquote>
      </div>

      <div className="flex items-center justify-between border-t border-black/10 pt-2 text-[11px]">
        <span className="text-[#585046] capitalize">
          {voice.origin} · {voice.socialClass.replace('-', ' ')}
        </span>
        <button
          type="button"
          onClick={() => onInspect(voice.districtId)}
          className={`font-semibold underline cursor-pointer ${
            isPositive
              ? 'text-[#1d4232] hover:text-[#11291e]'
              : 'text-[#8c2f1b] hover:text-[#5c1b0e]'
          }`}
        >
          Inspect {voice.shortDistrictName} →
        </button>
      </div>
    </div>
  );
}

/**
 * Opening briefing shown after advancing years: pairs two outlier Ward voices
 * (one bright spot, one strain signal) with Thomas Holme's situation overview.
 */
export function TurnBriefingModal({
  petitionView,
  open,
  briefing,
  state,
  selectedDistrict,
  activeLens,
  aiDispatchNote,
  llmAvailable,
  autoShow,
  onToggleAutoShow,
  onPetitions,
  onInspectDistrict,
  onClose,
  children,
}: TurnBriefingModalProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const speechToken = useRef(0);
  const spokenTextRef = useRef<string>('');
  const [voiceState, setVoiceState] = useState<'idle' | 'playing' | 'paused'>('idle');
  const [chatMessages, setChatMessages] = useState<GuideChatMessage[]>([]);
  const [chatInput, setChatInput] = useState('');
  const [chatBusy, setChatBusy] = useState(false);

  const sym = state.currencySymbol ?? '£';
  const eraPres = getEraPresentation(state.eraId);
  const guide = eraPres.guide;
  const briefingTurn = briefing?.turn ?? -1;
  useEffect(() => {
    setChatMessages([]);
    setChatInput('');
    setChatBusy(false);
  }, [briefingTurn]);

  const stopSpeech = () => {
    speechToken.current += 1;
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current = null;
    }
    spokenTextRef.current = '';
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
    setVoiceState('idle');
  };

  const voiceInput = useVoiceInput({
    onTranscript: (text) => setChatInput(text),
    onStartListening: () => stopSpeech(),
  });

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && briefing && !dialog.open) {
      dialog.showModal();
    } else if ((!open || !briefing) && dialog.open) {
      stopSpeech();
      dialog.close();
    }
  }, [open, briefing]);

  useEffect(() => stopSpeech, []);

  const startSpeech = async (text: string) => {
    const clean = text.trim();
    if (!clean) return;
    stopSpeech();
    spokenTextRef.current = clean;
    const token = speechToken.current;
    setVoiceState('playing');
    try {
      if (llmAvailable) {
        const audio = await fetchGuideSpeech(clean, state.eraId, guide.ttsVoice);
        if (token !== speechToken.current) return;
        if (audio) {
          const binary = atob(audio.audioBase64);
          const bytes = new Uint8Array(binary.length);
          for (let i = 0; i < binary.length; i++) {
            bytes[i] = binary.charCodeAt(i);
          }
          const url = URL.createObjectURL(
            new Blob([bytes], { type: audio.mimeType }),
          );
          const el = new Audio(url);
          audioRef.current = el;
          el.onended = () => {
            audioRef.current = null;
            spokenTextRef.current = '';
            setVoiceState('idle');
          };
          el.onerror = () => {
            audioRef.current = null;
            spokenTextRef.current = '';
            setVoiceState('idle');
          };
          await el.play();
          return;
        }
      }
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        const utter = new SpeechSynthesisUtterance(clean);
        utter.rate = 0.96;
        utter.onend = () => setVoiceState('idle');
        utter.onerror = () => setVoiceState('idle');
        window.speechSynthesis.speak(utter);
        return;
      }
    } catch {
      // Fallback to resetting voice state cleanly
    }
    setVoiceState('idle');
  };

  const restartOverview = (text: string) => {
    const clean = text.trim();
    if (audioRef.current && spokenTextRef.current === clean) {
      audioRef.current.currentTime = 0;
      setVoiceState('playing');
      void audioRef.current.play().catch(() => setVoiceState('idle'));
      return;
    }
    void startSpeech(clean);
  };

  const handleAskHolme = async (questionOverride?: string) => {
    const trimmed = (questionOverride ?? chatInput).trim();
    if (!trimmed || chatBusy || !briefing) return;
    voiceInput.stop();

    const nextHistory: GuideChatMessage[] = [
      ...chatMessages,
      { role: 'user', text: trimmed },
    ];
    setChatMessages(nextHistory);
    if (!questionOverride) setChatInput('');
    setChatBusy(true);

    const res = await sendGuideChat(
      trimmed,
      nextHistory,
      state,
      selectedDistrict,
      activeLens,
      `Turn ${briefing.turn} (${briefing.year}) Briefing — ${briefing.archetype}`,
    );
    logGameEvent({
      type: 'guide_chat',
      year: state.year,
      turn: state.turn,
      districtId: selectedDistrict.id,
      lens: activeLens,
      prompt: trimmed,
      reply: res.reply,
      note: res.source,
    });
    setChatMessages((prev) => [
      ...prev,
      { role: 'holme', text: res.reply, source: res.source },
    ]);
    setChatBusy(false);
  };

  const situationText = aiDispatchNote
    ? `${briefing?.guideIntro ?? ''} ${aiDispatchNote}`
    : briefing?.guideIntro ?? '';

  return (
    <dialog
      ref={dialogRef}
      closedby="closerequest"
      aria-labelledby="turn-briefing-title"
      onCancel={(e) => {
        e.preventDefault();
        stopSpeech();
        onClose();
      }}
      onClose={() => {
        stopSpeech();
        if (open) onClose();
      }}
      className={`m-auto max-w-2xl w-[92vw] rounded-xl border border-[#8f7e63] bg-[#faf6ed] p-0 text-[#1f1c18] shadow-2xl ${
        open && briefing ? 'max-h-[90vh] flex flex-col overflow-hidden' : 'hidden'
      }`}
    >
      {briefing && (
        <>
          {/* Pinned Header */}
          <div className="shrink-0 flex items-start justify-between gap-3 border-b border-[#dcd1ba] bg-[#faf6ed] px-4 py-3">
            <div>
              <div className="text-[11px] font-semibold uppercase tracking-widest text-[#26473a]">
                New Reckoning · Turn {briefing.turn} ({briefing.year}) · +{briefing.yearsElapsed} Years
              </div>
              <h2
                id="turn-briefing-title"
                className="font-atlas text-xl font-bold text-[#1f1c18] mt-0.5"
              >
                Philadelphia in {briefing.year} — {briefing.archetype}
              </h2>
            </div>
            <button
              type="button"
              onClick={() => {
                stopSpeech();
                onClose();
              }}
              className="rounded border border-[#cfc3ab] bg-[#f4efe4] px-2.5 py-1 text-xs font-semibold hover:bg-[#e5dcc9] cursor-pointer"
            >
              Close
            </button>
          </div>

          {/* Scrollable Body */}
          <div className="flex-1 min-h-0 overflow-y-auto px-4 py-3 space-y-3">

          {children}

          {/* Summary KPI Delta Strip */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
            <div className="rounded border border-[#dcd1ba] bg-[#f4efe4] px-2.5 py-1.5">
              <div className="text-[11px] uppercase text-[#585046]">Treasury</div>
              <div className="font-mono-data font-bold">
                {formatCurrency(briefing.treasury, sym)}{' '}
                <span
                  className={`text-[11px] font-semibold ${
                    briefing.treasuryDelta >= 0
                      ? 'text-[#2c5e3b]'
                      : 'text-[#943724]'
                  }`}
                >
                  ({formatSignedCurrency(briefing.treasuryDelta, sym)})
                </span>
              </div>
            </div>
            <div className="rounded border border-[#dcd1ba] bg-[#f4efe4] px-2.5 py-1.5">
              <div className="text-[11px] uppercase text-[#585046]">Flourishing</div>
              <div className="font-mono-data font-bold">
                {briefing.meanFlourishing}{' '}
                {briefing.flourishingDelta !== 0 && (
                  <span
                    className={`text-[11px] font-semibold ${
                      briefing.flourishingDelta > 0
                        ? 'text-[#2c5e3b]'
                        : 'text-[#943724]'
                    }`}
                  >
                    ({briefing.flourishingDelta > 0 ? `+${briefing.flourishingDelta}` : `−${Math.abs(briefing.flourishingDelta)}`})
                  </span>
                )}
              </div>
            </div>
            <div className="rounded border border-[#dcd1ba] bg-[#f4efe4] px-2.5 py-1.5">
              <div className="text-[11px] uppercase text-[#585046]">Equity Floor</div>
              <div className="font-mono-data font-bold">
                {briefing.equityFloor}{' '}
                {briefing.floorDelta !== 0 && (
                  <span
                    className={`text-[11px] font-semibold ${
                      briefing.floorDelta > 0
                        ? 'text-[#2c5e3b]'
                        : 'text-[#943724]'
                    }`}
                  >
                    ({briefing.floorDelta > 0 ? `+${briefing.floorDelta}` : `−${Math.abs(briefing.floorDelta)}`})
                  </span>
                )}
              </div>
            </div>
            <div className="rounded border border-[#dcd1ba] bg-[#f4efe4] px-2.5 py-1.5">
              <div className="text-[11px] uppercase text-[#585046]">Political Capital</div>
              <div className="font-mono-data font-bold">
                {briefing.politicalCapital}/{briefing.maxPoliticalCapital} PC
                {briefing.solidarityDelta !== 0 && (
                  <span className="ml-1 text-[11px] font-normal text-[#585046]">
                    (Sol {formatSignedDelta(Math.round(briefing.solidarityDelta * 10) / 10)})
                  </span>
                )}
              </div>
            </div>
          </div>

          <PetitionNews state={state} />

          {/* Two Contrasting Outlier Ward Voices */}
          <div>
            <div className="text-[11px] font-semibold uppercase tracking-wider text-[#585046] mb-1.5">
              Voices from the Wards
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <OutlierCard
                voice={briefing.positiveVoice}
                onInspect={(id) => {
                  stopSpeech();
                  onInspectDistrict(id);
                }}
              />
              <OutlierCard
                voice={briefing.strainVoice}
                onInspect={(id) => {
                  stopSpeech();
                  onInspectDistrict(id);
                }}
              />
            </div>
          </div>

          {/* Autonomous City Activity (Living System Events & Migration) */}
          {(briefing.autonomousEvents.length > 0 ||
            briefing.migrations.length > 0) && (
            <div className="rounded-lg border border-[#d6c9af] bg-[#f4efe4] px-3 py-2.5 space-y-1.5">
              <div className="text-[11px] font-bold uppercase tracking-wider text-[#4e473e]">
                City Activity on Its Own
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {briefing.autonomousEvents.map((ev) => {
                  const constructive =
                    ev.kind === 'grassroots' || ev.kind === 'boom';
                  return (
                    <div
                      key={ev.id}
                      className="rounded border border-[#ddd1b8] bg-[#faf6ed] px-2.5 py-1.5 text-[11px] flex flex-col justify-between gap-1"
                    >
                      <div className="flex items-start gap-1.5">
                        <span
                          aria-hidden="true"
                          className={`mt-1 h-2 w-2 shrink-0 rounded-full ${
                            constructive ? 'bg-[#26473a]' : 'bg-[#943724]'
                          }`}
                        />
                        <span className="font-semibold text-[#1f1c18] leading-snug">
                          {ev.headline}
                        </span>
                      </div>
                      <div className="flex items-center justify-between gap-2 pl-3.5 text-[11px]">
                        <span
                          className={`font-mono-data font-semibold ${
                            constructive ? 'text-[#26473a]' : 'text-[#943724]'
                          }`}
                        >
                          {ev.deltaLabel}
                        </span>
                        <button
                          type="button"
                          onClick={() => {
                            stopSpeech();
                            onInspectDistrict(ev.districtId);
                          }}
                          className="font-semibold underline text-[#26473a] hover:text-[#11291e] cursor-pointer"
                        >
                          Inspect
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
              {briefing.migrations.length > 0 && (
                <div className="text-[11px] text-[#4e473e] pt-0.5 truncate">
                  <strong className="text-[#1f1c18]">Corridor Movement:</strong>{' '}
                  {briefing.migrations
                    .slice(0, 2)
                    .map(
                      (m) =>
                        `${m.people ?? 'Some'} ${m.cohortLabel} (${m.fromName} → ${m.toName})`,
                    )
                    .join(' · ')}
                </div>
              )}
            </div>
          )}

          {/* Era Guide Situation Intro & Inline Turn Chat */}
          <div className="rounded-lg border border-[#c8b89b] bg-[#f2ecdf] p-3 flex items-start gap-3">
            <img
              src={guide.portraitSrc}
              alt={guide.portraitAlt}
              className="h-11 w-11 shrink-0 rounded-full border border-[#7b6748] object-cover object-top"
            />
            <div className="min-w-0 flex-1 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="font-atlas text-xs font-bold text-[#1f1c18]">
                  {guide.name} · Situation Overview
                </span>
                <div className="flex items-center gap-1.5">
                  {voiceState === 'idle' ? (
                    <button
                      type="button"
                      onClick={() => void startSpeech(situationText)}
                      className="rounded border border-[#8f7e63] bg-[#faf6ed] px-2 py-0.5 text-[11px] font-semibold hover:bg-[#e6dcc8] cursor-pointer"
                    >
                      Hear Aloud
                    </button>
                  ) : (
                    <>
                      <button
                        type="button"
                        onClick={
                          voiceState === 'playing' ? pauseSpeech : resumeSpeech
                        }
                        className={`rounded border px-2 py-0.5 text-[11px] font-semibold cursor-pointer ${
                          voiceState === 'paused'
                            ? 'border-[#2c4c3e] bg-[#2c4c3e] text-[#faf6ed] hover:bg-[#223c31]'
                            : 'border-[#8f7e63] bg-[#faf6ed] text-[#1f1c18] hover:bg-[#e6dcc8]'
                        }`}
                      >
                        {voiceState === 'playing'
                          ? 'Pause Voice'
                          : 'Resume Voice'}
                      </button>
                      <button
                        type="button"
                        onClick={() => restartOverview(situationText)}
                        title="Restart situation overview narration"
                        className="rounded border border-[#cbbda2] bg-[#faf6ed] px-1.5 py-0.5 text-[11px] font-medium text-[#585046] hover:bg-[#e6dcc8] cursor-pointer"
                      >
                        Restart
                      </button>
                    </>
                  )}
                </div>
              </div>
              <p className="text-xs leading-relaxed text-[#2f2922]">
                {situationText}
              </p>

              {/* Inline Holme Follow-up Thread */}
              {chatMessages.length === 0 && (
                <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                  <button
                    type="button"
                    onClick={() =>
                      void handleAskHolme(
                        `Why did ${briefing.strainVoice.shortDistrictName} show strain this turn?`,
                      )
                    }
                    className="rounded-full border border-[#cbbda2] bg-[#faf6ed] px-2 py-0.5 text-[11px] font-medium text-[#3a332b] hover:bg-[#e8dec9] cursor-pointer"
                  >
                    Why did {briefing.strainVoice.shortDistrictName} strain?
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      void handleAskHolme(
                        `What lever best steadies Philadelphia in ${briefing.year}?`,
                      )
                    }
                    className="rounded-full border border-[#cbbda2] bg-[#faf6ed] px-2 py-0.5 text-[11px] font-medium text-[#3a332b] hover:bg-[#e8dec9] cursor-pointer"
                  >
                    Best move for {briefing.year}?
                  </button>
                </div>
              )}

              {chatMessages.length > 0 && (
                <div className="space-y-1.5 border-t border-[#d8cbb2] pt-2">
                  {chatMessages.map((msg, i) => (
                    <div
                      key={i}
                      className={`rounded px-2.5 py-1.5 text-[11px] leading-relaxed ${
                        msg.role === 'user'
                          ? 'bg-[#e6ece8] text-[#1a3428] ml-6'
                          : 'bg-[#faf6ed] border border-[#ddd1b8] text-[#1f1c18] mr-2'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2 text-[11px] font-semibold text-[#585046] mb-0.5">
                        <span>{msg.role === 'user' ? 'You' : guide.name}</span>
                        {msg.role === 'holme' && (
                          <button
                            type="button"
                            onClick={() => void startSpeech(msg.text)}
                            className="underline text-[#26473a] hover:text-[#11291e] cursor-pointer"
                          >
                            Hear
                          </button>
                        )}
                      </div>
                      <p className="whitespace-pre-wrap">{msg.text}</p>
                    </div>
                  ))}
                  {chatBusy && (
                    <div className="text-[11px] italic text-[#585046]">
                      {guide.name} is consulting the survey ledger…
                    </div>
                  )}
                </div>
              )}

              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  void handleAskHolme();
                }}
                className="flex items-center gap-1.5 pt-0.5"
              >
                <input
                  type="text"
                  aria-label={`Ask ${guide.name} about this turn`}
                  value={chatInput}
                  onChange={(e) => setChatInput(e.target.value)}
                  placeholder={
                    voiceInput.listening
                      ? 'Listening… speak your question'
                      : `Ask ${guide.shortName} about ${briefing.year}…`
                  }
                  className="min-w-0 flex-1 rounded border border-[#c8b89b] bg-[#faf6ed] px-2.5 py-1 text-xs text-[#1f1c18] placeholder:text-[#7c7265] focus:border-[#26473a] focus:outline-none"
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
                  className="shrink-0 rounded bg-[#26473a] px-3 py-1 text-xs font-semibold text-[#faf6ed] hover:bg-[#1d382d] disabled:opacity-45 cursor-pointer"
                >
                  {chatBusy ? 'Asking…' : 'Ask'}
                </button>
              </form>
              {voiceInput.error && (
                <p className="text-[11px] text-[#8c2f1b]">{voiceInput.error}</p>
              )}
            </div>
          </div>
          </div>

          {/* Pinned Footer */}
          <div className="shrink-0 flex flex-wrap items-center justify-between gap-3 border-t border-[#dcd1ba] bg-[#faf6ed] px-4 py-3">
            {!petitionView && <label className="inline-flex items-center gap-2 text-xs text-[#4e473e] cursor-pointer select-none">
              <input
                type="checkbox"
                checked={autoShow}
                onChange={(e) => onToggleAutoShow(e.target.checked)}
                className="accent-[#26473a] cursor-pointer"
              />
              Show briefing after each turn
            </label>}
            {!petitionView && <button type="button" onClick={onPetitions}
              className="ml-auto rounded-lg border border-[var(--paper-rule)] px-3 py-2 text-xs font-semibold cursor-pointer hover:bg-[var(--paper-inset)]">
              {state.petitions?.active ? 'Work on pledge' : 'Review petitions'}
            </button>}
            <button
              type="button"
              onClick={() => {
                stopSpeech();
                onClose();
              }}
              className="rounded-lg bg-[#26473a] px-4 py-2 text-xs font-semibold text-[#faf6ed] hover:bg-[#1d382d] cursor-pointer"
            >
              {petitionView ? 'Back to petitions' : `Enter ${briefing.year} Atlas →`}
            </button>
          </div>
        </>
      )}
    </dialog>
  );
}
