import { expect, test } from '@playwright/test';
import { bar, expectTurn, move, newGame, openPlay, startGame } from './helpers';

// Whole games through the real screen, played by tapping the board like a child would.

test.beforeEach(async ({ page }) => {
  await openPlay(page);
});

test('home links to the game', async ({ page }) => {
  await page.goto('#/');
  await page.getByRole('link', { name: /Spela/ }).click();
  // Who to play comes first.
  await expect(
    page.getByRole('heading', { name: 'Vem vill du spela mot?', level: 1 }),
  ).toBeVisible();
  await page.getByRole('button', { name: 'Starta' }).click();
  await expect(page.getByRole('heading', { name: 'Spela', level: 1 })).toBeAttached();
});

test("Scholar's mate ends the game, shows the result and offers a new game", async ({ page }) => {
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
  await expect(bar(page, 'Vit')).toContainText('Vit: Tog bonden på f7. Schackmatt');
  await expect(bar(page, 'Vit')).not.toHaveAttribute('aria-current', 'true');
  await expect(bar(page, 'Svart')).not.toHaveAttribute('aria-current', 'true');
  await expect(page.getByText('Din tur')).toHaveCount(0);
  await expect(page.getByRole('heading', { level: 1, name: 'Vit vann!' })).toBeFocused();
  await expect(page.getByText('Schackmatt på 4 drag.')).toBeVisible();
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await page.getByRole('link', { name: 'Byt motståndare' }).click();
  await expect(page).toHaveURL(/#\/play\/new$/);
  await startGame(page);
  await expectTurn(page, 'Vit');
  await expect(page.locator('cg-board piece')).toHaveCount(32);
  await expect(page.getByRole('main')).not.toContainText('Flyttade');
});

test('the board screen has no owl, no speech bubble and no menu button', async ({ page }) => {
  await expect(page.getByTestId('owl')).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Meny' })).toHaveCount(0);
  await expect(page.getByRole('heading', { name: 'Spela', level: 1 })).toBeAttached();
});

test('the back button is the one control beside the board, and it leads one step up', async ({
  page,
  browserName,
}) => {
  const back = page.getByRole('button', { name: 'Tillbaka', exact: true });
  await expect(back).toHaveAttribute('title', 'Tillbaka');
  await expect(back).toHaveText(''); // an arrow only, no visible words

  // Tab reaches it: nothing before it in the page takes focus.
  await page.locator('body').click({ position: { x: 1, y: 1 } });
  // Safari on a Mac skips buttons with a plain Tab (it takes Option+Tab), unlike every other browser.
  await page.keyboard.press(
    browserName === 'webkit' && process.platform === 'darwin' ? 'Alt+Tab' : 'Tab',
  );
  await expect(back).toBeFocused();

  // One step up is the setup screen, not the start page.
  await page.keyboard.press('Enter');
  await expect(
    page.getByRole('heading', { name: 'Vem vill du spela mot?', level: 1 }),
  ).toBeVisible();
  await expect(page).toHaveURL(/#\/play\/new$/);
});

test('a dialog and its overlay are stacked above the board pieces', async ({ page }) => {
  // Pieces ignore the pointer, so a hit test cannot tell. Compare the stacking order instead:
  // they used to be drawn on top of the dialog. The promotion picker is the dialog on this screen.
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
  const piece = await page
    .locator('cg-board piece')
    .first()
    .evaluate((el) => Number(getComputedStyle(el).zIndex) || 0);
  const dialog = await picker.evaluate((el) => Number(getComputedStyle(el).zIndex) || 0);
  const overlay = await page
    .locator('[data-state="open"].fixed.inset-0')
    .evaluate((el) => Number(getComputedStyle(el).zIndex) || 0);
  expect(dialog).toBeGreaterThan(piece);
  expect(overlay).toBeGreaterThan(piece);
});

test('the player who just moved says what they did, with captures', async ({ page }) => {
  await move(page, 'e2', 'e4');
  await expect(bar(page, 'Vit')).toContainText('Vit: Flyttade bonden till e4');
  await expect(bar(page, 'Svart')).not.toContainText('Flyttade');
  await move(page, 'd7', 'd5');
  await expect(bar(page, 'Svart')).toContainText('Svart: Flyttade bonden till d5');
  await expect(bar(page, 'Vit')).not.toContainText('Flyttade');
  await move(page, 'e4', 'd5');
  await expect(bar(page, 'Vit')).toContainText('Vit: Tog bonden på d5');
  // Heard by a screen reader after every move.
  await expect(bar(page, 'Vit').locator('p[aria-live]')).toHaveAttribute('aria-live', 'polite');
});

test('the player bars show who is to move and what each side has taken', async ({ page }) => {
  await expectTurn(page, 'Vit');
  await expect(bar(page, 'Vit').getByText('Din tur')).toBeVisible();
  await expect(bar(page, 'Svart').getByText('Din tur')).toHaveCount(0);
  await expect(bar(page, 'Vit').getByRole('img')).toHaveCount(0); // nothing taken yet
  await expect(bar(page, 'Svart').getByRole('img')).toHaveCount(0);

  for (const [from, to] of [
    ['e2', 'e4'],
    ['d7', 'd5'],
    ['e4', 'd5'],
    ['d8', 'd5'],
    ['b1', 'c3'],
    ['d5', 'a5'],
    ['c3', 'a4'],
    ['a5', 'a4'],
  ] as const) {
    await move(page, from, to);
  }
  await expectTurn(page, 'Vit');
  await expect(bar(page, 'Vit').getByRole('img')).toHaveAccessibleName('Vit har tagit: en bonde');
  await expect(bar(page, 'Svart').getByRole('img')).toHaveAccessibleName(
    'Svart har tagit: en springare och en bonde',
  );
  // The pieces are drawn, one picture each.
  await expect(bar(page, 'Svart').locator('piece')).toHaveCount(2);
  await expect(bar(page, 'Vit').locator('piece')).toHaveCount(1);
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
  await expectTurn(page, 'Vit');

  await picker.getByRole('button', { name: /Springare/ }).click();
  await expect(picker).toBeHidden();
  await expect(bar(page, 'Vit')).toContainText('Bonden blev en springare');
  await expectTurn(page, 'Svart');
  await expect(bar(page, 'Vit').getByRole('img')).toHaveAccessibleName(
    'Vit har tagit: en springare och 2 bönder',
  );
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
  await expectTurn(page, 'Vit');
  // The same move can be tried again.
  await move(page, 'h7', 'g8', { promotion: true });
  await page
    .getByRole('dialog', { name: 'Välj en pjäs' })
    .getByRole('button', { name: /Dam/ })
    .click();
  await expect(bar(page, 'Vit')).toContainText('Bonden blev en dam');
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
  await expect(bar(page, 'Vit')).toContainText('Vit: Tog bonden på d6');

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
  await expect(bar(page, 'Vit')).toContainText('Vit: Gjorde kort rockad');
});

// The bars sit directly above and below the board and are exactly as wide as its squares.
for (const [width, height] of [
  [1440, 900],
  [880, 960],
  [390, 844],
] as const) {
  test(`${width}x${height}: bar, board, bar, as wide as the squares, and no scrolling`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height });
    const board = page.locator('cg-board');
    // The browser lays the page out again a moment after the resize, so wait for it to settle.
    await expect
      .poll(async () => {
        const [squares, bottom] = [await board.boundingBox(), await bar(page, 'Vit').boundingBox()];
        return bottom!.y - (squares!.y + squares!.height);
      })
      .toBeLessThan(24);
    const [top, boardBox, bottom] = [
      (await bar(page, 'Svart').boundingBox())!,
      (await board.boundingBox())!,
      (await bar(page, 'Vit').boundingBox())!,
    ];
    expect(top.y + top.height).toBeLessThanOrEqual(boardBox.y + 1);
    expect(bottom.y).toBeGreaterThanOrEqual(boardBox.y + boardBox.height - 1);
    expect(bottom.y - (boardBox.y + boardBox.height), 'only the coordinates between').toBeLessThan(
      24,
    );
    for (const box of [top, bottom]) {
      expect(Math.abs(box.x - boardBox.x), 'starts where the squares start').toBeLessThanOrEqual(1);
      expect(Math.abs(box.width - boardBox.width), 'ends where they end').toBeLessThanOrEqual(1);
      expect(box.height).toBeGreaterThanOrEqual(width < 640 ? 60 : 68);
    }
    const scroll = await page.evaluate(() => ({
      x: document.documentElement.scrollWidth - document.documentElement.clientWidth,
      y: document.documentElement.scrollHeight - document.documentElement.clientHeight,
    }));
    expect(scroll).toEqual({ x: 0, y: 0 });
  });
}

