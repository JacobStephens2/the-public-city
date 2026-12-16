import { useEffect, useRef, useState } from 'react';
import { sendGuideChat, type GuideChatMessage } from '../llm/client';
import { getDistrictHistory } from '../sim/districtHistory';
import { getSourceById } from '../sim/sources';
import type { District, GameState, SociologicalLens } from '../sim/types';
import { logGameEvent } from '../telemetry/client';
import { getEraPresentation } from './eraPresentation';
import { useVoiceInput } from './useVoiceInput';
import { VoiceMicButton } from './VoiceMicButton';

interface DistrictHistoryModalProps {
  district: District | null;
  state: GameState;
  activeLens: SociologicalLens;
  onClose: () => void;
  onOpenSource: (sourceId: string) => void;
}

/**
 * Primary-source-backed Historical Dossier modal for any of Philadelphia's 12 historic districts.
 */
export function DistrictHistoryModal({
  district,
  state,
  activeLens,
  onClose,
  onOpenSource,
}: DistrictHistoryModalProps) {
  const dialogRef = useRef<HTMLDialogElement | null>(null);
  const [chatMessages, setChatMessages] = useState<GuideChatMessage[]>([]);
  const [chatInput, setChatInput] = useState('');
  const [chatBusy, setChatBusy] = useState(false);

  const voiceInput = useVoiceInput({
    onTranscript: (text) => setChatInput(text),
  });

  const open = Boolean(district);
  const districtId = district?.id ?? null;

  useEffect(() => {
    setChatMessages([]);
    setChatInput('');
    setChatBusy(false);
  }, [districtId]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) {
      dialog.showModal();
    } else if (!open && dialog.open) {
      dialog.close();
    }
  }, [open]);

  // Mandatory Safari light-dismiss fallback per Modern Web Guidance
  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog || 'closedBy' in HTMLDialogElement.prototype) return;

    const handleClick = (event: MouseEvent) => {
      if (event.target !== dialog) return;
      const rect = dialog.getBoundingClientRect();
      const inside =
        rect.top <= event.clientY &&
        event.clientY <= rect.top + rect.height &&
        rect.left <= event.clientX &&
        event.clientX <= rect.left + rect.width;
      if (!inside) dialog.close();
    };

    dialog.addEventListener('click', handleClick);
    return () => dialog.removeEventListener('click', handleClick);
  }, []);

  if (!district) {
    return (
      <dialog
        ref={dialogRef}
        {...({ closedby: 'any' } as Record<string, string>)}
        onClose={onClose}
        aria-label="District History"
        className="hidden"
      />
    );
  }

  const profile = getDistrictHistory(district.id);
  const guide = getEraPresentation(state.eraId).guide;

  const handleAskHolme = async (override?: string) => {
    const q = (override ?? chatInput).trim();
    if (!q || chatBusy) return;
    voiceInput.stop();
    const nextHistory: GuideChatMessage[] = [
      ...chatMessages,
      { role: 'user', text: q },
    ];
    setChatMessages(nextHistory);
    if (!override) setChatInput('');
    setChatBusy(true);

    const res = await sendGuideChat(
      q,
      nextHistory,
      state,
      district,
      activeLens,
      `Historical Dossier · ${profile.displayName} (${profile.charterBadge})`,
    );
    logGameEvent({
      type: 'guide_chat',
      year: state.year,
      turn: state.turn,
      districtId: district.id,
      lens: activeLens,
      prompt: q,
      reply: res.reply,
      note: res.source,
    });
    setChatMessages((prev) => [
      ...prev,
      { role: 'holme', text: res.reply, source: res.source },
    ]);
    setChatBusy(false);
  };

  return (
    <dialog
      ref={dialogRef}
      {...({ closedby: 'any' } as Record<string, string>)}
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      onClose={onClose}
      aria-labelledby="district-history-title"
      className={`m-auto w-[min(94vw,760px)] rounded-xl border-2 border-[#8f7e63] bg-[#faf6ed] p-0 text-[#1f1c18] shadow-2xl ${
        open ? 'max-h-[90vh] flex flex-col overflow-hidden' : 'hidden'
      }`}
    >
      {/* Pinned Header */}
      <div className="shrink-0 flex items-start justify-between gap-4 border-b border-[#d6c9af] bg-[#efe7d6] px-5 py-3.5">
        <div>
          <div className="text-[10px] font-bold uppercase tracking-[0.14em] text-[#943724]">
            Historical Atlas Dossier · {profile.charterBadge}
          </div>
          <h2
            id="district-history-title"
            className="font-atlas text-2xl font-bold text-[#1f1c18] mt-0.5"
          >
            {profile.displayName}
          </h2>
          <p className="text-[11px] italic text-[#585046] mt-0.5">
            {profile.lenapeOrOriginName}
          </p>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="rounded border border-[#8f7e63] bg-[#faf6ed] px-3 py-1 text-xs font-semibold hover:bg-[#e5dcc9] cursor-pointer"
        >
          Close
        </button>
      </div>

      {/* Scrollable Historical Body */}
      <div className="flex-1 min-h-0 overflow-y-auto px-5 py-4 space-y-4 bg-[#f5efe2] text-xs">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <section className="rounded-lg border border-[#d6c9af] bg-[#faf6ed] p-3.5 space-y-1.5">
            <h3 className="text-[10px] font-bold uppercase tracking-wider text-[#26473a]">
              Foundational Portrait &amp; Origins (Pre-1682–1854)
            </h3>
            <p className="leading-relaxed text-[#2d2620]">{profile.overview}</p>
          </section>
          <section className="rounded-lg border border-[#d6c9af] bg-[#faf6ed] p-3.5 space-y-1.5">
            <h3 className="text-[10px] font-bold uppercase tracking-wider text-[#943724]">
              Sociological &amp; Economic Dynamics
            </h3>
            <p className="leading-relaxed text-[#2d2620]">
              {profile.sociologicalArc}
            </p>
          </section>
        </div>

        {/* Chronology & Landmarks */}
        <section className="rounded-lg border border-[#d6c9af] bg-[#faf6ed] p-3.5 space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-[10px] font-bold uppercase tracking-wider text-[#585046]">
              Chronology &amp; Civic Landmarks
            </h3>
            <span className="text-[10px] font-mono-data text-[#6e6457]">
              Current Atlas Year: {state.year}
            </span>
          </div>
          <div className="space-y-2">
            {profile.timeline.map((ev) => {
              const reached =
                typeof ev.numericYear === 'number' &&
                ev.numericYear <= state.year;
              return (
                <div
                  key={`${ev.year}-${ev.title}`}
                  className={`flex items-start gap-3 rounded border px-3 py-2 ${
                    reached
                      ? 'border-[#9cb9a8] bg-[#eef5f0]'
                      : 'border-[#e2d7c1] bg-[#f8f3e8]'
                  }`}
                >
                  <span
                    className={`shrink-0 rounded px-1.5 py-0.5 font-mono-data text-[10px] font-bold ${
                      reached
                        ? 'bg-[#26473a] text-[#faf6ed]'
                        : 'bg-[#e6dcc8] text-[#3a332b]'
                    }`}
                  >
                    {ev.year}
                  </span>
                  <div className="min-w-0">
                    <div className="font-semibold text-[#1f1c18]">
                      {ev.title}
                    </div>
                    <p className="text-[11px] leading-relaxed text-[#4e473e] mt-0.5">
                      {ev.detail}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* Primary Sources & Court / Annals Notes */}
        <section className="rounded-lg border border-[#d6c9af] bg-[#faf6ed] p-3.5 space-y-2">
          <h3 className="text-[10px] font-bold uppercase tracking-wider text-[#585046]">
            From the Primary Sources
          </h3>
          <div className="space-y-2">
            {profile.primaryFacts.map((fact) => (
              <blockquote
                key={fact.title}
                className="rounded border-l-2 border-[#943724] bg-[#f3ece0] px-3 py-2 space-y-1"
              >
                <div className="font-semibold text-[#1f1c18]">{fact.title}</div>
                <p className="italic text-[11px] leading-relaxed text-[#2d2620]">
                  {fact.text}
                </p>
                <div className="flex flex-wrap items-center justify-between gap-2 text-[10px] text-[#585046]">
                  <span>{fact.citation}</span>
                  <a
                    href={fact.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="font-semibold underline text-[#26473a] hover:text-[#11291e]"
                  >
                    Primary / Archive Record ↗
                  </a>
                </div>
              </blockquote>
            ))}
          </div>
        </section>

        {/* Ask active Era Guide about this District */}
        <section className="rounded-lg border border-[#c8b89b] bg-[#f2ecdf] p-3 space-y-2">
          <div className="flex items-center gap-2">
            <img
              src={guide.portraitSrc}
              alt={guide.portraitAlt}
              className="h-7 w-7 rounded-full border border-[#7b6748] object-cover object-top"
            />
            <span className="font-atlas text-xs font-bold text-[#1f1c18]">
              Ask {guide.name} about {profile.displayName}
            </span>
          </div>
          {chatMessages.length > 0 && (
            <div className="space-y-1.5">
              {chatMessages.map((m, i) => (
                <div
                  key={i}
                  className={`rounded px-2.5 py-1.5 text-[11px] leading-relaxed ${
                    m.role === 'user'
                      ? 'ml-6 bg-[#e6ece8] text-[#1a3428]'
                      : 'mr-2 border border-[#ddd1b8] bg-[#faf6ed] text-[#1f1c18]'
                  }`}
                >
                  <div className="text-[10px] font-semibold text-[#585046] mb-0.5">
                    {m.role === 'user' ? 'You' : guide.name}
                  </div>
                  <p className="whitespace-pre-wrap">{m.text}</p>
                </div>
              ))}
            </div>
          )}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              void handleAskHolme();
            }}
            className="flex items-center gap-1.5"
          >
            <input
              type="text"
              aria-label={`Ask ${guide.name} about this district`}
              value={chatInput}
              onChange={(e) => setChatInput(e.target.value)}
              placeholder={
                voiceInput.listening
                  ? 'Listening… speak your question'
                  : `Ask ${guide.shortName} about ${profile.displayName}'s history or present state…`
              }
              className="min-w-0 flex-1 rounded border border-[#c8b89b] bg-[#faf6ed] px-2.5 py-1 text-xs focus:border-[#26473a] focus:outline-none"
            />
            <VoiceMicButton
              supported={voiceInput.supported}
              listening={voiceInput.listening}
              guideName={guide.name}
              disabled={chatBusy}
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
            <p className="text-[10.5px] text-[#8c2f1b]">{voiceInput.error}</p>
          )}
        </section>

        {/* Verified Historical Bibliography */}
        <section className="rounded-lg border border-[#d6c9af] bg-[#faf6ed] p-3.5 space-y-2">
          <h3 className="text-[10px] font-bold uppercase tracking-wider text-[#585046]">
            Verified Sources &amp; Archives
          </h3>
          <ul className="space-y-1.5 text-[11px]">
            {profile.citations.map((c) => (
              <li
                key={c.label}
                className="flex flex-wrap items-center justify-between gap-2 border-b border-[#efe7d6] pb-1 last:border-none last:pb-0"
              >
                <a
                  href={c.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-medium text-[#26473a] underline hover:text-[#11291e]"
                >
                  {c.label} ↗
                </a>
                <span className="font-mono-data text-[10px] text-[#6e6457]">
                  {c.provenance}
                </span>
              </li>
            ))}
          </ul>
          {profile.codexSourceIds.length > 0 && (
            <div className="flex flex-wrap items-center gap-1.5 pt-1">
              <span className="text-[10px] text-[#585046]">
                In-game Sources Codex:
              </span>
              {profile.codexSourceIds.map((srcId) => {
                const entry = getSourceById(srcId);
                return (
                  <button
                    key={srcId}
                    type="button"
                    onClick={() => onOpenSource(srcId)}
                    className="rounded border border-[#cfc3ab] bg-[#f4efe4] px-2 py-0.5 text-[10px] font-medium text-[#26473a] hover:bg-[#e5dcc9] cursor-pointer"
                  >
                    {entry ? entry.author : srcId}
                  </button>
                );
              })}
            </div>
          )}
        </section>
      </div>

      {/* Pinned Footer */}
      <div className="shrink-0 flex items-center justify-between gap-3 border-t border-[#d6c9af] bg-[#efe7d6] px-5 py-3">
        <button
          type="button"
          onClick={() => onOpenSource(profile.codexSourceIds[0] ?? 'penn-holme-1683')}
          className="rounded border border-[#8f7e63] bg-[#faf6ed] px-3 py-1.5 text-xs font-semibold text-[#1f1c18] hover:bg-[#e5dcc9] cursor-pointer"
        >
          Open Sources Codex
        </button>
        <button
          type="button"
          onClick={onClose}
          className="rounded bg-[#26473a] px-4 py-1.5 text-xs font-semibold text-[#faf6ed] hover:bg-[#1d382d] cursor-pointer"
        >
          Close Dossier
        </button>
      </div>
    </dialog>
  );
}
