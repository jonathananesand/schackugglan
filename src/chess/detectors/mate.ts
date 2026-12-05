import { legalMovesWhere } from './position';
import type { MoveSquares, Side } from './types';

/**
 * Moves that checkmate the other side at once. Only for the side to move: if it is the other
 * side's turn the result is empty, because nothing can be played. A stalemating move is not mate.
 * One entry per legal move, so a promotion appears once per piece that mates. Sorted by from, then
 * to, then promotion. Throws on an invalid FEN.
 */
export function mateInOne(fen: string, side: Side): MoveSquares[] {
  return legalMovesWhere(fen, side, (move) => move.san.endsWith('#'));
}
