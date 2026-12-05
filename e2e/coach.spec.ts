import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { expectTurn, move, squareCentre, startGame } from './helpers';

// "Ugglan hjälper mig": the switch on the setup screen, the owl speaking up and cheering after
// the child's own move, and Ångra, which is there with the switch on or off. Games are put in a
// position with the hook that is built into the test build only (VITE_E2E_HOOKS); the computer is
// the real Stockfish.

test.skip(!!process.env.E2E_BASE_URL, 'needs the test hook, which the deployed site does not have');

const FOX = { level: 1, plays: 'black' } as const;
// White's queen can go to h5, where the pawn on g6 takes it.
const QUEEN_CAN_HANG = '1. e4 g6';
const PAWN_CAN_BE_TAKEN = '1. e4 d5';
const QUESTION = 'Kan motståndaren ta damen på h5? Vill du prova igen?';

type Game = { pgn: string; opponent: typeof FOX | null; owlHelps: boolean };

async function openGame(page: Page, game: Partial<Game>) {
  await page.goto('#/play/new');
  await page.waitForFunction(() => '__schackugglan' in window);
  await page.evaluate(
    (g) => {
      const hook = (window as unknown as { __schackugglan: { loadGame: (g: Game) => void } })
        .__schackugglan;
      hook.loadGame(g);
    },
    { pgn: QUEEN_CAN_HANG, opponent: FOX, owlHelps: false, ...game },
  );
  await page.evaluate(() => {
    location.hash = '#/play';
  });
  await expect(page.locator('cg-board piece')).not.toHaveCount(0);
}

const owl = (page: Page) => page.getByTestId('owl');
const message = (page: Page) => page.getByTestId('owl-message');
const takeBack = (page: Page) => page.getByRole('button', { name: 'Ångra' });
const tryAgain = (page: Page) => page.getByRole('button', { name: 'Försök igen' });
const owlSwitch = (page: Page) => page.getByRole('switch', { name: 'Ugglan hjälper mig' });

/** Whether the piece on `square` is where the board draws that square. */
async function pieceOn(page: Page, square: string, kind: string) {
  const { x, y, size } = await squareCentre(page, square);
  const pieces = await page.locator(`cg-board piece.${kind}`).all();
  for (const piece of pieces) {
    const box = await piece.boundingBox();
    if (box && Math.abs(box.x + box.width / 2 - x) < size / 3) {
      if (Math.abs(box.y + box.height / 2 - y) < size / 3) return true;
    }
  }
  return false;
}

async function expectNoAxeViolations(page: Page) {
  const { violations } = await new AxeBuilder({ page }).analyze();
  expect(violations, JSON.stringify(violations, null, 2)).toEqual([]);
}

