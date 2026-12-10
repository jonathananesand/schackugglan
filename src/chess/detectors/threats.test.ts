import { describe, expect, it } from 'vitest';
import { mateDefences, parryingMoves, threatsAgainst } from './threats';
import type { MoveSquares } from './types';

function uci(moves: MoveSquares[]): string[] {
  return moves.map((move) => `${move.from}${move.to}${move.promotion ?? ''}`);
}

// Black to move. The white bishop on b2 takes the knight on d4, which nothing defends.
const hangingKnight = '4k3/8/8/8/3n4/8/1B6/4K3 b - - 0 1';
// Black to move. The white rook on a1 threatens Ra8 mate: the black king has no air.
const backRank = '6k1/5ppp/8/8/8/8/5PPP/R5K1 b - - 0 1';
// Both at once: the knight can be taken and Ra8 is mate.
const both = '6k1/5ppp/8/8/3n4/8/1B6/R3K3 b - - 0 1';

describe('threatsAgainst', () => {
  it('is empty at the start of a game', () => {
    const start = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';
    expect(threatsAgainst(start, 'white')).toEqual({ hanging: [], mates: [] });
  });

  it('lists a piece that can be taken for free', () => {
    expect(threatsAgainst(hangingKnight, 'black')).toEqual({
      hanging: [{ square: 'd4', piece: 'n', attackers: ['b2'] }],
      mates: [],
    });
  });

  it('lists the mates the other side would have if it were its turn', () => {
    expect(threatsAgainst(backRank, 'black')).toEqual({
      hanging: [],
      mates: [{ from: 'a1', to: 'a8' }],
    });
  });

  it('lists both kinds together', () => {
    const threats = threatsAgainst(both, 'black');
    expect(threats.hanging.map((piece) => piece.square)).toEqual(['d4']);
    expect(uci(threats.mates)).toEqual(['a1a8']);
  });

  it('does not count an equal trade as a threat', () => {
    // The knight on d5 and the knight on c3 attack each other and both are defended.
    expect(threatsAgainst('4k3/8/4p3/3n4/8/2N5/1P6/4K3 w - - 0 1', 'white')).toEqual({
      hanging: [],
      mates: [],
    });
  });
});

describe('parryingMoves', () => {
  it('is every move that saves the piece, and none that put it in new danger', () => {
    // The knight can go to seven squares that nothing attacks. e2 is next to the white king.
    expect(uci(parryingMoves(hangingKnight, 'black'))).toEqual([
      'd4b3',
      'd4b5',
      'd4c2',
      'd4c6',
      'd4e6',
      'd4f3',
      'd4f5',
    ]);
  });

  it('is every move that gives the king air against a mate', () => {
    // A pawn step that opens f7, g7 or h7, or the king to f8.
    expect(uci(parryingMoves(backRank, 'black'))).toEqual([
      'f7f5',
      'f7f6',
      'g7g5',
      'g7g6',
      'g8f8',
      'h7h5',
      'h7h6',
    ]);
  });

  it('needs both threats gone: saving the knight is not enough against a mate', () => {
    const moves = uci(parryingMoves(both, 'black'));
    expect(moves).toContain('d4e6'); // the knight can block on d8 or f8 after Ra8+
    expect(moves).not.toContain('d4b5'); // safe, but Ra8 is still mate
    expect(moves).not.toContain('h7h6'); // gives air, but the knight is still taken
  });

  it('is empty when it is not the side’s turn', () => {
    expect(parryingMoves(hangingKnight, 'white')).toEqual([]);
  });
});

describe('mateDefences', () => {
  it('is every move after which the other side has no mate in one', () => {
    expect(uci(mateDefences(backRank, 'black'))).toEqual(uci(parryingMoves(backRank, 'black')));
  });

  it('does not care about a piece that is left hanging', () => {
    const moves = uci(mateDefences(both, 'black'));
    expect(moves).toContain('h7h6');
    expect(moves).toContain('d4e6');
    expect(moves).not.toContain('d4b5');
  });

  it('is every move when there is no mate to stop', () => {
    // The knight has eight moves and the king five.
    expect(mateDefences(hangingKnight, 'black')).toHaveLength(13);
  });

  it('is empty when it is not the side’s turn', () => {
    expect(mateDefences(backRank, 'white')).toEqual([]);
  });
});
