import { contextBridge, ipcRenderer } from 'electron';
import type { PublicCityDesktop } from './bridge';
import { startController } from './controller';
import { createDesktopMenu } from './desktopMenu';
import type { AsyncCalls, SyncCalls } from './ipc';
import { createStorageMirror } from './storageMirror';

function now<K extends keyof SyncCalls>(call: K, ...args: Parameters<SyncCalls[K]>): ReturnType<SyncCalls[K]> {
  return ipcRenderer.sendSync(call, ...args) as ReturnType<SyncCalls[K]>;
}
function ask<K extends keyof AsyncCalls>(call: K, ...args: Parameters<AsyncCalls[K]>): Promise<ReturnType<AsyncCalls[K]>> {
  return ipcRenderer.invoke(call, ...args) as Promise<ReturnType<AsyncCalls[K]>>;
}

const { files, steam, ...about } = now('boot');

const mirror = createStorageMirror(window.localStorage, {
  write: (slot, json) => now('save', slot, json),
  remove: (slot) => now('remove', slot),
  settings: (values) => now('settings', values),
});
mirror.seed(files);
window.setInterval(mirror.sync, 1000);
window.addEventListener('pagehide', mirror.sync);
window.addEventListener('blur', mirror.sync);

const bridge: PublicCityDesktop = {
  ...about,
  saves: {
    list: () => ask('saves:list'),
    read: (slot) => ask('saves:read', slot),
    write: (slot, json) => ask('saves:write', slot, json),
    remove: (slot) => ask('saves:remove', slot),
  },
  quit: () => ask('quit'),
  setFullscreen: (on) => ask('setFullscreen', on),
  isFullscreen: () => ask('isFullscreen'),
  ...(steam ? { steam: { unlock: (id: string) => ask('unlock', id) } } : {}),
};
contextBridge.exposeInMainWorld('publicCityDesktop', bridge);

const menu = createDesktopMenu({ ...bridge, textSize: (next) => ask('textSize', next) });
window.addEventListener('keydown', (event) => {
  if (event.key === 'F10' && !event.repeat) menu.toggle();
});
startController({
  press: (key) => void ask('press', key),
  showKeyboard: ({ left, top, right, bottom }) => {
    // Steam counts screen pixels, which the text size changes.
    const scale = window.devicePixelRatio;
    void ask('showKeyboard', { left: left * scale, top: top * scale, right: right * scale, bottom: bottom * scale });
  },
  openMenu: menu.toggle,
});
