import { Chess } from 'chess.js';
import { byMove, colorOf, toSquares } from './position';
import type { MoveSquares, Side } from './types';

/** True if the side to move in `game` has a move that checkmates. */
function hasMateInOne(game: Chess): boolean {
  return game.moves().some((san) => san.endsWith('#'));
}

/**
 * True if the first move has just been played in `game` and now every reply loses to a mate in
 * one. Stops at the first reply that survives, which is almost always one of the first few tried,
 * so a bad first move costs little. A position with no reply is mate (already won) or stalemate
 * (not won).
 */
function forcesMate(game: Chess): boolean {
  if (game.isCheckmate()) return true;
  const replies = game.moves({ verbose: true });
  if (replies.length === 0) return false;
  return replies.every((reply) => {
    game.move(reply);
    const mated = hasMateInOne(game);
    game.undo();
    return mated;
  });
}

/**
 * First moves of `side` after which mate is forced in two moves or fewer: the other side is
 * checkmated at once, or whatever it answers, `side` has a checkmating move. A move that leaves
 * the other side with no legal reply and no check is stalemate and does not count. Only for the
 * side to move: if it is the other side's turn the result is empty. One entry per legal move, so
 * a promotion appears once per piece. Sorted by from, then to, then promotion. Throws on an
 * invalid FEN.
 */
export function mateInTwo(fen: string, side: Side): MoveSquares[] {
  const game = new Chess(fen);
  if (game.turn() !== colorOf(side)) return [];
  const found: MoveSquares[] = [];
  for (const first of game.moves({ verbose: true })) {
    game.move(first);
    if (forcesMate(game)) found.push(toSquares(first));
    game.undo();
  }
  return found.sort(byMove);
}
