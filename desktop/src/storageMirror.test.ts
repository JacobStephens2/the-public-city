import { beforeEach, describe, expect, it } from 'vitest';
import { AUTOSAVE_KEY, NAMED_SAVES_KEY, createStorageMirror, type MirrorFiles } from './storageMirror';

class FakeStorage {
  private map = new Map<string, string>();
  constructor(private limit = Infinity) {}
  get length() {
    return this.map.size;
  }
  key(i: number) {
    return [...this.map.keys()][i] ?? null;
  }
  getItem(key: string) {
    return this.map.get(key) ?? null;
  }
  setItem(key: string, value: string) {
    if (value.length > this.limit) throw new Error('QuotaExceededError');
    this.map.set(key, value);
  }
  removeItem(key: string) {
    this.map.delete(key);
  }
}

let files: MirrorFiles;
function open(store: FakeStorage) {
  const mirror = createStorageMirror(store, {
    write: (slot, json) => void (files.saves[slot] = json),
    remove: (slot) => void delete files.saves[slot],
    settings: (values) => void (files.settings = values),
  });
  mirror.seed(files);
  return mirror;
}
const save = (id: string, savedAt: string) => ({ id, savedAt, name: id });

beforeEach(() => {
  files = { saves: {}, settings: {} };
});

describe('storage mirror', () => {
  it('carries a game from one start to the next', () => {
    const first = new FakeStorage();
    const mirror = open(first);
    first.setItem(AUTOSAVE_KEY, '{"state":{"year":1684}}');
    first.setItem(NAMED_SAVES_KEY, JSON.stringify([save('slot-2-b', '2026-02'), save('slot-1-a', '2026-01')]));
    first.setItem('color-scheme', 'dark');
    mirror.sync();
    expect(Object.keys(files.saves).sort()).toEqual(['autosave', 'slot-1-a', 'slot-2-b']);
    expect(files.settings).toEqual({ 'color-scheme': 'dark' });

    const second = new FakeStorage();
    open(second).sync();
    for (const key of [AUTOSAVE_KEY, NAMED_SAVES_KEY, 'color-scheme']) expect(second.getItem(key)).toBe(first.getItem(key));
  });

  it('writes only what changed, and deletes what the player deleted', () => {
    files.saves = { autosave: '{}', 'slot-1': JSON.stringify(save('slot-1', '1')), 'slot-2': JSON.stringify(save('slot-2', '2')) };
    const before = { ...files.saves };
    const store = new FakeStorage();
    const mirror = open(store);
    mirror.sync();
    expect(files.saves).toEqual(before);
    store.setItem(NAMED_SAVES_KEY, JSON.stringify([save('slot-2', '2')]));
    store.removeItem(AUTOSAVE_KEY);
    mirror.sync();
    expect(Object.keys(files.saves)).toEqual(['slot-2']);
  });

  it('keeps saves on disk that do not fit in browser storage', () => {
    files.saves = { 'slot-1': JSON.stringify(save('slot-1', '1')), 'slot-2': JSON.stringify(save('slot-2', '2')) };
    const store = new FakeStorage(60);
    const mirror = open(store);
    expect(JSON.parse(store.getItem(NAMED_SAVES_KEY) ?? '')).toEqual([save('slot-2', '2')]);
    store.setItem(NAMED_SAVES_KEY, '[]');
    mirror.sync();
    expect(Object.keys(files.saves)).toEqual(['slot-1']);
  });

  it('leaves the files alone if the page writes nonsense', () => {
    files.saves = { 'slot-1': JSON.stringify(save('slot-1', '1')) };
    const store = new FakeStorage();
    const mirror = open(store);
    store.setItem(NAMED_SAVES_KEY, '[{');
    mirror.sync();
    expect(Object.keys(files.saves)).toEqual(['slot-1']);
  });
});
