import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { squareCentre, tap } from './helpers';

// The Tips button and the owl, with "Ugglan hjälper mig" on. The switch itself is on the setup
// screen (a later ticket), so these tests turn it on with the hook that is built into the test
// build only (VITE_E2E_HOOKS, see playwright.config.ts). Tier 3 asks the real Stockfish, so
// those steps get a generous timeout.

test.skip(!!process.env.E2E_BASE_URL, 'needs the test hook, which the deployed site does not have');

const ENGINE_REPLY = { timeout: 60_000 };

// White to move and mate in one: Qxf7#.
const MATE_IN_ONE = '1. e4 e5 2. Qh5 Nc6 3. Bc4 Nf6';

type Game = { pgn: string; opponent: null; owlHelps: boolean };

async function openGame(page: Page, game: Partial<Game> = {}) {
  await page.goto('#/play/new');
  await page.waitForFunction(() => '__schackugglan' in window);
  await page.evaluate(
    (g) => {
      const hook = (window as unknown as { __schackugglan: { loadGame: (g: Game) => void } })
        .__schackugglan;
      hook.loadGame(g);
    },
    { pgn: MATE_IN_ONE, opponent: null, owlHelps: true, ...game },
  );
  await page.evaluate(() => {
    location.hash = '#/play';
  });
  await expect(page.locator('cg-board piece')).not.toHaveCount(0);
}

const tips = (page: Page) => page.getByRole('button', { name: /tips/i });
const owl = (page: Page) => page.getByTestId('owl');
const message = (page: Page) => page.getByTestId('owl-message');
const rings = (page: Page) => page.locator('cg-board square.hint-square');
const arrows = (page: Page) => page.locator('svg.cg-shapes line');

async function expectNoAxeViolations(page: Page) {
  const { violations } = await new AxeBuilder({ page }).analyze();
  expect(violations, JSON.stringify(violations, null, 2)).toEqual([]);
}

test.describe('with Ugglan hjälper mig on', () => {
  test('the owl and a calm line are there from the start, and nothing is hinted unasked', async ({
    page,
  }) => {
    await openGame(page);
    await expect(owl(page)).toBeVisible();
    await expect(owl(page)).toHaveAttribute('data-mood', 'neutral');
    await expect(page.getByTestId('owl-line')).toHaveText(
      'Svart flyttade springaren från g8 till f6.',
    );
    await expect(message(page)).toBeEmpty();
    await expect(rings(page)).toHaveCount(0);
    await expect(arrows(page)).toHaveCount(0);
    // Give anything that would pop up by itself time to do so.
    await page.waitForTimeout(1500);
    await expect(message(page)).toBeEmpty();
    await expect(rings(page)).toHaveCount(0);
    const box = (await tips(page).boundingBox())!;
    expect(box.height).toBeGreaterThanOrEqual(48);
    expect(box.width).toBeGreaterThanOrEqual(48);
    await expectNoAxeViolations(page);
  });

  test('three taps: a question, the squares to look at, then the move, which can be played', async ({
    page,
  }) => {
    await openGame(page);

    await tips(page).click();
    await expect(message(page)).toHaveText('Kan du sätta matt i ett drag?');
    await expect(rings(page)).toHaveCount(0);
    await expect(page.getByTestId('owl-line')).toHaveCount(0);
    await expectNoAxeViolations(page);

    await tips(page).click();
    await expect(message(page)).toContainText('Titta på de markerade rutorna');
    await expect(rings(page)).toHaveCount(1);
    await expect(arrows(page)).toHaveCount(0);
    // The ring is on the queen's square, h5, not on where she should go.
    const ring = (await rings(page).boundingBox())!;
    const h5 = await squareCentre(page, 'h5');
    expect(Math.abs(ring.x + ring.width / 2 - h5.x)).toBeLessThan(2);
    expect(Math.abs(ring.y + ring.height / 2 - h5.y)).toBeLessThan(2);
    await expectNoAxeViolations(page);

    await tips(page).click();
    await expect(message(page)).toHaveText(
      'Vill du prova det här draget? Flytta damen från h5 till f7.',
      ENGINE_REPLY,
    );
    await expect(rings(page)).toHaveCount(2);
    await expect(arrows(page).first()).toBeVisible();
    await expect(tips(page)).toHaveAttribute('aria-disabled', 'true');
    await expectNoAxeViolations(page);

    // The kid plays the suggested move on the board.
    await tap(page, 'h5');
    await tap(page, 'f7');
    await expect(page.getByRole('heading', { level: 1, name: 'Vit vann!' })).toBeVisible();
    await expect(rings(page)).toHaveCount(0);
  });

  test('a move wipes the hint, and Stäng closes it', async ({ page }) => {
    await openGame(page);
    await tips(page).click();
    await tips(page).click();
    await expect(rings(page)).toHaveCount(1);

    await page.getByRole('button', { name: 'Stäng' }).click();
    await expect(rings(page)).toHaveCount(0);
    await expect(message(page)).toBeEmpty();
    await expect(page.getByTestId('owl-line')).toBeVisible();
    await expect(tips(page)).toHaveText('Tips');
    await expect(tips(page)).toBeFocused();

    await tips(page).click();
    await tips(page).click();
    await expect(rings(page)).toHaveCount(1);
    // Any other move than the one marked: the hint is over.
    await tap(page, 'c4');
    await tap(page, 'b3');
    await expect(rings(page)).toHaveCount(0);
    await expect(message(page)).toBeEmpty();
    await expect(tips(page)).toHaveText('Tips');
  });

  test('has one live region of its own, for the hint', async ({ page }) => {
    await openGame(page);
    await expect(page.getByRole('complementary').locator('[aria-live]')).toHaveCount(1);
  });
});

