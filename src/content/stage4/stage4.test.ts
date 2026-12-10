import { Chess } from 'chess.js';
import { describe, expect, it } from 'vitest';
import { validateStages } from '../../../scripts/validate-lessons';
import { freeCaptures, hangingPieces, mateInOne } from '../../chess/detectors';
import { mateInTwo } from '../../chess/detectors/mate-in-two';
import { mateDefences, parryingMoves, threatsAgainst } from '../../chess/detectors/threats';
import { getHint } from '../../features/coach/hints';
import en from '../../i18n/en.json';
import sv from '../../i18n/sv.json';
import type { Exercise } from '../types';
import { stage4 } from './index';

const exercises = stage4.lessons.flatMap((lesson) => lesson.exercises);

const sideOf = (fen: string) => (new Chess(fen).turn() === 'w' ? 'white' : 'black');

function piecesIn(fen: string): number {
  return fen.split(' ')[0]!.replace(/[\d/]/g, '').length;
}

function uciOf(move: { from: string; to: string; promotion?: string }): string {
  return `${move.from}${move.to}${move.promotion ?? ''}`;
}

/** True if playing `uci` in `fen` gives check or mate. */
function givesCheck(fen: string, uci: string): boolean {
  const game = new Chess(fen);
  game.move({ from: uci.slice(0, 2), to: uci.slice(2, 4), promotion: uci.slice(4) || undefined });
  return game.isCheck();
}

const sorted = (moves: string[]) => [...moves].sort();
const byGoal = (goal: Exercise['goal']) => exercises.filter((exercise) => exercise.goal === goal);

describe('stage 4: shape', () => {
  it('is the stage "stage4" with eight lessons, stage4-01 to stage4-08', () => {
    expect(stage4.id).toBe('stage4');
    expect(stage4.lessons.map((lesson) => lesson.id)).toEqual(
      Array.from({ length: 8 }, (_, i) => `stage4-0${i + 1}`),
    );
  });

  it('has five exercises in every lesson, named after the lesson', () => {
    for (const lesson of stage4.lessons) {
      expect(lesson.exercises).toHaveLength(5);
      lesson.exercises.forEach((exercise, i) => {
        expect(exercise.id).toBe(`${lesson.id}-${i + 1}`);
      });
    }
  });

  it('keeps every text under lessons.stage4', () => {
    expect(stage4.titleKey).toBe('lessons.stage4.title');
    for (const lesson of stage4.lessons) {
      const number = lesson.id.slice(-2);
      expect(lesson.titleKey).toBe(`lessons.stage4.l${number}.title`);
      lesson.exercises.forEach((exercise, i) => {
        expect(exercise.promptKey).toBe(`lessons.stage4.l${number}.p${i + 1}`);
      });
    }
  });

  it('has unique exercise ids and no position twice', () => {
    expect(new Set(exercises.map((exercise) => exercise.id)).size).toBe(exercises.length);
    const boards = exercises.map((exercise) => exercise.fen.split(' ').slice(0, 2).join(' '));
    expect(new Set(boards).size).toBe(boards.length);
  });

  it('keeps the boards small: 6 pieces or fewer in lessons 1 to 4, never more than 7', () => {
    for (const lesson of stage4.lessons.slice(0, 4)) {
      for (const exercise of lesson.exercises) {
        expect(piecesIn(exercise.fen), exercise.id).toBeLessThanOrEqual(6);
      }
    }
    for (const exercise of exercises) expect(piecesIn(exercise.fen)).toBeLessThanOrEqual(7);
  });

  it('has Black to move in at least a third of the exercises, and in every lesson', () => {
    const black = exercises.filter((exercise) => sideOf(exercise.fen) === 'black');
    expect(black.length).toBeGreaterThanOrEqual(Math.ceil(exercises.length / 3));
    for (const lesson of stage4.lessons) {
      expect(
        lesson.exercises.some((exercise) => sideOf(exercise.fen) === 'black'),
        lesson.id,
      ).toBe(true);
    }
  });

  it('says "Du spelar svart" in the prompt of every Black exercise', () => {
    // The board turns round for Black, and the child has to be told.
    const texts = sv.lessons.stage4 as unknown as Record<string, Record<string, string>>;
    for (const lesson of stage4.lessons) {
      lesson.exercises.forEach((exercise, i) => {
        if (sideOf(exercise.fen) === 'black') {
          expect(texts[`l${lesson.id.slice(-2)}`]![`p${i + 1}`], exercise.id).toMatch(
            /Du spelar svart/,
          );
        }
      });
    }
  });

  it('is good content: the validator finds nothing, in Swedish and English', () => {
    expect(validateStages([stage4], { sv, en })).toEqual([]);
  });
});

