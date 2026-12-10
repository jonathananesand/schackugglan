import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { tap } from './helpers';

// The settings screen (#/settings): the language, and "Börja om med stjärnorna", which clears the
// stars and stickers of the playing profile after a 3 second hold and a question. Uses the first
// lesson of Stage 1, "Ta en pjäs", which gives 3 stars and 2 stickers at the first try.

const chip = (page: Page, name: string | RegExp) => page.getByRole('link', { name });
const next = (page: Page) => page.getByRole('button', { name: /^(Nästa|Klar)$/ });
const holdButton = (page: Page) => page.getByRole('button', { name: /^Börja om med stjärnorna/ });
const stars = (page: Page) => page.getByRole('img', { name: /stjärnor/ });
const earnedPlaces = (page: Page) => page.locator('li[data-earned="true"]');
const HOLD_MS = 3000;

async function expectNoAxeViolations(page: Page) {
  const { violations } = await new AxeBuilder({ page }).analyze();
  expect(violations, JSON.stringify(violations, null, 2)).toEqual([]);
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

async function play(page: Page, from: string, to: string) {
  await tap(page, from);
  await tap(page, to);
}

/** All five exercises of "Ta en pjäs" at the first try, then "Klar" back to the path. */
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

/** Holds the mouse button down on a button for as long as the hold takes, and a little more. */
async function holdWithMouse(page: Page, button: ReturnType<typeof holdButton>) {
  await button.hover();
  await page.mouse.down();
  await page.waitForTimeout(HOLD_MS + 300);
  await page.mouse.up();
}

async function switchTo(page: Page, name: string) {
  await page.goto('#/');
  await page.getByRole('link', { name: /byt spelare/ }).click();
  await page.getByRole('button', { name }).click();
  await expect(page).toHaveURL(/#\/$/);
}

test('a quick tap does nothing, a hold and a yes starts this player over, and the other player keeps theirs', async ({
  page,
}) => {
  await makePlayer(page, 'Astrid', 'katt', true);
  await finishFirstLesson(page);
  await makePlayer(page, 'Olle', 'groda', false);
  await finishFirstLesson(page);

  // From the start screen to the settings.
  await page.goto('#/');
  await page.getByRole('link', { name: /Inställningar/ }).click();
  await expect(page).toHaveURL(/#\/settings$/);
  await expect(page.getByRole('heading', { name: 'Inställningar', level: 1 })).toBeVisible();
  await expect(page.getByText('Olle får börja om från början.')).toBeVisible();
  await expect(page.getByRole('button', { name: /Språk/ })).toBeVisible();
  // The backup has its own section (backup.spec.ts).
  await expect(page.getByRole('heading', { name: 'Säkerhetskopia', level: 2 })).toBeVisible();
  await expectNoAxeViolations(page);

  // Olle has the star and the stickers to begin with.
  await page.goto('#/lessons');
  await expect(stars(page)).toHaveAccessibleName('3 av 3 stjärnor');
  await page.goto('#/stickers');
  await expect(earnedPlaces(page)).toHaveCount(2);

  // A quick tap, even a few, does nothing.
  await page.goto('#/settings');
  const hold = holdButton(page);
  await expect(hold).toContainText('Håll in i 3 sekunder');
  await hold.click();
  await hold.click({ delay: 400 });
  await page.waitForTimeout(500);
  await expect(page.getByRole('dialog')).toHaveCount(0);

  // A hold too short does nothing either.
  await hold.hover();
  await page.mouse.down();
  await page.waitForTimeout(1000);
  await page.mouse.up();
  await page.waitForTimeout(HOLD_MS);
  await expect(page.getByRole('dialog')).toHaveCount(0);

  // The full hold asks, and "Behåll" changes nothing.
  await holdWithMouse(page, hold);
  const dialog = page.getByRole('dialog', { name: 'Börja om med stjärnorna?' });
  await expect(dialog).toBeVisible();
  await expect(dialog).toContainText('Alla stjärnor och klistermärken för Olle tas bort');
  await expectNoAxeViolations(page);
  await dialog.getByRole('button', { name: 'Behåll' }).click();
  await expect(dialog).toHaveCount(0);
  await expect(page.getByText(/Klart!/)).toHaveCount(0);
  await page.goto('#/stickers');
  await expect(earnedPlaces(page)).toHaveCount(2);

  // Hold again and say yes.
  await page.goto('#/settings');
  await holdWithMouse(page, hold);
  await dialog.getByRole('button', { name: 'Börja om' }).click();
  await expect(dialog).toHaveCount(0);
  await expect(
    page.getByText('Klart! Olle har inga stjärnor eller klistermärken nu.'),
  ).toBeVisible();
  await expectNoAxeViolations(page);

  // Gone without a reload: the screens read the same stores, and then again after one.
  for (const reload of [false, true]) {
    await page.getByRole('button', { name: 'Tillbaka' }).click();
    await page.getByRole('link', { name: /Lektioner/ }).click();
    if (reload) await page.reload();
    await expect(page.getByRole('link', { name: /^Ta en pjäs/ })).toBeVisible();
    await expect(stars(page)).toHaveCount(0);
    await page.getByRole('button', { name: 'Tillbaka' }).click();
    await page.getByRole('link', { name: /Klistermärken/ }).click();
    await expect(page.getByText(/Du har inga klistermärken än/)).toBeVisible();
    await expect(earnedPlaces(page)).toHaveCount(0);
    await page.goto('#/settings');
  }

  // Astrid has everything she had, and Olle is still a player.
  await switchTo(page, 'Astrid, katt');
  await page.getByRole('link', { name: /Lektioner/ }).click();
  await expect(stars(page)).toHaveAccessibleName('3 av 3 stjärnor');
  await page.goto('#/stickers');
  await expect(earnedPlaces(page)).toHaveCount(2);
  await switchTo(page, 'Olle, groda');

  // Olle can earn them again.
  await finishFirstLesson(page);
  await expect(page.getByRole('status').getByText('Första lektionen')).toBeVisible();
});

test('it can be done from the keyboard, and Escape or "Behåll" leaves everything alone', async ({
  page,
  browserName,
}) => {
  await makePlayer(page, 'Astrid', 'katt', true);
  await finishFirstLesson(page);
  await page.goto('#/settings');

  // Space held down is the hold; letting go early is a tap.
  const hold = holdButton(page);
  await hold.focus();
  await page.keyboard.down('Space');
  await page.waitForTimeout(800);
  await page.keyboard.up('Space');
  await page.waitForTimeout(HOLD_MS);
  await expect(page.getByRole('dialog')).toHaveCount(0);
  // A plain Enter or click does nothing too (this is what a screen reader sends, by design).
  await page.keyboard.press('Enter');
  await page.waitForTimeout(500);
  await expect(page.getByRole('dialog')).toHaveCount(0);

  await page.keyboard.down('Enter');
  const dialog = page.getByRole('dialog', { name: 'Börja om med stjärnorna?' });
  await expect(dialog).toBeVisible({ timeout: HOLD_MS + 2000 });
  await page.keyboard.up('Enter');
  await page.keyboard.press('Escape');
  await expect(dialog).toHaveCount(0);
  await expect(hold).toBeFocused();
  await expect(page.getByText(/Klart!/)).toHaveCount(0);

  // Yes, with the keyboard.
  await page.keyboard.down('Space');
  await expect(dialog).toBeVisible({ timeout: HOLD_MS + 2000 });
  await page.keyboard.up('Space');
  // The question opens on "Behåll", the safe answer; Tab goes on to "Börja om".
  await expect(dialog.getByRole('button', { name: 'Behåll' })).toBeFocused();
  // Safari leaves buttons out of Tab unless Option is held.
  await page.keyboard.press(
    browserName === 'webkit' && process.platform === 'darwin' ? 'Alt+Tab' : 'Tab',
  );
  await expect(dialog.getByRole('button', { name: 'Börja om' })).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(dialog).toHaveCount(0);
  await expect(page.getByText('Klart! Astrid har inga stjärnor')).toBeVisible();
  await expect(hold).toBeFocused();
  await page.goto('#/stickers');
  await expect(earnedPlaces(page)).toHaveCount(0);
});

test('with nobody chosen it says so and has no reset, but the language still works', async ({
  page,
}) => {
  await page.goto('#/settings');
  await expect(page.getByRole('heading', { name: 'Inställningar', level: 1 })).toBeVisible();
  await expect(
    page.getByText('Välj vem som spelar, så kan du börja om med stjärnorna.'),
  ).toBeVisible();
  await expect(page.getByRole('link', { name: 'Välj spelare' })).toHaveAttribute(
    'href',
    /#\/profiles$/,
  );
  await expect(holdButton(page)).toHaveCount(0);
  await expectNoAxeViolations(page);

  await page.getByRole('button', { name: 'Språk: Svenska' }).click();
  await expectNoAxeViolations(page);
  await page.getByRole('menuitemradio', { name: 'English' }).click();
  await expect(page.getByRole('heading', { name: 'Settings', level: 1 })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Language', level: 2 })).toBeVisible();
});

for (const [name, viewport] of [
  ['a phone', { width: 360, height: 640 }],
  ['a laptop', { width: 1024, height: 768 }],
] as const) {
  test.describe(name, () => {
    test.use({ viewport });

    test('the screen fits the width, with big targets, also with the question open', async ({
      page,
    }) => {
      await makePlayer(page, 'Astrid', 'katt', true);
      await page.goto('#/settings');
      await expect(holdButton(page)).toBeVisible();
      const fits = async () =>
        expect(
          await page.evaluate(() => document.documentElement.scrollWidth),
          'no sideways scrolling',
        ).toBeLessThanOrEqual(viewport.width);
      await fits();
      for (const control of [
        page.getByRole('button', { name: 'Tillbaka' }),
        page.getByRole('button', { name: /Språk/ }),
        holdButton(page),
      ]) {
        const box = (await control.boundingBox())!;
        expect(box.height).toBeGreaterThanOrEqual(48);
        expect(box.width).toBeGreaterThanOrEqual(48);
        expect(box.x).toBeGreaterThanOrEqual(0);
        expect(box.x + box.width).toBeLessThanOrEqual(viewport.width);
      }

      // The language menu opens inside the screen.
      await page.getByRole('button', { name: /Språk/ }).click();
      const menu = (await page.getByRole('menu').boundingBox())!;
      expect(menu.x).toBeGreaterThanOrEqual(0);
      expect(menu.x + menu.width).toBeLessThanOrEqual(viewport.width);
      await page.keyboard.press('Escape');

      await holdWithMouse(page, holdButton(page));
      const dialog = page.getByRole('dialog');
      await expect(dialog).toBeVisible();
      for (const button of await dialog.getByRole('button').all()) {
        const box = (await button.boundingBox())!;
        expect(box.height).toBeGreaterThanOrEqual(48);
        expect(box.x).toBeGreaterThanOrEqual(0);
        expect(box.x + box.width).toBeLessThanOrEqual(viewport.width);
      }
      await fits();
    });
  });
}
