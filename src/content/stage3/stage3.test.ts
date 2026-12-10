import { Chess } from 'chess.js';
import { describe, expect, it } from 'vitest';
import { validateStages } from '../../../scripts/validate-lessons';
import { captureGains } from '../../chess/detectors/best-capture';
import { pinOrSkewerInfo } from '../../chess/detectors/pin-skewer';
import { getHint } from '../../features/coach/hints';
import en from '../../i18n/en.json';
import sv from '../../i18n/sv.json';
import type { Exercise, Lesson } from '../types';
import { stage3 } from './index';

const exercises = stage3.lessons.flatMap((lesson) => lesson.exercises);
const lesson = (number: number): Lesson => stage3.lessons[number - 1]!;
const blackToMove = (exercise: Exercise) => new Chess(exercise.fen).turn() === 'b';
const side = (fen: string) => (new Chess(fen).turn() === 'w' ? 'white' : 'black');

function piecesIn(fen: string): number {
  return fen.split(' ')[0]!.replace(/[\d/]/g, '').length;
}

function textOf(tree: unknown, key: string): string {
  let node = tree as Record<string, unknown> | string;
  for (const part of key.split('.')) node = (node as Record<string, unknown>)[part] as never;
  return node as string;
}

describe('stage 3: shape', () => {
  it('is the stage "stage3" with nine lessons, stage3-01 to stage3-09', () => {
    expect(stage3.id).toBe('stage3');
    expect(stage3.lessons.map((l) => l.id)).toEqual(
      Array.from({ length: 9 }, (_, i) => `stage3-0${i + 1}`),
    );
  });

  it('has 4 to 6 exercises in every lesson, named after the lesson', () => {
    for (const l of stage3.lessons) {
      expect(l.exercises.length).toBeGreaterThanOrEqual(4);
      expect(l.exercises.length).toBeLessThanOrEqual(6);
      l.exercises.forEach((exercise, i) => {
        expect(exercise.id).toBe(`${l.id}-${i + 1}`);
      });
    }
  });

  it('keeps every text under lessons.stage3', () => {
    expect(stage3.titleKey).toBe('lessons.stage3.title');
    for (const l of stage3.lessons) {
      const number = l.id.slice(-2);
      expect(l.titleKey).toBe(`lessons.stage3.l${number}.title`);
      l.exercises.forEach((exercise, i) => {
        expect(exercise.promptKey).toBe(`lessons.stage3.l${number}.p${i + 1}`);
      });
    }
  });

  it('has unique exercise ids and no position twice', () => {
    expect(new Set(exercises.map((exercise) => exercise.id)).size).toBe(exercises.length);
    const boards = exercises.map((exercise) => exercise.fen.split(' ').slice(0, 2).join(' '));
    expect(new Set(boards).size).toBe(boards.length);
  });

  it('keeps the boards small: 8 pieces or fewer, and 6 or fewer in at least 3 of every lesson', () => {
    for (const exercise of exercises) expect(piecesIn(exercise.fen)).toBeLessThanOrEqual(8);
    for (const l of stage3.lessons) {
      const small = l.exercises.filter((exercise) => piecesIn(exercise.fen) <= 6);
      expect(small.length, l.id).toBeGreaterThanOrEqual(3);
    }
  });

  it('has White and Black to move in every lesson, and says so in the prompt when it is Black', () => {
    for (const l of stage3.lessons) {
      expect(l.exercises.some(blackToMove), l.id).toBe(true);
      expect(
        l.exercises.some((exercise) => !blackToMove(exercise)),
        l.id,
      ).toBe(true);
    }
    for (const exercise of exercises) {
      const prompt = textOf(sv, exercise.promptKey);
      const english = textOf(en, exercise.promptKey);
      expect(prompt.startsWith('Du spelar svart.'), exercise.id).toBe(blackToMove(exercise));
      expect(english.startsWith('You are playing Black.'), exercise.id).toBe(blackToMove(exercise));
    }
  });

  it('uses short sentences: 16 words or fewer in Swedish and in English', () => {
    for (const exercise of exercises) {
      for (const tree of [sv, en]) {
        const sentences = textOf(tree, exercise.promptKey).split(/(?<=[.!?:])\s+/);
        for (const sentence of sentences) {
          expect(sentence.split(/\s+/).length, `${exercise.id}: ${sentence}`).toBeLessThanOrEqual(
            16,
          );
        }
      }
    }
  });

  it('is good content: the validator finds nothing, in Swedish and English', () => {
    expect(validateStages([stage3], { sv, en })).toEqual([]);
  });
});

