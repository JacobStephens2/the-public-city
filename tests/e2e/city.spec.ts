import { expect, type Page, test } from '@playwright/test';
import { createInitialState } from '../../src/sim/engine';
import { enactLaw } from '../../src/sim/laws';
import type { LawReading } from '../../src/sim/laws/types';
import type { EraId, GameState } from '../../src/sim/types';

const RENT_LAW = 'Rent may rise only once in five years.';
const reading: LawReading = { title: 'Rent once in five years', kind: 'law', clauses: [{ instrument: 'rent-limits', push: 60, words: RENT_LAW }], cannot: [], reader: 'clerk' };

/** A city at the last year of an Era, with one Law and one family to show for it. */
function cityAt(eraId: EraId, year: number, over: Partial<GameState> = {}): GameState {
  const signed = enactLaw({ ...createInitialState(1682, eraId), politicalCapital: 8 }, RENT_LAW, reading);
  return {
    ...signed, year, eraComplete: true,
    households: [{
      id: 'h-1', surname: 'Rambo', origin: 'Farmers who were here first', arrived: signed.year, districtId: 'southwark', ownsHome: true,
      cohortId: signed.districts.southwark.cohorts[0].id,
      people: [{ id: 'p-1', name: 'Anders', born: year - 40, work: 'ship’s carpenter', head: true, memories: [{ year, text: 'We are still here.', feeling: 'proud' }] }],
    }],
    ...over,
  };
}

async function openCity(page: Page, state: GameState, extra = {}) {
  await page.addInitScript((s) => {
    if (!localStorage.getItem('the-public-city:save:v1')) localStorage.setItem('the-public-city:save:v1', s);
    localStorage.setItem('philly-tutorial-dismissed', 'true');
    localStorage.setItem('philly-prologue-seen', 'true');
  }, JSON.stringify({ state, petitionView: true, selectedDistrictId: 'southwark', activeLens: 'flourishing', aiVoicesCache: {}, aiDispatchNote: {}, ...extra }));
  await page.goto('/?ai=off&telemetry=off');
}

const saved = (page: Page) => page.evaluate(() => JSON.parse(localStorage.getItem('the-public-city:save:v1')!).state as GameState);

