import { beforeEach, describe, expect, it } from 'vitest';
import i18n from '../../i18n';
import { describeHintMove } from './hint-text';

const START = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';

describe('describeHintMove', () => {
  const t = i18n.t.bind(i18n);

  beforeEach(async () => {
    await i18n.changeLanguage('sv');
  });

  it('names the piece and both squares, so the move can be read out as well as seen', () => {
    expect(describeHintMove(t, START, { from: 'g1', to: 'f3' })).toBe(
      'Flytta springaren från g1 till f3.',
    );
  });

  it('speaks English when asked to', async () => {
    await i18n.changeLanguage('en');
    expect(describeHintMove(i18n.t.bind(i18n), START, { from: 'e2', to: 'e4' })).toBe(
      'Move the pawn from e2 to e4.',
    );
  });
});
