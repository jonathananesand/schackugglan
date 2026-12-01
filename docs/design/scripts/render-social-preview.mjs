// Renders the social preview / Open Graph images with Playwright (already a dev dependency).
// Fonts come from the self-hosted @fontsource packages, inlined as data URIs, so no network is used.
// Usage: node docs/design/scripts/render-social-preview.mjs
// Adjust the paths below if the design folder lives somewhere other than docs/design/.
import { readFile, mkdir } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from '@playwright/test';

const here = dirname(fileURLToPath(import.meta.url));
const designDir = resolve(here, '..');
const repoRoot = resolve(designDir, '../..');

const FONTS = [
  ['Baloo 2', 800, '@fontsource/baloo-2/files/baloo-2-latin-800-normal.woff2'],
  ['Nunito', 600, '@fontsource/nunito/files/nunito-latin-600-normal.woff2'],
  ['Nunito', 700, '@fontsource/nunito/files/nunito-latin-700-normal.woff2'],
];

const OUTPUTS = [
  // GitHub repo social preview (upload manually under Settings > General > Social preview)
  { w: 1280, h: 640, out: resolve(designDir, 'social-preview.png') },
  // Open Graph image served by the site
  { w: 1200, h: 630, out: resolve(repoRoot, 'public/og-image.png') },
];

async function fontFaces() {
  const rules = [];
  for (const [family, weight, rel] of FONTS) {
    const file = resolve(repoRoot, 'node_modules', rel);
    if (!existsSync(file)) throw new Error(`Missing font ${file}. Run npm install first.`);
    const b64 = (await readFile(file)).toString('base64');
    rules.push(
      `@font-face{font-family:'${family}';font-weight:${weight};font-style:normal;src:url(data:font/woff2;base64,${b64}) format('woff2');}`,
    );
  }
  return rules.join('\n');
}

const template = await readFile(resolve(designDir, 'templates/social-preview.html'), 'utf8');
const owl = await readFile(resolve(designDir, 'assets/owl-glad.svg'), 'utf8');
const faces = await fontFaces();

const browser = await chromium.launch();
try {
  for (const { w, h, out } of OUTPUTS) {
    const s = w / 1280;
    const vars = {
      FONT_FACES: faces, OWL: owl, W: w, H: h, BOARD_W: Math.round(480 * s), SQ2: Math.round(160 * s),
      GAP: Math.round(20 * s), H1: Math.round(112 * s), LEAD: Math.round(36 * s), SUB: Math.round(26 * s), URL: Math.round(20 * s),
    };
    const html = template.replace(/\{\{(\w+)\}\}/g, (_, k) => String(vars[k]));
    const page = await browser.newPage({ viewport: { width: w, height: h } });
    await page.setContent(html);
    await page.evaluate(async () => {
      await document.fonts.ready;
      // Shrink the title until it fits on one line, whatever the final font metrics are.
      const h1 = document.querySelector('h1');
      const box = h1.parentElement;
      h1.style.whiteSpace = 'nowrap';
      let size = parseFloat(getComputedStyle(h1).fontSize);
      const max = box.clientWidth - parseFloat(getComputedStyle(box).paddingLeft) - parseFloat(getComputedStyle(box).paddingRight);
      while (h1.scrollWidth > max && size > 40) h1.style.fontSize = `${(size -= 2)}px`;
    });
    await mkdir(dirname(out), { recursive: true });
    await page.screenshot({ path: out });
    await page.close();
    console.log(`wrote ${out}`);
  }
} finally {
  await browser.close();
}
