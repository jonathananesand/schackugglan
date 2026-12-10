import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { tap } from './helpers';

// The lesson path (#/lessons): finish a lesson, see the star, reload and it is still there, and
// another profile starts with none. Uses the fixture stage, which only the local build has.

test.skip(
  !!process.env.E2E_BASE_URL,
  'needs the fixture stage, which the deployed site does not have',
);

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

/** All five exercises of the fixture lesson at the first try. */
async function finishFixtureLesson(page: Page) {
  await expect(page.locator('cg-board piece')).not.toHaveCount(0);
  await play(page, 'e2', 'e4');
  await next(page).click();
  await play(page, 'b2', 'd4');
  await next(page).click();
  await play(page, 'd4', 'b5', true);
  await next(page).click();
  await play(page, 'a1', 'a8');
  await next(page).click();
  await play(page, 'g1', 'g6');
  await next(page).click();
  await expect(page.getByRole('heading', { name: 'Bra jobbat!' })).toBeVisible();
}

const lessonLink = (page: Page) => page.getByRole('link', { name: /Testlektion/ });
const stars = (page: Page) => page.getByRole('img', { name: /stjärnor/ });

test('finishing a lesson gives a star on the path, it stays after a reload, and the next player has none', async ({
  page,
}) => {
  await makePlayer(page, 'Astrid', 'katt', true);

  // From the start screen to the path.
  await page.getByRole('link', { name: /Lektioner/ }).click();
  await expect(page).toHaveURL(/#\/lessons$/);
  await expect(page.getByRole('heading', { name: 'Lektioner', level: 1 })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Teststeg' })).toBeVisible();
  await expect(lessonLink(page)).toBeVisible();
  await expect(stars(page)).toHaveCount(0);
  await expectNoAxeViolations(page);

  // A lesson, finished at the first try: "Klart" leads back to the path, now with three stars.
  await lessonLink(page).click();
  await expect(page).toHaveURL(/#\/lessons\/fixture-lesson$/);
  await finishFixtureLesson(page);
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
  await page.goto('#/lessons/fixture-lesson');
  await finishFixtureLesson(page);
  await page.getByRole('button', { name: 'Klart' }).click();
  await expect(stars(page)).toHaveAccessibleName('3 av 3 stjärnor');
  await lessonLink(page).click();
  await expect(page.getByTestId('owl-line')).toHaveText('Flytta en bonde.');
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
