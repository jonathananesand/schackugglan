import { Chess } from 'chess.js';
import { hangingPieces } from './hanging';
import { mateInOne } from './mate';
import { byMove, colorOf, opposite, toSquares, withTurn } from './position';
import type { HangingPiece, MoveSquares, Side } from './types';

/** What the other side could do to `side` if it were its turn. */
export interface Threats {
  /** Pieces of `side` that can be taken for free. */
  hanging: HangingPiece[];
  /** Moves of the other side that would checkmate `side`. */
  mates: MoveSquares[];
}

/**
 * The real threats against `side`: pieces the other side wins by capturing (see `hangingPieces`)
 * and moves that would checkmate. It does not matter whose turn it is: it answers "what would the
 * other side do next?". Only meant for a position where `side` is not in check. Throws on an
 * invalid FEN.
 */
export function threatsAgainst(fen: string, side: Side): Threats {
  const other = opposite(side);
  return {
    hanging: hangingPieces(fen, side),
    mates: mateInOne(withTurn(fen, other).fen(), other),
  };
}

/** The legal moves of `side` after which `isGood` holds for the position, sorted. */
function movesLeaving(fen: string, side: Side, isGood: (after: string) => boolean): MoveSquares[] {
  const game = new Chess(fen);
  if (game.turn() !== colorOf(side)) return [];
  const good: MoveSquares[] = [];
  for (const move of game.moves({ verbose: true })) {
    game.move(move);
    if (isGood(game.fen())) good.push(toSquares(move));
    game.undo();
  }
  return good.sort(byMove);
}

/**
 * Moves of `side` after which no threat is left: nothing can be taken for free and there is no
 * mate in one. A move that creates a new threat does not count. Only for the side to move: if it
 * is the other side's turn the result is empty. One entry per legal move, so a promotion appears
 * once per piece. Sorted by from, then to, then promotion. Throws on an invalid FEN.
 */
export function parryingMoves(fen: string, side: Side): MoveSquares[] {
  const other = opposite(side);
  // The mate check is much cheaper than the hanging check, so it goes first.
  return movesLeaving(
    fen,
    side,
    (after) => mateInOne(after, other).length === 0 && hangingPieces(after, side).length === 0,
  );
}

/**
 * Moves of `side` after which the other side has no mate in one, whatever else is left hanging.
 * Only for the side to move: if it is the other side's turn the result is empty. One entry per
 * legal move. Sorted by from, then to, then promotion. Throws on an invalid FEN.
 */
export function mateDefences(fen: string, side: Side): MoveSquares[] {
  const other = opposite(side);
  return movesLeaving(fen, side, (after) => mateInOne(after, other).length === 0);
}
