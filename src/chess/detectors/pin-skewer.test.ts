import { describe, expect, it } from 'vitest';
import { pinOrSkewerInfo, pinOrSkewerMoves } from './pin-skewer';

describe('pinOrSkewerMoves', () => {
  it('finds the bishop that pins a knight to the king', () => {
    expect(pinOrSkewerMoves('4k3/8/2n5/8/8/8/8/4KB2 w - - 0 1', 'white')).toEqual([
      { from: 'f1', to: 'b5' },
    ]);
  });

  it('finds the rook that skewers the king and the rook behind it', () => {
    expect(pinOrSkewerMoves('8/8/8/8/1r1k4/8/8/4K2R w - - 0 1', 'white')).toEqual([
      { from: 'h1', to: 'h4' },
    ]);
  });

  it('finds a pin to a queen, not only to the king', () => {
    expect(pinOrSkewerMoves('4q2k/8/2n5/8/8/8/8/5B1K w - - 0 1', 'white')).toEqual([
      { from: 'f1', to: 'b5' },
    ]);
  });

  it('does not count two pieces of the same value, there is nothing to win', () => {
    expect(pinOrSkewerMoves('4n2k/8/2n5/8/8/8/8/4KB2 w - - 0 1', 'white')).toEqual([]);
  });

  it('does not count a line-up where the bishop is taken for free', () => {
    // The pawn on a6 takes the bishop on b5.
    expect(pinOrSkewerMoves('4k3/8/p1n5/8/8/8/8/4KB2 w - - 0 1', 'white')).toEqual([]);
  });

  it('works for Black', () => {
    // Mirror of the first position: the black bishop pins the white knight to the white king.
    expect(pinOrSkewerMoves('4kb2/8/8/8/8/2N5/8/4K3 b - - 0 1', 'black')).toEqual([
      { from: 'f8', to: 'b4' },
    ]);
  });

  it('is empty when it is not the side’s turn', () => {
    expect(pinOrSkewerMoves('4k3/8/2n5/8/8/8/8/4KB2 w - - 0 1', 'black')).toEqual([]);
  });
});

describe('pinOrSkewerInfo', () => {
  it('says which piece is in front and which behind, and calls it a pin', () => {
    expect(pinOrSkewerInfo('4k3/8/2n5/8/8/8/8/4KB2 w - - 0 1', { from: 'f1', to: 'b5' })).toEqual({
      lineUps: [{ kind: 'pin', front: 'c6', behind: 'e8' }],
      safe: true,
    });
  });

  it('calls it a skewer when the more valuable piece is in front', () => {
    expect(pinOrSkewerInfo('8/8/8/8/1r1k4/8/8/4K2R w - - 0 1', { from: 'h1', to: 'h4' })).toEqual({
      lineUps: [{ kind: 'skewer', front: 'd4', behind: 'b4' }],
      safe: true,
    });
  });

  it('says the bishop is not safe when it can be taken for free', () => {
    expect(
      pinOrSkewerInfo('4k3/8/p1n5/8/8/8/8/4KB2 w - - 0 1', { from: 'f1', to: 'b5' }).safe,
    ).toBe(false);
  });

  it('finds nothing for a move of a piece that cannot line up', () => {
    expect(pinOrSkewerInfo('4k3/8/2n5/8/8/8/8/4KB2 w - - 0 1', { from: 'e1', to: 'e2' })).toEqual({
      lineUps: [],
      safe: true,
    });
  });

  it('finds nothing when a piece of the mover stands between', () => {
    // A white pawn on d7 is in the way.
    expect(
      pinOrSkewerInfo('4k3/3P4/2n5/8/8/8/8/4KB2 w - - 0 1', { from: 'f1', to: 'b5' }).lineUps,
    ).toEqual([]);
  });
});
