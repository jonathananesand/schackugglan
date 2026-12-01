import { expect, test } from '@playwright/test';
import { dismissSetup, move, newGame, openMenu, openPlay, setupDialog, startGame } from './helpers';

// Whole games through the real screen, played by tapping the board like a child would.

test.beforeEach(async ({ page }) => {
  await openPlay(page);
});

test('home links to the game', async ({ page }) => {
  await page.goto('#/');
  await page.getByRole('link', { name: 'Spela' }).click();
  await expect(setupDialog(page)).toBeVisible(); // who to play comes first
  await dismissSetup(page);
  await expect(page.getByRole('heading', { name: 'Spela', level: 1 })).toBeVisible();
});

test("Scholar's mate ends the game, announces it and offers a new game", async ({ page }) => {
  const status = page.getByTestId('board-status');
  const owl = page.getByTestId('owl');
  await expect(owl).toHaveAttribute('data-mood', 'neutral');
  for (const [from, to] of [
    ['e2', 'e4'],
    ['e7', 'e5'],
    ['d1', 'h5'],
    ['b8', 'c6'],
    ['f1', 'c4'],
    ['g8', 'f6'],
    ['h5', 'f7'],
  ] as const) {
    await move(page, from, to);
  }
  await expect(status).toContainText('Schackmatt! Vit vann.');
  await expect(owl).toHaveAttribute('data-mood', 'hurra');
  const dialog = page.getByRole('dialog', { name: 'Partiet är slut' });
  await expect(dialog).toContainText('Schackmatt! Vit vann.');
  await dialog.getByRole('button', { name: 'Nytt parti' }).click();
  await expect(dialog).toBeHidden();
  await startGame(page);
  await expect(status).toContainText('Vit på tur');
  await expect(page.locator('cg-board piece')).toHaveCount(32);
  await expect(owl).toHaveAttribute('data-mood', 'neutral');
});

test('the owl is beside the status, not inside the live region', async ({ page }) => {
  await expect(page.getByTestId('owl')).toBeVisible();
  await expect(page.getByTestId('board-status').getByTestId('owl')).toHaveCount(0);
  await expect(page.getByRole('heading', { name: 'Spela', level: 1 })).toBeAttached();
});

test('the Meny button holds flip, new game and the way home, and each closes it', async ({
  page,
}) => {
  const menu = await openMenu(page);
  await expect(menu.getByRole('button', { name: 'Vänd brädan' })).toBeVisible();
  await expect(menu.getByRole('button', { name: 'Nytt parti' })).toBeVisible();
  await expect(menu.getByRole('link', { name: 'Till startsidan' })).toBeVisible();
  // Nothing from the old panel is left on the screen.
  await expect(page.getByText('Flytta med tangentbordet')).toHaveCount(0);

  await menu.getByRole('button', { name: 'Vänd brädan' }).click();
  await expect(menu).toBeHidden();
  await expect(page.locator('coords.files')).toHaveClass(/black/);

  await move(page, 'e2', 'e4', { flipped: true });
  await newGame(page);
  await expect(page.getByTestId('board-status')).toContainText('Vit på tur');

  await (await openMenu(page)).getByRole('link', { name: 'Till startsidan' }).click();
  await expect(page.getByRole('heading', { name: 'Schackugglan', level: 1 })).toBeVisible();
});

test('a dialog and its overlay are stacked above the board pieces', async ({ page }) => {
  // Pieces ignore the pointer, so a hit test cannot tell. Compare the stacking order instead:
  // they used to be drawn on top of the dialog.
  const menu = await openMenu(page);
  const piece = await page
    .locator('cg-board piece')
    .first()
    .evaluate((el) => Number(getComputedStyle(el).zIndex) || 0);
  const dialog = await menu.evaluate((el) => Number(getComputedStyle(el).zIndex) || 0);
  const overlay = await page
    .locator('[data-state="open"].fixed.inset-0')
    .evaluate((el) => Number(getComputedStyle(el).zIndex) || 0);
  expect(dialog).toBeGreaterThan(piece);
  expect(overlay).toBeGreaterThan(piece);
});

test('escape closes the menu and puts focus back on the button', async ({ page }) => {
  await openMenu(page);
  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog')).toBeHidden();
  await expect(page.getByRole('button', { name: 'Meny' })).toBeFocused();
});

test('the last move is spoken in full, with captures', async ({ page }) => {
  await move(page, 'e2', 'e4');
  await expect(page.getByTestId('board-status')).toContainText(
    'Vit flyttade bonden från e2 till e4.',
  );
  await move(page, 'd7', 'd5');
  await move(page, 'e4', 'd5');
  await expect(page.getByTestId('board-status')).toContainText(
    'Vit tog en bonde med bonden på d5.',
  );
  await expect(page.getByTestId('board-status')).toHaveAttribute('aria-live', 'polite');
});

