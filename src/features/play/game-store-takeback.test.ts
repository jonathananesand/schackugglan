import { beforeEach, describe, expect, it } from 'vitest';
import { canTakeBack, replay, useGame, type MoveChooser } from './game-store';

const game = () => useGame.getState();

const WHITE_HUMAN = { level: 1, plays: 'black' } as const;
const BLACK_HUMAN = { level: 1, plays: 'white' } as const;
const reply =
  (uci: string): MoveChooser =>
  () =>
    Promise.resolve(uci);

beforeEach(() => game().newGame());

describe('takeBack in a game against the computer', () => {
  it('undoes the whole pair when the computer has answered', async () => {
    game().newGame(WHITE_HUMAN);
    game().tryMove('e2', 'e4');
    await game().requestEngineMove(reply('e7e5'));
    game().tryMove('g1', 'f3');
    await game().requestEngineMove(reply('b8c6'));
    expect(game().moves).toHaveLength(4);

    game().takeBack();

    expect(game().moves.map((m) => m.to)).toEqual(['e4', 'e5']);
    expect(game().view.fen).toBe(replay(game().moves).view.fen);
    expect(game().view.turn).toBe('white');
    expect(game().view.lastMove).toEqual(['e7', 'e5']);
  });

  it('undoes only the child’s move when the computer has not answered yet', () => {
    game().newGame(WHITE_HUMAN);
    game().tryMove('e2', 'e4');
    game().takeBack();
    expect(game().moves).toHaveLength(0);
    expect(game().view.turn).toBe('white');
  });

  it('is unlimited, down to the start', async () => {
    game().newGame(WHITE_HUMAN);
    game().tryMove('e2', 'e4');
    await game().requestEngineMove(reply('e7e5'));
    game().tryMove('d2', 'd4');
    await game().requestEngineMove(reply('e5d4'));
    game().takeBack();
    expect(game().moves).toHaveLength(2);
    game().takeBack();
    expect(game().moves).toHaveLength(0);
    game().takeBack();
    expect(game().moves).toHaveLength(0);
  });

  it('does nothing when only the computer’s opening move has been played', async () => {
    game().newGame(BLACK_HUMAN);
    await game().requestEngineMove(reply('e2e4'));
    const before = game().moves;
    game().takeBack();
    expect(game().moves).toBe(before);
  });

  it('keeps the computer’s opening move when the child takes back their first', async () => {
    game().newGame(BLACK_HUMAN);
    await game().requestEngineMove(reply('e2e4'));
    game().tryMove('e7', 'e5');
    await game().requestEngineMove(reply('g1f3'));
    game().takeBack();
    expect(game().moves.map((m) => m.to)).toEqual(['e4']);
    expect(game().view.turn).toBe('black');
  });

  it('does nothing before the first move and after newGame', () => {
    game().newGame(WHITE_HUMAN);
    const before = game().moves;
    game().takeBack();
    expect(game().moves).toBe(before);
  });

  it('works on a game the child lost: undoes the child’s move and the mate that answered it', async () => {
    game().newGame(WHITE_HUMAN);
    game().tryMove('f2', 'f3');
    await game().requestEngineMove(reply('e7e5'));
    game().tryMove('g2', 'g4');
    await game().requestEngineMove(reply('d8h4'));
    expect(game().view.result.status).toBe('checkmate');
    expect(canTakeBack(game())).toBe(true);

    game().takeBack();

    expect(game().moves.map((m) => m.to)).toEqual(['f3', 'e5']);
    expect(game().view.result.status).toBe('ongoing');
    expect(game().view.turn).toBe('white');
    expect(game().tryMove('d2', 'd4')).toBe('moved');
  });

  it('works on a game the child won: undoes only the move that ended it', async () => {
    game().newGame(BLACK_HUMAN);
    await game().requestEngineMove(reply('f2f3'));
    game().tryMove('e7', 'e5');
    await game().requestEngineMove(reply('g2g4'));
    game().tryMove('d8', 'h4');
    expect(game().view.result.status).toBe('checkmate');

    game().takeBack();

    expect(game().moves.map((m) => m.to)).toEqual(['f3', 'e5', 'g4']);
    expect(game().view.result.status).toBe('ongoing');
    expect(game().view.turn).toBe('black');
    expect(game().thinking).toBe(false);
  });

  it('lets the computer answer again after a takeback from a finished game', async () => {
    game().newGame(WHITE_HUMAN);
    game().tryMove('f2', 'f3');
    await game().requestEngineMove(reply('e7e5'));
    game().tryMove('g2', 'g4');
    await game().requestEngineMove(reply('d8h4'));
    game().takeBack();
    game().tryMove('g2', 'g3');
    await game().requestEngineMove(reply('d7d6'));
    expect(game().moves.map((m) => m.to)).toEqual(['f3', 'e5', 'g3', 'd6']);
  });

  it('throws away an answer from the computer that arrives after the takeback', async () => {
    game().newGame(WHITE_HUMAN);
    game().tryMove('e2', 'e4');
    let answer!: (move: string) => void;
    const pending = game().requestEngineMove(() => new Promise((resolve) => (answer = resolve)));
    expect(game().thinking).toBe(true);

    game().takeBack();
    expect(game().thinking).toBe(false);
    answer('e7e5');
    await pending;

    expect(game().moves).toHaveLength(0);
    expect(game().view.turn).toBe('white');
    expect(game().thinking).toBe(false);
    expect(game().engineFailed).toBe(false);
  });

  it('lets the computer answer a move played again after a takeback', async () => {
    game().newGame(WHITE_HUMAN);
    game().tryMove('e2', 'e4');
    let late!: (move: string) => void;
    const stale = game().requestEngineMove(() => new Promise((resolve) => (late = resolve)));
    game().takeBack();
    game().tryMove('d2', 'd4');
    await game().requestEngineMove(reply('d7d5'));
    late('e7e5');
    await stale;
    expect(game().moves.map((m) => m.to)).toEqual(['d4', 'd5']);
  });

  it('clears a failed engine, because the computer is no longer to move', async () => {
    game().newGame(WHITE_HUMAN);
    game().tryMove('e2', 'e4');
    await game().requestEngineMove(() => Promise.reject(new Error('boom')));
    expect(game().engineFailed).toBe(true);
    game().takeBack();
    expect(game().engineFailed).toBe(false);
    expect(game().moves).toHaveLength(0);
  });
});

