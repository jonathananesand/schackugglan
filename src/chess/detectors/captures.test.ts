import { describe, expect, it } from 'vitest';
import { freeCaptureFixtures } from './fixtures';
import { freeCaptures } from './hanging';

describe('freeCaptures', () => {
  it.each(freeCaptureFixtures)('$name', ({ fen, side, captures }) => {
    expect(freeCaptures(fen, side)).toEqual(captures);
  });
});
