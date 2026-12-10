import { Chess, type Move } from 'chess.js';
import { describe, expect, it } from 'vitest';
import { validateStages } from '../../../scripts/validate-lessons';
import en from '../../i18n/en.json';
import sv from '../../i18n/sv.json';
import type { Exercise, Lesson } from '../types';
import { stage6 } from './index';
import {
  isCalm,
  isCastle,
  isCentrePawnMove,
  isDevelopingMove,
  leavesNoDanger,
  makesCastlingPossible,
  movesFollowing,
  sideOf,
  uciOf,
} from './rules';

const exercises = stage6.lessons.flatMap((lesson) => lesson.exercises);

const legalMoves = (fen: string): Move[] => new Chess(fen).moves({ verbose: true });
const sorted = (moves: string[]) => [...moves].sort();

/**
 * The rule behind each lesson, in words the test can run. An exercise accepts exactly the legal
 * moves that follow its rule and leave nothing to be taken for free.
 */
const lessonRule: Record<string, (exercise: Exercise) => (move: Move) => boolean> = {
  // Take the centre: a pawn moves to d4, e4, d5 or e5.
  'stage6-01': () => isCentrePawnMove,
  // Develop: a knight or bishop moves off the back rank (a knight not to the edge).
  'stage6-02': () => isDevelopingMove,
  // Castle (exercises 1 to 3), or bring out the piece that is in the way (4 and 5).
  'stage6-03': (exercise) =>
    exercise.id <= 'stage6-03-3'
      ? isCastle
      : (move) => makesCastlingPossible(exercise.fen, move) && isDevelopingMove(move),
  // The queen waits and a piece that has moved stays: a knight or bishop that was still at home.
  'stage6-04': () => isDevelopingMove,
};

const lessonOf = (exercise: Exercise): Lesson =>
  stage6.lessons.find((lesson) => lesson.exercises.includes(exercise))!;

describe('stage 6: shape', () => {
  it('is the stage "stage6" with four lessons, stage6-01 to stage6-04', () => {
    expect(stage6.id).toBe('stage6');
    expect(stage6.lessons.map((lesson) => lesson.id)).toEqual([
      'stage6-01',
      'stage6-02',
      'stage6-03',
      'stage6-04',
    ]);
  });

  it('has five exercises in every lesson, named after the lesson', () => {
    for (const lesson of stage6.lessons) {
      expect(lesson.exercises).toHaveLength(5);
      lesson.exercises.forEach((exercise, i) => {
        expect(exercise.id).toBe(`${lesson.id}-${i + 1}`);
      });
    }
  });

  it('keeps every text under lessons.stage6', () => {
    expect(stage6.titleKey).toBe('lessons.stage6.title');
    for (const lesson of stage6.lessons) {
      const number = lesson.id.slice(-2);
      expect(lesson.titleKey).toBe(`lessons.stage6.l${number}.title`);
      lesson.exercises.forEach((exercise, i) => {
        expect(exercise.promptKey).toBe(`lessons.stage6.l${number}.p${i + 1}`);
      });
    }
  });

  it('has unique exercise ids and no position twice', () => {
    expect(new Set(exercises.map((exercise) => exercise.id)).size).toBe(exercises.length);
    const boards = exercises.map((exercise) => exercise.fen.split(' ').slice(0, 2).join(' '));
    expect(new Set(boards).size).toBe(boards.length);
  });

  it('uses findMove only: the accepted sets are hand-picked', () => {
    for (const exercise of exercises) expect(exercise.goal).toBe('findMove');
  });

  it('starts every position early in the game: at most 6 moves played, all 32 pieces but a few', () => {
    for (const exercise of exercises) {
      const fullMoves = Number(exercise.fen.split(' ')[5]);
      expect(fullMoves, exercise.id).toBeLessThanOrEqual(5);
      const pieces = exercise.fen.split(' ')[0]!.replace(/[\d/]/g, '').length;
      expect(pieces, exercise.id).toBe(32);
    }
  });

  it('has Black to move in at least a third of the exercises, and in every lesson', () => {
    const black = exercises.filter((exercise) => sideOf(exercise.fen) === 'black');
    expect(black.length).toBeGreaterThanOrEqual(Math.ceil(exercises.length / 3));
    for (const lesson of stage6.lessons) {
      expect(
        lesson.exercises.some((exercise) => sideOf(exercise.fen) === 'black'),
        lesson.id,
      ).toBe(true);
    }
  });

  it('says "Du spelar svart" in the prompt of every Black exercise, and only there', () => {
    // The board turns round for Black, and the child has to be told.
    const texts = sv.lessons.stage6 as unknown as Record<string, Record<string, string>>;
    for (const lesson of stage6.lessons) {
      lesson.exercises.forEach((exercise, i) => {
        const text = texts[`l${lesson.id.slice(-2)}`]![`p${i + 1}`]!;
        if (sideOf(exercise.fen) === 'black') expect(text, exercise.id).toMatch(/Du spelar svart/);
        else expect(text, exercise.id).not.toMatch(/Du spelar svart/);
      });
    }
  });

  it('is good content: the validator finds nothing, in Swedish and English', () => {
    expect(validateStages([stage6], { sv, en })).toEqual([]);
  });
});

