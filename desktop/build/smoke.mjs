/**
 * Plays the packaged Linux game the way a person would: starts it, plays three
 * turns, saves, quits, starts it again and carries on. Prints what it measured.
 *
 *   npm run desktop:smoke -- <unpacked game folder> [folder for pictures]
 *
 * Given the demo instead, it checks that the demo stops after 1794.
 *
 * Needs a display (Xvfb will do). To prove it needs no network, run it with
 * the network taken away: see docs/desktop.md.
 */
import { chromium } from '@playwright/test';
import { spawn } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { basename, join, resolve } from 'node:path';

const folder = resolve(process.argv[2]);
const pictures = resolve(process.argv[3] ?? mkdtempSync(join(tmpdir(), 'public-city-pictures-')));
const home = mkdtempSync(join(process.env.SMOKE_HOME ?? tmpdir(), 'public-city-home-'));
const isDemo = basename(folder).endsWith('Demo');
const saves = join(home, basename(folder), 'saves');
mkdirSync(pictures, { recursive: true });
const check = (what, ok) => {
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${what}`);
  if (!ok) process.exitCode = 1;
};
const wait = (ms) => new Promise((done) => setTimeout(done, ms));

async function launch(...args) {
  const firstPage = args[0] === 'demo-end' ? args.shift() : 'title-menu';
  const started = performance.now();
  const game = spawn(join(folder, 'the-public-city'), ['--remote-debugging-port=0', ...args], { env: { ...process.env, XDG_DATA_HOME: home }, stdio: ['ignore', 'pipe', 'pipe'] });
  process.once('exit', () => game.kill());
  const log = [];
  const endpoint = await new Promise((done, fail) => {
    game.stderr.on('data', (data) => {
      log.push(String(data));
      const found = /DevTools listening on (ws:\S+)/.exec(log.join(''));
      if (found) done(found[1]);
    });
    game.once('exit', (code) => fail(new Error(`The game stopped (${code}).\n${log.join('')}`)));
  });
  const browser = await chromium.connectOverCDP(endpoint);
  let page;
  while (!(page = browser.contexts().flatMap((context) => context.pages())[0])) await wait(10);
  const problems = [];
  page.on('console', (message) => message.type() === 'error' && problems.push(message.text()));
  page.on('pageerror', (error) => problems.push(String(error)));
  await (firstPage === 'demo-end' ? page.getByText('Wishlist on Steam') : page.getByTestId('title-menu')).waitFor();
  const startMs = Math.round(performance.now() - started);
  const ended = new Promise((done) => game.once('exit', (code, signal) => done({ code, signal })));
  return { game, page, problems, startMs, ended, log };
}

/** Private memory of the game's processes, in MB. Shared pages are counted once per process share (PSS). */
function memory() {
  let kb = 0;
  let count = 0;
  for (const pid of readdirSync('/proc').filter((name) => /^\d+$/.test(name))) {
    try {
      if (!readFileSync(`/proc/${pid}/cmdline`, 'utf8').startsWith(join(folder, 'the-public-city-game'))) continue;
      kb += Number(/^Pss:\s+(\d+)/m.exec(readFileSync(`/proc/${pid}/smaps_rollup`, 'utf8'))?.[1] ?? 0);
      count += 1;
    } catch {
      // It ended while we were looking.
    }
  }
  return `${Math.round(kb / 1024)} MB in ${count} processes`;
}

const autosave = () => JSON.parse(readFileSync(join(saves, 'autosave.json'), 'utf8')).state;

if (isDemo) {
  await playDemo();
  process.exit();
}

const netLog = join(home, 'network.json');
const first = await launch(`--log-net-log=${netLog}`);
let { page } = first;
console.log(`start to title screen: ${first.startMs} ms`);
await page.screenshot({ path: join(pictures, '1-title.png') });
const facts = await page.evaluate(async () => ({
  size: [innerWidth, innerHeight],
  secure: isSecureContext,
  node: typeof process !== 'undefined' || typeof require !== 'undefined',
  bridge: Object.keys(window.publicCityDesktop),
  fonts: await document.fonts.ready.then(() => [...new Set([...document.fonts].filter((f) => f.status === 'loaded').map((f) => f.family.replaceAll('"', '')))]),
  outside: await fetch('https://example.com').then(() => 'reached', () => 'blocked'),
  inline: await new Promise((done) => {
    const script = document.createElement('script');
    script.textContent = 'window.injected = true';
    document.head.append(script);
    setTimeout(() => done(window.injected ? 'ran' : 'blocked'), 50);
  }),
}));
console.log(JSON.stringify(facts));
check('the page has no Node', !facts.node);
check('the page cannot reach the network', facts.outside === 'blocked');
check('injected scripts do not run', facts.inline === 'blocked');
check('the bridge is there', ['saves', 'quit', 'setFullscreen', 'version', 'platform'].every((key) => facts.bridge.includes(key)));
check('its own fonts loaded', facts.fonts.includes('Newsreader') && facts.fonts.includes('IBM Plex Sans'));

// A second copy hands over to the first and leaves.
const second = spawn(join(folder, 'the-public-city'), [], { env: { ...process.env, XDG_DATA_HOME: home }, stdio: 'ignore' });
check('a second copy closes itself', await Promise.race([new Promise((done) => second.once('exit', () => done(true))), wait(8000).then(() => false)]));

await page.getByTestId('title-play').click();
for (let turn = 1; turn <= 3; turn += 1) {
  await playTurn(page);
  await page.waitForFunction((n) => JSON.parse(localStorage.getItem('the-public-city:save:v1')).state.turn >= n, turn);
}
await page.screenshot({ path: join(pictures, '2-turn-three.png') });
console.log(`memory after three turns: ${memory()}`);
await wait(1300);
const before = autosave();
check(`three turns are in the save file (turn ${before.turn}, ${before.year})`, before.turn === 3);

await page.evaluate(() => window.publicCityDesktop.saves.write('slot-smoke', '{"id":"slot-smoke","name":"x"}'));
const refused = await page.evaluate(() => Promise.all([
  window.publicCityDesktop.saves.write('../escape', '{}').then(() => false, () => true),
  window.publicCityDesktop.saves.write('slot-bad', 'not json').then(() => false, () => true),
]));
check('bad slot names and bad saves are refused', refused.every(Boolean));
await page.evaluate(() => window.publicCityDesktop.saves.remove('slot-smoke'));
console.log('page problems:', JSON.stringify([...new Set(first.problems)]));

await page.evaluate(() => void window.publicCityDesktop.quit()).catch(() => {});
const end = await Promise.race([first.ended, wait(8000).then(() => 'still running')]);
check(`quits cleanly (${JSON.stringify(end)})`, end.code === 0);

const outside = [...readFileSync(netLog, 'utf8').matchAll(/"(?:url|host)":"((?:https?:|[a-z0-9-]+\.)[^"]+)"/g)].map(([, url]) => url).filter((url) => url !== 'https://example.com/');
check(`asked for nothing on the internet${outside.length ? `: ${[...new Set(outside)]}` : ''}`, outside.length === 0);

const again = await launch('--windowed');
page = again.page;
console.log(`second start to title screen: ${again.startMs} ms`);
check('the title screen offers the saved city', (await page.getByTestId('title-resume').textContent()).includes(String(before.year)));
await page.screenshot({ path: join(pictures, '3-title-again.png') });
await page.getByTestId('title-resume').click();
await playTurn(page);
await page.waitForFunction(() => JSON.parse(localStorage.getItem('the-public-city:save:v1')).state.turn === 4);
await page.screenshot({ path: join(pictures, '4-carried-on.png') });
await playWithController(page);
const pid = again.game.pid;
await page.evaluate(() => void window.publicCityDesktop.quit()).catch(() => {});
check('quits cleanly again', (await again.ended).code === 0);
check(`the last turn is saved (turn ${autosave().turn})`, autosave().turn >= 5);
check('the last good save is kept too', existsSync(join(home, basename(folder), 'backups', 'autosave.json')));
check('nothing is left running', !existsSync(`/proc/${pid}`));
process.exit();

/**
 * Plays with a pretend controller, plugged in where the preload script looks
 * for one. On the title screen and in the city, every button in view must be
 * reachable with the D-pad alone.
 */
async function playWithController(page) {
  const devtools = await page.context().newCDPSession(page);
  let world;
  devtools.on('Runtime.executionContextCreated', ({ context }) => {
    if (context.name === 'Electron Isolated Context') world = context.id;
  });
  const plugIn = async () => {
    await devtools.send('Runtime.enable');
    await wait(100);
    const expression = `
      globalThis.pad = { connected: true, mapping: 'standard', axes: [0, 0, 0, 0], buttons: Array.from({ length: 17 }, () => ({ pressed: false })) };
      navigator.getGamepads = () => [globalThis.pad];
      window.dispatchEvent(new Event('gamepadconnected'));`;
    await devtools.send('Runtime.evaluate', { contextId: world, expression });
  };
  const press = async (button) => {
    const set = (down) => devtools.send('Runtime.evaluate', { contextId: world, expression: `globalThis.pad.buttons[${button}].pressed = ${down}` });
    // Two frames each way, so the game's own frame loop has seen it.
    const seen = () => page.evaluate(() => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(() => setTimeout(done, 20)))));
    await set(true);
    await seen();
    await set(false);
    await seen();
  };
  const [A, B, MENU, DPAD] = [0, 1, 9, [12, 13, 14, 15]];
  const focused = () => page.evaluate(() => (document.activeElement.getAttribute('aria-label') ?? document.activeElement.textContent).trim().slice(0, 40));

  const allReachable = async (view) => {
    const seen = new Set();
    const names = await page.evaluate(() => {
      const all = [...document.querySelectorAll('button:not(:disabled), a[href], input, select, [tabindex="0"]')].filter((el) => {
        const box = el.getBoundingClientRect();
        const top = document.elementFromPoint((box.left + box.right) / 2, (box.top + box.bottom) / 2);
        return box.width > 2 && top && (el === top || el.contains(top));
      });
      all.forEach((el, i) => el.setAttribute('data-smoke', i));
      return all.map((el) => (el.getAttribute('aria-label') ?? el.textContent).trim().slice(0, 30));
    });
    await press(DPAD[1]);
    const queue = [await page.evaluate(() => document.activeElement.getAttribute('data-smoke'))];
    while (queue.length > 0) {
      const at = queue.pop();
      if (at === null || seen.has(at)) continue;
      seen.add(at);
      for (const direction of DPAD) {
        await page.evaluate((id) => document.querySelector(`[data-smoke="${id}"]`)?.focus(), at);
        await press(direction);
        queue.push(await page.evaluate(() => document.activeElement.getAttribute('data-smoke')));
      }
    }
    const missed = names.filter((_, i) => !seen.has(String(i)));
    check(`controller reaches ${seen.size} of ${names.length} buttons ${view}${missed.length ? `, missing: ${missed.join(', ')}` : ''}`, missed.length === 0);
  };

  await plugIn();
  await allReachable('in the city');
  const before = await page.evaluate(() => JSON.parse(localStorage.getItem('the-public-city:save:v1')).state.turn);
  for (let tries = 0; tries < 10; tries += 1) {
    const next = page.getByRole('button', { name: /^(advance|end turn|pass ·|pass without|wait for funds)/i }).filter({ visible: true }).first();
    await next.focus();
    await press(A);
    await wait(400);
    if ((await page.evaluate(() => JSON.parse(localStorage.getItem('the-public-city:save:v1')).state.turn)) > before) break;
  }
  check('A on a controller ends the turn', (await page.evaluate(() => JSON.parse(localStorage.getItem('the-public-city:save:v1')).state.turn)) > before);
  await page.screenshot({ path: join(pictures, '5-controller.png') });

  await press(MENU);
  await page.locator('#desktop-menu').waitFor();
  for (let i = 0; i < 3; i += 1) await press(DPAD[1]);
  check('the Menu button opens a way out', (await focused()) === 'Quit to desktop');
  await page.screenshot({ path: join(pictures, '6-menu.png') });
  await press(B);
  await wait(100);
  check('B closes it', !(await page.locator('#desktop-menu').isVisible()));

  await page.reload();
  await page.getByTestId('title-menu').waitFor();
  await plugIn();
  await allReachable('on the title screen');
  await page.screenshot({ path: join(pictures, '7-controller-title.png') });
  await page.getByTestId('title-resume').focus();
  await press(A);
  await page.getByTestId('title-menu').waitFor({ state: 'detached' });
  check('A on a controller starts the game', true);
}

async function playDemo() {
  const file = join(saves, 'autosave.json');
  const quit = async ({ page, ended }) => {
    await page.evaluate(() => void window.publicCityDesktop.quit()).catch(() => {});
    await ended;
  };
  let run = await launch();
  await run.page.getByTestId('title-play').click();
  await playTurn(run.page);
  await quit(run);

  // Skip ahead rather than play fifty turns.
  const saved = JSON.parse(readFileSync(file, 'utf8'));
  saved.state.year = 1794;
  writeFileSync(file, JSON.stringify(saved));
  run = await launch();
  await run.page.getByTestId('title-resume').click();
  await playTurn(run.page).catch(() => {});
  await run.page.getByText('Wishlist on Steam').waitFor({ timeout: 5000 });
  check('the turn after 1794 ends the demo', true);
  await run.page.screenshot({ path: join(pictures, 'demo-end.png') });
  await quit(run);

  run = await launch('demo-end');
  check('starting it again goes back to the last page', true);
  await run.page.getByRole('button', { name: 'Start again in 1682' }).click();
  await run.page.getByTestId('title-play').waitFor();
  check('starting over clears the finished city', !existsSync(file) || JSON.parse(readFileSync(file, 'utf8')).state.year === 1682);
  await quit(run);
}

/** Ends the turn, first closing or answering whatever is in the way. */
async function playTurn(page) {
  const turn = await page.evaluate(() => JSON.parse(localStorage.getItem('the-public-city:save:v1') ?? '{"state":{"turn":0}}').state.turn);
  for (let tries = 0; tries < 20; tries += 1) {
    const now = await page.evaluate(() => JSON.parse(localStorage.getItem('the-public-city:save:v1') ?? '{"state":{"turn":0}}').state.turn);
    if (now > turn) return;
    if ((await page.locator('dialog:modal').count()) > 0) await page.keyboard.press('Escape');
    const next = page.getByRole('button', { name: /^(advance|end turn|pass ·|pass without|wait for funds)/i }).filter({ visible: true });
    if ((await next.count()) > 0) await next.first().click({ timeout: 2000 }).catch(() => {});
    await wait(300);
  }
  await page.screenshot({ path: join(pictures, 'stuck.png') });
  throw new Error('Could not find the button that ends the turn');
}
