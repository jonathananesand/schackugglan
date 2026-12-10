import { expect, test } from '@playwright/test';

// The start screen is a hub: the owl and the name, a card for each area, and the flag menu.

const sizes = [
  { name: 'desktop', width: 1280, height: 800 },
  { name: 'phone', width: 390, height: 844 },
] as const;

for (const { name, width, height } of sizes) {
  test.describe(`hub on a ${name} (${width}px)`, () => {
    test.use({ viewport: { width, height } });

    test.beforeEach(async ({ page }) => {
      await page.goto('#/');
    });

    test('shows the owl, the name and the cards that are ready (Spela, and Lektioner where there is a path)', async ({
      page,
    }) => {
      await expect(page.getByRole('heading', { name: 'Schackugglan', level: 1 })).toBeVisible();
      await expect(page.getByText('Lär dig schack med ugglan')).toBeVisible();
      await expect(page.getByTestId('owl')).toBeVisible();
      // The deployed site has no lessons yet, so no way into an empty path; the local build has the fixture stage.
      const lessons = !process.env.E2E_BASE_URL;
      await expect(page.getByRole('navigation').getByRole('link')).toHaveCount(lessons ? 2 : 1);
      await expect(page.getByText('Lektioner')).toHaveCount(lessons ? 1 : 0);
      await expect(page.getByText('Pussel')).toHaveCount(0);
      expect(
        await page.evaluate(() => document.documentElement.scrollWidth),
        'no sideways scrolling',
      ).toBeLessThanOrEqual(width);
    });

    test('Spela is a real link that leads to the setup route', async ({ page }) => {
      const spela = page.getByRole('link', { name: /Spela/ });
      await expect(spela).toHaveAttribute('href', /#\/play\/new$/);
      const box = (await spela.boundingBox())!;
      expect(box.height).toBeGreaterThanOrEqual(48);
      await spela.click();
      await expect(page).toHaveURL(/#\/play\/new$/);
    });

    test('the cards are centred as a group', async ({ page }) => {
      const boxes = await page
        .getByRole('navigation')
        .getByRole('link')
        .evaluateAll((links) =>
          links.map(
            (link) => link.getBoundingClientRect().toJSON() as { x: number; width: number },
          ),
        );
      const left = Math.min(...boxes.map((b) => b.x));
      const right = Math.max(...boxes.map((b) => b.x + b.width));
      const box = { x: left, width: right - left };
      expect(Math.abs(box.x + box.width / 2 - width / 2)).toBeLessThanOrEqual(2);
    });
  });
}

// In between: tablets upright, and phones on their side, where the wordmark and the owl must not
// run off the page and the Spela card must still be on screen.
for (const [width, height] of [
  [768, 1024],
  [844, 390],
  [667, 375],
  [1024, 768],
] as const) {
  test(`hub fits ${width}x${height}: nothing off the left or right, Spela in view`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height });
    await page.goto('#/');
    await expect(page.getByRole('heading', { name: 'Schackugglan', level: 1 })).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(
      width,
    );
    const owl = (await page.getByTestId('owl').boundingBox())!;
    expect(owl.x).toBeGreaterThanOrEqual(0);
    const h1 = (await page.getByRole('heading', { level: 1 }).boundingBox())!;
    expect(h1.x + h1.width).toBeLessThanOrEqual(width);
    const card = (await page.getByRole('link', { name: /Spela/ }).boundingBox())!;
    expect(card.y).toBeGreaterThanOrEqual(0);
    expect(card.y + card.height).toBeLessThanOrEqual(height);
  });
}

test.describe('the flag menu', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('#/');
  });

  const flagButton = (page: import('@playwright/test').Page) =>
    page.getByRole('button', { name: /^(Språk|Language):/ });

  test('is the only thing in the top bar, with the old language buttons gone', async ({ page }) => {
    await expect(flagButton(page)).toHaveAccessibleName('Språk: Svenska');
    await expect(page.getByRole('button', { name: 'English', exact: true })).toHaveCount(0);
    const box = (await flagButton(page).boundingBox())!;
    const viewport = page.viewportSize()!;
    expect(box.width).toBeGreaterThanOrEqual(48);
    expect(box.height).toBeGreaterThanOrEqual(48);
    expect(viewport.width - (box.x + box.width)).toBeLessThan(40);
    expect(box.y).toBeLessThan(40);
  });

  test('works with the keyboard: open, choose, Escape, focus comes back', async ({ page }) => {
    const button = flagButton(page);
    await button.focus(); // Safari on a Mac does not Tab onto buttons, so focus it directly

    await page.keyboard.press('Enter');
    await expect(button).toHaveAttribute('aria-expanded', 'true');
    await expect(page.getByRole('menuitemradio', { name: 'Svenska' })).toBeFocused();
    await expect(page.getByRole('menuitemradio', { name: 'Svenska' })).toHaveAttribute(
      'aria-checked',
      'true',
    );

    await page.keyboard.press('ArrowDown');
    await expect(page.getByRole('menuitemradio', { name: 'English' })).toBeFocused();
    await page.keyboard.press('Enter');
    await expect(page.getByRole('menu')).toHaveCount(0);
    await expect(button).toBeFocused();
    await expect(button).toHaveAccessibleName('Language: English');
    await expect(page.getByText('Learn chess with the owl')).toBeVisible();
    await expect(page.locator('html')).toHaveAttribute('lang', 'en');

    // Escape closes without choosing and puts focus back on the button.
    await page.keyboard.press('Enter');
    await expect(page.getByRole('menu')).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(page.getByRole('menu')).toHaveCount(0);
    await expect(button).toBeFocused();
    await expect(button).toHaveAccessibleName('Language: English');
  });

  test('Escape still closes it after a click on the menu itself, not on a row', async ({
    page,
  }) => {
    await flagButton(page).click();
    const menu = page.getByRole('menu');
    await menu.click({ position: { x: 100, y: 2 } }); // the padding around the rows
    await page.keyboard.press('Escape');
    await expect(menu).toHaveCount(0);
    await expect(flagButton(page)).toBeFocused();
  });

  test('works with a tap or click, and a click outside closes it', async ({ page }) => {
    await flagButton(page).click();
    const rows = page.getByRole('menuitemradio');
    await expect(rows).toHaveCount(2);
    for (const row of await rows.all()) {
      expect((await row.boundingBox())!.height).toBeGreaterThanOrEqual(48);
    }
    await page.mouse.click(10, 400);
    await expect(page.getByRole('menu')).toHaveCount(0);
    await expect(flagButton(page)).toBeFocused(); // focus goes back to where it started
    await expect(page.getByText('Lär dig schack med ugglan')).toBeVisible();

    await flagButton(page).click();
    await page.getByRole('menuitemradio', { name: 'English' }).click();
    await expect(page.getByText('Learn chess with the owl')).toBeVisible();
    await expect(page.getByRole('link', { name: /Play/ })).toBeVisible();
  });
});
