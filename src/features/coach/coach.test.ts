import { Chess } from 'chess.js';
import { describe, expect, it } from 'vitest';
import type { MoveSquares, Side } from '../../chess/detectors';
import {
  afterKidMove,
  NO_MEMORY,
  SPEAK_UP_EVERY,
  type CoachMemory,
  type CoachNotice,
} from './coach';

/** The position after these moves (SAN) from the start. */
function after(...san: string[]): string {
  const game = new Chess();
  for (const move of san) game.move(move);
  return game.fen();
}

const move = (from: string, to: string, promotion?: 'q' | 'r' | 'b' | 'n'): MoveSquares =>
  ({ from, to, ...(promotion && { promotion }) }) as MoveSquares;

const play = (before: string, played: MoveSquares, side: Side, memory = NO_MEMORY) =>
  afterKidMove(memory, { before, played, side });

const speakUp = (notice: CoachNotice | null) => (notice?.kind === 'speakUp' ? notice : null);

// White to move and Qxf7 is mate. The queen on h5 is attacked by the knight on f6.
const MATE_POSITION = after('e4', 'e5', 'Qh5', 'Nc6', 'Bc4', 'Nf6');

describe('speaking up: a piece about to be lost', () => {
  it('fires when the child puts the queen where a pawn takes it', () => {
    const { notice } = play(after('e4', 'g6'), move('d1', 'h5'), 'white');
    expect(notice).toEqual({ kind: 'speakUp', topic: 'hanging', piece: 'q', square: 'h5' });
  });

  it.each([
    ['a rook', '4k3/1p6/8/8/8/8/8/R3K3 w - - 0 1', move('a1', 'a6'), 'r', 'a6'],
    ['a bishop', '4k3/8/7p/8/8/8/8/2B1K3 w - - 0 1', move('c1', 'g5'), 'b', 'g5'],
    ['a knight', after('Nf3', 'h6'), move('f3', 'g5'), 'n', 'g5'],
  ])('fires for %s', (_name, before, played, piece, square) => {
    expect(play(before, played, 'white').notice).toEqual({
      kind: 'speakUp',
      topic: 'hanging',
      piece,
      square,
    });
  });

  it('names the most valuable piece when two are in danger', () => {
    // The rook on a5 is already attacked by the pawn on b6; the queen now steps in front of e6.
    const { notice } = play('4k3/8/1p2p3/R7/8/8/8/3QK3 w - - 0 1', move('d1', 'd5'), 'white');
    expect(notice).toEqual({ kind: 'speakUp', topic: 'hanging', piece: 'q', square: 'd5' });
  });

  it('works for Black as well', () => {
    const { notice } = play(after('e4', 'e5', 'Nf3'), move('d8', 'g5'), 'black');
    expect(notice).toEqual({ kind: 'speakUp', topic: 'hanging', piece: 'q', square: 'g5' });
  });

  it('does not fire for a pawn', () => {
    // The pawn on e5 can be taken by the pawn on d6, but pawns are not worth an interruption.
    expect(play(after('e4', 'd6'), move('e4', 'e5'), 'white').notice).toBeNull();
  });

  it('does not fire on an ordinary move', () => {
    expect(play(after(), move('e2', 'e4'), 'white').notice).toBeNull();
  });

  it('does not fire for an even trade', () => {
    // The rook goes to a7, where the rook on a8 can take it and the other rook takes back.
    const before = 'r3k3/8/8/8/8/8/R7/R3K3 w - - 0 1';
    expect(play(before, move('a2', 'a7'), 'white').notice).toBeNull();
  });

  it('does not fire when the move won more than the piece in danger is worth', () => {
    // Rxa8+ wins a queen for a rook, even though the king takes the rook.
    const { notice } = play('qk6/8/8/8/8/8/8/R3K3 w - - 0 1', move('a1', 'a8'), 'white');
    expect(speakUp(notice)).toBeNull();
  });
});

describe('speaking up: a missed mate in 1', () => {
  it('fires when the child had a mate in 1 and played something else', () => {
    const { notice } = play(MATE_POSITION, move('h5', 'h4'), 'white');
    expect(notice).toEqual({ kind: 'speakUp', topic: 'mate' });
  });

  it('comes before a piece in danger on the same move', () => {
    // d3 leaves the queen on h5 to the knight, but the mate is the bigger thing.
    const { notice } = play(MATE_POSITION, move('d2', 'd3'), 'white');
    expect(notice).toEqual({ kind: 'speakUp', topic: 'mate' });
  });

  it('does not fire when the child gave the mate', () => {
    expect(play(MATE_POSITION, move('h5', 'f7'), 'white').notice).toBeNull();
  });

  it('does not fire when there was no mate in 1', () => {
    expect(play(after('e4', 'e5', 'Nf3', 'Nc6'), move('f1', 'c4'), 'white').notice).toBeNull();
  });

  it('works for Black', () => {
    // Fool's mate: after 1. f3 e5 2. g4 Black has Qh4#.
    const before = after('f3', 'e5', 'g4');
    expect(play(before, move('d8', 'h4'), 'black').notice).toBeNull();
    expect(play(before, move('a7', 'a6'), 'black').notice).toEqual({
      kind: 'speakUp',
      topic: 'mate',
    });
  });
});

