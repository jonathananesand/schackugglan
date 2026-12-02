import { act, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { GameScreen } from './GameScreen';
import { useGame } from './game-store';

// The board needs a real browser (chessground measures and animates); these tests are about the screen.
vi.mock('./board/Board', () => ({ Board: () => <div data-testid="board" /> }));

function setup() {
  render(
    <MemoryRouter initialEntries={['/', '/play/new', '/play']} initialIndex={2}>
      <Routes>
        <Route path="/" element={<p>Startsidan</p>} />
        <Route path="/play/new" element={<p>Välj motståndare</p>} />
        <Route path="/play" element={<GameScreen />} />
      </Routes>
    </MemoryRouter>,
  );
}

// Mate in two moves for Black: 1. f3 e5 2. g4 Qh4#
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

describe('GameScreen: getting here', () => {
  beforeEach(() => useGame.setState(useGame.getInitialState(), true));

  it('with no game started, goes to the setup screen', () => {
    setup();
    expect(screen.getByText('Välj motståndare')).toBeInTheDocument();
    expect(screen.queryByTestId('board')).not.toBeInTheDocument();
  });

  it('with a game started, shows the board and no chooser', () => {
    useGame.getState().newGame();
    setup();
    expect(screen.getByTestId('board')).toBeInTheDocument();
    expect(screen.queryByText('Välj motståndare')).not.toBeInTheDocument();
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('keeps a game under way when the child comes back to the screen', () => {
    useGame.getState().newGame();
    useGame.getState().tryMove('e2', 'e4');
    const fen = useGame.getState().view.fen;
    setup();
    expect(screen.getByTestId('board')).toBeInTheDocument();
    expect(screen.queryByText('Välj motståndare')).not.toBeInTheDocument();
    expect(useGame.getState().view.fen).toBe(fen);
    expect(useGame.getState().moves).toHaveLength(1);
  });

  it('the back arrow goes one step up, to the setup screen', async () => {
    useGame.getState().newGame();
    setup();
    await userEvent.click(screen.getByRole('button', { name: 'Tillbaka' }));
    expect(screen.getByText('Välj motståndare')).toBeInTheDocument();
    expect(screen.queryByText('Startsidan')).not.toBeInTheDocument();
  });
});

describe('GameScreen: game over (until the result screen, phase 4)', () => {
  beforeEach(() => {
    useGame.setState(useGame.getInitialState(), true);
    useGame.getState().newGame();
  });

  it('opens the game-over dialog when the game ends, and Nytt parti leads to the setup screen', async () => {
    setup();
    act(playFoolsMate);
    const over = await screen.findByRole('dialog', { name: 'Partiet är slut' });
    expect(over).toHaveTextContent('Schackmatt! Svart vann.');
    await userEvent.click(screen.getByRole('button', { name: 'Nytt parti' }));
    expect(screen.getByText('Välj motståndare')).toBeInTheDocument();
  });

  it('shows the finished game, not the setup screen, when the child returns to one', () => {
    playFoolsMate();
    setup();
    expect(screen.getByTestId('board')).toBeInTheDocument();
  });
});
