import { describe, expect, it } from 'vitest';
import { gameResult } from '../../chess/result';
import { moodForResult } from './owl-mood';

const FOOLS_MATE = '1. f3 e5 2. g4 Qh4#';
const STALEMATE_FEN = '7k/5Q2/6K1/8/8/8/8/8 b - - 0 1';
const START_FEN = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';

describe('moodForResult', () => {
  it('is neutral while the game goes on', () => {
    expect(moodForResult(gameResult({ fen: START_FEN }))).toBe('neutral');
  });

  it('cheers when someone gives checkmate, whichever side it is', () => {
    expect(moodForResult(gameResult({ pgn: FOOLS_MATE }))).toBe('hurra');
    expect(moodForResult({ status: 'checkmate', winner: 'w' })).toBe('hurra');
  });

  it('is glad, not sad, when the game is drawn', () => {
    expect(moodForResult(gameResult({ fen: STALEMATE_FEN }))).toBe('glad');
  });

  it('never says oj: a game result is not a mistake', () => {
    for (const result of [
      { status: 'ongoing' },
      { status: 'checkmate', winner: 'b' },
      { status: 'draw', reason: 'fifty-move' },
    ] as const) {
      expect(moodForResult(result)).not.toBe('oj');
    }
  });
});
