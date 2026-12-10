import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
import { Chess } from 'chess.js';
import { stage3 } from '../src/content/stage3';
import { tap } from './helpers';

// Stage 3 on a phone (360 wide, touch): a lesson played through with the first accepted move of
// every exercise. Lesson 8 has a long first prompt and shorter ones after it, so the board moves
// up and down between exercises; the taps must still land on the right squares.

test.use({ viewport: { width: 360, height: 640 }, hasTouch: true, isMobile: true });

test.beforeEach(async ({ page }) => {
  await page.goto('#/');
  await page.getByRole('link', { name: 'Vem spelar?' }).click();
  await page.getByLabel('Vad heter du?').fill('Astrid');
  await page.getByRole('radio', { name: 'katt', exact: true }).click();
  await page.getByRole('button', { name: 'Klart' }).click();
  await expect(page).toHaveURL(/#\/$/);
});

for (const lessonId of ['stage3-01', 'stage3-08']) {
  test(`${lessonId} can be played through, with White and Black to move`, async ({ page }) => {
    const lesson = stage3.lessons.find((candidate) => candidate.id === lessonId)!;
    await page.goto(`#/lessons/${lessonId}`);
    await expect(page.locator('cg-board piece')).not.toHaveCount(0);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(
      360,
    );
    const { violations } = await new AxeBuilder({ page }).analyze();
    expect(violations, JSON.stringify(violations, null, 2)).toEqual([]);

    for (const exercise of lesson.exercises) {
      const flipped = new Chess(exercise.fen).turn() === 'b';
      const move = exercise.acceptedMoves[0]!;
      // The board animates to the new position before it takes taps.
      await page.waitForTimeout(600);
      await tap(page, move.slice(0, 2), flipped);
      await tap(page, move.slice(2, 4), flipped);
      await page.getByRole('button', { name: /^(Nästa|Klar)$/ }).click();
    }
    await expect(page.getByRole('heading', { name: 'Bra jobbat!' })).toBeVisible();
  });
}
