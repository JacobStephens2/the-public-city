import { expect, type Page, test } from '@playwright/test';

// Native speech can bypass Chromium's muted audio during headless tests.
test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    window.speechSynthesis.speak = () => {
      document.documentElement.dataset.speechRequested = 'true';
    };
  });
});

/** A new game opens on the law desk. These tests are about what is behind it. */
async function leaveLawDesk(page: Page) {
  const desk = page.getByRole('dialog');
  await expect(desk.getByRole('textbox')).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(desk).toHaveCount(0);
}

/** The Prologue is there for whoever asks for it. */
async function openPrologue(page: Page) {
  await page.getByRole('banner').getByRole('button', { name: 'Menu' }).click();
  await page.locator('#masthead-menu').getByRole('button', { name: /Opening Prologue/ }).click();
}

/** Incidents come when they like. These tests are about something else, so take the first answer. */
async function answerIncident(page: Page) {
  const choice = page.locator('.incident-choice').first();
  if (!(await choice.isVisible())) return;
  await choice.click();
  await page.getByRole('button', { name: 'Carry on' }).click();
  await expect(page.locator('.incident-choice')).toHaveCount(0);
}

test('Prologue intro, Philadelphia sociological atlas, tutorial guide, and soundtrack flow', async ({
  page,
  request,
}) => {
  // 1. Verify all 5 Prologue illustrations & voiceover MP3s are served cleanly
  for (let i = 1; i <= 5; i++) {
    const imgRes = await request.head(`/assets/prologue-${i}.jpg`);
    expect(imgRes.status()).toBe(200);
    const mp3Res = await request.head(`/audio/prologue-${i}.mp3`);
    expect(mp3Res.status()).toBe(200);
  }

  // 2. Open with ?ai=off&intro=1 to test the Ken Burns Narrated Prologue
  await page.goto('/?ai=off&intro=1');
  const prologueDialog = page.getByRole('dialog', {
    name: 'Between Two Rivers',
  });
  await expect(prologueDialog).toBeVisible();
  await prologueDialog
    .getByRole('button', { name: 'Begin Narrated Prologue' })
    .click();

  await expect(
    prologueDialog.getByText(/Lenape knew these waters as Lenapehoking/i),
  ).toBeVisible();
  await page.waitForTimeout(450);
  await page.screenshot({
    path: 'tests/e2e/prologue-preview.png',
  });

  await prologueDialog
    .getByRole('button', { name: 'Skip to Atlas →' })
    .click();
  await expect(prologueDialog).toBeHidden();

  // 3. All 12 historic Districts render in the SVG map and proprietary era theme is active
  await expect(page.locator('[data-era-phase="proprietary"]')).toBeVisible();
  const districts = page.locator('[data-district-id]');
  await expect(districts).toHaveCount(12);

  // 4. Thomas Holme guided tutorial renders with clickable portrait lightbox
  const guide = page.getByRole('complementary', {
    name: 'Thomas Holme Guided Tutorial',
  });
  await expect(guide).toBeVisible();
  await expect(
    guide.getByRole('heading', { name: '1. Survey the Two-River Grid' }),
  ).toBeVisible();
  await expect(
    guide.getByRole('button', { name: 'Auto-Voice: Off' }),
  ).toBeVisible();
  await guide.getByRole('button', { name: 'Auto-Voice: Off' }).click();
  await expect(
    guide.getByRole('button', { name: 'Pause Voice' }),
  ).toBeVisible();
  await guide.getByRole('button', { name: 'Pause Voice' }).click();
  await expect(
    guide.getByRole('button', { name: 'Resume Voice' }),
  ).toBeVisible();
  await expect(guide.getByRole('button', { name: 'Restart' })).toBeVisible();
  await guide.getByRole('button', { name: 'Resume Voice' }).click();
  await expect(
    guide.getByRole('button', { name: 'Pause Voice' }),
  ).toBeVisible();
  await expect(
    guide.getByRole('button', { name: /^(Wide|Narrow|Compact)$/i }),
  ).toHaveCount(0);
  await expect(
    page.getByRole('region', { name: 'Thomas Holme Live Advisor' }),
  ).toBeHidden();
  await page.screenshot({
    path: 'tests/e2e/holme-arrival-preview.png',
  });

  const portraitRes = await request.get('/assets/thomas-holme-portrait.jpg');
  expect(portraitRes.status()).toBe(200);

  const portraitBtn = guide.getByRole('button', {
    name: 'Inspect Thomas Holme portrait in full detail',
  });
  await expect(portraitBtn.locator('svg')).toHaveCount(0);
  await portraitBtn.click();
  const lightbox = page.getByRole('dialog', { name: 'Thomas Holme (1624–1695)' });
  await expect(lightbox).toBeVisible();
  await lightbox.getByRole('button', { name: 'Close' }).click();
  await expect(lightbox).toBeHidden();

  // Verify murmurs stay suppressed during Year 1 (Turn 0) & Guided Tour
  await page.waitForTimeout(3600);
  await expect(page.getByTestId('ambient-map-murmur')).toHaveCount(0);

  await expect(page.getByTestId('lens-bar-murmur-ticker')).toHaveCount(0);
  await expect(page.getByTestId('street-voice-ring')).toHaveCount(0);

  // Music & secondary controls live in Menu -> Settings while soundtrack stays active in background
  const menuTrigger = page
    .getByRole('banner')
    .getByRole('button', { name: 'Menu' });
  await menuTrigger.click();
  const mastheadMenu = page.locator('#masthead-menu');
  await expect(mastheadMenu).toBeVisible();
  await expect(
    mastheadMenu.getByRole('button', { name: /Sources Codex/i }),
  ).toBeVisible();
  const murmurToggleBtn = mastheadMenu.getByRole('button', {
    name: /Map Street Voices/i,
  });
  await expect(murmurToggleBtn).toHaveAttribute('aria-pressed', 'false');
  await murmurToggleBtn.click();
  await expect(murmurToggleBtn).toHaveAttribute('aria-pressed', 'true');
  await expect(page.getByTestId('lens-bar-murmur-ticker')).toHaveCount(0);
  await expect(page.getByTestId('street-voice-ring')).toHaveCount(0);
  await murmurToggleBtn.click();
  await expect(murmurToggleBtn).toHaveAttribute('aria-pressed', 'false');
  await expect(
    mastheadMenu.getByRole('button', { name: /^Theme/i }),
  ).toBeVisible();
  await page.waitForTimeout(160);
  await page.screenshot({
    path: 'tests/e2e/menu-popover-preview.png',
  });
  await mastheadMenu.getByRole('button', { name: /Settings/i }).click();
  await expect(mastheadMenu).toBeHidden();
  const settingsDialog = page.getByRole('dialog', { name: 'Settings' });
  await expect(settingsDialog).toBeVisible();

  // Verify Light / System / Dark theme switching updates <meta name="color-scheme"> and computed surface colors
  const themeGroup = settingsDialog.getByRole('group', { name: 'Color theme' });
  const sysThemeBtn = themeGroup.getByRole('button', { name: /^System/i });
  const darkThemeBtn = themeGroup.getByRole('button', { name: 'Dark', exact: true });
  const lightThemeBtn = themeGroup.getByRole('button', { name: 'Light', exact: true });
  await expect(sysThemeBtn).toHaveAttribute('aria-pressed', 'true');

  await darkThemeBtn.click();
  await expect(darkThemeBtn).toHaveAttribute('aria-pressed', 'true');
  const darkThemeCheck = await page.evaluate(() => ({
    meta: document.querySelector('meta[name="color-scheme"]')?.getAttribute('content'),
    rootScheme: getComputedStyle(document.documentElement).colorScheme,
    bodyBg: getComputedStyle(document.body).backgroundColor,
    stored: localStorage.getItem('color-scheme'),
  }));
  expect(darkThemeCheck.meta).toBe('dark');
  expect(darkThemeCheck.rootScheme).toContain('dark');
  expect(darkThemeCheck.bodyBg).toBe('rgb(22, 19, 15)');
  expect(darkThemeCheck.stored).toBe('dark');

  await lightThemeBtn.click();
  await expect(lightThemeBtn).toHaveAttribute('aria-pressed', 'true');
  const lightThemeCheck = await page.evaluate(() => ({
    meta: document.querySelector('meta[name="color-scheme"]')?.getAttribute('content'),
    rootScheme: getComputedStyle(document.documentElement).colorScheme,
    bodyBg: getComputedStyle(document.body).backgroundColor,
    stored: localStorage.getItem('color-scheme'),
  }));
  expect(lightThemeCheck.meta).toBe('light');
  expect(lightThemeCheck.rootScheme).toContain('light');
  expect(lightThemeCheck.bodyBg).toBe('rgb(243, 237, 224)');
  expect(lightThemeCheck.stored).toBe('light');

  await sysThemeBtn.click();
  await expect(sysThemeBtn).toHaveAttribute('aria-pressed', 'true');
  const sysRestoredCheck = await page.evaluate(() => ({
    meta: document.querySelector('meta[name="color-scheme"]')?.getAttribute('content'),
    stored: localStorage.getItem('color-scheme'),
  }));
  expect(sysRestoredCheck.meta).toBe('light dark');
  expect(sysRestoredCheck.stored).toBeNull();
  const pauseMusicBtn = settingsDialog.getByRole('button', { name: 'Pause music' });
  await expect(pauseMusicBtn).toBeVisible();
  await page.screenshot({
    path: 'tests/e2e/settings-preview.png',
  });
  await pauseMusicBtn.click();
  await expect(settingsDialog.getByRole('button', { name: 'Play music' })).toBeVisible();
  await settingsDialog.getByRole('button', { name: 'Play music' }).click();
  await expect(pauseMusicBtn).toBeVisible();
  const muteSfxBtn = settingsDialog.getByRole('button', { name: 'Mute sound effects' });
  await expect(muteSfxBtn).toBeVisible();
  await muteSfxBtn.click();
  await expect(settingsDialog.getByRole('button', { name: 'Enable sound effects' })).toBeVisible();
  await settingsDialog.getByRole('button', { name: 'Enable sound effects' }).click();
  await expect(muteSfxBtn).toBeVisible();
  const tickerSetting = settingsDialog.getByRole('button', { name: 'Street Voice ticker' });
  await expect(tickerSetting).toHaveAttribute('aria-pressed', 'false');
  await tickerSetting.click();
  await expect(tickerSetting).toHaveAttribute('aria-pressed', 'true');
  await settingsDialog.getByRole('button', { name: 'Close' }).click();
  await expect(settingsDialog).toBeHidden();

  // Verify desktop full-viewport cockpit layout fits cleanly without outer page scroll
  const cockpitCheck = await page.evaluate(() => ({
    scrollHeight: document.documentElement.scrollHeight,
    innerHeight: window.innerHeight,
  }));
  expect(cockpitCheck.scrollHeight).toBeLessThanOrEqual(
    cockpitCheck.innerHeight + 4,
  );
  await expect(page.getByText(/Live AI/i)).toHaveCount(0);
  await expect(page.getByText(/Steward Levers/i)).toHaveCount(0);
  await expect(page.getByLabel('Selected District Inspector')).toBeHidden();
  await expect(page.getByRole('region', { name: 'Levers', exact: true })).toBeHidden();
  await expect(page.getByRole('separator', { name: 'Resize map and side panel' })).toBeHidden();
  await page.getByRole('button', { name: 'Show Inspector', exact: true }).click();
  await page.getByRole('button', { name: 'Show Levers', exact: true }).click();
  await expect(page.getByRole('heading', { name: /Levers ·/i })).toBeVisible();

  // Clicking Frankford and clicking its Inspector title opens its primary-source History Dossier
  await page.locator('[data-district-id="frankford"]').click();
  await page
    .getByLabel('Selected District Inspector')
    .getByRole('button', { name: 'Frankford', exact: true })
    .click();
  const frankfordHistory = page.getByRole('dialog', { name: 'Frankford' });
  await expect(frankfordHistory).toBeVisible();
  await expect(frankfordHistory.getByText(/Incorporated March 7, 1800/i)).toBeVisible();
  await expect(
    frankfordHistory.getByText(/Frankford Arsenal \(1816\)/i).first(),
  ).toBeVisible();
  await expect(frankfordHistory.getByText(/Jolly Post Inn/i).first()).toBeVisible();
  await expect(
    frankfordHistory.getByText(/Borough of Frankford et al\. v\. Lennig/i).first(),
  ).toBeVisible();
  await page.screenshot({
    path: 'tests/e2e/frankford-history-preview.png',
  });
  await frankfordHistory.getByRole('button', { name: 'Close Dossier' }).click();
  await expect(frankfordHistory).toBeHidden();

  // Clicking Moyamensing keeps the district polygon AND pinned Charter lever simultaneously in view
  await page.locator('[data-district-id="moyamensing"]').click();
  await expect(
    page.getByRole('heading', { name: 'Moyamensing', exact: true }),
  ).toBeVisible();
  const moyaBox = await page
    .locator('[data-district-id="moyamensing"]')
    .boundingBox();
  const charterBox = await page
    .getByRole('button', { name: 'Charter', exact: true })
    .boundingBox();
  expect(moyaBox).not.toBeNull();
  expect(charterBox).not.toBeNull();
  expect(moyaBox!.y).toBeGreaterThanOrEqual(0);
  expect(moyaBox!.y + moyaBox!.height).toBeLessThanOrEqual(
    cockpitCheck.innerHeight,
  );
  expect(charterBox!.y).toBeGreaterThanOrEqual(0);
  expect(charterBox!.y + charterBox!.height).toBeLessThanOrEqual(
    cockpitCheck.innerHeight,
  );

  await page.screenshot({
    path: 'tests/e2e/cockpit-preview.png',
  });

  // Hovering Civic Institution options & Governance Modes & Civil Service Reform reveals structured popovers
  const levers = page.getByRole('region', { name: 'Levers', exact: true });
  await levers
    .getByRole('button', { name: 'Public & Civic School (£28)' })
    .hover();
  const schoolPopover = page.getByRole('tooltip', {
    name: /Public & Civic School/i,
  });
  await expect(schoolPopover).toBeVisible();
  await expect(schoolPopover.getByText(/A neighborhood school teaches/i)).toBeVisible();
  await expect(schoolPopover.getByText(/Solidarity \+10/i)).toBeVisible();
  await page.waitForTimeout(160);
  await page.screenshot({
    path: 'tests/e2e/institution-popover-preview.png',
  });

  await levers
    .getByRole('button', { name: 'Ward Political Club (£18)' })
    .hover();
  const clubPopover = page.getByRole('tooltip', {
    name: /Ward Political Club/i,
  });
  await expect(clubPopover).toBeVisible();
  await expect(
    clubPopover.getByText(/All Factions Patronage \+4/i),
  ).toBeVisible();

  await levers.getByRole('button', { name: /Broadside & Reading Room/ }).hover();
  const readingTip = levers.getByRole('tooltip', { name: /Broadside & Reading Room/i });
  await expect(readingTip).toContainText('A local press and reading room');
  await expect(readingTip).not.toContainText('Berger & Luckmann');
  await levers.getByRole('button', { name: 'biopolitical' }).hover();
  const healthTip = levers.getByRole('tooltip', { name: /Biopolitical Governance/i });
  await expect(healthTip).toContainText('Health boards oversee sanitation');
  await expect(healthTip).not.toContainText('Foucault');
  await levers.getByRole('button', { name: 'disciplinary' }).hover();
  const discPopover = page.getByRole('tooltip', {
    name: /Disciplinary Governance/i,
  });
  await expect(discPopover).toBeVisible();
  await expect(discPopover.getByText('£0 · 1 PC')).toBeVisible();
  await expect(discPopover.getByText(/Public Sphere −4/i)).toBeVisible();
  await page.waitForTimeout(160);
  await page.screenshot({
    path: 'tests/e2e/popover-preview.png',
  });

  await levers.getByRole('button', { name: 'sovereign' }).hover();
  const sovPopover = page.getByRole('tooltip', {
    name: /Sovereign Governance/i,
  });
  await expect(sovPopover).toBeVisible();
  await expect(sovPopover.getByText(/Currently active in Moyamensing/i)).toBeVisible();
  await expect(sovPopover.getByText(/Lowest policing upkeep/i)).toBeVisible();

  await levers
    .getByRole('button', { name: /City-Wide Civil Service Reform/i })
    .hover();
  const reformPopover = page.getByRole('tooltip', {
    name: /City-Wide Civil Service Reform/i,
  });
  await expect(reformPopover).toBeVisible();
  await expect(
    reformPopover.getByText(/Immediate Decree · Spend/i),
  ).toBeVisible();
  await expect(reformPopover.getByText(/All Factions Patronage −10/i)).toBeVisible();
  await page.mouse.move(10, 10);

  // Verify permanent Du Bois Interlocking Cohorts emblem renders (no prototype switcher bar)
  await expect(page.getByTestId('masthead-emblem')).toBeVisible();
  await expect(page.getByText(/Icon Prototype/i)).toHaveCount(0);

  // Top-bar KPI metrics each open their own explanation on click or hover
  const banner = page.getByRole('banner');
  await expect(banner.getByText(/Next Inflection/i)).toHaveCount(0);
  const kpiBannerBox = await banner.boundingBox();
  expect(kpiBannerBox).not.toBeNull();
  expect(kpiBannerBox!.height).toBeLessThan(90);

  // Verify turn-based masthead controls (Live auto-advance clock removed in favor of Civ VI pacing)
  await expect(
    banner.getByRole('button', { name: /live city clock|live clock speed/i }),
  ).toHaveCount(0);
  await expect(
    banner.getByRole('button', { name: /Advance 2 Years/i }),
  ).toBeVisible();
  await expect(
    banner.getByRole('button', { name: /\+10 Years/i }),
  ).toBeVisible();

  // Resting the mouse on a figure opens nothing. Pressing it does.
  await banner.getByRole('button', { name: /The city is doing/ }).hover();
  const doing = banner.getByRole('dialog', { name: 'How the city is doing' });
  await expect(doing).toBeHidden();
  await banner.getByRole('button', { name: /The city is doing/ }).click();
  await expect(doing).toBeVisible();
  for (const figure of ['Human Flourishing', 'Equity Floor', 'Solidarity', 'Legitimacy'])
    await expect(doing).toContainText(figure);
  await expect(doing).toContainText(/neighbors trust and help/i);
  await page.waitForTimeout(140);
  await page.screenshot({
    path: 'tests/e2e/kpi-popover-preview.png',
  });

  await banner.getByRole('button', { name: /Treasury/i }).click();
  const treasuryTip = banner.getByRole('tooltip', {
    name: /^Municipal Treasury/i,
  });
  await expect(treasuryTip).toBeVisible();
  await expect(
    treasuryTip.getByText(/Projected Net \(next 2 yrs\)/i),
  ).toBeVisible();
  await expect(treasuryTip.getByText(/Wage Tax Income/i)).toBeVisible();
  await expect(
    treasuryTip.getByText(/Civic Institutions Upkeep/i),
  ).toBeVisible();
  await expect(treasuryTip.getByText(/Ward Policing Upkeep/i)).toBeVisible();
  await expect(treasuryTip.getByText(/Built Corridors Upkeep/i)).toBeVisible();
  await page.waitForTimeout(140);
  await page.screenshot({
    path: 'tests/e2e/treasury-popover-preview.png',
  });

  await banner.getByRole('button', { name: /Political Capital/i }).click();
  await expect(
    banner.getByRole('tooltip', { name: /^Political Capital \(PC\)/i }),
  ).toBeVisible();

  await page.keyboard.press('Escape');
  await page.mouse.move(10, 10);

  // Hovering from Frankford to longer-named districts must never wrap the map header or shift the SVG
  const mapSvg = page.getByRole('group', {
    name: 'Interactive historical atlas map of Philadelphia districts and rivers',
  });
  await page.locator('[data-district-id="frankford"]').hover();
  const frankfordSvgBox = await mapSvg.boundingBox();
  await page.locator('[data-district-id="kensington"]').hover();
  const kensingtonSvgBox = await mapSvg.boundingBox();
  await page.locator('[data-district-id="old-city"]').hover();
  const oldCitySvgBox = await mapSvg.boundingBox();
  expect(frankfordSvgBox).not.toBeNull();
  expect(kensingtonSvgBox).not.toBeNull();
  expect(oldCitySvgBox).not.toBeNull();
  expect(kensingtonSvgBox!.y).toBe(frankfordSvgBox!.y);
  expect(kensingtonSvgBox!.height).toBe(frankfordSvgBox!.height);
  expect(oldCitySvgBox!.y).toBe(frankfordSvgBox!.y);
  expect(oldCitySvgBox!.height).toBe(frankfordSvgBox!.height);

  // Verify sticky overview header stays pinned at top
  const bannerBox = await page.getByRole('banner').boundingBox();
  expect(bannerBox).not.toBeNull();
  expect(bannerBox!.y).toBeLessThanOrEqual(2);
  for (const track of [
    '/audio/colonial-delaware-pastoral.mp3',
    '/audio/industrial-tension-wards.mp3',
    '/audio/commonwealth-flourishing.mp3',
    '/audio/tour-step-1.mp3',
    '/audio/tour-step-2.mp3',
    '/audio/tour-step-3.mp3',
    '/audio/tour-step-4.mp3',
    '/audio/tour-step-5.mp3',
    '/audio/sfx/select-ward.mp3',
    '/audio/sfx/switch-lens.mp3',
    '/audio/sfx/charter-institution.mp3',
    '/audio/sfx/build-corridor.mp3',
    '/audio/sfx/policy-decree.mp3',
    '/audio/sfx/turn-advance.mp3',
    '/audio/sfx/inflection-alert.mp3',
    '/audio/sfx/ui-open.mp3',
  ]) {
    const audioRes = await request.head(track);
    expect(audioRes.status()).toBe(200);
  }

  // 5. Step 1 -> 2: Click Kensington (Shackamaxon)
  await page.locator('[data-district-id="kensington"]').click();
  await expect(
    page.getByRole('heading', { name: 'Kensington (Shackamaxon)', exact: true }),
  ).toBeVisible();
  await expect(
    page.getByText('Lenape Custodians', { exact: true }).first(),
  ).toBeVisible();
  await expect(
    guide.getByRole('heading', { name: '2. Put On a Sociological Lens' }),
  ).toBeVisible();

  // Verify Street Voices are cleanly historical with no technical engine badges
  await expect(
    page.getByLabel('Selected District Inspector').getByText(/Gemini AI/i),
  ).toHaveCount(0);

  // 6. Step 2 -> 3: Switch through Sociological Lenses and verify shorthand Plate Keys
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
    if (name === 'Cohesion & Plausibility') {
      await expect(page.getByText(/Sol = Solidarity/i)).toBeVisible();
    }
    if (name === 'Power & Closure') {
      await expect(
        page.getByText(/Peak Cohort Exclusion \(↓ lower is better/i),
      ).toBeVisible();
    }
  }

  // Verify 1-5 hotkeys switch Sociological Lenses when not typing in an input
  await page.keyboard.press('2');
  await expect(
    page.getByRole('button', { name: 'Material & Rent', exact: true }),
  ).toHaveAttribute('aria-pressed', 'true');
  await page.keyboard.press('5');
  await expect(
    page.getByRole('button', { name: 'Contact & Sorting', exact: true }),
  ).toHaveAttribute('aria-pressed', 'true');
  await page.keyboard.press('1');
  await expect(
    page.getByRole('button', { name: 'Human Flourishing', exact: true }),
  ).toHaveAttribute('aria-pressed', 'true');

  // Verify Inspector clarifies Exclusion polarity (lower is better) & connects map "Excl" to Peak Exclusion
  const inspPanel = page.getByLabel('Selected District Inspector');
  const peakExclBtn = inspPanel.getByRole('button', {
    name: /Peak Exclusion: 28 \(Moderate\)/i,
  });
  await expect(peakExclBtn).toBeVisible();
  await peakExclBtn.click();
  const exclTip = inspPanel.getByRole('tooltip', {
    name: /Status Exclusion \(Lower Is Better\)/i,
  });
  await expect(exclTip).toBeVisible();
  await expect(exclTip.getByText(/Directly lowers Dignity/i)).toBeVisible();
  await page.keyboard.press('Escape');
  await page.mouse.move(10, 10);
  await expect(
    guide.getByRole('heading', { name: '3. Charter a Civic Institution' }),
  ).toBeVisible();

  // 7. Step 3 -> 4 -> 5: First click selects an institution; clicking an already-selected tile charters it
  const schoolOptBtn = page.getByRole('button', {
    name: /^Public & Civic School \(£28\)$/i,
  });
  const mutualOptBtn = page.getByRole('button', { name: /^Mutual-Aid Society \(£24\)$/i });
  await schoolOptBtn.click();
  await expect(schoolOptBtn).toHaveAttribute('aria-pressed', 'true');
  await expect(page.getByText('Civic Institutions (2)')).toHaveCount(0);
  await mutualOptBtn.click();
  await expect(mutualOptBtn).toHaveAttribute('aria-pressed', 'true');
  await expect(page.getByText('Civic Institutions (2)')).toHaveCount(0);
  await mutualOptBtn.click();
  await expect(page.getByText('Civic Institutions (2)')).toBeVisible();

  const receipt = page.getByRole('status');
  await expect(
    receipt.getByText('Chartered Kensington Mutual-Aid & Beneficial Society'),
  ).toBeVisible();
  await expect(receipt.getByText('Solidarity +10')).toBeVisible();

  const inspector = page.getByLabel('Selected District Inspector');
  await expect(
    inspector.getByText(
      'Newly Chartered: Kensington Mutual-Aid & Beneficial Society',
    ),
  ).toBeVisible();
  await expect(inspector.getByText('+10', { exact: true })).toBeVisible();

  await expect(page.getByTestId('map-action-callout')).toBeVisible();
  await expect(
    guide.getByText(/Well done, Friend Steward! Chartering Kensington Mutual-Aid/i),
  ).toBeVisible();
  await expect(
    guide.getByRole('heading', { name: '4. How a Turn Works & Advance Time' }),
  ).toBeVisible();
  await expect(
    guide.getByText('What happens each 2-year Turn:'),
  ).toBeVisible();

  const afterCharterScroll = await page.evaluate(() => ({
    scrollHeight: document.documentElement.scrollHeight,
    innerHeight: window.innerHeight,
  }));
  expect(afterCharterScroll.scrollHeight).toBeLessThanOrEqual(
    afterCharterScroll.innerHeight + 4,
  );
  await page.screenshot({
    path: 'tests/e2e/charter-feedback-preview.png',
  });

  await page.getByRole('button', { name: 'Advance 2 Years' }).click();
  const turn1Briefing = page.getByRole('dialog');
  await expect(turn1Briefing).toBeVisible();
  await expect(turn1Briefing.getByText(/New Reckoning · Turn 1 \(1684\)/i)).toBeVisible();
  await expect(turn1Briefing.getByText('Bright Spot · Ward Outlier')).toBeVisible();
  await expect(turn1Briefing.getByText('Strain Signal · Ward Outlier')).toBeVisible();
  await expect(turn1Briefing.getByText('City Activity on Its Own')).toBeVisible();
  await expect(
    turn1Briefing.getByText('Thomas Holme · Situation Overview'),
  ).toBeVisible();
  // Chat inline with Thomas Holme right inside Turn Briefing (+ voice mic control present)
  await expect(turn1Briefing.getByTestId('holme-mic-btn')).toBeVisible();
  await turn1Briefing
    .getByRole('textbox', { name: 'Ask Thomas Holme about this turn' })
    .fill('What should I focus on in 1684?');
  await turn1Briefing.getByRole('button', { name: 'Ask', exact: true }).click();
  await expect(
    turn1Briefing.getByText('What should I focus on in 1684?'),
  ).toBeVisible();
  await expect(turn1Briefing.getByText('Thomas Holme').nth(1)).toBeVisible();

  await page.screenshot({
    path: 'tests/e2e/turn-briefing-preview.png',
  });
  await turn1Briefing
    .getByRole('button', { name: /Enter 1684 Atlas/i })
    .click();
  await expect(turn1Briefing).toBeHidden();
  expect(await page.getByTestId('autonomous-event-pin').count()).toBeGreaterThanOrEqual(1);
  await expect(
    page.getByRole('button', { name: 'Briefing', exact: true }),
  ).toHaveCount(0);

  // Reopen Turn Briefing cleanly by clicking the top-bar Year/Turn pill
  await page.getByRole('button', { name: /Reopen Turn 1 \(1684\) Briefing/i }).click();
  await expect(turn1Briefing).toBeVisible();
  await turn1Briefing
    .getByRole('button', { name: /Enter 1684 Atlas/i })
    .click();
  await expect(turn1Briefing).toBeHidden();

  await expect(page.getByText('1684 · Turn 1')).toBeVisible();
  await expect(
    guide.getByRole('heading', { name: '5. Quick Mastery Check' }),
  ).toBeVisible();

  // Verify game state & tutorial progress persist cleanly across browser refresh
  await page.reload();
  await expect(page.getByText('1684 · Turn 1')).toBeVisible();
  await expect(
    page.getByRole('heading', { name: 'Kensington (Shackamaxon)', exact: true }),
  ).toBeVisible();
  await expect(page.getByText('Civic Institutions (2)')).toBeVisible();
  await expect(
    guide.getByRole('heading', { name: '5. Quick Mastery Check' }),
  ).toBeVisible();

  // Capture desktop visual verification screenshot of the updated Atlas at scroll top
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.waitForTimeout(100);
  await page.screenshot({
    path: 'tests/e2e/atlas-preview.png',
    fullPage: true,
  });

  // Verify clickable Portrait & Era style explanations in Civic Almanac
  await menuTrigger.click();
  await mastheadMenu.getByRole('button', { name: /Civic Almanac/ }).click();
  const almanac = page.getByRole('dialog');
  await almanac.getByRole('tab', { name: /Portrait/ }).click();
  await expect(almanac.getByText(/Why this is the current portrait:/i)).toBeVisible();
  await page.screenshot({
    path: 'tests/e2e/portrait-modal-preview.png',
  });
  await almanac.getByRole('button', { name: 'Close' }).click();
  await expect(almanac).toBeHidden();

  await page.getByRole('banner').getByRole('button', { name: /Proprietary Copperplate/i }).click();
  await expect(almanac.getByText(/Why the Atlas Reads/i)).toHaveCount(0);
  await expect(almanac.getByText(/Visual Periods · Era 1/i)).toBeVisible();
  await almanac.getByRole('button', { name: 'Close' }).click();
  await expect(almanac).toBeHidden();

  await expect(page.getByRole('region', { name: 'Civic Almanac Summary' })).toHaveCount(0);

  // Verify Save / Load dialog via Menu: auto-save banner + named slot creation + export/import controls
  await menuTrigger.click();
  await expect(mastheadMenu).toBeVisible();
  await mastheadMenu.getByRole('button', { name: /Save & Load Progress/i }).click();
  const saveDialog = page.getByRole('dialog', { name: 'Save & Load Progress' });
  await expect(saveDialog).toBeVisible();
  await expect(saveDialog.getByText(/Auto-saved in this browser/i)).toBeVisible();
  await saveDialog
    .getByRole('textbox', { name: 'Save slot name' })
    .fill('1684 Checkpoint');
  await saveDialog.getByRole('button', { name: 'Save Slot', exact: true }).click();
  await expect(
    saveDialog.getByText('1684 Checkpoint', { exact: true }),
  ).toBeVisible();
  await page.screenshot({
    path: 'tests/e2e/saveload-preview.png',
  });
  await saveDialog.getByRole('button', { name: 'Back to Atlas' }).click();
  await expect(saveDialog).toBeHidden();

  // 8. Test Consult Holme chat tab (deterministic fallback under ?ai=off) & mic button; typing digits does not switch lens
  await guide.getByRole('button', { name: 'Consult Holme', exact: true }).click();
  await expect(guide.getByTestId('holme-mic-btn')).toBeVisible();
  const askInput = guide.getByRole('textbox', { name: 'Ask Thomas Holme' });
  await askInput.click();
  await askInput.type('Explain 2 trends in Anomie');
  await expect(
    page.getByRole('button', { name: 'Material & Rent', exact: true }),
  ).toHaveAttribute('aria-pressed', 'false');
  await expect(
    page.getByRole('button', { name: 'Human Flourishing', exact: true }),
  ).toHaveAttribute('aria-pressed', 'true');
  await guide.getByRole('button', { name: 'Ask', exact: true }).click();
  await expect(guide.getByText(/Anomie/i).first()).toBeVisible();
  await expect(guide.getByText(/Friend Steward, in this survey/).first()).toBeVisible();
  await expect(page.locator('html')).not.toHaveAttribute('data-speech-requested', 'true');
  await askInput.blur();

  // Murmurs default to Off even outside Year 1 & Guided Tour until opted in; once enabled, they overlay unclipped
  const murmurCard = page.getByTestId('ambient-map-murmur');
  await expect(murmurCard).toHaveCount(0);
  await menuTrigger.click();
  await expect(murmurToggleBtn).toHaveAttribute('aria-pressed', 'false');
  await murmurToggleBtn.click();
  await expect(murmurToggleBtn).toHaveAttribute('aria-pressed', 'true');
  await page.keyboard.press('Escape');
  await expect(mastheadMenu).toBeHidden();

  await expect(murmurCard).toBeVisible({ timeout: 6000 });
  const murmurBox = await murmurCard.boundingBox();
  expect(murmurBox).not.toBeNull();
  expect(murmurBox!.x).toBeGreaterThanOrEqual(0);
  expect(murmurBox!.y).toBeGreaterThanOrEqual(0);
  expect(murmurBox!.x + murmurBox!.width).toBeLessThanOrEqual(1440);
  expect(murmurBox!.y + murmurBox!.height).toBeLessThanOrEqual(900);
  expect(murmurBox!.width).toBeGreaterThanOrEqual(260);
  const rightEdgeHit = await murmurCard.evaluate((el) => {
    const r = el.getBoundingClientRect();
    const hit = document.elementFromPoint(r.right - 8, r.top + r.height / 2);
    return Boolean(hit && el.contains(hit));
  });
  expect(rightEdgeHit).toBe(true);

  // Spend remaining Political Capital until 0/8 and verify End-Turn highlight appears
  const charterBtn = levers.getByRole('button', { name: 'Charter', exact: true });
  for (let i = 0; i < 8; i++) {
    const pcText = await levers.textContent();
    if (pcText?.includes('Political Capital: 0/')) break;
    if ((await charterBtn.getAttribute('aria-disabled')) !== 'true') {
      await charterBtn.click();
    } else {
      const discBtn = levers.getByRole('button', { name: 'disciplinary' });
      const bioBtn = levers.getByRole('button', { name: 'biopolitical' });
      if ((await discBtn.getAttribute('aria-disabled')) !== 'true') {
        await discBtn.click();
      } else if ((await bioBtn.getAttribute('aria-disabled')) !== 'true') {
        await bioBtn.click();
      } else {
        break;
      }
    }
  }

  const advanceBtn = page.getByRole('button', { name: 'Advance 2 Years' });
  await expect(advanceBtn).toHaveAttribute('data-turn-ready', 'true');
  await expect(
    levers.getByText('No Political Capital left'),
  ).toBeVisible();
  const endTurnBannerBtn = levers.getByRole('button', {
    name: /End Turn \(\+2 yrs\)/i,
  });
  await expect(endTurnBannerBtn).toBeVisible();

  const turnReadyScroll = await page.evaluate(() => ({
    scrollHeight: document.documentElement.scrollHeight,
    innerHeight: window.innerHeight,
  }));
  expect(turnReadyScroll.scrollHeight).toBeLessThanOrEqual(
    turnReadyScroll.innerHeight + 4,
  );

  await page.screenshot({
    path: 'tests/e2e/turn-ready-preview.png',
  });

  await endTurnBannerBtn.click();
  const turn2Briefing = page.getByRole('dialog');
  await expect(turn2Briefing).toBeVisible();
  await expect(turn2Briefing.getByText(/New Reckoning · Turn 2 \(1686\)/i)).toBeVisible();
  await turn2Briefing
    .getByRole('button', { name: /Enter 1686 Atlas/i })
    .click();
  await expect(turn2Briefing).toBeHidden();

  await expect(page.getByText('1686 · Turn 2')).toBeVisible();
  await expect(advanceBtn).not.toHaveAttribute('data-turn-ready', 'true');

  // Verify Hide/Show for Inspector & Levers on right rail, plus horizontal resizing of Holme left push drawer
  const initialHolmeBox = await guide.boundingBox();
  expect(initialHolmeBox).not.toBeNull();
  const mapStageBoxOpen = await mapSvg.boundingBox();
  expect(mapStageBoxOpen).not.toBeNull();

  await page.getByRole('button', { name: 'Hide District Inspector' }).click();
  await page.getByRole('button', { name: 'Hide Levers' }).click();
  await expect(page.getByRole('button', { name: 'Show Inspector', exact: true })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Show Levers', exact: true })).toBeVisible();

  await page.getByRole('button', { name: 'Show Inspector', exact: true }).click();
  await page.getByRole('button', { name: 'Show Levers', exact: true }).click();

  const holmeSplitter = page.getByRole('separator', {
    name: 'Resize Thomas Holme panel',
  });
  const splitterBox = await holmeSplitter.boundingBox();
  expect(splitterBox).not.toBeNull();
  await page.mouse.move(
    splitterBox!.x + splitterBox!.width / 2,
    splitterBox!.y + splitterBox!.height / 2,
  );
  await page.mouse.down();
  await page.mouse.move(
    splitterBox!.x + splitterBox!.width / 2 + 64,
    splitterBox!.y + splitterBox!.height / 2,
    { steps: 4 },
  );
  await page.mouse.up();
  const draggedHolmeBox = await guide.boundingBox();
  expect(draggedHolmeBox).not.toBeNull();
  expect(draggedHolmeBox!.width).toBeGreaterThan(initialHolmeBox!.width + 40);

  const postDragScroll = await page.evaluate(() => ({
    scrollHeight: document.documentElement.scrollHeight,
    innerHeight: window.innerHeight,
  }));
  expect(postDragScroll.scrollHeight).toBeLessThanOrEqual(
    postDragScroll.innerHeight + 4,
  );

  // Minimize left push drawer cleanly, verify map expands & Tutorial button restores it
  await guide.getByRole('button', { name: 'Minimize guide' }).click();
  await expect(guide).toBeHidden();
  const tutorialBtn = page.getByRole('button', { name: 'Open tutorial with Thomas Holme', exact: true });
  await expect(tutorialBtn).toBeVisible();
  const mapStageBoxCollapsed = await mapSvg.boundingBox();
  expect(mapStageBoxCollapsed).not.toBeNull();
  expect(mapStageBoxCollapsed!.width).toBeGreaterThan(mapStageBoxOpen!.width + 150);
  await page.screenshot({
    path: 'tests/e2e/holme-collapsed-preview.png',
  });
  await tutorialBtn.click();
  await expect(guide).toBeVisible();
  await guide.getByRole('button', { name: 'Minimize guide' }).click();
  await expect(guide).toBeHidden();

  const menuTriggerEnd = page
    .getByRole('banner')
    .getByRole('button', { name: 'Menu' });
  await menuTriggerEnd.click();
  const mastheadMenuEnd = page.locator('#masthead-menu');
  await expect(mastheadMenuEnd).toBeVisible();
  await mastheadMenuEnd
    .getByRole('button', { name: /Sources Codex/i })
    .click();
  const codex = page.getByRole('dialog', { name: 'Sources Codex' });
  await expect(codex).toBeVisible();
  await expect(
    codex.getByRole('button', { name: /\bAll Sources\s+\d+\b/ }),
  ).toBeVisible();
  await expect(
    codex.getByRole('button', { name: /\bSociological Theory\s+\d+\b/ }),
  ).toBeVisible();
  await expect(
    codex.getByRole('button', { name: /\bContact & Sorting\s+\d+\b/ }),
  ).toBeVisible();
  await expect(codex.getByTestId('codex-results-summary')).toContainText(
    /Showing \d+ of \d+ primary sources/,
  );
  await expect(codex.getByText('Peter L. Berger & Thomas Luckmann')).toBeVisible();
  await expect(codex.getByText('Albert Memmi')).toBeVisible();
  await expect(codex.getByText('W.E.B. Du Bois').first()).toBeVisible();

  await codex.getByRole('button', { name: 'Close' }).click();
  await expect(codex).toBeHidden();

  // Verify turn controls stay before the view switch and Menu
  const topBanner = page.getByRole('banner');
  const advTopBtn = topBanner.getByRole('button', { name: 'Advance 2 Years', exact: true });
  const plus10TopBtn = topBanner.getByRole('button', { name: '+10 Years', exact: true });
  const aBox = await advTopBtn.boundingBox();
  const pBox = await plus10TopBtn.boundingBox();
  const simpleBox = await topBanner.getByRole('button', { name: 'Simple view' }).boundingBox();
  const mBox = await menuTriggerEnd.boundingBox();
  expect(aBox && pBox && simpleBox && mBox).toBeTruthy();
  expect(aBox!.x).toBeLessThan(pBox!.x);
  expect(pBox!.x).toBeLessThan(simpleBox!.x);
  expect(simpleBox!.x).toBeLessThan(mBox!.x);
  expect((await topBanner.boundingBox())!.height).toBeLessThan(90);

  const lensNav = page.getByRole('navigation', { name: 'Sociological Lenses' });
  const sortingLensBtn = lensNav.getByRole('button', { name: 'Contact & Sorting' });
  await sortingLensBtn.click();
  await sortingLensBtn.hover();
  const sortingLensTip = lensNav.locator('#lens-tip-sorting');
  await expect(sortingLensTip).toBeVisible();
  await expect(sortingLensTip).toContainText(/crosscutting Public Spheres/i);
  await expect(lensNav.getByText(/Simmel · Schelling · Axelrod/i)).toHaveCount(0);
  await expect(lensNav.getByRole('button', { name: 'sources' })).toHaveCount(0);

  const lensTicker = lensNav.getByTestId('lens-bar-murmur-ticker');
  await expect(lensTicker).toBeVisible();
  await expect(page.getByTestId('street-voice-ring')).toHaveCount(1);
  await expect(lensTicker.getByText('Inspect →')).toHaveCount(0);
  const tickerTrigger = lensTicker.locator('button').first();
  const firstVoiceWard = (await tickerTrigger.locator('span').nth(1).innerText()).trim();
  await tickerTrigger.hover();
  const murmurPopover = lensNav.locator('#lens-murmur-popover');
  await expect(murmurPopover).toBeVisible();
  await expect(murmurPopover).toContainText(`Click ticker or card to inspect ${firstVoiceWard}`);
  await murmurPopover.click();
  const inspectorHeading = page.locator('[aria-label="Selected District Inspector"] h2').first();
  await expect(inspectorHeading).toContainText(firstVoiceWard);

  await lensTicker.getByRole('button', { name: 'Next street voice' }).click();
  const nextVoiceWard = (await tickerTrigger.locator('span').nth(1).innerText()).trim();
  await tickerTrigger.click();
  await expect(inspectorHeading).toContainText(nextVoiceWard);

  await menuTriggerEnd.click();
  await mastheadMenuEnd.getByRole('button', { name: /Sources Codex/i }).click();
  await expect(codex).toBeVisible();
  await codex.getByRole('button', { name: /\bContact & Sorting\s+\d+\b/ }).click();
  await expect(
    codex.getByText(/Contact & Sorting Lens · Simmel · Schelling · Axelrod/i),
  ).toBeVisible();
  await expect(codex.getByText('Georg Simmel')).toBeVisible();
  await expect(codex.getByText('Thomas C. Schelling')).toBeVisible();
  await expect(codex.getByText('Robert Axelrod')).toBeVisible();
  await codex.getByRole('button', { name: 'Close' }).click();
  await expect(codex).toBeHidden();

  // 9. Navigate to Admin Observatory via Menu -> Settings -> Advanced & Diagnostics
  await menuTriggerEnd.click();
  await expect(mastheadMenuEnd).toBeVisible();
  await mastheadMenuEnd.getByRole('button', { name: /Settings/i }).click();
  const settingsForAdmin = page.getByRole('dialog', { name: 'Settings' });
  await expect(tickerSetting).toHaveAttribute('aria-pressed', 'true');
  await tickerSetting.click();
  await expect(lensTicker).toHaveCount(0);
  await expect(page.getByTestId('street-voice-ring')).toHaveCount(0);
  await expect(settingsForAdmin.getByRole('button', { name: 'Map Street Voices' })).toHaveAttribute('aria-pressed', 'true');
  await settingsForAdmin.getByText(/Advanced & Diagnostics/i).click();
  await settingsForAdmin.getByRole('button', { name: 'Open Admin' }).click();
  await expect(
    page.getByRole('heading', { name: /Telemetry & Admin Observatory/i }),
  ).toBeVisible();
  await expect(page.getByText('Runtime LLM Spend by Model')).toBeVisible();
  await expect(page.getByText('One-Time Build & Creative Asset Ledger (Separate from Runtime)')).toBeVisible();
  await page.screenshot({
    path: 'tests/e2e/admin-preview.png',
    fullPage: true,
  });

  const otlpRes = await request.get('/api/admin/export/otlp');
  expect(otlpRes.status()).toBe(200);
  const otlpJson = (await otlpRes.json()) as {
    resourceSpans: { scopeSpans: { spans: unknown[] }[] }[];
  };
  expect(otlpJson.resourceSpans[0].scopeSpans[0].spans.length).toBeGreaterThan(0);
});

test('Fresh root visit opens Civ-style Title Menu, stabilizes Era Folio with zero drift, and starts at the law desk', async ({
  page,
}) => {
  await page.goto('/');
  const titleMenu = page.getByTestId('title-menu');
  await expect(titleMenu).toBeVisible();

  await titleMenu.getByTestId('title-new-game').click();
  await expect(titleMenu.getByTestId('title-era-frame')).toBeVisible();

  const launchBtn = titleMenu.getByTestId('launch-era-button');
  const yPositions: number[] = [];
  for (const eraId of ['era1', 'era2', 'era3', 'era4'] as const) {
    await titleMenu.getByTestId(`era-option-${eraId}`).click();
    const box = await launchBtn.boundingBox();
    expect(box).not.toBeNull();
    yPositions.push(Math.round(box!.y));
  }
  expect(new Set(yPositions).size).toBe(1);

  await titleMenu.getByTestId('title-era-artwork-btn').click();
  const eraArtworkDialog = page.getByRole('dialog', {
    name: /Era IV: The Public Commons/i,
  });
  await expect(eraArtworkDialog).toBeVisible();
  await eraArtworkDialog.getByRole('button', { name: 'Close' }).click();
  await expect(eraArtworkDialog).toBeHidden();

  await titleMenu.getByTestId('title-guide-portrait-btn').click();
  const guidePortraitDialog = page.getByRole('dialog', {
    name: /Dr\. Mara Osei/i,
  });
  await expect(guidePortraitDialog).toBeVisible();
  await guidePortraitDialog.getByRole('button', { name: 'Close' }).click();
  await expect(guidePortraitDialog).toBeHidden();

  await titleMenu.getByTestId('era-option-portrait-era3').click();
  const era3PortraitDialog = page.getByRole('dialog', {
    name: /Sadie T\.M\. Alexander/i,
  });
  await expect(era3PortraitDialog).toBeVisible();
  await era3PortraitDialog.getByRole('button', { name: 'Close' }).click();
  await expect(era3PortraitDialog).toBeHidden();

  // A law comes before any story, whatever the Era.
  await titleMenu.getByTestId('era-option-era4').click();
  await launchBtn.click();
  await leaveLawDesk(page);
  await expect(page.getByRole('region', { name: 'City paper' })).toContainText('Philadelphia · 1980');
  await openPrologue(page);
  await expect(page.getByRole('dialog', { name: 'The Public Commons' })).toBeVisible();

  await page.reload();
  await expect(page.getByTestId('title-menu')).toBeVisible();
});

test('Multi-Era launch (Era II Du Bois & Era III Sadie Alexander) serves assets, displays $ currency, and advances turns', async ({
  page,
  request,
}) => {
  const pageErrors: string[] = [];
  page.on('pageerror', (err) => pageErrors.push(err.message));

  // Verify new portraits, plates, and multi-era audio files return 200
  for (const asset of [
    '/assets/dubois-portrait.jpg',
    '/assets/alexander-portrait.jpg',
    '/assets/archivist-portrait.jpg',
    '/assets/era2-prologue-1.jpg',
    '/assets/era3-prologue-1.jpg',
    '/assets/era4-prologue-1.jpg',
    '/audio/era2-prologue-1.mp3',
    '/audio/era2-tour-step-1.mp3',
    '/audio/era3-prologue-1.mp3',
    '/audio/era3-tour-step-1.mp3',
    '/audio/era4-prologue-1.mp3',
    '/audio/era4-tour-step-1.mp3',
  ]) {
    const res = await request.head(asset);
    expect(res.status()).toBe(200);
  }

  const inAtlas = page.getByRole('button', { name: 'or start in the full Atlas' });
  // Launch Era II (1854 · Workshop of the World · W.E.B. Du Bois · $) via Menu -> Title Screen
  await page.goto('/?skipIntro=1&ai=off');
  await page.getByRole('banner').getByRole('button', { name: 'Menu' }).click();
  await page.locator('#masthead-menu').getByRole('button', { name: /Title Screen · Switch Era/i }).click();
  await page.getByTestId('title-menu').getByTestId('title-new-game').click();
  await page.getByTestId('era-option-era2').click();
  await inAtlas.click();
  await leaveLawDesk(page);
  await openPrologue(page);

  const era2Prologue = page.getByRole('dialog', { name: 'Workshop of the World' });
  await expect(era2Prologue).toBeVisible();
  await era2Prologue.getByRole('button', { name: 'Begin Narrated Prologue' }).click();
  await era2Prologue.getByRole('button', { name: 'Next', exact: true }).click();
  await expect(
    era2Prologue.getByText(/Equal transit does not yield without struggle/i),
  ).toBeVisible();
  await era2Prologue.getByTestId('prologue-main-menu-btn').click();
  await expect(page.getByTestId('title-menu')).toBeVisible();

  await page.getByTestId('title-menu').getByTestId('title-new-game').click();
  await page.getByTestId('era-option-era2').click();
  await inAtlas.click();
  await leaveLawDesk(page);
  await openPrologue(page);
  await expect(era2Prologue).toBeVisible();
  await era2Prologue.getByRole('button', { name: 'Skip to Atlas →' }).click();
  await expect(era2Prologue).toBeHidden();

  await expect(page.locator('[data-era-phase="workshop"]')).toBeVisible();
  await expect(page.getByRole('banner')).toContainText('1854');
  await expect(page.getByRole('banner')).toContainText('$260');
  const duboisGuide = page.getByRole('complementary', {
    name: 'W.E.B. Du Bois Guided Tutorial',
  });
  await expect(duboisGuide).toBeVisible();
  await expect(duboisGuide).toContainText('W.E.B. Du Bois');

  await page.getByRole('button', { name: 'Advance 2 Years', exact: true }).click();
  await expect(page.getByRole('banner')).toContainText('1856');
  const turnBriefing = page.getByRole('dialog', { name: /Philadelphia in 1856/i });
  await expect(turnBriefing).toBeVisible();
  await expect(turnBriefing).toContainText('W.E.B. Du Bois');
  await expect(turnBriefing).toContainText('$296');
  await turnBriefing.getByRole('button', { name: 'Enter 1856 Atlas →' }).click();
  await expect(turnBriefing).toBeHidden();

  // Switch via Menu -> Title Screen -> Launch Era III (1920 · Lines on the Map · Sadie T.M. Alexander · $)
  await page.getByRole('banner').getByRole('button', { name: 'Menu' }).click();
  await page.locator('#masthead-menu').getByRole('button', { name: /Title Screen · Switch Era/i }).click();
  await expect(page.getByTestId('title-menu')).toBeVisible();
  await page.getByTestId('title-menu').getByTestId('title-new-game').click();
  await page.getByTestId('era-option-era3').click();
  await inAtlas.click();
  await leaveLawDesk(page);
  await openPrologue(page);

  const era3Prologue = page.getByRole('dialog', { name: 'Lines on the Map' });
  await expect(era3Prologue).toBeVisible();
  await era3Prologue.getByRole('button', { name: 'Skip to Atlas →' }).click();
  await expect(era3Prologue).toBeHidden();

  await expect(page.locator('[data-era-phase="redline"]')).toBeVisible();
  await expect(page.getByRole('banner')).toContainText('1920');
  await expect(page.getByRole('banner')).toContainText('$300');
  await expect(
    page.getByRole('complementary', { name: 'Sadie T.M. Alexander Guided Tutorial' }),
  ).toBeVisible();

  await page.getByRole('button', { name: 'Advance 2 Years', exact: true }).click();
  await expect(page.getByRole('banner')).toContainText('1922');

  expect(pageErrors).toEqual([]);
});

test('Holme turn briefing does not duplicate in chat across page reloads', async ({
  page,
}) => {
  await page.goto('/?skipIntro=1&ai=off');
  await page.getByRole('button', { name: 'Advance 2 Years', exact: true }).click();
  await expect(page.getByRole('banner')).toContainText('1684');

  const briefingDialog = page.getByRole('dialog', { name: /Reckoning/i });
  if (await briefingDialog.isVisible().catch(() => false)) {
    await briefingDialog.getByRole('button', { name: /Close|Continue/i }).first().click();
    await expect(briefingDialog).toBeHidden();
  }

  await page.reload();
  await page.waitForLoadState('networkidle');
  await page.reload();
  await page.waitForLoadState('networkidle');

  const guide = page.getByRole('complementary', {
    name: 'Thomas Holme Guided Tutorial',
  });
  await guide.getByRole('button', { name: 'Consult Holme', exact: true }).click();
  await expect(guide.getByText(/Here stands our reckoning for 1684/i)).toHaveCount(1);
});

test('District petition can be previewed, undone, resumed and fulfilled', async ({ page }) => {
  await page.goto('/?skipIntro=1&ai=off');
  const review = page.getByRole('button', { name: /District petitions/ });
  await review.click();
  const dialog = page.getByRole('dialog', { name: 'District petitions' });
  await dialog.getByRole('button', { name: 'Pledge +5 Bodily Health' }).click();
  const aid = dialog.getByRole('button', { name: /Mutual aid/ });
  await expect(aid).toContainText('51.4');
  await aid.click();
  await expect(dialog).toContainText('£196');
  await dialog.getByRole('button', { name: /Undo/ }).click();
  await expect(dialog).toContainText('£220');
  await aid.click();
  await page.reload();
  await expect(review).toContainText('51.4 / 44');
  await page.getByRole('button', { name: 'Advance 2 Years' }).click();
  await expect(page.getByRole('dialog')).toContainText('Promise kept');
  await page.getByRole('button', { name: 'Enter 1684 Atlas →' }).click();
  await expect(review).toContainText('1 / 8 seals');
  await expect(review).toContainText('+£14');
  await expect(page.getByRole('button', { name: /Undo/ })).toHaveCount(0);
});

test('Narration speed persists and fits in the narrow guide toolbar', async ({ page }) => {
  await page.goto('/?ai=off&intro=1');
  const prologue = page.getByRole('dialog', { name: 'Between Two Rivers' });
  const prologueSpeed = prologue.getByRole('combobox', { name: 'Narration speed' });
  await expect(prologueSpeed).toHaveValue('1');
  await prologueSpeed.selectOption('1.25');
  await prologue.getByRole('button', { name: 'Begin Narrated Prologue' }).click();
  const playbackRates = () =>
    prologue.locator('audio').evaluateAll((tracks) =>
      tracks.map((track) => (track as HTMLAudioElement).playbackRate),
    );
  await expect.poll(playbackRates).toEqual([1.25, 1]);
  await prologueSpeed.selectOption('1.5');
  await prologue.getByRole('button', { name: 'Next', exact: true }).click();
  await expect.poll(playbackRates).toEqual([1.5, 1]);
  await prologue.getByRole('button', { name: 'Skip to Atlas →' }).click();

  const resize = page.getByRole('separator', { name: 'Resize Thomas Holme panel' });
  for (let press = 0; press < 3; press++) {
    await resize.press('ArrowLeft');
  }

  const guide = page.getByRole('complementary', { name: 'Thomas Holme Guided Tutorial' });
  const guideSpeed = guide.getByRole('combobox', { name: 'Narration speed' });
  await expect(guideSpeed).toHaveValue('1.5');
  for (const name of ['Speak Aloud', 'Pause Voice', 'Resume Voice']) {
    const button = guide.getByRole('button', { name, exact: true });
    await expect(button).toBeVisible();
    const speedBox = await guideSpeed.boundingBox();
    const buttonBox = await button.boundingBox();
    expect(speedBox).not.toBeNull();
    expect(buttonBox).not.toBeNull();
    expect(Math.abs(speedBox!.y - buttonBox!.y)).toBeLessThan(4);
    await button.click();
  }

  await guide.getByRole('button', { name: 'Consult Holme' }).click();
  await guideSpeed.selectOption('0.75');
  await page.reload();
  await expect(guideSpeed).toHaveValue('0.75');
});

test('Menu music respects preferences and yields to the Prologue', async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem('the-public-city:music:v1', JSON.stringify({
      enabled: false, autoMood: false, volume: 0.2,
      trackId: 'industrial-tension-wards', currentTime: 17,
    }));
    // The soundtrack uses detached Audio elements.
    const play = HTMLMediaElement.prototype.play;
    HTMLMediaElement.prototype.play = function () {
      if (this.src.endsWith('/bells-over-the-delaware.mp3')) {
        Object.assign(window, { menuAudio: this });
      }
      return play.call(this);
    };
  });
  await page.goto('/');
  const menu = page.getByTestId('title-menu');
  const music = menu.getByRole('button', { name: 'Music', exact: true });
  const playing = () => page.evaluate(() => {
    const audio = (window as Window & { menuAudio?: HTMLAudioElement }).menuAudio;
    return !!audio && !audio.paused && audio.loop && audio.currentTime > 0 && audio.volume === 0.2;
  });
  expect(await playing()).toBe(false);
  await expect(music).toHaveAttribute('aria-pressed', 'false');
  await music.click();
  await expect.poll(playing).toBe(true);
  await expect(music).toHaveAttribute('aria-pressed', 'true');
  await music.click();
  await expect.poll(playing).toBe(false);
  await menu.getByRole('button', { name: 'Settings' }).click();
  await expect(page.getByText('Menu theme · Bells Over the Delaware')).toBeVisible();
  await page.getByRole('button', { name: 'Play music' }).click();
  await expect.poll(playing).toBe(true);
  await page.getByRole('button', { name: 'Pause music' }).click();
  await expect.poll(playing).toBe(false);
  await page.getByRole('button', { name: 'Play music' }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Close' }).click();
  await expect(music).toHaveAttribute('aria-pressed', 'true');
  await menu.getByTestId('title-new-game').click();
  await expect.poll(playing).toBe(true);
  await menu.getByTestId('launch-era-button').click();
  await expect.poll(playing).toBe(false);
  expect(await page.evaluate(() =>
    JSON.parse(localStorage.getItem('the-public-city:music:v1')!),
  )).toMatchObject({ trackId: 'industrial-tension-wards', currentTime: 17 });
});

