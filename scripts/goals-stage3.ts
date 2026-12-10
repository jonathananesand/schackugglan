// The Stage 3 goals (T31) for the lesson validator: captureBest, fork, pinOrSkewer. Each function
// returns the problems with the accepted moves (in UCI) of one exercise; the side to move is
// `side` and every accepted move is known to be legal.
import type { Square } from 'chess.js';
import { captureGains, bestCaptures } from '../src/chess/detectors/best-capture';
import { forkInfo, forkMoves } from '../src/chess/detectors/fork';
import { pinOrSkewerInfo, pinOrSkewerMoves } from '../src/chess/detectors/pin-skewer';
import type { MoveSquares, Side } from '../src/chess/detectors/types';

function uciOf(move: MoveSquares): string {
  return `${move.from}${move.to}${move.promotion ?? ''}`;
}

function squaresOf(uci: string): MoveSquares {
  const promotion = uci.slice(4) as MoveSquares['promotion'] | '';
  return {
    from: uci.slice(0, 2) as Square,
    to: uci.slice(2, 4) as Square,
    ...(promotion && { promotion }),
  };
}

function plural(count: number): string {
  return count === 1 ? '1 piece' : `${count} pieces`;
}

/** Every move in `wanted` that is missing from `accepted`, as one problem each. */
function missing(wanted: MoveSquares[], accepted: string[], what: string): string[] {
  return wanted
    .map(uciOf)
    .filter((uci) => !accepted.includes(uci))
    .map((uci) => `${uci} ${what} but is not accepted`);
}

/**
 * `captureBest`: every accepted move is a capture that wins the most material (piece values
 * 1/3/3/5/9, after the recaptures on its square), every capture that ties for the most is
 * accepted, and the most is more than nothing.
 */
export function captureBestProblems(fen: string, side: Side, accepted: string[]): string[] {
  const best = bestCaptures(fen, side);
  if (best.length === 0) return ['no capture wins material here, so there is no best capture'];
  const most = best[0]!.gain;
  const gains = captureGains(fen, side);
  const problems: string[] = [];
  for (const uci of accepted) {
    const capture = gains.find((candidate) => uciOf(candidate) === uci);
    if (!capture) problems.push(`${uci} is not a capture`);
    else if (capture.gain !== most) {
      problems.push(
        `${uci} is not the best capture (it nets ${capture.gain} pawns, the best nets ${most})`,
      );
    }
  }
  problems.push(...missing(best, accepted, 'wins as much as the best capture'));
  return problems;
}

/**
 * `fork`: every accepted move leaves the moved piece attacking two or more enemy pieces that are
 * worth winning (worth more than it, or undefended) without it being taken for free, and every
 * such move in the position is accepted.
 */
export function forkProblems(fen: string, side: Side, accepted: string[]): string[] {
  const problems: string[] = [];
  for (const uci of accepted) {
    const info = forkInfo(fen, squaresOf(uci));
    if (info.targets.length < 2) {
      problems.push(
        `${uci} is not a fork: it attacks ${plural(info.targets.length)} worth winning`,
      );
    } else if (!info.safe) {
      problems.push(`${uci} loses the forking piece: the enemy can take it for free`);
    }
  }
  problems.push(...missing(forkMoves(fen, side), accepted, 'is a fork in this position'));
  return problems;
}

/**
 * `pinOrSkewer`: every accepted move lines up two enemy pieces worth different amounts on a line
 * with the moved bishop, rook or queen, without it being taken for free, and every such move in
 * the position is accepted.
 */
export function pinOrSkewerProblems(fen: string, side: Side, accepted: string[]): string[] {
  const problems: string[] = [];
  for (const uci of accepted) {
    const info = pinOrSkewerInfo(fen, squaresOf(uci));
    if (info.lineUps.length === 0) {
      problems.push(`${uci} does not pin or skewer anything`);
    } else if (!info.safe) {
      problems.push(`${uci} loses the piece that lines up: the enemy can take it for free`);
    }
  }
  problems.push(...missing(pinOrSkewerMoves(fen, side), accepted, 'pins or skewers here'));
  return problems;
}
