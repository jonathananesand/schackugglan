import { Chess } from 'chess.js';
import { describe, expect, it } from 'vitest';
import { freeCaptures, hangingPieces, mateInOne } from '../../chess/detectors';
import en from '../../i18n/en.json';
import sv from '../../i18n/sv.json';
import { GOALS } from '../types';
import { stage1 } from '.';

// The shape of Stage 1. Whether every position is legal and every answer right is checked by
// `npm run validate:lessons` (and by `scripts/validate-lessons.test.ts`, which runs it on all stages).

const lessons = stage1.lessons;
const exercises = lessons.flatMap((lesson) => lesson.exercises);

function piecesIn(fen: string): number {
  return new Chess(fen).board().flat().filter(Boolean).length;
}

function sideToMove(fen: string) {
  return new Chess(fen).turn() === 'w' ? ('white' as const) : ('black' as const);
}

describe('Stage 1', () => {
  it('is the stage with id stage1 and has eight lessons in order', () => {
    expect(stage1.id).toBe('stage1');
    expect(lessons.map((lesson) => lesson.id)).toEqual(
      Array.from({ length: 8 }, (_, i) => `stage1-0${i + 1}`),
    );
  });

  it.each(lessons.map((lesson) => [lesson.id, lesson] as const))(
    '%s has four to six exercises, numbered after the lesson',
    (_id, lesson) => {
      expect(lesson.exercises.length).toBeGreaterThanOrEqual(4);
      expect(lesson.exercises.length).toBeLessThanOrEqual(6);
      expect(lesson.exercises.map((exercise) => exercise.id)).toEqual(
        lesson.exercises.map((_, i) => `${lesson.id}-${i + 1}`),
      );
    },
  );

  it('has unique ids for the lessons and the exercises', () => {
    const ids = [...lessons.map((l) => l.id), ...exercises.map((e) => e.id)];
    expect(new Set(ids).size).toBe(ids.length);
  });

  it('uses real goals only, and the goals this stage teaches', () => {
    for (const exercise of exercises) {
      expect(GOALS).toContain(exercise.goal);
      expect(['findMove', 'captureFree', 'escapeAttack']).toContain(exercise.goal);
    }
  });

  it('keeps its texts under lessons.stage1, in Swedish and English', () => {
    const keys = [stage1.titleKey, ...lessons.map((l) => l.titleKey)];
    keys.push(...exercises.map((e) => e.promptKey));
    for (const key of keys) {
      expect(key).toMatch(/^lessons\.stage1\./);
      for (const tree of [sv, en]) {
        const text = key.split('.').reduce<unknown>((node, part) => {
          return typeof node === 'object' && node !== null
            ? (node as Record<string, unknown>)[part]
            : undefined;
        }, tree);
        expect(typeof text, key).toBe('string');
      }
    }
  });

  it.each(lessons.map((lesson) => [lesson.id, lesson] as const))(
    '%s has at least four positions with ten pieces or fewer',
    (_id, lesson) => {
      const small = lesson.exercises.filter((exercise) => piecesIn(exercise.fen) <= 10);
      expect(small.length).toBeGreaterThanOrEqual(4);
    },
  );

  it('has no two exercises with the same position', () => {
    const boards = exercises.map((exercise) => exercise.fen.split(' ').slice(0, 2).join(' '));
    expect(new Set(boards).size).toBe(boards.length);
  });

  it('is mostly White to move, and Black sometimes', () => {
    const black = exercises.filter((exercise) => sideToMove(exercise.fen) === 'black');
    expect(black.length).toBeGreaterThanOrEqual(1);
    expect(black.length).toBeLessThanOrEqual(exercises.length / 4);
  });

  it('starts the early lessons small: three to six pieces in lessons 1 to 3', () => {
    for (const lesson of lessons.slice(0, 3)) {
      for (const exercise of lesson.exercises) {
        expect(piecesIn(exercise.fen)).toBeGreaterThanOrEqual(3);
        expect(piecesIn(exercise.fen)).toBeLessThanOrEqual(6);
      }
    }
  });

  // No surprises: nothing in a position tempts the child to a better or a worse move than the
  // exercise is about.
  describe('has no second lesson hiding in a position', () => {
    it.each(exercises.map((exercise) => [exercise.id, exercise] as const))(
      '%s',
      (_id, exercise) => {
        const side = sideToMove(exercise.fen);
        // No mate in one for the child, so no accepted answer is a worse choice than a mate.
        expect(mateInOne(exercise.fen, side)).toEqual([]);
        if (exercise.goal === 'captureFree') {
          // Nothing of the child's is hanging, so taking is the one thing to do.
          expect(hangingPieces(exercise.fen, side)).toEqual([]);
        }
        if (exercise.goal === 'escapeAttack') {
          // Exactly one piece is in danger, and there is nothing to take instead.
          const hanging = hangingPieces(exercise.fen, side);
          expect(hanging).toHaveLength(1);
          expect(freeCaptures(exercise.fen, side)).toEqual([]);
          // Where a square is marked (lessons 4, 5 and 7), it is that piece.
          if (exercise.highlights) expect(exercise.highlights).toEqual([hanging[0]!.square]);
          // The answers are all the moves after which nothing can be taken, so that a child who
          // plays a safe move never hears "försök igen".
          const safe = new Chess(exercise.fen)
            .moves({ verbose: true })
            .filter((move) => {
              const after = new Chess(exercise.fen);
              after.move(move);
              return hangingPieces(after.fen(), side).length === 0;
            })
            .map((move) => `${move.from}${move.to}${move.promotion ?? ''}`);
          expect([...exercise.acceptedMoves].sort()).toEqual(safe.sort());
        }
      },
    );
  });
});
