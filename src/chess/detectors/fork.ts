import { Chess, type Square } from 'chess.js';
import { freeCaptures, hangingPieces } from './hanging';
import { byMove, compare, toSquares, withTurn } from './position';
import type { MoveSquares, Side } from './types';

/** What a move does as a fork. */
export interface ForkInfo {
  /**
   * The enemy pieces the moved piece attacks that are worth winning: worth more than it, or with
   * no legal recapture. The king counts (that is a check). Sorted by square.
   */
  targets: Square[];
  /** False when the enemy can take the moved piece for free. */
  safe: boolean;
}

/**
 * What `move` does as a fork. The move must be legal for the side to move in `fen`. Only what the
 * moved piece itself could capture next turn counts, so a pinned forker attacks nothing. Throws on
 * an invalid FEN or an illegal move.
 */
export function forkInfo(fen: string, move: MoveSquares): ForkInfo {
  const game = new Chess(fen);
  const side: Side = game.turn() === 'w' ? 'white' : 'black';
  game.move(move);
  const after = game.fen();
  const captures = freeCaptures(withTurn(after, side).fen(), side);
  const targets = new Set(
    captures.filter((capture) => capture.from === move.to).map((c) => c.target),
  );
  return {
    targets: [...targets].sort(compare),
    safe: !hangingPieces(after, side).some((piece) => piece.square === move.to),
  };
}

/**
 * The legal moves after which the moved piece attacks two or more enemy pieces that are worth
 * winning, and the enemy cannot take the moved piece for free. Only for the side to move: if it is
 * the other side's turn the result is empty. One entry per legal move, so a promotion appears once
 * per piece that forks. Sorted by from, then to, then promotion. Throws on an invalid FEN.
 */
export function forkMoves(fen: string, side: Side): MoveSquares[] {
  const game = new Chess(fen);
  if (game.turn() !== (side === 'white' ? 'w' : 'b')) return [];
  return game
    .moves({ verbose: true })
    .map(toSquares)
    .filter((move) => {
      const info = forkInfo(fen, move);
      return info.targets.length >= 2 && info.safe;
    })
    .sort(byMove);
}