test('Prologue music starts before narration and continues through Begin', async ({ page }) => {
  await page.goto('/');
  const menu = page.getByTestId('title-menu');
  for (const era of ['era1', 'era2', 'era3', 'era4']) {
    await menu.getByTestId('title-new-game').click();
    await menu.getByTestId(`era-option-${era}`).click();
    await menu.getByTestId('launch-era-button').click();
    await leaveLawDesk(page);
    await openPrologue(page);

    const dialog = page.getByRole('dialog');
    const music = dialog.locator('audio[loop]');
    const voice = dialog.locator('audio:not([loop])');
    await expect(music).toHaveAttribute('src', '/audio/colonial-delaware-pastoral.mp3');
    await expect.poll(() => music.evaluate((el: HTMLAudioElement) =>
      !el.paused && el.volume > 0 && el.currentTime > 0.2,
    )).toBe(true);
    await expect(voice).toHaveJSProperty('paused', true);
    await expect(voice).toHaveJSProperty('currentTime', 0);
    const before = await music.evaluate((el: HTMLAudioElement) => el.currentTime);
    await dialog.getByRole('button', { name: 'Begin Narrated Prologue' }).click();
    await expect(voice).toHaveJSProperty('paused', false);
    expect(await music.evaluate((el: HTMLAudioElement) => el.currentTime)).toBeGreaterThanOrEqual(before);
    await dialog.getByRole('button', { name: 'Pause', exact: true }).click();
    await expect(music).toHaveJSProperty('paused', true);
    await dialog.getByTestId('prologue-main-menu-btn').click();
  }
});

