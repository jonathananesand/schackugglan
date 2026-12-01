import { describe, expect, it } from 'vitest';
import { gameResult } from './result';

describe('gameResult', () => {
  it('reports an ongoing game', () => {
    expect(gameResult({ fen: 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1' })).toEqual(
      {
        status: 'ongoing',
      },
    );
  });

  it('reports checkmate and who won', () => {
    expect(gameResult({ pgn: '1. f3 e5 2. g4 Qh4#' })).toEqual({
      status: 'checkmate',
      winner: 'b',
    });
    expect(gameResult({ fen: '7k/6Q1/6K1/8/8/8/8/8 b - - 0 1' })).toEqual({
      status: 'checkmate',
      winner: 'w',
    });
  });

  it('is not checkmate when the king in check can step away', () => {
    expect(gameResult({ fen: '7k/8/8/8/8/8/8/K6Q b - - 0 1' })).toEqual({ status: 'ongoing' });
  });

  it('reports stalemate as a draw', () => {
    expect(gameResult({ fen: '7k/5Q2/6K1/8/8/8/8/8 b - - 0 1' })).toEqual({
      status: 'draw',
      reason: 'stalemate',
    });
  });

  it('reports insufficient material as a draw', () => {
    expect(gameResult({ fen: '8/8/4k3/8/8/3K4/8/8 w - - 0 1' })).toEqual({
      status: 'draw',
      reason: 'insufficient-material',
    });
    expect(gameResult({ fen: '8/8/4k3/8/8/3KB3/8/8 w - - 0 1' })).toEqual({
      status: 'draw',
      reason: 'insufficient-material',
    });
  });

  it('is not a draw by insufficient material while a pawn or rook remains', () => {
    expect(gameResult({ fen: '8/8/4k3/8/8/3KR3/8/8 w - - 0 1' })).toEqual({ status: 'ongoing' });
    expect(gameResult({ fen: '8/8/4k3/8/8/3KP3/8/8 w - - 0 1' })).toEqual({ status: 'ongoing' });
  });

  it('reports the fifty-move rule at 100 half-moves, not before', () => {
    expect(gameResult({ fen: '8/8/4k3/8/8/3KR3/8/8 w - - 99 80' })).toEqual({ status: 'ongoing' });
    expect(gameResult({ fen: '8/8/4k3/8/8/3KR3/8/8 w - - 100 80' })).toEqual({
      status: 'draw',
      reason: 'fifty-move',
    });
  });

  it('reports threefold repetition from the move history, not from a FEN alone', () => {
    const twice = '1. Nf3 Nf6 2. Ng1 Ng8 3. Nf3 Nf6 4. Ng1';
    expect(gameResult({ pgn: twice })).toEqual({ status: 'ongoing' });
    expect(gameResult({ pgn: `${twice} Ng8` })).toEqual({
      status: 'draw',
      reason: 'threefold-repetition',
    });
  });

  it('prefers checkmate over the fifty-move rule', () => {
    expect(gameResult({ fen: '7k/6Q1/6K1/8/8/8/8/8 b - - 100 80' })).toEqual({
      status: 'checkmate',
      winner: 'w',
    });
  });

  it('throws on a malformed FEN or PGN rather than guessing', () => {
    expect(() => gameResult({ fen: 'not a fen' })).toThrow();
    expect(() => gameResult({ pgn: '1. e5' })).toThrow();
  });
});