test.describe('with Ugglan hjälper mig off', () => {
  test('the play screen has no owl, no bubble and no Tips button', async ({ page }) => {
    await openGame(page, { owlHelps: false });
    await expect(owl(page)).toHaveCount(0);
    await expect(page.getByRole('complementary')).toHaveCount(0);
    await expect(tips(page)).toHaveCount(0);
  });
});

// The board must be as big with the owl as without it, on the three screens the owl was made for.
for (const [name, viewport] of [
  ['a laptop', { width: 1280, height: 800 }],
  ['a phone on its side', { width: 740, height: 360 }],
  ['a phone', { width: 390, height: 844 }],
] as const) {
  test.describe(name, () => {
    test.use({ viewport });

    test('the owl and the bubble leave the board as big as it was, and fit on the screen', async ({
      page,
    }) => {
      await openGame(page, { owlHelps: false });
      const without = (await page.locator('cg-board').boundingBox())!;

      await openGame(page);
      const board = (await page.locator('cg-board').boundingBox())!;
      expect(board.width).toBe(without.width);

      // The owl, the bubble and the button are on the screen, and the page does not scroll.
      for (const box of [
        await owl(page).boundingBox(),
        await page.getByRole('complementary').boundingBox(),
        await tips(page).boundingBox(),
      ]) {
        expect(box!.x).toBeGreaterThanOrEqual(0);
        expect(box!.y).toBeGreaterThanOrEqual(0);
        expect(box!.x + box!.width).toBeLessThanOrEqual(viewport.width);
        expect(box!.y + box!.height).toBeLessThanOrEqual(viewport.height);
      }
      const scrolls = await page.evaluate(
        () =>
          document.documentElement.scrollHeight > innerHeight + 1 ||
          document.documentElement.scrollWidth > innerWidth + 1,
      );
      expect(scrolls).toBe(false);

      // The longest thing the owl says still fits, and the board is where it was.
      await tips(page).click();
      await tips(page).click();
      const after = (await page.locator('cg-board').boundingBox())!;
      expect(after.width).toBe(board.width);
      const bubble = (await page.getByRole('complementary').boundingBox())!;
      expect(bubble.y + bubble.height).toBeLessThanOrEqual(viewport.height);
      await expectNoAxeViolations(page);
    });
  });
}
