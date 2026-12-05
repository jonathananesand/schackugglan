import { describe, expect, it } from 'vitest';
import { hangingFixtures } from './fixtures';
import { hangingPieces } from './hanging';

describe('hangingPieces', () => {
  it.each(hangingFixtures)('$name', ({ fen, side, hanging }) => {
    expect(hangingPieces(fen, side)).toEqual(hanging);
  });
});
