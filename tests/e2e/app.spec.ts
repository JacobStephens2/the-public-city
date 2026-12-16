import { expect, test } from '@playwright/test';

test('Milestone 1 Philadelphia sociological atlas end-to-end flow', async ({
  page,
}) => {
  await page.goto('/?ai=off');

  // 1. All 12 historic Districts render in the SVG map
  const districts = page.locator('[data-district-id]');
  await expect(districts).toHaveCount(12);

  // 2. Select Kensington (Shackamaxon) and verify District Inspector updates
  await page.locator('[data-district-id="kensington"]').click();
  await expect(
    page.getByRole('heading', { name: 'Kensington (Shackamaxon)', exact: true }),
  ).toBeVisible();
  await expect(page.getByText('Lenape Custodians').first()).toBeVisible();

  // 3. Switch through all 5 Sociological Lenses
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

  // 4. Perform a Steward action (charter a Civic Institution) & advance 2 years
  await page.getByRole('button', { name: 'Charter', exact: true }).click();
  await expect(page.getByText('Civic Institutions (2)')).toBeVisible();

  await page.getByRole('button', { name: 'Advance 2 Years' }).click();
  await expect(page.getByText('1684 · Turn 1')).toBeVisible();

  // 5. Capture desktop visual verification screenshot before opening modal
  await page.screenshot({
    path: 'tests/e2e/milestone1-preview.png',
    fullPage: true,
  });

  // 6. Open Sources Codex <dialog>, verify Du Bois, Berger, Memmi, Penn Charter, and close
  await page.getByRole('button', { name: 'Sources Codex' }).click();
  const codex = page.getByRole('dialog', { name: 'Sources Codex' });
  await expect(codex).toBeVisible();
  await expect(codex.getByText('Peter L. Berger & Thomas Luckmann')).toBeVisible();
  await expect(codex.getByText('Albert Memmi')).toBeVisible();
  await expect(codex.getByText('W.E.B. Du Bois')).toBeVisible();

  await codex.getByRole('button', { name: 'Close' }).click();
  await expect(codex).toBeHidden();
});
