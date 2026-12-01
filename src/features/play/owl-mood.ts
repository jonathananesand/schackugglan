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
