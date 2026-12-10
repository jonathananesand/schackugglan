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

/** The position after the move `uci` (`e2e4`, or `e7e8q` for a promotion), or null if it is not legal there. */
export function fenAfter(fen: string, uci: string): string | null {
  const game = new Chess(fen);
  try {
    game.move({
      from: uci.slice(0, 2),
      to: uci.slice(2, 4),
      ...(uci.length > 4 && { promotion: uci.slice(4) }),
    });
  } catch {
    return null;
  }
  return game.fen();
}

export interface PositionInfo {
  turn: 'white' | 'black';
  inCheck: boolean;
  /** Every piece that can move, with the squares it can move to. Empty when the game is over. */
  destinations: Map<Square, Square[]>;
}

/** What a board needs to know to show a position and accept moves. */
export function positionInfo(fen: string): PositionInfo {
  const game = new Chess(fen);
  const destinations = new Map<Square, Square[]>();
  for (const move of game.moves({ verbose: true })) {
    const list = destinations.get(move.from) ?? [];
    if (!list.includes(move.to)) list.push(move.to);
    destinations.set(move.from, list);
  }
  for (const list of destinations.values()) list.sort();
  return {
    turn: game.turn() === 'w' ? 'white' : 'black',
    inCheck: game.inCheck(),
    destinations,
  };
}
