import { expect, test } from '@playwright/test';

// The 20 legal first moves for White.
const FILES = 'abcdefgh';
const START_MOVES = [
  ...[...FILES].flatMap((f) => [`${f}2${f}3`, `${f}2${f}4`]),
  'b1a3',
  'b1c3',
  'g1f3',
  'g1h3',
];

test('the Stockfish worker starts from the built site and answers with legal moves', async ({
  page,
}) => {
  const pageErrors: string[] = [];
  page.on('pageerror', (error) => pageErrors.push(error.message));

  await page.goto('#/engine-check');
  await page.getByRole('button', { name: 'Starta motorn' }).click();

  const status = page.getByTestId('engine-status');
  await expect(status).toHaveAttribute('data-state', /ok|error/, { timeout: 60_000 });
  if ((await status.getAttribute('data-state')) === 'error') {
    throw new Error(`Engine failed: ${await page.getByTestId('engine-error').innerText()}`);
  }

  const result = JSON.parse(await page.getByTestId('engine-result').innerText()) as {
    engineName: string;
    startMove: string;
    mateMove: string;
  };
  expect(result.engineName).toMatch(/^Stockfish/);
  expect(START_MOVES).toContain(result.startMove);
  // Proves the engine really reads the position it is given: Ra8 is the only mate in 1.
  expect(result.mateMove).toBe('a1a8');
  expect(pageErrors).toEqual([]);
});
