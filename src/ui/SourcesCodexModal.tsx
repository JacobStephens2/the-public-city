import { useEffect, useMemo, useRef, useState } from 'react';
import { LENS_SOURCES, SOURCES_CODEX } from '../sim/sources';
import type { SociologicalLens, SourceCategory } from '../sim/types';

interface SourcesCodexModalProps {
  open: boolean;
  initialSourceId: string | null;
  initialLens?: SociologicalLens | null;
  onClose: () => void;
}

const CATEGORY_LABELS: { id: SourceCategory | 'all'; label: string }[] = [
  { id: 'all', label: 'All Sources' },
  { id: 'sociology', label: 'Sociological Theory' },
  { id: 'economics', label: 'Urban Economics & Models' },
  { id: 'flourishing', label: 'Human Flourishing' },
  { id: 'philadelphia-history', label: 'Philadelphia Primary History' },
  { id: 'game-design', label: 'Game Systems Precedents' },
];

const CATEGORY_COUNTS: Record<SourceCategory | 'all', number> = {
  all: SOURCES_CODEX.length,
  sociology: SOURCES_CODEX.filter((entry) => entry.category === 'sociology').length,
  economics: SOURCES_CODEX.filter((entry) => entry.category === 'economics').length,
  flourishing: SOURCES_CODEX.filter((entry) => entry.category === 'flourishing').length,
  'philadelphia-history': SOURCES_CODEX.filter(
    (entry) => entry.category === 'philadelphia-history',
  ).length,
  'game-design': SOURCES_CODEX.filter((entry) => entry.category === 'game-design').length,
};

const LENS_COUNTS: Record<SociologicalLens, number> = {
  flourishing: SOURCES_CODEX.filter((entry) =>
    LENS_SOURCES.flourishing.sourceIds.includes(entry.id),
  ).length,
  material: SOURCES_CODEX.filter((entry) =>
    LENS_SOURCES.material.sourceIds.includes(entry.id),
  ).length,
  cohesion: SOURCES_CODEX.filter((entry) =>
    LENS_SOURCES.cohesion.sourceIds.includes(entry.id),
  ).length,
  power: SOURCES_CODEX.filter((entry) =>
    LENS_SOURCES.power.sourceIds.includes(entry.id),
  ).length,
  sorting: SOURCES_CODEX.filter((entry) =>
    LENS_SOURCES.sorting.sourceIds.includes(entry.id),
  ).length,
};

