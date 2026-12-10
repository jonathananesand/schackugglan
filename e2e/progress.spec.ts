import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { tap } from './helpers';

// The lesson path (#/lessons): finish a lesson, see the star, reload and it is still there, and
// another profile starts with none. Uses the first lesson of Stage 1, "Ta en pjäs".

const chip = (page: Page, name: string | RegExp) => page.getByRole('link', { name });
const next = (page: Page) => page.getByRole('button', { name: /^(Nästa|Klar)$/ });

async function expectNoAxeViolations(page: Page) {
  const { violations } = await new AxeBuilder({ page }).analyze();
  expect(violations, JSON.stringify(violations, null, 2)).toEqual([]);
}

async function play(page: Page, from: string, to: string, flipped = false) {
  await tap(page, from, flipped);
  await tap(page, to, flipped);
}

/** Makes a player from the start screen (the first one, or one more from the picker). */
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

/** All five exercises of "Ta en pjäs" at the first try. */
async function finishFirstLesson(page: Page) {
  await expect(page.locator('cg-board piece')).not.toHaveCount(0);
  await play(page, 'd4', 'f5'); // the knight takes the pawn
  await next(page).click();
  await play(page, 'c1', 'g5'); // the bishop takes the knight
  await next(page).click();
  await play(page, 'd1', 'd6'); // the rook takes the bishop
  await next(page).click();
  await play(page, 'd4', 'a7'); // the queen takes a pawn (the bishop on h4 would do too)
  await next(page).click();
  await play(page, 'a3', 'f3'); // the rook takes the bishop (the knight could take the pawn)
  await next(page).click();
  await expect(page.getByRole('heading', { name: 'Bra jobbat!' })).toBeVisible();
}

const lessonLink = (page: Page) => page.getByRole('link', { name: /^Ta en pjäs/ });
const stars = (page: Page) => page.getByRole('img', { name: /stjärnor/ });

test('finishing a lesson gives a star on the path, it stays after a reload, and the next player has none', async ({
  page,
}) => {
  await makePlayer(page, 'Astrid', 'katt', true);

  // From the start screen to the path.
  await page.getByRole('link', { name: /Lektioner/ }).click();
  await expect(page).toHaveURL(/#\/lessons$/);
  await expect(page.getByRole('heading', { name: 'Lektioner', level: 1 })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Hotade och skyddade pjäser' })).toBeVisible();
  await expect(lessonLink(page)).toBeVisible();
  await expect(stars(page)).toHaveCount(0);
  await expectNoAxeViolations(page);

  // A lesson, finished at the first try: "Klart" leads back to the path, now with three stars.
  await lessonLink(page).click();
  await expect(page).toHaveURL(/#\/lessons\/stage1-01$/);
  await finishFirstLesson(page);
  await page.getByRole('button', { name: 'Klart' }).click();
  await expect(page).toHaveURL(/#\/lessons$/);
  await expect(stars(page)).toHaveAccessibleName('3 av 3 stjärnor');
  await expectNoAxeViolations(page);

  // Still there after a reload.
  await page.reload();
  await expect(stars(page)).toHaveAccessibleName('3 av 3 stjärnor');

  // A second player starts with none, and Astrid's stars are not shown to them.
  await makePlayer(page, 'Olle', 'groda', false);
  await page.getByRole('link', { name: /Lektioner/ }).click();
  await expect(lessonLink(page)).toBeVisible();
  await expect(stars(page)).toHaveCount(0);
  await expect(page.locator('body')).not.toContainText('Astrid');

  // Back to the first player: the star is where it was left.
  await page.goto('#/');
  await page.getByRole('link', { name: /byt spelare/ }).click();
  await page.getByRole('button', { name: 'Astrid, katt' }).click();
  await page.getByRole('link', { name: /Lektioner/ }).click();
  await expect(stars(page)).toHaveAccessibleName('3 av 3 stjärnor');
});

test('a lesson that is done again can be replayed from the path, and the star stays', async ({
  page,
}) => {
  await makePlayer(page, 'Astrid', 'katt', true);
  await page.goto('#/lessons/stage1-01');
  await finishFirstLesson(page);
  await page.getByRole('button', { name: 'Klart' }).click();
  await expect(stars(page)).toHaveAccessibleName('3 av 3 stjärnor');
  await lessonLink(page).click();
  await expect(page.getByTestId('owl-line')).toHaveText(
    'Ta bonden med springaren. Tryck på springaren, sedan på bonden.',
  );
});

test('the path works for someone who has not chosen a player, and says how stars are kept', async ({
  page,
}) => {
  await page.goto('#/lessons');
  await expect(lessonLink(page)).toBeVisible();
  await expect(page.getByText('Välj vem som spelar, så sparas dina stjärnor.')).toBeVisible();
  await expect(page.getByRole('link', { name: 'Välj spelare' })).toBeVisible();
});

for (const [name, viewport] of [
  ['a phone', { width: 360, height: 640 }],
  ['a laptop', { width: 1024, height: 768 }],
] as const) {
  test.describe(name, () => {
    test.use({ viewport });

    test('the path fits the width, with big targets', async ({ page }) => {
      await makePlayer(page, 'Astrid', 'katt', true);
      await page.goto('#/lessons');
      await expect(lessonLink(page)).toBeVisible();
      expect(
        await page.evaluate(() => document.documentElement.scrollWidth),
        'no sideways scrolling',
      ).toBeLessThanOrEqual(viewport.width);
      for (const control of [page.getByRole('button', { name: 'Tillbaka' }), lessonLink(page)]) {
        const box = (await control.boundingBox())!;
        expect(box.height).toBeGreaterThanOrEqual(48);
        expect(box.width).toBeGreaterThanOrEqual(48);
        expect(box.x + box.width).toBeLessThanOrEqual(viewport.width);
      }
    });
  });
}
