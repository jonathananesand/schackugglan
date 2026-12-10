import 'fake-indexeddb/auto';
import { Chess } from 'chess.js';
import { act, render, screen, waitFor, within } from '@testing-library/react';
import { IDBFactory } from 'fake-indexeddb';
import { MemoryRouter, Route, Routes } from 'react-router';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { useProgress } from '../lessons/progress-store';
import { useProfiles } from '../profiles/profiles-store';
import { useStickers } from '../stickers/stickers-store';
import { GameScreen } from './GameScreen';
import { replay, useGame, type Opponent, type PlayedMove } from './game-store';

vi.mock('./board/Board', () => ({ Board: () => <div data-testid="board" /> }));

// The computer answers with what the test queues: the first two moves of the fool's mate.
const engine = vi.hoisted(() => ({ choose: vi.fn(), hint: vi.fn() }));
vi.mock('./engine-player', () => ({ chooseEngineMove: engine.choose, hintEngine: engine.hint }));

function setup() {
  render(
    <MemoryRouter initialEntries={['/play']}>
      <Routes>
        <Route path="/play" element={<GameScreen />} />
      </Routes>
    </MemoryRouter>,
  );
}

const child = () => useGame.getState();
const move = (from: string, to: string) => act(() => void child().tryMove(from, to));

/** 1. f3 e5 2. g4 Qh4#, the child (Black) giving the mate. */
async function playFoolsMateAgainstTheComputer() {
  engine.choose.mockResolvedValueOnce('f2f3').mockResolvedValueOnce('g2g4');
  child().newGame({ level: 1, plays: 'white' });
  setup();
  await waitFor(() => expect(child().moves).toHaveLength(1));
  move('e7', 'e5');
  await waitFor(() => expect(child().moves).toHaveLength(3));
  move('d8', 'h4');
  expect(child().view.result.status).not.toBe('ongoing');
}

/** A game that was played to the end of `pgn` already, as the browser tests' hook does it. */
function showFinishedGame(pgn: string, opponent: Opponent | null) {
  const chess = new Chess();
  chess.loadPgn(pgn);
  const moves: PlayedMove[] = chess
    .history({ verbose: true })
    .map(({ from, to }) => ({ from, to }));
  useGame.setState({
    moves,
    view: replay(moves).view,
    started: true,
    opponent,
    orientation: opponent?.plays === 'white' ? 'black' : 'white',
  });
  setup();
}

const FOOLS_MATE = '1. f3 e5 2. g4 Qh4#';
const SCHOLARS_MATE = '1. e4 e5 2. Qh5 Nc6 3. Bc4 Nf6 4. Qxf7#';
// Sam Loyd's ten-move stalemate: Black cannot move and is not in check.
const STALEMATE =
  '1. e3 a5 2. Qh5 Ra6 3. Qxa5 h5 4. h4 Rah6 5. Qxc7 f6 6. Qxd7+ Kf7 7. Qxb7 Qd3 8. Qxb8 Qh7 9. Qxc8 Kg6 10. Qe6';

const newSticker = () => screen.getByTestId('new-stickers');

beforeEach(() => {
  globalThis.indexedDB = new IDBFactory();
  localStorage.clear();
  useProfiles.reset();
  useProgress.reset();
  useStickers.reset();
  useGame.setState(useGame.getInitialState(), true);
  engine.choose.mockReset();
});

