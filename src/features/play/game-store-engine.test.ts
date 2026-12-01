import { Chess } from 'chess.js';
import { beforeEach, describe, expect, it } from 'vitest';
import { chooseMove } from '../../engine/choose-move';
import { EngineError } from '../../engine/engine';
import { FakeEngine } from '../../engine/fake-engine';
import { seededRng } from '../../engine/rng';
import { useGame, type MoveChooser } from './game-store';

const game = () => useGame.getState();

/** The opponent as the app builds it: the real chooser over a fake engine that plays the first legal move. */
const firstLegalMove: MoveChooser = (fen, level) =>
  chooseMove(new FakeEngine(), fen, { ...level, mistakeChance: 0 }, seededRng(1));

const WHITE_HUMAN = { level: 1, plays: 'black' } as const;
const BLACK_HUMAN = { level: 1, plays: 'white' } as const;

beforeEach(() => game().newGame());

describe('playing against the engine', () => {
  it('replies to the child’s move and hands the turn back', async () => {
    game().newGame(WHITE_HUMAN);
    expect(game().tryMove('e2', 'e4')).toBe('moved');

    await game().requestEngineMove(firstLegalMove);

    expect(game().view.turn).toBe('white');
    expect(game().moves).toHaveLength(2);
    expect(game().thinking).toBe(false);
  });

  it('turns the board for a child who plays Black, and lets the engine open', async () => {
    game().newGame(BLACK_HUMAN);
    expect(game().orientation).toBe('black');

    await game().requestEngineMove(firstLegalMove);

    expect(game().moves).toHaveLength(1);
    expect(game().view.turn).toBe('black');
  });

  it('keeps the child from moving the engine’s pieces', () => {
    game().newGame(BLACK_HUMAN); // the engine is White and to move
    expect(game().tryMove('e2', 'e4')).toBe('illegal');
    game().newGame(WHITE_HUMAN);
    game().tryMove('e2', 'e4');
    expect(game().tryMove('e7', 'e5')).toBe('illegal'); // Black is the engine
  });

  it('says it is thinking while it waits for the engine', async () => {
    game().newGame(WHITE_HUMAN);
    game().tryMove('e2', 'e4');
    let answer!: (move: string) => void;
    const pending = game().requestEngineMove(() => new Promise((resolve) => (answer = resolve)));

    expect(game().thinking).toBe(true);
    answer('e7e5');
    await pending;
    expect(game().thinking).toBe(false);
    expect(game().view.lastMove).toEqual(['e7', 'e5']);
  });

  it('asks the engine once however often the screen asks', async () => {
    game().newGame(WHITE_HUMAN);
    game().tryMove('e2', 'e4');
    let asked = 0;
    const choose: MoveChooser = async () => {
      asked += 1;
      return 'e7e5';
    };
    await Promise.all([game().requestEngineMove(choose), game().requestEngineMove(choose)]);
    expect(asked).toBe(1);
  });

  it('does nothing in a game for two, on the child’s turn, or after the game ends', async () => {
    const mustNotAsk: MoveChooser = async () => {
      throw new Error('must not be asked');
    };
    await game().requestEngineMove(mustNotAsk); // a game for two

    game().newGame(WHITE_HUMAN);
    await game().requestEngineMove(mustNotAsk); // the child's turn

    // Scholar's mate: the game is over with the engine (Black) "to move".
    const engineMoves = ['e7e5', 'b8c6', 'g8f6'];
    for (const [i, move] of ['e2e4', 'd1h5', 'f1c4'].entries()) {
      game().tryMove(move.slice(0, 2), move.slice(2, 4));
      await game().requestEngineMove(async () => engineMoves[i]!);
    }
    game().tryMove('h5', 'f7');
    expect(game().view.result.status).toBe('checkmate');
    await game().requestEngineMove(mustNotAsk);
    expect(game().engineFailed).toBe(false);
  });

  it('throws away an answer that arrives after a new game has started', async () => {
    game().newGame(WHITE_HUMAN);
    game().tryMove('e2', 'e4');
    let answer!: (move: string) => void;
    const stale = game().requestEngineMove(() => new Promise((resolve) => (answer = resolve)));

    game().newGame(WHITE_HUMAN);
    answer('e7e5');
    await stale;

    expect(game().moves).toHaveLength(0);
    expect(game().view.fen).toBe('rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1');
    expect(game().thinking).toBe(false);
  });

  it('plays a promotion the engine chooses', async () => {
    game().newGame(BLACK_HUMAN); // the engine is White
    const engineMoves = ['h2h4', 'h4g5', 'g5h6', 'h6h7', 'h7g8q'];
    const childMoves = ['g7g5', 'h7h6', 'a7a6', 'a6a5'];
    for (const [i, move] of engineMoves.entries()) {
      await game().requestEngineMove(async () => move);
      const reply = childMoves[i];
      if (reply) game().tryMove(reply.slice(0, 2), reply.slice(2, 4));
    }
    expect(new Chess(game().view.fen).get('g8')).toMatchObject({ type: 'q', color: 'w' });
  });
});

describe('when the engine fails', () => {
  it('stops with a failure the screen can show, and does not ask again by itself', async () => {
    game().newGame(WHITE_HUMAN);
    game().tryMove('e2', 'e4');
    let asked = 0;
    const failing: MoveChooser = async () => {
      asked += 1;
      throw new EngineError('crashed');
    };

    await game().requestEngineMove(failing);
    await game().requestEngineMove(failing);

    expect(game().engineFailed).toBe(true);
    expect(game().thinking).toBe(false);
    expect(asked).toBe(1);
    expect(game().moves).toHaveLength(1);
  });

  it('plays on after the child tries again', async () => {
    game().newGame(WHITE_HUMAN);
    game().tryMove('e2', 'e4');
    await game().requestEngineMove(async () => {
      throw new EngineError('timeout');
    });

    game().retryEngine();
    expect(game().engineFailed).toBe(false);
    await game().requestEngineMove(async () => 'e7e5');

    expect(game().moves).toHaveLength(2);
  });

  it('treats an illegal move from the engine as a failure, not a move', async () => {
    game().newGame(WHITE_HUMAN);
    game().tryMove('e2', 'e4');
    await game().requestEngineMove(async () => 'e7e3');
    expect(game().engineFailed).toBe(true);
    expect(game().moves).toHaveLength(1);
  });

  it('lets the child carry on the same game with a friend', async () => {
    game().newGame(WHITE_HUMAN);
    game().tryMove('e2', 'e4');
    await game().requestEngineMove(async () => {
      throw new EngineError('crashed');
    });

    game().playWithFriend();

    expect(game().opponent).toBeNull();
    expect(game().engineFailed).toBe(false);
    expect(game().tryMove('e7', 'e5')).toBe('moved'); // Black can now be moved by hand
  });
});