export function SourcesCodexModal({
  open,
  initialSourceId,
  initialLens = null,
  onClose,
}: SourcesCodexModalProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const filterRef = useRef<HTMLInputElement>(null);
  const [category, setCategory] = useState<SourceCategory | 'all'>('all');
  const [selectedLens, setSelectedLens] = useState<SociologicalLens | null>(null);
  const [query, setQuery] = useState('');

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) {
      dialog.showModal();
      filterRef.current?.focus();
    } else if (!open && dialog.open) {
      dialog.close();
    }
  }, [open]);

  useEffect(() => {
    if (initialLens) {
      setCategory('all');
      setSelectedLens(initialLens);
      setQuery('');
    } else if (initialSourceId) {
      setCategory('all');
      setSelectedLens(null);
      const found = SOURCES_CODEX.find((s) => s.id === initialSourceId);
      setQuery(found ? found.author.split(' ')[0] : '');
    } else {
      setSelectedLens(null);
      setQuery('');
    }
  }, [initialSourceId, initialLens, open]);

  // Safari fallback for closedby="any" light dismiss via pointer bounds
  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog || 'closedBy' in HTMLDialogElement.prototype) return;

    const outside = (e: PointerEvent) => {
      const r = dialog.getBoundingClientRect();
      return (
        e.clientX < r.left ||
        e.clientX > r.right ||
        e.clientY < r.top ||
        e.clientY > r.bottom
      );
    };

    let pressedOutside = false;
    const onDown = (e: PointerEvent) => {
      pressedOutside = outside(e);
    };
    const onUp = (e: PointerEvent) => {
      if (pressedOutside && outside(e)) dialog.close();
    };
    dialog.addEventListener('pointerdown', onDown);
    dialog.addEventListener('pointerup', onUp);
    return () => {
      dialog.removeEventListener('pointerdown', onDown);
      dialog.removeEventListener('pointerup', onUp);
    };
  }, []);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const lensSourceIds = selectedLens ? LENS_SOURCES[selectedLens].sourceIds : null;
    return SOURCES_CODEX.filter((entry) => {
      if (lensSourceIds && !lensSourceIds.includes(entry.id)) return false;
      if (category !== 'all' && entry.category !== category) return false;
      if (!q) return true;
      return (
        entry.title.toLowerCase().includes(q) ||
        entry.author.toLowerCase().includes(q) ||
        entry.howUsedInSim.toLowerCase().includes(q) ||
        entry.citation.toLowerCase().includes(q)
      );
    });
  }, [category, selectedLens, query]);

  const activeLensMeta = selectedLens ? LENS_SOURCES[selectedLens] : null;

  return (
    <dialog
      ref={dialogRef}
      closedby="any"
      aria-labelledby="codex-title"
      onClose={() => {
        if (dialogRef.current) dialogRef.current.returnValue = '';
        onClose();
      }}
      className="m-auto max-w-4xl w-[94vw] max-h-[88vh] rounded-xl border border-[#8f7e63] bg-[#faf6ed] p-0 text-[#1f1c18] shadow-2xl open:flex open:flex-col"
    >
      <div className="flex items-start justify-between gap-4 border-b border-[#dcd1ba] px-6 py-4">
        <div>
          <div className="text-[11px] font-semibold uppercase tracking-widest text-[#7b5b34]">
            Primary Bibliography &amp; Theoretical Architecture
          </div>
          <h1 id="codex-title" className="font-atlas text-2xl font-bold">
            Sources Codex
          </h1>
          <p className="text-xs text-[#585046] mt-0.5">
            Every Sociological Lens, Cohort rule, Human Flourishing domain, and Philadelphia Inflection Point traces to primary sources below (full synthesis in{' '}
            <code className="rounded bg-[#ebe3d2] px-1">
              docs/research/sociological-city-games-and-models.md
            </code>
            ).
          </p>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="rounded border border-[#cfc3ab] bg-[#efe7d6] px-3 py-1 text-xs font-semibold hover:bg-[#e2d7c1] cursor-pointer"
        >
          Close
        </button>
      </div>

      <div className="border-b border-[#e2d7c1] bg-[#f4efe4] px-6 py-3 space-y-2">
        <div className="flex flex-wrap gap-1.5">
          {CATEGORY_LABELS.map((cat) => {
            const active = category === cat.id && !selectedLens;
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => {
                  setCategory(cat.id);
                  setSelectedLens(null);
                }}
                className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium cursor-pointer ${
                  active
                    ? 'bg-[#2c4c3e] text-[#faf6ed]'
                    : 'border border-[#cfc3ab] bg-[#faf6ed] text-[#3a332b] hover:bg-[#ebe3d2]'
                }`}
              >
                <span>{cat.label}</span>
                <span
                  className={`rounded-full px-1.5 py-0.5 font-mono-data text-[10px] leading-none tabular-nums ${
                    active
                      ? 'bg-black/25 text-[#faf6ed]'
                      : 'bg-[#ebe3d2] text-[#4a4238]'
                  }`}
                >
                  {CATEGORY_COUNTS[cat.id]}
                </span>
              </button>
            );
          })}
        </div>
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-[11px] font-semibold uppercase tracking-wide text-[#585046] mr-1">
            By Sociological Lens:
          </span>
          {(Object.entries(LENS_SOURCES) as [SociologicalLens, (typeof LENS_SOURCES)[SociologicalLens]][]).map(
            ([lensId, meta]) => {
              const active = selectedLens === lensId;
              return (
                <button
                  key={lensId}
                  type="button"
                  aria-pressed={active}
                  onClick={() => {
                    setCategory('all');
                    setSelectedLens((cur) => (cur === lensId ? null : lensId));
                  }}
                  className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-medium cursor-pointer ${
                    active
                      ? 'bg-[#2c4c3e] text-[#faf6ed]'
                      : 'border border-[#cfc3ab] bg-[#faf6ed] text-[#3a332b] hover:bg-[#ebe3d2]'
                  }`}
                >
                  <span>{meta.label}</span>
                  <span
                    className={`rounded-full px-1.5 py-0.5 font-mono-data text-[10px] leading-none tabular-nums ${
                      active
                        ? 'bg-black/25 text-[#faf6ed]'
                        : 'bg-[#ebe3d2] text-[#4a4238]'
                    }`}
                  >
                    {LENS_COUNTS[lensId]}
                  </span>
                </button>
              );
            },
          )}
        </div>
        <input
          ref={filterRef}
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Filter by thinker, historical event, or mechanic (e.g., Berger, Du Bois, Memmi, 1737)..."
          aria-label="Filter sources"
          className="w-full rounded border border-[#cfc3ab] bg-[#faf6ed] px-3 py-1.5 text-xs text-[#1f1c18]"
        />
        <div
          data-testid="codex-results-summary"
          className="text-[11px] text-[#585046]"
        >
          Showing {filtered.length} of {SOURCES_CODEX.length} primary sources
        </div>
      </div>

      <div className="overflow-y-auto px-6 py-4 space-y-3">
        {activeLensMeta && (
          <div className="rounded-lg border border-[#9cb9a8] bg-[#e6f1ea] px-3.5 py-2.5 text-xs flex flex-wrap items-center justify-between gap-2">
            <div>
              <div className="font-semibold text-[#1a3428]">
                {activeLensMeta.label} Lens · {activeLensMeta.theorists}
              </div>
              <div className="text-[#2c4c3e] mt-0.5">{activeLensMeta.description}</div>
            </div>
            <button
              type="button"
              onClick={() => setSelectedLens(null)}
              className="rounded border border-[#9cb9a8] bg-[#faf6ed] px-2 py-0.5 text-[11px] font-medium text-[#1a3428] cursor-pointer"
            >
              Show all
            </button>
          </div>
        )}
        {filtered.map((entry) => (
          <article
            key={entry.id}
            className="rounded-lg border border-[#dcd1ba] bg-[#f7f2e7] p-3.5 text-xs space-y-1.5"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-atlas text-sm font-bold text-[#1f1c18]">
                {entry.title}
              </h2>
              <span className="rounded bg-[#e5dcc9] px-2 py-0.5 text-[10px] font-semibold text-[#3a332b]">
                {entry.provenance}
              </span>
            </div>
            <div className="text-[#4a4238]">
              <strong>{entry.author}</strong> ({entry.year}) · {entry.citation}
            </div>
            <div className="text-[#2c4c3e]">
              <strong>In the simulation:</strong> {entry.howUsedInSim}
            </div>
            <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-[11px] text-[#615547]">
              <span>Identifier: {entry.identifier}</span>
              <a
                href={entry.url}
                target="_blank"
                rel="noreferrer"
                className="underline font-medium text-[#2c4c3e] hover:text-[#1f1c18]"
              >
                Open Primary Record ↗
              </a>
            </div>
          </article>
        ))}
        {filtered.length === 0 && (
          <p className="text-center text-xs text-[#6e6458] py-8">
            No sources match your filter.
          </p>
        )}
      </div>
    </dialog>
  );
}
