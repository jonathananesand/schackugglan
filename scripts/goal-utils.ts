// Small helpers shared by the goal checks of the lesson validator (goals-stage3.ts, goals-stage4.ts).
import type { Square } from 'chess.js';
import type { MoveSquares } from '../src/chess/detectors/types';

/** A move as UCI: `e2e4`, or `e7e8q` for a promotion. */
export function uciOf(move: MoveSquares): string {
  return `${move.from}${move.to}${move.promotion ?? ''}`;
}

/** The squares (and promotion piece, if any) of a UCI move. */
export function squaresOf(uci: string): MoveSquares {
  const promotion = uci.slice(4) as MoveSquares['promotion'] | '';
  return {
    from: uci.slice(0, 2) as Square,
    to: uci.slice(2, 4) as Square,
    ...(promotion && { promotion }),
  };
}

/** Every move in `wanted` that is not in `accepted`, as one problem each, built from its UCI. */
export function notAcceptedProblems(
  wanted: MoveSquares[],
  accepted: string[],
  message: (uci: string) => string,
): string[] {
  return [...new Set(wanted.map(uciOf))].filter((uci) => !accepted.includes(uci)).map(message);
}

/**
 * Problems of an accepted set against the complete set of moves that reach the goal: an accepted
 * move that does not reach it, and a move that reaches it but is not accepted. `notGood` and
 * `notAccepted` build the messages from the move in UCI.
 */
export function setProblems(
  accepted: string[],
  good: MoveSquares[],
  notGood: (uci: string) => string,
  notAccepted: (uci: string) => string,
): string[] {
  const goodSet = new Set(good.map(uciOf));
  return [
    ...accepted.filter((uci) => !goodSet.has(uci)).map(notGood),
    ...notAcceptedProblems(good, accepted, notAccepted),
  ];
}
