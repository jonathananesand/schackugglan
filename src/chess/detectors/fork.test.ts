import { describe, expect, it } from 'vitest';
import { forkInfo, forkMoves } from './fork';

describe('forkMoves', () => {
  it('finds the knight that attacks the king and a rook', () => {
    expect(forkMoves('4k3/1r6/8/8/4N3/8/8/7K w - - 0 1', 'white')).toEqual([
      { from: 'e4', to: 'd6' },
    ]);
  });

  it('does not count a fork where the forking piece is taken for free', () => {
    // The same fork, but the pawn on e7 takes the knight on d6.
    expect(forkMoves('4k3/1r2p3/8/8/4N3/8/8/7K w - - 0 1', 'white')).toEqual([]);
  });

  it('does not count a defended piece that is worth no more than the forker', () => {
    // Nd6 attacks the queen and a knight, but the knight is defended and the forker is taken.
    expect(forkMoves('6k1/1q3n2/8/5N2/8/8/7K/8 w - - 0 1', 'white')).toEqual([]);
  });

  it('counts a pawn that forks two knights, which are worth more than a pawn', () => {
    expect(forkMoves('4k3/8/3n1n2/8/4P3/8/8/4K3 w - - 0 1', 'white')).toEqual([
      { from: 'e4', to: 'e5' },
    ]);
  });

  it('works for Black', () => {
    expect(forkMoves('7k/8/8/4n3/8/8/1R6/4K3 b - - 0 1', 'black')).toEqual([
      { from: 'e5', to: 'd3' },
    ]);
  });

  it('is empty when it is not the side’s turn', () => {
    expect(forkMoves('4k3/1r6/8/8/4N3/8/8/7K w - - 0 1', 'black')).toEqual([]);
  });
});

describe('forkInfo', () => {
  it('lists the attacked pieces and says the forker is safe', () => {
    expect(forkInfo('4k3/1r6/8/8/4N3/8/8/7K w - - 0 1', { from: 'e4', to: 'd6' })).toEqual({
      targets: ['b7', 'e8'],
      safe: true,
    });
  });

  it('says the forker is not safe when it can be taken for free', () => {
    expect(forkInfo('4k3/1r2p3/8/8/4N3/8/8/7K w - - 0 1', { from: 'e4', to: 'd6' })).toEqual({
      targets: ['b7', 'e8'],
      safe: false,
    });
  });

  it('lists only the pieces that are worth winning', () => {
    expect(
      forkInfo('6k1/1q3n2/8/5N2/8/8/7K/8 w - - 0 1', { from: 'f5', to: 'd6' }).targets,
    ).toEqual(['b7']);
  });

  it('lists nothing for a move that attacks nothing', () => {
    expect(forkInfo('4k3/1r6/8/8/4N3/8/8/7K w - - 0 1', { from: 'e4', to: 'g3' }).targets).toEqual(
      [],
    );
  });
});
