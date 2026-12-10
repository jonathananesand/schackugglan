import { describe, expect, it } from 'vitest';
import { fenAfter, isPromotion, legalDestinations, positionInfo } from './moves';

const START = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';

describe('fenAfter', () => {
  it('plays a UCI move', () => {
    expect(fenAfter(START, 'e2e4')).toBe(
      'rnbqkbnr/pppppppp/8/8/4P3/8/PPPP1PPP/RNBQKBNR b KQkq - 0 1',
    );
  });

  it('plays a promotion with its piece', () => {
    expect(fenAfter('8/P6k/8/8/8/8/8/K7 w - - 0 1', 'a7a8n')).toBe('N7/7k/8/8/8/8/8/K7 b - - 0 1');
  });

  it('is null for a move that is not legal', () => {
    expect(fenAfter(START, 'e2e5')).toBeNull();
    expect(fenAfter(START, 'nonsense')).toBeNull();
  });
});

describe('legalDestinations', () => {
  it('lists the squares a piece can move to, sorted', () => {
    expect(legalDestinations(START, 'g1')).toEqual(['f3', 'h3']);
    expect(legalDestinations(START, 'e2')).toEqual(['e3', 'e4']);
  });

  it('returns nothing for an empty square, the other side, or a blocked piece', () => {
    expect(legalDestinations(START, 'e4')).toEqual([]);
    expect(legalDestinations(START, 'e7')).toEqual([]);
    expect(legalDestinations(START, 'a1')).toEqual([]);
  });

  it('includes castling destinations for the king', () => {
    const fen = 'r3k2r/8/8/8/8/8/8/R3K2R w KQkq - 0 1';
    expect(legalDestinations(fen, 'e1')).toEqual(['c1', 'd1', 'd2', 'e2', 'f1', 'f2', 'g1']);
  });

  it('does not allow castling through an attacked square', () => {
    // The black rook on f8 attacks f1, so white cannot castle kingside.
    const fen = '4kr2/8/8/8/8/8/8/R3K2R w KQ - 0 1';
    expect(legalDestinations(fen, 'e1')).toEqual(['c1', 'd1', 'd2', 'e2']);
  });

  it('includes en passant captures', () => {
    // Black has just played f7-f5, so e5xf6 is possible.
    const fen = 'rnbqkbnr/ppppp1pp/8/4Pp2/8/8/PPPP1PPP/RNBQKBNR w KQkq f6 0 3';
    expect(legalDestinations(fen, 'e5')).toEqual(['e6', 'f6']);
  });

  it('does not allow en passant once the chance has passed', () => {
    const fen = 'rnbqkbnr/ppppp1pp/8/4Pp2/8/8/PPPP1PPP/RNBQKBNR w KQkq - 0 3';
    expect(legalDestinations(fen, 'e5')).toEqual(['e6']);
  });

  it('lists promotion squares once per square, including promotion captures', () => {
    const fen = '1n5k/P7/8/8/8/8/8/K7 w - - 0 1';
    expect(legalDestinations(fen, 'a7')).toEqual(['a8', 'b8']);
  });

  it('keeps a pinned piece on the line of the pin', () => {
    // The white knight on e2 is pinned to the king by the rook on e8.
    expect(legalDestinations('4r1k1/8/8/8/8/8/4N3/4K3 w - - 0 1', 'e2')).toEqual([]);
    // A pinned rook may still move along the pin and capture the pinner.
    expect(legalDestinations('4r1k1/8/8/8/8/8/4R3/4K3 w - - 0 1', 'e2')).toEqual([
      'e3',
      'e4',
      'e5',
      'e6',
      'e7',
      'e8',
    ]);
  });

  it('only allows moves that get out of check', () => {
    const fen = '4r1k1/8/8/1B6/8/8/3P4/4K3 w - - 0 1';
    expect(legalDestinations(fen, 'e1')).toEqual(['d1', 'f1', 'f2']); // not e2, still on the rook's file
    expect(legalDestinations(fen, 'b5')).toEqual(['e2', 'e8']); // block or capture the checker
    expect(legalDestinations(fen, 'd2')).toEqual([]); // cannot help
  });
});

describe('isPromotion', () => {
  const fen = '1n5k/P7/8/8/8/8/8/K7 w - - 0 1';

  it('is true for a pawn reaching the last rank, with or without a capture', () => {
    expect(isPromotion(fen, 'a7', 'a8')).toBe(true);
    expect(isPromotion(fen, 'a7', 'b8')).toBe(true);
  });

  it('is false for other moves, including illegal ones', () => {
    expect(isPromotion(fen, 'a1', 'a2')).toBe(false);
    expect(isPromotion(fen, 'a7', 'a6')).toBe(false);
    expect(isPromotion(START, 'e2', 'e4')).toBe(false);
  });

  it('follows pins: a pinned pawn can only promote by capturing the pinner', () => {
    // The bishop on d8 pins the pawn on e7 to the king on g5.
    const pinned = '3b3k/4P3/8/6K1/8/8/8/8 w - - 0 1';
    expect(isPromotion(pinned, 'e7', 'e8')).toBe(false);
    expect(isPromotion(pinned, 'e7', 'd8')).toBe(true);
  });
});

describe('positionInfo', () => {
  it('describes whose turn it is and every legal move', () => {
    const info = positionInfo(START);
    expect(info.turn).toBe('white');
    expect(info.inCheck).toBe(false);
    expect(info.destinations.size).toBe(10); // 8 pawns and 2 knights can move
    expect(info.destinations.get('g1')).toEqual(['f3', 'h3']);
    expect(info.destinations.has('e1')).toBe(false);
  });

  it('knows about check, and about the other side to move', () => {
    const info = positionInfo('4r1k1/8/8/1B6/8/8/3P4/4K3 w - - 0 1');
    expect(info.inCheck).toBe(true);
    expect([...info.destinations.keys()].sort()).toEqual(['b5', 'e1']);
    expect(positionInfo('rnbqkbnr/pppppppp/8/8/4P3/8/PPPP1PPP/RNBQKBNR b KQkq e3 0 1').turn).toBe(
      'black',
    );
  });

  it('has no moves when the game is over', () => {
    expect(positionInfo('7k/6Q1/6K1/8/8/8/8/8 b - - 0 1').destinations.size).toBe(0);
  });
});
