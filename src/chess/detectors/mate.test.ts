import { describe, expect, it } from 'vitest';
import { mateInOneFixtures } from './fixtures';
import { mateInOne } from './mate';

describe('mateInOne', () => {
  it.each(mateInOneFixtures)('$name', ({ fen, side, moves }) => {
    expect(mateInOne(fen, side)).toEqual(moves);
  });
});
