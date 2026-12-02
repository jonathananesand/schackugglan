import { expect, test, type Page } from '@playwright/test';
import { startGame } from './helpers';

// The result screen. A real game to the end would take minutes, so these tests use the hook that
// is built into the test build only (VITE_E2E_HOOKS, see playwright.config.ts): it loads a game
// that has been played to its end, and the screen shows it as if it had just finished.

type Game = { pgn: string; opponent: { level: number; plays: 'white' | 'black' } | null };

// The child plays White against the animal in all of these.
const WIN: Game = {
  pgn: '1. e4 e5 2. Qh5 Nc6 3. Bc4 Nf6 4. Qxf7#',
  opponent: { level: 3, plays: 'black' },
};
const LOSS: Game = {
  pgn: '1. f3 e5 2. g4 Qh4#',
  opponent: { level: 2, plays: 'black' },
};
// Sam Loyd's stalemate in ten moves: White stalemates Black.
const STALEMATE: Game = {
  pgn: '1. e3 a5 2. Qh5 Ra6 3. Qxa5 h5 4. h4 Rah6 5. Qxc7 f6 6. Qxd7+ Kf7 7. Qxb7 Qd3 8. Qxb8 Qh7 9. Qxc8 Kg6 10. Qe6',
  opponent: { level: 3, plays: 'black' },
};

/** From a game under way to the same screen with the game ended. */
async function finish(page: Page, game: Game) {
  await page.waitForFunction(() => '__schackugglan' in window);
  await page.evaluate((g) => {
    const hook = (window as unknown as { __schackugglan: { loadGame: (g: Game) => void } })
      .__schackugglan;
    hook.loadGame(g);
  }, game);
}

async function openFinished(page: Page, game: Game) {
  await page.goto('#/play/new');
  await finish(page, game);
  await page.evaluate(() => {
    location.hash = '#/play';
  });
  await expect(page.locator('cg-board piece')).not.toHaveCount(0);
}

const title = (page: Page, name: string | RegExp) => page.getByRole('heading', { level: 1, name });

test.skip(!!process.env.E2E_BASE_URL, 'needs the test hook, which the deployed site does not have');