test('Paused music stays silent while prologue narration can play', async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem('the-public-city:music:v1', JSON.stringify({ enabled: false }));
  });
  await page.goto('/?ai=off&intro=1');
  const dialog = page.getByRole('dialog');
  const music = dialog.locator('audio[loop]');
  await expect(music).toHaveJSProperty('paused', true);
  await dialog.getByRole('button', { name: 'Begin Narrated Prologue' }).click();
  await expect(dialog.locator('audio:not([loop])')).toHaveJSProperty('paused', false);
  await expect(music).toHaveJSProperty('paused', true);
});

test('Sources Codex accepts typing immediately on every open', async ({ page }) => {
  await page.goto('/');
  const open = page.getByTestId('title-menu').getByRole('button', { name: 'Sources Codex' });
  const filter = page.getByRole('searchbox', { name: 'Filter sources' });
  for (const query of ['Du Bois', '1737']) {
    await open.click();
    await expect(filter).toBeFocused();
    await page.keyboard.type(query);
    await expect(filter).toHaveValue(query);
    await page.getByRole('dialog', { name: 'Sources Codex' }).getByRole('button', { name: 'Close' }).click();
    await expect(filter).toBeHidden();
  }
});

test('Game title explains its book reference on hover and keyboard focus', async ({ page }) => {
  await page.goto('/');
  const title = page.getByRole('button', { name: 'THE PUBLIC CITY', exact: true });
  const note = page.getByRole('tooltip', { name: /Why this title/i });
  await title.hover();
  await expect(note).toContainText('The Private City');
  await expect(note).toContainText('Sam Bass Warner Jr.');
  await page.mouse.move(5, 5);
  await expect(note).toBeHidden();
  await title.focus();
  await expect(note).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(note).toBeHidden();
});

