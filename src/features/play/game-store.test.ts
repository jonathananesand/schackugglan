import { Chess } from 'chess.js';
import { beforeEach, describe, expect, it } from 'vitest';
import { useGame } from './game-store';

const game = () => useGame.getState();

/** Plays "from to" pairs, expecting each to be accepted. */
function play(...moves: string[]) {
  for (const move of moves) {
    expect(game().tryMove(move.slice(0, 2), move.slice(2, 4)), move).toBe('moved');
  }
}

beforeEach(() => game().newGame());

describe('game store', () => {
  it('starts from the initial position with White to move', () => {
    expect(game().view.fen).toBe('rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1');
    expect(game().view.turn).toBe('white');
    expect(game().view.result).toEqual({ status: 'ongoing' });
    expect(game().view.lastMove).toBeUndefined();
  });

  it('plays a move and passes the turn', () => {
    play('e2e4');
    expect(game().view.turn).toBe('black');
    expect(game().view.lastMove).toEqual(['e2', 'e4']);
    expect(game().view.pgn).toContain('1. e4');
  });

  it('refuses illegal moves and leaves the game unchanged', () => {
    const before = game().view.fen;
    expect(game().tryMove('e2', 'e5')).toBe('illegal'); // too far
    expect(game().tryMove('e7', 'e5')).toBe('illegal'); // not White's piece
    expect(game().tryMove('e4', 'e5')).toBe('illegal'); // empty square
    expect(game().tryMove('zz', 'e5')).toBe('illegal'); // not a square
    expect(game().view.fen).toBe(before);
  });

  it("finishes with checkmate in Scholar's mate", () => {
    play('e2e4', 'e7e5', 'd1h5', 'b8c6', 'f1c4', 'g8f6', 'h5f7');
    expect(game().view.result).toEqual({ status: 'checkmate', winner: 'w' });
    expect(game().tryMove('a7', 'a6')).toBe('illegal'); // no moves after the game ends
  });

  it('castles on both wings', () => {
    play('e2e4', 'e7e5', 'g1f3', 'g8f6', 'f1c4', 'f8c5', 'e1g1', 'e8g8');
    const kingside = new Chess(game().view.fen);
    expect(kingside.get('g1')).toMatchObject({ type: 'k', color: 'w' });
    expect(kingside.get('f1')).toMatchObject({ type: 'r', color: 'w' });
    expect(kingside.get('g8')).toMatchObject({ type: 'k', color: 'b' });
    expect(kingside.get('f8')).toMatchObject({ type: 'r', color: 'b' });

    game().newGame();
    play('d2d4', 'd7d5', 'b1c3', 'b8c6', 'c1e3', 'c8e6', 'd1d2', 'd8d7', 'e1c1', 'e8c8');
    const queenside = new Chess(game().view.fen);
    expect(queenside.get('c1')).toMatchObject({ type: 'k', color: 'w' });
    expect(queenside.get('d1')).toMatchObject({ type: 'r', color: 'w' });
    expect(queenside.get('c8')).toMatchObject({ type: 'k', color: 'b' });
    expect(queenside.get('d8')).toMatchObject({ type: 'r', color: 'b' });
  });

  it('captures en passant', () => {
    play('e2e4', 'a7a6', 'e4e5', 'd7d5', 'e5d6');
    expect(game().view.fen.split(' ')[0]).toBe('rnbqkbnr/1pp1pppp/p2P4/8/8/8/PPPP1PPP/RNBQKBNR');
  });

  it('asks for a promotion piece instead of guessing', () => {
    play('h2h4', 'g7g5', 'h4g5', 'h7h6', 'g5h6', 'a7a6', 'h6h7', 'a6a5');
    const before = game().view.fen;
    expect(game().tryMove('h7', 'g8')).toBe('promotion');
    expect(game().view.fen).toBe(before); // nothing happened yet
    expect(game().tryMove('h7', 'g8', 'n')).toBe('moved');
    expect(game().view.fen.split(' ')[0]).toContain('N'); // a new white knight
    expect(game().view.lastMove).toEqual(['h7', 'g8']);
  });

  it('detects a draw by threefold repetition from the move history', () => {
    play('g1f3', 'g8f6', 'f3g1', 'f6g8', 'g1f3', 'g8f6', 'f3g1');
    expect(game().view.result).toEqual({ status: 'ongoing' });
    play('f6g8');
    expect(game().view.result).toEqual({ status: 'draw', reason: 'threefold-repetition' });
  });

  it('puts White at the bottom of a game for two, even after a game as Black', () => {
    game().newGame({ plays: 'white', level: 1 });
    expect(game().orientation).toBe('black');
    game().newGame();
    expect(game().orientation).toBe('white');
    expect(game().view.fen).toBe('rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1');
  });

  it('describes the last move for announcements', () => {
    play('e2e4', 'd7d5', 'e4d5');
    expect(game().view.last).toMatchObject({
      color: 'w',
      piece: 'p',
      from: 'e4',
      to: 'd5',
      captured: 'p',
    });
  });
});

