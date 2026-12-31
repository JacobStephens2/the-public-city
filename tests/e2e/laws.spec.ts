import { expect, type Page, test } from '@playwright/test';
import { createInitialState } from '../../src/sim/engine';
import type { GameState } from '../../src/sim/types';

const RENT_LAW = 'Rent may rise only once in five years.';
/** Any Incident the runner knows, with choices that suggest a Law. */
const INCIDENT_ID = 'e1-curtains-drawn';

const paper = (page: Page) => page.getByRole('textbox', { name: 'Your law, in your own words' });
const button = (page: Page, name: string | RegExp) => page.getByRole('button', { name });

/** A city twenty years on, with a Law that has a past and a family that remembers it. */
function livedInCity(over: Partial<GameState> = {}): GameState {
  const state = createInitialState(1682);
  return {
    ...state, year: 1702, turn: 10, politicalCapital: 6,
    laws: [{
      id: 'law-1', text: RENT_LAW, year: 1690, status: 'standing', support: 57, compliance: 48, resistance: 61, force: 1,
      reading: { title: 'Rent once in five years', kind: 'law', clauses: [{ instrument: 'rent-limits', push: 60, words: 'Rent may rise only once in five years' }], cannot: [], reader: 'clerk' },
      events: [
        { year: 1690, kind: 'enacted', headline: 'Signed and nailed up.', detail: '' },
        { year: 1702, kind: 'protest', headline: 'Landlords shut their doors for a day.', detail: 'They want the law gone.', districtId: 'old-city' },
      ],
    }],
    households: [{
      id: 'h-1', surname: 'Rambo', origin: 'Farmers who were here first', arrived: 1682, districtId: 'southwark', ownsHome: false,
      cohortId: state.districts.southwark.cohorts[0].id,
      people: [{ id: 'p-1', name: 'Anders', born: 1663, work: 'ship’s carpenter', head: true, memories: [{ year: 1702, text: 'He asked for a key fee. I told him I already had a key.', feeling: 'angry', lawId: 'law-1' }] }],
    }],
    ...over,
  };
}

async function openCity(page: Page, state: GameState, petitionView = true) {
  const save = JSON.stringify({ state, petitionView, selectedDistrictId: 'southwark', activeLens: 'flourishing', aiVoicesCache: {}, aiDispatchNote: {} });
  await page.addInitScript((s) => {
    if (!localStorage.getItem('the-public-city:save:v1')) localStorage.setItem('the-public-city:save:v1', s);
    localStorage.setItem('philly-tutorial-dismissed', 'true');
    localStorage.setItem('philly-prologue-seen', 'true');
  }, save);
  await page.goto('/?ai=off&telemetry=off');
}

