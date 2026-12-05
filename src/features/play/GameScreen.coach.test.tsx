import { act, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import i18n from '../../i18n';
import { GameScreen } from './GameScreen';
import { replay, useGame, type Opponent, type PlayedMove } from './game-store';

// The board needs a real browser; these tests are about what the owl says and about Ångra.
vi.mock('./board/Board', () => ({
  Board: ({ marks }: { marks?: unknown }) => (
    <div data-testid="board" data-marks={JSON.stringify(marks ?? null)} />
  ),
}));
const engine = vi.hoisted(() => ({ choose: vi.fn(), hint: vi.fn() }));
vi.mock('./engine-player', () => ({ chooseEngineMove: engine.choose, hintEngine: engine.hint }));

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

const FOX: Opponent = { level: 3, plays: 'black' };

/** A game in progress after these moves (UCI), as if loaded. */
function startAt(uci: string[], opponent: Opponent | null, owlHelps: boolean) {
  useGame.getState().newGame(opponent, { owlHelps });
  const moves: PlayedMove[] = uci.map((m) => ({
    from: m.slice(0, 2) as PlayedMove['from'],
    to: m.slice(2, 4) as PlayedMove['to'],
  }));
  useGame.setState({ moves, view: replay(moves).view });
}

const play = (from: string, to: string) => act(() => void useGame.getState().tryMove(from, to));
const takeBack = () => screen.getByRole('button', { name: 'Ångra' });
const coach = () => screen.getByRole('complementary');

beforeEach(() => {
  useGame.setState(useGame.getInitialState(), true);
  engine.choose.mockReset();
  engine.choose.mockReturnValue(new Promise(() => {}));
  engine.hint.mockReset();
});

describe('GameScreen: Ångra', () => {
  it.each([
    ['against the computer, with the owl off', FOX, false],
    ['against the computer, with the owl on', FOX, true],
    ['in a game for two', null, false],
  ])('is on the screen %s', (_name, opponent, owlHelps) => {
    startAt([], opponent, owlHelps);
    setup();
    expect(takeBack()).toBeInTheDocument();
  });

  it('has nothing to take back at the start, and says so without losing the focus', async () => {
    startAt([], FOX, false);
    setup();
    expect(takeBack()).toHaveAttribute('aria-disabled', 'true');
    takeBack().focus();
    await userEvent.click(takeBack());
    expect(useGame.getState().moves).toHaveLength(0);
    expect(takeBack()).toHaveFocus();
  });

  it('takes the child’s move back before the computer has answered', async () => {
    startAt([], FOX, false);
    setup();
    play('e2', 'e4');
    expect(takeBack()).not.toHaveAttribute('aria-disabled');
    await userEvent.click(takeBack());
    expect(useGame.getState().moves).toHaveLength(0);
    expect(useGame.getState().view.turn).toBe('white');
  });

  it('takes back the whole pair after the computer has answered', async () => {
    startAt(['e2e4', 'e7e5', 'g1f3', 'b8c6'], FOX, false);
    setup();
    await userEvent.click(takeBack());
    expect(useGame.getState().moves.map((m) => m.to)).toEqual(['e4', 'e5']);
  });

  it('takes back one move in a game for two', async () => {
    startAt(['e2e4', 'e7e5'], null, false);
    setup();
    await userEvent.click(takeBack());
    expect(useGame.getState().moves.map((m) => m.to)).toEqual(['e4']);
  });

  it('is not in the corner when the game is over: the result has its own Ångra', () => {
    startAt(['f2f3', 'e7e5', 'g2g4', 'd8h4'], null, false);
    setup();
    expect(screen.getAllByRole('button', { name: 'Ångra' })).toHaveLength(1);
    expect(
      within(screen.getByRole('region', { name: /vann/ })).getByRole('button', { name: 'Ångra' }),
    ).toBeInTheDocument();
  });

  it.each([
    ['without the owl', false],
    ['with the owl', true],
  ])(
    'goes on playing after Ångra on the result of a game the child lost, %s',
    async (_name, owlHelps) => {
      startAt(['f2f3', 'e7e5', 'g2g4', 'd8h4'], FOX, owlHelps);
      setup();
      expect(screen.getByRole('button', { name: 'Spela igen' })).toBeInTheDocument();

      await userEvent.click(screen.getByRole('button', { name: 'Ångra' }));

      expect(useGame.getState().moves.map((m) => m.to)).toEqual(['f3', 'e5']);
      // No result art, title or buttons are left over, and the corner button is back.
      expect(screen.queryByRole('button', { name: 'Spela igen' })).not.toBeInTheDocument();
      expect(screen.queryByTestId('result-art')).not.toBeInTheDocument();
      expect(screen.queryByRole('region', { name: /vann/ })).not.toBeInTheDocument();
      expect(screen.getAllByRole('button', { name: 'Ångra' })).toHaveLength(1);
      expect(takeBack()).not.toHaveAttribute('aria-disabled');
      if (owlHelps) {
        // The owl has not been left on the result: not its title, its cheering mood or Tips off.
        expect(within(coach()).getByTestId('owl')).toHaveAttribute('data-mood', 'neutral');
        expect(within(coach()).queryByText(/vann/)).not.toBeInTheDocument();
        expect(within(coach()).getByRole('button', { name: /Tips/ })).not.toHaveAttribute(
          'aria-disabled',
          'true',
        );
      }
      // The computer is waiting for the child, who can move again.
      play('g2', 'g3');
      expect(useGame.getState().moves).toHaveLength(3);
    },
  );

  it('leaves no hint on the board after Ångra on the result', async () => {
    startAt(['e2e4', 'e7e5', 'd1h5', 'b8c6', 'f1c4', 'g8f6'], FOX, true); // mate in 1 for White
    setup();
    await userEvent.click(within(coach()).getByRole('button', { name: /Tips/ }));
    await userEvent.click(within(coach()).getByRole('button', { name: /tips/i }));
    await waitFor(() => expect(screen.getByTestId('board').dataset.marks).not.toBe('null'));
    play('h5', 'f7');
    expect(useGame.getState().view.result.status).toBe('checkmate');
    expect(screen.getByTestId('board').dataset.marks).toBe('null');

    await userEvent.click(screen.getByRole('button', { name: 'Ångra' }));

    expect(useGame.getState().view.result.status).toBe('ongoing');
    expect(screen.getByTestId('board').dataset.marks).toBe('null');
  });

  it('asks the computer for its move again when the child took back a move that ended the game', async () => {
    startAt(['f2f3', 'e7e5', 'g2g4'], { level: 3, plays: 'white' }, false);
    useGame.setState({ orientation: 'black' });
    play('d8', 'h4');
    setup();
    expect(useGame.getState().view.result.status).toBe('checkmate');
    await userEvent.click(screen.getByRole('button', { name: 'Ångra' }));
    expect(useGame.getState().view.turn).toBe('black');
    // The child plays something else, and the computer answers it.
    play('d7', 'd5');
    await waitFor(() => expect(engine.choose).toHaveBeenCalled());
  });

  it('says Undo in English', async () => {
    await i18n.changeLanguage('en');
    startAt(['e2e4', 'e7e5'], FOX, false);
    setup();
    expect(screen.getByRole('button', { name: 'Undo' })).toBeInTheDocument();
    await i18n.changeLanguage('sv');
  });
});

describe('GameScreen: the owl speaks up and cheers', () => {
  it('asks a gentle question when the queen is put where a pawn takes it, and Försök igen restores the position', async () => {
    startAt(['e2e4', 'g7g6'], FOX, true);
    setup();
    const before = useGame.getState().view.fen;
    play('d1', 'h5');
    const question = 'Kan motståndaren ta damen på h5? Vill du prova igen?';
    expect(within(coach()).getByText(question).closest('[aria-live="polite"]')).not.toBeNull();
    // A question is not bad news: the owl keeps the mood of the game.
    expect(within(coach()).getByTestId('owl')).not.toHaveAttribute('data-mood', 'oj');

    await userEvent.click(within(coach()).getByRole('button', { name: 'Försök igen' }));

    expect(useGame.getState().view.fen).toBe(before);
    expect(screen.queryByText(question)).not.toBeInTheDocument();
    expect(within(coach()).queryByRole('button', { name: 'Försök igen' })).not.toBeInTheDocument();
  });

  it('still offers Försök igen after the computer has taken the queen, and takes both moves back', async () => {
    startAt(['e2e4', 'g7g6'], FOX, true);
    setup();
    const before = useGame.getState().view.fen;
    play('d1', 'h5');
    act(() => {
      const { moves } = useGame.getState();
      const next = [...moves, { from: 'g6' as const, to: 'h5' as const }];
      useGame.setState({ moves: next, view: replay(next).view });
    });
    await userEvent.click(within(coach()).getByRole('button', { name: 'Försök igen' }));
    expect(useGame.getState().view.fen).toBe(before);
  });

  it('cheers a capture with a glad owl, and nothing else is said', () => {
    startAt(['e2e4', 'd7d5'], FOX, true);
    setup();
    play('e4', 'd5');
    expect(within(coach()).getByText('Du tog en bonde!')).toBeInTheDocument();
    expect(within(coach()).getByTestId('owl')).toHaveAttribute('data-mood', 'glad');
    expect(within(coach()).queryByRole('button', { name: 'Försök igen' })).not.toBeInTheDocument();
  });

  it('reads a question out through the one live region of the owl', () => {
    startAt(['e2e4', 'g7g6'], FOX, true);
    setup();
    play('d1', 'h5');
    const regions = coach().querySelectorAll('[aria-live]');
    expect(regions).toHaveLength(1);
    expect(regions[0]).toHaveTextContent('Kan motståndaren ta damen på h5?');
  });

  it('does not read a cheer out a second time: the child’s bar already says what was taken', () => {
    startAt(['e2e4', 'd7d5'], FOX, true);
    setup();
    play('e4', 'd5');
    // The owl shows it and the glad mood goes with it, but it is not in a live region.
    expect(within(coach()).getByText('Du tog en bonde!').closest('[aria-live]')).toBeNull();
    const regions = coach().querySelectorAll('[aria-live]');
    expect(regions).toHaveLength(1);
    expect(regions[0]).toHaveTextContent('');
    // Heard once, from the bar.
    const bar = screen.getByRole('group', { name: 'Du' });
    expect(bar.querySelector('[aria-live]:not(:empty)')).toHaveTextContent('Du: Tog bonden på d5');
  });

  it('says nothing about an ordinary move', () => {
    startAt([], FOX, true);
    setup();
    play('e2', 'e4');
    expect(coach().querySelector('[aria-live]')).toHaveTextContent('');
    expect(within(coach()).queryByRole('button', { name: 'Försök igen' })).not.toBeInTheDocument();
  });

  it('never interrupts with the switch off, and there is no owl at all', () => {
    startAt(['e2e4', 'g7g6'], FOX, false);
    setup();
    play('d1', 'h5');
    expect(screen.queryByRole('complementary')).not.toBeInTheDocument();
    expect(screen.queryByText(/Kan motståndaren/)).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Försök igen' })).not.toBeInTheDocument();
  });

  it('takes the owl, Tips and a standing speak-up away when the computer cannot answer and the game goes on with a friend', async () => {
    startAt(['e2e4', 'g7g6'], FOX, true);
    engine.choose.mockRejectedValue(new Error('no engine'));
    setup();
    play('d1', 'h5');
    const question = 'Kan motståndaren ta damen på h5? Vill du prova igen?';
    expect(within(coach()).getByText(question)).toBeInTheDocument();

    const alert = await screen.findByRole('alert');
    await userEvent.click(within(alert).getByRole('button', { name: 'Spela med en kompis' }));

    expect(screen.queryByRole('complementary')).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Tips/ })).not.toBeInTheDocument();
    expect(screen.queryByText(question)).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Försök igen' })).not.toBeInTheDocument();
  });

  it('takes the highlight of a hint off the board when the game goes on with a friend', async () => {
    startAt(['e2e4', 'e7e5', 'd1h5', 'b8c6', 'f1c4', 'g8f6'], FOX, true); // mate in 1 for White
    setup();
    await userEvent.click(within(coach()).getByRole('button', { name: /Tips/ }));
    await userEvent.click(within(coach()).getByRole('button', { name: /tips/i }));
    await waitFor(() => expect(screen.getByTestId('board').dataset.marks).not.toBe('null'));
    act(() => useGame.getState().playWithFriend());
    expect(screen.getByTestId('board').dataset.marks).toBe('null');
  });

  it('does not cheer when the game ends: the result says it', () => {
    startAt(['f2f3', 'e7e5', 'g2g4'], { level: 3, plays: 'white' }, true);
    useGame.setState({ orientation: 'black' });
    setup();
    play('d8', 'h4');
    expect(screen.queryByText('Schack!')).not.toBeInTheDocument();
  });
});