for (const width of [1440, 390]) {
  test(`2050 ends with a verdict worth keeping, at ${width} px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 844 });
    await openCity(page, cityAt('era4', 2050));
    const verdict = page.getByRole('dialog');
    await expect(verdict.getByRole('heading', { level: 2 })).toBeFocused();
    await expect(verdict.getByRole('region', { name: 'In your own words' })).toContainText(RENT_LAW);
    await expect(verdict.getByRole('region', { name: 'The families that lasted' })).toContainText('We are still here.');
    await expect(verdict.getByRole('img', { name: 'Philadelphia in 2050, as you left it' })).toBeVisible();
    expect(await verdict.evaluate((d) => d.scrollWidth <= d.clientWidth)).toBe(true);

    const [picture] = await Promise.all([page.waitForEvent('download'), verdict.getByRole('button', { name: 'Save as a picture' }).click()]);
    expect(picture.suggestedFilename()).toMatch(/^the-public-city-.*-2050\.png$/);
    await expect(verdict.getByRole('status')).toHaveText('Saved as a picture.');

    // Put it away, walk the city, and take it up again.
    await verdict.getByRole('button', { name: 'Walk the city' }).click();
    await expect(verdict).toBeHidden();
    await expect(page.getByTestId('next-year')).toHaveCount(0);
    await page.getByRole('button', { name: /^Read the verdict/ }).click();
    await verdict.getByRole('button', { name: 'Build another city' }).click();
    await expect(page.getByTestId('title-menu')).toBeVisible();
  });
}

test('An Era ends with a page to turn, and the city and its laws cross over', async ({ page }) => {
  await openCity(page, cityAt('era1', 1854));
  const end = page.getByRole('dialog', { name: 'Between Two Rivers' });
  await expect(end.getByRole('region', { name: 'Your laws cross with you' })).toContainText(RENT_LAW);
  await end.getByRole('button', { name: 'Stay a while' }).click();
  await expect(end).toBeHidden();
  await page.getByRole('button', { name: /^Turn the page/ }).click();
  await end.getByTestId('next-era').click();
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await expect(page.getByRole('region', { name: 'City paper' })).toContainText('Philadelphia · 1854');
  expect((await saved(page)).eraId).toBe('era2');
  expect((await saved(page)).laws?.[0].text).toBe(RENT_LAW);
});

test('A loss says why and leads back to a year before it went wrong', async ({ page }) => {
  const start = createInitialState(1682);
  const lost = { ...start, year: 1720, turn: 19, treasury: -130, failure: { id: 'insolvency' as const, title: 'Municipal Insolvency', description: '', year: 1720 } };
  await openCity(page, lost, { wayBack: [start, { ...start, year: 1700, turn: 9 }] });
  const loss = page.getByRole('dialog');
  await expect(loss.getByRole('heading', { level: 2 })).toBeFocused();
  await expect(loss).toContainText('Next time');
  await expect(loss.getByRole('button', { name: 'Begin again in 1682' })).toBeVisible();
  await loss.getByRole('button', { name: 'Go back to 1700 and try again' }).click();
  await expect(loss).toBeHidden();
  await expect(page.getByRole('region', { name: 'City paper' })).toContainText('Philadelphia · 1700');
  expect((await saved(page)).failure).toBeFalsy();
});

test('Difficulty is chosen with the arrow keys, says what it does, and starts that game', async ({ page }) => {
  await page.goto('/?telemetry=off');
  const menu = page.getByTestId('title-menu');
  await expect(menu.getByRole('radio', { name: 'Normal' })).toBeChecked();
  await menu.getByRole('radio', { name: 'Normal' }).focus();
  await page.keyboard.press('ArrowRight');
  await expect(menu.getByRole('radio', { name: 'Stern' })).toBeChecked();
  await expect(menu).toContainText('Thin taxes, hard slumps');
  await page.getByTestId('title-new-game').click();
  await expect(menu.getByRole('radio', { name: 'Stern' })).toBeChecked();
  await page.getByTestId('era-option-era2').click();
  await page.getByTestId('launch-era-button').click();
  await expect(page.getByRole('textbox', { name: 'Your law, in your own words' })).toBeFocused();
  await expect.poll(async () => (await saved(page)).campaign?.difficulty).toBe('stern');
});

test('The desktop game offers Full screen and Quit; a browser does not', async ({ page }) => {
  await openCity(page, createInitialState(1682));
  const menu = page.locator('#masthead-menu');
  await page.getByRole('banner').getByRole('button', { name: 'Menu' }).click();
  await expect(menu.getByRole('button', { name: 'Quit' })).toHaveCount(0);

  await page.addInitScript(() => {
    let on = false;
    Object.assign(window, { publicCityDesktop: {
      isFullscreen: async () => on, setFullscreen: async (next: boolean) => (on = next),
      quit: async () => { document.documentElement.dataset.quit = 'true'; },
    } });
  });
  await page.reload();
  await page.getByRole('banner').getByRole('button', { name: 'Menu' }).click();
  const full = menu.getByRole('button', { name: 'Full screen' });
  await expect(full).toHaveAttribute('aria-pressed', 'false');
  await full.click();
  await expect(full).toHaveAttribute('aria-pressed', 'true');
  await menu.getByRole('button', { name: 'Quit' }).click();
  await expect(page.locator('html')).toHaveAttribute('data-quit', 'true');

  await page.goto('/?telemetry=off');
  await expect(page.getByTestId('title-menu').getByRole('button', { name: 'Quit' })).toBeVisible();
});

test('No words are smaller than 11 px on a Steam Deck', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  const small = () => page.evaluate(() => {
    const found: string[] = [];
    const texts = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    while (texts.nextNode()) {
      const words = texts.currentNode.textContent!.trim();
      const el = texts.currentNode.parentElement!;
      const box = el.getBoundingClientRect();
      if (!/[a-z0-9]/i.test(words) || !box.width || el.closest('.sr-only') || !el.checkVisibility({ visibilityProperty: true })) continue;
      const m = el instanceof SVGGraphicsElement ? el.getScreenCTM()! : null;
      const px = parseFloat(getComputedStyle(el).fontSize) * (m ? Math.hypot(m.a, m.b) : 1);
      if (px < 10.95) found.push(`${px.toFixed(1)}: ${words.slice(0, 30)}`);
    }
    return found;
  });
  await page.goto('/?telemetry=off');
  await page.getByTestId('title-new-game').click();
  await expect.poll(small).toEqual([]);
  await page.getByTestId('era-option-era4').click();
  await page.getByTestId('launch-era-button').click();
  await page.keyboard.type(RENT_LAW);
  await page.keyboard.press('Enter');
  await expect(page.getByRole('slider', { name: 'Year' })).toBeVisible({ timeout: 20_000 });
  await expect.poll(small).toEqual([]);
  await page.getByRole('button', { name: 'Sign it into law' }).click();
  await page.getByRole('button', { name: 'Back to the city' }).click();
  await expect.poll(small).toEqual([]);
  await page.getByRole('button', { name: 'Full Atlas' }).click();
  await expect.poll(small).toEqual([]);
});