for (const [width, height] of [
  [360, 740],
  [768, 1024],
  [1024, 768],
  [1440, 900],
  [740, 360], // a phone on its side
] as const) {
  test(`the screen fits ${width}x${height}: both bars and the whole board on screen`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height });
    const board = page.locator('cg-board');
    // The browser lays the page out again a moment after the resize, so wait for it to settle.
    await expect
      .poll(async () => {
        const b = await board.boundingBox();
        return b ? b.x + b.width : Infinity;
      })
      .toBeLessThanOrEqual(width);
    const box = (await board.boundingBox())!;
    expect(box.x).toBeGreaterThanOrEqual(0);
    const top = (await bar(page, 'Svart').boundingBox())!;
    const bottom = (await bar(page, 'Vit').boundingBox())!;
    expect(top.y).toBeGreaterThanOrEqual(0);
    expect(bottom.y + bottom.height).toBeLessThanOrEqual(height);
    await expect
      .poll(
        () =>
          page.evaluate(() => ({
            x: document.documentElement.scrollWidth - document.documentElement.clientWidth,
            y: document.documentElement.scrollHeight - document.documentElement.clientHeight,
          })),
        { message: 'The page scrolls' },
      )
      .toEqual({ x: 0, y: 0 });
    // The back arrow is in the corner, clear of the board and the bars.
    const back = (await page.getByRole('button', { name: 'Tillbaka' }).boundingBox())!;
    for (const other of [top, box, bottom]) {
      const apart =
        back.x + back.width <= other.x ||
        other.x + other.width <= back.x ||
        back.y + back.height <= other.y ||
        other.y + other.height <= back.y;
      expect(apart, 'the back arrow overlaps something').toBe(true);
    }
  });
}

test('a phone on its side against an animal: the bars keep their height and nothing scrolls', async ({
  page,
}) => {
  await page.setViewportSize({ width: 667, height: 375 });
  await page.goto('#/play/new');
  await startGame(page, 'Björn');
  const fox = bar(page, 'Björnen');
  await expect(fox).toBeVisible();
  for (const name of ['Björnen', 'Du']) {
    expect((await bar(page, name).boundingBox())!.height).toBe(52);
  }
  await expect
    .poll(() =>
      page.evaluate(
        () => document.documentElement.scrollHeight - document.documentElement.clientHeight,
      ),
    )
    .toBeLessThanOrEqual(0);
});
