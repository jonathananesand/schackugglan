import { describe, expect, it } from 'vitest';
import { passedPawns, promotionThreatened, stoppingMoves } from './stop-pawn';
import type { MoveSquares } from './types';

function uci(moves: MoveSquares[]): string[] {
  return moves.map((move) => `${move.from}${move.to}${move.promotion ?? ''}`);
}

// Black's pawn on e3 promotes in two moves. The white king on b2 is three files away.
const KING_RACE = '7k/8/8/8/8/4p3/1K6/8 w - - 0 1';

describe('passedPawns', () => {
  it('finds a pawn with no enemy pawn ahead of it on its own or a neighbouring file', () => {
    expect(passedPawns('7k/8/8/8/8/4p3/8/K7 w - - 0 1', 'black')).toEqual(['e3']);
  });

  it('does not count a pawn that an enemy pawn on the same or a neighbouring file can meet', () => {
    // e4 and e5 face each other. In the second position d5 is on the file next to e4.
    expect(passedPawns('7k/8/8/4p3/4P3/8/8/K7 w - - 0 1', 'white')).toEqual([]);
    expect(passedPawns('7k/8/8/3p4/4P3/8/8/K7 w - - 0 1', 'white')).toEqual([]);
    expect(passedPawns('7k/8/8/3p4/4P3/8/8/K7 w - - 0 1', 'black')).toEqual([]);
  });

  it('counts an enemy pawn that is behind it as no hindrance', () => {
    expect(passedPawns('7k/8/8/4P3/3p4/8/8/K7 w - - 0 1', 'white')).toEqual(['e5']);
  });
});

describe('promotionThreatened', () => {
  it('is true when the enemy passed pawn would promote if nothing is done', () => {
    expect(promotionThreatened('7k/8/8/8/8/4p3/8/K7 w - - 0 1', 'white')).toBe(true);
  });

  it('is false when the pawn is already stopped', () => {
    // The king on c2 steps to d2 when the pawn goes to e2, and takes it or the queen on e1.
    expect(promotionThreatened('7k/8/8/8/8/4p3/2K5/8 w - - 0 1', 'white')).toBe(false);
  });

  it('is false when the enemy has no pawn, or it is far from the last rank', () => {
    expect(promotionThreatened('7k/8/8/8/8/8/8/K7 w - - 0 1', 'white')).toBe(false);
    expect(promotionThreatened('7k/8/8/4p3/8/8/8/K7 w - - 0 1', 'white')).toBe(false);
  });

  it('is false when it is not the side turn', () => {
    expect(promotionThreatened('7k/8/8/8/8/4p3/8/K7 w - - 0 1', 'black')).toBe(false);
  });
});

describe('stoppingMoves', () => {
  it('lists the king moves that get to the pawn in time', () => {
    // Kc1, Kc2 and Kc3 all reach d2 next, and take the pawn on e2 or the queen on e1. Kb1 is too
    // slow: e2, Kc2, e1=Q and the king is two squares from the new queen.
    expect(uci(stoppingMoves(KING_RACE, 'white'))).toEqual(['b2c1', 'b2c2', 'b2c3']);
  });

  it('counts a piece that gets to the pawn when it steps forward', () => {
    // The knight on h1 goes to g3, from where it takes the pawn on e2.
    expect(uci(stoppingMoves('7k/8/8/8/8/4p3/8/K6N w - - 0 1', 'white'))).toEqual(['h1g3']);
  });

  it('counts a bishop that takes the pawn or the new queen', () => {
    // Bf3 takes the pawn on e2; Bd3, from the other corner, does too.
    expect(uci(stoppingMoves('7k/8/8/8/8/4p3/8/K6B w - - 0 1', 'white'))).toEqual(['h1f3']);
    expect(uci(stoppingMoves('7k/8/8/8/8/4p3/8/KB6 w - - 0 1', 'white'))).toEqual(['b1d3']);
  });

  it('counts capturing the pawn at once', () => {
    expect(uci(stoppingMoves('K6k/8/7B/8/8/4p3/8/8 w - - 0 1', 'white'))).toContain('h6e3');
  });

  it('is empty when nothing stops the pawn, and when it is not the side turn', () => {
    expect(stoppingMoves('7k/8/8/8/8/4p3/8/K7 w - - 0 1', 'white')).toEqual([]);
    expect(stoppingMoves(KING_RACE, 'black')).toEqual([]);
  });
});
