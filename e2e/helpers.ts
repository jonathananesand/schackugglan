import { expect, type Page } from '@playwright/test';

// Shared by the specs that play on #/play. Squares are addressed by their centre on screen, and
// moves are real taps (a mouse click on desktop, a finger on touch projects), because the board
// is the only way to move.

export async function squareCentre(page: Page, square: string, flipped = false) {
  const box = await page.locator('cg-board').boundingBox();
  if (!box) throw new Error('The board is not visible');
  const file = square.charCodeAt(0) - 'a'.charCodeAt(0);
  const rank = Number(square[1]) - 1;
  const size = box.width / 8;
  const col = flipped ? 7 - file : file;
  const row = flipped ? rank : 7 - rank;
  return { x: box.x + (col + 0.5) * size, y: box.y + (row + 0.5) * size, size };
}

export async function tap(page: Page, square: string, flipped = false) {
  const { x, y } = await squareCentre(page, square, flipped);
  const hasTouch = await page.evaluate(() => navigator.maxTouchPoints > 0);
  if (hasTouch) await page.touchscreen.tap(x, y);
  else await page.mouse.click(x, y);
}

/**
 * Tap the piece, then its destination. Unless the move opens the promotion picker (which changes
 * nothing yet), it waits until the status line has changed, so the next move starts on the new
 * position.
 */
export async function move(
  page: Page,
  from: string,
  to: string,
  { promotion = false, flipped = false } = {},
) {
  const status = page.getByTestId('board-status');
  // textContent, not innerText: Playwright compares text with its whitespace collapsed, and
  // innerText has line breaks between paragraphs that would make every comparison "different".
  const before = await status.textContent();
  await tap(page, from, flipped);
  await tap(page, to, flipped);
  if (!promotion) await expect(status).not.toHaveText(before ?? '');
}

/** The Meny button opens the dialog with flip, new game and the way home. */
export async function openMenu(page: Page) {
  await page.getByRole('button', { name: 'Meny' }).click();
  return page.getByRole('dialog', { name: 'Meny' });
}

/** The "Nytt parti" dialog that opens first on #/play: pick who to play, then start. */
export function setupDialog(page: Page) {
  return page.getByRole('dialog', { name: 'Nytt parti' });
}

export async function startGame(
  page: Page,
  opponent: 'En kompis' | 'Mus' | 'Kanin' | 'Räv' | 'Björn' | 'Lejon' = 'En kompis',
  color: 'Vit' | 'Svart' = 'Vit',
) {
  const dialog = setupDialog(page);
  await dialog.getByRole('button', { name: opponent, exact: true }).click();
  if (opponent !== 'En kompis') await dialog.getByRole('button', { name: color }).click();
  await dialog.getByRole('button', { name: 'Starta' }).click();
  await expect(dialog).toBeHidden();
}

/** Closes the "Nytt parti" dialog without starting anything: the game for two is ready. */
export async function dismissSetup(page: Page) {
  const dialog = setupDialog(page);
  await expect(dialog).toBeVisible();
  await dialog.getByRole('button', { name: 'Stäng' }).click();
  await expect(dialog).toBeHidden();
}

/** Opens #/play and starts a game for two on one device. */
export async function openPlay(page: Page) {
  await page.goto('#/play');
  await startGame(page);
  await expect(page.locator('cg-board piece')).toHaveCount(32);
}

/** Starts again from the menu. The menu opens the setup dialog, so say who to play. */
export async function newGame(page: Page, opponent: Parameters<typeof startGame>[1] = 'En kompis') {
  const menu = await openMenu(page);
  await menu.getByRole('button', { name: 'Nytt parti' }).click();
  await expect(menu).toBeHidden();
  await startGame(page, opponent);
}
