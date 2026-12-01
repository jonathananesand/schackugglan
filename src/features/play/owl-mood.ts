import type { GameResult } from '../../chess/result';
import type { OwlMood } from '../../components/Owl';

/**
 * The owl's mood for the state of the game. Only events the app really has: it cheers when
 * someone gives mate, is glad when a game ends in a draw and is neutral otherwise. Ordinary
 * moves and captures change nothing, because in a game for two one child's capture is the
 * other's loss. `oj` is never used here: a result is not a mistake.
 */
export function moodForResult(result: GameResult): OwlMood {
  switch (result.status) {
    case 'checkmate':
      return 'hurra';
    case 'draw':
      return 'glad';
    case 'ongoing':
      return 'neutral';
  }
}

/**
 * The mood while playing the computer. The game result still comes first. Otherwise the owl
 * thinks while the engine works and says oj when it could not answer: both are things the app
 * really does, unlike a child's blunder, which the owl never judges.
 */
export function moodForGame(
  result: GameResult,
  engine: { thinking: boolean; engineFailed: boolean },
): OwlMood {
  if (result.status !== 'ongoing') return moodForResult(result);
  if (engine.engineFailed) return 'oj';
  if (engine.thinking) return 'tanker';
  return 'neutral';
}
