import { legalMovesWhere } from './position';
import type { MoveSquares, Side } from './types';

/**
 * Legal moves that give check, including a discovered check and a check that is also mate. It
 * does not judge whether the check is wise: the checking piece may be taken at once. Only for the
 * side to move: if it is the other side's turn the result is empty, because nothing can be
 * played. One entry per legal move, so a promotion appears once per piece that gives check.
 * Sorted by from, then to, then promotion. Throws on an invalid FEN.
 */
export function checksAvailable(fen: string, side: Side): MoveSquares[] {
  return legalMovesWhere(fen, side, (move) => /[+#]$/.test(move.san));
}
