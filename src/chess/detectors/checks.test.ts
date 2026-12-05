import { describe, expect, it } from 'vitest';
import { checksAvailable } from './checks';
import { checksAvailableFixtures } from './fixtures';

describe('checksAvailable', () => {
  it.each(checksAvailableFixtures)('$name', ({ fen, side, moves }) => {
    expect(checksAvailable(fen, side)).toEqual(moves);
  });
});
