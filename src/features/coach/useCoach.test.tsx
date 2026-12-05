import { renderHook } from '@testing-library/react';
import { Chess } from 'chess.js';
import { describe, expect, it } from 'vitest';
import type { Opponent, PlayedMove } from '../play/game-store';
import { type CoachNotice } from './coach';
import { useCoach } from './useCoach';

const AGAINST_BLACK: Opponent = { level: 1, plays: 'black' }; // the child is White
const AGAINST_WHITE: Opponent = { level: 1, plays: 'white' }; // the child is Black

/** The move list for these SAN moves. Each call makes a new array, as the store does. */
function list(...san: string[]): PlayedMove[] {
  const game = new Chess();
  for (const move of san) game.move(move);
  return game.history({ verbose: true }).map(({ from, to, promotion }) => ({
    from,
    to,
    ...(promotion && { promotion: promotion as PlayedMove['promotion'] }),
  }));
}

interface Props {
  moves: readonly PlayedMove[];
  opponent: Opponent | null;
  owlHelps: boolean;
  gameNo: number;
  over: boolean;
}

const start = (props: Partial<Props> = {}) =>
  renderHook((p: Props) => useCoach(p), {
    initialProps: {
      moves: [],
      opponent: AGAINST_BLACK,
      owlHelps: true,
      gameNo: 1,
      over: false,
      ...props,
    },
  });

const hanging: CoachNotice = { kind: 'speakUp', topic: 'hanging', piece: 'q', square: 'h5' };

