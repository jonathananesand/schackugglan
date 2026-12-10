import { Chess, type Move, type Square } from 'chess.js';
import { byMove, colorOf, toSquares } from './position';
import { PIECE_VALUE } from './values';
import type { MoveSquares, Side } from './types';

/** A capture and what it wins in pawns once the whole exchange on its square is played out. */
export interface CaptureGain extends MoveSquares {
  gain: number;
}

/** What one move wins at once: the piece taken, and the step up when a pawn promotes. */
function takenValue(move: Move): number {
  const taken = move.captured ? PIECE_VALUE[move.captured] : 0;
  return taken + (move.promotion ? PIECE_VALUE[move.promotion] - PIECE_VALUE.p : 0);
}

/**
 * The most the side to move can win by taking on `square` again and again, never less than 0
 * because it may stop. Legal moves do the work, so a pinned recapturer is not counted.
 */
function exchangeGain(game: Chess, square: Square): number {
  let best = 0;
  for (const reply of game.moves({ verbose: true })) {
    if (reply.to !== square || !reply.captured || reply.captured === 'k') continue;
    game.move(reply);
    best = Math.max(best, takenValue(reply) - exchangeGain(game, square));
    game.undo();
  }
  return best;
}

/**
 * Every capture `side` can make, with what it wins in pawns (1/3/3/5/9) after the other side has
 * taken back as often as it pays. 0 is an equal trade, below 0 loses material. Only the exchange
 * on the capture's own square is counted: threats elsewhere on the board are not. Only for the
 * side to move: if it is the other side's turn the result is empty. One entry per legal move, so
 * a capture that promotes appears once per piece. Sorted by from, then to, then promotion.
 * Throws on an invalid FEN.
 */
export function captureGains(fen: string, side: Side): CaptureGain[] {
  const game = new Chess(fen);
  if (game.turn() !== colorOf(side)) return [];
  return game
    .moves({ verbose: true })
    .filter((move) => move.captured && move.captured !== 'k')
    .map((move) => {
      game.move(move);
      const gain = takenValue(move) - exchangeGain(game, move.to);
      game.undo();
      return { ...toSquares(move), gain };
    })
    .sort(byMove);
}

/**
 * The captures that win the most material, all of them when several tie. Empty when no capture
 * wins anything: an equal trade is not "winning", so a position with only trades has no answer.
 * Same rules and order as `captureGains`.
 */
export function bestCaptures(fen: string, side: Side): CaptureGain[] {
  const gains = captureGains(fen, side);
  const most = Math.max(0, ...gains.map((capture) => capture.gain));
  return most > 0 ? gains.filter((capture) => capture.gain === most) : [];
}
