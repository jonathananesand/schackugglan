// Validator tests for the Stage 4 goals (T32): parryThreat, defendMate, mateIn2.
import { describe, expect, it } from 'vitest';
import { fixtureStage4Lesson, fixtureStage4Translations } from '../src/content/fixtures-stage4';
import { fixtureTranslations } from '../src/content/fixtures';
import { GOALS, type Exercise, type Lesson, type Stage } from '../src/content/types';
import { validateStages } from './validate-lessons';

const translations = {
  sv: { ...fixtureTranslations.sv, ...fixtureStage4Translations.sv },
  en: { ...fixtureTranslations.en, ...fixtureStage4Translations.en },
};

function stageOf(...lessons: Lesson[]): Stage {
  return { id: 'fixture-stage', titleKey: 'fixture.title', lessons };
}

function messages(problems: { message: string }[]): string[] {
  return problems.map((problem) => problem.message);
}

describe('validateStages: the goals of Stage 4', () => {
  function stage4Exercise(id: string): Exercise {
    const found = fixtureStage4Lesson.exercises.find((candidate) => candidate.id === id);
    if (!found) throw new Error(`No Stage 4 fixture exercise ${id}`);
    return found;
  }

  /** Problems for the Stage 4 fixture exercise `id` with `changes` applied. */
  function stage4Problems(id: string, changes: Partial<Exercise> = {}) {
    const lesson: Lesson = {
      ...fixtureStage4Lesson,
      exercises: [{ ...stage4Exercise(id), ...changes }],
    };
    return validateStages([stageOf(lesson)], translations);
  }

  it('knows the three goals', () => {
    expect(GOALS).toEqual(expect.arrayContaining(['parryThreat', 'defendMate', 'mateIn2']));
  });

  it('has a fixture lesson with one exercise for each, and it is valid', () => {
    const goals = fixtureStage4Lesson.exercises.map((candidate) => candidate.goal);
    expect(goals.sort()).toEqual(['defendMate', 'mateIn2', 'parryThreat']);
    expect(validateStages([stageOf(fixtureStage4Lesson)], translations)).toEqual([]);
  });

  describe('parryThreat', () => {
    it('rejects an accepted move that leaves the piece to be taken', () => {
      // Nd4-e2 steps next to the white king, which takes it.
      const accepted = [...stage4Exercise('fixture-parry').acceptedMoves, 'd4e2'];
      expect(messages(stage4Problems('fixture-parry', { acceptedMoves: accepted })).join()).toMatch(
        /d4e2.*does not parry.*taken for free/,
      );
    });

    it('rejects a king move that does nothing for the knight', () => {
      const accepted = [...stage4Exercise('fixture-parry').acceptedMoves, 'e8e7'];
      expect(messages(stage4Problems('fixture-parry', { acceptedMoves: accepted })).join()).toMatch(
        /e8e7.*does not parry/,
      );
    });

    it('rejects a move that saves the knight but leaves a mate in one', () => {
      // The knight is attacked and Ra8 is mate. Nb5 saves the knight only.
      const problems = stage4Problems('fixture-parry', {
        fen: '6k1/5ppp/8/8/3n4/8/1B6/R3K3 b - - 0 1',
        acceptedMoves: ['d4e6', 'd4b5'],
      });
      expect(messages(problems).join()).toMatch(/d4b5.*does not parry.*mate in 1/);
    });

    it('rejects a position with a parrying move that is not accepted', () => {
      // A child who plays Nf5 is told to try again, so Nf5 must be on the list.
      const accepted = stage4Exercise('fixture-parry').acceptedMoves.filter(
        (move) => move !== 'd4f5',
      );
      expect(messages(stage4Problems('fixture-parry', { acceptedMoves: accepted })).join()).toMatch(
        /d4f5.*parries the threat.*not accepted/,
      );
    });

    it('rejects a position with no threat', () => {
      const problems = stage4Problems('fixture-parry', {
        fen: 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR b KQkq - 0 1',
        acceptedMoves: ['e7e5'],
      });
      expect(messages(problems).join()).toMatch(/no threat/);
    });

    it('rejects a position where the side to move is in check', () => {
      const problems = stage4Problems('fixture-parry', {
        fen: '4k3/8/8/8/8/8/4r3/4K3 w - - 0 1',
        acceptedMoves: ['e1e2'],
      });
      expect(messages(problems).join()).toMatch(/in check/);
    });
  });

  describe('defendMate', () => {
    it('rejects an accepted move that leaves the mate', () => {
      const accepted = [...stage4Exercise('fixture-defend-mate').acceptedMoves, 'g8h8'];
      const problems = stage4Problems('fixture-defend-mate', { acceptedMoves: accepted });
      expect(messages(problems).join()).toMatch(/g8h8.*does not stop the mate/);
    });

    it('rejects a position with a defence that is not accepted', () => {
      const accepted = stage4Exercise('fixture-defend-mate').acceptedMoves.filter(
        (move) => move !== 'g8f8',
      );
      const problems = stage4Problems('fixture-defend-mate', { acceptedMoves: accepted });
      expect(messages(problems).join()).toMatch(/g8f8.*stops the mate.*not accepted/);
    });

    it('rejects a position where the other side has no mate in one', () => {
      const problems = stage4Problems('fixture-defend-mate', {
        fen: '4k3/8/8/8/3n4/8/1B6/4K3 b - - 0 1',
        acceptedMoves: ['d4f5'],
      });
      expect(messages(problems).join()).toMatch(/no mate in 1/);
    });

    it('does not mind a piece left hanging: only the mate is the question', () => {
      // The knight on d4 is attacked as well. Every move that stops Ra8 mate is accepted, the
      // knight moves that stop it included: Ne6 and Nc6 can block after Ra8+, Nc2 and Nf3 give
      // check, so White has no time for Ra8.
      expect(
        stage4Problems('fixture-defend-mate', {
          fen: '6k1/5ppp/8/8/3n4/8/1B6/R3K3 b - - 0 1',
          acceptedMoves: [
            'd4c2',
            'd4c6',
            'd4e6',
            'd4f3',
            'f7f5',
            'f7f6',
            'g7g5',
            'g7g6',
            'g8f8',
            'h7h5',
            'h7h6',
          ],
        }),
      ).toEqual([]);
    });

    it('rejects a position where the side to move is in check', () => {
      const problems = stage4Problems('fixture-defend-mate', {
        fen: '4k3/8/8/8/8/8/4r3/4K3 w - - 0 1',
        acceptedMoves: ['e1e2'],
      });
      expect(messages(problems).join()).toMatch(/in check/);
    });
  });

  describe('mateIn2', () => {
    it('rejects an accepted first move that does not force mate', () => {
      // Rb8+ lets the king out through g7 or h7.
      const problems = stage4Problems('fixture-mate-in-2', {
        acceptedMoves: ['a1a7', 'b2b7', 'b2b8'],
      });
      expect(messages(problems).join()).toMatch(/b2b8.*does not force mate in 2/);
    });

    it('rejects a first move that stalemates', () => {
      const problems = stage4Problems('fixture-mate-in-2', {
        fen: '7k/5K2/8/8/8/8/8/6Q1 w - - 0 1',
        acceptedMoves: ['g1g6'],
      });
      expect(messages(problems).join()).toMatch(/g1g6.*does not force mate in 2/);
    });

    it('rejects a position with a first move that forces mate but is not accepted', () => {
      const problems = stage4Problems('fixture-mate-in-2', { acceptedMoves: ['a1a7'] });
      expect(messages(problems).join()).toMatch(/b2b7.*forces mate in 2.*not accepted/);
    });

    it('wants a mate in one accepted too, since it is mate in two moves or fewer', () => {
      // Qg7, Qg8 and Qh1 mate at once. Leaving one out is a move the child is told to retry.
      const problems = stage4Problems('fixture-mate-in-2', {
        fen: '7k/5K2/8/8/8/8/8/6Q1 w - - 0 1',
        acceptedMoves: ['g1g7', 'g1g8'],
      });
      expect(messages(problems).join()).toMatch(/g1h1.*forces mate in 2.*not accepted/);
    });

    it('rejects a position with no forced mate', () => {
      const problems = stage4Problems('fixture-mate-in-2', {
        fen: 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1',
        acceptedMoves: ['e2e4'],
      });
      expect(messages(problems).join()).toMatch(/e2e4.*does not force mate in 2/);
    });
  });
});
