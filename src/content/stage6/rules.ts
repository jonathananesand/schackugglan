import { Chess, type Move } from 'chess.js';
import { freeCaptures, hangingPieces, mateInOne, type Side } from '../../chess/detectors';
import { opposite, withTurn } from '../../chess/detectors/position';
import { threatsAgainst } from '../../chess/detectors/threats';

/**
 * The small rules that say which moves follow an opening principle. They are used by
 * `stage6.test.ts` (and by the script that listed the accepted sets), never by the app: the
 * accepted moves in the lessons are fixed lists, and the test checks each list against its rule.
 */

export const sideOf = (fen: string): Side => (new Chess(fen).turn() === 'w' ? 'white' : 'black');

export function uciOf(move: Pick<Move, 'from' | 'to' | 'promotion'>): string {
  return `${move.from}${move.to}${move.promotion ?? ''}`;
}

/** Principle 1, take the centre: a pawn moves to d4, e4, d5 or e5. */
export function isCentrePawnMove(move: Move): boolean {
  return move.piece === 'p' && ['d4', 'e4', 'd5', 'e5'].includes(move.to);
}

/**
 * Principle 2, develop: a knight or bishop that stands on its own back rank moves off it. A
 * knight does not go to the edge of the board (the a and h files), where it sees little.
 */
export function isDevelopingMove(move: Move): boolean {
  if (move.piece !== 'n' && move.piece !== 'b') return false;
  const backRank = move.color === 'w' ? '1' : '8';
  if (move.from[1] !== backRank || move.to[1] === backRank) return false;
  return !(move.piece === 'n' && (move.to[0] === 'a' || move.to[0] === 'h'));
}

/** Principle 3, castle: a short or a long castling. */
export function isCastle(move: Move): boolean {
  return move.isKingsideCastle() || move.isQueensideCastle();
}

/** True if `side` could castle, were it its turn, in the position `fen`. */
export function canCastle(fen: string, side: Side): boolean {
  return withTurn(fen, side)
    .moves({ verbose: true })
    .some((move) => isCastle(move));
}

/** Principle 3b, get ready to castle: after the move, castling is possible (and was not before). */
export function makesCastlingPossible(fen: string, move: Move): boolean {
  const side = sideOf(fen);
  if (canCastle(fen, side)) return false;
  const game = new Chess(fen);
  game.move(move);
  return canCastle(game.fen(), side);
}

/** True if the move leaves nothing that can be taken for free, and no mate in 1 for the other side. */
export function leavesNoDanger(fen: string, move: Move): boolean {
  const side = sideOf(fen);
  const game = new Chess(fen);
  game.move(move);
  if (hangingPieces(game.fen(), side).length > 0) return false;
  return mateInOne(game.fen(), opposite(side)).length === 0;
}

/**
 * True if the position is a calm one: nothing of the side to move can be taken or mated, it is
 * not in check, and it has no free capture to make. So the principle is the only thing to think of.
 */
export function isCalm(fen: string): boolean {
  const side = sideOf(fen);
  const threats = threatsAgainst(fen, side);
  return (
    !new Chess(fen).inCheck() &&
    threats.hanging.length === 0 &&
    threats.mates.length === 0 &&
    freeCaptures(fen, side).length === 0
  );
}

/** Every legal move for which `rule` holds and that leaves no danger, as UCI, sorted. */
export function movesFollowing(fen: string, rule: (move: Move) => boolean): string[] {
  const game = new Chess(fen);
  return game
    .moves({ verbose: true })
    .filter((move) => rule(move) && leavesNoDanger(fen, move))
    .map(uciOf)
    .sort();
}
