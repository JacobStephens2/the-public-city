import { useEffect, useRef, useState } from 'react';
import type { LlmStatus } from '../llm/client';
import { getEraDef } from '../sim/eras';
import type { EraId } from '../sim/types';
import { getEraPresentation } from './eraPresentation';
import type { ColorSchemeController, ColorSchemePref } from './useColorScheme';
import type { Desktop } from './useDesktop';
import type { SoundtrackController } from './useSoundtrack';
import type { SfxController } from './useSfx';

interface SettingsModalProps {
  open: boolean;
  eraId?: EraId;
  onClose: () => void;
  colorScheme: ColorSchemeController;
  /** Set when the game runs in its own window. */
  desktop?: Desktop | null;
  soundtrack: SoundtrackController;
  sfx: SfxController;
  guideOpen: boolean;
  onToggleGuide: () => void;
  tickerEnabled: boolean;
  onToggleTicker: () => void;
  mapMurmursEnabled: boolean;
  onToggleMapMurmurs: () => void;
  llmStatus: LlmStatus;
  liveAiEnabled: boolean;
  onToggleLiveAi: () => void;
  onOpenPrologue: () => void;
  onOpenSaveLoad: () => void;
  onOpenAdmin: () => void;
  onResetGame: () => void;
}

export function SettingsModal({
  open,
  eraId = 'era1',
  onClose,
  colorScheme,
  desktop,
  soundtrack,
  sfx,
  guideOpen,
  onToggleGuide,
  tickerEnabled,
  onToggleTicker,
  mapMurmursEnabled,
  onToggleMapMurmurs,
  llmStatus,
  liveAiEnabled,
  onToggleLiveAi,
  onOpenPrologue,
  onOpenSaveLoad,
  onOpenAdmin,
  onResetGame,
}: SettingsModalProps) {
  const dialogRef = useRef<HTMLDialogElement | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);
  const eraPres = getEraPresentation(eraId);
  const eraDef = getEraDef(eraId);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (open && !dialog.open) {
      setConfirmReset(false);
      dialog.showModal();
    } else if (!open && dialog.open) {
      dialog.close();
    }
  }, [open]);

  // Mandatory Safari light-dismiss fallback per Modern Web Guidance
  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if ('closedBy' in HTMLDialogElement.prototype) return;

    const handleClick = (event: MouseEvent) => {
      if (event.target !== dialog) return;
      const rect = dialog.getBoundingClientRect();
      const insideContent =
        rect.top <= event.clientY &&
        event.clientY <= rect.top + rect.height &&
        rect.left <= event.clientX &&
        event.clientX <= rect.left + rect.width;
      if (!insideContent) {
        dialog.close();
      }
    };

    dialog.addEventListener('click', handleClick);
    return () => dialog.removeEventListener('click', handleClick);
  }, []);

  if (!open) {
    return (
      <dialog
        ref={dialogRef}
        {...({ closedby: 'any' } as Record<string, string>)}
        onClose={onClose}
        aria-label="Settings"
        className="hidden"
      />
    );
  }

  return (
    <dialog
      ref={dialogRef}
      {...({ closedby: 'any' } as Record<string, string>)}
      onClose={onClose}
      aria-labelledby="settings-title"
      className="m-auto w-[min(92vw,580px)] max-h-[88vh] overflow-y-auto rounded-xl border-2 border-[var(--philly-brass)] bg-[var(--paper-card)] p-0 text-[var(--ink-primary)] shadow-2xl"
    >
      <div className="flex items-center justify-between gap-4 border-b border-[var(--paper-rule)] bg-[var(--paper-inset)] px-5 py-3.5">
        <div>
          <div className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[var(--philly-brick)]">
            Preferences &amp; Audio
          </div>
          <h2 id="settings-title" className="font-atlas text-xl font-bold text-[var(--ink-primary)]">
            Settings
          </h2>
        </div>
        <button
          type="button"
          onClick={() => dialogRef.current?.close()}
          className="rounded border border-[var(--paper-rule)] bg-[var(--paper-card)] px-3 py-1 text-xs font-semibold hover:bg-[var(--paper-bg)] cursor-pointer"
        >
          Close
        </button>
      </div>

      <div className="p-5 space-y-5 bg-[var(--paper-bg)] text-xs">
        {desktop && (
          <section className="atlas-card rounded-lg p-4 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="font-atlas text-sm font-bold text-[var(--ink-primary)]">The window</h3>
              <p className="text-[11px] text-[var(--ink-secondary)]">F11 also switches full screen. Your city is saved as you play.</p>
            </div>
            <div className="flex gap-1.5">
              <button type="button" aria-pressed={desktop.fullscreen} onClick={desktop.toggleFullscreen} className="rounded border border-[var(--paper-rule)] bg-[var(--paper-inset)] px-3 py-1.5 text-xs font-semibold cursor-pointer hover:bg-[var(--paper-bg)]">
                Full screen {desktop.fullscreen ? 'On' : 'Off'}
              </button>
              <button type="button" onClick={desktop.quit} className="rounded border border-[var(--paper-rule)] bg-[var(--paper-inset)] px-3 py-1.5 text-xs font-semibold cursor-pointer hover:bg-[var(--paper-bg)]">Quit</button>
            </div>
          </section>
        )}
        {/* Appearance: Light / System / Dark */}
        <section className="atlas-card rounded-lg p-4 space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="font-atlas text-sm font-bold text-[var(--ink-primary)]">
                Appearance
              </h3>
              <p className="text-[11px] text-[var(--ink-secondary)]">
                Choose Light, System, or Candlelit Dark parchment across the Atlas.
              </p>
            </div>
          </div>
          <div
            role="group"
            aria-label="Color theme"
            className="grid grid-cols-1 sm:grid-cols-3 gap-1.5"
          >
            {(
              [
                { id: 'light', label: 'Light' },
                {
                  id: 'system',
                  label: `System (${colorScheme.systemScheme === 'dark' ? 'Dark' : 'Light'})`,
                },
                { id: 'dark', label: 'Dark' },
              ] as { id: ColorSchemePref; label: string }[]
            ).map((opt) => {
              const active = colorScheme.pref === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => colorScheme.setPref(opt.id)}
                  className={`rounded border px-3 py-1.5 text-xs font-semibold cursor-pointer ${
                    active
                      ? 'border-[var(--philly-pine)] bg-[var(--philly-pine)] text-white'
                      : 'border-[var(--paper-rule)] bg-[var(--paper-inset)] text-[var(--ink-primary)] hover:bg-[var(--paper-bg)]'
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
        </section>

        {/* Section 1: Chamber Soundtrack */}
        <section className="atlas-card rounded-lg p-4 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h3 className="font-atlas text-sm font-bold text-[var(--ink-primary)]">
                Chamber Soundtrack
              </h3>
              <p className="text-[11px] text-[var(--ink-secondary)]">
                {soundtrack.menuTheme
                  ? `Menu theme · ${soundtrack.menuTheme}`
                  : 'ACE Music period themes run smoothly in the background while you play.'}
              </p>
            </div>
            <button
              type="button"
              onClick={() => soundtrack.setEnabled((p) => !p)}
              aria-label={soundtrack.enabled ? 'Pause music' : 'Play music'}
              className={`shrink-0 rounded px-3 py-1.5 text-xs font-semibold cursor-pointer ${
                soundtrack.enabled
                  ? 'bg-[var(--philly-pine)] text-white'
                  : 'border border-[var(--paper-rule)] bg-[var(--paper-inset)] text-[var(--ink-primary)] hover:bg-[var(--paper-bg)]'
              }`}
            >
              {soundtrack.enabled ? 'Pause Music' : 'Play Music'}
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
            <div>
              <label
                htmlFor="music-track-select"
                className="block text-[11px] font-medium text-[var(--ink-secondary)] mb-1"
              >
                {soundtrack.menuTheme ? 'In-game theme' : 'Soundtrack Theme'}
              </label>
              <select
                id="music-track-select"
                name="musicTrack"
                aria-label="Select soundtrack theme"
                value={soundtrack.activeTrack.id}
                onChange={(e) => soundtrack.selectTrack(e.target.value)}
                className="w-full rounded border border-[var(--paper-rule)] bg-[var(--paper-card)] px-2.5 py-1.5 text-xs text-[var(--ink-primary)]"
              >
                {soundtrack.tracks.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.title}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <div className="flex items-center justify-between mb-1">
                <label
                  htmlFor="music-volume"
                  className="text-[11px] font-medium text-[var(--ink-secondary)]"
                >
                  Volume ({Math.round(soundtrack.volume * 100)}%)
                </label>
                <button
                  type="button"
                  aria-pressed={soundtrack.autoMood}
                  onClick={() => soundtrack.setAutoMood((v) => !v)}
                  title="Automatically adapt music mood to city Anomie, Flourishing, and Inflection Points"
                  className={`rounded border px-2 py-0.5 text-[11px] font-medium cursor-pointer ${
                    soundtrack.autoMood
                      ? 'border-[var(--philly-pine)] bg-[var(--philly-accent-soft)] text-[var(--philly-pine)]'
                      : 'border-[var(--paper-rule)] bg-[var(--paper-card)] text-[var(--ink-secondary)]'
                  }`}
                >
                  Auto-Mood: {soundtrack.autoMood ? 'On' : 'Off'}
                </button>
              </div>
              <input
                id="music-volume"
                name="musicVolume"
                type="range"
                min={0}
                max={1}
                step={0.05}
                value={soundtrack.volume}
                aria-label="Music volume"
                onChange={(e) => soundtrack.setVolume(Number(e.target.value))}
                className="w-full accent-[#26473a] cursor-pointer mt-1.5"
              />
            </div>
          </div>

          <div className="border-t border-[var(--paper-rule)] pt-3 flex flex-wrap items-center justify-between gap-3">
            <div>
              <div className="font-semibold text-[var(--ink-primary)]">
                Sound Effects
              </div>
              <div className="text-[11px] text-[var(--ink-secondary)]">
                Tactile pins, civic charters, timber knocks, and bell cues.
              </div>
            </div>
            <div className="flex items-center gap-2">
              <input
                type="range"
                min={0}
                max={1}
                step={0.05}
                value={sfx.volume}
                aria-label="Sound effects volume"
                onChange={(e) => sfx.setVolume(Number(e.target.value))}
                className="w-20 accent-[#26473a] cursor-pointer"
              />
              <button
                type="button"
                onClick={() => sfx.play('charter-institution')}
                className="rounded border border-[var(--paper-rule)] bg-[var(--paper-card)] px-2 py-1 text-[11px] font-medium hover:bg-[var(--paper-inset)] cursor-pointer"
              >
                Test
              </button>
              <button
                type="button"
                onClick={() => sfx.setEnabled((p) => !p)}
                aria-label={sfx.enabled ? 'Mute sound effects' : 'Enable sound effects'}
                className={`shrink-0 rounded px-2.5 py-1 text-[11px] font-semibold cursor-pointer ${
                  sfx.enabled
                    ? 'bg-[var(--philly-pine)] text-white'
                    : 'border border-[var(--paper-rule)] bg-[var(--paper-inset)] text-[var(--ink-primary)]'
                }`}
              >
                {sfx.enabled ? 'SFX On' : 'SFX Muted'}
              </button>
            </div>
          </div>
        </section>

        {/* Section 2: Guide & Story */}
        <section className="atlas-card rounded-lg p-4 space-y-2.5">
          <h3 className="font-atlas text-sm font-bold text-[var(--ink-primary)]">
            Atlas &amp; Tutorial
          </h3>

          {[
            {
              label: `Tutorial with ${eraPres.guide.name}`,
              description: 'Show the guided tour and chat in the full Atlas.',
              enabled: guideOpen,
              toggle: onToggleGuide,
            },
            {
              label: 'Street Voice ticker',
              description: 'Scroll quotes beside the Lenses and highlight the speaking District on the map.',
              enabled: tickerEnabled,
              toggle: onToggleTicker,
            },
            {
              label: 'Map Street Voices',
              description: 'Show occasional Street Voice cards over Districts on the Atlas map.',
              enabled: mapMurmursEnabled,
              toggle: onToggleMapMurmurs,
            },
          ].map(({ label, description, enabled, toggle }) => (
            <div key={label} className="flex items-center justify-between gap-3 rounded border border-[var(--paper-rule)] bg-[var(--paper-bg)] px-3 py-2">
              <div>
                <div className="font-semibold text-[var(--ink-primary)]">{label}</div>
                <div className="text-[11px] text-[var(--ink-secondary)]">{description}</div>
              </div>
              <button
                type="button"
                aria-label={label}
                aria-pressed={enabled}
                onClick={toggle}
                className={`shrink-0 rounded border px-3 py-1 text-xs font-semibold cursor-pointer ${
                  enabled
                    ? 'border-[var(--philly-pine)] bg-[var(--philly-accent-soft)] text-[var(--philly-pine)]'
                    : 'border-[var(--paper-rule)] bg-[var(--paper-card)] text-[var(--ink-primary)]'
                }`}
              >
                {enabled ? 'Shown' : 'Hidden'}
              </button>
            </div>
          ))}

          <div className="flex items-center justify-between gap-3 rounded border border-[var(--paper-rule)] bg-[var(--paper-bg)] px-3 py-2">
            <div>
              <div className="font-semibold text-[var(--ink-primary)]">
                Opening Prologue: {eraPres.prologueTitle}
              </div>
              <div className="text-[11px] text-[var(--ink-secondary)]">
                Replay the narrated {eraPres.yearsLabel} introduction.
              </div>
            </div>
            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenPrologue();
              }}
              className="shrink-0 rounded border border-[var(--paper-rule)] bg-[var(--paper-card)] px-3 py-1 text-xs font-semibold hover:bg-[var(--paper-inset)] cursor-pointer"
            >
              Watch Prologue
            </button>
          </div>
        </section>

        {/* Section 3: Save Slots & Reset */}
        <section className="atlas-card rounded-lg p-4 space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-3 rounded border border-[var(--paper-rule)] bg-[var(--paper-bg)] px-3 py-2">
            <div>
              <div className="font-semibold text-[var(--ink-primary)]">
                Save &amp; Load Progress
              </div>
              <div className="text-[11px] text-[var(--ink-secondary)]">
                Auto-saves locally; bookmark named timelines or export portable .json files.
              </div>
            </div>
            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenSaveLoad();
              }}
              className="shrink-0 rounded border border-[var(--philly-pine)] bg-[var(--philly-accent-soft)] px-3 py-1 text-xs font-semibold text-[var(--philly-pine)] hover:brightness-95 cursor-pointer"
            >
              Open Saves
            </button>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 rounded border border-[#dfb2a3] bg-[#f8ece8] px-3 py-2">
            <div>
              <div className="font-semibold text-[#6b2416]">
                Reset City &amp; Tutorial Progress
              </div>
              <div className="text-[11px] text-[#7c3526]">
                Restarts this Era at {eraDef.startYear} (Turn 0) and clears saved tutorial progress.
              </div>
            </div>
            {!confirmReset ? (
              <button
                type="button"
                onClick={() => setConfirmReset(true)}
                className="shrink-0 rounded border border-[#b4503a] bg-[var(--paper-card)] px-3 py-1 text-xs font-semibold text-[#8c2f1b] hover:bg-[#f6e3dc] cursor-pointer"
              >
                Reset
              </button>
            ) : (
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    onResetGame();
                    setConfirmReset(false);
                    onClose();
                  }}
                  className="rounded bg-[#943724] px-3 py-1 text-xs font-semibold text-white cursor-pointer"
                >
                  Confirm Reset
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmReset(false)}
                  className="rounded border border-[var(--paper-rule)] bg-[var(--paper-card)] px-2.5 py-1 text-xs cursor-pointer"
                >
                  Cancel
                </button>
              </div>
            )}
          </div>
        </section>

        {/* Section 4: Collapsible Advanced & Diagnostics */}
        <details className="atlas-card rounded-lg p-3.5">
          <summary className="cursor-pointer font-semibold text-xs text-[var(--ink-secondary)] hover:text-[var(--ink-primary)] select-none">
            Advanced &amp; Diagnostics (Narrative Engine &amp; Telemetry)
          </summary>
          <div className="mt-3 space-y-2.5">
            {llmStatus.available && (
              <div className="flex items-center justify-between gap-3 rounded border border-[var(--paper-rule)] bg-[var(--paper-bg)] px-3 py-2">
                <div>
                  <div className="font-semibold text-[var(--ink-primary)]">
                    Live Gemini Voices &amp; Dispatches
                  </div>
                  <div className="text-[11px] text-[var(--ink-secondary)]">
                    Models: {llmStatus.voiceModel} · {llmStatus.dispatchModel}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={onToggleLiveAi}
                  className={`shrink-0 rounded border px-3 py-1 text-xs font-semibold cursor-pointer ${
                    liveAiEnabled
                      ? 'border-[var(--philly-pine)] bg-[var(--philly-accent-soft)] text-[var(--philly-pine)]'
                      : 'border-[var(--paper-rule)] bg-[var(--paper-card)] text-[var(--ink-secondary)]'
                  }`}
                >
                  AI Voices: {liveAiEnabled ? 'On' : 'Off'}
                </button>
              </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-3 rounded border border-[var(--paper-rule)] bg-[var(--paper-bg)] px-3 py-2">
              <div>
                <div className="font-semibold text-[var(--ink-primary)]">
                  Admin &amp; OTLP Telemetry Observatory
                </div>
                <div className="text-[11px] text-[var(--ink-secondary)]">
                  Inspect LLM pricing, OpenTelemetry spans, and playtest session logs.
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenAdmin();
                }}
                className="shrink-0 rounded border border-[var(--paper-rule)] bg-[var(--paper-card)] px-3 py-1 text-xs font-semibold hover:bg-[var(--paper-inset)] cursor-pointer"
              >
                Open Admin
              </button>
            </div>
          </div>
        </details>
      </div>
    </dialog>
  );
}
