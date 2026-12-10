import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { tap } from './helpers';

// The lesson runner on the fixture lesson (#/lessons/fixture-lesson): five exercises, one per goal.
// The fixture is only in the build the browser tests use (VITE_E2E_HOOKS), so the deployed site has none.

test.skip(
  !!process.env.E2E_BASE_URL,
  'needs the fixture lesson, which the deployed site does not have',
);

async function openLesson(page: Page) {
  await page.goto('#/lessons/fixture-lesson');
  await expect(page.locator('cg-board piece')).not.toHaveCount(0);
}

const owlMessage = (page: Page) => page.getByTestId('owl-message');
const owl = (page: Page) => page.getByTestId('owl');
const next = (page: Page) => page.getByRole('button', { name: /^(Nästa|Klar)$/ });
const pieces = (page: Page) => page.locator('cg-board piece');

async function expectNoAxeViolations(page: Page) {
  const { violations } = await new AxeBuilder({ page }).analyze();
  expect(violations, JSON.stringify(violations, null, 2)).toEqual([]);
}

/** Tap the piece, then where it goes. Black plays from the top of the board, so it is the same squares from its side. */
async function play(page: Page, from: string, to: string, flipped = false) {
  await tap(page, from, flipped);
  await tap(page, to, flipped);
}