describe('useCoach', () => {
  it('speaks up after the child puts the queen where a pawn takes it', () => {
    const { result, rerender } = start({ moves: list('e4', 'g6') });
    expect(result.current).toBeNull();
    rerender({
      moves: list('e4', 'g6', 'Qh5'),
      opponent: AGAINST_BLACK,
      owlHelps: true,
      gameNo: 1,
      over: false,
    });
    expect(result.current).toEqual(hanging);
  });

  it('never speaks with the switch off', () => {
    const { result, rerender } = start({ moves: list('e4', 'g6'), owlHelps: false });
    rerender({
      moves: list('e4', 'g6', 'Qh5'),
      opponent: AGAINST_BLACK,
      owlHelps: false,
      gameNo: 1,
      over: false,
    });
    expect(result.current).toBeNull();
    // ...not even a cheer.
    rerender({
      moves: list('e4', 'd5', 'exd5'),
      opponent: AGAINST_BLACK,
      owlHelps: false,
      gameNo: 1,
      over: false,
    });
    expect(result.current).toBeNull();
  });

  it('keeps quiet in a game for two, where there is no switch', () => {
    const { result, rerender } = start({ moves: list('e4', 'g6'), opponent: null });
    rerender({
      moves: list('e4', 'g6', 'Qh5'),
      opponent: null,
      owlHelps: true,
      gameNo: 1,
      over: false,
    });
    expect(result.current).toBeNull();
  });

  it('keeps the question through the computer’s answer, and drops it at the child’s next move', () => {
    const { result, rerender } = start({ moves: list('e4', 'g6') });
    const props = { opponent: AGAINST_BLACK, owlHelps: true, gameNo: 1, over: false };
    rerender({ ...props, moves: list('e4', 'g6', 'Qh5') });
    rerender({ ...props, moves: list('e4', 'g6', 'Qh5', 'gxh5') });
    expect(result.current).toEqual(hanging);
    rerender({ ...props, moves: list('e4', 'g6', 'Qh5', 'gxh5', 'Nf3') });
    expect(result.current).toBeNull();
  });

  it('drops a standing question at once when the computer is swapped for a friend', () => {
    const { result, rerender } = start({ moves: list('e4', 'g6') });
    const moves = list('e4', 'g6', 'Qh5');
    rerender({ moves, opponent: AGAINST_BLACK, owlHelps: true, gameNo: 1, over: false });
    expect(result.current).toEqual(hanging);
    rerender({ moves, opponent: null, owlHelps: false, gameNo: 1, over: false });
    expect(result.current).toBeNull();
  });

  it('says nothing about the computer’s own moves', () => {
    // Black takes a pawn with the queen and could lose it: not the child's business.
    const { result, rerender } = start({ moves: list('e4', 'g6', 'd3', 'h5', 'Nf3') });
    rerender({
      moves: list('e4', 'g6', 'd3', 'h5', 'Nf3', 'Bg7'),
      opponent: AGAINST_BLACK,
      owlHelps: true,
      gameNo: 1,
      over: false,
    });
    expect(result.current).toBeNull();
  });

  it('is for the child’s moves when the child plays Black', () => {
    const { result, rerender } = start({ moves: list('e4', 'e5', 'Nf3'), opponent: AGAINST_WHITE });
    rerender({
      moves: list('e4', 'e5', 'Nf3', 'Qg5'),
      opponent: AGAINST_WHITE,
      owlHelps: true,
      gameNo: 1,
      over: false,
    });
    expect(result.current).toEqual({ kind: 'speakUp', topic: 'hanging', piece: 'q', square: 'g5' });
  });

  it('cheers a capture and drops it at the child’s next move', () => {
    const { result, rerender } = start({ moves: list('e4', 'd5') });
    const props = { opponent: AGAINST_BLACK, owlHelps: true, gameNo: 1, over: false };
    rerender({ ...props, moves: list('e4', 'd5', 'exd5') });
    expect(result.current).toEqual({ kind: 'cheer', fact: 'capture', piece: 'p' });
    rerender({ ...props, moves: list('e4', 'd5', 'exd5', 'Qxd5', 'Nc3') });
    expect(result.current).toBeNull();
  });

  it('forgets the question when the move is taken back, and speaks again for another slip later', () => {
    const { result, rerender } = start({ moves: list('e4', 'g6') });
    const props = { opponent: AGAINST_BLACK, owlHelps: true, gameNo: 1, over: false };
    rerender({ ...props, moves: list('e4', 'g6', 'Qh5') });
    expect(result.current).toEqual(hanging);
    rerender({ ...props, moves: list('e4', 'g6') });
    expect(result.current).toBeNull();
    // The same slip again from the same position: it has spoken about that one.
    rerender({ ...props, moves: list('e4', 'g6', 'Qh5') });
    expect(result.current).toBeNull();
  });

  it('forgets everything in a new game', () => {
    const { result, rerender } = start({ moves: list('e4', 'g6') });
    const props = { opponent: AGAINST_BLACK, owlHelps: true };
    rerender({ ...props, gameNo: 1, over: false, moves: list('e4', 'g6', 'Qh5') });
    expect(result.current).toEqual(hanging);
    rerender({ ...props, gameNo: 2, over: false, moves: [] });
    expect(result.current).toBeNull();
    rerender({ ...props, gameNo: 2, over: false, moves: list('e4') });
    rerender({ ...props, gameNo: 2, over: false, moves: list('e4', 'g6') });
    rerender({ ...props, gameNo: 2, over: false, moves: list('e4', 'g6', 'Qh5') });
    expect(result.current).toEqual(hanging); // the rematch starts with a clean memory
  });

  it('says nothing once the game is over', () => {
    const { result, rerender } = start({ moves: list('e4', 'g6') });
    const props = { opponent: AGAINST_BLACK, owlHelps: true, gameNo: 1 };
    rerender({ ...props, over: false, moves: list('e4', 'g6', 'Qh5') });
    expect(result.current).toEqual(hanging);
    rerender({ ...props, over: true, moves: list('e4', 'g6', 'Qh5', 'gxh5') });
    expect(result.current).toBeNull();
  });

  describe('a takeback from a finished game', () => {
    const props = { opponent: AGAINST_BLACK, owlHelps: true, gameNo: 1 };

    it('leaves no notice behind, and does not repeat a question about the same position', () => {
      const { result, rerender } = start({ moves: list('e4', 'g6') });
      rerender({ ...props, over: false, moves: list('e4', 'g6', 'Qh5') });
      expect(result.current).toEqual(hanging);
      rerender({ ...props, over: true, moves: list('e4', 'g6', 'Qh5', 'gxh5') });
      expect(result.current).toBeNull();
      // Ångra on the result: back before the child's move, with the game on again.
      rerender({ ...props, over: false, moves: list('e4', 'g6') });
      expect(result.current).toBeNull();
      rerender({ ...props, over: false, moves: list('e4', 'g6', 'Qh5') });
      expect(result.current).toBeNull(); // it has spoken about that position, and it stays so
    });

    it('still counts the child’s moves for the throttle, so a later slip is not asked about too soon', () => {
      const { result, rerender } = start({ moves: list('e4', 'g6') });
      rerender({ ...props, over: false, moves: list('e4', 'g6', 'Qh5') });
      expect(result.current).toEqual(hanging); // the owl spoke at the child's 1st move
      rerender({ ...props, over: true, moves: list('e4', 'g6', 'Qh5', 'gxh5') });
      rerender({ ...props, over: false, moves: list('e4', 'g6') });
      // A different slip from another position, two of the child's moves later: still too soon.
      rerender({ ...props, over: false, moves: list('e4', 'g6', 'd4') });
      rerender({ ...props, over: false, moves: list('e4', 'g6', 'd4', 'Bg7') });
      rerender({ ...props, over: false, moves: list('e4', 'g6', 'd4', 'Bg7', 'Qh5') });
      expect(result.current).toBeNull();

      // The same two moves in a game where the owl has not spoken: it would have said something.
      const fresh = start({ moves: list('e4', 'g6', 'd4', 'Bg7') });
      fresh.rerender({ ...props, over: false, moves: list('e4', 'g6', 'd4', 'Bg7', 'Qh5') });
      expect(fresh.result.current).toEqual(hanging);
    });

    it('carries on normally with a move the child plays instead of the one that ended the game', () => {
      const { result, rerender } = start({ moves: list('e4', 'd5') });
      // The child's own move ended the game: nothing is said, and there is no result to talk about.
      rerender({ ...props, over: true, moves: list('e4', 'd5', 'exd5') });
      expect(result.current).toBeNull();
      rerender({ ...props, over: false, moves: list('e4', 'd5') });
      expect(result.current).toBeNull();
      // Another move, a capture: cheered like any other.
      rerender({ ...props, over: false, moves: list('e4', 'd5', 'exd5') });
      expect(result.current).toEqual({ kind: 'cheer', fact: 'capture', piece: 'p' });
    });
  });
});
