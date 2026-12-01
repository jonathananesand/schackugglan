import { expect, test } from '@playwright/test';

// The icons, manifest and meta tags must resolve under the real base path (/schackugglan/).
// og:image is an absolute URL on the production host, so it is checked for shape only.

test.beforeEach(async ({ page }) => {
  await page.goto('./');
});

test('the page is Swedish and has the share and theme tags', async ({ page }) => {
  await expect(page.locator('html')).toHaveAttribute('lang', 'sv');
  await expect(page.locator('meta[name="theme-color"]')).toHaveAttribute('content', '#FFC53D');
  await expect(page.locator('meta[name="description"]')).toHaveAttribute('content', /schackcoach/);
  await expect(page.locator('meta[property="og:image"]')).toHaveAttribute(
    'content',
    /^https:\/\/.+\/og-image\.png$/,
  );
  await expect(page.locator('meta[name="twitter:card"]')).toHaveAttribute(
    'content',
    'summary_large_image',
  );
});

test('every icon link in the head loads from our own origin', async ({ page, baseURL }) => {
  const hrefs = await page
    .locator('link[rel~="icon"], link[rel="apple-touch-icon"], link[rel="manifest"]')
    .evaluateAll((links) => links.map((link) => (link as HTMLLinkElement).href));
  expect(hrefs).toHaveLength(4);

  for (const href of hrefs) {
    expect(href.startsWith(baseURL ?? '')).toBe(true);
    const response = await page.request.get(href);
    expect(response.status(), href).toBe(200);
  }
});

test('the manifest names the app and all its icons load', async ({ page }) => {
  const manifestUrl = await page
    .locator('link[rel="manifest"]')
    .evaluate((link) => (link as HTMLLinkElement).href);
  const manifest = await (await page.request.get(manifestUrl)).json();

  expect(manifest).toMatchObject({ name: 'Schackugglan', lang: 'sv', theme_color: '#FFC53D' });
  expect(manifest.icons.map((icon: { purpose?: string }) => icon.purpose)).toContain('maskable');

  for (const icon of manifest.icons as { src: string }[]) {
    const url = new URL(icon.src, manifestUrl).href;
    expect((await page.request.get(url)).status(), url).toBe(200);
  }
});

test('headings use Baloo 2 and no request leaves our origin', async ({ page, baseURL }) => {
  const origin = new URL(baseURL ?? '').origin;
  const foreign: string[] = [];
  page.on('request', (request) => {
    if (!request.url().startsWith(origin) && !request.url().startsWith('data:')) {
      foreign.push(request.url());
    }
  });

  for (const route of ['#/', '#/play']) {
    await page.goto(`./${route}`);
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    const heading = page.getByRole('heading', { level: 1 });
    expect(await heading.evaluate((el) => getComputedStyle(el).fontFamily)).toMatch(/^"?Baloo 2/);
    const loaded = await page.evaluate(async () => {
      await document.fonts.ready;
      return [...document.fonts].filter((f) => f.status === 'loaded').map((f) => f.family);
    });
    expect(loaded.join()).toContain('Baloo 2');
    expect(loaded.join()).toContain('Nunito');
  }
  expect(foreign).toEqual([]);
});
