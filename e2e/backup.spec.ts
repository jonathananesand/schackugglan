import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { readFile } from 'node:fs/promises';
import { tap } from './helpers';

// The backup (T42), on #/settings: "Spara en kopia" downloads one JSON file, "Välj en kopia" reads
// one, shows what is in it, asks for a 3 second hold and a yes, and replaces everything. Uses the
// first lesson of Stage 1, "Ta en pjäs", which gives 3 stars and 2 stickers at the first try.

const HOLD_MS = 3000;
const save = (page: Page) => page.getByRole('button', { name: 'Spara en kopia' });
const choose = (page: Page) => page.getByRole('button', { name: 'Välj en kopia' });
const fileInput = (page: Page) => page.getByLabel('Fil med en kopia');
const replaceHold = (page: Page) => page.getByRole('button', { name: /^Ersätt allt med kopian/ });
const resetHold = (page: Page) => page.getByRole('button', { name: /^Börja om med stjärnorna/ });
const stars = (page: Page) => page.getByRole('img', { name: /stjärnor/ });
const earnedPlaces = (page: Page) => page.locator('li[data-earned="true"]');
const next = (page: Page) => page.getByRole('button', { name: /^(Nästa|Klar)$/ });

async function expectNoAxeViolations(page: Page) {
  const { violations } = await new AxeBuilder({ page }).analyze();
  expect(violations, JSON.stringify(violations, null, 2)).toEqual([]);
}

