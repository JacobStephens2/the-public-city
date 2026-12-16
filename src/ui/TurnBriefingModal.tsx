import { useEffect, useRef, useState } from 'react';
import { fetchGuideSpeech } from '../llm/client';
import type { DistrictId } from '../sim/types';
import { formatSignedDelta } from './actionFeedback';
import type { OutlierVoice, TurnBriefing } from './turnBriefing';

interface TurnBriefingModalProps {
  open: boolean;
  briefing: TurnBriefing | null;
  aiDispatchNote?: string;
  llmAvailable: boolean;
  autoShow: boolean;
  onToggleAutoShow: (next: boolean) => void;
  onInspectDistrict: (districtId: DistrictId) => void;
  onClose: () => void;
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
            className={`rounded px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wider ${
              isPositive
                ? 'bg-[#26473a] text-[#faf6ed]'
                : 'bg-[#943724] text-[#faf6ed]'
            }`}
          >
            {isPositive ? 'Bright Spot · Ward Outlier' : 'Strain Signal · Ward Outlier'}
          </span>
          <span
            className={`font-mono-data text-[10px] font-semibold ${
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
  open,
  briefing,
  aiDispatchNote,
  llmAvailable,
  autoShow,
  onToggleAutoShow,
  onInspectDistrict,
  onClose,
}: TurnBriefingModalProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [speaking, setSpeaking] = useState(false);

  const stopSpeech = () => {
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current = null;
    }
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    setSpeaking(false);
  };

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

  const handleHearOverview = async (text: string) => {
    if (speaking) {
      stopSpeech();
      return;
    }
    const clean = text.trim();
    if (!clean) return;
    setSpeaking(true);
    try {
      if (llmAvailable) {
        const audio = await fetchGuideSpeech(clean);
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
          el.onended = () => setSpeaking(false);
          el.onerror = () => setSpeaking(false);
          await el.play();
          return;
        }
      }
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        const utter = new SpeechSynthesisUtterance(clean);
        utter.rate = 0.96;
        utter.onend = () => setSpeaking(false);
        utter.onerror = () => setSpeaking(false);
        window.speechSynthesis.speak(utter);
        return;
      }
    } catch {
      // Fallback to stopping spinner cleanly
    }
    setSpeaking(false);
  };

  const situationText = aiDispatchNote
    ? `${briefing?.guideIntro ?? ''} ${aiDispatchNote}`
    : briefing?.guideIntro ?? '';

  return (
    <dialog
      ref={dialogRef}
      closedby="any"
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
      className="m-auto max-w-2xl w-[92vw] rounded-xl border border-[#8f7e63] bg-[#faf6ed] p-0 text-[#1f1c18] shadow-2xl"
    >
      {briefing && (
        <div className="p-4 space-y-3">
          {/* Header */}
          <div className="flex items-start justify-between gap-3 border-b border-[#dcd1ba] pb-3">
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

          {/* Summary KPI Delta Strip */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
            <div className="rounded border border-[#dcd1ba] bg-[#f4efe4] px-2.5 py-1.5">
              <div className="text-[10px] uppercase text-[#585046]">Treasury</div>
              <div className="font-mono-data font-bold">
                £{briefing.treasury}{' '}
                <span
                  className={`text-[10px] font-semibold ${
                    briefing.treasuryDelta >= 0
                      ? 'text-[#2c5e3b]'
                      : 'text-[#943724]'
                  }`}
                >
                  ({briefing.treasuryDelta >= 0 ? `+£${briefing.treasuryDelta}` : `−£${Math.abs(briefing.treasuryDelta)}`})
                </span>
              </div>
            </div>
            <div className="rounded border border-[#dcd1ba] bg-[#f4efe4] px-2.5 py-1.5">
              <div className="text-[10px] uppercase text-[#585046]">Flourishing</div>
              <div className="font-mono-data font-bold">
                {briefing.meanFlourishing}{' '}
                {briefing.flourishingDelta !== 0 && (
                  <span
                    className={`text-[10px] font-semibold ${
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
              <div className="text-[10px] uppercase text-[#585046]">Equity Floor</div>
              <div className="font-mono-data font-bold">
                {briefing.equityFloor}{' '}
                {briefing.floorDelta !== 0 && (
                  <span
                    className={`text-[10px] font-semibold ${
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
              <div className="text-[10px] uppercase text-[#585046]">Political Capital</div>
              <div className="font-mono-data font-bold">
                {briefing.politicalCapital}/{briefing.maxPoliticalCapital} PC
                {briefing.solidarityDelta !== 0 && (
                  <span className="ml-1 text-[10px] font-normal text-[#585046]">
                    (Sol {formatSignedDelta(Math.round(briefing.solidarityDelta * 10) / 10)})
                  </span>
                )}
              </div>
            </div>
          </div>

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
              <div className="text-[10px] font-bold uppercase tracking-wider text-[#4e473e]">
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
                      <div className="flex items-center justify-between gap-2 pl-3.5 text-[10px]">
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
                <div className="text-[10.5px] text-[#4e473e] pt-0.5 truncate">
                  <strong className="text-[#1f1c18]">Corridor Movement:</strong>{' '}
                  {briefing.migrations
                    .slice(0, 2)
                    .map(
                      (m) =>
                        `${m.amount} ${m.cohortLabel} (${m.fromName} → ${m.toName})`,
                    )
                    .join(' · ')}
                </div>
              )}
            </div>
          )}

          {/* Thomas Holme Situation Intro */}
          <div className="rounded-lg border border-[#c8b89b] bg-[#f2ecdf] p-3 flex items-start gap-3">
            <img
              src="/assets/thomas-holme-portrait.jpg"
              alt="Thomas Holme"
              className="h-11 w-11 shrink-0 rounded-full border border-[#7b6748] object-cover"
            />
            <div className="min-w-0 flex-1 space-y-1">
              <div className="flex items-center justify-between gap-2">
                <span className="font-atlas text-xs font-bold text-[#1f1c18]">
                  Thomas Holme · Situation Overview
                </span>
                <button
                  type="button"
                  onClick={() => void handleHearOverview(situationText)}
                  className="rounded border border-[#8f7e63] bg-[#faf6ed] px-2 py-0.5 text-[10px] font-semibold hover:bg-[#e6dcc8] cursor-pointer"
                >
                  {speaking ? 'Stop Voice' : 'Hear Aloud'}
                </button>
              </div>
              <p className="text-xs leading-relaxed text-[#2f2922]">
                {situationText}
              </p>
            </div>
          </div>

          {/* Footer */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#dcd1ba] pt-3">
            <label className="inline-flex items-center gap-2 text-xs text-[#4e473e] cursor-pointer select-none">
              <input
                type="checkbox"
                checked={autoShow}
                onChange={(e) => onToggleAutoShow(e.target.checked)}
                className="accent-[#26473a] cursor-pointer"
              />
              Show briefing after each turn
            </label>
            <button
              type="button"
              autoFocus
              onClick={() => {
                stopSpeech();
                onClose();
              }}
              className="rounded-lg bg-[#26473a] px-4 py-2 text-xs font-semibold text-[#faf6ed] hover:bg-[#1d382d] cursor-pointer"
            >
              Enter {briefing.year} Atlas →
            </button>
          </div>
        </div>
      )}
    </dialog>
  );
}