test('Atlas starts compact and remembers opening only Levers', async ({ page }) => {
  await page.goto('/?skipIntro=1&ai=off');
  await expect(page.getByRole('button', { name: 'Show Inspector' })).toBeVisible();
  await page.getByRole('button', { name: 'Show Levers' }).click();
  await expect(page.getByRole('button', { name: 'Hide Levers' })).toBeVisible();
  await page.reload();
  await expect(page.getByRole('button', { name: 'Show Inspector' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Hide Levers' })).toBeVisible();
});

test('Play from 1682 teaches through real decisions and preserves progress across views', async ({ page }) => {
  await page.goto('/?telemetry=off');
  await page.getByTestId('title-play').click();
  await leaveLawDesk(page);
  const button = (name: RegExp) => page.getByRole('button', { name });
  const letter = page.getByRole('region', { name: 'City paper' });
  const header = page.getByRole('banner');
  await expect(letter).toContainText('Philadelphia · 1682');
  await expect(letter).toContainText('2,500 people');
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await expect(page.getByRole('navigation', { name: 'Sociological Lenses' })).toHaveCount(0);
  await expect(header).not.toContainText('Political Capital');
  await button(/Write your first law/).click();
  await leaveLawDesk(page);
  // A petition is one voice in the paper. Reading it opens the District's page.
  await button(/^Southwark →/).click();
  await expect(button(/Mutual aid/)).toContainText('39 → 51.4');
  await button(/Rowhouses/).click();
  await expect(header).toContainText('£194');
  await button(/Undo/).click();
  await expect(header).toContainText('£220');
  await button(/Mutual aid/).click();
  await page.reload();
  await page.getByTestId('title-resume').click();
  await expect(letter).toContainText('Your promise');
  await button(/^On to 1684/).click();
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await expect(letter).toContainText('Promise kept');
  await expect(letter).toContainText('+£14');
  await expect(header).toContainText('Political Capital');
  await page.locator('[data-district-id="moyamensing"]').click();
  await button(/Open trades/).click();
  await button(/^On to 1686/).click();
  await button(/^On to 1688/).click();
  await answerIncident(page);
  await expect(page.getByText('Show briefing after each turn')).toBeHidden();
  await expect(page.locator('html')).not.toHaveAttribute('data-speech-requested', 'true');
  await button(/^Full Atlas$/).click();
  await expect(header).toContainText('1688');
  await expect(page.getByRole('navigation', { name: 'Sociological Lenses' })).toBeVisible();
  await header.getByRole('button', { name: 'Simple view' }).click();
  await expect(letter).toContainText('Philadelphia · 1688');
});

test('Phone Atlas keeps the tour, dispatch and return to an unfinished petition within reach', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 });
  await page.goto('/?telemetry=off');
  await page.getByTestId('title-play').click();
  await leaveLawDesk(page);
  const button = (name: RegExp) => page.getByRole('button', { name });
  await button(/^Southwark →/).click();
  await button(/Rowhouses/).click();
  await button(/^Full Atlas$/).click();

  const simple = button(/^Simple view$/);
  const menu = button(/^Menu/);
  await expect(simple).toBeInViewport({ ratio: 1 });
  await expect(menu).toBeInViewport({ ratio: 1 });
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(360);
  const target = page.getByText(/Southwark · Bodily Health .* by 1686/);
  await expect(target).toBeInViewport();
  expect(await target.evaluate(el => el.scrollWidth <= el.clientWidth)).toBe(true);
  const lens = page.getByRole('combobox', { name: 'Map lens' });
  await lens.selectOption('sorting');
  await expect(lens).toHaveValue('sorting');

  const tutorial = button(/^Open tutorial with Thomas Holme$/);
  await tutorial.click();
  const guide = page.getByRole('complementary', { name: 'Thomas Holme Guided Tutorial' });
  await guide.getByRole('button', { name: /^Step 4:/ }).click();
  await guide.getByRole('button', { name: 'Consult Holme', exact: true }).click();
  await guide.getByRole('button', { name: 'Minimize guide' }).click();
  await tutorial.click();
  await expect(guide.getByRole('heading', { name: /4. How a Turn Works/ })).toBeVisible();
  await guide.getByRole('button', { name: 'Minimize guide' }).click();

  await menu.click();
  await page.locator('#masthead-menu').getByText('Civic Almanac').click();
  const almanac = page.getByRole('dialog');
  await expect(almanac.getByText(/Penn’s Charter/)).toBeVisible();
  await almanac.getByRole('tab', { name: /Era & Currents/ }).click();
  await expect(almanac.getByText(/Visual Periods · Era 1/)).toBeVisible();
  await almanac.getByRole('tab', { name: /Factions/ }).click();
  await expect(almanac.getByRole('heading', { name: /Factions & Institutional Inertia/ })).toBeVisible();
  await almanac.getByRole('button', { name: 'Close' }).click();

  await simple.click();
  await expect(page.getByRole('region', { name: 'City paper' })).toContainText('Your promise');
  await expect(page.getByRole('banner')).toContainText('£194');
  await button(/Undo/).click();
  await expect(page.getByRole('banner')).toContainText('£220');
  await expect(page.locator('html')).not.toHaveAttribute('data-speech-requested', 'true');
});

