/**
 * Keeps the web game's `localStorage` and the save files in step, so the game
 * saves to real files without knowing it is on a desktop.
 *
 * The files are the truth. The page starts with empty storage; `seed` fills it
 * from the files before any game code runs, and `sync` writes back whatever
 * changed since.
 */
export const AUTOSAVE_KEY = 'the-public-city:save:v1';
export const NAMED_SAVES_KEY = 'the-public-city:slots:v1';
export const AUTOSAVE_SLOT = 'autosave';

export interface MirrorFiles {
  /** Slot name to JSON text. */
  saves: Record<string, string>;
  /** Every other storage key, as one object. */
  settings: Record<string, string>;
}

export interface MirrorTarget {
  write(slot: string, json: string): void;
  remove(slot: string): void;
  settings(values: Record<string, string>): void;
}

type Store = Pick<Storage, 'getItem' | 'setItem' | 'key' | 'length'>;
interface NamedSave {
  id: string;
  savedAt?: string;
}

export function createStorageMirror(store: Store, target: MirrorTarget) {
  let autosave: string | null = null;
  let namedRaw: string | null = null;
  let named = new Map<string, string>();
  let settings = '';

  const readSettings = () => {
    const values: Record<string, string> = {};
    for (let i = 0; i < store.length; i += 1) {
      const key = store.key(i);
      if (key && key !== AUTOSAVE_KEY && key !== NAMED_SAVES_KEY) values[key] = store.getItem(key) ?? '';
    }
    return values;
  };

  return {
    seed(files: MirrorFiles) {
      for (const [key, value] of Object.entries(files.settings)) store.setItem(key, value);
      const running = files.saves[AUTOSAVE_SLOT];
      if (running !== undefined) store.setItem(AUTOSAVE_KEY, running);

      const saves = Object.entries(files.saves)
        .filter(([slot]) => slot !== AUTOSAVE_SLOT)
        .map(([, json]) => JSON.parse(json) as NamedSave)
        .sort((a, b) => (b.savedAt ?? '').localeCompare(a.savedAt ?? ''));
      // Browser storage is small. Leave the oldest saves on disk if they do not fit.
      while (saves.length > 0) {
        try {
          store.setItem(NAMED_SAVES_KEY, JSON.stringify(saves));
          break;
        } catch {
          saves.pop();
        }
      }
      // Start from what the page can see, so a save it never saw is never "deleted".
      autosave = store.getItem(AUTOSAVE_KEY);
      namedRaw = store.getItem(NAMED_SAVES_KEY);
      named = parseNamed(namedRaw) ?? new Map();
      settings = JSON.stringify(readSettings());
    },

    sync() {
      const nextAutosave = store.getItem(AUTOSAVE_KEY);
      if (nextAutosave !== autosave) {
        autosave = nextAutosave;
        if (nextAutosave === null) target.remove(AUTOSAVE_SLOT);
        else target.write(AUTOSAVE_SLOT, nextAutosave);
      }

      const nextRaw = store.getItem(NAMED_SAVES_KEY);
      const nextNamed = nextRaw === namedRaw ? null : nextRaw === null ? new Map<string, string>() : parseNamed(nextRaw);
      namedRaw = nextRaw;
      if (nextNamed) {
        for (const [slot, json] of nextNamed) if (named.get(slot) !== json) target.write(slot, json);
        for (const slot of named.keys()) if (!nextNamed.has(slot)) target.remove(slot);
        named = nextNamed;
      }

      const values = readSettings();
      const nextSettings = JSON.stringify(values);
      if (nextSettings !== settings) {
        settings = nextSettings;
        target.settings(values);
      }
    },
  };
}

function parseNamed(raw: string | null): Map<string, string> | null {
  try {
    const list: unknown = JSON.parse(raw ?? '[]');
    if (!Array.isArray(list)) return null;
    return new Map(
      list
        .filter((save: unknown): save is NamedSave => typeof (save as NamedSave | null)?.id === 'string')
        .map((save) => [fileSlot(save.id), JSON.stringify(save)]),
    );
  } catch {
    return null;
  }
}

/** The game's own save id as a safe file name. */
function fileSlot(id: string): string {
  const safe = id.toLowerCase().replace(/[^a-z0-9_-]/g, '-');
  return (safe.startsWith('slot-') ? safe : `slot-${safe}`).slice(0, 64);
}
