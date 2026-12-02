import { expect, test, type Page } from '@playwright/test';
import { move, startGame } from './helpers';

// The setup screen (#/play/new) is where every game starts. Back goes one step up, never further:
// board -> setup -> start page.

const setupHeading = (page: Page) =>
  page.getByRole('heading', { name: 'Vem vill du spela mot?', level: 1 });
const startPageHeading = (page: Page) =>
  page.getByRole('heading', { name: 'Schackugglan', level: 1 });
const back = (page: Page) => page.getByRole('button', { name: 'Tillbaka', exact: true });

for (const [name, width, height] of [
  ['desktop', 1280, 800],
  ['phone', 390, 844],
] as const) {
  test(`start page, setup, board, back, back (${name}, ${width}px)`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await page.goto('#/');
    await expect(startPageHeading(page)).toBeVisible();

    await page.getByRole('link', { name: /Spela/ }).click();
    await expect(page).toHaveURL(/#\/play\/new$/);
    await expect(setupHeading(page)).toBeVisible();

    await startGame(page, 'Kanin');
    await expect(page.locator('cg-board piece')).toHaveCount(32);

    // One step up from the board is the setup screen, then the start page.
    await back(page).click();
    await expect(page).toHaveURL(/#\/play\/new$/);
    await expect(setupHeading(page)).toBeVisible();
    await back(page).click();
    await expect(page).toHaveURL(/#\/$/);
    await expect(startPageHeading(page)).toBeVisible();
  });
}

test('#/play with no game in progress goes to the setup screen', async ({ page }) => {
  await page.goto('#/play');
  await expect(page).toHaveURL(/#\/play\/new$/);
  await expect(setupHeading(page)).toBeVisible();
});

test('reloading the board sends the child back to the setup screen', async ({ page }) => {
  await page.goto('#/play/new');
  await startGame(page);
  await move(page, 'e2', 'e4');
  await page.reload();
  await expect(page).toHaveURL(/#\/play\/new$/);
  await expect(setupHeading(page)).toBeVisible();
});

test('Starta begins a fresh game, replacing one that was under way', async ({ page }) => {
  await page.goto('#/play/new');
  await startGame(page);
  await move(page, 'e2', 'e4');
  await back(page).click();
  await page.getByRole('button', { name: 'Starta' }).click();
  await expect(page.getByTestId('board-status')).toContainText('Vit på tur');
  await expect(page.getByTestId('board-status')).not.toContainText('Vit flyttade');
});

test('the last opponent and colour are remembered after a reload', async ({ page }) => {
  await page.goto('#/play/new');
  await expect(page.getByRole('radio', { name: /^Mus/ })).toBeChecked(); // the first time
  await expect(page.getByRole('radio', { name: 'Vit', exact: true })).toBeChecked();

  await startGame(page, 'Björn', 'Svart');
  await page.goto('#/play/new');
  await page.reload();
  await expect(page.getByRole('radio', { name: /^Björn/ })).toBeChecked();
  await expect(page.getByRole('radio', { name: 'Svart', exact: true })).toBeChecked();
  await expect(page.getByText('Björnen är stark och tänker noga på varje drag.')).toBeVisible();
});

test('a game for two is remembered too, and its colour choice is hidden', async ({ page }) => {
  await page.goto('#/play/new');
  await startGame(page, 'Lejon', 'Svart');
  await page.goto('#/play/new');
  await startGame(page, 'En kompis');
  await page.goto('#/play/new');
  await page.reload();
  await expect(page.getByRole('radio', { name: /^En kompis/ })).toBeChecked();
  await expect(page.getByRole('radiogroup', { name: 'Du spelar som' })).toHaveCount(0);
  // Back to an animal: the colour from before is still there.
  await page.getByRole('radio', { name: /^Räv/ }).click();
  await expect(page.getByRole('radio', { name: 'Svart', exact: true })).toBeChecked();
});

test('the choices work with the keyboard', async ({ page }) => {
  await page.goto('#/play/new');
  await page.getByRole('radio', { name: /^Mus/ }).focus();
  await page.keyboard.press('ArrowRight');
  await expect(page.getByRole('radio', { name: /^Kanin/ })).toBeChecked();
  await expect(page.getByRole('radio', { name: /^Kanin/ })).toBeFocused();
  await expect(page.getByText('Kaninen hoppar gärna runt')).toBeVisible();
  await page.getByRole('button', { name: 'Starta' }).focus();
  await page.keyboard.press('Enter');
  await expect(page).toHaveURL(/#\/play$/);
});

test('the owl line is announced politely and changes with the animal', async ({ page }) => {
  await page.goto('#/play/new');
  const line = page.getByText('Musen är ny på schack. Perfekt att börja med!');
  await expect(line).toHaveAttribute('aria-live', 'polite');
  await page.getByRole('radio', { name: /^Räv/ }).click();
  await expect(page.getByText('Räven är lurig. Se upp för fällor!')).toBeVisible();
});

for (const [width, height] of [
  [1440, 900],
  [880, 960],
  [390, 844],
  [844, 390], // a phone on its side
  [667, 375],
] as const) {
  test(`the setup screen fits ${width}x${height}: Starta and every choice are on screen`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height });
    await page.goto('#/play/new');
    await expect(setupHeading(page)).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(
      width,
    );
    // Everything is in view without scrolling.
    const inView = async (box: { x: number; y: number; width: number; height: number }) => {
      expect(box.x).toBeGreaterThanOrEqual(0);
      expect(box.x + box.width).toBeLessThanOrEqual(width);
      expect(box.y).toBeGreaterThanOrEqual(0);
      expect(box.y + box.height).toBeLessThanOrEqual(height);
    };
    for (const radio of await page.getByRole('radio').all()) {
      const box = (await radio.boundingBox())!;
      expect(
        box.height,
        (await radio.getAttribute('aria-label')) ?? undefined,
      ).toBeGreaterThanOrEqual(48);
      await inView(box);
      // The dots and the name stay inside their card.
      const spill = await radio.evaluate((el) => el.scrollWidth - el.clientWidth);
      expect(spill, (await radio.getAttribute('aria-label')) ?? undefined).toBeLessThanOrEqual(0);
    }
    const starta = (await page.getByRole('button', { name: 'Starta' }).boundingBox())!;
    expect(starta.width).toBeGreaterThan(width * 0.3);
    expect(starta.height).toBeGreaterThanOrEqual(48);
    await inView(starta);
    // The back arrow is in the top-left corner, 48 px.
    const arrow = (await back(page).boundingBox())!;
    expect(arrow.x).toBeLessThan(16);
    expect(arrow.y).toBeLessThan(16);
    expect(arrow.width).toBeCloseTo(48, 0);
  });
}

test('the dialog X is not used here: nothing on the setup screen says Stäng', async ({ page }) => {
  await page.goto('#/play/new');
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Stäng' })).toHaveCount(0);
});
