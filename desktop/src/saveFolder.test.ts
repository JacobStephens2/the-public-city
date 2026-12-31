import { existsSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { openSaveFolder, type SaveFolder } from './saveFolder';

let home: string;
let saves: SaveFolder;
const file = (slot: string) => join(home, 'saves', `${slot}.json`);

beforeEach(() => {
  home = mkdtempSync(join(tmpdir(), 'saves-'));
  saves = openSaveFolder(join(home, 'saves'), join(home, 'backups'));
});
afterEach(() => rmSync(home, { recursive: true }));

describe('save folder', () => {
  it('keeps one file per slot and nothing else', () => {
    saves.write('autosave', '{"year":1682}');
    saves.write('autosave', '{"year":1684}');
    saves.write('slot-1', '{"year":1700}');
    expect(readdirSync(join(home, 'saves')).sort()).toEqual(['autosave.json', 'slot-1.json']);
    expect(saves.list().map(({ slot }) => slot)).toEqual(['autosave', 'slot-1']);
    expect(saves.read('autosave')).toBe('{"year":1684}');
  });

  it('goes back to the last good save when a file is damaged', () => {
    saves.write('autosave', '{"year":1682}');
    saves.write('autosave', '{"year":1684}');
    writeFileSync(file('autosave'), '{"year":16');
    expect(saves.read('autosave')).toBe('{"year":1682}');
  });

  it('never lets a damaged file replace the good backup', () => {
    saves.write('autosave', '{"year":1682}');
    saves.write('autosave', '{"year":1684}');
    writeFileSync(file('autosave'), '');
    saves.write('autosave', '{"year":1686}');
    writeFileSync(file('autosave'), '');
    expect(saves.read('autosave')).toBe('{"year":1682}');
  });

  it('does not bring back a slot deleted here or on another computer', () => {
    saves.write('slot-1', '{"a":1}');
    saves.write('slot-1', '{"a":2}');
    rmSync(file('slot-1'));
    expect(saves.read('slot-1')).toBeNull();
    saves.write('slot-2', '{"a":1}');
    saves.remove('slot-2');
    saves.remove('slot-2');
    expect(saves.read('slot-2')).toBeNull();
    expect(readFileSync(join(home, 'backups', 'slot-2.json'), 'utf8')).toBe('{"a":1}');
  });

  it('refuses names that leave the folder, reserved Windows names, and text that is not a save', () => {
    for (const slot of ['../x', 'a/b', 'A', '', '.', 'con', 'x'.repeat(65)]) expect(() => saves.write(slot, '{}')).toThrow();
    for (const text of ['', 'null', '3', '{"a":']) expect(() => saves.write('ok', text)).toThrow();
    expect(existsSync(file('ok'))).toBe(false);
  });
});
