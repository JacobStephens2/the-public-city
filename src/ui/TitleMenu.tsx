import { useState } from 'react';
import { DIFFICULTY, type Difficulty } from '../sim/campaign';
import type { EraId } from '../sim/types';
import {
  ERA_PRESENTATION_LIST,
  getEraPresentation,
  type EraPresentation,
} from './eraPresentation';
import type { ArchivalMediaItem } from './MediaLightbox';
import type { Desktop } from './useDesktop';

export interface TitleMenuSaveSummary {
  hasSavedGame: boolean;
  eraId: EraId;
  eraRoman: string;
  year: number;
  turn: number;
  archetype: string;
  meanFlourishing: number;
  equityFloor: number;
}

interface TitleMenuProps {
  saveSummary: TitleMenuSaveSummary;
  initialStage?: 'menu' | 'select-era';
  onResume: () => void;
  onLaunchEra: (eraId: EraId, petitionView: boolean, difficulty: Difficulty) => void;
  /** Set when the game runs in its own window. */
  desktop?: Desktop | null;
  onOpenLoad: () => void;
  onOpenCodex: () => void;
  onOpenSettings: () => void;
  musicEnabled: boolean;
  onToggleMusic: () => void;
  onInspectMedia?: (item: ArchivalMediaItem) => void;
}

const ERA_ACCENT_PALETTE: Record<EraId, { accentHex: string; brassHex: string }> = {
  era1: { accentHex: '#2c4c3e', brassHex: '#9b7034' },
  era2: { accentHex: '#8a3a26', brassHex: '#b3843e' },
  era3: { accentHex: '#2f4b6e', brassHex: '#c78d3c' },
  era4: { accentHex: '#235c5c', brassHex: '#d4a04a' },
};

function GuideMedallion({
  era,
  size = 'md',
  onClick,
  testId,
  ariaLabel,
}: {
  era: EraPresentation;
  size?: 'sm' | 'md';
  onClick?: () => void;
  testId?: string;
  ariaLabel?: string;
}) {
  const dim = size === 'sm' ? 'h-10 w-10' : 'h-16 w-16';
  const { brassHex, accentHex } = ERA_ACCENT_PALETTE[era.id];
  const baseClass = `${dim} shrink-0 overflow-hidden rounded-full border-2 shadow-md`;
  const style = {
    borderColor: brassHex,
    backgroundColor: accentHex,
  };

  if (onClick) {
    return (
      <button
        type="button"
        data-testid={testId}
        aria-label={ariaLabel ?? `View ${era.guide.name} portrait larger`}
        title={ariaLabel ?? `Click to inspect ${era.guide.name} portrait`}
        onClick={onClick}
        className={`${baseClass} cursor-zoom-in transition-transform duration-200 hover:scale-105 hover:brightness-110 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#f1d496]`}
        style={style}
      >
        <img
          src={era.guide.portraitSrc}
          alt={era.guide.portraitAlt}
          className="h-full w-full object-cover object-top"
        />
      </button>
    );
  }

  return (
    <div className={baseClass} style={style}>
      <img
        src={era.guide.portraitSrc}
        alt={era.guide.portraitAlt}
        className="h-full w-full object-cover object-top"
      />
    </div>
  );
}