test.describe('the fixture lesson', () => {
  test('a right move is said to be right, and Nästa goes on', async ({ page }) => {
    await openLesson(page);
    await expect(page.getByTestId('owl-line')).toHaveText('Flytta en bonde.');
    await expect(page.getByRole('img', { name: 'Uppgift 1 av 5' })).toBeVisible();
    await expect(next(page)).toBeHidden();

    await play(page, 'e2', 'e4');
    await expect(owlMessage(page)).toHaveText('Bra gjort!');
    await expect(owl(page)).toHaveAttribute('data-mood', 'glad');
    await expect(next(page)).toBeVisible();
    await expect(next(page)).toBeFocused();
    // The board is locked: the same pawn cannot move again.
    await play(page, 'e4', 'e5');
    await expect(pieces(page)).toHaveCount(32);
    await expectNoAxeViolations(page);

    await next(page).click();
    await expect(page.getByTestId('owl-line')).toHaveText('Ta pjäsen.');
    await expect(page.getByRole('img', { name: 'Uppgift 2 av 5' })).toBeVisible();
    await expect(pieces(page)).toHaveCount(4);
  });

  test('another move puts the piece back and says try again, never wrong, as many times as you like', async ({
    page,
  }) => {
    await openLesson(page);
    for (const [from, to] of [
      ['a2', 'a3'],
      ['b2', 'b3'],
      ['g1', 'f3'],
    ]) {
      await play(page, from!, to!);
      await expect(owlMessage(page)).toHaveText('Försök igen! Flytta en bonde.');
      await expect(page.locator('body')).not.toContainText(/fel|wrong/i);
      await expect(next(page)).toBeHidden();
      // The piece is back on its own square, and can be moved again.
      await expect(page.locator('cg-board piece.pawn.white')).toHaveCount(8);
      await expect(page.locator('cg-board piece.knight.white')).toHaveCount(2);
      await expect(page.locator('cg-board square.last-move')).toHaveCount(0);
    }
    await expectNoAxeViolations(page);
    await play(page, 'd2', 'd4');
    await expect(owlMessage(page)).toHaveText('Bra gjort!');
    await expect(page.locator('body')).not.toContainText(/försök igen/i);
  });

  test('Tips gives three tiers, the last one a move that the lesson accepts', async ({ page }) => {
    await openLesson(page);
    const tips = page.getByRole('button', { name: /tips/i });
    await tips.click();
    await expect(owlMessage(page)).not.toBeEmpty();
    await expect(owl(page)).toHaveAttribute('data-mood', 'tanker');
    await tips.click();
    await tips.click();
    await expect(owlMessage(page)).toContainText('Flytta bonden från e2 till e4.');
    // An arrow is drawn (a straight up arrow has no width, which is why it is counted and not looked at).
    await expect(page.locator('svg.cg-shapes line')).not.toHaveCount(0);
    await play(page, 'e2', 'e4');
    await expect(owlMessage(page)).toHaveText('Bra gjort!');
  });

  test('all five solved at the first try ends in "Bra jobbat!", in English too', async ({
    page,
  }) => {
    await openLesson(page);
    await play(page, 'e2', 'e4');
    await next(page).click();
    await play(page, 'b2', 'd4');
    await next(page).click();
    // Black to move: the board is turned round.
    await play(page, 'd4', 'b5', true);
    await next(page).click();
    await play(page, 'a1', 'a8');
    await next(page).click();
    await play(page, 'g1', 'g6');
    await expect(next(page)).toHaveText('Klar');
    await next(page).click();

    await expect(page.getByRole('heading', { name: 'Bra jobbat!' })).toBeVisible();
    await expect(page.getByText('Du klarade 5 av 5 på första försöket.')).toBeVisible();
    await expect(owl(page)).toHaveAttribute('data-mood', 'hurra');
    await expectNoAxeViolations(page);
    await page.getByRole('button', { name: 'Klart' }).click();
    await expect(page).toHaveURL(/#\/lessons$/);
  });

  test('a lesson with a second try or two is not completed, and can be done again', async ({
    page,
  }) => {
    await openLesson(page);
    await play(page, 'a2', 'a3');
    await expect(owlMessage(page)).toContainText('Försök igen!');
    await play(page, 'e2', 'e4');
    await next(page).click();
    await play(page, 'b2', 'c3');
    await expect(owlMessage(page)).toContainText('Försök igen!');
    await play(page, 'b2', 'd4');
    await next(page).click();
    await play(page, 'd4', 'b5', true);
    await next(page).click();
    await play(page, 'a1', 'a8');
    await next(page).click();
    await play(page, 'g1', 'g6');
    await next(page).click();

    await expect(page.getByRole('heading', { name: 'Nästan där!' })).toBeVisible();
    await expect(page.locator('body')).not.toContainText(/fel|wrong|misslyck|fail/i);
    await expectNoAxeViolations(page);
    await page.getByRole('button', { name: 'Försök igen' }).click();
    await expect(page.getByTestId('owl-line')).toHaveText('Flytta en bonde.');
    await expect(page.getByRole('img', { name: 'Uppgift 1 av 5' })).toBeVisible();
  });

  test('every control is at least 48 px, and the page does not scroll', async ({ page }) => {
    await openLesson(page);
    await play(page, 'e2', 'e4');
    for (const control of [
      page.getByRole('button', { name: 'Tillbaka' }),
      page.getByRole('button', { name: /tips/i }),
      next(page),
    ]) {
      const box = (await control.boundingBox())!;
      expect(box.height).toBeGreaterThanOrEqual(48);
      expect(box.width).toBeGreaterThanOrEqual(48);
    }
    const scrolls = await page.evaluate(
      () =>
        document.documentElement.scrollHeight > innerHeight + 1 ||
        document.documentElement.scrollWidth > innerWidth + 1,
    );
    expect(scrolls).toBe(false);
  });

  test('can be used from the keyboard except for the moves on the board', async ({
    page,
    browserName,
  }) => {
    test.skip(browserName === 'webkit', 'Safari does not Tab to buttons unless it is set to');
    await openLesson(page);
    await page.keyboard.press('Tab');
    await expect(page.getByRole('button', { name: 'Tillbaka' })).toBeFocused();
    await page.keyboard.press('Tab');
    await expect(page.getByRole('button', { name: /tips/i })).toBeFocused();
    await page.keyboard.press('Enter');
    await expect(owlMessage(page)).not.toBeEmpty();
  });

  test('a lesson that does not exist says so', async ({ page }) => {
    await page.goto('#/lessons/nope');
    await expect(page.getByRole('heading', { name: 'Den lektionen finns inte' })).toBeVisible();
  });
});

for (const [name, viewport] of [
  ['a phone', { width: 360, height: 640 }],
  ['a phone on its side', { width: 740, height: 360 }],
  ['a laptop', { width: 1024, height: 768 }],
] as const) {
  test.describe(name, () => {
    test.use({ viewport });

    test('everything fits on the screen, with the longest message up', async ({ page }) => {
      await openLesson(page);
      const tips = page.getByRole('button', { name: /tips/i });
      await tips.click();
      await tips.click();
      await tips.click();
      await expect(owlMessage(page)).toContainText('Flytta bonden från e2 till e4.');
      for (const box of [
        await page.locator('cg-board').boundingBox(),
        await page.getByRole('complementary').boundingBox(),
        await tips.boundingBox(),
        await page.getByRole('button', { name: 'Tillbaka' }).boundingBox(),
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
      await expectNoAxeViolations(page);
    });
  });
}
