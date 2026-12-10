import { describe, expect, it } from 'vitest';
import { bestCaptures, captureGains } from './best-capture';

describe('bestCaptures', () => {
  it('takes the queen rather than the pawn', () => {
    expect(bestCaptures('4k3/8/8/q2R2p1/8/8/8/7K w - - 0 1', 'white')).toEqual([
      { from: 'd5', to: 'a5', gain: 9 },
    ]);
  });

  it('lists every capture that wins the same most, a tie', () => {
    expect(bestCaptures('4k3/8/8/n2R2n1/8/8/8/7K w - - 0 1', 'white')).toEqual([
      { from: 'd5', to: 'a5', gain: 3 },
      { from: 'd5', to: 'g5', gain: 3 },
    ]);
  });

  it('prefers a free pawn to a bad trade, the rook for a defended knight', () => {
    expect(bestCaptures('4k3/8/p3p3/3n4/8/8/8/R2R3K w - - 0 1', 'white')).toEqual([
      { from: 'a1', to: 'a6', gain: 1 },
    ]);
  });

  it('is empty when the best capture is an equal trade', () => {
    const fen = '4k3/8/4p3/3n4/8/2N5/8/7K w - - 0 1';
    expect(bestCaptures(fen, 'white')).toEqual([]);
    expect(captureGains(fen, 'white')).toEqual([{ from: 'c3', to: 'd5', gain: 0 }]);
  });

  it('counts the recapture: a pawn takes a defended knight and is taken, +2', () => {
    expect(bestCaptures('4k3/8/4p3/3n4/4P3/8/8/7K w - - 0 1', 'white')).toEqual([
      { from: 'e4', to: 'd5', gain: 2 },
    ]);
  });

  it('follows the whole exchange, and the defender may stop when taking would lose', () => {
    // Rxd5 Qxd5 Rxd5 wins the queen for a rook, so black does not take: the pawn is just won.
    expect(bestCaptures('3qk3/8/8/3p4/8/8/3R4/3RK3 w - - 0 1', 'white')).toEqual([
      { from: 'd2', to: 'd5', gain: 1 },
    ]);
  });

  it('works for Black', () => {
    expect(bestCaptures('7k/8/8/8/Q2r2P1/8/8/4K3 b - - 0 1', 'black')).toEqual([
      { from: 'd4', to: 'a4', gain: 9 },
    ]);
  });

  it('is empty when it is not the side’s turn', () => {
    expect(bestCaptures('4k3/8/8/q2R2p1/8/8/8/7K w - - 0 1', 'black')).toEqual([]);
  });

  it('counts the promotion piece, so only the queen promotion is best', () => {
    expect(bestCaptures('1n5k/P7/8/8/8/8/8/K7 w - - 0 1', 'white')).toEqual([
      { from: 'a7', to: 'b8', promotion: 'q', gain: 11 },
    ]);
  });
});