test('Small screen era selection, map exploration and no-cost pass', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 });
  await page.goto('/?telemetry=off');
  await page.getByTestId('title-new-game').click();
  await page.getByTestId('era-option-era3').click();
  const begin = page.getByTestId('launch-era-button');
  await begin.scrollIntoViewIfNeeded();
  await begin.click();
  await leaveLawDesk(page);
  const letter = page.getByRole('region', { name: 'City paper' });
  await expect(letter).toContainText('Moyamensing');
  await page.locator('[data-district-id="germantown"]').click();
  await expect(letter.getByRole('heading')).toBeInViewport();
  await letter.getByRole('button', { name: 'Back to the city' }).click();
  await letter.getByRole('button', { name: /^On to 1922/ }).click();
  await expect(letter).toContainText('Philadelphia · 1922');
  await expect(letter).not.toContainText('Promise missed');
  await expect(page.getByRole('banner')).toContainText('1922');
});

test('Waiting stops at the first affordable response or historical decision', async ({ page }) => {
  await page.goto('/?telemetry=off');
  await page.getByTestId('title-play').click();
  await leaveLawDesk(page);
  await page.getByRole('button', { name: /^On to 1684/ }).click();
  const resumeAndWait = async (year: number, treasury: number) => {
    await page.evaluate(({ year, treasury }) => {
      const key = 'the-public-city:save:v1';
      const save = JSON.parse(localStorage.getItem(key)!);
      Object.assign(save.state, { year, treasury, turn: (year - 1682) / 2 });
      localStorage.setItem(key, JSON.stringify(save));
    }, { year, treasury });
    await page.reload();
    await page.getByTestId('title-resume').click();
    await page.getByRole('button', { name: /Wait for funds/ }).click();
  };

  await resumeAndWait(1684, 17);
  await expect(page.getByText('Philadelphia · 1686', { exact: true })).toBeVisible();
  await expect(page.getByRole('region', { name: 'Petitions' })).toContainText('They ask for help');
  await resumeAndWait(1736, -50);
  await expect(page.getByRole('dialog')).toContainText('Walking Purchase');
});

