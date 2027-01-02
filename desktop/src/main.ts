import { BrowserWindow, Menu, app, dialog, ipcMain, protocol, session } from 'electron';
import { cpSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { earnedBy } from './achievements';
import { DEMO_LAST_YEAR, isPastDemo } from './demo';
import { GAME_ORIGIN, GAME_SCHEME, createGameHandler } from './gameProtocol';
import { openGameWindow } from './gameWindow';
import type { AsyncCalls, SyncCalls } from './ipc';
import { openSaveFolder } from './saveFolder';
import { connectSteam } from './steam';
import { AUTOSAVE_SLOT } from './storageMirror';

/** Set when the package is built. */
declare const IS_DEMO: boolean;

const FULL_NAME = 'The Public City';
const NAME = IS_DEMO ? `${FULL_NAME} Demo` : FULL_NAME;
// Steam Cloud has a name for each of these places. On Linux it knows the data folder, not ~/.config.
const base = process.platform === 'linux' ? process.env.XDG_DATA_HOME || join(app.getPath('home'), '.local', 'share') : app.getPath('appData');
const home = join(base, NAME);
app.setName(NAME);
app.setPath('userData', home);
// Chromium's own working files, kept apart from anything worth backing up.
app.setPath('sessionData', join(home, 'runtime'));
app.enableSandbox();
protocol.registerSchemesAsPrivileged([{ scheme: GAME_SCHEME, privileges: { standard: true, secure: true, supportFetchAPI: true, stream: true } }]);

// Left alone, Chromium's spelling checker fetches a dictionary from Google at every first start.
app.on('session-created', (created) => {
  created.setSpellCheckerLanguages([]);
  created.setSpellCheckerEnabled(false);
});

if (app.requestSingleInstanceLock()) void app.whenReady().then(start);
else app.quit();

function start(): void {
  if (!IS_DEMO) bringDemoSaves();
  const saves = openSaveFolder(join(home, 'saves'), join(home, 'backups'));
  const settings = openSaveFolder(join(home, 'settings'), join(home, 'backups', 'settings'));
  const steam = connectSteam(process.env, () => require('steamworks.js') as typeof import('steamworks.js'));
  const pastDemo = () => IS_DEMO && isPastDemo(saves.read(AUTOSAVE_SLOT) ?? '{}');

  // Nothing is kept in the browser's own storage: the save files are the only copy.
  const gameSession = session.fromPartition('game');
  gameSession.protocol.handle(GAME_SCHEME, createGameHandler(join(__dirname, 'game')));
  gameSession.setPermissionCheckHandler((_page, permission) => permission === 'fullscreen');
  gameSession.setPermissionRequestHandler((_page, permission, allow) => allow(permission === 'fullscreen'));
  // The game needs no network, so the page gets none.
  gameSession.webRequest.onBeforeRequest(({ url }, done) => done({ cancel: !/^(app|blob|data):/.test(url) }));

  setMenu();
  const { win, textSize, nextTextSize } = openGameWindow({
    session: gameSession,
    preload: join(__dirname, 'preload.cjs'),
    settings,
    startWindowed: process.argv.includes('--windowed'),
    onSteamDeck: process.env.SteamDeck === '1',
    icon: process.platform === 'linux' ? join(__dirname, 'icon.png') : undefined,
  });
  const show = (page: '' | 'demo-end.html') => void win.loadURL(`${GAME_ORIGIN}/${page}`);

  let warned = false;
  const save = (slot: string, json: string) => {
    try {
      saves.write(slot, json);
    } catch (error) {
      if (!warned) void dialog.showMessageBox(win, { type: 'warning', message: 'Your city could not be saved.', detail: `Check that this computer has free space, and that you can write to:\n${join(home, 'saves')}` });
      warned = true;
      throw error;
    }
    if (slot !== AUTOSAVE_SLOT) return;
    // The demo keeps quiet: the full game gives out what a carried-over city has earned.
    if (!IS_DEMO) steam.unlock(earnedBy(json));
    else if (isPastDemo(json)) setImmediate(() => show('demo-end.html'));
  };

  const syncCalls: SyncCalls = {
    boot: () => ({
      version: app.getVersion(),
      platform: process.platform === 'win32' ? 'windows' : process.platform === 'darwin' ? 'mac' : 'linux',
      ...(IS_DEMO ? { demo: { lastYear: DEMO_LAST_YEAR } } : {}),
      steam: steam.active,
      files: {
        saves: Object.fromEntries(saves.list().flatMap(({ slot }) => {
          const json = saves.read(slot);
          return json === null ? [] : [[slot, json]];
        })),
        settings: JSON.parse(settings.read('game') ?? '{}') as Record<string, string>,
      },
    }),
    save,
    remove: saves.remove,
    settings: (values) => settings.write('game', JSON.stringify(values)),
  };
  const asyncCalls: AsyncCalls = {
    'saves:list': saves.list,
    'saves:read': saves.read,
    'saves:write': save,
    'saves:remove': saves.remove,
    quit: () => app.quit(),
    setFullscreen: (on) => {
      win.setFullScreen(on === true);
      return on === true;
    },
    isFullscreen: () => win.isFullScreen(),
    textSize: (next) => (next ? nextTextSize() : textSize()),
    unlock: (id) => steam.unlock([String(id)]),
    press: (key) => pressKey(win, key),
    showKeyboard: steam.showKeyboard,
  };
  answer(win, syncCalls, asyncCalls);

  win.webContents.on('did-finish-load', () => void win.webContents.insertCSS(DESKTOP_CSS));
  win.webContents.on('render-process-gone', (_event, { reason }) => {
    if (reason !== 'clean-exit' && reason !== 'killed') show('');
  });
  app.on('second-instance', () => {
    if (win.isMinimized()) win.restore();
    win.focus();
  });
  app.on('window-all-closed', () => app.quit());
  app.on('web-contents-created', (_event, page) => page.on('will-attach-webview', (event) => event.preventDefault()));
  show(pastDemo() ? 'demo-end.html' : '');
}

/** Only the game's own page may ask for anything. */
function answer(win: BrowserWindow, syncCalls: SyncCalls, asyncCalls: AsyncCalls): void {
  const fromGame = (event: Electron.IpcMainEvent | Electron.IpcMainInvokeEvent) =>
    event.sender === win.webContents && event.senderFrame === win.webContents.mainFrame && event.senderFrame.url.startsWith(`${GAME_ORIGIN}/`);
  for (const [name, call] of Object.entries(syncCalls)) {
    ipcMain.on(name, (event, ...args) => {
      try {
        event.returnValue = fromGame(event) ? ((call as (...a: unknown[]) => unknown)(...args) ?? null) : null;
      } catch (error) {
        console.error(`${name} failed:`, error);
        event.returnValue = null;
      }
    });
  }
  for (const [name, call] of Object.entries(asyncCalls)) {
    ipcMain.handle(name, (event, ...args) => {
      if (!fromGame(event)) throw new Error('Not allowed');
      return (call as (...a: unknown[]) => unknown)(...args);
    });
  }
}

const KEYS = new Set(['Enter', 'Space', 'Escape', 'Tab', 'Shift+Tab', 'Left', 'Right', 'Up', 'Down']);

function pressKey(win: BrowserWindow, key: string): void {
  if (!KEYS.has(key)) return;
  const shift = key.startsWith('Shift+');
  const input = { keyCode: shift ? key.slice(6) : key, modifiers: shift ? (['shift'] as const).slice() : [] };
  win.webContents.sendInputEvent({ type: 'keyDown', ...input });
  if (key === 'Enter') win.webContents.sendInputEvent({ type: 'char', keyCode: '\r' });
  if (key === 'Space') win.webContents.sendInputEvent({ type: 'char', keyCode: ' ' });
  win.webContents.sendInputEvent({ type: 'keyUp', ...input });
}

/** Someone who bought the game after the demo keeps the city they started. */
function bringDemoSaves(): void {
  const demoSaves = join(base, `${FULL_NAME} Demo`, 'saves');
  const mine = join(home, 'saves');
  if (!existsSync(mine) && existsSync(demoSaves)) cpSync(demoSaves, mine, { recursive: true });
}

function setMenu(): void {
  // A Mac needs a menu bar for Quit, copy and paste. Elsewhere it only gets in the way.
  Menu.setApplicationMenu(
    process.platform === 'darwin'
      ? Menu.buildFromTemplate([{ role: 'appMenu' }, { role: 'editMenu' }, { label: 'View', submenu: [{ role: 'togglefullscreen' }] }, { role: 'windowMenu' }])
      : null,
  );
}

const DESKTOP_CSS = `
html[data-controller] { cursor: none; }
html[data-controller] :focus { outline: 3px solid #e0a63a !important; outline-offset: 2px !important; }
#desktop-menu { margin: auto; padding: 24px; width: 320px; border: 1px solid #7c6641; border-radius: 10px; background: #171d24; color: #f5efe2; font: 16px "IBM Plex Sans", sans-serif; box-shadow: 0 20px 60px #000a; }
#desktop-menu::backdrop { background: #0a0c10b3; }
#desktop-menu p { margin: 0 0 16px; text-align: center; }
#desktop-menu button { display: block; width: 100%; margin-top: 8px; padding: 12px; border: 1px solid #c79d52a6; border-radius: 6px; background: #243d32; color: #faf6ed; font: inherit; cursor: pointer; }
#desktop-menu button:hover, #desktop-menu button:focus { background: #2c4c3e; }
`;
