import { expect, test } from '@playwright/test';
import { move, openPlay, setupDialog, startGame } from './helpers';

// The "Nytt parti" dialog is how every visit to #/play begins. Leaving it without starting
// goes back to the start page, where new games are started.

async function expectStartPage(page: import('@playwright/test').Page) {
  await expect(page.getByRole('heading', { name: 'Schackugglan', level: 1 })).toBeVisible();
  await expect(page).toHaveURL(/#\/$/);
}

test('every visit to the play screen opens the chooser, even with a game under way', async ({
  page,
}) => {
  await openPlay(page);
  await move(page, 'e2', 'e4');
  await page.getByRole('button', { name: 'Tillbaka', exact: true }).click();
  await expectStartPage(page);

  await page.getByRole('link', { name: 'Spela' }).click();
  await expect(setupDialog(page)).toBeVisible();

  // Starta starts a fresh game and stays on the play screen.
  await startGame(page);
  // Until the setup screen is its own page (phase 2) the game starts under #/play/new.
  await expect(page).toHaveURL(/#\/play(\/new)?$/);
  await expect(page.getByTestId('board-status')).toContainText('Vit på tur');
  await expect(page.getByTestId('board-status')).not.toContainText('Vit flyttade');
  await expect(page.locator('cg-board piece')).toHaveCount(32);
});

test('the chooser has an icon-only Stäng X in its top-right corner', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('#/play');
  const dialog = setupDialog(page);
  await expect(dialog).toBeVisible();
  const close = dialog.getByRole('button', { name: 'Stäng' });
  await expect(close).toHaveAttribute('title', 'Stäng');
  await expect(close).toHaveText('');
  await expect(dialog.getByText('Stäng')).toHaveCount(0);

  const box = (await dialog.boundingBox())!;
  const closeBox = (await close.boundingBox())!;
  expect(closeBox.width).toBeCloseTo(48, 0);
  expect(closeBox.height).toBeCloseTo(48, 0);
  // In the top-right corner of the panel, inside it.
  expect(box.x + box.width - (closeBox.x + closeBox.width)).toBeLessThan(16);
  expect(closeBox.y - box.y).toBeLessThan(16);
  expect(closeBox.x).toBeGreaterThan(box.x + box.width / 2);
  expect(closeBox.y + closeBox.height).toBeLessThan(box.y + box.height / 2);

  // The title stays clear of it.
  const titleRight = await dialog
    .getByRole('heading', { name: 'Nytt parti' })
    .evaluate((heading) => {
      const range = document.createRange();
      range.selectNodeContents(heading);
      return range.getBoundingClientRect().right;
    });
  expect(titleRight).toBeLessThanOrEqual(closeBox.x);
  // Even with the longest title it could get, the heading's own box ends before the X begins.
  const headingStyle = await dialog
    .getByRole('heading', { name: 'Nytt parti' })
    .evaluate((heading) => {
      const r = heading.getBoundingClientRect();
      return r.right - parseFloat(getComputedStyle(heading).paddingRight);
    });
  expect(headingStyle).toBeLessThanOrEqual(closeBox.x);
});

test('Stäng in the chooser leads to the start page', async ({ page }) => {
  await page.goto('#/play');
  await setupDialog(page).getByRole('button', { name: 'Stäng' }).click();
  await expectStartPage(page);
});

test('Escape in the chooser leads to the start page', async ({ page }) => {
  await page.goto('#/play');
  await expect(setupDialog(page)).toBeVisible();
  await page.keyboard.press('Escape');
  await expectStartPage(page);
});

test('clicking outside the chooser leads to the start page', async ({ page }) => {
  await page.goto('#/play');
  await expect(setupDialog(page)).toBeVisible();
  await page.mouse.click(2, 2);
  await expectStartPage(page);
});

test('the chooser opened from the game-over dialog also leads to the start page when closed', async ({
  page,
}) => {
  await openPlay(page);
  for (const [from, to] of [
    ['f2', 'f3'],
    ['e7', 'e5'],
    ['g2', 'g4'],
    ['d8', 'h4'],
  ] as const) {
    await move(page, from, to);
  }
  const over = page.getByRole('dialog', { name: 'Partiet är slut' });
  await over.getByRole('button', { name: 'Nytt parti' }).click();
  await expect(setupDialog(page)).toBeVisible();
  await setupDialog(page).getByRole('button', { name: 'Stäng' }).click();
  await expectStartPage(page);
});

test('on a phone on its side the whole chooser can be reached by scrolling', async ({ page }) => {
  await page.setViewportSize({ width: 740, height: 360 });
  await page.goto('#/play');
  const dialog = setupDialog(page);
  await expect(dialog).toBeVisible();
  const box = (await dialog.boundingBox())!;
  expect(box.y).toBeGreaterThanOrEqual(0);
  expect(box.y + box.height).toBeLessThanOrEqual(360);

  // The X sits at the top of the panel's content, so it is in reach at the start and again
  // after scrolling back up from Starta at the bottom.
  const close = dialog.getByRole('button', { name: 'Stäng' });
  await dialog.getByRole('button', { name: 'Starta' }).scrollIntoViewIfNeeded();
  await close.scrollIntoViewIfNeeded();
  const closeBox = (await close.boundingBox())!;
  expect(closeBox.y).toBeGreaterThanOrEqual(0);
  expect(closeBox.y + closeBox.height).toBeLessThanOrEqual(360);

  // Both can be clicked: Starta first (the dialog closes and the game starts).
  await dialog.getByRole('button', { name: 'Starta' }).click();
  await expect(dialog).toBeHidden();
  await page.reload();
  await expect(dialog).toBeVisible();
  await close.scrollIntoViewIfNeeded();
  await close.click();
  await expectStartPage(page);
});
