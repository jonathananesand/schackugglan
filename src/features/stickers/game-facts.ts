import type { GameResult } from '../../chess/result';
import type { Opponent } from '../play/game-store';
import type { EarnedFacts } from './earned';

/**
 * What a game that is over says about the stickers. Nothing while it goes on and in a game for
 * two. Against the computer the game counts as finished, whatever the result, and it is a win for
 * the child only when the child gives the mate: the child plays the colour the computer does not.
 * A draw or a loss beats nothing. (There is no resigning in this app.)
 */
export function gameFacts(result: GameResult, opponent: Opponent | null): EarnedFacts {
  if (result.status === 'ongoing' || !opponent) return {};
  const childPlays = opponent.plays === 'white' ? 'b' : 'w';
  const won = result.status === 'checkmate' && result.winner === childPlays;
  return won ? { finishedGame: true, levelsBeaten: [opponent.level] } : { finishedGame: true };
}
