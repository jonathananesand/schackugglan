import 'fake-indexeddb/auto';
import { act, render, waitFor } from '@testing-library/react';
import { IDBFactory } from 'fake-indexeddb';
import { MemoryRouter, Route, Routes } from 'react-router';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { useProgress } from '../lessons/progress-store';
import { useProfiles } from '../profiles/profiles-store';
import { useStickers } from '../stickers/stickers-store';
import { GameScreen } from './GameScreen';
import { useGame } from './game-store';

vi.mock('./board/Board', () => ({ Board: () => <div data-testid="board" /> }));

// The computer plays White and answers with what the test queues: the first two moves of the fool's mate.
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
  it('goes to the playing profile when a game against the computer ends, whatever the result', async () => {
    await useProfiles.getState().load();
    const created = await useProfiles.getState().create({ name: 'Astrid', animal: 'katt' });
    if (!created.ok) throw new Error('no profile');
    await playFoolsMateAgainstTheComputer();
    await waitFor(() => expect(useStickers.getState().owned).toEqual(['first-game']));
    expect(useStickers.getState().profileId).toBe(created.profile.id);
  });

  it('is kept for this visit when nobody is playing', async () => {
    await playFoolsMateAgainstTheComputer();
    await waitFor(() => expect(useStickers.getState().owned).toEqual(['first-game']));
    expect(useStickers.getState().profileId).toBeNull();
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
