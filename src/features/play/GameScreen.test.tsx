import { act, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { GameScreen } from './GameScreen';
import { useGame } from './game-store';

// The board needs a real browser (chessground measures and animates); these tests are about the dialogs.
vi.mock('./board/Board', () => ({ Board: () => <div data-testid="board" /> }));

function setup() {
  render(
    <MemoryRouter initialEntries={['/', '/play']} initialIndex={1}>
      <Routes>
        <Route path="/" element={<p>Startsidan</p>} />
        <Route path="/play" element={<GameScreen />} />
      </Routes>
    </MemoryRouter>,
  );
}

const setupDialog = () => screen.queryByRole('dialog', { name: 'Nytt parti' });

// Mate in two moves for Black: 1. f3 e5 2. g4 Qh4#
/** A game for two: no engine runs, so the position only changes when the test says so. */
async function startForTwo() {
  await userEvent.click(screen.getByRole('button', { name: 'En kompis' }));
  await userEvent.click(screen.getByRole('button', { name: 'Starta' }));
}

function playFoolsMate() {
  const { tryMove } = useGame.getState();
  for (const [from, to] of [
    ['f2', 'f3'],
    ['e7', 'e5'],
    ['g2', 'g4'],
    ['d8', 'h4'],
  ] as const) {
    tryMove(from, to);
  }
}

describe('GameScreen: choosing who to play', () => {
  beforeEach(() => useGame.getState().newGame());

  it('opens the setup dialog on a fresh visit', () => {
    setup();
    expect(setupDialog()).toBeInTheDocument();
  });

  it('opens the setup dialog even when a game is already under way', () => {
    useGame.getState().tryMove('e2', 'e4');
    setup();
    expect(setupDialog()).toBeInTheDocument();
  });

  it('Starta starts a new game and stays on the play screen', async () => {
    useGame.getState().tryMove('e2', 'e4');
    setup();
    await userEvent.click(screen.getByRole('button', { name: 'Starta' }));
    expect(setupDialog()).not.toBeInTheDocument();
    expect(screen.queryByText('Startsidan')).not.toBeInTheDocument();
    expect(useGame.getState().moves).toHaveLength(0);
  });

  it('Stäng leaves for the start page and keeps the game', async () => {
    useGame.getState().tryMove('e2', 'e4');
    setup();
    await userEvent.click(screen.getByRole('button', { name: 'Stäng' }));
    expect(screen.getByText('Startsidan')).toBeInTheDocument();
    expect(useGame.getState().moves).toHaveLength(1);
  });

  it('Escape leaves for the start page', async () => {
    setup();
    await userEvent.keyboard('{Escape}');
    expect(screen.getByText('Startsidan')).toBeInTheDocument();
  });

  it('clicking outside the dialog leaves for the start page', async () => {
    setup();
    // The overlay is the dialog's previous sibling in the portal.
    const overlay = screen.getByRole('dialog').previousElementSibling as HTMLElement;
    await userEvent.click(overlay);
    expect(screen.getByText('Startsidan')).toBeInTheDocument();
  });
});

describe('GameScreen: game over', () => {
  beforeEach(() => {
    useGame.getState().newGame();
    playFoolsMate();
  });

  it('shows the chooser first on a visit to a finished game', () => {
    setup();
    expect(setupDialog()).toBeInTheDocument();
    expect(screen.queryByRole('dialog', { name: 'Partiet är slut' })).not.toBeInTheDocument();
  });

  it('the game-over dialog opens the chooser again, and closing that leaves for the start page', async () => {
    setup();
    // Get to a finished game on screen: start, then mate again through the store.
    await startForTwo();
    act(playFoolsMate);
    const over = await screen.findByRole('dialog', { name: 'Partiet är slut' });
    await userEvent.click(screen.getByRole('button', { name: 'Nytt parti' }));
    expect(over).not.toBeInTheDocument();
    expect(setupDialog()).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Stäng' }));
    expect(screen.getByText('Startsidan')).toBeInTheDocument();
  });

  it('starting from the chooser opened by the game-over dialog stays on the play screen', async () => {
    setup();
    await startForTwo();
    act(playFoolsMate);
    await userEvent.click(await screen.findByRole('button', { name: 'Nytt parti' }));
    await userEvent.click(screen.getByRole('button', { name: 'Starta' }));
    expect(setupDialog()).not.toBeInTheDocument();
    expect(screen.queryByText('Startsidan')).not.toBeInTheDocument();
    expect(useGame.getState().moves).toHaveLength(0);
  });
});