describe('captured pieces', () => {
  it('starts empty for both sides', () => {
    expect(game().view.captured).toEqual({ white: [], black: [] });
  });

  it('lists what each side has taken, in the order it was taken', () => {
    // White takes a pawn, Black takes the pawn back, White takes a knight with the queen.
    play('e2e4', 'd7d5', 'e4d5', 'd8d5', 'b1c3', 'd5a5', 'c3a4', 'a5a4');
    expect(game().view.captured).toEqual({ white: ['p'], black: ['p', 'n'] });
  });

  it('counts a pawn taken en passant', () => {
    play('e2e4', 'a7a6', 'e4e5', 'd7d5', 'e5d6');
    expect(game().view.captured).toEqual({ white: ['p'], black: [] });
  });

  it('counts the piece taken by a promoting pawn, and nothing for the promotion itself', () => {
    play('h2h4', 'g7g5', 'h4g5', 'h7h6', 'g5h6', 'a7a6', 'h6h7', 'a6a5');
    expect(game().view.captured).toEqual({ white: ['p', 'p'], black: [] });
    expect(game().tryMove('h7', 'g8', 'q')).toBe('moved');
    expect(game().view.captured).toEqual({ white: ['p', 'p', 'n'], black: [] });
  });

  it('starts again with a new game', () => {
    play('e2e4', 'd7d5', 'e4d5');
    game().newGame();
    expect(game().view.captured).toEqual({ white: [], black: [] });
  });
});

describe('a game having been started', () => {
  it('is not the case until someone starts one', () => {
    expect(useGame.getInitialState().started).toBe(false);
  });

  it('is the case after a new game, against the computer or a friend', () => {
    useGame.getState().newGame({ level: 2, plays: 'black' });
    expect(useGame.getState().started).toBe(true);
    useGame.setState(useGame.getInitialState(), true);
    useGame.getState().newGame();
    expect(useGame.getState().started).toBe(true);
  });
});

describe('game store: Ugglan hjälper mig', () => {
  it('is off unless a game is started with it on', () => {
    expect(useGame.getInitialState().owlHelps).toBe(false);
    game().newGame();
    expect(game().owlHelps).toBe(false);
    game().newGame(null, { owlHelps: true });
    expect(game().owlHelps).toBe(true);
  });

  it('is decided by every new game, so the next game does not inherit it', () => {
    game().newGame({ plays: 'black', level: 2 }, { owlHelps: true });
    expect(game().owlHelps).toBe(true);
    game().newGame({ plays: 'black', level: 2 });
    expect(game().owlHelps).toBe(false);
  });

  it('goes off when the computer is swapped for a friend mid-game: a game for two has no owl', () => {
    game().newGame({ plays: 'black', level: 2 }, { owlHelps: true });
    game().playWithFriend();
    expect(game().owlHelps).toBe(false);
  });
});
