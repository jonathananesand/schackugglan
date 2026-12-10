import { describe, expect, it } from 'vitest';
import { promotingMoves, raceWinningMoves } from './promotion';
import type { MoveSquares, Side } from './types';

function uci(moves: MoveSquares[]): string[] {
  return moves.map((move) => `${move.from}${move.to}${move.promotion ?? ''}`);
}

describe('promotingMoves', () => {
  it('finds the queen promotion of a pawn on the seventh rank, and no other piece', () => {
    // Re8, Be8 and Ne8 are legal too, but only the queen is taught.
    expect(uci(promotingMoves('8/4P3/8/8/8/8/8/k6K w - - 0 1', 'white'))).toEqual(['e7e8q']);
  });

  it('finds a promotion for Black, towards the first rank', () => {
    expect(uci(promotingMoves('K6k/8/8/8/8/8/3p4/8 b - - 0 1', 'black'))).toEqual(['d2d1q']);
  });

  it('counts a promotion that captures, and leaves out the push the rook would take', () => {
    // The rook on f8 takes a queen on e8, but nothing takes a queen on f8.
    expect(uci(promotingMoves('5r2/4P3/8/8/8/8/8/k6K w - - 0 1', 'white'))).toEqual(['e7f8q']);
  });

  it('leaves out a promotion where the new queen is taken at once', () => {
    expect(uci(promotingMoves('6r1/4P3/8/8/8/8/8/k6K w - - 0 1', 'white'))).toEqual([]);
  });

  it('counts a promotion that gives mate', () => {
    expect(uci(promotingMoves('7k/5P2/6K1/8/8/8/8/8 w - - 0 1', 'white'))).toEqual(['f7f8q']);
  });

  it('leaves out a promotion that is stalemate', () => {
    // c8=Q takes a8, b8, a6 and b7 away from the king on a7, and does not check it: stalemate.
    expect(uci(promotingMoves('8/k1P5/2K5/8/8/8/8/8 w - - 0 1', 'white'))).toEqual([]);
  });

  it('is empty when no pawn is on the last step, and when it is not the side turn', () => {
    expect(promotingMoves('4k3/8/8/4P3/8/8/8/4K3 w - - 0 1', 'white')).toEqual([]);
    expect(promotingMoves('8/4P3/8/8/8/8/8/k6K w - - 0 1', 'black')).toEqual([]);
  });
});

describe('raceWinningMoves', () => {
  const race = (fen: string, side: Side) => uci(raceWinningMoves(fen, side));

  it('finds the one move that wins a straight race', () => {
    // b7, g2, b8=Q+ wins: the queen checks along the rank, so Black cannot promote in time.
    expect(race('7k/8/1P6/8/8/6p1/8/K7 w - - 0 1', 'white')).toEqual(['b6b7']);
  });

  it('finds the winning move for Black as well, and the pawn push is the only one', () => {
    expect(race('7k/8/1P6/8/8/6p1/8/K7 b - - 0 1', 'black')).toEqual(['g3g2']);
  });

  it('has no winner when the side to move is a move too slow', () => {
    expect(race('7k/8/8/1P6/8/6p1/8/K7 w - - 0 1', 'white')).toEqual([]);
  });

  it('counts a king move that gets in front of the other pawn', () => {
    // Kg2 blocks the g-pawn, and Kg1 takes it when it steps to g2. Kf1 alone does not, and b7 wins.
    expect(race('7k/8/1P6/8/8/6p1/8/5K2 w - - 0 1', 'white')).toEqual(['b6b7', 'f1g1', 'f1g2']);
  });

  it('does not look further than four moves', () => {
    // A pawn on b2 needs five moves.
    expect(race('7k/8/8/8/8/8/1P6/K7 w - - 0 1', 'white')).toEqual([]);
  });

  it('is empty when it is not the side turn', () => {
    expect(race('7k/8/1P6/8/8/6p1/8/K7 w - - 0 1', 'black')).toEqual([]);
  });
});
