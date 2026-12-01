import { expect, test, type Page } from '@playwright/test';

// Exercises the board on #/play with real pointer and touch input, on desktop and on the
// tablet projects (see playwright.config.ts). Squares are addressed by their centre on screen.

async function squareCentre(page: Page, square: string, flipped = false) {
  const box = await page.locator('cg-board').boundingBox();
  if (!box) throw new Error('The board is not visible');
  const file = square.charCodeAt(0) - 'a'.charCodeAt(0);
  const rank = Number(square[1]) - 1;
  const size = box.width / 8;
  const col = flipped ? 7 - file : file;
  const row = flipped ? rank : 7 - rank;
  return { x: box.x + (col + 0.5) * size, y: box.y + (row + 0.5) * size, size };
}

async function tap(page: Page, square: string, flipped = false) {
  const { x, y } = await squareCentre(page, square, flipped);
  const hasTouch = await page.evaluate(() => navigator.maxTouchPoints > 0);
  if (hasTouch) await page.touchscreen.tap(x, y);
  else await page.mouse.click(x, y);
}

test.beforeEach(async ({ page }) => {
  await page.goto('#/play');
  await expect(page.locator('cg-board piece')).toHaveCount(32);
});

test('tap a piece, see where it can go, tap a square to move', async ({ page }) => {
  await tap(page, 'e2');
  await expect(page.locator('cg-board square.move-dest')).toHaveCount(2); // e3 and e4
  await tap(page, 'e4');
  await expect(page.getByTestId('board-status')).toContainText('Svart på tur');
  await expect(page.locator('cg-board square.last-move')).toHaveCount(2);
});

test('tapping a square that is not a legal move does not move', async ({ page }) => {
  await tap(page, 'e2');
  await tap(page, 'e5');
  await expect(page.getByTestId('board-status')).toContainText('Vit på tur');
  await tap(page, 'e7'); // not White's piece
  await expect(page.getByTestId('board-status')).toContainText('Vit på tur');
});

test('both sides can move in turn and a game can end in checkmate', async ({ page }) => {
  const status = page.getByTestId('board-status');
  for (const [from, to, next] of [
    ['f2', 'f3', 'Svart på tur'],
    ['e7', 'e5', 'Vit på tur'],
    ['g2', 'g4', 'Svart på tur'],
    ['d8', 'h4', 'Schackmatt!'],
  ] as const) {
    await tap(page, from);
    await tap(page, to);
    await expect(status).toContainText(next); // the board hands over once the app has updated
  }
  // The board is locked once the game is over.
  await page.getByRole('dialog').getByRole('button', { name: 'Stäng' }).click();
  await tap(page, 'a2');
  await expect(page.locator('cg-board square.move-dest')).toHaveCount(0);
});

test('flipping the board turns it around and taps still hit the right squares', async ({
  page,
}) => {
  await page.getByRole('button', { name: 'Vänd brädan' }).click();
  await expect(page.locator('coords.files')).toHaveClass(/black/); // files run h to a
  await tap(page, 'e2', true);
  await expect(page.locator('cg-board square.move-dest')).toHaveCount(2);
  await tap(page, 'e4', true);
  await expect(page.getByTestId('board-status')).toContainText('Svart på tur');
});

test('a piece can be dragged to its square with the pointer', async ({ page, hasTouch }) => {
  test.skip(hasTouch, 'Touch devices drag with a finger, see the next test');
  const from = await squareCentre(page, 'g1');
  const to = await squareCentre(page, 'f3');
  await page.mouse.move(from.x, from.y);
  await page.mouse.down();
  await page.mouse.move((from.x + to.x) / 2, (from.y + to.y) / 2, { steps: 5 });
  await page.mouse.move(to.x, to.y, { steps: 5 });
  await page.mouse.up();
  await expect(page.getByTestId('board-status')).toContainText('Svart på tur');
});

test('a piece can be dragged with a finger', async ({ page, browserName, hasTouch }) => {
  test.skip(
    !hasTouch || browserName !== 'chromium',
    'Touch drags are scripted through Chromium only',
  );
  const session = await page.context().newCDPSession(page);
  const from = await squareCentre(page, 'g1');
  const to = await squareCentre(page, 'f3');
  const touch = (type: 'touchStart' | 'touchMove' | 'touchEnd', x?: number, y?: number) =>
    session.send('Input.dispatchTouchEvent', {
      type,
      touchPoints: x === undefined || y === undefined ? [] : [{ x, y }],
    });
  await touch('touchStart', from.x, from.y);
  for (let i = 1; i <= 8; i++) {
    await touch(
      'touchMove',
      from.x + ((to.x - from.x) * i) / 8,
      from.y + ((to.y - from.y) * i) / 8,
    );
  }
  await touch('touchEnd');
  await expect(page.getByTestId('board-status')).toContainText('Svart på tur');
});

test('squares are large enough to hit, and the page does not scroll sideways', async ({ page }) => {
  const { size } = await squareCentre(page, 'a1');
  test.info().annotations.push({ type: 'square size', description: `${size.toFixed(1)}px` });
  const viewport = page.viewportSize();
  // Phones are the floor; tablets get far more. 8 squares cannot be bigger than the screen allows.
  expect(size).toBeGreaterThanOrEqual((viewport?.width ?? 0) < 500 ? 36 : 60);
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  );
  expect(overflow).toBeLessThanOrEqual(0);
});

test('the rank numbers and file letters sit in the middle of their squares', async ({ page }) => {
  for (let n = 1; n <= 8; n++) {
    const label = await page.locator('coords.ranks coord', { hasText: String(n) }).boundingBox();
    const square = await squareCentre(page, `a${n}`);
    if (!label) throw new Error(`Rank ${n} has no label`);
    expect(Math.abs(label.y + label.height / 2 - square.y)).toBeLessThanOrEqual(2);
  }
  for (const letter of 'abcdefgh') {
    const label = await page
      .locator('coords.files coord', { hasText: letter.toUpperCase() })
      .boundingBox();
    const square = await squareCentre(page, `${letter}1`);
    if (!label) throw new Error(`File ${letter} has no label`);
    expect(Math.abs(label.x + label.width / 2 - square.x)).toBeLessThanOrEqual(2);
  }
});
