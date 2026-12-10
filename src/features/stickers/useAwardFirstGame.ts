import { useEffect } from 'react';
import { awardEarned } from './award';

/**
 * Gives the "first game" sticker when a game against the computer has been played to the end,
 * whatever the result. `finished` is true while such a game is over: a game for two on one device
 * does not count. Awarding again is safe, so a second game changes nothing.
 */
export function useAwardFirstGame(finished: boolean): void {
  useEffect(() => {
    if (finished) void awardEarned({ finishedGame: true });
  }, [finished]);
}
