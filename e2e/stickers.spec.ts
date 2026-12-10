import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { tap } from './helpers';

// The sticker book (#/stickers) and the earning moment. Finishing the first lesson of Stage 1,
// "Ta en pjäs", at the first try earns "Första lektionen" and "Tre stjärnor". A game against the
// computer that has ended earns "Första partiet".

const chip = (page: Page, name: string | RegExp) => page.getByRole('link', { name });
const next = (page: Page) => page.getByRole('button', { name: /^(Nästa|Klar)$/ });
const book = (page: Page) => page.getByRole('list').filter({ has: page.getByRole('listitem') });
const earnedPlaces = (page: Page) => page.locator('li[data-earned="true"]');
const emptyPlaces = (page: Page) => page.locator('li[data-earned="false"]');

async function expectNoAxeViolations(page: Page) {
  const { violations } = await new AxeBuilder({ page }).analyze();
  expect(violations, JSON.stringify(violations, null, 2)).toEqual([]);
}

async function play(page: Page, from: string, to: string) {
  await tap(page, from);
  await tap(page, to);
}

async function makePlayer(page: Page, name: string, animal: string, first: boolean) {
  await page.goto('#/');
  if (first) {
    await chip(page, 'Vem spelar?').click();
  } else {
    await page.getByRole('link', { name: /byt spelare/ }).click();
    await page.getByRole('button', { name: 'Ny spelare' }).click();
  }
  await page.getByLabel('Vad heter du?').fill(name);
  await page.getByRole('radio', { name: animal, exact: true }).click();
  await page.getByRole('button', { name: 'Klart' }).click();
  await expect(page).toHaveURL(/#\/$/);
}

/** All five exercises of "Ta en pjäs" at the first try, up to the end screen. */
async function finishFirstLesson(page: Page) {
  await page.goto('#/lessons/stage1-01');
  await expect(page.locator('cg-board piece')).not.toHaveCount(0);
  await play(page, 'd4', 'f5');
  await next(page).click();
  await play(page, 'c1', 'g5');
  await next(page).click();
  await play(page, 'd1', 'd6');
  await next(page).click();
  await play(page, 'd4', 'a7');
  await next(page).click();
  await play(page, 'a3', 'f3');
  await next(page).click();
  await expect(page.getByRole('heading', { name: 'Bra jobbat!' })).toBeVisible();
}

test('finishing a lesson shows the new stickers, they are in the book after a reload, and the next player has none', async ({
  page,
}) => {
  await makePlayer(page, 'Astrid', 'katt', true);

  // The book starts with every place empty.
  await page.getByRole('link', { name: /Klistermärken/ }).click();
  await expect(page).toHaveURL(/#\/stickers$/);
  await expect(page.getByRole('heading', { name: 'Klistermärken', level: 1 })).toBeVisible();
  await expect(page.getByText(/Du har inga klistermärken än/)).toBeVisible();
  await expect(earnedPlaces(page)).toHaveCount(0);
  await expect(emptyPlaces(page)).toHaveCount(16);
  await expectNoAxeViolations(page);

  // The earning moment on the end screen of the lesson.
  await finishFirstLesson(page);
  const moment = page.getByRole('status');
  await expect(moment.getByRole('heading', { name: 'Du fick 2 klistermärken!' })).toBeVisible();
  await expect(moment.getByText('Första lektionen')).toBeVisible();
  await expect(moment.getByText('Tre stjärnor')).toBeVisible();
  await expect(page.getByTestId('owl')).toHaveAttribute('data-mood', 'hurra');
  await expectNoAxeViolations(page);

  // On to the book.
  await page.getByRole('link', { name: 'Visa klistermärkena' }).click();
  await expect(page).toHaveURL(/#\/stickers$/);
  await expect(page.getByText('2 av 16 klistermärken')).toBeVisible();
  await expect(earnedPlaces(page)).toHaveCount(2);
  await expect(earnedPlaces(page).first()).toContainText('Första lektionen');
  await expect(emptyPlaces(page)).toHaveCount(14);
  await expect(emptyPlaces(page).first()).toContainText('?');
  await expect(page.locator('body')).not.toContainText(/låst|saknas/i);
  await expectNoAxeViolations(page);

  // Doing the lesson again earns nothing new, so there is no second celebration.
  await finishFirstLesson(page);
  await expect(page.getByText('Du fick 2 klistermärken!')).toHaveCount(0);
  await expect(page.getByText('Du fick ett klistermärke!')).toHaveCount(0);

  // Still there after a reload.
  await page.goto('#/stickers');
  await page.reload();
  await expect(earnedPlaces(page)).toHaveCount(2);

  // A second player starts with none, and Astrid's stickers are not shown to them.
  await makePlayer(page, 'Olle', 'groda', false);
  await page.getByRole('link', { name: /Klistermärken/ }).click();
  await expect(page.getByText(/Du har inga klistermärken än/)).toBeVisible();
  await expect(earnedPlaces(page)).toHaveCount(0);
  await expect(page.locator('body')).not.toContainText('Astrid');

  // Back to the first player: the stickers are where they were left.
  await page.goto('#/');
  await page.getByRole('link', { name: /byt spelare/ }).click();
  await page.getByRole('button', { name: 'Astrid, katt' }).click();
  await page.getByRole('link', { name: /Klistermärken/ }).click();
  await expect(earnedPlaces(page)).toHaveCount(2);
});

test('the book works for someone who has not chosen a player, and says how stickers are kept', async ({
  page,
}) => {
  await page.goto('#/stickers');
  await expect(book(page)).toBeVisible();
  await expect(page.getByText('Välj vem som spelar, så sparas dina klistermärken.')).toBeVisible();
  await expect(page.getByRole('link', { name: 'Välj spelare' })).toBeVisible();
  await expect(emptyPlaces(page)).toHaveCount(16);
  await expectNoAxeViolations(page);
});

test.describe('a game against the computer', () => {
  test.skip(
    !!process.env.E2E_BASE_URL,
    'needs the test hook, which the deployed site does not have',
  );

  type Game = { pgn: string; opponent: { level: number; plays: 'white' | 'black' } | null };

  async function finishGame(page: Page, game: Game) {
    await page.goto('#/play/new');
    await page.waitForFunction(() => '__schackugglan' in window);
    await page.evaluate((g) => {
      const hook = (window as unknown as { __schackugglan: { loadGame: (g: Game) => void } })
        .__schackugglan;
      hook.loadGame(g);
    }, game);
    await page.evaluate(() => {
      location.hash = '#/play';
    });
    await expect(page.getByRole('button', { name: 'Spela igen' })).toBeVisible();
  }

  test('earns the first-game sticker, whatever the result', async ({ page }) => {
    await makePlayer(page, 'Astrid', 'katt', true);
    // A loss for the child: it counts all the same.
    await finishGame(page, { pgn: '1. f3 e5 2. g4 Qh4#', opponent: { level: 2, plays: 'black' } });
    await page.goto('#/stickers');
    await expect(earnedPlaces(page)).toHaveCount(1);
    await expect(earnedPlaces(page).first()).toContainText('Första partiet');
  });

  test('is not earned in a game for two on one device', async ({ page }) => {
    await makePlayer(page, 'Astrid', 'katt', true);
    await finishGame(page, { pgn: '1. f3 e5 2. g4 Qh4#', opponent: null });
    await page.goto('#/stickers');
    await expect(book(page)).toBeVisible();
    await expect(earnedPlaces(page)).toHaveCount(0);
  });

  // The child (Black) mates the computer (White) at once: the quickest win there is.
  const WIN = '1. f3 e5 2. g4 Qh4#';

  test('beating the mouse earns its sticker, told under the result and found in the book', async ({
    page,
  }) => {
    await makePlayer(page, 'Astrid', 'katt', true);
    await finishGame(page, { pgn: WIN, opponent: { level: 1, plays: 'white' } });
    await expect(page.getByRole('heading', { name: 'Du vann mot Musen!' })).toBeVisible();
    const moment = page.getByTestId('new-stickers');
    await expect(moment).toContainText('Nytt klistermärke!');
    await expect(moment).toContainText('Du slog Musen!');
    await expectNoAxeViolations(page);

    await page.goto('#/stickers');
    await expect(page.getByText('2 av 16 klistermärken')).toBeVisible();
    await expect(earnedPlaces(page)).toHaveCount(2);
    await expect(earnedPlaces(page).nth(0)).toContainText('Första partiet');
    await expect(earnedPlaces(page).nth(1)).toContainText('Du slog Musen!');
    // The others are still just a question mark, never a word about missing or locked.
    await expect(emptyPlaces(page)).toHaveCount(14);
    await expect(page.locator('body')).not.toContainText(/låst|saknas/i);
    await expectNoAxeViolations(page);
  });

  test('a loss gives nothing for the mouse, a win against another level gives that animal', async ({
    page,
  }) => {
    await makePlayer(page, 'Astrid', 'katt', true);
    // The child is White and is mated.
    await finishGame(page, { pgn: WIN, opponent: { level: 1, plays: 'black' } });
    await expect(page.getByTestId('new-stickers')).toContainText('Första partiet');
    await expect(page.getByTestId('new-stickers')).not.toContainText('Du slog');
    await finishGame(page, { pgn: WIN, opponent: { level: 5, plays: 'white' } });
    await expect(page.getByTestId('new-stickers')).toContainText('Du slog Lejonet!');
    await page.goto('#/stickers');
    await expect(earnedPlaces(page)).toHaveCount(2);
    await expect(page.getByText('Du slog Musen!')).toHaveCount(0);
    await expect(page.getByText('Du slog Lejonet!')).toHaveCount(1);
  });

  test.describe('on a phone', () => {
    test.use({ viewport: { width: 360, height: 640 } });

    test('the result with the new sticker and a full row of animals fit 360px', async ({
      page,
    }) => {
      await makePlayer(page, 'Astrid', 'katt', true);
      const fits = async () =>
        expect(
          await page.evaluate(() => document.documentElement.scrollWidth),
          'no sideways scrolling',
        ).toBeLessThanOrEqual(360);
      for (const level of [1, 2, 3, 4, 5]) {
        await finishGame(page, { pgn: WIN, opponent: { level, plays: 'white' } });
        await expect(page.getByTestId('new-stickers')).toContainText('Du slog');
        await fits();
        // The result is still there, and the next step is within reach of a thumb.
        await expect(page.getByRole('heading', { level: 1 })).toContainText('Du vann mot');
        const again = (await page.getByRole('button', { name: 'Spela igen' }).boundingBox())!;
        expect(again.height).toBeGreaterThanOrEqual(48);
        expect(again.x + again.width).toBeLessThanOrEqual(360);
      }
      await page.goto('#/stickers');
      await expect(page.getByText('6 av 16 klistermärken')).toBeVisible();
      await expect(earnedPlaces(page)).toHaveCount(6);
      await expect(emptyPlaces(page)).toHaveCount(10);
      await fits();
      await expectNoAxeViolations(page);
    });
  });
});

for (const [name, viewport] of [
  ['a phone', { width: 360, height: 640 }],
  ['a laptop', { width: 1024, height: 768 }],
] as const) {
  test.describe(name, () => {
    test.use({ viewport });

    test('the book and the end screen fit the width, with big targets', async ({ page }) => {
      await makePlayer(page, 'Astrid', 'katt', true);
      await finishFirstLesson(page);
      const fits = async () =>
        expect(
          await page.evaluate(() => document.documentElement.scrollWidth),
          'no sideways scrolling',
        ).toBeLessThanOrEqual(viewport.width);
      await fits();
      for (const control of [
        page.getByRole('button', { name: 'Tillbaka' }),
        page.getByRole('link', { name: 'Visa klistermärkena' }),
        page.getByRole('button', { name: 'Klart' }),
      ]) {
        const box = (await control.boundingBox())!;
        expect(box.height).toBeGreaterThanOrEqual(48);
        expect(box.width).toBeGreaterThanOrEqual(48);
        expect(box.x + box.width).toBeLessThanOrEqual(viewport.width);
      }

      await page.goto('#/stickers');
      await expect(earnedPlaces(page)).toHaveCount(2);
      await fits();
      const back = (await page.getByRole('button', { name: 'Tillbaka' }).boundingBox())!;
      expect(back.height).toBeGreaterThanOrEqual(48);
      expect(back.width).toBeGreaterThanOrEqual(48);
    });
  });
}
