import { closeSync, copyFileSync, fsyncSync, mkdirSync, openSync, readFileSync, readdirSync, renameSync, rmSync, statSync, writeSync } from 'node:fs';
import { join } from 'node:path';
import type { SaveFile } from './bridge';

export const MAX_SAVE_BYTES = 64 * 1024 * 1024;

export interface SaveFolder {
  list(): SaveFile[];
  /** The slot's text. Falls back to the backup if the file is damaged. */
  read(slot: string): string | null;
  write(slot: string, json: string): void;
  remove(slot: string): void;
}

/**
 * One JSON file per slot in `dir`, which is safe to hand to Steam Cloud: it
 * only ever holds whole, finished files. The last good copy of each slot goes
 * to `backupDir`, which stays on this computer.
 *
 * Calls are synchronous so that a save made while the game is closing is on
 * disk before the process ends.
 */
export function openSaveFolder(dir: string, backupDir: string): SaveFolder {
  mkdirSync(dir, { recursive: true });
  mkdirSync(backupDir, { recursive: true });
  const main = (slot: string) => join(dir, `${checkSlot(slot)}.json`);
  const backup = (slot: string) => join(backupDir, `${checkSlot(slot)}.json`);

  return {
    list() {
      return readdirSync(dir)
        .filter((name) => name.endsWith('.json') && isSlot(name.slice(0, -5)))
        .sort()
        .map((name) => {
          const { size, mtime } = statSync(join(dir, name));
          return { slot: name.slice(0, -5), bytes: size, changed: mtime.toISOString() };
        });
    },

    read(slot) {
      const text = readText(main(slot));
      // No file means the slot was deleted, perhaps on another computer.
      if (text === null || isJson(text)) return text;
      const spare = readText(backup(slot));
      return spare !== null && isJson(spare) ? spare : null;
    },

    write(slot, json) {
      if (Buffer.byteLength(json) > MAX_SAVE_BYTES) throw new Error('That save is too large.');
      if (!isJson(json)) throw new Error('A save must be JSON.');
      const path = main(slot);
      const current = readText(path);
      if (current === json) return;
      if (current !== null && isJson(current)) {
        copyFileSync(path, `${backup(slot)}.tmp`);
        renameSync(`${backup(slot)}.tmp`, backup(slot));
      }
      // Outside `dir`, so a half-written file is never picked up by Steam Cloud.
      const draft = `${backup(slot)}.new`;
      const file = openSync(draft, 'w');
      try {
        writeSync(file, json);
        fsyncSync(file);
      } finally {
        closeSync(file);
      }
      renameSync(draft, path);
    },

    remove(slot) {
      const path = main(slot);
      const text = readText(path);
      if (text === null) return;
      if (isJson(text)) renameSync(path, backup(slot));
      else rmSync(path);
    },
  };
}

export function isSlot(slot: unknown): slot is string {
  return typeof slot === 'string' && /^[a-z0-9][a-z0-9_-]{0,63}$/.test(slot) && !/^(con|prn|aux|nul|com\d|lpt\d)$/.test(slot);
}

function checkSlot(slot: string): string {
  if (!isSlot(slot)) throw new Error('That is not a save slot name.');
  return slot;
}

function readText(path: string): string | null {
  try {
    return readFileSync(path, 'utf8');
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'ENOENT') return null;
    throw error;
  }
}

function isJson(text: string): boolean {
  try {
    const value: unknown = JSON.parse(text);
    return typeof value === 'object' && value !== null;
  } catch {
    return false;
  }
}
