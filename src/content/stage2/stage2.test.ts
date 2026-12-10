import { Chess } from 'chess.js';
import { describe, expect, it } from 'vitest';
import { validateStages } from '../../../scripts/validate-lessons';
import { getHint } from '../../features/coach/hints';
import en from '../../i18n/en.json';
import sv from '../../i18n/sv.json';
import type { Exercise } from '../types';
import { stage2 } from './index';

const exercises = stage2.lessons.flatMap((lesson) => lesson.exercises);

function piecesIn(fen: string): number {
  return fen.split(' ')[0]!.replace(/[\d/]/g, '').length;
}

function legalUci(fen: string): string[] {
  return new Chess(fen)
    .moves({ verbose: true })
    .map((move) => `${move.from}${move.to}${move.promotion ?? ''}`);
}

/** Moves that leave the other side with nothing to play: mate, or stalemate. */
function endingUci(fen: string): string[] {
  return new Chess(fen)
    .moves({ verbose: true })
    .filter((move) => {
      const after = new Chess(fen);
      after.move(move);
      return after.isCheckmate() || after.isStalemate();
    })
    .map((move) => `${move.from}${move.to}${move.promotion ?? ''}`);
}

const sorted = (moves: string[]) => [...moves].sort();

describe('stage 2: shape', () => {
  it('is the stage "stage2" with nine lessons, stage2-01 to stage2-09', () => {
    expect(stage2.id).toBe('stage2');
    expect(stage2.lessons.map((lesson) => lesson.id)).toEqual(
      Array.from({ length: 9 }, (_, i) => `stage2-0${i + 1}`),
    );
  });

  it('has 4 to 6 exercises in every lesson, named after the lesson', () => {
    for (const lesson of stage2.lessons) {
      expect(lesson.exercises.length).toBeGreaterThanOrEqual(4);
      expect(lesson.exercises.length).toBeLessThanOrEqual(6);
      lesson.exercises.forEach((exercise, i) => {
        expect(exercise.id).toBe(`${lesson.id}-${i + 1}`);
      });
    }
  });

  it('keeps every text under lessons.stage2', () => {
    expect(stage2.titleKey).toBe('lessons.stage2.title');
    for (const lesson of stage2.lessons) {
      const number = lesson.id.slice(-2);
      expect(lesson.titleKey).toBe(`lessons.stage2.l${number}.title`);
      lesson.exercises.forEach((exercise, i) => {
        expect(exercise.promptKey).toBe(`lessons.stage2.l${number}.p${i + 1}`);
      });
    }
  });

  it('has unique exercise ids and no position twice', () => {
    expect(new Set(exercises.map((exercise) => exercise.id)).size).toBe(exercises.length);
    const boards = exercises.map((exercise) => exercise.fen.split(' ').slice(0, 2).join(' '));
    expect(new Set(boards).size).toBe(boards.length);
  });

  it('has at least 4 positions with 10 pieces or fewer in every lesson, and none over 8', () => {
    for (const lesson of stage2.lessons) {
      const small = lesson.exercises.filter((exercise) => piecesIn(exercise.fen) <= 10);
      expect(small.length).toBeGreaterThanOrEqual(4);
    }
    for (const exercise of exercises) expect(piecesIn(exercise.fen)).toBeLessThanOrEqual(8);
  });

  it('starts with few pieces: 6 or fewer in lessons 1 to 5', () => {
    for (const lesson of stage2.lessons.slice(0, 5)) {
      for (const exercise of lesson.exercises)
        expect(piecesIn(exercise.fen)).toBeLessThanOrEqual(6);
    }
  });

  it('is good content: the validator finds nothing, in Swedish and English', () => {
    expect(validateStages([stage2], { sv, en })).toEqual([]);
  });
});

describe('stage 2: what each exercise accepts', () => {
  const byGoal = (goal: Exercise['goal']) => exercises.filter((exercise) => exercise.goal === goal);

  it('accepts every legal move when the king is in check and the prompt names no way', () => {
    // Lessons 2 and 3 are chosen so that only the ways the prompt names exist, and exercise 9-2
    // accepts all ways. A child who plays any legal move has done what was asked.
    const inCheck = exercises.filter((exercise) => new Chess(exercise.fen).inCheck());
    expect(inCheck.length).toBeGreaterThanOrEqual(10);
    for (const exercise of inCheck) {
      expect(exercise.goal).toBe('findMove');
      expect(sorted(exercise.acceptedMoves), exercise.id).toEqual(sorted(legalUci(exercise.fen)));
    }
  });

  it('uses findMove only for escaping check', () => {
    for (const exercise of byGoal('findMove')) {
      expect(new Chess(exercise.fen).inCheck(), exercise.id).toBe(true);
    }
  });

  it('accepts exactly the moves that end the game in a stalemateOrMate exercise', () => {
    const ending = byGoal('stalemateOrMate');
    expect(ending.length).toBeGreaterThanOrEqual(3);
    for (const exercise of ending) {
      expect(sorted(exercise.acceptedMoves), exercise.id).toEqual(sorted(endingUci(exercise.fen)));
    }
  });

  it('has a stalemating move next to the mating move in the "mate, not stalemate" exercises', () => {
    const decoys = byGoal('mateIn1').filter((exercise) => {
      const stalemating = legalUci(exercise.fen).filter((uci) => {
        const game = new Chess(exercise.fen);
        game.move({ from: uci.slice(0, 2), to: uci.slice(2, 4), promotion: uci[4] });
        return game.isStalemate();
      });
      return stalemating.length > 0;
    });
    expect(decoys.length).toBeGreaterThanOrEqual(2);
  });

  it('has no stalemating move in mate exercises outside lessons 8 and 9', () => {
    for (const lesson of stage2.lessons.slice(0, 7)) {
      for (const exercise of lesson.exercises) {
        const stalemating = legalUci(exercise.fen).filter((uci) => {
          const game = new Chess(exercise.fen);
          game.move({ from: uci.slice(0, 2), to: uci.slice(2, 4), promotion: uci[4] });
          return game.isStalemate();
        });
        expect(stalemating, exercise.id).toEqual([]);
      }
    }
  });
});

const side = (fen: string) => (new Chess(fen).turn() === 'w' ? 'white' : 'black');

describe('stage 2: hints', () => {
  it('asks "can you give check?" in every giveCheck exercise, and "can you give mate?" in every mateIn1', async () => {
    // The hint code looks at the position, not at the goal, so the positions have to be clean:
    // nothing hangs and nothing can be taken for free that would come before the check.
    for (const exercise of exercises) {
      if (exercise.goal !== 'giveCheck' && exercise.goal !== 'mateIn1') continue;
      const hint = await getHint(exercise.fen, side(exercise.fen), 1, null as never);
      const expected =
        exercise.goal === 'giveCheck' ? 'coach.hint.tier1.check' : 'coach.hint.tier1.mate';
      expect(hint.messageKey, exercise.id).toBe(expected);
    }
  });

  it('says the king is in check, and asks how to save it, in every exercise where the side to move is in check', async () => {
    const inCheck = exercises.filter((exercise) => new Chess(exercise.fen).isCheck());
    expect(inCheck.length).toBeGreaterThan(0);
    for (const exercise of inCheck) {
      const hint = await getHint(exercise.fen, side(exercise.fen), 1, null as never);
      expect(hint.messageKey, exercise.id).toBe('coach.hint.tier1.inCheck');
    }
  });
});
