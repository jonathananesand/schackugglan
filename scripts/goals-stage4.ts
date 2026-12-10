// The Stage 4 goals (T32) for the lesson validator: parryThreat, defendMate, mateIn2. Each function
// returns the problems with the accepted moves (in UCI) of one exercise; the side to move is
// `side` and every accepted move is known to be legal.
import { Chess } from 'chess.js';
import { mateInTwo } from '../src/chess/detectors/mate-in-two';
import { mateDefences, parryingMoves, threatsAgainst } from '../src/chess/detectors/threats';
import type { MoveSquares, Side } from '../src/chess/detectors/types';

const IN_CHECK = 'the side to move is in check, so this is a different exercise (escape the check)';

function uciOf(move: MoveSquares): string {
  return `${move.from}${move.to}${move.promotion ?? ''}`;
}

/**
 * Problems of an accepted set against the complete set of moves that reach the goal: an accepted
 * move that does not reach it, and a move that reaches it but is not accepted. `notGood` and
 * `notAccepted` build the messages from the move in UCI.
 */
function setProblems(
  accepted: string[],
  good: MoveSquares[],
  notGood: (uci: string) => string,
  notAccepted: (uci: string) => string,
): string[] {
  const goodSet = new Set(good.map(uciOf));
  return [
    ...accepted.filter((uci) => !goodSet.has(uci)).map(notGood),
    ...[...goodSet].filter((uci) => !accepted.includes(uci)).map(notAccepted),
  ];
}

/** Why `uci`, played from `fen`, leaves a threat against `side`. */
function leftOver(fen: string, side: Side, uci: string): string {
  const after = new Chess(fen);
  after.move({
    from: uci.slice(0, 2),
    to: uci.slice(2, 4),
    promotion: uci.slice(4) || undefined,
  });
  const left = threatsAgainst(after.fen(), side);
  return [
    ...(left.hanging.length > 0 ? ['a piece can still be taken for free'] : []),
    ...(left.mates.length > 0 ? ['the opponent can still give mate in 1'] : []),
  ].join(' and ');
}

/**
 * `parryThreat`: the opponent threatens a free capture or a mate in 1. Every accepted move leaves
 * no threat and makes no new one, and every legal move that does that is accepted.
 */
export function parryThreatProblems(fen: string, side: Side, accepted: string[]): string[] {
  if (new Chess(fen).inCheck()) return [IN_CHECK];
  const threats = threatsAgainst(fen, side);
  if (threats.hanging.length === 0 && threats.mates.length === 0) {
    return ['there is no threat against the side to move, so there is nothing to parry'];
  }
  return setProblems(
    accepted,
    parryingMoves(fen, side),
    (uci) => `${uci} does not parry the threat: ${leftOver(fen, side, uci)}`,
    (uci) => `${uci} parries the threat but is not accepted`,
  );
}

/**
 * `defendMate`: the opponent threatens a mate in 1. The accepted moves are exactly the moves after
 * which it has none. Pieces left hanging do not matter here.
 */
export function defendMateProblems(fen: string, side: Side, accepted: string[]): string[] {
  if (new Chess(fen).inCheck()) return [IN_CHECK];
  if (threatsAgainst(fen, side).mates.length === 0) {
    return ['the opponent has no mate in 1, so there is no mate to stop'];
  }
  return setProblems(
    accepted,
    mateDefences(fen, side),
    (uci) => `${uci} does not stop the mate`,
    (uci) => `${uci} stops the mate but is not accepted`,
  );
}

/**
 * `mateIn2`: the accepted moves are exactly the first moves that force mate in two moves or
 * fewer, whatever the opponent answers. A mate in one counts, a stalemate does not.
 */
export function mateIn2Problems(fen: string, side: Side, accepted: string[]): string[] {
  return setProblems(
    accepted,
    mateInTwo(fen, side),
    (uci) => `${uci} does not force mate in 2`,
    (uci) => `${uci} forces mate in 2 or sooner but is not accepted`,
  );
}