describe('stage 6: every accepted move follows the principle', () => {
  it('has a rule for every lesson', () => {
    expect(Object.keys(lessonRule)).toEqual(stage6.lessons.map((lesson) => lesson.id));
  });

  it('accepts exactly the legal moves that follow the rule of the lesson and leave nothing to be taken', () => {
    for (const exercise of exercises) {
      const rule = lessonRule[lessonOf(exercise).id]!(exercise);
      expect(sorted(exercise.acceptedMoves), exercise.id).toEqual(
        movesFollowing(exercise.fen, rule),
      );
    }
  });

  it('accepts only legal moves, and at least one', () => {
    for (const exercise of exercises) {
      const legal = legalMoves(exercise.fen).map(uciOf);
      expect(exercise.acceptedMoves.length, exercise.id).toBeGreaterThan(0);
      for (const uci of exercise.acceptedMoves)
        expect(legal, `${exercise.id} ${uci}`).toContain(uci);
    }
  });

  it('never accepts a move that leaves a piece to be taken for free or walks into a mate in 1', () => {
    for (const exercise of exercises) {
      for (const move of legalMoves(exercise.fen)) {
        if (exercise.acceptedMoves.includes(uciOf(move))) {
          expect(leavesNoDanger(exercise.fen, move), `${exercise.id} ${uciOf(move)}`).toBe(true);
        }
      }
    }
  });

  it('starts from a calm position: nothing to take, nothing to fear, no check', () => {
    // So the principle is the only thing to think of, and no tactic matters more.
    for (const exercise of exercises) expect(isCalm(exercise.fen), exercise.id).toBe(true);
  });

  it('lesson 1: every accepted move is a pawn to d4, e4, d5 or e5', () => {
    for (const exercise of stage6.lessons[0]!.exercises) {
      for (const uci of exercise.acceptedMoves) {
        expect(['d4', 'e4', 'd5', 'e5'], `${exercise.id} ${uci}`).toContain(uci.slice(2, 4));
        expect(new Chess(exercise.fen).get(uci.slice(0, 2) as never)?.type).toBe('p');
      }
    }
  });

  it('lesson 1: has a centre pawn move that is not accepted because it would be taken for free', () => {
    const lonely = stage6.lessons[0]!.exercises.filter((exercise) =>
      legalMoves(exercise.fen).some(
        (move) =>
          isCentrePawnMove(move) &&
          !leavesNoDanger(exercise.fen, move) &&
          !exercise.acceptedMoves.includes(uciOf(move)),
      ),
    );
    expect(lonely.map((exercise) => exercise.id)).toEqual(['stage6-01-5']);
  });

  it('lessons 2 and 4: every accepted move takes a knight or bishop off the back rank, never to the edge', () => {
    for (const lesson of [stage6.lessons[1]!, stage6.lessons[3]!]) {
      for (const exercise of lesson.exercises) {
        const game = new Chess(exercise.fen);
        const backRank = game.turn() === 'w' ? '1' : '8';
        for (const uci of exercise.acceptedMoves) {
          const piece = game.get(uci.slice(0, 2) as never)!;
          expect(['n', 'b'], `${exercise.id} ${uci}`).toContain(piece.type);
          expect(uci[1], `${exercise.id} ${uci}`).toBe(backRank);
          expect(uci[3], `${exercise.id} ${uci}`).not.toBe(backRank);
          if (piece.type === 'n') expect(['a', 'h'], `${exercise.id} ${uci}`).not.toContain(uci[2]);
        }
      }
    }
  });

  it('lesson 3: exercises 1 to 3 accept only castling, exercises 4 and 5 only moves that make it possible', () => {
    const lesson = stage6.lessons[2]!;
    lesson.exercises.forEach((exercise, i) => {
      const side = sideOf(exercise.fen);
      const moves = legalMoves(exercise.fen).filter((move) =>
        exercise.acceptedMoves.includes(uciOf(move)),
      );
      expect(moves.length, exercise.id).toBe(exercise.acceptedMoves.length);
      for (const move of moves) {
        if (i < 3) expect(isCastle(move), `${exercise.id} ${move.san}`).toBe(true);
        else
          expect(makesCastlingPossible(exercise.fen, move), `${exercise.id} ${move.san}`).toBe(
            true,
          );
      }
      // Castling is possible now in the first three, and in none of the last two.
      const canNow = legalMoves(exercise.fen).some(isCastle);
      expect(canNow, `${exercise.id} (${side})`).toBe(i < 3);
    });
  });

  it('lesson 3: castling in the first three exercises is the right to move the king two steps, e1g1 or e8g8', () => {
    for (const exercise of stage6.lessons[2]!.exercises.slice(0, 3)) {
      expect(exercise.acceptedMoves).toEqual([sideOf(exercise.fen) === 'white' ? 'e1g1' : 'e8g8']);
    }
  });

  it('lesson 4: the queen could come out in exercises 1 to 3 (and no queen move is accepted anywhere)', () => {
    for (const exercise of stage6.lessons[3]!.exercises.slice(0, 3)) {
      const queenMoves = legalMoves(exercise.fen).filter((move) => move.piece === 'q');
      expect(queenMoves.length, exercise.id).toBeGreaterThan(0);
    }
    for (const exercise of exercises) {
      const queenMoves = legalMoves(exercise.fen)
        .filter((move) => move.piece === 'q')
        .map(uciOf);
      for (const uci of queenMoves) expect(exercise.acceptedMoves, exercise.id).not.toContain(uci);
    }
  });

  it('lesson 4: in exercises 4 and 5 a knight has moved already and could move again, but is not accepted', () => {
    for (const exercise of stage6.lessons[3]!.exercises.slice(3)) {
      const backRank = sideOf(exercise.fen) === 'white' ? '1' : '8';
      const again = legalMoves(exercise.fen).filter(
        (move) => move.piece === 'n' && move.from[1] !== backRank,
      );
      expect(again.length, exercise.id).toBeGreaterThan(0);
      for (const move of again) expect(exercise.acceptedMoves).not.toContain(uciOf(move));
    }
  });

  it('marks the centre in the first exercise and the king and rook in two castling exercises', () => {
    const marked = exercises.filter((exercise) => exercise.highlights !== undefined);
    expect(marked.map((exercise) => exercise.id)).toEqual([
      'stage6-01-1',
      'stage6-03-1',
      'stage6-03-4',
    ]);
    expect(marked[0]!.highlights).toEqual(['d4', 'e4', 'd5', 'e5']);
    for (const exercise of marked.slice(1)) {
      const game = new Chess(exercise.fen);
      expect(game.get(exercise.highlights![0]!)?.type).toBe('k');
      expect(game.get(exercise.highlights![1]!)?.type).toBe('r');
    }
  });
});