test('Urgent petitions warn before a loss, survive reload and let players retry the decision', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 });
  await page.goto('/?telemetry=off');
  const button = (name: RegExp) => page.getByRole('button', { name });
  const next = button(/^On to \d/);
  const pass = async () => { await next.click(); await answerIncident(page); };
  const letter = page.getByRole('region', { name: 'City paper' });
  await page.getByTestId('title-play').click();
  await leaveLawDesk(page);
  for (let i = 0; i < 3; i++) await pass();
  await expect(letter).toContainText('2 turns · 1692');
  await expect(next).toBeInViewport();
  await pass();
  await expect(letter).toContainText('Last turn · 1692');
  await expect(next).toContainText('18 Legitimacy');
  await pass();
  await expect(letter).toContainText('Urgent petition missed');
  await expect(letter).toContainText('−18 Legitimacy');
  for (let i = 0; i < 8; i++) await pass();
  await expect(letter).toContainText('could end your term');
  await pass();
  const loss = page.getByRole('dialog', { name: 'The city stopped listening.' });
  await expect(loss).toContainText('Petitions went unanswered past their day.');
  await page.reload();
  await page.getByTestId('title-resume').click();
  await loss.getByRole('button', { name: /^Go back to 1706/ }).click();
  await expect(loss).toBeHidden();
  await answerIncident(page);
  await expect(letter).toContainText('2 turns · 1710');
  await button(/Passyunk →/).click();
  await expect(button(/Reading room/)).toBeInViewport();
  await button(/Reading room/).click();
  await button(/^On to 1708/).click();
  await expect(letter).toContainText('Urgent need met');
  await expect(letter).toContainText('+6 Legitimacy');
  await expect(page.getByRole('banner')).toContainText('Legitimacy 27');
});

