import { useEffect, useState } from 'react';
import type { GameResult } from '../../chess/result';
import type { Opponent } from '../play/game-store';
import { awardEarned } from './award';
import { gameFacts } from './game-facts';
import type { StickerId } from './sticker-ids';

/**
 * Gives the playing profile the stickers a game against the computer has earned, once it is over:
 * "first game" whatever the result, and the animal of the level when the child won. Answers the ones
 * that are new in this game, to be told under the result. A game for two earns nothing. Awarding
 * again is safe, so a second game, or a game that is taken back and finished again, changes nothing.
 * `gameNo` tells the games apart: the list starts again with each.
 */
export function useAwardGameStickers(
  result: GameResult,
  opponent: Opponent | null,
  gameNo: number,
): StickerId[] {
  const [fresh, setFresh] = useState<{ gameNo: number; ids: StickerId[] }>({ gameNo, ids: [] });
  const facts = gameFacts(result, opponent);
  const finished = facts.finishedGame === true;
  const level = facts.levelsBeaten?.[0];

  useEffect(() => {
    if (!finished) return;
    void awardEarned({
      finishedGame: true,
      ...(level !== undefined && { levelsBeaten: [level] }),
    }).then((ids) => {
      if (ids.length === 0) return;
      setFresh((prev) => ({
        gameNo,
        ids: prev.gameNo === gameNo ? [...prev.ids, ...ids] : ids,
      }));
    });
  }, [finished, level, gameNo]);

  return fresh.gameNo === gameNo ? fresh.ids : [];
}