describe('stage 3: what each lesson teaches', () => {
  it('uses captureBest in lessons 1 to 4 (values, protected pieces, good and bad trades)', () => {
    for (const number of [1, 2, 3, 4]) {
      for (const exercise of lesson(number).exercises) {
        expect(exercise.goal, exercise.id).toBe('captureBest');
      }
    }
  });

  it('says what the pieces are worth in the first prompt, in Swedish and English', () => {
    const swedish = textOf(sv, 'lessons.stage3.l01.p1');
    for (const value of ['bonde 1', 'springare 3', 'löpare 3', 'torn 5', 'dam 9']) {
      expect(swedish).toContain(value);
    }
    const english = textOf(en, 'lessons.stage3.l01.p1');
    for (const value of ['pawn 1', 'knight 3', 'bishop 3', 'rook 5', 'queen 9']) {
      expect(english).toContain(value);
    }
  });

  it('has a capture that looks good but loses material next to the best one, in lessons 2 and 4', () => {
    for (const number of [2, 4]) {
      const tempting = lesson(number).exercises.filter((exercise) => {
        const game = new Chess(exercise.fen);
        const best = new Set(exercise.acceptedMoves);
        return game
          .moves({ verbose: true })
          .some((move) => move.captured && !best.has(`${move.from}${move.to}`));
      });
      expect(tempting.length, `lesson ${number}`).toBeGreaterThanOrEqual(4);
    }
  });

  it('teaches avoiding a bad trade in lesson 4: a capture that loses material is there, and the prompt says not to take it', () => {
    for (const exercise of lesson(4).exercises) {
      const side = new Chess(exercise.fen).turn() === 'w' ? 'white' : 'black';
      const bad = captureGains(exercise.fen, side).filter(
        (capture) =>
          capture.gain < 0 && !exercise.acceptedMoves.includes(`${capture.from}${capture.to}`),
      );
      expect(bad.length, `${exercise.id} has a bad trade to avoid`).toBeGreaterThanOrEqual(1);
      expect(textOf(sv, exercise.promptKey)).toContain('Ta inte det.');
      expect(textOf(en, exercise.promptKey)).toContain("Don't take it.");
      expect(textOf(sv, exercise.promptKey)).not.toMatch(/lika byte|vinner något/);
    }
  });

  it('is knight forks in lesson 5', () => {
    for (const exercise of lesson(5).exercises) {
      expect(exercise.goal, exercise.id).toBe('fork');
      const game = new Chess(exercise.fen);
      for (const uci of exercise.acceptedMoves) {
        expect(game.get(uci.slice(0, 2) as never)?.type, exercise.id).toBe('n');
      }
    }
  });

  it('is queen and pawn forks in lesson 6, with at least one of each', () => {
    const forkers = new Set<string>();
    for (const exercise of lesson(6).exercises) {
      expect(exercise.goal, exercise.id).toBe('fork');
      const game = new Chess(exercise.fen);
      for (const uci of exercise.acceptedMoves) {
        forkers.add(game.get(uci.slice(0, 2) as never)!.type);
      }
    }
    expect([...forkers].sort()).toEqual(['p', 'q']);
  });

  it('is pins only in lesson 7 and skewers only in lesson 8', () => {
    for (const [number, kind] of [
      [7, 'pin'],
      [8, 'skewer'],
    ] as const) {
      for (const exercise of lesson(number).exercises) {
        expect(exercise.goal, exercise.id).toBe('pinOrSkewer');
        for (const uci of exercise.acceptedMoves) {
          const info = pinOrSkewerInfo(exercise.fen, {
            from: uci.slice(0, 2) as never,
            to: uci.slice(2, 4) as never,
          });
          expect(
            info.lineUps.map((lineUp) => lineUp.kind),
            `${exercise.id} ${uci}`,
          ).toEqual([kind]);
        }
      }
    }
  });

  it('mixes all three kinds of goal in lesson 9', () => {
    expect(new Set(lesson(9).exercises.map((exercise) => exercise.goal))).toEqual(
      new Set(['captureBest', 'fork', 'pinOrSkewer']),
    );
  });
});

describe('stage 3: hints', () => {
  it('never points the wrong way: no "mate", "in check" or "your piece is in danger" first', async () => {
    // The hint code looks at the position, not at the goal, so the positions have to be clean:
    // nothing of ours hangs, and nothing can be taken for free in the exercises that are not
    // about taking.
    for (const exercise of exercises) {
      const hint = await getHint(exercise.fen, side(exercise.fen), 1, null as never);
      const topic = hint.messageKey.replace('coach.hint.tier1.', '');
      if (exercise.goal === 'captureBest') {
        expect(topic, exercise.id).toBe('capture');
      } else {
        expect(['generic', 'check'], exercise.id).toContain(topic);
      }
    }
  });
});
