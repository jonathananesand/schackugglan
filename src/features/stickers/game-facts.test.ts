import { describe, expect, it } from 'vitest';
import type { GameResult } from '../../chess/result';
import type { Opponent } from '../play/game-store';
import { gameFacts } from './game-facts';

const ongoing: GameResult = { status: 'ongoing' };
const mate = (winner: 'w' | 'b'): GameResult => ({ status: 'checkmate', winner });
const draw: GameResult = { status: 'draw', reason: 'stalemate' };
const against = (level: Opponent['level'], plays: Opponent['plays']): Opponent => ({
  level,
  plays,
});

describe('gameFacts', () => {
  it('is nothing while the game goes on, or when it is a game for two', () => {
    expect(gameFacts(ongoing, against(1, 'black'))).toEqual({});
    expect(gameFacts(mate('w'), null)).toEqual({});
    expect(gameFacts(draw, null)).toEqual({});
  });

  it('counts a finished game against the computer, but beats nothing in a draw or a loss', () => {
    expect(gameFacts(draw, against(2, 'black'))).toEqual({ finishedGame: true });
    // The computer plays White and mates: the child lost.
    expect(gameFacts(mate('w'), against(5, 'white'))).toEqual({ finishedGame: true });
    expect(gameFacts(mate('b'), against(5, 'black'))).toEqual({ finishedGame: true });
  });

  it.each([1, 2, 3, 4, 5] as const)('beats level %s when the child gives the mate', (level) => {
    // The child is the side the computer does not play.
    expect(gameFacts(mate('w'), against(level, 'black'))).toEqual({
      finishedGame: true,
      levelsBeaten: [level],
    });
    expect(gameFacts(mate('b'), against(level, 'white'))).toEqual({
      finishedGame: true,
      levelsBeaten: [level],
    });
  });
});
