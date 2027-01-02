import { nextBox, type Box, type Direction } from './spatial';

export type Key = 'Enter' | 'Space' | 'Escape' | 'Tab' | 'Shift+Tab' | 'Left' | 'Right' | 'Up' | 'Down';

export interface ControllerHost {
  /** Presses a real key in the game window. */
  press(key: Key): void;
  /** Asks Steam for its on-screen keyboard over a text box. */
  showKeyboard(box: Box): void;
  openMenu(): void;
}

// The standard layout every browser gives an Xbox, PlayStation or Steam Deck pad.
const BUTTON = { a: 0, b: 1, lb: 4, rb: 5, view: 8, menu: 9, up: 12, down: 13, left: 14, right: 15 } as const;
const FIRST_REPEAT_MS = 340;
const REPEAT_MS = 120;
const FOCUSABLE =
  'button:not(:disabled), a[href], input:not(:disabled), select:not(:disabled), textarea:not(:disabled), summary, [tabindex="0"], [tabindex="-1"][role="menuitem"]';

/**
 * Plays the game with a controller. The left stick or D-pad moves focus to
 * whatever is in that direction, A presses it, B goes back, LB and RB step
 * through everything in reading order, and the right stick scrolls.
 */
export function startController(host: ControllerHost): void {
  let running = false;
  let held = new Set<string>();
  let nextRepeat = 0;
  let lastBox: Box | null = null;

  const frame = (now: number) => {
    const pad = navigator.getGamepads().find((p) => p?.connected && p.mapping === 'standard') ?? navigator.getGamepads().find((p) => p?.connected);
    if (!pad) {
      running = false;
      return;
    }
    requestAnimationFrame(frame);
    if (!document.hasFocus()) return;

    const down = pressed(pad);
    const fresh = [...down].filter((name) => !held.has(name));
    const directions = [...down].filter(isDirection);
    const repeat = directions.length > 0 && fresh.length === 0 && now >= nextRepeat;
    if (fresh.some(isDirection)) nextRepeat = now + FIRST_REPEAT_MS;
    else if (repeat) nextRepeat = now + REPEAT_MS;
    held = down;

    const actions = repeat ? directions.slice(0, 1) : fresh;
    if (actions.length > 0) document.documentElement.dataset.controller = 'on';
    for (const action of actions) {
      if (isDirection(action)) move(action);
      else if (action === 'a') activate();
      else if (action === 'b') host.press('Escape');
      else if (action === 'rb') host.press('Tab');
      else if (action === 'lb') host.press('Shift+Tab');
      else if (action === 'menu' || action === 'view') host.openMenu();
    }
    const scroll = pad.axes[3] ?? 0;
    if (Math.abs(scroll) > 0.2) scrollable(current())?.scrollBy({ top: scroll * 18 });
  };

  const move = (direction: Direction) => {
    const from = current();
    if (from && (direction === 'left' || direction === 'right') && takesSideways(from)) {
      host.press(direction === 'left' ? 'Left' : 'Right');
      return;
    }
    const targets = reachable().filter((el) => el !== from);
    // The game often focuses a whole panel. The first push steps inside it.
    const inside = targets.filter((el) => from?.contains(el));
    const origin = from?.getBoundingClientRect() ?? lastBox;
    if (inside.length > 0) focusOn(inside[0]);
    else if (origin) focusOn(targets[nextBox(origin, targets.map((el) => el.getBoundingClientRect()), direction)]);
    else focusOn(nearestMiddle(targets));
  };

  const focusOn = (el: HTMLElement | undefined) => {
    if (!el) return;
    // `focusVisible` is newer than the DOM types.
    el.focus({ focusVisible: true } as FocusOptions);
    el.scrollIntoView({ block: 'nearest', inline: 'nearest' });
    lastBox = el.getBoundingClientRect();
  };

  const activate = () => {
    const el = current();
    if (!el?.matches(FOCUSABLE)) {
      const targets = reachable();
      focusOn(targets.find((target) => el?.contains(target)) ?? nearestMiddle(targets));
      return;
    }
    lastBox = el.getBoundingClientRect();
    if (isTextBox(el)) host.showKeyboard(lastBox);
    else host.press(el.matches('input[type="checkbox"], input[type="radio"], select') ? 'Space' : 'Enter');
  };

  const start = () => {
    if (running) return;
    running = true;
    requestAnimationFrame(frame);
  };
  window.addEventListener('gamepadconnected', start);
  window.addEventListener('pointermove', (event) => {
    if (event.isTrusted && (event.movementX || event.movementY)) delete document.documentElement.dataset.controller;
  });
  if (navigator.getGamepads().some(Boolean)) start();
}