function CartographicPeninsulaSvg({
  accentHex,
  brassHex,
}: {
  accentHex: string;
  brassHex: string;
}) {
  return (
    <svg
      viewBox="0 0 1200 720"
      preserveAspectRatio="xMidYMid slice"
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 h-full w-full opacity-35"
    >
      <defs>
        <pattern
          id="menu-holme-grid"
          width="48"
          height="48"
          patternUnits="userSpaceOnUse"
        >
          <path
            d="M 48 0 L 0 0 0 48"
            fill="none"
            stroke={brassHex}
            strokeOpacity="0.28"
            strokeWidth="0.8"
          />
        </pattern>
      </defs>
      <rect width="1200" height="720" fill="url(#menu-holme-grid)" />
      {/* Schuylkill & Delaware rivers */}
      <path
        d="M 270 0 C 295 190, 260 390, 310 720"
        fill="none"
        stroke="#4f7486"
        strokeOpacity="0.45"
        strokeWidth="28"
      />
      <path
        d="M 885 0 C 855 210, 815 440, 745 720"
        fill="none"
        stroke="#4f7486"
        strokeOpacity="0.52"
        strokeWidth="44"
      />
      {/* Holme two-river grid + 5 squares silhouette */}
      <g stroke={brassHex} strokeOpacity="0.5" fill={accentHex} fillOpacity="0.22">
        <rect x="380" y="210" width="380" height="245" strokeWidth="1.5" />
        <rect x="556" y="318" width="28" height="28" fillOpacity="0.5" />
        <rect x="440" y="250" width="22" height="22" fillOpacity="0.45" />
        <rect x="680" y="250" width="22" height="22" fillOpacity="0.45" />
        <rect x="440" y="392" width="22" height="22" fillOpacity="0.45" />
        <rect x="680" y="392" width="22" height="22" fillOpacity="0.45" />
      </g>
      {/* Faint Compass Rose */}
      <g transform="translate(1030, 560)" stroke={brassHex} strokeOpacity="0.42">
        <circle r="48" fill="none" strokeDasharray="3 4" />
        <circle r="28" fill="none" />
        <path
          d="M 0 -58 L 7 -10 L 58 0 L 7 10 L 0 58 L -7 10 L -58 0 L -7 -10 Z"
          fill="none"
        />
      </g>
    </svg>
  );
}

function GameTitle() {
  const [visible, setVisible] = useState(false);

  return (
    <div
      className="relative z-20 mx-auto mt-2 w-fit"
      onMouseLeave={() => setVisible(false)}
      onBlur={() => setVisible(false)}
      onKeyDown={(event) => {
        if (event.key === 'Escape') setVisible(false);
      }}
    >
      <h1 className="font-atlas text-[clamp(1.65rem,8.6vw,3rem)] leading-none font-bold tracking-wide text-[#faf6ed] drop-shadow-md">
        <button
          type="button"
          aria-describedby="title-note"
          className="cursor-help rounded focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#c79d52]"
          onMouseEnter={() => setVisible(true)}
          onFocus={() => setVisible(true)}
          onClick={() => setVisible(true)}
        >
          THE PUBLIC CITY
        </button>
      </h1>
      <div
        hidden={!visible}
        role="tooltip"
        id="title-note"
        className="absolute left-1/2 top-full w-[min(36rem,88vw)] -translate-x-1/2 pt-3 text-left"
      >
        <div className="rounded-lg border border-[#977844] bg-[#171d24] px-5 py-4 text-sm leading-relaxed text-[#efe4cd] shadow-xl">
          <div className="font-mono-data mb-1 text-[11px] uppercase tracking-widest text-[#d6ad63]">
            Why this title?
          </div>
          In <cite>The Private City</cite> (1968), Sam Bass Warner Jr. showed how the pursuit of
          private gain shaped Philadelphia and left public needs unmet. <cite>The Public City</cite>{' '}
          turns his title around. As Steward, can you build a city where every neighborhood shares
          in its prosperity?
        </div>
      </div>
    </div>
  );
}

/** How hard the city will be, in the words the rules themselves use. */
function DifficultyPicker({ value, onPick }: { value: Difficulty; onPick: (d: Difficulty) => void }) {
  return (
    <fieldset className="text-[#e6dcc8]">
      <legend className="sr-only">How hard should it be?</legend>
      <div className="grid grid-cols-3 overflow-hidden rounded border border-[#7c6641]">
        {(Object.keys(DIFFICULTY) as Difficulty[]).map((d) => (
          <label
            key={d}
            className="cursor-pointer py-1.5 text-center text-sm font-semibold text-[#dfd3bc] hover:bg-[#28313c] has-checked:bg-[#dfc185] has-checked:text-[#1c1712] has-focus-visible:outline-2 has-focus-visible:-outline-offset-2 has-focus-visible:outline-[#faf6ed]"
          >
            <input type="radio" name="difficulty" value={d} checked={d === value} onChange={() => onPick(d)} className="sr-only" />
            {DIFFICULTY[d].label}
          </label>
        ))}
      </div>
      <p aria-live="polite" className="mt-1.5 min-h-[2.6em] text-[13px] leading-snug">{DIFFICULTY[value].promise}</p>
    </fieldset>
  );
}