test('Atlas fast forward stops at urgent requests, final warnings and results', async ({ page }) => {
  await page.goto('/?ai=off&telemetry=off');
  const leap = page.getByRole('button', { name: '+10 Years', exact: true });
  const briefing = page.getByRole('dialog');
  await leap.click();
  await expect(briefing).toContainText('2 turns · 1692');
  await briefing.getByRole('button', { name: /Enter 1688/ }).click();
  await answerIncident(page);
  await expect(page.getByRole('button', { name: /Urgent petition/ })).toContainText('18 Legitimacy');
  await leap.click();
  await expect(briefing).toContainText('Last turn · 1692');
  await briefing.getByRole('button', { name: /Enter 1690/ }).click();
  await answerIncident(page);
  await leap.click();
  await expect(briefing).toContainText('Urgent petition missed');
  await expect(briefing).toContainText('−18 Legitimacy');
  await expect(briefing.getByRole('button', { name: /Enter 1692/ })).toBeVisible();
});

test('1980 neighborhood names stay in their Districts on both maps', async ({ page }) => {
  await page.goto('/?telemetry=off');
  await page.getByTestId('title-new-game').click();
  await page.getByTestId('era-option-era4').click();
  await page.getByTestId('launch-era-button').click();
  await leaveLawDesk(page);
  const labels = page.locator('[data-map-label]');
  async function checkLabels() {
    await expect(labels).toHaveCount(12);
    await page.evaluate(() => document.fonts.ready);
    const outside = await labels.evaluateAll(groups => groups.flatMap(group => {
      const id = group.getAttribute('data-map-label');
      const path = document.querySelector<SVGPathElement>(`[data-district-id="${id}"] path`)!;
      return [...group.querySelectorAll('text')].filter(text => {
        // All four corners must stay in the District, including the smaller second line.
        const box = text.getBBox();
        const matrix = path.getScreenCTM()!.inverse().multiply(text.getScreenCTM()!);
        return [box.x, box.x + box.width].some(x =>
          [box.y, box.y + box.height].some(y =>
            !path.isPointInFill(new DOMPoint(x, y).matrixTransform(matrix))));
      }).map(text => text.textContent);
    }));
    expect(outside).toEqual([]);
  }
  await checkLabels();
  await expect(page.locator('[data-map-label="center-square"]')).toContainText('Reading Terminal');
  await page.getByRole('button', { name: 'Full Atlas', exact: true }).click();
  await page.getByRole('button', { name: 'Show Inspector' }).click();
  await page.getByRole('button', { name: /Open tutorial/ }).click();
  await checkLabels();
  await page.setViewportSize({ width: 360, height: 740 });
  await page.getByRole('combobox', { name: 'Map lens' }).selectOption('sorting');
  await checkLabels();
});

