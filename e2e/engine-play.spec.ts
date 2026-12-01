import { expect, test, type Page } from '@playwright/test';
import { move, startGame } from './helpers';

// Playing the computer with the real Stockfish worker, from the built site under its real base
// path. The first reply has to download and start the engine, so it gets a generous timeout.

const ENGINE_REPLY = { timeout: 60_000 };

const status = (page: Page) => page.getByTestId('board-status');

/** The child moves, then waits until the owl has answered and it is the child's turn again. */
async function moveAndAwaitReply(page: Page, from: string, to: string, flipped = false) {
  await move(page, from, to, { flipped });
  await expect(status(page)).toContainText('Din tur', ENGINE_REPLY);
}

test.beforeEach(async ({ page }) => {
  await page.goto('#/play');
});

test('the computer answers the child’s moves, with a legal move each time', async ({ page }) => {
  await startGame(page, 'Mus');
  await moveAndAwaitReply(page, 'e2', 'e4');
  await expect(status(page)).toContainText('Svart flyttade');
  await moveAndAwaitReply(page, 'g1', 'f3');
  // The weakest animal plays at random, so after 1.e4 Nf3 it may take the e4 pawn: "tog" is as good as "flyttade".
  await expect(status(page)).toContainText(/Svart (flyttade|tog)/);
  // 32 pieces at the start; at most one has been captured in four plies.
  const pieces = await page.locator('cg-board piece').count();
  expect([31, 32]).toContain(pieces);
});

test('a child who plays Black sees the board turned and the computer opening', async ({ page }) => {
  await startGame(page, 'Mus', 'Svart');
  await expect(status(page)).toContainText('Din tur', ENGINE_REPLY);
  await expect(status(page)).toContainText('Vit flyttade');
  await expect(page.locator('coords.files')).toHaveClass(/black/);
  await moveAndAwaitReply(page, 'g8', 'f6', true);
});

for (const level of ['Mus', 'Kanin', 'Räv', 'Björn', 'Lejon'] as const) {
  test(`${level} answers two moves`, async ({ page }) => {
    await startGame(page, level);
    await moveAndAwaitReply(page, 'e2', 'e4');
    await moveAndAwaitReply(page, 'g1', 'f3');
  });
}

test('the engine files are not downloaded until the computer is asked to play', async ({
  page,
}) => {
  const engineRequests: string[] = [];
  page.on('request', (request) => {
    if (/stockfish/i.test(request.url())) engineRequests.push(request.url());
  });

  await page.goto('#/');
  await page.goto('#/play');
  await startGame(page, 'En kompis');
  await move(page, 'e2', 'e4');
  expect(engineRequests, 'a game for two or the start page must not load the engine').toEqual([]);

  await page.reload();
  await startGame(page, 'Mus');
  await move(page, 'e2', 'e4');
  await expect(status(page)).toContainText('Din tur', ENGINE_REPLY);
  expect(engineRequests.length).toBeGreaterThan(0);
});

test.describe('when the engine cannot start', () => {
  /** Makes every request for the engine script fail, so the worker never starts. */
  async function blockEngine(page: Page) {
    await page.route(/stockfish[^/]*\.js(\?.*)?$/, (route) => route.abort());
  }

  test('says so kindly, and trying again works once the engine is back', async ({ page }) => {
    await blockEngine(page);
    await startGame(page, 'Mus');
    await move(page, 'e2', 'e4');

    const alert = page.getByRole('alert');
    await expect(alert).toBeVisible(ENGINE_REPLY);
    await expect(status(page)).toContainText('Ugglan kunde inte svara');
    await expect(page.getByTestId('owl')).toHaveAttribute('data-mood', 'oj');

    await page.unroute(/stockfish[^/]*\.js(\?.*)?$/);
    await alert.getByRole('button', { name: 'Försök igen' }).click();
    await expect(status(page)).toContainText('Din tur', ENGINE_REPLY);
    await expect(alert).toBeHidden();
    await expect(page.getByTestId('owl')).toHaveAttribute('data-mood', 'neutral');
  });

  test('the child can carry on the same game with a friend', async ({ page }) => {
    await blockEngine(page);
    await startGame(page, 'Mus');
    await move(page, 'e2', 'e4');

    const alert = page.getByRole('alert');
    await expect(alert).toBeVisible(ENGINE_REPLY);
    await alert.getByRole('button', { name: 'Spela med en kompis' }).click();

    await expect(alert).toBeHidden();
    await expect(status(page)).toContainText('Svart på tur');
    await move(page, 'e7', 'e5'); // Black can now be moved by hand
    await expect(status(page)).toContainText('Vit på tur');
  });
});