async function makePlayer(page: Page, name: string, animal: string) {
  await page.goto('#/');
  await page.getByRole('link', { name: 'Vem spelar?' }).click();
  await page.getByLabel('Vad heter du?').fill(name);
  await page.getByRole('radio', { name: animal, exact: true }).click();
  await page.getByRole('button', { name: 'Klart' }).click();
  await expect(page).toHaveURL(/#\/$/);
}

async function finishFirstLesson(page: Page) {
  const play = async (from: string, to: string) => {
    await tap(page, from);
    await tap(page, to);
  };
  await page.goto('#/lessons/stage1-01');
  await expect(page.locator('cg-board piece')).not.toHaveCount(0);
  await play('d4', 'f5');
  await next(page).click();
  await play('c1', 'g5');
  await next(page).click();
  await play('d1', 'd6');
  await next(page).click();
  await play('d4', 'a7');
  await next(page).click();
  await play('a3', 'f3');
  await next(page).click();
  await expect(page.getByRole('heading', { name: 'Bra jobbat!' })).toBeVisible();
}

/** Holds the mouse button down on a button for as long as the hold takes, and a little more. */
async function holdWithMouse(page: Page, button: ReturnType<typeof save>) {
  await button.hover();
  await page.mouse.down();
  await page.waitForTimeout(HOLD_MS + 300);
  await page.mouse.up();
}

async function expectStarsAndStickers(page: Page) {
  await page.goto('#/lessons');
  await expect(stars(page)).toHaveAccessibleName('3 av 3 stjärnor');
  await page.goto('#/stickers');
  await expect(earnedPlaces(page)).toHaveCount(2);
}

test('saves a copy, starts over, and gets the stars and stickers back from the file', async ({
  page,
}, testInfo) => {
  // Three holds of three seconds, a lesson and two reloads: slow on a loaded machine.
  test.slow();
  await makePlayer(page, 'Astrid', 'katt');
  await finishFirstLesson(page);
  await page.goto('#/settings');
  await expect(page.getByRole('heading', { name: 'Säkerhetskopia', level: 2 })).toBeVisible();
  await expect(page.getByText(/Ingenting skickas någonstans/)).toBeVisible();
  await expectNoAxeViolations(page);

  // Nothing leaves the device: no request goes anywhere but this site while the backup is used.
  const origin = new URL(page.url()).origin;
  const elsewhere: string[] = [];
  page.on('request', (request) => {
    const url = request.url();
    if (!url.startsWith(origin) && !url.startsWith('blob:') && !url.startsWith('data:')) {
      elsewhere.push(url);
    }
  });

  // Save: one JSON file, named after the day.
  const downloading = page.waitForEvent('download');
  await save(page).click();
  const download = await downloading;
  expect(download.suggestedFilename()).toMatch(/^schackugglan-backup-\d{4}-\d{2}-\d{2}\.json$/);
  await expect(page.getByRole('status')).toContainText(
    'Klart! Kopian sparades som schackugglan-backup-',
  );
  const path = testInfo.outputPath('kopia.json');
  await download.saveAs(path);
  const file = JSON.parse(await readFile(path, 'utf8'));
  expect(file).toMatchObject({
    app: 'schackugglan',
    format: 1,
    dbVersion: 3,
    profiles: [{ name: 'Astrid', animal: 'katt' }],
    progress: [{ lessonId: 'stage1-01', stars: 3 }],
    games: [],
  });
  expect(file.stickers).toHaveLength(2);

  // Start over with the stars: they are gone.
  await holdWithMouse(page, resetHold(page));
  await page.getByRole('dialog').getByRole('button', { name: 'Börja om' }).click();
  await expect(page.getByText(/Klart! Astrid har inga stjärnor/)).toBeVisible();
  await page.goto('#/lessons');
  await expect(stars(page)).toHaveCount(0);
  await page.goto('#/stickers');
  await expect(earnedPlaces(page)).toHaveCount(0);

  // Get them back: first what is in the file, and nothing has changed yet.
  await page.goto('#/settings');
  await fileInput(page).setInputFiles(path);
  await expect(
    page.getByText('I filen finns 1 spelare, 1 lektion, 2 klistermärken.'),
  ).toBeVisible();
  await expect(page.getByText('Spelare: Astrid.')).toBeVisible();
  await expectNoAxeViolations(page);
  // A quick tap does nothing.
  await replaceHold(page).click();
  await page.waitForTimeout(500);
  await expect(page.getByRole('dialog')).toHaveCount(0);

  // The hold asks, and "Behåll" changes nothing.
  await holdWithMouse(page, replaceHold(page));
  const dialog = page.getByRole('dialog', { name: 'Ersätta allt med kopian?' });
  await expect(dialog).toBeVisible();
  await expect(dialog).toContainText('1 spelare, 1 lektion, 2 klistermärken');
  await expectNoAxeViolations(page);
  await dialog.getByRole('button', { name: 'Behåll' }).click();
  await expect(dialog).toHaveCount(0);
  await expect(page.getByText(/Klart! Kopian är tillbaka/)).toHaveCount(0);

  // Hold again and say yes.
  await holdWithMouse(page, replaceHold(page));
  await dialog.getByRole('button', { name: 'Ersätt allt' }).click();
  await expect(dialog).toHaveCount(0);
  await expect(
    page.getByText('Klart! Kopian är tillbaka: 1 spelare, 1 lektion, 2 klistermärken.'),
  ).toBeVisible();
  await expectNoAxeViolations(page);

  // Back without a page reload, and after one.
  await expectStarsAndStickers(page);
  await page.reload();
  await expectStarsAndStickers(page);
  expect(elsewhere).toEqual([]);
});

test('a broken, hostile or newer file gets a friendly answer and changes nothing', async ({
  page,
}) => {
  await makePlayer(page, 'Astrid', 'katt');
  await finishFirstLesson(page);
  await page.goto('#/settings');

  const files: [string, string, RegExp][] = [
    ['text', 'det här är inte en kopia', /Det här är inte en kopia från Schackugglan/],
    ['empty', '', /Filen är tom/],
    ['half a file', '{"app":"schackugglan","format":1,"profiles":[', /Det här är inte en kopia/],
    ['poisoned', '{"__proto__":{"polluted":true}}', /skadad eller ofullständig/],
    [
      'newer',
      JSON.stringify({ app: 'schackugglan', format: 1, dbVersion: 99, profiles: [] }),
      /nyare version av Schackugglan/,
    ],
    [
      'wrong types',
      JSON.stringify({
        app: 'schackugglan',
        format: 1,
        dbVersion: 3,
        profiles: [{ id: 1.5, name: 'x', animal: 'katt', createdAt: 1 }],
        progress: [],
        stickers: [],
        settings: [],
        games: [],
      }),
      /skadad eller ofullständig/,
    ],
    ['too big', ' '.repeat(2 * 1024 * 1024), /för stor/],
  ];
  for (const [name, text, message] of files) {
    await fileInput(page).setInputFiles({
      name: `${name}.json`,
      mimeType: 'application/json',
      buffer: Buffer.from(text),
    });
    const alert = page.getByRole('alert');
    await expect(alert, name).toContainText(message);
    await expect(alert, name).toContainText('Ingenting har ändrats');
    await expect(replaceHold(page), name).toHaveCount(0);
  }
  await expectNoAxeViolations(page);

  // Astrid still has all of it.
  await expectStarsAndStickers(page);
});

test('a second tab reloads after a restore, and the tab that restored does not', async ({
  page,
}) => {
  test.slow();
  await makePlayer(page, 'Astrid', 'katt');
  const other = await page.context().newPage();
  await other.goto('#/lessons');
  await expect(other.getByRole('heading', { level: 1 })).toBeVisible();

  // Neither page is reloaded unless the marker disappears.
  const mark = (p: Page) => p.evaluate(() => ((window as unknown as { tab: string }).tab = 'old'));
  // A reload that lands in the middle of the check destroys the page's context and makes the
  // evaluate throw: that is the page reloading, so it counts as the marker being gone.
  const marked = (p: Page) =>
    p
      .evaluate(() => (window as unknown as { tab?: string }).tab === 'old')
      .catch((error: unknown) => {
        if (String(error).includes('Execution context was destroyed')) return false;
        throw error;
      });
  await mark(other);

  // A file with another child under the id Astrid has here.
  const body = JSON.stringify({
    app: 'schackugglan',
    format: 1,
    dbVersion: 3,
    profiles: [{ id: 1, name: 'Olle', animal: 'groda', createdAt: 1 }],
    progress: [{ profileId: 1, lessonId: 'stage1-01', stars: 2, completedAt: 2 }],
    stickers: [],
    settings: [],
    games: [],
  });
  await page.goto('#/settings');
  await mark(page);
  await fileInput(page).setInputFiles({
    name: 'olle.json',
    mimeType: 'application/json',
    buffer: Buffer.from(body),
  });
  await holdWithMouse(page, replaceHold(page));
  await page.getByRole('dialog').getByRole('button', { name: 'Ersätt allt' }).click();
  await expect(page.getByText(/^Klart! Kopian är tillbaka/)).toBeVisible();

  // The other page reloads itself (its marker is gone); the one that restored keeps its page.
  await expect.poll(() => marked(other)).toBe(false);
  expect(await marked(page)).toBe(true);
  // The reloaded page starts from the restored data: nobody is playing, Olle is in the list.
  await other.goto('#/profiles');
  await expect(other.getByRole('button', { name: 'Olle, groda' })).toBeVisible();
  await expect(other.getByText('Astrid')).toHaveCount(0);
});

for (const [name, viewport] of [
  ['a phone', { width: 360, height: 640 }],
  ['a laptop', { width: 1024, height: 768 }],
] as const) {
  test.describe(name, () => {
    test.use({ viewport });

    test('the backup fits the width, with big targets, also with the file and the question open', async ({
      page,
    }) => {
      // A new device: nobody has played here.
      await page.goto('#/settings');
      const fits = async () =>
        expect(
          await page.evaluate(() => document.documentElement.scrollWidth),
          'no sideways scrolling',
        ).toBeLessThanOrEqual(viewport.width);
      const bigAndInside = async (control: ReturnType<typeof save>) => {
        const box = (await control.boundingBox())!;
        expect(box.height).toBeGreaterThanOrEqual(48);
        expect(box.width).toBeGreaterThanOrEqual(48);
        expect(box.x).toBeGreaterThanOrEqual(0);
        expect(box.x + box.width).toBeLessThanOrEqual(viewport.width);
      };

      // Nothing to save yet: a plain answer, not a file.
      await save(page).click();
      await expect(page.getByRole('status')).toHaveText('Det finns inga spelare att spara än.');
      await fits();
      for (const control of [save(page), choose(page)]) await bigAndInside(control);

      // A small file with one player, read in.
      const body = JSON.stringify({
        app: 'schackugglan',
        format: 1,
        dbVersion: 3,
        profiles: [{ id: 1, name: 'Astrid', animal: 'katt', createdAt: 1 }],
        progress: [],
        stickers: [],
        settings: [],
        games: [],
      });
      await fileInput(page).setInputFiles({
        name: 'liten.json',
        mimeType: 'application/json',
        buffer: Buffer.from(body),
      });
      await expect(page.getByText(/^I filen finns 1 spelare, 0 lektioner/)).toBeVisible();
      await fits();
      for (const control of [
        replaceHold(page),
        page.getByRole('button', { name: 'Välj en annan fil' }),
      ]) {
        await bigAndInside(control);
      }
      await holdWithMouse(page, replaceHold(page));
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
