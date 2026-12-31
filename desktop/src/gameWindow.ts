import { BrowserWindow, screen, shell, type Session } from 'electron';
import { GAME_ORIGIN } from './gameProtocol';
import type { SaveFolder } from './saveFolder';

interface WindowState {
  fullscreen: boolean;
  maximized: boolean;
  zoom: number;
  bounds?: Electron.Rectangle;
}

const SLOT = 'window';
const ZOOM = { min: 0.8, max: 2 };
const DECK_ZOOM = 1.2;

export interface GameWindow {
  win: BrowserWindow;
  /** 1 is the size the web game uses. */
  textSize(): number;
  /** One step larger, going back to 1 after 1.4. */
  nextTextSize(): number;
}

/**
 * The game's one window. It opens full screen the first time and afterwards
 * the way the player left it. F11 or Alt+Enter changes between the two, and
 * Ctrl or Cmd with +, - or 0 changes the text size. It can only ever show the
 * game itself; web links open in the player's own browser.
 */
export function openGameWindow(options: { session: Session; preload: string; settings: SaveFolder; startWindowed: boolean; onSteamDeck: boolean; icon?: string }): GameWindow {
  // A Steam Deck is held at arm's length and is 7 inches across.
  const usualZoom = options.onSteamDeck ? DECK_ZOOM : 1;
  const saved = loadState(options.settings, usualZoom);
  if (options.startWindowed) saved.fullscreen = false;
  const display = saved.bounds ? screen.getDisplayMatching(saved.bounds) : screen.getPrimaryDisplay();
  const area = display.workArea;
  const size = { width: Math.min(1440, area.width), height: Math.min(900, area.height) };
  const windowed = saved.bounds && overlaps(saved.bounds, area) ? saved.bounds : size;

  const win = new BrowserWindow({
    ...(saved.fullscreen ? display.bounds : windowed),
    minWidth: 960,
    minHeight: 600,
    fullscreen: saved.fullscreen,
    title: 'The Public City',
    icon: options.icon,
    backgroundColor: '#12161b',
    show: false,
    autoHideMenuBar: true,
    webPreferences: {
      session: options.session,
      preload: options.preload,
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      webSecurity: true,
      spellcheck: false,
      webviewTag: false,
      devTools: false,
      autoplayPolicy: 'no-user-gesture-required',
    },
  });
  const { webContents: page } = win;
  let restoreTo = windowed;
  const setZoom = (zoom: number) => {
    saved.zoom = clampZoom(zoom);
    page.setZoomFactor(saved.zoom);
    return saved.zoom;
  };

  win.once('ready-to-show', () => {
    if (saved.maximized && !saved.fullscreen) win.maximize();
    win.show();
    win.focus();
  });
  page.on('did-finish-load', () => page.setZoomFactor(saved.zoom));
  win.on('leave-full-screen', () => {
    if (saved.fullscreen) win.setBounds({ ...area, ...restoreTo });
    saved.fullscreen = false;
  });
  win.on('enter-full-screen', () => {
    saved.fullscreen = true;
  });
  win.on('close', () => {
    if (!saved.fullscreen) restoreTo = win.getNormalBounds();
    saved.maximized = win.isMaximized();
    options.settings.write(SLOT, JSON.stringify({ ...saved, bounds: 'x' in restoreTo ? restoreTo : undefined }));
  });

  page.on('before-input-event', (event, input) => {
    if (input.type !== 'keyDown') return;
    if (input.key === 'F11' || (input.key === 'Enter' && input.alt)) {
      event.preventDefault();
      if (!input.isAutoRepeat) win.setFullScreen(!win.isFullScreen());
      return;
    }
    const command = process.platform === 'darwin' ? input.meta : input.control;
    if (!command || input.alt) return;
    const step = input.key === '=' || input.key === '+' ? 0.1 : input.key === '-' ? -0.1 : null;
    if (step === null && input.key !== '0') return;
    event.preventDefault();
    setZoom(step === null ? usualZoom : saved.zoom + step);
  });

  page.setWindowOpenHandler(({ url }) => {
    openOutside(url);
    return { action: 'deny' };
  });
  const stayInGame = (event: { url: string; preventDefault(): void }) => {
    if (event.url.startsWith(`${GAME_ORIGIN}/`)) return;
    event.preventDefault();
    openOutside(event.url);
  };
  page.on('will-navigate', stayInGame);
  page.on('will-frame-navigate', stayInGame);
  page.on('will-redirect', stayInGame);
  return {
    win,
    nextTextSize: () => setZoom(saved.zoom >= 1.4 ? 1 : saved.zoom + 0.1),
    textSize: () => saved.zoom,
  };
}

function openOutside(url: string): void {
  if (URL.canParse(url) && new URL(url).protocol === 'https:') void shell.openExternal(url);
}

function loadState(settings: SaveFolder, usualZoom: number): WindowState {
  const saved = JSON.parse(settings.read(SLOT) ?? '{}') as Partial<WindowState>;
  return {
    fullscreen: saved.fullscreen !== false,
    maximized: saved.maximized === true,
    zoom: typeof saved.zoom === 'number' ? clampZoom(saved.zoom) : usualZoom,
    bounds: isBounds(saved.bounds) ? saved.bounds : undefined,
  };
}

function clampZoom(zoom: number): number {
  return Math.round(Math.max(ZOOM.min, Math.min(ZOOM.max, zoom)) * 10) / 10;
}

function isBounds(value: unknown): value is Electron.Rectangle {
  const box = value as Electron.Rectangle | undefined;
  return Boolean(box) && [box?.x, box?.y, box?.width, box?.height].every(Number.isInteger);
}

function overlaps(a: Electron.Rectangle, b: Electron.Rectangle): boolean {
  return a.x < b.x + b.width - 80 && b.x < a.x + a.width - 80 && a.y >= b.y - 8 && a.y < b.y + b.height - 80;
}