describe('takeBack in a game for two', () => {
  it('works on a finished game, one move back', () => {
    game().newGame(null);
    for (const [from, to] of [
      ['f2', 'f3'],
      ['e7', 'e5'],
      ['g2', 'g4'],
      ['d8', 'h4'],
    ] as const) {
      game().tryMove(from, to);
    }
    expect(game().view.result.status).toBe('checkmate');
    game().takeBack();
    expect(game().moves.map((m) => m.to)).toEqual(['f3', 'e5', 'g4']);
    expect(game().view.result.status).toBe('ongoing');
    expect(game().view.turn).toBe('black');
    expect(game().tryMove('d8', 'h4')).toBe('moved');
  });

  it('undoes one move at a time', () => {
    game().newGame(null);
    game().tryMove('e2', 'e4');
    game().tryMove('e7', 'e5');
    game().takeBack();
    expect(game().moves.map((m) => m.to)).toEqual(['e4']);
    expect(game().view.turn).toBe('black');
    game().takeBack();
    expect(game().moves).toHaveLength(0);
    game().takeBack();
    expect(game().moves).toHaveLength(0);
  });
});

describe('canTakeBack', () => {
  it('says whether takeBack would do anything', () => {
    game().newGame(WHITE_HUMAN);
    expect(canTakeBack(game())).toBe(false);
    game().tryMove('e2', 'e4');
    expect(canTakeBack(game())).toBe(true);
    game().takeBack();
    expect(canTakeBack(game())).toBe(false);
  });
});
