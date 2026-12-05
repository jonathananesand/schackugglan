import { act, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import i18n from '../../i18n';
import { GameScreen } from './GameScreen';
import { useProfiles } from '../profiles/profiles-store';
import { replay, useGame } from './game-store';

// The board needs a real browser (chessground measures and animates); these tests are about the screen.
vi.mock('./board/Board', () => ({ Board: () => <div data-testid="board" /> }));

// No real engine here: the computer's answer is whatever a test lets it be.
const engine = vi.hoisted(() => ({ choose: vi.fn() }));
vi.mock('./engine-player', () => ({ chooseEngineMove: engine.choose }));

afterEach(() => i18n.changeLanguage('sv'));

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

const bar = (name: string) => screen.getByRole('group', { name });

describe('GameScreen: player bars against the computer', () => {
  beforeEach(() => {
    useGame.setState(useGame.getInitialState(), true);
    engine.choose.mockReset();
    // The Fox plays Black and takes its time, so a test sees the child's side of things.
    engine.choose.mockReturnValue(new Promise(() => {}));
    useGame.getState().newGame({ level: 3, plays: 'black' });
  });

  it('shows the animal above the board and the child below, with colour and strength', () => {
    setup();
    const fox = bar('Räven');
    const you = bar('Du');
    // Above the board, then the board, then the child.
    expect(fox.compareDocumentPosition(screen.getByTestId('board'))).toBe(
      Node.DOCUMENT_POSITION_FOLLOWING,
    );
    expect(screen.getByTestId('board').compareDocumentPosition(you)).toBe(
      Node.DOCUMENT_POSITION_FOLLOWING,
    );
    expect(within(fox).getByText('Svart')).toBeInTheDocument();
    expect(within(you).getByText('Vit')).toBeInTheDocument();
    expect(fox.querySelectorAll('[data-filled="true"]')).toHaveLength(3);
    expect(you.querySelectorAll('[data-filled]')).toHaveLength(0);
  });

  it('has no owl, no speech bubble and no menu button', () => {
    setup();
    expect(screen.queryByTestId('owl')).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Meny' })).not.toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 1, name: 'Spela' })).toBeInTheDocument();
  });

  it('says Din tur on the child’s bar while it is the child’s turn, and never on the animal’s', async () => {
    setup();
    expect(within(bar('Du')).getByText('Din tur')).toBeInTheDocument();
    expect(within(bar('Räven')).queryByText('Din tur')).not.toBeInTheDocument();
    act(() => void useGame.getState().tryMove('e2', 'e4'));
    expect(within(bar('Du')).queryByText('Din tur')).not.toBeInTheDocument();
    expect(within(bar('Räven')).queryByText('Din tur')).not.toBeInTheDocument();
  });

  it('marks whoever is to move as the current player', () => {
    setup();
    const current = (name: string) => bar(name).getAttribute('aria-current');
    expect(current('Du')).toBe('true');
    expect(current('Räven')).toBeNull();
    act(() => void useGame.getState().tryMove('e2', 'e4'));
    expect(current('Du')).toBeNull();
    expect(current('Räven')).toBe('true');
  });
});

describe('GameScreen: the active profile in the bars', () => {
  const astrid = { id: 1, name: 'Astrid', animal: 'katt', createdAt: 0 };
  const nobody = { status: 'ready' as const, profiles: [astrid], activeId: null };

  beforeEach(() => {
    useGame.setState(useGame.getInitialState(), true);
    useProfiles.reset();
    engine.choose.mockReset();
    engine.choose.mockReturnValue(new Promise(() => {}));
  });
  afterEach(() => useProfiles.reset());

  it('shows the name and animal of the active profile on the child’s bar, against the computer', () => {
    useProfiles.setState({ ...nobody, activeId: 1 });
    useGame.getState().newGame({ level: 3, plays: 'black' });
    setup();
    const you = bar('Astrid');
    expect(you.querySelector('[data-animal="katt"]')).not.toBeNull();
    expect(within(you).getByText('Din tur')).toBeInTheDocument();
    expect(screen.queryByRole('group', { name: 'Du' })).not.toBeInTheDocument();
    // The animal's bar is as it was.
    expect(bar('Räven').querySelector('[data-animal]')).toBeNull();
  });

  it('says Du with the plain figure when nobody is active', () => {
    useProfiles.setState(nobody);
    useGame.getState().newGame({ level: 3, plays: 'black' });
    setup();
    expect(bar('Du').querySelector('[data-animal]')).toBeNull();
    expect(bar('Du').querySelector('[data-icon="figur"]')).not.toBeNull();
  });

  it('uses the new name when the profile is renamed', () => {
    useProfiles.setState({ ...nobody, activeId: 1 });
    useGame.getState().newGame({ level: 3, plays: 'black' });
    setup();
    act(() => useProfiles.setState({ profiles: [{ ...astrid, name: 'Astrid B' }] }));
    expect(bar('Astrid B')).toBeInTheDocument();
  });

  it('puts the active profile on the bottom bar and Kompis on the other, for two people sharing the screen', () => {
    useProfiles.setState({ ...nobody, activeId: 1 });
    useGame.getState().newGame();
    setup();
    const you = bar('Astrid');
    expect(you.querySelector('[data-animal="katt"]')).not.toBeNull();
    expect(within(you).getByText('Vit')).toBeInTheDocument();
    const friend = bar('Kompis');
    expect(friend.querySelector('[data-animal]')).toBeNull();
    expect(within(friend).getByText('Svart')).toBeInTheDocument();
    expect(screen.queryByRole('group', { name: 'Vit' })).not.toBeInTheDocument();
    expect(document.querySelectorAll('[data-animal]')).toHaveLength(1);
  });

  it('keeps Vit and Svart for two people sharing the screen when nobody is active', () => {
    useProfiles.setState(nobody);
    useGame.getState().newGame();
    setup();
    expect(bar('Vit')).toBeInTheDocument();
    expect(bar('Svart')).toBeInTheDocument();
    expect(screen.queryByRole('group', { name: 'Kompis' })).not.toBeInTheDocument();
  });
});

describe('GameScreen: what the bars say about the game', () => {
  beforeEach(() => {
    useGame.setState(useGame.getInitialState(), true);
    engine.choose.mockReset();
    engine.choose.mockReturnValue(new Promise(() => {}));
  });

  const line = (name: string) => bar(name).querySelector('p[aria-live]')?.textContent;

  it('shows the player who just moved what they did, and the other nothing', () => {
    useGame.getState().newGame({ level: 3, plays: 'black' });
    setup();
    expect(line('Du')).toBe('');
    expect(line('Räven')).toBe('');
    act(() => void useGame.getState().tryMove('g1', 'f3'));
    expect(line('Du')).toBe('Du: Flyttade springaren till f3');
    expect(line('Räven')).not.toContain('Flyttade');
  });

  it('says Tänker on the animal’s bar while it works out its move, instead of a move line', async () => {
    useGame.getState().newGame({ level: 3, plays: 'black' });
    setup();
    act(() => void useGame.getState().tryMove('e2', 'e4'));
    expect(await within(bar('Räven')).findByText('Tänker')).toBeInTheDocument();
    expect(line('Räven')).toBe('Tänker');
  });

  it('lets the child hear the animal’s move, and gives the turn back', async () => {
    engine.choose.mockResolvedValue('e7e5');
    useGame.getState().newGame({ level: 3, plays: 'black' });
    setup();
    act(() => void useGame.getState().tryMove('e2', 'e4'));
    await waitFor(() => expect(line('Räven')).toBe('Räven: Flyttade bonden till e5'));
    expect(within(bar('Räven')).queryByText('Tänker')).not.toBeInTheDocument();
    expect(within(bar('Du')).getByText('Din tur')).toBeInTheDocument();
  });

  it('names what each side has taken, biggest first', () => {
    useGame.getState().newGame();
    setup();
    // White takes a pawn and Black takes a pawn and then a knight, with the queen.
    act(() => {
      for (const [from, to] of [
        ['e2', 'e4'],
        ['d7', 'd5'],
        ['e4', 'd5'],
        ['d8', 'd5'],
        ['b1', 'c3'],
        ['d5', 'a5'],
        ['c3', 'a4'],
        ['a5', 'a4'],
      ] as const) {
        useGame.getState().tryMove(from, to);
      }
    });
    expect(within(bar('Vit')).getByRole('img')).toHaveAccessibleName('Vit har tagit: en bonde');
    expect(within(bar('Svart')).getByRole('img')).toHaveAccessibleName(
      'Svart har tagit: en springare och en bonde',
    );
  });

  it('shows no captured pieces before anything is taken', () => {
    useGame.getState().newGame();
    setup();
    expect(screen.queryByRole('img')).not.toBeInTheDocument();
  });

  it('says it in English too', async () => {
    await i18n.changeLanguage('en');
    useGame.getState().newGame({ level: 3, plays: 'black' });
    setup();
    act(() => void useGame.getState().tryMove('e2', 'e4'));
    expect(line('You')).toBe('You: Moved the pawn to e4');
    expect(await within(bar('The fox')).findByText('Thinking')).toBeInTheDocument();
  });
});

describe('GameScreen: a game for two', () => {
  beforeEach(() => {
    useGame.setState(useGame.getInitialState(), true);
    useGame.getState().newGame();
  });

  it('has a bar for Vit at the bottom and Svart above, and no colour chips', () => {
    setup();
    expect(screen.getByTestId('board').compareDocumentPosition(bar('Vit'))).toBe(
      Node.DOCUMENT_POSITION_FOLLOWING,
    );
    expect(bar('Svart').compareDocumentPosition(screen.getByTestId('board'))).toBe(
      Node.DOCUMENT_POSITION_FOLLOWING,
    );
    expect(within(bar('Vit')).getAllByText('Vit')).toHaveLength(1);
    expect(bar('Svart').querySelectorAll('[data-filled]')).toHaveLength(0);
  });

  it('says Din tur on whichever side is to move', () => {
    setup();
    expect(within(bar('Vit')).getByText('Din tur')).toBeInTheDocument();
    expect(within(bar('Svart')).queryByText('Din tur')).not.toBeInTheDocument();
    act(() => void useGame.getState().tryMove('e2', 'e4'));
    expect(within(bar('Svart')).getByText('Din tur')).toBeInTheDocument();
    expect(within(bar('Vit')).queryByText('Din tur')).not.toBeInTheDocument();
  });

  it('shows no turn once the game is over, and the mating player’s last move', () => {
    setup();
    act(playFoolsMate);
    expect(screen.queryByText('Din tur')).not.toBeInTheDocument();
    expect(bar('Vit')).not.toHaveAttribute('aria-current');
    expect(bar('Svart')).not.toHaveAttribute('aria-current');
    expect(bar('Svart')).toHaveTextContent('Svart: Flyttade damen till h4. Schackmatt');
  });
});

describe('GameScreen: the computer cannot answer', () => {
  it('keeps the alert, with its buttons, under the child’s bar', async () => {
    useGame.setState(useGame.getInitialState(), true);
    engine.choose.mockReset();
    engine.choose.mockRejectedValue(new Error('no engine'));
    useGame.getState().newGame({ level: 3, plays: 'white' });
    setup();
    const alert = await screen.findByRole('alert');
    expect(alert).toHaveTextContent('Ugglan kunde inte svara');
    expect(bar('Du').compareDocumentPosition(alert)).toBe(Node.DOCUMENT_POSITION_FOLLOWING);
    expect(within(bar('Du')).queryByText('Din tur')).not.toBeInTheDocument();
    expect(within(bar('Räven')).queryByText('Tänker')).not.toBeInTheDocument();
    await userEvent.click(within(alert).getByRole('button', { name: 'Spela med en kompis' }));
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    expect(screen.getByRole('group', { name: 'Vit' })).toBeInTheDocument();
  });
});

/** jsdom has no media queries: say whether the screen is wide enough for the result beside the board. */
function wideScreen(wide: boolean) {
  vi.stubGlobal('matchMedia', (media: string) => ({
    matches: wide,
    media,
    addEventListener: () => {},
    removeEventListener: () => {},
  }));
}

describe('GameScreen: the result', () => {
  beforeEach(() => {
    useGame.setState(useGame.getInitialState(), true);
    useGame.getState().newGame();
  });
  afterEach(() => vi.unstubAllGlobals());

  const title = () => screen.queryByRole('heading', { level: 1, name: 'Svart vann!' });

  it('appears when the game ends, with the title in focus, and no dialog', () => {
    setup();
    expect(screen.queryByRole('heading', { name: 'Svart vann!' })).not.toBeInTheDocument();
    act(playFoolsMate);
    expect(title()).toHaveFocus();
    expect(screen.getByText('Schackmatt på 2 drag.')).toBeInTheDocument();
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    // The board screen's own hidden heading makes way: the page has one h1.
    expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1);
  });

  it('tells a loss to an animal from the animal’s side, with a tip', () => {
    useGame.getState().newGame({ level: 2, plays: 'black' });
    setup();
    const moves = ['f2f3', 'e7e5', 'g2g4', 'd8h4'].map((uci) => ({
      from: uci.slice(0, 2) as 'a1',
      to: uci.slice(2) as 'a1',
    }));
    act(() => useGame.setState({ moves, view: replay(moves).view }));
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(
      'Kaninen vann den här gången',
    );
    expect(screen.getByTestId('tip')).toHaveTextContent('med damen');
  });

  it('is gone once the child plays again, and the board is a fresh one', async () => {
    setup();
    act(playFoolsMate);
    await userEvent.click(screen.getByRole('button', { name: 'Spela igen' }));
    expect(title()).not.toBeInTheDocument();
    expect(useGame.getState().moves).toHaveLength(0);
    expect(screen.getByRole('heading', { level: 1, name: 'Spela' })).toBeInTheDocument();
  });

  it('leads to the setup screen when the child wants another opponent', async () => {
    setup();
    act(playFoolsMate);
    await userEvent.click(screen.getByRole('link', { name: 'Byt motståndare' }));
    expect(screen.getByText('Välj motståndare')).toBeInTheDocument();
  });

  it('shows the finished game, not the setup screen, when the child returns to one', () => {
    playFoolsMate();
    setup();
    expect(screen.getByTestId('board')).toBeInTheDocument();
    expect(title()).toBeInTheDocument();
  });

  describe('on a narrow screen, as a sheet', () => {
    beforeEach(() => wideScreen(false));

    it('folds away with Visa brädet and comes back with Visa resultat, which takes the focus', async () => {
      setup();
      act(playFoolsMate);
      await userEvent.click(screen.getByRole('button', { name: 'Visa brädet' }));
      expect(screen.getByRole('button', { name: 'Visa resultat' })).toHaveFocus();
      expect(title()).not.toBeInTheDocument();
      // The small bar keeps the title next to the button.
      expect(screen.getByRole('button', { name: 'Visa resultat' }).parentElement).toHaveTextContent(
        'Svart vann!',
      );
      await userEvent.click(screen.getByRole('button', { name: 'Visa resultat' }));
      expect(title()).toHaveFocus();
    });

    it('folds away with Escape', async () => {
      setup();
      act(playFoolsMate);
      await userEvent.keyboard('{Escape}');
      expect(title()).not.toBeInTheDocument();
      expect(screen.getByRole('button', { name: 'Visa resultat' })).toBeInTheDocument();
    });

    it('does not close by itself', () => {
      vi.useFakeTimers();
      try {
        setup();
        act(playFoolsMate);
        act(() => vi.advanceTimersByTime(60_000));
        expect(title()).toBeInTheDocument();
      } finally {
        vi.useRealTimers();
      }
    });
  });

  describe('on a wide screen, as a panel beside the board', () => {
    beforeEach(() => wideScreen(true));

    it('has nothing to fold away, so Escape and the sheet buttons are not there', async () => {
      setup();
      act(playFoolsMate);
      expect(screen.queryByRole('button', { name: 'Visa brädet' })).not.toBeInTheDocument();
      await userEvent.keyboard('{Escape}');
      expect(title()).toBeInTheDocument();
    });
  });
});
