import { Chess, type Move, type PieceSymbol, type Square } from 'chess.js';
import { byMove, colorOf, compare, opposite, toSquares, withTurn } from './position';
import type { FreeCapture, HangingPiece, Side } from './types';

const VALUE: Record<PieceSymbol, number> = {
  p: 1,
  n: 3,
  b: 3,
  r: 5,
  q: 9,
  k: Infinity,
};

/** Where the captured piece stands. Not `move.to` for en passant. */
function targetSquare(move: Move): Square {
  return move.flags.includes('e') ? (`${move.to[0]}${move.from[1]}` as Square) : move.to;
}

/**
 * True if this capture, played from `game`, wins material at once: the taken piece is worth more
 * than the capturer, or the other side has no legal way to take back on the same square. Legal
 * moves do the work, so a pinned defender or a pinned attacker is handled without special cases.
 */
function winsMaterial(game: Chess, move: Move): boolean {
  if (move.captured && VALUE[move.captured] > VALUE[move.piece]) return true;
  game.move(move);
  const canRecapture = game
    .moves({ verbose: true })
    .some((reply) => reply.to === move.to && reply.captured);
  game.undo();
  return !canRecapture;
}

/**
 * Pieces of `side` that the other side can win material from by capturing: attacked and with no
 * legal recapture, or attacked by a cheaper piece. An equal trade is not hanging, and neither is
 * a piece whose only attacker is pinned. The king is never listed. It does not matter whose turn
 * it is: it answers "what could the other side take?", so it works right after `side` has moved.
 * Sorted by square. Throws on an invalid FEN.
 */
export function hangingPieces(fen: string, side: Side): HangingPiece[] {
  const game = withTurn(fen, opposite(side));
  const found = new Map<Square, HangingPiece>();
  for (const move of game.moves({ verbose: true })) {
    // A king "capture" appears when `side` is in check on its own turn. It is a check, not a loss.
    if (!move.captured || move.captured === 'k' || !winsMaterial(game, move)) continue;
    const square = targetSquare(move);
    const entry = found.get(square) ?? { square, piece: move.captured, attackers: [] };
    if (!entry.attackers.includes(move.from)) entry.attackers.push(move.from);
    found.set(square, entry);
  }
  return [...found.values()]
    .map((entry) => ({ ...entry, attackers: entry.attackers.sort() }))
    .sort((a, b) => compare(a.square, b.square));
}

/**
 * Captures `side` can make right now that win material: the taken piece has no legal recapture or
 * is worth more than the capturer. An equal trade or a capture into a defended square is not
 * free. Only for the side to move: if it is the other side's turn the result is empty, because
 * nothing can be played. One entry per legal move, so a capture that promotes appears once per
 * promotion piece. Sorted by from, then to, then promotion. Throws on an invalid FEN.
 */
export function freeCaptures(fen: string, side: Side): FreeCapture[] {
  const game = new Chess(fen);
  if (game.turn() !== colorOf(side)) return [];
  return game
    .moves({ verbose: true })
    .filter((move) => move.captured && winsMaterial(game, move))
    .map((move) => ({
      ...toSquares(move),
      captured: move.captured!,
      target: targetSquare(move),
    }))
    .sort(byMove);
}