test('a pawn that reaches the last rank asks what it should become', async ({ page }) => {
  for (const [from, to] of [
    ['h2', 'h4'],
    ['g7', 'g5'],
    ['h4', 'g5'],
    ['h7', 'h6'],
    ['g5', 'h6'],
    ['a7', 'a6'],
    ['h6', 'h7'],
    ['a6', 'a5'],
    ['h7', 'g8'],
  ] as const) {
    await move(page, from, to, { promotion: from === 'h7' && to === 'g8' });
  }
  const picker = page.getByRole('dialog', { name: 'Välj en pjäs' });
  await expect(picker).toBeVisible();
  // Nothing has moved yet, so it is still White's turn.
  await expect(page.getByTestId('board-status')).toContainText('Vit på tur');

  await picker.getByRole('button', { name: /Springare/ }).click();
  await expect(picker).toBeHidden();
  await expect(page.getByTestId('board-status')).toContainText('Bonden blev en springare.');
  await expect(page.getByTestId('board-status')).toContainText('Svart på tur');
});

test('closing the promotion picker puts the pawn back and nothing is lost', async ({ page }) => {
  for (const [from, to] of [
    ['h2', 'h4'],
    ['g7', 'g5'],
    ['h4', 'g5'],
    ['h7', 'h6'],
    ['g5', 'h6'],
    ['a7', 'a6'],
    ['h6', 'h7'],
    ['a6', 'a5'],
    ['h7', 'g8'],
  ] as const) {
    await move(page, from, to, { promotion: from === 'h7' && to === 'g8' });
  }
  const picker = page.getByRole('dialog', { name: 'Välj en pjäs' });
  await picker.getByRole('button', { name: 'Stäng' }).click();
  await expect(picker).toBeHidden();
  await expect(page.getByTestId('board-status')).toContainText('Vit på tur');
  // The same move can be tried again.
  await move(page, 'h7', 'g8', { promotion: true });
  await page
    .getByRole('dialog', { name: 'Välj en pjäs' })
    .getByRole('button', { name: /Dam/ })
    .click();
  await expect(page.getByTestId('board-status')).toContainText('Bonden blev en dam.');
});

test('castling and en passant work through the screen', async ({ page }) => {
  for (const [from, to] of [
    ['e2', 'e4'],
    ['a7', 'a6'],
    ['e4', 'e5'],
    ['d7', 'd5'],
  ] as const) {
    await move(page, from, to);
  }
  await move(page, 'e5', 'd6'); // en passant
  await expect(page.getByTestId('board-status')).toContainText(
    'Vit tog en bonde med bonden på d6.',
  );

  await newGame(page);
  for (const [from, to] of [
    ['e2', 'e4'],
    ['e7', 'e5'],
    ['g1', 'f3'],
    ['g8', 'f6'],
    ['f1', 'c4'],
    ['f8', 'c5'],
    ['e1', 'g1'],
  ] as const) {
    await move(page, from, to);
  }
  await expect(page.getByTestId('board-status')).toContainText('Vit gjorde kort rockad.');
});

for (const [width, height] of [
  [360, 740],
  [768, 1024],
  [1024, 768],
  [1440, 900],
  [740, 360], // a phone on its side
] as const) {
  test(`the screen fits ${width}x${height} without sideways scrolling`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    const board = page.locator('cg-board');
    // The browser lays the page out again a moment after the resize, so wait for it to settle.
    await expect
      .poll(async () => {
        const b = await board.boundingBox();
        return b ? b.x + b.width : Infinity;
      })
      .toBeLessThanOrEqual(width);
    const box = await board.boundingBox();
    if (!box) throw new Error('The board is not visible');
    expect(box.x).toBeGreaterThanOrEqual(0);

    await expect
      .poll(
        () =>
          page.evaluate(
            () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
          ),
        { message: 'The page scrolls sideways' },
      )
      .toBeLessThanOrEqual(0);

    // Landscape: the panel sits beside the board and the whole board is on screen at once.
    // Portrait: the panel is below the board.
    const panel = await page.locator('aside').boundingBox();
    if (!panel) throw new Error('The panel is not visible');
    if (width > height) {
      expect(panel.x).toBeGreaterThanOrEqual(box.x + box.width);
      expect(box.y + box.height).toBeLessThanOrEqual(height);
    } else {
      expect(panel.y).toBeGreaterThanOrEqual(box.y + box.height);
    }
  });
}
