import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes, useLocation } from 'react-router';
import { beforeEach, describe, expect, it } from 'vitest';
import type { Ending } from './ending';
import { replay, useGame } from './game-store';
import { ResultPanel } from './ResultPanel';

const win: Ending = {
  kind: 'win',
  animal: 3,
  title: 'Du vann mot Räven!',
  line: 'Schackmatt på 4 drag. Snyggt jobbat!',
  suggestion: { level: 4, text: 'Vågar du möta Björnen?' },
};

/** Where the setup route was opened, and with what. */
function Setup() {
  const { state } = useLocation();
  return <p>Välj motståndare {JSON.stringify(state)}</p>;
}

function setup(ending: Ending) {
  render(
    <MemoryRouter initialEntries={['/play']}>
      <Routes>
        <Route path="/play" element={<ResultPanel ending={ending} />} />
        <Route path="/play/new" element={<Setup />} />
      </Routes>
    </MemoryRouter>,
  );
}

beforeEach(() => useGame.setState(useGame.getInitialState(), true));

describe('ResultPanel', () => {
  it('has the title as a heading that takes the focus when the panel appears', () => {
    setup(win);
    const title = screen.getByRole('heading', { level: 1, name: 'Du vann mot Räven!' });
    expect(title).toHaveAttribute('tabindex', '-1');
    expect(title).toHaveFocus();
  });

  it('says how the game ended, and nothing else about it when there is no tip', () => {
    setup(win);
    expect(screen.getByText('Schackmatt på 4 drag. Snyggt jobbat!')).toBeInTheDocument();
    expect(screen.queryByTestId('tip')).not.toBeInTheDocument();
  });

  it('shows the tip in its own box when there is one', () => {
    setup({ ...win, kind: 'loss', tip: 'Räven gav schackmatt med damen.' });
    expect(screen.getByTestId('tip')).toHaveTextContent('Räven gav schackmatt med damen.');
  });

  it('has a picture that screen readers skip', () => {
    setup(win);
    expect(screen.queryByRole('img')).not.toBeInTheDocument();
    expect(screen.getByTestId('result-art')).toHaveAttribute('aria-hidden', 'true');
  });

  it('plays again with the same animal and the same colour, from a clean board', async () => {
    useGame.getState().newGame({ level: 3, plays: 'black' });
    useGame.getState().tryMove('e2', 'e4');
    setup(win);
    await userEvent.click(screen.getByRole('button', { name: 'Spela igen' }));
    expect(useGame.getState().opponent).toEqual({ level: 3, plays: 'black' });
    expect(useGame.getState().moves).toHaveLength(0);
  });

  it('plays again with the same friend, too', async () => {
    useGame.getState().newGame();
    useGame.getState().tryMove('e2', 'e4');
    setup({ kind: 'win', animal: null, title: 'Vit vann!', line: 'Schackmatt på 4 drag.' });
    await userEvent.click(screen.getByRole('button', { name: 'Spela igen' }));
    expect(useGame.getState().opponent).toBeNull();
    expect(useGame.getState().moves).toHaveLength(0);
  });

  it('does not bring the owl back for a rematch after the computer was swapped for a friend', async () => {
    useGame.getState().newGame({ level: 3, plays: 'black' }, { owlHelps: true });
    useGame.getState().playWithFriend();
    setup({ kind: 'win', animal: null, title: 'Vit vann!', line: 'Schackmatt på 4 drag.' });
    await userEvent.click(screen.getByRole('button', { name: 'Spela igen' }));
    expect(useGame.getState().opponent).toBeNull();
    expect(useGame.getState().owlHelps).toBe(false);
  });

  it('offers the suggested animal, which opens the setup screen with that animal chosen', async () => {
    setup(win);
    await userEvent.click(screen.getByRole('link', { name: 'Vågar du möta Björnen?' }));
    expect(screen.getByText('Välj motståndare {"opponent":4}')).toBeInTheDocument();
  });

  it('has no suggestion when there is none', () => {
    setup({ ...win, suggestion: undefined });
    expect(screen.queryByRole('link', { name: /Björnen/ })).not.toBeInTheDocument();
  });

  it('lets the child change opponent, leaving the setup screen as it was', async () => {
    setup(win);
    await userEvent.click(screen.getByRole('link', { name: 'Byt motståndare' }));
    expect(screen.getByText('Välj motståndare null')).toBeInTheDocument(); // nothing preselected
  });

  describe('Ångra', () => {
    /** A game that has really ended (fool's mate), as the result screen is only shown for one. */
    function finish(opponent: { level: 3; plays: 'white' | 'black' } | null, owlHelps: boolean) {
      const moves = [
        { from: 'f2', to: 'f3' },
        { from: 'e7', to: 'e5' },
        { from: 'g2', to: 'g4' },
        { from: 'd8', to: 'h4' },
      ] as const;
      useGame.setState({ started: true, opponent, owlHelps, moves, view: replay(moves).view });
    }

    it.each([
      ['win', 'Du vann mot Räven!'],
      ['loss', 'Räven vann'],
      ['draw', 'Remi'],
    ] as const)('is offered after a %s, with the switch on or off', (kind, title) => {
      for (const owlHelps of [true, false]) {
        finish({ level: 3, plays: 'white' }, owlHelps);
        const { unmount } = render(
          <MemoryRouter>
            <ResultPanel ending={{ kind, animal: 3, title, line: 'Bra match.' }} />
          </MemoryRouter>,
        );
        expect(screen.getByRole('button', { name: 'Ångra' })).not.toHaveAttribute('aria-disabled');
        unmount();
      }
    });

    it('takes the game back to before the mate, so there is no result any more', async () => {
      finish({ level: 3, plays: 'black' }, false);
      expect(useGame.getState().view.result.status).toBe('checkmate');
      setup(win);
      await userEvent.click(screen.getByRole('button', { name: 'Ångra' }));
      expect(useGame.getState().view.result.status).toBe('ongoing');
      expect(useGame.getState().moves).toHaveLength(2);
    });

    it('is a secondary button, so that Spela igen stays the one that stands out', () => {
      finish({ level: 3, plays: 'white' }, false);
      setup(win);
      const undo = screen.getByRole('button', { name: 'Ångra' });
      const again = screen.getByRole('button', { name: 'Spela igen' });
      expect(undo.className).toContain('border-2');
      expect(undo.className).not.toContain('bg-primary');
      expect(again.className).toContain('bg-primary');
    });
  });
});
