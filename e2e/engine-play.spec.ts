import { expect, test, type Page } from '@playwright/test';
import { bar, expectTurn, move, startGame } from './helpers';

// Playing the computer with the real Stockfish worker, from the built site under its real base
// path. The first reply has to download and start the engine, so it gets a generous timeout.

const ENGINE_REPLY = { timeout: 60_000 };

/** The child moves, then waits until the animal has answered and it is the child's turn again. */
async function moveAndAwaitReply(page: Page, from: string, to: string, flipped = false) {
  await move(page, from, to, { flipped });
  await expect(bar(page, 'Du')).toContainText('Din tur', ENGINE_REPLY);
}

test.beforeEach(async ({ page }) => {
  await page.goto('#/play');
});

test('the computer answers the child’s moves, with a legal move each time', async ({ page }) => {
  await startGame(page, 'Mus');
  await moveAndAwaitReply(page, 'e2', 'e4');
  await expect(bar(page, 'Musen')).toContainText('Musen: Flyttade');
  await moveAndAwaitReply(page, 'g1', 'f3');
  // The weakest animal plays at random, so after 1.e4 Nf3 it may take the e4 pawn: "tog" is as good as "flyttade".
  await expect(bar(page, 'Musen')).toContainText(/Musen: (Flyttade|Tog)/);
  // 32 pieces at the start; at most one has been captured in four plies.
  const pieces = await page.locator('cg-board piece').count();
  expect([31, 32]).toContain(pieces);
});

test('the animal’s bar says Tänker while it works out its move, then tells what it did', async ({
  page,
}) => {
  await startGame(page, 'Mus');
  await expect(bar(page, 'Du').getByText('Din tur')).toBeVisible();
  await expect(bar(page, 'Musen').getByText('Svart')).toBeVisible();
  await move(page, 'e2', 'e4');
  // The first answer has to start the engine, so there is time to see it.
  await expect(bar(page, 'Musen')).toContainText('Tänker');
  await expect(bar(page, 'Du').getByText('Din tur')).toHaveCount(0);
  await expect(bar(page, 'Musen')).toContainText('Musen: ', ENGINE_REPLY);
  await expect(bar(page, 'Musen')).not.toContainText('Tänker');
  await expect(bar(page, 'Du').getByText('Din tur')).toBeVisible();
});

test('a child who plays Black sees the board turned and the computer opening', async ({ page }) => {
  await startGame(page, 'Mus', 'Svart');
  await expect(bar(page, 'Du')).toContainText('Din tur', ENGINE_REPLY);
  await expect(bar(page, 'Musen')).toContainText('Musen: Flyttade');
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
  await expect(bar(page, 'Du')).toContainText('Din tur', ENGINE_REPLY);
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
    await expect(alert).toContainText('Ugglan kunde inte svara');
    // The buttons are on screen, not below the fold.
    const retry = (await alert.getByRole('button', { name: 'Försök igen' }).boundingBox())!;
    expect(retry.y + retry.height).toBeLessThanOrEqual(page.viewportSize()!.height);
    await expect(bar(page, 'Musen')).not.toContainText('Tänker');
    await expect(bar(page, 'Du').getByText('Din tur')).toHaveCount(0);

    await page.unroute(/stockfish[^/]*\.js(\?.*)?$/);
    await alert.getByRole('button', { name: 'Försök igen' }).click();
    await expect(bar(page, 'Du')).toContainText('Din tur', ENGINE_REPLY);
    await expect(alert).toBeHidden();
  });

  test('the child can carry on the same game with a friend', async ({ page }) => {
    await blockEngine(page);
    await startGame(page, 'Mus');
    await move(page, 'e2', 'e4');

    const alert = page.getByRole('alert');
    await expect(alert).toBeVisible(ENGINE_REPLY);
    await alert.getByRole('button', { name: 'Spela med en kompis' }).click();

    await expect(alert).toBeHidden();
    await expectTurn(page, 'Svart');
    await move(page, 'e7', 'e5'); // Black can now be moved by hand
    await expectTurn(page, 'Vit');
  });
});