test('The city drawn on the atlas grows with a turn and stays out of the way', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/?ai=off&telemetry=off');
  const fabric = page.getByTestId('city-fabric');
  const atlas = page.getByRole('group', { name: /Interactive historical atlas/ });
  const colours = () => fabric.evaluate((canvas: HTMLCanvasElement) => {
    const { data } = canvas.getContext('2d')!.getImageData(0, 0, canvas.width, canvas.height);
    const seen = new Set<number>();
    for (let i = 0; i < data.length; i += 4 * 97) seen.add((data[i] << 16) | (data[i + 1] << 8) | data[i + 2]);
    return seen.size;
  });
  const print = () => fabric.evaluate((canvas: HTMLCanvasElement) => canvas.toDataURL());
  await expect.poll(colours).toBeGreaterThan(60);

  // The drawing lies exactly under the SVG that takes the clicks.
  const under = (await fabric.boundingBox())!;
  const over = (await atlas.boundingBox())!;
  expect(Math.abs(under.x - over.x)).toBeLessThanOrEqual(1.5);
  expect(Math.abs(under.y - over.y)).toBeLessThanOrEqual(1.5);
  expect(Math.abs(under.width - over.width)).toBeLessThanOrEqual(3);
  await expect(fabric).toHaveCSS('pointer-events', 'none');

  const southwark = page.locator('[data-district-id="southwark"]');
  await southwark.click();
  await expect(southwark).toHaveAttribute('aria-pressed', 'true');
  const kensington = page.locator('[data-district-id="kensington"]');
  await kensington.focus();
  await page.keyboard.press('Enter');
  await expect(kensington).toHaveAttribute('aria-pressed', 'true');
  await expect(kensington.locator('circle title')).toHaveText('Shackamaxon Treaty Elm Council');

  const first = await print();
  await page.getByRole('button', { name: /Material & Rent/ }).first().click();
  await expect.poll(print).not.toBe(first);
  const rent = await print();
  await page.getByRole('button', { name: '+10 Years', exact: true }).click();
  await expect.poll(print).not.toBe(rent);
});

test('Inspector explains each local score on hover, keyboard focus and click', async ({ page }) => {
  await page.goto('/?ai=off&telemetry=off');
  await page.getByRole('button', { name: 'Show Inspector' }).click();
  const inspector = page.getByRole('region', { name: 'Selected District Inspector' });
  for (const [name, direction, advice] of [
    ['Land Rent', 'Lower', 'Build Rowhouses'],
    ['Solidarity', 'Higher', 'Mutual-Aid Society'],
    ['Anomie', 'Lower', 'Mutual-Aid Society'],
    ['Plausibility', 'Higher', 'Civic School'],
    ['Public Sphere', 'Higher', 'Reading Room'],
    ['Segregation', 'Lower', 'Open Guilds & Trades'],
  ]) {
    const score = inspector.getByRole('button', { name: new RegExp('^' + name, 'i') });
    await score.hover();
    const tip = inspector.getByRole('tooltip', { name: new RegExp('^' + name, 'i') });
    await expect(tip).toBeInViewport({ ratio: 1 });
    await expect(tip).toContainText(direction + ' is better');
    await expect(tip).toContainText(advice);
    await expect(tip).toContainText((await score.innerText()).match(/\d+\/100/)![0]);
  }
  await page.mouse.move(0, 0);
  await expect(inspector.getByRole('tooltip')).toHaveCount(0);
  await inspector.getByRole('button', { name: /Peak Exclusion/i }).focus();
  await page.keyboard.press('Tab');
  await expect(inspector.getByRole('tooltip', { name: /^Land Rent/i })).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(inspector.getByRole('tooltip')).toHaveCount(0);
  await inspector.getByRole('button', { name: /^Anomie/i }).click();
  await expect(inspector.getByRole('tooltip', { name: /^Anomie/i })).toBeVisible();
});

test('Each era has 12 different neighborhood illustrations in Simple view', async ({ page }) => {
  for (const era of ['era1', 'era2', 'era3', 'era4']) {
    await page.goto('/?telemetry=off');
    await page.getByTestId('title-new-game').click();
    await page.getByTestId('era-option-' + era).click();
    await page.getByTestId('launch-era-button').click();
    await leaveLawDesk(page);
    await page.locator('[data-district-id]').first().click();
    const art = page.locator('svg.petition-plate');
    const source = '/assets/districts-' + era + '.webp';
    await expect(art.locator('image')).toHaveAttribute('href', source);
    await page.evaluate(async src => {
      const sheet = new Image();
      sheet.src = src;
      await sheet.decode();
    }, source);
    const frames = new Set<string | null>();
    for (const district of await page.locator('[data-district-id]').all()) {
      await district.click();
      frames.add(await art.getAttribute('viewBox'));
    }
    expect(frames.size).toBe(12);
  }
});
