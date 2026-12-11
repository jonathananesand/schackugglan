import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { bar, startGame } from './helpers';

// "Vem spelar?": two profiles are made, survive a reload and can be switched. No passwords.
// Each test starts with an empty browser, so nobody has made a profile yet.

const chip = (page: Page, name: string | RegExp) => page.getByRole('link', { name });

async function expectNoAxeViolations(page: Page) {
  const { violations } = await new AxeBuilder({ page }).analyze();
  expect(violations, JSON.stringify(violations, null, 2)).toEqual([]);
}

/** Fills in the form for a new player and sends it. Ends on the start page. */
async function makePlayer(page: Page, name: string, animal: string) {
  await page.getByLabel('Vad heter du?').fill(name);
  await page.getByRole('radio', { name: animal, exact: true }).click();
  await page.getByRole('button', { name: 'Klart' }).click();
  await expect(page).toHaveURL(/#\/$/);
}

test('two profiles are made, survive a reload and can be switched', async ({ page }) => {
  await page.goto('#/');

  // Nobody yet: the chip asks, and the first visit goes straight to making a profile.
  await chip(page, 'Vem spelar?').click();
  await expect(page).toHaveURL(/#\/profiles\/new$/);
  await expect(page.getByRole('heading', { name: 'Ny spelare', level: 1 })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Klart' })).toBeDisabled();
  await makePlayer(page, 'Astrid', 'katt');
  await expect(chip(page, 'Astrid, byt spelare')).toBeVisible();

  // The second child: from the picker, through "Ny spelare".
  await chip(page, 'Astrid, byt spelare').click();
  await expect(page).toHaveURL(/#\/profiles$/);
  await expect(page.getByRole('heading', { name: 'Vem spelar?', level: 1 })).toBeVisible();
  await page.getByRole('button', { name: 'Ny spelare' }).click();
  await expect(page).toHaveURL(/#\/profiles\/new$/);
  await makePlayer(page, 'Olle', 'groda');
  await expect(chip(page, 'Olle, byt spelare')).toBeVisible();

  // A reload keeps both profiles and whoever was playing.
  await page.reload();
  await expect(chip(page, 'Olle, byt spelare')).toBeVisible();
  await chip(page, 'Olle, byt spelare').click();
  await expect(page.getByRole('button', { name: 'Astrid, katt' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Olle, groda' })).toHaveAttribute(
    'aria-current',
    'true',
  );

  // Switch, and the choice survives a reload too.
  await page.getByRole('button', { name: 'Astrid, katt' }).click();
  await expect(page).toHaveURL(/#\/$/);
  await expect(chip(page, 'Astrid, byt spelare')).toBeVisible();
  await page.reload();
  await expect(chip(page, 'Astrid, byt spelare')).toBeVisible();
});

for (const [name, width, height] of [
  ['desktop', 1280, 800],
  ['phone', 390, 844],
  ['small phone', 360, 640],
] as const) {
  test(`the screens fit, have big tiles and pass axe (${name}, ${width}px)`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await page.goto('#/profiles/new');
    await expect(page.getByLabel('Vad heter du?')).toBeVisible();
    await expectNoAxeViolations(page);
    for (const radio of await page.getByRole('radio').all()) {
      const box = (await radio.boundingBox())!;
      expect(box.width).toBeGreaterThanOrEqual(48);
      expect(box.height).toBeGreaterThanOrEqual(48);
    }
    const done = (await page.getByRole('button', { name: 'Klart' }).boundingBox())!;
    expect(done.height).toBeGreaterThanOrEqual(48);
    expect(done.y + done.height, 'Klart is on the screen').toBeLessThanOrEqual(height);

    await makePlayer(page, 'Astrid', 'katt');
    await expectNoAxeViolations(page); // the start page with its chip

    await chip(page, 'Astrid, byt spelare').click();
    await expect(page.getByRole('heading', { name: 'Vem spelar?', level: 1 })).toBeVisible();
    await expectNoAxeViolations(page);
    for (const tile of await page.getByRole('main').getByRole('button').all()) {
      const box = (await tile.boundingBox())!;
      expect(box.width).toBeGreaterThanOrEqual(48);
      expect(box.height).toBeGreaterThanOrEqual(48);
    }
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
      'no sideways scrolling',
    ).toBeLessThanOrEqual(width);
  });
}

test('every control can be reached with Tab and shows a focus ring', async ({
  page,
  browserName,
}) => {
  // Safari leaves plain buttons out of the Tab order unless the user turns that on, so Back and
  // Klart cannot be reached this way there. The Chromium run covers the page's own tab order.
  test.skip(browserName === 'webkit', 'Safari does not Tab to plain buttons by default');
  await page.goto('#/profiles/new');
  await page.getByLabel('Vad heter du?').fill('Astrid');
  await page.getByRole('button', { name: 'Tillbaka' }).focus();
  const reached: string[] = [];
  for (let i = 0; i < 2; i++) {
    await page.keyboard.press('Tab');
    const focused = await page.evaluate(() => {
      const el = document.activeElement as HTMLElement;
      return {
        label: el.getAttribute('aria-label') || el.id || el.textContent || '',
        outline: getComputedStyle(el).outlineStyle,
        width: getComputedStyle(el).outlineWidth,
      };
    });
    reached.push(focused.label);
    expect(focused.outline, `${focused.label} has a focus ring`).not.toBe('none');
    expect(parseFloat(focused.width)).toBeGreaterThan(0);
  }
  // Back, the name, the chosen animal (one Tab stop for the group), then Klart.
  expect(reached).toEqual(['profile-name', 'groda']);

  // The arrow keys move the animal, then Tab reaches Klart, which Enter presses.
  await page.keyboard.press('ArrowRight');
  await expect(page.getByRole('radio', { name: 'katt', exact: true })).toBeChecked();
  await page.keyboard.press('Tab');
  await expect(page.getByRole('button', { name: 'Klart' })).toBeFocused();
  expect(
    await page.evaluate(() => getComputedStyle(document.activeElement!).outlineStyle),
  ).not.toBe('none');
  await page.keyboard.press('Enter');
  await expect(page.getByRole('link', { name: 'Astrid, byt spelare' })).toBeVisible();
});

test('the animals do not animate when the child asks for less motion', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('#/profiles/new');
  const animations = await page.evaluate(
    () => document.getAnimations().filter((a) => a.playState === 'running').length,
  );
  expect(animations).toBe(0);
});

test('without storage the child is told, and can still play', async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(window, 'indexedDB', { value: undefined, configurable: true });
  });
  await page.goto('#/');
  await chip(page, 'Vem spelar?').click();
  await expect(page.getByRole('heading', { name: 'Här sparas ingenting' })).toBeVisible();
  await expect(page.getByText('men ingenting sparas')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Ny spelare' })).toHaveCount(0);
  await expectNoAxeViolations(page);
  await page.getByRole('button', { name: 'Spela ändå' }).click();
  await expect(page).toHaveURL(/#\/play\/new$/);
});

test('English', async ({ page }) => {
  await page.goto('#/settings');
  await page.getByRole('button', { name: 'Språk: Svenska' }).click();
  await page.getByRole('menuitemradio', { name: 'English' }).click();
  await page.goto('#/');
  await chip(page, 'Who is playing?').click();
  await page.getByLabel('What is your name?').fill('Astrid');
  await page.getByRole('radio', { name: 'cat', exact: true }).click();
  await page.getByRole('button', { name: 'Done' }).click();
  await expect(chip(page, 'Astrid, change player')).toBeVisible();
});

// Profile in the game, rename and delete.

/** A hold, as a finger or a mouse does it: down, wait, and the caller decides when to let go. */
async function holdFor(page: Page, name: string, ms: number) {
  const hold = page.getByRole('button', { name });
  await hold.hover();
  await page.mouse.down();
  await page.waitForTimeout(ms);
}

async function makeTwoPlayers(page: Page) {
  await page.goto('#/profiles/new');
  await makePlayer(page, 'Astrid', 'katt');
  await page.goto('#/profiles/new');
  await makePlayer(page, 'Olle', 'groda'); // the active one
}

test('the player bar shows the active profile, and says Du when nobody is active', async ({
  page,
}) => {
  await page.goto('#/play/new');
  await startGame(page, 'Mus');
  await expect(bar(page, 'Du')).toBeVisible();
  await expect(bar(page, 'Du').locator('img[data-animal]')).toHaveCount(0);

  await page.goto('#/profiles/new');
  await makePlayer(page, 'Astrid', 'katt');
  await page.goto('#/play/new');
  await startGame(page, 'Mus');
  await expect(bar(page, 'Astrid')).toBeVisible();
  await expect(bar(page, 'Astrid').locator('img[data-animal="katt"]')).toBeVisible();
  await expect(bar(page, 'Du')).toHaveCount(0);
  await expect(bar(page, 'Astrid').getByText('Din tur')).toBeVisible();
  await expectNoAxeViolations(page);

  // After a reload the game is gone, but the next one still knows who plays.
  await page.reload();
  await page.goto('#/play/new');
  await startGame(page, 'Mus');
  await expect(bar(page, 'Astrid')).toBeVisible();
});

test('two people on one screen: the active profile and Kompis', async ({ page }) => {
  await page.goto('#/profiles/new');
  await makePlayer(page, 'Astrid', 'katt');
  await page.goto('#/play/new');
  await startGame(page, 'En kompis');
  await expect(bar(page, 'Astrid')).toBeVisible();
  await expect(bar(page, 'Kompis')).toBeVisible();
  await expect(bar(page, 'Vit')).toHaveCount(0);
  await expect(page.locator('img[data-animal]')).toHaveCount(1);
});

test('two people on one screen with nobody active keep Vit and Svart', async ({ page }) => {
  await page.goto('#/play/new');
  await startGame(page, 'En kompis');
  await expect(bar(page, 'Vit')).toBeVisible();
  await expect(bar(page, 'Svart')).toBeVisible();
  await expect(page.locator('img[data-animal]')).toHaveCount(0);
});

test('a rename and a new animal are kept after a reload, and the other player is untouched', async ({
  page,
}) => {
  await makeTwoPlayers(page);
  await chip(page, 'Olle, byt spelare').click();
  await page.getByRole('button', { name: 'Ändra Astrid' }).click();
  await expect(page.getByRole('heading', { name: 'Ändra spelare', level: 1 })).toBeVisible();
  await expect(page.getByLabel('Vad heter du?')).toHaveValue('Astrid');
  await expect(page.getByRole('radio', { name: 'katt', exact: true })).toBeChecked();
  await page.getByLabel('Vad heter du?').fill('Astrid B');
  await page.getByRole('radio', { name: 'val', exact: true }).click();
  await page.getByRole('button', { name: 'Klart' }).click();
  await expect(page).toHaveURL(/#\/profiles$/);
  await expect(page.getByRole('button', { name: 'Astrid B, val' })).toBeVisible();

  await page.reload();
  await expect(page.getByRole('button', { name: 'Astrid B, val' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Olle, groda' })).toHaveAttribute(
    'aria-current',
    'true',
  );
});

test('removing a player takes a three second hold and a yes, and only that player goes', async ({
  page,
}) => {
  await makeTwoPlayers(page);
  await chip(page, 'Olle, byt spelare').click();
  await page.getByRole('button', { name: 'Ändra Olle' }).click();
  const hold = page.getByRole('button', { name: 'Ta bort Olle' });
  await expect(hold).toContainText('Håll in i 3 sekunder');

  // A tap, a click and a short hold open nothing.
  await hold.click();
  await holdFor(page, 'Ta bort Olle', 1500);
  await expect(hold).toContainText('Håll kvar');
  await page.mouse.up();
  await page.waitForTimeout(1800);
  await expect(page.getByRole('dialog')).toHaveCount(0);

  // The whole hold asks.
  await holdFor(page, 'Ta bort Olle', 3300);
  const dialog = page.getByRole('dialog', { name: 'Ta bort Olle?' });
  await expect(dialog).toBeVisible();
  await page.mouse.up();
  await expectNoAxeViolations(page);

  // "Behåll" changes nothing.
  await dialog.getByRole('button', { name: 'Behåll' }).click();
  await expect(dialog).toHaveCount(0);
  await expect(page).toHaveURL(/#\/profiles\/\d+\/edit$/);

  await holdFor(page, 'Ta bort Olle', 3300);
  await page.mouse.up();
  await page.getByRole('dialog').getByRole('button', { name: 'Ta bort' }).click();
  await expect(page).toHaveURL(/#\/profiles$/);
  await expect(page.getByRole('button', { name: 'Olle, groda' })).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Astrid, katt' })).toBeVisible();
  // Olle was playing: now nobody is.
  await expect(page.getByRole('button', { name: 'Astrid, katt' })).not.toHaveAttribute(
    'aria-current',
    'true',
  );

  await page.reload();
  await expect(page.getByRole('button', { name: 'Olle, groda' })).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Astrid, katt' })).toBeVisible();
  await page.goto('#/');
  await expect(chip(page, 'Vem spelar?')).toBeVisible();
});

test('the hold works from the keyboard: Space held for three seconds, let go early cancels', async ({
  page,
}) => {
  await page.goto('#/profiles/new');
  await makePlayer(page, 'Astrid', 'katt');
  await chip(page, 'Astrid, byt spelare').click();
  await page.getByRole('button', { name: 'Ändra Astrid' }).click();
  const hold = page.getByRole('button', { name: 'Ta bort Astrid' });
  await hold.focus();

  await page.keyboard.down('Enter');
  await page.waitForTimeout(1500);
  await page.keyboard.up('Enter');
  await page.waitForTimeout(2000);
  await expect(page.getByRole('dialog')).toHaveCount(0);

  await page.keyboard.press('Space'); // a press is not a hold
  await expect(page.getByRole('dialog')).toHaveCount(0);

  await page.keyboard.down('Space');
  await expect(page.getByRole('dialog', { name: 'Ta bort Astrid?' })).toBeVisible({
    timeout: 5000,
  });
  await page.keyboard.up('Space');
});

test('the hold has a progress cue that is not only colour, and does not animate for reduced motion', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('#/profiles/new');
  await makePlayer(page, 'Astrid', 'katt');
  await chip(page, 'Astrid, byt spelare').click();
  await page.getByRole('button', { name: 'Ändra Astrid' }).click();
  const hold = page.getByRole('button', { name: 'Ta bort Astrid' });
  await hold.hover();
  await page.mouse.down();
  await expect(hold).toContainText('Håll kvar … 3');
  await expect(hold).toContainText('Håll kvar … 2');
  expect(
    await page.evaluate(
      () => document.getAnimations().filter((a) => a.playState === 'running').length,
    ),
    'nothing animates',
  ).toBe(0);
  await page.mouse.up();
});

for (const [name, width, height] of [
  ['desktop', 1280, 800],
  ['phone', 390, 844],
  ['small phone', 360, 640],
] as const) {
  test(`the edit screen and the picker with edit buttons pass axe and have big targets (${name}, ${width}px)`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height });
    await makeTwoPlayers(page);
    await chip(page, 'Olle, byt spelare').click();
    await expect(page.getByRole('heading', { name: 'Vem spelar?', level: 1 })).toBeVisible();
    await expectNoAxeViolations(page);
    for (const edit of await page.getByRole('button', { name: /^Ändra / }).all()) {
      const box = (await edit.boundingBox())!;
      expect(box.width).toBeGreaterThanOrEqual(48);
      expect(box.height).toBeGreaterThanOrEqual(48);
    }
    await page.getByRole('button', { name: 'Ändra Olle' }).click();
    await expect(page.getByRole('heading', { name: 'Ändra spelare', level: 1 })).toBeVisible();
    await expectNoAxeViolations(page);
    const hold = (await page.getByRole('button', { name: 'Ta bort Olle' }).boundingBox())!;
    expect(hold.height).toBeGreaterThanOrEqual(48);
    for (const radio of await page.getByRole('radio').all()) {
      const box = (await radio.boundingBox())!;
      expect(box.width).toBeGreaterThanOrEqual(48);
      expect(box.height).toBeGreaterThanOrEqual(48);
    }
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
      'no sideways scrolling',
    ).toBeLessThanOrEqual(width);
  });
}
