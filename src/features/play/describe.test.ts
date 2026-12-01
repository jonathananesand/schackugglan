import { Chess } from 'chess.js';
import { beforeEach, describe, expect, it } from 'vitest';
import i18n from '../../i18n';
import { describeMove, describeResult } from './describe';

/** The last move after playing SAN moves (or starting from a FEN). */
function last(moves: string[], fen?: string) {
  const game = new Chess(fen);
  for (const move of moves) game.move(move);
  const move = game.history({ verbose: true }).at(-1);
  if (!move) throw new Error('no move');
  return move;
}

describe('describeMove', () => {
  const t = i18n.t.bind(i18n);

  beforeEach(async () => {
    await i18n.changeLanguage('sv');
  });

  it('says who moved what, from where to where', () => {
    expect(describeMove(t, last(['e4']))).toBe('Vit flyttade bonden från e2 till e4.');
    expect(describeMove(t, last(['e4', 'Nf6']))).toBe('Svart flyttade springaren från g8 till f6.');
  });

  it('says what was captured, including en passant', () => {
    expect(describeMove(t, last(['e4', 'd5', 'exd5']))).toBe('Vit tog en bonde med bonden på d5.');
    expect(describeMove(t, last(['e4', 'a6', 'e5', 'd5', 'exd6']))).toBe(
      'Vit tog en bonde med bonden på d6.',
    );
  });

  it('describes castling on both wings', () => {
    const kingside = last(['e4', 'e5', 'Nf3', 'Nf6', 'Bc4', 'Bc5', 'O-O']);
    expect(describeMove(t, kingside)).toBe('Vit gjorde kort rockad.');
    const queenside = last(['d4', 'd5', 'Nc3', 'Nc6', 'Be3', 'Be6', 'Qd2', 'Qd7', 'O-O-O']);
    expect(describeMove(t, queenside)).toBe('Vit gjorde lång rockad.');
  });

  it('says when a pawn became something else', () => {
    const move = last(['a8=Q'], '1n5k/P7/8/8/8/8/8/K7 w - - 0 1');
    expect(describeMove(t, move)).toBe('Vit flyttade bonden från a7 till a8. Bonden blev en dam.');
    const capture = last(['axb8=N'], '1n5k/P7/8/8/8/8/8/K7 w - - 0 1');
    expect(describeMove(t, capture)).toBe(
      'Vit tog en springare med bonden på b8. Bonden blev en springare.',
    );
  });

  it('adds check and checkmate', () => {
    const check = last(['e4', 'e5', 'Qh5', 'Nc6', 'Qxe5+']);
    expect(describeMove(t, check)).toBe('Vit tog en bonde med damen på e5. Schack.');
    const mate = last(['f3', 'e5', 'g4', 'Qh4#']);
    expect(describeMove(t, mate)).toBe('Svart flyttade damen från d8 till h4. Schackmatt.');
  });

  it('speaks English when asked to', async () => {
    await i18n.changeLanguage('en');
    expect(describeMove(i18n.t.bind(i18n), last(['Nf3']))).toBe(
      'White moved the knight from g1 to f3.',
    );
  });
});

describe('describeResult', () => {
  const t = i18n.t.bind(i18n);

  it('names the winner or the reason for a draw', () => {
    expect(describeResult(t, { status: 'checkmate', winner: 'b' })).toBe('Schackmatt! Svart vann.');
    expect(describeResult(t, { status: 'draw', reason: 'stalemate' })).toContain('Patt');
    expect(describeResult(t, { status: 'draw', reason: 'insufficient-material' })).toContain(
      'för få pjäser',
    );
    expect(describeResult(t, { status: 'draw', reason: 'threefold-repetition' })).toContain(
      'tre gånger',
    );
    expect(describeResult(t, { status: 'draw', reason: 'fifty-move' })).toContain('Femtio');
  });

  it('has no text while the game goes on', () => {
    expect(describeResult(t, { status: 'ongoing' })).toBe('');
  });
});
