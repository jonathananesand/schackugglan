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

/** A player bar above or below the board, found by the name it shows ("Du", "Vit", "Räven"…). */
export const bar = (page: Page, name: string) => page.getByRole('group', { name, exact: true });

/** Whose turn it is in a game for two: the bar of that side is the current one. */
export async function expectTurn(page: Page, side: 'Vit' | 'Svart') {
  const other = side === 'Vit' ? 'Svart' : 'Vit';
  await expect(bar(page, side)).toHaveAttribute('aria-current', 'true');
  await expect(bar(page, other)).not.toHaveAttribute('aria-current', 'true');
}

/**
 * Tap the piece, then its destination. Unless the move opens the promotion picker (which changes
 * nothing yet), it waits until the player bars have changed, so the next move starts on the new
 * position.
 */
export async function move(
  page: Page,
  from: string,
  to: string,
  { promotion = false, flipped = false } = {},
) {
  const screen = page.getByRole('main');
  // textContent, not innerText: Playwright compares text with its whitespace collapsed, and
  // innerText has line breaks that would make every comparison "different".
  const before = await screen.textContent();
  await tap(page, from, flipped);
  await tap(page, to, flipped);
  if (!promotion) await expect(screen).not.toHaveText(before ?? '');
}

type Opponent = 'En kompis' | 'Mus' | 'Kanin' | 'Räv' | 'Björn' | 'Lejon';

/** The setup screen at #/play/new: pick who to play (and the colour against an animal), then Starta. */
export async function startGame(
  page: Page,
  opponent: Opponent = 'En kompis',
  color: 'Vit' | 'Svart' = 'Vit',
) {
  await page.getByRole('radio', { name: new RegExp(`^${opponent}`) }).click();
  if (opponent !== 'En kompis') await page.getByRole('radio', { name: color, exact: true }).click();
  await page.getByRole('button', { name: 'Starta' }).click();
  await expect(page).toHaveURL(/#\/play$/);
  // The board is a separate chunk: the first tap must not come before it is there.
  await expect(page.locator('cg-board piece')).toHaveCount(32);
}

/** Opens the setup screen, starts a game for two on one device and waits for the board. */
export async function openPlay(page: Page) {
  await page.goto('#/play/new');
  await startGame(page);
  await expect(page.locator('cg-board piece')).toHaveCount(32);
}

/**
 * Starts again with a fresh page load. A reload empties the game, so #/play sends the child back
 * to the setup screen, where the game is chosen again.
 */
export async function newGame(page: Page, opponent: Opponent = 'En kompis') {
  await page.reload();
  await startGame(page, opponent);
}
