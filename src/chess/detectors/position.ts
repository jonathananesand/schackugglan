import { Chess, type Color, type Move } from 'chess.js';
import type { MoveSquares, Side } from './types';

export function colorOf(side: Side): Color {
  return side === 'white' ? 'w' : 'b';
}

/** Plain string ordering, for sorting squares and promotion letters. */
export function compare(a: string, b: string): number {
  return a < b ? -1 : a > b ? 1 : 0;
}

export function opposite(side: Side): Side {
  return side === 'white' ? 'black' : 'white';
}

/**
 * The legal moves of `side` that pass `keep`, as squares, sorted by from, then to, then promotion.
 * Empty when it is not `side`'s turn: nothing can be played, so there is nothing to find.
 */
export function legalMovesWhere(
  fen: string,
  side: Side,
  keep: (move: Move) => boolean,
): MoveSquares[] {
  const game = new Chess(fen);
  if (game.turn() !== colorOf(side)) return [];
  return game.moves({ verbose: true }).filter(keep).map(toSquares).sort(byMove);
}

/** A chess.js move as squares, with `promotion` left out unless the move promotes. */
export function toSquares(move: Move): MoveSquares {
  return {
    from: move.from,
    to: move.to,
    ...(move.promotion && { promotion: move.promotion as MoveSquares['promotion'] }),
  };
}

/** Orders moves by from, then to, then promotion. */
export function byMove(a: MoveSquares, b: MoveSquares): number {
  return (
    compare(a.from, b.from) || compare(a.to, b.to) || compare(a.promotion ?? '', b.promotion ?? '')
  );
}

/**
 * The position with `side` to move. If it is the other side's turn the turn is handed over, which
 * also drops the en passant square (it belongs to the side that just moved). Throws on a bad FEN.
 */
export function withTurn(fen: string, side: Side): Chess {
  const game = new Chess(fen);
  if (game.turn() === colorOf(side)) return game;
  const fields = fen.trim().split(/\s+/);
  fields[1] = colorOf(side);
  fields[3] = '-';
  return new Chess(fields.join(' '));
}
