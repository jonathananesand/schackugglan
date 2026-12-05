import type { PieceSymbol } from 'chess.js';

/** What a piece is worth in pawns. The king is never won or lost, so it is worth more than anything. */
export const PIECE_VALUE: Record<PieceSymbol, number> = {
  p: 1,
  n: 3,
  b: 3,
  r: 5,
  q: 9,
  k: Infinity,
};
