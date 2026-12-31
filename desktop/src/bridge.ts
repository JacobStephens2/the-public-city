/**
 * What the desktop game adds to the page as `window.publicCityDesktop`.
 * It is absent in a browser, so web code must check for it first. Types only:
 * importing this file adds nothing to the web bundle.
 */
export interface PublicCityDesktop {
  /** Game version, e.g. "0.1.0". */
  version: string;
  platform: 'windows' | 'mac' | 'linux';
  /** Set in the demo. The city stops after this year. */
  demo?: { lastYear: number };
  saves: DesktopSaves;
  quit(): Promise<void>;
  /** Resolves to the state the window ended up in. */
  setFullscreen(on: boolean): Promise<boolean>;
  isFullscreen(): Promise<boolean>;
  /** Present only when the game was started by Steam and Steam answered. */
  steam?: {
    /** Unlocks an achievement by its id in `achievements.ts`. Safe to repeat. */
    unlock(id: string): Promise<void>;
  };
}

/**
 * Save files, one per slot. A slot is 1-64 of a-z, 0-9, `-` and `_`.
 * `autosave` is the running game; named saves are `slot-...`.
 */
export interface DesktopSaves {
  list(): Promise<SaveFile[]>;
  /** The saved JSON text, or null if there is no such slot. */
  read(slot: string): Promise<string | null>;
  /** Replaces the slot in one step. Rejects text that is not JSON. */
  write(slot: string, json: string): Promise<void>;
  remove(slot: string): Promise<void>;
}

export interface SaveFile {
  slot: string;
  bytes: number;
  /** ISO time of the last write. */
  changed: string;
}

declare global {
  interface Window {
    publicCityDesktop?: PublicCityDesktop;
  }
}
