// The Stage 5 goals (T38) for the lesson validator: promote and stopPawn. Each function returns the
// problems with the accepted moves (in UCI) of one exercise; the side to move is `side` and every
// accepted move is known to be legal. The exact meaning of each goal is written in types.ts.
import { Chess } from 'chess.js';
import { promotingMoves, raceWinningMoves } from '../src/chess/detectors/promotion';
import { passedPawns, promotionThreatened, stoppingMoves } from '../src/chess/detectors/stop-pawn';
import type { Side } from '../src/chess/detectors/types';
import { setProblems, squaresOf } from './goal-utils';

/** Why `uci`, a legal move in `fen`, is not a queen promotion the child should find. */
function notPromotionReason(fen: string, uci: string): string {
  const game = new Chess(fen);
  const move = game.move(squaresOf(uci));
  if (!move.promotion) return 'does not promote a pawn';
  if (move.promotion !== 'q')
    return 'promotes to something other than a queen (only the queen is taught)';
  if (game.isStalemate()) return 'is stalemate';
  return 'leaves the new queen where it can be taken at once';
}

/**
 * `promote`: when a pawn can promote now, the accepted moves are exactly the queen promotions that
 * stay (not taken at once, not stalemate). When none can, the position is a pawn race and they are
 * exactly the moves that win it.
 */
export function promoteProblems(fen: string, side: Side, accepted: string[]): string[] {
  const canPromoteNow = new Chess(fen).moves({ verbose: true }).some((move) => move.promotion);
  if (canPromoteNow) {
    return setProblems(
      accepted,
      promotingMoves(fen, side),
      (uci) => `${uci} ${notPromotionReason(fen, uci)}`,
      (uci) => `${uci} is a queen promotion that stays but is not accepted`,
    );
  }
  return setProblems(
    accepted,
    raceWinningMoves(fen, side),
    (uci) => `${uci} does not win the pawn race`,
    (uci) => `${uci} wins the pawn race but is not accepted`,
  );
}

/**
 * `stopPawn`: an enemy passed pawn would promote if nothing is done. The accepted moves are exactly
 * the moves after which the enemy cannot force a promotion that stays.
 */
export function stopPawnProblems(fen: string, side: Side, accepted: string[]): string[] {
  if (new Chess(fen).inCheck()) {
    return ['the side to move is in check, so this is a different exercise (escape the check)'];
  }
  const enemy: Side = side === 'white' ? 'black' : 'white';
  if (passedPawns(fen, enemy).length === 0) return ['there is no passed enemy pawn to stop'];
  if (!promotionThreatened(fen, side)) {
    return [
      'the enemy pawn would not promote even if nothing is done, so there is nothing to stop',
    ];
  }
  return setProblems(
    accepted,
    stoppingMoves(fen, side),
    (uci) => `${uci} does not stop the pawn`,
    (uci) => `${uci} stops the pawn but is not accepted`,
  );
}