export function TitleMenu({
  saveSummary,
  initialStage = 'menu',
  onResume,
  onLaunchEra,
  onOpenLoad,
  onOpenCodex,
  onOpenSettings,
  musicEnabled,
  onToggleMusic,
  onInspectMedia,
  desktop,
}: TitleMenuProps) {
  const [difficulty, setDifficulty] = useState<Difficulty>('normal');
  const eras = ERA_PRESENTATION_LIST.filter((e) => !desktop?.lastYear || e.startYear < desktop.lastYear);
  const [stage, setStage] = useState<'menu' | 'select-era'>(initialStage);
  const [selectedEraId, setSelectedEraId] = useState<EraId>(saveSummary.eraId);
  const [hoveredCmd, setHoveredCmd] = useState<string>(
    saveSummary.hasSavedGame ? 'resume' : 'play',
  );

  const selectedEra = getEraPresentation(selectedEraId);
  const selectedPalette = ERA_ACCENT_PALETTE[selectedEra.id];

  const inspectGuidePortrait = (era: EraPresentation) => {
    onInspectMedia?.({
      src: era.guide.portraitSrc,
      alt: era.guide.portraitAlt,
      title: era.guide.name,
      subtitle: `Era ${era.roman} Guide · ${era.guide.dates} · ${era.guide.role}`,
      caption: era.guide.quote,
      credit: `Historical guide for Era ${era.roman}: ${era.title} (${era.yearsLabel}).`,
    });
  };

  const inspectEraArtwork = (era: EraPresentation) => {
    onInspectMedia?.({
      src: era.backdropSrc,
      alt: `${era.title} illustration`,
      title: `Era ${era.roman}: ${era.title}`,
      subtitle: `${era.eyebrow} · ${era.yearsLabel}`,
      caption: era.description,
      credit: era.prologueSlides[0]
        ? `${era.prologueSlides[0].title} (${era.prologueSlides[0].eraBadge})`
        : `Historical plate for Era ${era.roman} (${era.yearsLabel}).`,
    });
  };

  const cmdHelp: Record<string, string> = {
    play: 'Write a law in your own words. See who gains and who loses, then move the years on and watch people live with it.',
    resume: saveSummary.hasSavedGame
      ? `Go back to Philadelphia in ${saveSummary.year}, just as you left it.`
      : 'Begin in Philadelphia in 1682.',
    'new-game':
      'Start in 1682, 1854, 1938 or 1980, and choose how hard it should be.',
    load: 'Open a city you saved, or bring one in from a file.',
    codex:
      'The records, books and photographs behind the history in this game.',
    settings: 'Adjust the theme, sound, tutorial and other preferences.',
    music: musicEnabled
      ? 'Pause the soundtrack in the menu and during play. Sound effects and narration have separate controls.'
      : 'Play the soundtrack in the menu and during play. Adjust the volume in Settings.',
  };

  return (
    <div
      data-testid="title-menu"
      className="fixed left-0 top-0 z-40 h-dvh w-screen overflow-hidden bg-[#12161b] text-[#f5efe2]"
    >
      <img
        src={selectedEra.backdropSrc}
        alt=""
        className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-38 transition-opacity duration-500"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_50%_35%,rgba(22,33,44,0.52),rgba(10,12,16,0.92))]"
      />
      <CartographicPeninsulaSvg
        accentHex={selectedPalette.accentHex}
        brassHex={selectedPalette.brassHex}
      />

      {stage === 'menu' && (
        <div className="relative z-10 flex h-full flex-col items-center justify-center px-6 pb-10">
          <div className="mb-8 text-center">
            <div className="font-mono-data text-[11px] uppercase tracking-[0.3em] text-[#cbb894]">
              Philadelphia · 1682–2050
            </div>
            <GameTitle />
            <div className="mx-auto my-3 h-px w-64 bg-gradient-to-r from-transparent via-[#c79d52] to-transparent" />
            <p className="font-atlas text-lg italic text-balance text-[#dfd3bc]">
              Write any law you like. Watch Philadelphia live with it.
            </p>
          </div>

          <div className="relative flex w-full max-w-3xl items-start justify-center gap-6">
            <nav
              aria-label="Main Menu Rail"
              className="w-80 rounded-lg border border-[#7c6641]/70 bg-[#171d24]/92 p-3 shadow-2xl backdrop-blur-md"
            >
              {saveSummary.hasSavedGame && (
                <>
                  <button
                    type="button"
                    data-testid="title-resume"
                    onMouseEnter={() => setHoveredCmd('resume')}
                    onFocus={() => setHoveredCmd('resume')}
                    onClick={onResume}
                    className="w-full rounded border border-[#c79d52]/65 bg-[#243d32]/90 px-4 py-2.5 text-left transition-colors hover:bg-[#2c4c3e] cursor-pointer"
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-atlas text-sm font-bold tracking-wide text-[#faf6ed]">
                        Resume Game
                      </span>
                      <span className="rounded bg-[#13221b] px-1.5 py-0.5 font-mono-data text-[11px] text-[#d4e7da]">
                        {saveSummary.year} · T{saveSummary.turn}
                      </span>
                    </div>
                    <div className="mt-0.5 truncate text-[11px] text-[#cfe0d5]">
                      Era {saveSummary.eraRoman} · {saveSummary.archetype}
                    </div>
                  </button>
                  <div className="my-2 h-px bg-[#4a4134]/70" />
                </>
              )}

              {!saveSummary.hasSavedGame && (
                <button
                  type="button"
                  data-testid="title-play"
                  onMouseEnter={() => setHoveredCmd('play')}
                  onFocus={() => setHoveredCmd('play')}
                  onClick={() => onLaunchEra('era1', true, difficulty)}
                  className="flex w-full items-center justify-between rounded border border-[#c79d52]/65 bg-[#243d32] px-4 py-3 text-left text-[#faf6ed] hover:bg-[#2c4c3e] cursor-pointer"
                >
                  <span>
                    <strong className="font-atlas text-lg">Play from 1682</strong>
                    <span className="block text-xs text-[#d4e7da]">Learn as you play</span>
                  </span>
                  <span aria-hidden="true" className="text-xl text-[#e4c183]">→</span>
                </button>
              )}
              {!saveSummary.hasSavedGame && (
                <div className="mt-3 px-1"><DifficultyPicker value={difficulty} onPick={setDifficulty} /></div>
              )}
              <button
                type="button"
                data-testid="title-new-game"
                onMouseEnter={() => setHoveredCmd('new-game')}
                onFocus={() => setHoveredCmd('new-game')}
                onClick={() => setStage('select-era')}
                className={`mt-1 flex w-full items-center justify-between rounded px-4 py-2 text-left text-sm font-medium transition-colors cursor-pointer ${
                  hoveredCmd === 'new-game' ? 'bg-[#28313c] text-[#faf6ed]' : 'text-[#d8ccb7] hover:bg-[#222933]'
                }`}
              >
                <span className="font-atlas tracking-wide">{saveSummary.hasSavedGame ? 'New Game' : 'Choose an era'}</span>
                <span aria-hidden="true" className="text-xs text-[#c79d52]">
                  ›
                </span>
              </button>

              {[
                { id: 'load', label: 'Load Game', action: onOpenLoad },
                { id: 'codex', label: 'Sources Codex', action: onOpenCodex },
              ].map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onMouseEnter={() => setHoveredCmd(item.id)}
                  onFocus={() => setHoveredCmd(item.id)}
                  onClick={item.action}
                  className={`mt-1 flex w-full items-center justify-between rounded px-4 py-2 text-left text-sm font-medium transition-colors cursor-pointer ${
                    hoveredCmd === item.id
                      ? 'bg-[#28313c] text-[#faf6ed]'
                      : 'text-[#d8ccb7] hover:bg-[#222933]'
                  }`}
                >
                  <span className="font-atlas tracking-wide">{item.label}</span>
                  <span aria-hidden="true" className="text-xs text-[#c79d52]">
                    ›
                  </span>
                </button>
              ))}
              <div className="mt-1 flex items-center gap-2">
                <button
                  type="button"
                  onMouseEnter={() => setHoveredCmd('settings')}
                  onFocus={() => setHoveredCmd('settings')}
                  onClick={onOpenSettings}
                  className="flex flex-1 items-center justify-between rounded px-4 py-2 text-sm font-medium text-[#d8ccb7] hover:bg-[#28313c] focus-visible:bg-[#28313c] cursor-pointer"
                >
                  <span className="font-atlas tracking-wide">Settings</span>
                  <span aria-hidden="true" className="text-xs text-[#c79d52]">›</span>
                </button>
                <button
                  type="button"
                  aria-label="Music"
                  aria-pressed={musicEnabled}
                  onMouseEnter={() => setHoveredCmd('music')}
                  onFocus={() => setHoveredCmd('music')}
                  onClick={onToggleMusic}
                  className="flex items-center justify-center gap-1.5 min-w-24 rounded border border-[#7c6641] py-2 text-xs font-semibold text-[#dfd3bc] aria-pressed:bg-[#243d32] aria-pressed:text-[#e6f1ea] hover:border-[#edca84] cursor-pointer"
                >
                  <span aria-hidden="true" className="text-sm leading-none text-[#edca84]">♫</span>
                  Music {musicEnabled ? 'On' : 'Off'}
                </button>
              </div>
              {desktop && (
                <div className="mt-1 flex items-center gap-2 border-t border-[#4a4134]/70 pt-1">
                  <button
                    type="button"
                    aria-pressed={desktop.fullscreen}
                    onClick={desktop.toggleFullscreen}
                    className="flex-1 rounded px-4 py-2 text-left font-atlas text-sm font-medium tracking-wide text-[#d8ccb7] hover:bg-[#28313c] focus-visible:bg-[#28313c] cursor-pointer"
                  >
                    Full screen {desktop.fullscreen ? 'On' : 'Off'}
                  </button>
                  <button
                    type="button"
                    onClick={desktop.quit}
                    className="min-w-24 rounded px-4 py-2 font-atlas text-sm font-medium tracking-wide text-[#d8ccb7] hover:bg-[#28313c] focus-visible:bg-[#28313c] cursor-pointer"
                  >
                    Quit
                  </button>
                </div>
              )}
            </nav>

            <div className="hidden md:block w-72 rounded-lg border border-[#5d503c]/70 bg-[#151a20]/88 p-4 shadow-xl backdrop-blur-md">
              <div className="font-mono-data text-[11px] uppercase tracking-widest text-[#c79d52]">
                Your next move
              </div>
              <p className="mt-2 text-xs leading-relaxed text-[#e6dcc8]">
                {cmdHelp[hoveredCmd]}
              </p>
            </div>
          </div>
        </div>
      )}

      {stage === 'select-era' && (
        <div className="relative z-10 mx-auto flex h-full max-w-6xl items-center p-2 md:px-6 md:py-4">
          <div
            data-testid="title-era-frame"
            className="flex max-h-full md:h-[min(700px,calc(100dvh-32px))] w-full flex-col overflow-auto rounded-xl border border-[#7c6641]/75 bg-[#151a21]/94 shadow-2xl backdrop-blur-md"
          >
            <div className="shrink-0 flex flex-wrap items-center justify-between gap-3 border-b border-[#3a362f] px-5 py-3">
              <div>
                <div className="hidden md:block font-mono-data text-[11px] uppercase tracking-[0.22em] text-[#c79d52]">
                  Four stretches of one long story
                </div>
                <h2 className="font-atlas text-lg md:text-xl font-bold text-[#faf6ed]">
                  Choose an era
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setStage('menu')}
                className="rounded border border-[#6e604b] bg-[#212730] px-3 py-1.5 text-xs font-semibold text-[#e6dcc8] hover:bg-[#2b3340] cursor-pointer"
              >
                ← Back to Menu
              </button>
            </div>

            <div className="grid md:flex-1 md:min-h-0 grid-cols-12">
              <aside className="col-span-12 md:col-span-4 flex flex-col md:overflow-y-auto border-r border-[#3a362f] bg-[#12161c]/95 p-3.5 gap-2.5">
                {eras.map((era) => {
                  const active = era.id === selectedEra.id;
                  return (
                    <div
                      key={era.id}
                      className={`relative w-full rounded-lg border transition-all ${
                        active
                          ? 'border-[#d6ae63] bg-[#202731] shadow-md ring-1 ring-[#d6ae63]/55'
                          : 'border-[#332e27] bg-[#171c23] hover:border-[#7c6641]'
                      }`}
                    >
                      <button
                        type="button"
                        data-testid={`era-option-${era.id}`}
                        aria-pressed={active}
                        aria-label={`Era ${era.roman}: ${era.startYear} — ${era.title}, Guide: ${era.guide.name}`}
                        onClick={() => setSelectedEraId(era.id)}
                        className="absolute inset-0 z-0 rounded-lg cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#d6ae63]"
                      />
                      <div className="pointer-events-none relative z-10 p-2.5 text-left">
                        <div className="flex items-center gap-2.5">
                          <div className="pointer-events-auto shrink-0">
                            <GuideMedallion
                              era={era}
                              size="sm"
                              testId={`era-option-portrait-${era.id}`}
                              ariaLabel={`View ${era.guide.name} portrait larger`}
                              onClick={
                                onInspectMedia
                                  ? () => {
                                      setSelectedEraId(era.id);
                                      inspectGuidePortrait(era);
                                    }
                                  : undefined
                              }
                            />
                          </div>
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center justify-between gap-1">
                              <span className="font-mono-data text-[11px] font-semibold uppercase tracking-wider text-[#d6ae63]">
                                Era {era.roman}
                              </span>
                              <span className="font-mono-data text-[11px] text-[#b8aa93]">
                                {era.yearsLabel}
                              </span>
                            </div>
                            <div className="truncate font-atlas text-sm font-bold text-[#faf6ed]">
                              {era.roman}. {era.startYear} — {era.title}
                            </div>
                            <div className="truncate text-[11px] text-[#cbb894]">
                              Guide: {era.guide.name}
                            </div>
                          </div>
                        </div>
                        <p className="mt-1.5 hidden md:line-clamp-2 text-[11px] leading-snug text-[#c8bfae]">
                          {era.subtitle}
                        </p>
                      </div>
                    </div>
                  );
                })}
              </aside>

              <section className="relative col-span-12 md:col-span-8 flex flex-col md:overflow-auto bg-[#14181f]">
                {/* Unobstructed era artwork header */}
                <button
                  type="button"
                  data-testid="title-era-artwork-btn"
                  aria-label={`View Era ${selectedEra.roman}: ${selectedEra.title} illustration larger`}
                  title="Click to inspect full illustration"
                  onClick={() => inspectEraArtwork(selectedEra)}
                  className="group relative hidden md:block h-[180px] w-full shrink-0 overflow-hidden border-b border-[#3a362f] text-left cursor-zoom-in focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#d6ae63]"
                >
                  <img
                    data-testid="title-era-artwork"
                    src={selectedEra.backdropSrc}
                    alt={`${selectedEra.title} illustration`}
                    style={{ objectPosition: selectedEra.backdropPosition }}
                    className="h-full w-full object-cover opacity-100 transition-transform duration-300 group-hover:scale-[1.02]"
                  />
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 bg-gradient-to-b from-[#12161c]/55 via-transparent to-transparent"
                  />
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#14181f] via-[#14181f]/35 to-transparent"
                  />

                  <span className="pointer-events-none absolute left-4 top-3 z-10 rounded border border-[#8e7448]/75 bg-[#12161c]/75 px-2 py-0.5 font-mono-data text-[11px] text-[#f3ead7] opacity-80 transition-opacity group-hover:opacity-100 backdrop-blur-xs">
                    Inspect Plate
                  </span>

                  <div className="absolute right-4 top-3 z-10 flex max-w-[260px] flex-wrap justify-end gap-1.5">
                    {[
                      selectedEra.startingTreasuryLabel,
                      selectedEra.inflectionCountLabel,
                    ].map((chip) => (
                      <span
                        key={chip}
                        className="rounded border border-[#8e7448]/80 bg-[#12161c]/80 px-2 py-0.5 font-mono-data text-[11px] text-[#f3ead7] shadow-sm backdrop-blur-xs"
                      >
                        {chip}
                      </span>
                    ))}
                  </div>

                  <div className="absolute inset-x-5 bottom-3 z-10">
                    <div className="truncate font-mono-data text-[11px] uppercase tracking-[0.2em] text-[#f1d496] drop-shadow">
                      {selectedEra.eyebrow}
                    </div>
                    <h3 className="mt-0.5 truncate font-atlas text-3xl font-bold text-[#faf6ed] drop-shadow-md">
                      Era {selectedEra.roman}: {selectedEra.title}
                    </h3>
                    <p className="truncate text-xs text-[#f0e7d5] drop-shadow">
                      {selectedEra.subtitle}
                    </p>
                  </div>
                </button>

                {/* Fixed-slot body preventing vertical shift when switching eras */}
                <div className="flex-1 flex flex-col px-5 pb-4 pt-3">
                  <div
                    data-testid="title-guide-card"
                    className="min-h-[116px] hidden md:flex flex-col justify-between rounded-lg border border-[#7c6641]/75 bg-[#171c24]/95 px-4 py-3"
                  >
                    <div className="flex items-center gap-3.5">
                      <GuideMedallion
                        era={selectedEra}
                        size="md"
                        testId="title-guide-portrait-btn"
                        ariaLabel={`View ${selectedEra.guide.name} portrait larger`}
                        onClick={
                          onInspectMedia
                            ? () => inspectGuidePortrait(selectedEra)
                            : undefined
                        }
                      />
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-mono-data text-[11px] uppercase tracking-wider text-[#dfc185]">
                            Era Guide · {selectedEra.guide.dates}
                          </span>
                          <span className="text-[11px] text-[#cbb894]">
                            {selectedEra.guide.role}
                          </span>
                        </div>
                        <div className="font-atlas text-lg font-bold text-[#faf6ed]">
                          {selectedEra.guide.name}
                        </div>
                        <blockquote className="mt-1 font-atlas text-xs italic leading-snug text-[#efe6d4]">
                          {selectedEra.guide.quote}
                        </blockquote>
                      </div>
                    </div>
                  </div>

                  <p className="hidden md:block mt-2.5 min-h-[54px] text-xs leading-relaxed text-[#e2d8c5]">
                    {selectedEra.description}
                  </p>

                  <div
                    data-testid="title-era-inflections"
                    className="mt-2.5 hidden md:grid grid-cols-3 gap-2.5"
                  >
                    {selectedEra.inflectionPreviews.map((inf) => (
                      <div
                        key={inf.year}
                        className="flex flex-col rounded border border-[#4c4233] bg-[#161b22]/92 p-2.5 text-[11px]"
                      >
                        <div className="font-mono-data font-bold text-[#dfc185]">
                          {inf.year}
                        </div>
                        <div className="font-semibold text-[#faf6ed]">
                          {inf.title}
                        </div>
                        <div className="mt-0.5 text-[11px] text-[#c7baa3]">
                          {inf.summary}
                        </div>
                      </div>
                    ))}
                  </div>

                  <div className="mt-auto grid gap-3 border-t border-[#3a362f] pt-3 md:grid-cols-[minmax(0,1fr)_auto] md:items-center">
                    <div className="max-w-sm"><DifficultyPicker value={difficulty} onPick={setDifficulty} /></div>
                    <div className="grid gap-1.5 justify-items-stretch text-center">
                      <button
                        type="button"
                        data-testid="launch-era-button"
                        onClick={() => onLaunchEra(selectedEra.id, true, difficulty)}
                        style={{ backgroundColor: selectedPalette.accentHex }}
                        className="rounded border border-[#d6ae63] px-7 py-2.5 font-atlas text-lg font-bold text-[#faf6ed] shadow-xl hover:brightness-110 cursor-pointer"
                      >
                        Begin in {selectedEra.startYear} →
                      </button>
                      <button
                        type="button"
                        onClick={() => onLaunchEra(selectedEra.id, false, difficulty)}
                        className="py-1 text-[13px] text-[#dfc185] underline underline-offset-4 hover:text-[#faf6ed] cursor-pointer"
                      >
                        or start in the full Atlas
                      </button>
                    </div>
                  </div>
                </div>
              </section>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
