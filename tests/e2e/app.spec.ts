import { expect, test } from '@playwright/test';

test('Milestone 1 Philadelphia sociological atlas, tutorial guide, and soundtrack flow', async ({
  page,
  request,
}) => {
  await page.goto('/?ai=off');

  // 1. All 12 historic Districts render in the SVG map
  const districts = page.locator('[data-district-id]');
  await expect(districts).toHaveCount(12);

  // 2. Thomas Holme guided tutorial renders with engraved portrait and Step 1
  const guide = page.getByRole('complementary', {
    name: 'Thomas Holme Guided Tutorial',
  });
  await expect(guide).toBeVisible();
  await expect(
    guide.getByRole('heading', { name: '1. Survey the Two-River Grid' }),
  ).toBeVisible();

  const portraitRes = await request.get('/assets/thomas-holme-portrait.jpg');
  expect(portraitRes.status()).toBe(200);

  // Music player controls render and all 3 ACE Music tracks are served cleanly
  await expect(
    page.getByRole('button', { name: 'Play music' }),
  ).toBeVisible();
  for (const track of [
    '/audio/colonial-delaware-pastoral.mp3',
    '/audio/industrial-tension-wards.mp3',
    '/audio/commonwealth-flourishing.mp3',
  ]) {
    const audioRes = await request.head(track);
    expect(audioRes.status()).toBe(200);
  }

  // 3. Step 1 -> 2: Click Kensington (Shackamaxon)
  await page.locator('[data-district-id="kensington"]').click();
  await expect(
    page.getByRole('heading', { name: 'Kensington (Shackamaxon)', exact: true }),
  ).toBeVisible();
  await expect(page.getByText('Lenape Custodians').first()).toBeVisible();
  await expect(
    guide.getByRole('heading', { name: '2. Put On a Sociological Lens' }),
  ).toBeVisible();

  // 4. Step 2 -> 3: Switch through Sociological Lenses
  const lensNames = [
    'Material & Rent',
    'Cohesion & Plausibility',
    'Power & Closure',
    'Contact & Sorting',
    'Human Flourishing',
  ];
  for (const name of lensNames) {
    await page.getByRole('button', { name, exact: true }).click();
    await expect(page.getByRole('button', { name, exact: true })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
  }
  await expect(
    guide.getByRole('heading', { name: '3. Charter a Civic Institution' }),
  ).toBeVisible();

  // 5. Step 3 -> 4 -> 5: Charter a Civic Institution & Advance 2 Years
  await page.getByRole('button', { name: 'Charter', exact: true }).click();
  await expect(page.getByText('Civic Institutions (2)')).toBeVisible();
  await expect(
    guide.getByRole('heading', { name: '4. Advance Time & Hear the Street' }),
  ).toBeVisible();

  await page.getByRole('button', { name: 'Advance 2 Years' }).click();
  await expect(page.getByText('1684 · Turn 1')).toBeVisible();
  await expect(
    guide.getByRole('heading', { name: '5. Quick Mastery Check' }),
  ).toBeVisible();

  // Capture desktop visual verification screenshot with tutorial open
  await page.screenshot({
    path: 'tests/e2e/tutorial-preview.png',
    fullPage: true,
  });

  // 6. Test Ask Holme live chat tab (deterministic fallback under ?ai=off)
  await guide.getByRole('button', { name: 'Ask Holme', exact: true }).click();
  await guide
    .getByRole('textbox', { name: 'Ask Thomas Holme' })
    .fill('Explain Anomie here');
  await guide.getByRole('button', { name: 'Ask', exact: true }).click();
  await expect(guide.getByText(/Anomie/i).first()).toBeVisible();

  // Minimize and reopen guide cleanly
  await guide.getByRole('button', { name: 'Minimize guide' }).click();
  await expect(guide).toBeHidden();
  await page.getByRole('button', { name: 'Guide: Thomas Holme' }).click();
  await expect(guide).toBeVisible();
  await guide.getByRole('button', { name: 'Minimize guide' }).click();

  // 7. Open Sources Codex <dialog>, verify Du Bois, Berger, Memmi, and close
  await page.getByRole('button', { name: 'Sources Codex' }).click();
  const codex = page.getByRole('dialog', { name: 'Sources Codex' });
  await expect(codex).toBeVisible();
  await expect(codex.getByText('Peter L. Berger & Thomas Luckmann')).toBeVisible();
  await expect(codex.getByText('Albert Memmi')).toBeVisible();
  await expect(codex.getByText('W.E.B. Du Bois')).toBeVisible();

  await codex.getByRole('button', { name: 'Close' }).click();
  await expect(codex).toBeHidden();
});
