import { expect, test, type Page } from '@playwright/test';

// Whole games through the real screen. Moves are made with the keyboard path (two drop-downs),
// which is also how a screen-reader user plays, so it needs no pointer.

async function move(page: Page, from: string, to: string) {
  const details = page.locator('details');
  if (!(await details.evaluate((el: HTMLDetailsElement) => el.open))) {
    await details.locator('summary').click();
  }
  await page.getByLabel('Flytta från').selectOption(from);
  await page.getByLabel('Flytta till').selectOption(to);
  await page.getByRole('button', { name: 'Flytta', exact: true }).click();
}

test.beforeEach(async ({ page }) => {
  await page.goto('#/play');
  await expect(page.locator('cg-board piece')).toHaveCount(32);
});

test('home links to the game', async ({ page }) => {
  await page.goto('#/');
  await page.getByRole('link', { name: 'Spela två' }).click();
  await expect(page.getByRole('heading', { name: 'Spela två', level: 1 })).toBeVisible();
});

test("Scholar's mate ends the game, announces it and offers a new game", async ({ page }) => {
  const status = page.getByTestId('board-status');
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
  const dialog = page.getByRole('dialog', { name: 'Partiet är slut' });
  await expect(dialog).toContainText('Schackmatt! Vit vann.');
  await dialog.getByRole('button', { name: 'Nytt parti' }).click();
  await expect(dialog).toBeHidden();
  await expect(status).toContainText('Vit på tur');
  await expect(page.locator('cg-board piece')).toHaveCount(32);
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
    await move(page, from, to);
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
    await move(page, from, to);
  }
  const picker = page.getByRole('dialog', { name: 'Välj en pjäs' });
  await picker.getByRole('button', { name: 'Stäng' }).click();
  await expect(picker).toBeHidden();
  await expect(page.getByTestId('board-status')).toContainText('Vit på tur');
  // The same move can be tried again.
  await move(page, 'h7', 'g8');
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

  await page.getByRole('button', { name: 'Nytt parti' }).click();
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

test('the move drop-downs only offer legal squares', async ({ page }) => {
  await page.locator('summary').click();
  const from = page.getByLabel('Flytta från');
  await expect(from.locator('option')).toHaveCount(1 + 10); // "choose" plus 8 pawns and 2 knights
  await from.selectOption('g1');
  await expect(page.getByLabel('Flytta till').locator('option')).toHaveText([
    'Välj ruta',
    'f3',
    'h3',
  ]);
  await expect(page.getByRole('button', { name: 'Flytta', exact: true })).toBeDisabled();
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