function pressed(pad: Gamepad): Set<string> {
  const down = new Set<string>();
  for (const [name, index] of Object.entries(BUTTON)) if (pad.buttons[index]?.pressed) down.add(name);
  const [x = 0, y = 0] = pad.axes;
  if (Math.max(Math.abs(x), Math.abs(y)) > 0.55) {
    if (Math.abs(x) > Math.abs(y)) down.add(x > 0 ? 'right' : 'left');
    else down.add(y > 0 ? 'down' : 'up');
  }
  return down;
}

function isDirection(name: string): name is Direction {
  return name === 'up' || name === 'down' || name === 'left' || name === 'right';
}

function current(): HTMLElement | null {
  const el = document.activeElement;
  return el && el !== document.body && el !== document.documentElement && (el as HTMLElement).getClientRects().length > 0 ? (el as HTMLElement) : null;
}

/** Where to begin when nothing has focus: whatever is closest to the middle of the screen. */
function nearestMiddle(targets: HTMLElement[]): HTMLElement | undefined {
  const [x, y] = [innerWidth / 2, innerHeight / 2];
  const distance = (el: HTMLElement) => {
    const box = el.getBoundingClientRect();
    return Math.hypot(Math.max(box.left - x, 0, x - box.right), Math.max(box.top - y, 0, y - box.bottom));
  };
  return targets.reduce<HTMLElement | undefined>((best, el) => (!best || distance(el) < distance(best) ? el : best), undefined);
}

function isTextBox(el: Element): boolean {
  return el.matches('textarea, [contenteditable="true"], input:not([type]), input[type="text"], input[type="search"], input[type="number"]');
}

function takesSideways(el: Element): boolean {
  return el.matches('select, input[type="range"]');
}

/** Everything the player could press right now: not hidden, and not covered by a window in front. */
function reachable(): HTMLElement[] {
  const dialogs = document.querySelectorAll('dialog:modal');
  const scope: ParentNode = dialogs[dialogs.length - 1] ?? document;
  return [...scope.querySelectorAll<HTMLElement>(FOCUSABLE)].filter((el) => el.checkVisibility({ visibilityProperty: true }) && isInFront(el));
}

function isInFront(el: Element): boolean {
  const box = el.getBoundingClientRect();
  if (box.width < 2 || box.height < 2) return false;
  if (hits(el, box)) return true;
  // Scrolled out of sight: it counts if the panel it scrolls in is in front.
  const panel = scrollable(el.parentElement);
  if (!panel) return false;
  const view = panel.getBoundingClientRect();
  const outside = box.bottom <= view.top + 4 || box.top >= view.bottom - 4 || box.right <= view.left + 4 || box.left >= view.right - 4;
  return outside && hits(panel, view);
}

function hits(el: Element, box: DOMRect): boolean {
  const points: [number, number][] = [[0.5, 0.5], [0.25, 0.3], [0.75, 0.3], [0.25, 0.7], [0.75, 0.7]];
  return points.some(([x, y]) => {
    const top = document.elementFromPoint(box.left + box.width * x, box.top + box.height * y);
    return top !== null && (el === top || el.contains(top) || (top instanceof HTMLLabelElement && top.contains(el)));
  });
}

function scrollable(el: Element | null): Element | null {
  for (let node = el; node; node = node.parentElement) {
    if (node.scrollHeight > node.clientHeight + 4 && /auto|scroll/.test(getComputedStyle(node).overflowY)) return node;
  }
  return null;
}
