import { Chess, type Square } from 'chess.js';

/** Squares the piece on `square` can legally move to, sorted. Empty if there is no movable piece of the side to move. */
export function legalDestinations(fen: string, square: Square): Square[] {
  const moves = new Chess(fen).moves({ square, verbose: true });
  // A promotion appears once per promotion piece, so de-duplicate.
  return [...new Set(moves.map((move) => move.to))].sort();
}

/** True if moving from `from` to `to` is a legal pawn move that needs a promotion piece. */
export function isPromotion(fen: string, from: Square, to: Square): boolean {
  return new Chess(fen)
    .moves({ square: from, verbose: true })
    .some((move) => move.to === to && move.promotion !== undefined);
}