for (const width of [1440, 390]) {
  test(`A new player types and signs a first Law before anything else, at ${width} px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 844 });
    await page.goto('/?telemetry=off');
    await page.getByTestId('title-play').click();

    await expect(paper(page)).toBeFocused();
    await expect(button(page, 'Read it to the council')).toBeDisabled();
    await page.keyboard.type(RENT_LAW);
    await page.keyboard.press('Enter');

    const reading = page.getByRole('region', { name: 'The clerk’s reading' });
    await expect(reading.getByRole('heading', { level: 2 })).toBeFocused();
    await expect(reading.getByRole('list').first()).toContainText('Rent');
    await expect(page.getByRole('region', { name: 'Who is for it and who is against it' }).getByRole('listitem').first()).toBeVisible();
    await expect(reading.getByRole('paragraph').filter({ hasText: 'It costs' })).toContainText('Political Capital');

    const futures = page.getByRole('region', { name: 'The city with the law and without it' });
    const year = futures.getByRole('slider', { name: 'Year' });
    await expect(year).toBeVisible({ timeout: 20_000 });
    await expect(futures.getByRole('img', { name: /with/i }).first()).toBeVisible();
    await year.focus();
    await page.keyboard.press('Home');
    await expect(year).toHaveAttribute('aria-valuetext', '1682');
    expect(await page.evaluate(() => document.querySelector('dialog[open]')!.scrollWidth <= innerWidth)).toBe(true);

    await button(page, 'Sign it into law').click();
    await expect(page.getByRole('dialog').getByRole('heading', { name: RENT_LAW })).toBeFocused();
    await button(page, 'Back to the city').click();
    await expect(page.getByRole('region', { name: 'Your laws' })).toContainText(RENT_LAW);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);

    await page.reload();
    await page.getByTestId('title-resume').click();
    await button(page, /Statute book/).click();
    await expect(page.getByRole('dialog', { name: 'The Statute Book' })).toContainText(RENT_LAW);
  });
}

test('The story of the city is offered after the first Law, not before it', async ({ page }) => {
  await page.goto('/?telemetry=off');
  await page.getByTestId('title-play').click();
  await paper(page).fill(RENT_LAW);
  await page.keyboard.press('Enter');
  await button(page, 'Sign it into law').click();
  await button(page, 'How did this city begin?').click();
  await expect(page.getByRole('heading', { name: RENT_LAW })).toHaveCount(0);
  await expect(page.getByRole('dialog')).toBeVisible();
});

test('Words that are not a Law get an answer, and the sheet keeps them', async ({ page }) => {
  await openCity(page, createInitialState(1682));
  await button(page, /Write your first law/).click();
  await paper(page).fill('hello');
  await page.keyboard.press('Enter');
  await expect(page.getByRole('status')).toContainText('The clerk:');
  await expect(paper(page)).toHaveValue('hello');
  await expect(paper(page)).toBeFocused();
  await page.keyboard.press('Escape');
  await button(page, /Write your first law/).click();
  await expect(paper(page)).toHaveValue('hello');
});

test('A Law can be reworded or torn up at the council', async ({ page }) => {
  await openCity(page, createInitialState(1682));
  await button(page, /Write your first law/).click();
  await paper(page).fill(RENT_LAW);
  await page.keyboard.press('Enter');
  await button(page, 'Reword it').click();
  await expect(paper(page)).toHaveValue(RENT_LAW);
  await page.keyboard.press('Enter');
  await button(page, 'Tear it up').click();
  await expect(paper(page)).toHaveValue('');
});

test('News of a Law leads to its page, where the Steward can answer it', async ({ page }) => {
  await openCity(page, livedInCity());
  const strip = page.getByRole('region', { name: 'Your laws' });
  await strip.getByRole('button', { name: /Protest/ }).click();
  const book = page.getByRole('dialog', { name: 'The Statute Book' });
  await expect(book).toContainText('Landlords shut their doors for a day.');
  await book.getByRole('button', { name: 'Soften it' }).click();
  await expect(book.getByRole('status').first()).toContainText('Because the law now asks less');
  await book.getByRole('button', { name: 'Repeal it' }).click();
  await expect(book.getByRole('list').first()).not.toContainText('Repealed');
  await book.getByRole('button', { name: /^Yes/ }).click();
  await expect(book.getByRole('list').first()).toContainText('Repealed');
});

test('A family beside the District Inspector remembers the Law that changed its life', async ({ page }) => {
  await openCity(page, livedInCity(), false);
  await page.locator('[data-district-id="southwark"]').first().click();
  const inspector = button(page, 'Show Inspector');
  if (await inspector.isVisible()) await inspector.click();
  await button(page, /The Rambo family/).click();
  const record = page.getByRole('dialog', { name: 'The Rambo family' });
  await expect(record).toContainText('He asked for a key fee.');
  await record.getByRole('button', { name: /Because of your law of 1690/ }).click();
  await expect(page.getByRole('dialog', { name: 'The Statute Book' })).toContainText(RENT_LAW);
});

test('An Incident waits for an answer, tells the outcome and can become a Law', async ({ page }) => {
  await openCity(page, livedInCity({ incidents: { pending: { incidentId: INCIDENT_ID, districtId: 'southwark', year: 1702 }, seen: {}, log: [] } }));
  const card = page.getByRole('dialog');
  await expect(card.getByRole('heading', { level: 2 })).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(card).toBeVisible();
  await page.keyboard.press('Enter');
  await expect(card.getByText('What will you do?')).toBeVisible();
  await card.getByRole('button').last().press('Enter');
  await expect(card.getByRole('heading', { level: 3 })).toBeFocused();
  await button(page, 'Write a law about this').click();
  await expect(paper(page)).not.toHaveValue('');

  await page.keyboard.press('Escape');
  await page.reload();
  await expect(page.getByRole('region', { name: 'Your laws' })).toBeVisible();
  await expect(page.getByRole('dialog')).toHaveCount(0);
});

test('With reduced motion nothing on the desk types, plays or tears by itself', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await openCity(page, createInitialState(1682));
  await button(page, /Write your first law/).click();
  await button(page, 'Use these words').click();
  await expect(paper(page)).not.toHaveValue('');
  await page.keyboard.press('Enter');
  await expect(button(page, 'Play the years forward')).toBeVisible({ timeout: 20_000 });
  const running = await page.evaluate(() => document.getAnimations().filter((a) => a.playState === 'running' && (a.effect?.getComputedTiming().duration as number) > 50).length);
  expect(running).toBe(0);
});