describe('GameScreen: the first-game sticker', () => {
  it('goes to the playing profile when a game against the computer ends', async () => {
    await useProfiles.getState().load();
    const created = await useProfiles.getState().create({ name: 'Astrid', animal: 'katt' });
    if (!created.ok) throw new Error('no profile');
    await playFoolsMateAgainstTheComputer();
    await waitFor(() => expect(useStickers.getState().owned).toContain('first-game'));
    expect(useStickers.getState().profileId).toBe(created.profile.id);
  });

  it('is kept for this visit when nobody is playing', async () => {
    await playFoolsMateAgainstTheComputer();
    await waitFor(() => expect(useStickers.getState().owned).toContain('first-game'));
    expect(useStickers.getState().profileId).toBeNull();
  });

  it('is given for a loss and a draw too', async () => {
    showFinishedGame(FOOLS_MATE, { level: 4, plays: 'black' });
    await waitFor(() => expect(useStickers.getState().owned).toEqual(['first-game']));
  });

  it('is not given for a game for two on one device, or one that is still going', async () => {
    child().newGame();
    setup();
    for (const [from, to] of [
      ['f2', 'f3'],
      ['e7', 'e5'],
      ['g2', 'g4'],
      ['d8', 'h4'],
    ] as const) {
      move(from, to);
    }
    expect(child().view.result.status).not.toBe('ongoing');
    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 50));
    });
    expect(useStickers.getState().owned).toEqual([]);
  });
});

describe('GameScreen: the opponent stickers', () => {
  it('goes with the first-game sticker when the child (Black) mates the computer, and is told under the result', async () => {
    await playFoolsMateAgainstTheComputer();
    await waitFor(() =>
      expect(useStickers.getState().owned).toEqual(['first-game', 'beat-level-1']),
    );
    expect(screen.getByRole('heading', { name: 'Du vann mot Musen!' })).toBeVisible();
    await waitFor(() => expect(newSticker()).toHaveTextContent('Du slog Musen!'));
    expect(newSticker().querySelector('svg')).not.toBeNull();
  });

  it('is earned just as well when the child plays White', async () => {
    showFinishedGame(SCHOLARS_MATE, { level: 2, plays: 'black' });
    await waitFor(() =>
      expect(useStickers.getState().owned).toEqual(['first-game', 'beat-level-2']),
    );
    await waitFor(() => expect(newSticker()).toHaveTextContent('Du slog Kaninen!'));
  });

  it.each([
    [1, 'Du slog Musen!'],
    [2, 'Du slog Kaninen!'],
    [3, 'Du slog Räven!'],
    [4, 'Du slog Björnen!'],
    [5, 'Du slog Lejonet!'],
  ] as const)('is the one of level %s, and no other, for a win against it', async (level, name) => {
    showFinishedGame(FOOLS_MATE, { level, plays: 'white' });
    await waitFor(() =>
      expect(useStickers.getState().owned).toEqual(['first-game', `beat-level-${level}`]),
    );
    await waitFor(() => expect(newSticker()).toHaveTextContent(name));
  });

  it('is not given for a loss, and the result says nothing about stickers', async () => {
    showFinishedGame(FOOLS_MATE, { level: 3, plays: 'black' });
    await waitFor(() => expect(useStickers.getState().owned).toEqual(['first-game']));
    expect(screen.getByRole('heading', { name: 'Räven vann den här gången' })).toBeVisible();
    expect(within(newSticker()).queryByText(/Du slog/)).not.toBeInTheDocument();
  });

  it('is not given for a draw', async () => {
    showFinishedGame(STALEMATE, { level: 1, plays: 'black' });
    await waitFor(() => expect(useStickers.getState().owned).toEqual(['first-game']));
  });

  it('is not given in a game for two', async () => {
    showFinishedGame(SCHOLARS_MATE, null);
    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 50));
    });
    expect(useStickers.getState().owned).toEqual([]);
  });

  it('is told only the first time: winning against the same level again says nothing new', async () => {
    await useProfiles.getState().load();
    const created = await useProfiles.getState().create({ name: 'Astrid', animal: 'katt' });
    if (!created.ok) throw new Error('no profile');
    await useStickers.getState().award(created.profile.id, ['first-game', 'beat-level-5']);
    showFinishedGame(FOOLS_MATE, { level: 5, plays: 'white' });
    // Give the award time to finish, then check that nothing was announced.
    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 50));
    });
    expect(newSticker()).toBeEmptyDOMElement();
    expect(useStickers.getState().owned).toEqual(['first-game', 'beat-level-5']);
  });
});