describe('the throttle', () => {
  const hang = [after('e4', 'g6'), move('d1', 'h5'), 'white'] as const;
  // The same kind of slip somewhere else, so only the throttle can silence it.
  const otherHang = [after('Nf3', 'h6'), move('f3', 'g5'), 'white'] as const;
  const quiet = [after(), move('e2', 'e4'), 'white'] as const;

  it('is four moves of the child', () => {
    expect(SPEAK_UP_EVERY).toBe(4);
  });

  it('is quiet for the next three moves of the child and may speak again on the fourth', () => {
    let memory: CoachMemory = NO_MEMORY;
    const first = play(...hang, memory);
    expect(speakUp(first.notice)).not.toBeNull();
    memory = first.memory;
    for (let n = 1; n < SPEAK_UP_EVERY; n += 1) {
      const next = play(...otherHang, memory);
      expect(speakUp(next.notice), `move ${n} after`).toBeNull();
      memory = next.memory;
    }
    expect(speakUp(play(...otherHang, memory).notice)).not.toBeNull();
  });

  it('counts quiet moves of the child too', () => {
    let memory = play(...hang).memory;
    for (let n = 1; n < SPEAK_UP_EVERY; n += 1) memory = play(...quiet, memory).memory;
    expect(speakUp(play(...otherHang, memory).notice)).not.toBeNull();
  });

  it('never speaks twice for the same position, however long ago', () => {
    let memory = play(...hang).memory;
    for (let n = 0; n < 12; n += 1) memory = play(...quiet, memory).memory;
    expect(speakUp(play(...hang, memory).notice)).toBeNull();
    // A different position is fine.
    expect(speakUp(play(...otherHang, memory).notice)).not.toBeNull();
  });

  it('does not start the count again when it was only silenced', () => {
    const first = play(...hang);
    const silenced = play(...hang, first.memory); // moves 2: same position
    let memory = silenced.memory;
    for (let n = 0; n < 2; n += 1) memory = play(...quiet, memory).memory;
    // Move 5 is four after the first: the silenced try did not move the clock.
    expect(speakUp(play(...otherHang, memory).notice)).not.toBeNull();
  });

  it('is the same position after the child has taken a move back and played it again', () => {
    const first = play(...hang);
    // Ångra, and the same slip once more: the position before the move is the one that was spoken to.
    expect(speakUp(play(...hang, first.memory).notice)).toBeNull();
  });
});

describe('cheering a fact about the child’s own move', () => {
  it('names the piece that was taken', () => {
    expect(play(after('e4', 'd5'), move('e4', 'd5'), 'white').notice).toEqual({
      kind: 'cheer',
      fact: 'capture',
      piece: 'p',
    });
    const before = after('e4', 'e5', 'Nf3', 'Nc6', 'Bb5', 'a6', 'Bxc6');
    expect(play(before, move('d7', 'c6'), 'black').notice).toEqual({
      kind: 'cheer',
      fact: 'capture',
      piece: 'b',
    });
  });

  it('says "Schack" for a check', () => {
    expect(play(after('e4', 'd6'), move('f1', 'b5'), 'white').notice).toEqual({
      kind: 'cheer',
      fact: 'check',
    });
  });

  it('notes castling', () => {
    const before = after('e4', 'e5', 'Nf3', 'Nc6', 'Bc4', 'Bc5');
    expect(play(before, move('e1', 'g1'), 'white').notice).toEqual({
      kind: 'cheer',
      fact: 'castle',
    });
  });

  it('notes a promotion with the piece the pawn became', () => {
    const before = '8/P6k/8/8/8/8/6p1/K7 w - - 0 1';
    expect(play(before, move('a7', 'a8', 'q'), 'white').notice).toEqual({
      kind: 'cheer',
      fact: 'promotion',
      piece: 'q',
    });
    expect(play(before, move('a7', 'a8', 'n'), 'white').notice).toEqual({
      kind: 'cheer',
      fact: 'promotion',
      piece: 'n',
    });
  });

  it('says nothing about an ordinary move', () => {
    expect(play(after(), move('g1', 'f3'), 'white').notice).toBeNull();
  });

  it('gives one notice per move: a promotion that also takes and checks is a promotion', () => {
    const before = '1r5k/P7/8/8/8/8/8/K7 w - - 0 1';
    expect(play(before, move('a7', 'b8', 'q'), 'white').notice).toEqual({
      kind: 'cheer',
      fact: 'promotion',
      piece: 'q',
    });
  });

  it('prefers the taken piece over the check it gives', () => {
    const before = '3qk3/8/8/8/8/8/8/3RK3 w - - 0 1';
    expect(play(before, move('d1', 'd8'), 'white').notice).toEqual({
      kind: 'cheer',
      fact: 'capture',
      piece: 'q',
    });
  });

  it('gives way to a speak-up on the same move, which then stands alone', () => {
    // The queen takes a pawn on h5 and the pawn on g6 takes the queen.
    const { notice } = play(after('e4', 'g6', 'd3', 'h5'), move('d1', 'h5'), 'white');
    expect(notice).toEqual({ kind: 'speakUp', topic: 'hanging', piece: 'q', square: 'h5' });
  });

  it('cheers the capture when the throttle has silenced the speak-up', () => {
    const before = after('e4', 'g6', 'd3', 'h5');
    const first = play(before, move('d1', 'h5'), 'white');
    expect(speakUp(first.notice)).not.toBeNull();
    const again = play(before, move('d1', 'h5'), 'white', first.memory);
    expect(again.notice).toEqual({ kind: 'cheer', fact: 'capture', piece: 'p' });
  });

  it('says nothing when the move ends the game', () => {
    // Qh4# gives check, and the game is over: the result screen says it.
    expect(play(after('f3', 'e5', 'g4'), move('d8', 'h4'), 'black').notice).toBeNull();
  });
});
