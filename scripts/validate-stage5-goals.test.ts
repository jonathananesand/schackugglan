// Validator tests for the Stage 5 goals (T38): promote and stopPawn.
import { describe, expect, it } from 'vitest';
import { fixtureStage5Lesson, fixtureStage5Translations } from '../src/content/fixtures-stage5';
import { fixtureTranslations } from '../src/content/fixtures';
import { GOALS, type Exercise, type Lesson, type Stage } from '../src/content/types';
import { validateStages } from './validate-lessons';

const translations = {
  sv: { ...fixtureTranslations.sv, ...fixtureStage5Translations.sv },
  en: { ...fixtureTranslations.en, ...fixtureStage5Translations.en },
};

function stageOf(...lessons: Lesson[]): Stage {
  return { id: 'fixture-stage', titleKey: 'fixture.title', lessons };
}

function messages(problems: { message: string }[]): string[] {
  return problems.map((problem) => problem.message);
}

describe('validateStages: the goals of Stage 5', () => {
  function stage5Exercise(id: string): Exercise {
    const found = fixtureStage5Lesson.exercises.find((candidate) => candidate.id === id);
    if (!found) throw new Error(`No Stage 5 fixture exercise ${id}`);
    return found;
  }

  /** The problems, as one string, for the Stage 5 fixture exercise `id` with `changes` applied. */
  function problemsOf(id: string, changes: Partial<Exercise> = {}): string {
    const lesson: Lesson = {
      ...fixtureStage5Lesson,
      exercises: [{ ...stage5Exercise(id), ...changes }],
    };
    return messages(validateStages([stageOf(lesson)], translations)).join('\n');
  }

  it('knows the two goals', () => {
    expect(GOALS).toEqual(expect.arrayContaining(['promote', 'stopPawn']));
  });

  it('has a valid fixture lesson with a promotion, a race and a pawn to stop', () => {
    const goals = fixtureStage5Lesson.exercises.map((candidate) => candidate.goal);
    expect(goals.sort()).toEqual(['promote', 'promote', 'stopPawn']);
    expect(validateStages([stageOf(fixtureStage5Lesson)], translations)).toEqual([]);
  });

  describe('promote, a pawn that can promote now', () => {
    it('rejects an accepted promotion to another piece than the queen', () => {
      const accepted = ['e7e8q', 'e7e8r'];
      expect(problemsOf('fixture-promote', { acceptedMoves: accepted })).toMatch(/e7e8r.*queen/);
    });

    it('rejects an accepted move that does not promote', () => {
      expect(problemsOf('fixture-promote', { acceptedMoves: ['e7e8q', 'h1g1'] })).toMatch(
        /h1g1.*does not promote/,
      );
    });

    it('rejects an accepted promotion where the new queen is taken at once', () => {
      // The rook on e8 takes a queen on e8.
      const problems = problemsOf('fixture-promote', {
        fen: '6r1/4P3/8/8/8/8/8/k6K w - - 0 1',
        acceptedMoves: ['e7e8q'],
      });
      expect(problems).toMatch(/e7e8q.*can be taken at once/);
    });

    it('rejects an accepted promotion that is stalemate', () => {
      const problems = problemsOf('fixture-promote', {
        fen: '8/k1P5/2K5/8/8/8/8/8 w - - 0 1',
        acceptedMoves: ['c7c8q'],
      });
      expect(problems).toMatch(/c7c8q.*stalemate/);
    });

    it('rejects a position with a queen promotion that is not accepted', () => {
      // Both exd8=Q and e8=Q are safe, so a child who plays one is told to try again if it is
      // left out.
      const problems = problemsOf('fixture-promote', {
        fen: '3n4/4P3/8/8/8/8/8/k6K w - - 0 1',
        acceptedMoves: ['e7e8q'],
      });
      expect(problems).toMatch(/e7d8q.*queen promotion.*not accepted/);
    });

    it('accepts every safe queen promotion, a capture among them', () => {
      expect(
        problemsOf('fixture-promote', {
          fen: '3n4/4P3/8/8/8/8/8/k6K w - - 0 1',
          acceptedMoves: ['e7d8q', 'e7e8q'],
        }),
      ).toBe('');
    });
  });

  describe('promote, a pawn race', () => {
    it('rejects an accepted move that does not win the race', () => {
      expect(problemsOf('fixture-race', { acceptedMoves: ['b6b7', 'a1b2'] })).toMatch(
        /a1b2.*does not win the pawn race/,
      );
    });

    it('rejects a position where the side to move is too slow', () => {
      // The pawn on b5 needs three moves, the one on g3 needs two.
      const problems = problemsOf('fixture-race', {
        fen: '7k/8/8/1P6/8/6p1/8/K7 w - - 0 1',
        acceptedMoves: ['b5b6'],
      });
      expect(problems).toMatch(/b5b6.*does not win the pawn race/);
    });

    it('rejects a position with a winning move that is not accepted', () => {
      // Kg1 takes the g-pawn when it steps to g2, which wins the race too.
      const problems = problemsOf('fixture-race', {
        fen: '7k/8/1P6/8/8/6p1/8/5K2 w - - 0 1',
        acceptedMoves: ['b6b7'],
      });
      expect(problems).toMatch(/f1g1.*wins the pawn race.*not accepted/);
    });
  });

  describe('stopPawn', () => {
    it('rejects an accepted move that is too slow', () => {
      expect(problemsOf('fixture-stop-pawn', { acceptedMoves: ['b2c1', 'b2b1'] })).toMatch(
        /b2b1.*does not stop the pawn/,
      );
    });

    it('rejects a position with a stopping move that is not accepted', () => {
      expect(problemsOf('fixture-stop-pawn', { acceptedMoves: ['b2c1', 'b2c2'] })).toMatch(
        /b2c3.*stops the pawn.*not accepted/,
      );
    });

    it('rejects a position where the pawn is stopped already', () => {
      // From c2 the king reaches d2 when the pawn steps to e2.
      const problems = problemsOf('fixture-stop-pawn', {
        fen: '7k/8/8/8/8/4p3/2K5/8 w - - 0 1',
        acceptedMoves: ['c2c1'],
      });
      expect(problems).toMatch(/would not promote.*nothing to stop/);
    });

    it('rejects a position with no passed enemy pawn', () => {
      const problems = problemsOf('fixture-stop-pawn', {
        fen: '7k/8/8/8/8/8/8/K7 w - - 0 1',
        acceptedMoves: ['a1a2'],
      });
      expect(problems).toMatch(/no passed enemy pawn/);
    });

    it('rejects a position where the side to move is in check', () => {
      const problems = problemsOf('fixture-stop-pawn', {
        fen: '7k/8/8/8/8/8/4p3/K4r2 w - - 0 1',
        acceptedMoves: ['a1b2'],
      });
      expect(problems).toMatch(/in check/);
    });
  });
});
