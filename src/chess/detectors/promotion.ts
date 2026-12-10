import { Chess, type Move, type Square } from 'chess.js';
import { byMove, colorOf, toSquares } from './position';
import type { MoveSquares, Side } from './types';

/**
 * How many moves of its own a side gets to promote in the short searches of the pawn goals, at
 * most. A pawn that needs more than this is too far away to be judged, and counts as not promoting.
 */
export const PROMOTION_HORIZON = 4;

/**
 * Spare moves a side gets on top of the fewest its nearest pawn needs (a pawn that is two steps
 * from the last rank gets three moves). Enough to bring a king or to take a pawn on the way, and
 * it keeps the search small.
 */
export const PROMOTION_SLACK = 1;

type Color = 'w' | 'b';

/**
 * True if the promotion just played (the piece now stands on `square`) stays: the side to move
 * has no legal capture of it. A promotion that is checkmate stays, a stalemate does not count.
 */
function sticks(game: Chess, square: Square): boolean {
  if (game.isStalemate()) return false;
  return !game.moves({ verbose: true }).some((reply) => reply.to === square && reply.captured);
}

/** The fewest moves `color` needs for one of its pawns to reach the last rank, ignoring blockers. */
function fewestMovesToPromote(game: Chess, color: Color): number {
  let fewest = Infinity;
  for (const row of game.board()) {
    for (const piece of row) {
      if (piece?.type !== 'p' || piece.color !== color) continue;
      const rank = Number(piece.square[1]);
      const toGo = color === 'w' ? 8 - rank : rank - 1;
      const onStart = color === 'w' ? rank === 2 : rank === 7;
      fewest = Math.min(fewest, onStart ? toGo - 1 : toGo);
    }
  }
  return fewest;
}

/** The moves `color` gets in the short search on `game`: see {@link PROMOTION_SLACK}. */
function movesAllowed(game: Chess, color: Color): number {
  return Math.min(PROMOTION_HORIZON, fewestMovesToPromote(game, color) + PROMOTION_SLACK);
}

/**
 * Whether `me`, to move in `game`, can force a promotion that stays within `movesLeft` of its own
 * moves. With `ends`, the opponent promoting first (a promotion that stays) ends the line as a
 * loss for `me`: that is a pawn race. Without it, only `me` promoting counts: the opponent's moves
 * are just moves, which is what stopping a pawn needs. Leaves `game` as it found it.
 */
function forcesPromotion(
  game: Chess,
  me: Color,
  movesLeft: number,
  ends: boolean,
  seen: Map<string, boolean>,
): boolean {
  if (movesLeft === 0 || fewestMovesToPromote(game, me) > movesLeft) return false;
  const key = `${game.fen().split(' ').slice(0, 4).join(' ')} ${movesLeft} ${ends}`;
  const known = seen.get(key);
  if (known !== undefined) return known;
  const found = game
    .moves({ verbose: true })
    .some((move) => wins(game, move, me, movesLeft, ends, seen));
  seen.set(key, found);
  return found;
}

/** Whether playing `move` (by `me`) in `game` forces a promotion in time. Leaves `game` as found. */
function wins(
  game: Chess,
  move: Move,
  me: Color,
  movesLeft: number,
  ends: boolean,
  seen: Map<string, boolean>,
): boolean {
  game.move(move);
  let result: boolean;
  if (move.promotion && sticks(game, move.to)) {
    result = true;
  } else if (game.isGameOver() || movesLeft === 1) {
    result = false;
  } else {
    result = game.moves({ verbose: true }).every((reply) => {
      game.move(reply);
      const lost =
        game.isGameOver() || (ends && reply.promotion !== undefined && sticks(game, reply.to));
      const forced = !lost && forcesPromotion(game, me, movesLeft - 1, ends, seen);
      game.undo();
      return forced;
    });
  }
  game.undo();
  return result;
}

/**
 * True if `side`, to move in `game`, can force a promotion that stays within
 * {@link PROMOTION_HORIZON} of its own moves, whatever the other side does. The other side's own
 * promotions are just moves here. This is the question behind stopping a pawn: it is stopped when
 * the enemy cannot do this. Leaves `game` as it found it.
 */
export function canForcePromotion(
  game: Chess,
  side: Side,
  seen: Map<string, boolean> = new Map(),
): boolean {
  const me = colorOf(side);
  return forcesPromotion(game, me, movesAllowed(game, me), false, seen);
}

/**
 * The promotions `side` can play now that the child should find: a pawn reaching the last rank and
 * becoming a queen (the only piece taught, so a rook, bishop or knight is never in the list),
 * where the new queen cannot be taken at once and the move is not stalemate. A promotion that
 * captures counts. Only for the side to move: if it is the other side's turn the result is empty.
 * Sorted by from, then to. Throws on an invalid FEN.
 */
export function promotingMoves(fen: string, side: Side): MoveSquares[] {
  const game = new Chess(fen);
  if (game.turn() !== colorOf(side)) return [];
  const found: MoveSquares[] = [];
  for (const move of game.moves({ verbose: true })) {
    if (move.promotion !== 'q') continue;
    game.move(move);
    if (sticks(game, move.to)) found.push(toSquares(move));
    game.undo();
  }
  return found.sort(byMove);
}

/**
 * The moves that win a pawn race: first moves of `side` after which, whatever the other side
 * does, `side` is the first to promote a pawn, within {@link PROMOTION_HORIZON} of its own moves,
 * and the new piece is not taken at once. The other side promoting first (with a piece that
 * stays) loses the race for `side`. Taking the other pawn, or getting a king in its way, is part
 * of winning it. Only for the side to move. Sorted by from, then to. Throws on an invalid FEN.
 */
export function raceWinningMoves(fen: string, side: Side): MoveSquares[] {
  const game = new Chess(fen);
  const me = colorOf(side);
  if (game.turn() !== me) return [];
  const seen = new Map<string, boolean>();
  const movesLeft = movesAllowed(game, me);
  return game
    .moves({ verbose: true })
    .filter((move) => wins(game, move, me, movesLeft, true, seen))
    .map(toSquares)
    .sort(byMove);
}
