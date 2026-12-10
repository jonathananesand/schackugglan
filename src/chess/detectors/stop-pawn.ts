import { Chess, type Square } from 'chess.js';
import { canForcePromotion } from './promotion';
import { byMove, colorOf, opposite, toSquares, withTurn } from './position';
import type { MoveSquares, Side } from './types';

/**
 * The squares of the pawns of `side` that are passed: no enemy pawn stands ahead of it on its own
 * file or a neighbouring one. Sorted.
 */
export function passedPawns(fen: string, side: Side): Square[] {
  const board = new Chess(fen).board().flat();
  const color = colorOf(side);
  const enemyPawns = board.filter((piece) => piece?.type === 'p' && piece.color !== color);
  return board
    .filter((piece) => piece?.type === 'p' && piece.color === color)
    .flatMap((piece) => (piece ? [piece.square] : []))
    .filter((square) =>
      enemyPawns.every((enemy) => {
        if (!enemy) return true;
        const sameOrNextFile = Math.abs(enemy.square.charCodeAt(0) - square.charCodeAt(0)) <= 1;
        const ahead =
          color === 'w'
            ? Number(enemy.square[1]) > Number(square[1])
            : Number(enemy.square[1]) < Number(square[1]);
        return !(sameOrNextFile && ahead);
      }),
    )
    .sort();
}

/**
 * True if `side`, to move in `fen`, faces a promotion: if `side` did nothing and passed the move,
 * the enemy could force a pawn to promote (and the new piece to stay) within a few moves, see
 * `PROMOTION_HORIZON`. False when it is not `side`'s turn. Throws on an invalid FEN.
 */
export function promotionThreatened(fen: string, side: Side): boolean {
  if (new Chess(fen).turn() !== colorOf(side)) return false;
  return canForcePromotion(withTurn(fen, opposite(side)), opposite(side));
}

/**
 * The moves of `side` after which the enemy can no longer force a promotion that stays, within the
 * same short search as {@link promotionThreatened}: capturing the pawn, putting something in its
 * way, getting a king to it in time, or guarding the last square. Every legal move that does this
 * is listed, whether or not there was a threat. Only for the side to move. Sorted by from, then to.
 * Throws on an invalid FEN.
 */
export function stoppingMoves(fen: string, side: Side): MoveSquares[] {
  const game = new Chess(fen);
  if (game.turn() !== colorOf(side)) return [];
  const seen = new Map<string, boolean>();
  return game
    .moves({ verbose: true })
    .filter((move) => {
      game.move(move);
      const stopped = !canForcePromotion(game, opposite(side), seen);
      game.undo();
      return stopped;
    })
    .map(toSquares)
    .sort(byMove);
}
