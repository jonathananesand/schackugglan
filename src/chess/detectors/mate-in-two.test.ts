import { Chess } from 'chess.js';
import { describe, expect, it } from 'vitest';
import { mateInTwo } from './mate-in-two';
import type { MoveSquares, Side } from './types';

function uci(moves: MoveSquares[]): string[] {
  return moves.map((move) => `${move.from}${move.to}${move.promotion ?? ''}`);
}

/**
 * A plain, slow search written independently of the real one: a first move counts when the other
 * side is checkmated by it, or when every legal reply (and there is at least one) can be answered
 * with a checkmate. Used to check the fast search on positions where the answer is not obvious.
 */
function slowMateInTwo(fen: string): string[] {
  const game = new Chess(fen);
  const found: string[] = [];
  for (const first of game.moves({ verbose: true })) {
    game.move(first);
    let forced = game.isCheckmate();
    if (!forced) {
      const replies = game.moves({ verbose: true });
      forced =
        replies.length > 0 &&
        replies.every((reply) => {
          game.move(reply);
          const mates = game.moves({ verbose: true }).some((second) => {
            game.move(second);
            const mate = game.isCheckmate();
            game.undo();
            return mate;
          });
          game.undo();
          return mates;
        });
    }
    game.undo();
    if (forced) found.push(`${first.from}${first.to}${first.promotion ?? ''}`);
  }
  return found.sort();
}

describe('mateInTwo', () => {
  it('finds the first moves of a mate in two, and only those', () => {
    // Two rooks against a bare king. Ra7 or Rb7 shuts the king on the back rank, the other rook
    // mates there. Rb8+ gives check but lets the king out through g7 and h7.
    const moves = mateInTwo('7k/8/8/8/8/8/1R6/R5K1 w - - 0 1', 'white');
    expect(uci(moves)).toEqual(['a1a7', 'b2b7']);
  });

  it('works for Black too', () => {
    const moves = mateInTwo('r5k1/1r6/8/8/8/8/8/7K b - - 0 1', 'black');
    expect(uci(moves)).toEqual(['a8a2', 'b7b2']);
  });

  it('counts a mate in one as well: it is a mate in two moves or fewer', () => {
    const moves = mateInTwo('6k1/5ppp/8/8/8/8/5PPP/R5K1 w - - 0 1', 'white');
    expect(uci(moves)).toContain('a1a8');
  });

  it('is empty when there is no forced mate', () => {
    expect(mateInTwo('rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1', 'white')).toEqual(
      [],
    );
  });

  it('is empty when it is not the side’s turn', () => {
    expect(mateInTwo('7k/8/8/8/8/8/1R6/R5K1 w - - 0 1', 'black')).toEqual([]);
  });

  it('does not count a move that stalemates', () => {
    // Qg6 leaves the black king with no move and no check. Qg7, Qg8 and Qh1 mate at once.
    const moves = uci(mateInTwo('7k/5K2/8/8/8/8/8/6Q1 w - - 0 1', 'white'));
    expect(moves).not.toContain('g1g6');
    expect(moves).toEqual(expect.arrayContaining(['g1g7', 'g1g8', 'g1h1']));
  });

  it('does not count a first move that the opponent can answer by taking the checker', () => {
    // Ra8+ is met by Nxa8, so it is no mate in two.
    const moves = uci(mateInTwo('4k3/8/1n6/8/8/8/8/R3K2R w - - 0 1', 'white'));
    expect(moves).not.toContain('a1a8');
  });

  it('lists a promotion once per piece that mates', () => {
    // c8=Q and c8=R both mate. The bishop and the knight do not.
    const moves = uci(mateInTwo('k7/2P5/1K6/8/8/8/8/8 w - - 0 1', 'white'));
    expect(moves).toEqual(expect.arrayContaining(['c7c8q', 'c7c8r']));
    expect(moves).not.toContain('c7c8n');
  });

  it.each([
    ['two rooks', '7k/8/8/8/8/8/1R6/R5K1 w - - 0 1'],
    ['back rank', '6k1/5ppp/8/8/8/8/5PPP/R5K1 w - - 0 1'],
    ['queen and king', '7k/5K2/8/8/8/8/8/6Q1 w - - 0 1'],
    ['a knight can capture', '4k3/8/1n6/8/8/8/8/R3K2R w - - 0 1'],
    [
      'scholar’s mate setup, White to move',
      'r1bqkbnr/pppp1ppp/2n5/4p2Q/2B1P3/8/PPPP1PPP/RNB1K1NR w KQkq - 4 4',
    ],
    ['a busy middlegame', 'r3k2r/p1ppqpb1/bn2pnp1/3PN3/1p2P3/2N2Q1p/PPPBBPPP/R3K2R w KQkq - 0 1'],
    ['black with a queen', '4k3/8/8/8/8/6q1/8/6QK b - - 0 1'],
  ] as [string, string][])('agrees with a plain search: %s', (_name, fen) => {
    const side: Side = fen.split(' ')[1] === 'w' ? 'white' : 'black';
    expect(uci(mateInTwo(fen, side)).sort()).toEqual(slowMateInTwo(fen));
  });

  it('is fast enough to run for every exercise in CI', () => {
    // A position with many legal moves for both sides and no mate in two: the worst case.
    const fen = 'r3k2r/p1ppqpb1/bn2pnp1/3PN3/1p2P3/2N2Q1p/PPPBBPPP/R3K2R w KQkq - 0 1';
    const start = performance.now();
    mateInTwo(fen, 'white');
    expect(performance.now() - start).toBeLessThan(1500);
  });
});