test.describe('the switch on the setup screen', () => {
  test('is off to begin with, remembered for next time, and gives the game its owl', async ({
    page,
  }) => {
    await page.goto('#/play/new');
    await expect(owlSwitch(page)).toBeVisible();
    await expect(owlSwitch(page)).not.toBeChecked();
    await expect(page.getByText('Tips och ledtrådar från ugglan under partiet')).toBeVisible();
    const box = (await owlSwitch(page).boundingBox())!;
    expect(box.height).toBeGreaterThanOrEqual(48);
    await expectNoAxeViolations(page);

    await owlSwitch(page).click();
    await expect(owlSwitch(page)).toBeChecked();
    await expectNoAxeViolations(page);

    await page.getByRole('radio', { name: /^Mus/ }).click();
    await page.getByRole('button', { name: 'Starta' }).click();
    await expect(page).toHaveURL(/#\/play$/);
    await expect(page.locator('cg-board piece')).toHaveCount(32);
    await expect(owl(page)).toBeVisible();
    await expect(page.getByRole('button', { name: /tips/i })).toBeVisible();

    // A new visit to the setup screen still has it on, and a game for two has no switch.
    await page.reload();
    await expect(page).toHaveURL(/#\/play\/new$/);
    await expect(owlSwitch(page)).toBeChecked();
    await page.getByRole('radio', { name: /^En kompis/ }).click();
    await expect(owlSwitch(page)).toHaveCount(0);
    await page.getByRole('button', { name: 'Starta' }).click();
    await expect(page.locator('cg-board piece')).toHaveCount(32);
    await expect(owl(page)).toHaveCount(0);
    await expect(takeBack(page)).toBeVisible();
  });

  test('left off, the game has no owl and no Tips button', async ({ page }) => {
    await page.goto('#/play/new');
    await page.getByRole('button', { name: 'Starta' }).click();
    await expect(page.locator('cg-board piece')).toHaveCount(32);
    await expect(owl(page)).toHaveCount(0);
    await expect(page.getByRole('button', { name: /tips/i })).toHaveCount(0);
    await expect(takeBack(page)).toBeVisible();
  });
});

test.describe('with the switch on', () => {
  test('a queen put where a pawn takes it brings a gentle question, and Försök igen puts it back', async ({
    page,
  }) => {
    await openGame(page, { owlHelps: true });
    expect(await pieceOn(page, 'd1', 'queen.white')).toBe(true);
    await expect(message(page)).toBeEmpty();

    await move(page, 'd1', 'h5');
    await expect(message(page)).toHaveText(QUESTION);
    await expect(tryAgain(page)).toBeVisible();
    await expectNoAxeViolations(page);

    await tryAgain(page).click();
    await expect(message(page)).toBeEmpty();
    await expect(tryAgain(page)).toHaveCount(0);
    await expect.poll(() => pieceOn(page, 'd1', 'queen.white')).toBe(true);
    // The answer the computer was working on does not come back.
    await page.waitForTimeout(1500);
    expect(await pieceOn(page, 'd1', 'queen.white')).toBe(true);
    await expect(page.locator('cg-board piece')).toHaveCount(32);
  });

  test('stays asking after the computer has answered, and Försök igen takes both moves back', async ({
    page,
  }) => {
    await openGame(page, { owlHelps: true });
    await move(page, 'd1', 'h5');
    await expect(message(page)).toHaveText(QUESTION);
    // Wait for the real engine to reply (the board gets a move from Black).
    await expect(page.getByRole('group', { name: 'Du' })).toContainText('Din tur', {
      timeout: 60_000,
    });
    await expect(message(page)).toHaveText(QUESTION);
    await tryAgain(page).click();
    await expect.poll(() => pieceOn(page, 'd1', 'queen.white')).toBe(true);
    await expect(page.locator('cg-board piece')).toHaveCount(32);
  });

  test('cheers a fact about the child’s own move with the glad owl', async ({ page }) => {
    await openGame(page, { owlHelps: true, pgn: PAWN_CAN_BE_TAKEN });
    await move(page, 'e4', 'd5');
    // Shown but not read out: the child's bar announces the capture.
    await expect(page.getByTestId('owl-quiet')).toHaveText('Du tog en bonde!');
    await expect(message(page)).toBeEmpty();
    await expect(owl(page)).toHaveAttribute('data-mood', 'glad');
    await expect(tryAgain(page)).toHaveCount(0);
    await expectNoAxeViolations(page);
  });
});

test.describe('with the switch off', () => {
  test('nothing ever interrupts, not even a hanging queen or a capture', async ({ page }) => {
    await openGame(page, { owlHelps: false });
    await move(page, 'd1', 'h5');
    await page.waitForTimeout(1500);
    await expect(owl(page)).toHaveCount(0);
    await expect(page.getByText(QUESTION)).toHaveCount(0);
    await expect(tryAgain(page)).toHaveCount(0);
  });

  test('Ångra works all the same', async ({ page }) => {
    await openGame(page, { owlHelps: false });
    await move(page, 'd1', 'h5');
    await takeBack(page).click();
    await expect.poll(() => pieceOn(page, 'd1', 'queen.white')).toBe(true);
    await page.waitForTimeout(1000);
    expect(await pieceOn(page, 'd1', 'queen.white')).toBe(true);
    await expectNoAxeViolations(page);
  });
});

test.describe('Ångra', () => {
  test('is a big button that is there from the start and is dimmed while there is nothing to take back', async ({
    page,
  }) => {
    await page.goto('#/play/new');
    await startGame(page, 'Kanin');
    await expect(takeBack(page)).toBeVisible();
    await expect(takeBack(page)).toHaveAttribute('aria-disabled', 'true');
    const box = (await takeBack(page).boundingBox())!;
    expect(box.height).toBeGreaterThanOrEqual(48);
    expect(box.width).toBeGreaterThanOrEqual(48);
    await move(page, 'e2', 'e4');
    await expect(takeBack(page)).not.toHaveAttribute('aria-disabled', 'true');
  });

  test('works in a game for two: one move at a time', async ({ page }) => {
    await openGame(page, { opponent: null, pgn: '1. e4 e5' });
    await takeBack(page).click();
    await expect(page.getByRole('group', { name: 'Svart' })).toHaveAttribute(
      'aria-current',
      'true',
    );
    await expect.poll(() => pieceOn(page, 'e4', 'pawn.white')).toBe(true);
    await expect.poll(() => pieceOn(page, 'e7', 'pawn.black')).toBe(true);
    await takeBack(page).click();
    await expect.poll(() => pieceOn(page, 'e2', 'pawn.white')).toBe(true);
  });

  test('on the result screen takes the mate back, and the game goes on', async ({ page }) => {
    await page.goto('#/play/new');
    await startGame(page);
    for (const [from, to] of [
      ['f2', 'f3'],
      ['e7', 'e5'],
      ['g2', 'g4'],
      ['d8', 'h4'],
    ] as const) {
      await move(page, from, to);
    }
    const result = page.getByRole('heading', { level: 1, name: /vann/ });
    await expect(result).toBeVisible();
    // The corner button gives way to the one on the result, so there is one Ångra at a time.
    await expect(takeBack(page)).toHaveCount(1);
    const box = (await takeBack(page).boundingBox())!;
    expect(box.height).toBeGreaterThanOrEqual(48);

    await takeBack(page).click();

    await expect(result).toHaveCount(0);
    await expect(page.getByRole('button', { name: 'Spela igen' })).toHaveCount(0);
    await expect(takeBack(page)).toHaveCount(1);
    await expect.poll(() => pieceOn(page, 'd8', 'queen.black')).toBe(true);
    await expectTurn(page, 'Svart');
    // The board is playable: the same mate again ends the game again.
    await move(page, 'd8', 'h4');
    await expect(page.getByRole('heading', { level: 1, name: /vann/ })).toBeVisible();
  });
});
