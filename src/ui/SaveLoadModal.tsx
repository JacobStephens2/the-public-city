import { useEffect, useRef, useState, type ChangeEvent } from 'react';
import {
  deleteSaveSlot,
  loadSaveSlots,
  parseSaveFile,
  saveNamedSlot,
  serializeSaveFile,
  type SavedGameSnapshot,
  type SavedSlotEntry,
} from './storage';

interface SaveLoadModalProps {
  open: boolean;
  currentSnapshot: SavedGameSnapshot;
  lastSavedAt: string | null;
  onLoadSnapshot: (snapshot: SavedGameSnapshot) => void;
  onClose: () => void;
}

function formatSavedTime(iso: string | null): string {
  if (!iso) return 'Just now';
  try {
    return new Date(iso).toLocaleString([], {
      month: 'short',
      day: 'numeric',
      hour: 'numeric',
      minute: '2-digit',
    });
  } catch {
    return iso;
  }
}

/**
 * Save & Load Progress manager: confirms automatic browser persistence, lets
 * stewards bookmark named timelines, and exports/imports portable .json saves.
 */
export function SaveLoadModal({
  open,
  currentSnapshot,
  lastSavedAt,
  onLoadSnapshot,
  onClose,
}: SaveLoadModalProps) {
  const dialogRef = useRef<HTMLDialogElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const defaultName = `${currentSnapshot.state.year} · ${currentSnapshot.state.portrait.archetype} (Turn ${currentSnapshot.state.turn})`;
  const [slotName, setSlotName] = useState(defaultName);
  const [slots, setSlots] = useState<SavedSlotEntry[]>(() => loadSaveSlots());
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) {
      setSlotName(
        `${currentSnapshot.state.year} · ${currentSnapshot.state.portrait.archetype} (Turn ${currentSnapshot.state.turn})`,
      );
      setSlots(loadSaveSlots());
      setStatusMsg(null);
      setErrorMsg(null);
      dialog.showModal();
    } else if (!open && dialog.open) {
      dialog.close();
    }
  }, [
    open,
    currentSnapshot.state.year,
    currentSnapshot.state.turn,
    currentSnapshot.state.portrait.archetype,
  ]);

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

  if (!open) {
    return (
      <dialog
        ref={dialogRef}
        {...({ closedby: 'any' } as Record<string, string>)}
        onClose={onClose}
        aria-label="Save and Load Progress"
        className="hidden"
      />
    );
  }

  const handleCreateSlot = () => {
    const created = saveNamedSlot(slotName, currentSnapshot);
    setSlots(loadSaveSlots());
    setErrorMsg(null);
    setStatusMsg(`Saved "${created.name}".`);
  };

  const handleExportJson = () => {
    const json = serializeSaveFile(currentSnapshot);
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `the-public-city-${currentSnapshot.state.year}-turn-${currentSnapshot.state.turn}.json`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    setErrorMsg(null);
    setStatusMsg('Downloaded portable .json save file.');
  };

  const handleImportChange = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = parseSaveFile(text);
      if (!parsed) {
        setErrorMsg('That file is not a valid Public City save archive.');
        return;
      }
      setErrorMsg(null);
      onLoadSnapshot(parsed);
    } catch {
      setErrorMsg('Could not read the selected save file.');
    }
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
      aria-labelledby="save-load-title"
      className="m-auto w-[min(94vw,660px)] max-h-[90vh] flex flex-col overflow-hidden rounded-xl border-2 border-[#8f7e63] bg-[#faf6ed] p-0 text-[#1f1c18] shadow-2xl"
    >
      {/* Pinned Header */}
      <div className="shrink-0 flex items-center justify-between gap-4 border-b border-[#d6c9af] bg-[#efe7d6] px-5 py-3.5">
        <div>
          <div className="text-[10px] font-bold uppercase tracking-[0.14em] text-[#26473a]">
            Chronicle Persistence &amp; Portable Saves
          </div>
          <h2
            id="save-load-title"
            className="font-atlas text-xl font-bold text-[#1f1c18]"
          >
            Save &amp; Load Progress
          </h2>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="rounded border border-[#8f7e63] bg-[#faf6ed] px-3 py-1 text-xs font-semibold hover:bg-[#e5dcc9] cursor-pointer"
        >
          Close
        </button>
      </div>

      {/* Scrollable Body */}
      <div className="flex-1 min-h-0 overflow-y-auto px-5 py-4 space-y-4 bg-[#f5efe2] text-xs">
        {/* Auto-Save Assurance Banner */}
        <section className="rounded-lg border border-[#9cb9a8] bg-[#e9f2ec] p-3.5 space-y-1">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="font-semibold text-[#1a3428]">
              ✓ Auto-saved in this browser · {currentSnapshot.state.year} (Turn{' '}
              {currentSnapshot.state.turn})
            </span>
            <span className="font-mono-data text-[10px] text-[#26473a]">
              Last saved: {formatSavedTime(lastSavedAt)}
            </span>
          </div>
          <p className="text-[11px] text-[#26473a]/90 leading-relaxed">
            Every decree, turn, and tutorial step automatically persists across browser
            restarts and laptop shutdowns in local storage. Bookmark named checkpoints
            below, or export a portable <code>.json</code> file to resume on another
            device or at <strong>publiccity.stephens.page</strong>.
          </p>
        </section>

        {/* Save Checkpoint & Portable Export/Import */}
        <section className="rounded-lg border border-[#d6c9af] bg-[#faf6ed] p-3.5 space-y-2.5">
          <h3 className="text-[10px] font-bold uppercase tracking-wider text-[#585046]">
            Bookmark Current State or Export File
          </h3>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleCreateSlot();
            }}
            className="flex flex-wrap items-center gap-2"
          >
            <input
              type="text"
              aria-label="Save slot name"
              value={slotName}
              onChange={(e) => setSlotName(e.target.value)}
              className="min-w-[200px] flex-1 rounded border border-[#c8b89b] bg-[var(--paper-card)] text-[var(--ink-primary)] px-2.5 py-1.5 text-xs focus:border-[#26473a] focus:outline-none"
            />
            <button
              type="submit"
              className="rounded bg-[#26473a] px-3 py-1.5 text-xs font-semibold text-[#faf6ed] hover:bg-[#1d382d] cursor-pointer"
            >
              Save Slot
            </button>
          </form>

          <div className="flex flex-wrap items-center gap-2 pt-1 border-t border-[#efe7d6]">
            <button
              type="button"
              onClick={handleExportJson}
              className="rounded border border-[#8f7e63] bg-[#efe7d6] px-3 py-1.5 text-[11px] font-semibold text-[#1f1c18] hover:bg-[#e5dcc9] cursor-pointer"
            >
              Export Save (.json) ↓
            </button>
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="rounded border border-[#8f7e63] bg-[#faf6ed] px-3 py-1.5 text-[11px] font-semibold text-[#1f1c18] hover:bg-[#e5dcc9] cursor-pointer"
            >
              Import Save (.json) ↑
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept="application/json,.json"
              onChange={handleImportChange}
              className="hidden"
            />
          </div>

          {statusMsg && (
            <p className="text-[11px] font-medium text-[#26473a]">{statusMsg}</p>
          )}
          {errorMsg && (
            <p className="text-[11px] font-medium text-[#943724]">{errorMsg}</p>
          )}
        </section>

        {/* Saved Timelines List */}
        <section className="rounded-lg border border-[#d6c9af] bg-[#faf6ed] p-3.5 space-y-2">
          <div className="flex items-center justify-between">
            <h3 className="text-[10px] font-bold uppercase tracking-wider text-[#585046]">
              Saved Timelines ({slots.length}/8)
            </h3>
          </div>
          {slots.length === 0 ? (
            <p className="text-[11px] italic text-[#6e6457]">
              No named checkpoints saved yet. Use “Save Slot” above to keep multiple
              alternate histories side-by-side.
            </p>
          ) : (
            <div className="space-y-2">
              {slots.map((slot) => (
                <div
                  key={slot.id}
                  className="flex flex-wrap items-center justify-between gap-2 rounded border border-[#e2d7c1] bg-[#f8f3e8] px-3 py-2"
                >
                  <div className="min-w-0">
                    <div className="font-semibold text-[#1f1c18] truncate">
                      {slot.name}
                    </div>
                    <div className="text-[10.5px] text-[#585046] font-mono-data">
                      {slot.year} · Turn {slot.turn} · Flr {slot.meanFlourishing} (Floor{' '}
                      {slot.equityFloor}) · {formatSavedTime(slot.savedAt)}
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => onLoadSnapshot(slot.snapshot)}
                      className="rounded bg-[#26473a] px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-[#1d382d] cursor-pointer"
                    >
                      Load
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        const next = deleteSaveSlot(slot.id);
                        setSlots(next);
                        setStatusMsg(`Removed "${slot.name}".`);
                      }}
                      aria-label={`Delete saved timeline ${slot.name}`}
                      className="rounded border border-[#dfb2a3] bg-[#faf6ed] px-2 py-1 text-[11px] text-[#8c2f1b] hover:bg-[#f6e3dc] cursor-pointer"
                    >
                      Delete
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>

      {/* Pinned Footer */}
      <div className="shrink-0 flex justify-end border-t border-[#d6c9af] bg-[#efe7d6] px-5 py-3">
        <button
          type="button"
          onClick={onClose}
          className="rounded bg-[#26473a] px-4 py-1.5 text-xs font-semibold text-[#faf6ed] hover:bg-[#1d382d] cursor-pointer"
        >
          Back to Atlas
        </button>
      </div>
    </dialog>
  );
}