describe('stage 4: what each exercise accepts', () => {
  it('uses the goals the topic needs and every goal is used', () => {
    const used = new Set(exercises.map((exercise) => exercise.goal));
    expect([...used].sort()).toEqual(['defendMate', 'escapeAttack', 'mateIn2', 'parryThreat']);
  });

  it('accepts exactly the moves that leave nothing to fear in a parryThreat exercise', () => {
    expect(byGoal('parryThreat').length).toBeGreaterThanOrEqual(10);
    for (const exercise of byGoal('parryThreat')) {
      const set = parryingMoves(exercise.fen, sideOf(exercise.fen)).map(uciOf);
      expect(sorted(exercise.acceptedMoves), exercise.id).toEqual(sorted(set));
    }
  });

  it('accepts exactly the moves that stop the mate in a defendMate exercise, and none loses anything else', () => {
    expect(byGoal('defendMate').length).toBeGreaterThanOrEqual(8);
    for (const exercise of byGoal('defendMate')) {
      const side = sideOf(exercise.fen);
      const set = mateDefences(exercise.fen, side).map(uciOf);
      expect(sorted(exercise.acceptedMoves), exercise.id).toEqual(sorted(set));
      // A move that stops the mate but leaves a piece hanging is not taught as an answer.
      expect(sorted(exercise.acceptedMoves), exercise.id).toEqual(
        sorted(parryingMoves(exercise.fen, side).map(uciOf)),
      );
    }
  });

  it('accepts every move that leaves nothing to be taken in an escapeAttack exercise', () => {
    // The validator only checks that each accepted move is safe. This checks that none is missing.
    expect(byGoal('escapeAttack').length).toBeGreaterThanOrEqual(5);
    for (const exercise of byGoal('escapeAttack')) {
      const game = new Chess(exercise.fen);
      const side = sideOf(exercise.fen);
      const safe = game
        .moves({ verbose: true })
        .filter((move) => {
          const after = new Chess(exercise.fen);
          after.move(move);
          return hangingPieces(after.fen(), side).length === 0;
        })
        .map(uciOf);
      expect(sorted(exercise.acceptedMoves), exercise.id).toEqual(sorted(safe));
      // No mate is threatened, so this is the same set as parryThreat would give.
      expect(threatsAgainst(exercise.fen, side).mates, exercise.id).toEqual([]);
      expect(sorted(safe), exercise.id).toEqual(
        sorted(parryingMoves(exercise.fen, side).map(uciOf)),
      );
    }
  });

  it('accepts exactly the first moves that force mate in two or fewer in a mateIn2 exercise', () => {
    expect(byGoal('mateIn2').length).toBe(10);
    for (const exercise of byGoal('mateIn2')) {
      const set = mateInTwo(exercise.fen, sideOf(exercise.fen)).map(uciOf);
      expect(sorted(exercise.acceptedMoves), exercise.id).toEqual(sorted(set));
    }
  });

  it('accepts no move that gives check in lessons 1 to 6: the answers are quiet moves', () => {
    for (const lesson of stage4.lessons.slice(0, 6)) {
      for (const exercise of lesson.exercises) {
        for (const uci of exercise.acceptedMoves) {
          expect(givesCheck(exercise.fen, uci), `${exercise.id} ${uci}`).toBe(false);
        }
      }
    }
  });

  it('has something real to deal with in lessons 1 to 6, and never a mate in one for the child', () => {
    for (const lesson of stage4.lessons.slice(0, 6)) {
      for (const exercise of lesson.exercises) {
        const side = sideOf(exercise.fen);
        const threats = threatsAgainst(exercise.fen, side);
        expect(threats.hanging.length + threats.mates.length, exercise.id).toBeGreaterThan(0);
        expect(mateInOne(exercise.fen, side), exercise.id).toEqual([]);
        expect(new Chess(exercise.fen).inCheck(), exercise.id).toBe(false);
      }
    }
  });

  it('threatens a piece in lessons 1 to 3 and a mate in lessons 4 and 5', () => {
    for (const lesson of stage4.lessons.slice(0, 3)) {
      for (const exercise of lesson.exercises) {
        const threats = threatsAgainst(exercise.fen, sideOf(exercise.fen));
        expect(threats.hanging.length, exercise.id).toBeGreaterThan(0);
        expect(threats.mates, exercise.id).toEqual([]);
      }
    }
    for (const lesson of stage4.lessons.slice(3, 5)) {
      for (const exercise of lesson.exercises) {
        const threats = threatsAgainst(exercise.fen, sideOf(exercise.fen));
        expect(threats.mates.length, exercise.id).toBeGreaterThan(0);
        expect(threats.hanging, exercise.id).toEqual([]);
      }
    }
  });

  it('marks the piece in danger and its attacker in four exercises, and the mating square in two', () => {
    const marked = exercises.filter((exercise) => exercise.highlights !== undefined);
    const ids = marked.map((exercise) => exercise.id);
    expect(ids).toEqual([
      'stage4-01-1',
      'stage4-01-2',
      'stage4-01-3',
      'stage4-02-1',
      'stage4-04-1',
      'stage4-04-2',
    ]);
    for (const exercise of marked.slice(0, 4)) {
      // The first square is the piece in danger, the second the piece that attacks it.
      const hanging = threatsAgainst(exercise.fen, sideOf(exercise.fen)).hanging;
      expect(
        hanging.map((piece) => piece.square),
        exercise.id,
      ).toContain(exercise.highlights![0]);
      expect(
        hanging.flatMap((piece) => piece.attackers),
        exercise.id,
      ).toContain(exercise.highlights![1]);
    }
  });

  it('offers a free capture that is not an answer in lesson 3 (look first)', () => {
    // A capture that wins less than the piece in danger. The child must not grab it.
    const lesson3 = stage4.lessons[2]!.exercises;
    const tempting = lesson3.filter((exercise) => {
      const free = freeCaptures(exercise.fen, sideOf(exercise.fen)).map(uciOf);
      return free.length > 0 && free.every((uci) => !exercise.acceptedMoves.includes(uci));
    });
    expect(tempting.length).toBeGreaterThanOrEqual(4);
  });

  it('has two pieces attacked at once in two exercises of lesson 6, with a single answer', () => {
    const two = stage4.lessons[5]!.exercises.filter(
      (exercise) => threatsAgainst(exercise.fen, sideOf(exercise.fen)).hanging.length === 2,
    );
    expect(two.length).toBe(2);
    for (const exercise of two) expect(exercise.acceptedMoves).toHaveLength(1);
  });

  it('has a mate in one among the accepted first moves in exactly one mate-in-two exercise', () => {
    const withMate = byGoal('mateIn2').filter(
      (exercise) => mateInOne(exercise.fen, sideOf(exercise.fen)).length > 0,
    );
    expect(withMate.map((exercise) => exercise.id)).toEqual(['stage4-08-5']);
    for (const exercise of withMate) {
      const mates = mateInOne(exercise.fen, sideOf(exercise.fen)).map(uciOf);
      for (const uci of mates) expect(exercise.acceptedMoves).toContain(uci);
    }
  });

  it('has no exercise in the mate-in-two lessons where the child is in check or has a threat to meet', () => {
    for (const exercise of byGoal('mateIn2')) {
      expect(new Chess(exercise.fen).inCheck(), exercise.id).toBe(false);
      expect(threatsAgainst(exercise.fen, sideOf(exercise.fen)).mates, exercise.id).toEqual([]);
    }
  });
});

describe('stage 4: hints', () => {
  it('asks "is any of your pieces in danger?" in every exercise of lessons 1 to 3', async () => {
    // The hint code looks at the position, not at the goal. A threatened piece comes before a
    // free capture, so the hint points at the danger first.
    for (const lesson of stage4.lessons.slice(0, 3)) {
      for (const exercise of lesson.exercises) {
        const hint = await getHint(exercise.fen, sideOf(exercise.fen), 1, null as never);
        expect(hint.messageKey, exercise.id).toBe('coach.hint.tier1.hanging');
      }
    }
  });
});