test.describe('the result, on a screen wide enough for a panel beside the board', () => {
  test.use({ viewport: { width: 1440, height: 900 } });

  test('a win: title, line, what to do next, and the title has the focus', async ({ page }) => {
    await openFinished(page, WIN);
    await expect(title(page, 'Du vann mot Räven!')).toBeFocused();
    await expect(page.getByText('Schackmatt på 4 drag. Snyggt jobbat!')).toBeVisible();
    await expect(page.getByTestId('tip')).toHaveCount(0);
    await expect(page.getByRole('button', { name: 'Spela igen' })).toBeVisible();
    await expect(page.getByRole('link', { name: 'Vågar du möta Björnen?' })).toBeVisible();
    await expect(page.getByRole('link', { name: 'Byt motståndare' })).toBeVisible();
    await expect(page.getByRole('dialog')).toHaveCount(0);
    await expect(page.getByRole('button', { name: 'Visa brädet' })).toHaveCount(0);
  });

  test('a loss: kind words, the piece that gave mate, and an easier animal to try', async ({
    page,
  }) => {
    await openFinished(page, LOSS);
    await expect(title(page, 'Kaninen vann den här gången')).toBeFocused();
    await expect(page.getByText('Bra kämpat! Varje parti gör dig lite bättre.')).toBeVisible();
    await expect(page.getByTestId('tip')).toHaveText(
      'Kaninen gav schackmatt med damen. Håll koll på damens linjer mot din kung.',
    );
    await expect(page.getByRole('link', { name: 'Prova mot Musen' })).toBeVisible();
  });

  test('a stalemate the child caused: a draw, with the tip and no animal to suggest', async ({
    page,
  }) => {
    await openFinished(page, STALEMATE);
    await expect(title(page, 'Patt! Det blev oavgjort')).toBeFocused();
    await expect(page.getByRole('main')).toContainText(
      'Räven kunde inte flytta någon pjäs, men stod inte i schack. Då blir det oavgjort.',
    );
    await expect(page.getByTestId('tip')).toContainText('Med en dam');
    await expect(page.getByRole('link', { name: /möta|Prova mot/ })).toHaveCount(0);
  });

  test('a game for two: the winner by colour, nothing to suggest', async ({ page }) => {
    await openFinished(page, { pgn: '1. f3 e5 2. g4 Qh4#', opponent: null });
    await expect(title(page, 'Svart vann!')).toBeFocused();
    await expect(page.getByText('Schackmatt på 2 drag.')).toBeVisible();
    await expect(page.getByRole('link', { name: /möta|Prova mot/ })).toHaveCount(0);
  });

  test('the panel sits beside the board: the board keeps its size and moves left', async ({
    page,
  }) => {
    await page.goto('#/play/new');
    await startGame(page);
    const before = (await page.locator('cg-board').boundingBox())!;

    await finish(page, WIN);
    await expect(title(page, 'Du vann mot Räven!')).toBeVisible();
    const after = (await page.locator('cg-board').boundingBox())!;
    const panel = (await page.getByRole('region').boundingBox())!;

    expect(after.width).toBe(before.width);
    expect(after.x).toBeLessThan(before.x);
    expect(after.x + after.width).toBeLessThanOrEqual(panel.x);
    expect(panel.x + panel.width).toBeLessThanOrEqual(1440);
    expect(panel.width).toBe(460);
    expect(panel.y).toBeGreaterThanOrEqual(0);
    expect(panel.y + panel.height).toBeLessThanOrEqual(900);
  });

  test('the suggestion opens the setup screen with that animal chosen', async ({ page }) => {
    await openFinished(page, WIN);
    await page.getByRole('link', { name: 'Vågar du möta Björnen?' }).click();
    await expect(page).toHaveURL(/#\/play\/new$/);
    await expect(page.getByRole('radio', { name: /^Björn/ })).toBeChecked();
    await page.getByRole('button', { name: 'Starta' }).click();
    await expect(page.getByRole('group', { name: 'Björnen' })).toBeVisible();
  });

  test('Spela igen: the same animal, a fresh board and no result', async ({ page }) => {
    await openFinished(page, WIN);
    await page.getByRole('button', { name: 'Spela igen' }).click();
    await expect(title(page, 'Du vann mot Räven!')).toHaveCount(0);
    await expect(page.locator('cg-board piece')).toHaveCount(32);
    await expect(page.getByRole('group', { name: 'Räven' })).toBeVisible();
    await expect(page.getByRole('group', { name: 'Du' })).toHaveAttribute('aria-current', 'true');
  });

  test('every button and link is at least 48 px tall and nothing sticks out sideways', async ({
    page,
  }) => {
    await openFinished(page, LOSS);
    const panel = page.getByRole('region');
    for (const control of await panel.getByRole('button').or(panel.getByRole('link')).all()) {
      expect(
        (await control.boundingBox())!.height,
        await control.innerText(),
      ).toBeGreaterThanOrEqual(48);
    }
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(
      1440,
    );
  });

  test('a panel fits next to a board on a shorter wide screen, too', async ({ page }) => {
    await page.setViewportSize({ width: 1100, height: 720 });
    await openFinished(page, LOSS);
    const board = (await page.locator('cg-board').boundingBox())!;
    const panel = (await page.getByRole('region').boundingBox())!;
    expect(board.x + board.width).toBeLessThanOrEqual(panel.x);
    expect(panel.x + panel.width).toBeLessThanOrEqual(1100);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(
      1100,
    );
  });
});

test.describe('the result, as a sheet at the bottom of a phone', () => {
  test.use({ viewport: { width: 390, height: 844 } });

  test('opens over the board, folds to a small bar with Visa brädet and back with Visa resultat', async ({
    page,
  }) => {
    await openFinished(page, WIN);
    await expect(title(page, 'Du vann mot Räven!')).toBeFocused();
    const sheet = page.getByRole('region', { name: 'Du vann mot Räven!' });
    await expect(sheet).toBeVisible();

    await page.getByRole('button', { name: 'Visa brädet' }).click();
    await expect(page.getByRole('button', { name: 'Visa resultat' })).toBeFocused();
    await expect(title(page, 'Du vann mot Räven!')).toHaveCount(0);
    await expect(sheet).toContainText('Du vann mot Räven!'); // the small bar keeps the title
    const bar = (await sheet.boundingBox())!;
    const board = (await page.locator('cg-board').boundingBox())!;
    expect(bar.height).toBeLessThan(120);
    expect(board.y + board.height).toBeLessThanOrEqual(bar.y); // the whole board is in view
    expect(bar.y + bar.height).toBeLessThanOrEqual(844);

    await page.getByRole('button', { name: 'Visa resultat' }).click();
    await expect(title(page, 'Du vann mot Räven!')).toBeFocused();
  });

  test('Escape folds the sheet, and it stays until the child asks for it again', async ({
    page,
  }) => {
    await openFinished(page, LOSS);
    await expect(title(page, 'Kaninen vann den här gången')).toBeFocused();
    await page.keyboard.press('Escape');
    await expect(page.getByRole('button', { name: 'Visa resultat' })).toBeVisible();
    await page.waitForTimeout(500);
    await expect(page.getByRole('button', { name: 'Visa resultat' })).toBeVisible();
  });

  test('the sheet is drawn above the pieces, fits the screen and scrolls inside itself', async ({
    page,
  }) => {
    await openFinished(page, LOSS);
    const sheet = page.getByRole('region');
    const piece = await page
      .locator('cg-board piece')
      .first()
      .evaluate((el) => Number(getComputedStyle(el).zIndex) || 0);
    const z = await sheet.evaluate((el) => Number(getComputedStyle(el).zIndex) || 0);
    expect(z).toBeGreaterThan(piece);
    const box = (await sheet.boundingBox())!;
    expect(box.y).toBeGreaterThanOrEqual(0);
    expect(box.y + box.height).toBeLessThanOrEqual(844);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(
      390,
    );
  });

  test('every button and link is at least 48 px tall', async ({ page }) => {
    await openFinished(page, LOSS);
    const sheet = page.getByRole('region');
    for (const control of await sheet.getByRole('button').or(sheet.getByRole('link')).all()) {
      expect(
        (await control.boundingBox())!.height,
        await control.innerText(),
      ).toBeGreaterThanOrEqual(48);
    }
  });
});

test.describe('motion', () => {
  test.use({ viewport: { width: 1440, height: 900 } });

  const running = (page: Page) =>
    page.evaluate(() => document.getAnimations().filter((a) => a.playState === 'running').length);

  test('a win throws confetti once, and it is gone after a few seconds', async ({ page }) => {
    await openFinished(page, WIN);
    expect(await running(page)).toBeGreaterThan(0);
    await expect.poll(() => running(page), { timeout: 6000 }).toBe(0);
    await expect(page.locator('[data-testid="result-art"] span.animate-confetti')).toHaveCount(0);
  });

  test('with reduced motion nothing in the result moves, and no confetti shows', async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await openFinished(page, WIN);
    await expect(title(page, 'Du vann mot Räven!')).toBeVisible();
    expect(await running(page)).toBe(0);
    const pieces = page.locator('[data-testid="result-art"] span span');
    expect(await pieces.count()).toBeGreaterThan(0); // they are there, just not shown
    const visible = await pieces.evaluateAll(
      (els) => els.filter((el) => Number(getComputedStyle(el).opacity) > 0).length,
    );
    expect(visible).toBe(0);
  });
});
