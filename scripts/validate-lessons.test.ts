import { describe, expect, it } from 'vitest';
import en from '../src/i18n/en.json';
import sv from '../src/i18n/sv.json';
import { fixtureLesson, fixtureTranslations } from '../src/content/fixtures';
import { fixtureStage4Lesson, fixtureStage4Translations } from '../src/content/fixtures-stage4';
import { stages } from '../src/content/stages';
import { GOALS, type Exercise, type Lesson, type Stage } from '../src/content/types';
import { validateStages } from './validate-lessons';

const translations = fixtureTranslations;

function stageOf(...lessons: Lesson[]): Stage {
  return { id: 'fixture-stage', titleKey: 'fixture.title', lessons };
}

function exercise(id: string): Exercise {
  const found = fixtureLesson.exercises.find((candidate) => candidate.id === id);
  if (!found) throw new Error(`No fixture exercise ${id}`);
  return found;
}

/** Problems found for one exercise that is the fixture exercise `id` with `changes` applied. */
function problemsWith(id: string, changes: Partial<Exercise>) {
  const changed: Lesson = {
    ...fixtureLesson,
    exercises: [{ ...exercise(id), ...changes }],
  };
  return validateStages([stageOf(changed)], translations);
}

function messages(problems: { message: string }[]): string[] {
  return problems.map((problem) => problem.message);
}

describe('validateStages: good data', () => {
  it('accepts the fixture lesson, one exercise per goal type', () => {
    expect(validateStages([stageOf(fixtureLesson)], translations)).toEqual([]);
  });

  it('accepts an empty path', () => {
    expect(validateStages([], translations)).toEqual([]);
  });

  it('accepts the real content against the real sv.json and en.json', () => {
    expect(validateStages(stages, { sv, en })).toEqual([]);
  });
});

describe('validateStages: FEN and moves', () => {
  it('rejects an illegal FEN', () => {
    const problems = problemsWith('fixture-find', { fen: 'not a fen' });
    expect(problems).toContainEqual({
      where: 'fixture-find',
      message: expect.stringMatching(/FEN/),
    });
  });

  it('rejects a position where the side that just moved has left the other king in check', () => {
    // White to move while the black king is attacked by the rook on e2 cannot happen in a game.
    const problems = problemsWith('fixture-find', { fen: '4k3/8/8/8/8/8/4R3/4K3 w - - 0 1' });
    expect(messages(problems).join()).toMatch(/FEN/);
  });

  it('rejects an accepted move that is not legal in the position', () => {
    const problems = problemsWith('fixture-find', { acceptedMoves: ['e2e5'] });
    expect(problems).toContainEqual({
      where: 'fixture-find',
      message: expect.stringMatching(/e2e5.*not legal/),
    });
  });

  it('rejects an accepted move that is not written as UCI', () => {
    const problems = problemsWith('fixture-find', { acceptedMoves: ['e4'] });
    expect(messages(problems).join()).toMatch(/e4.*UCI/);
  });

  it('rejects a promotion written without the piece', () => {
    const problems = problemsWith('fixture-find', {
      fen: '4k3/P7/8/8/8/8/8/4K3 w - - 0 1',
      acceptedMoves: ['a7a8'],
    });
    expect(messages(problems).join()).toMatch(/a7a8/);
  });

  it('accepts a promotion written with the piece', () => {
    expect(
      problemsWith('fixture-find', {
        fen: '4k3/P7/8/8/8/8/8/4K3 w - - 0 1',
        acceptedMoves: ['a7a8q'],
      }),
    ).toEqual([]);
  });

  it('rejects an exercise with no accepted moves', () => {
    expect(messages(problemsWith('fixture-find', { acceptedMoves: [] })).join()).toMatch(
      /no accepted moves/,
    );
  });

  it('rejects the same accepted move twice', () => {
    expect(
      messages(problemsWith('fixture-find', { acceptedMoves: ['e2e4', 'e2e4'] })).join(),
    ).toMatch(/e2e4.*twice/);
  });

  it('rejects an unknown goal', () => {
    const problems = problemsWith('fixture-find', { goal: 'winTheGame' as Exercise['goal'] });
    expect(messages(problems).join()).toMatch(/winTheGame/);
  });
});

describe('validateStages: goals', () => {
  it('captureFree rejects a capture into a defended square', () => {
    // The black pawn on e5 defends the knight on d4, so Bxd4 is answered by exd4.
    const problems = problemsWith('fixture-capture', {
      fen: '4k3/8/8/4p3/3n4/8/1B6/4K3 w - - 0 1',
    });
    expect(messages(problems).join()).toMatch(/b2d4.*not a free capture/);
  });

  it('captureFree rejects a move that captures nothing', () => {
    const problems = problemsWith('fixture-capture', { acceptedMoves: ['b2c3'] });
    expect(messages(problems).join()).toMatch(/b2c3.*not a free capture/);
  });

  it('captureFree rejects a position with a free capture that is not accepted', () => {
    // The rook takes either knight for free, so a child who does is told to try again.
    const problems = problemsWith('fixture-capture', {
      fen: '4k3/8/8/8/n2R3n/8/8/4K3 w - - 0 1',
      acceptedMoves: ['d4a4'],
    });
    expect(messages(problems).join()).toMatch(/free capture.*not accepted/);
  });

  it('escapeAttack rejects a position where nothing is attacked', () => {
    const problems = problemsWith('fixture-escape', {
      fen: 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR b KQkq - 0 1',
      acceptedMoves: ['e7e5'],
    });
    expect(messages(problems).join()).toMatch(/nothing.*attacked/);
  });

  it('escapeAttack rejects a move that leaves the piece in danger', () => {
    // Black moves its king and leaves the knight where the bishop takes it.
    const problems = problemsWith('fixture-escape', { acceptedMoves: ['e8e7'] });
    expect(messages(problems).join()).toMatch(/e8e7.*still/);
  });

  it('escapeAttack rejects a move onto an attacked square', () => {
    // Nd4-e2 steps next to the white king, which takes it.
    const problems = problemsWith('fixture-escape', { acceptedMoves: ['d4e2'] });
    expect(messages(problems).join()).toMatch(/d4e2.*still/);
  });

  describe('giveCheck', () => {
    // Only Ra8 gives check.
    const checking: Exercise = {
      id: 'give-check',
      fen: '4k3/8/8/8/8/8/8/R3K3 w - - 0 1',
      goal: 'giveCheck',
      acceptedMoves: ['a1a8'],
      promptKey: 'fixture.find',
    };
    const check = (changes: Partial<Exercise>) =>
      validateStages([stageOf({ ...fixtureLesson, exercises: [{ ...checking, ...changes }] })], {
        sv: translations.sv,
        en: translations.en,
      });

    it('is a known goal', () => {
      expect(GOALS).toContain('giveCheck');
    });

    it('accepts a position where the accepted move is the only check', () => {
      expect(check({})).toEqual([]);
    });

    it('accepts a check that is also mate', () => {
      expect(
        check({
          fen: '6k1/5ppp/8/8/8/8/5PPP/R5K1 w - - 0 1',
          acceptedMoves: ['a1a8'],
        }),
      ).toEqual([]);
    });

    it('rejects an accepted move that does not give check', () => {
      expect(messages(check({ acceptedMoves: ['a1a8', 'a1a7'] })).join()).toMatch(
        /a1a7.*does not give check/,
      );
    });

    it('rejects a position with a checking move that is not accepted', () => {
      // Both rooks can give check on the back rank.
      const problems = check({
        fen: '4k3/8/8/8/8/8/7R/R3K3 w - - 0 1',
        acceptedMoves: ['a1a8'],
      });
      expect(messages(problems).join()).toMatch(/h2h8.*gives check.*not accepted/);
    });
  });

  it('mateIn1 rejects a move that does not mate', () => {
    const problems = problemsWith('fixture-mate', { acceptedMoves: ['a1a7'] });
    expect(messages(problems).join()).toMatch(/a1a7.*not mate/);
  });

  it('mateIn1 rejects a position with a mating move that is not accepted', () => {
    // Both rooks can mate on the back rank.
    const problems = problemsWith('fixture-mate', {
      fen: '6k1/5ppp/8/8/8/8/5PPP/RR4K1 w - - 0 1',
      acceptedMoves: ['a1a8'],
    });
    expect(messages(problems).join()).toMatch(/mating move.*not accepted/);
  });

  it('mateIn1 does not count stalemate as mate', () => {
    const problems = problemsWith('fixture-stalemate', { goal: 'mateIn1' });
    expect(messages(problems).join()).toMatch(/g1g6.*not mate/);
  });

  it('stalemateOrMate accepts a checkmate', () => {
    expect(
      problemsWith('fixture-mate', { goal: 'stalemateOrMate', acceptedMoves: ['a1a8'] }),
    ).toEqual([]);
  });

  it('stalemateOrMate rejects a move that leaves the game going', () => {
    const problems = problemsWith('fixture-stalemate', { acceptedMoves: ['g1g2'] });
    expect(messages(problems).join()).toMatch(/g1g2.*neither mate nor stalemate/);
  });
});

describe('validateStages: the promotion piece counts', () => {
  const mating = { fen: 'k7/2P5/1K6/8/8/8/8/8 w - - 0 1', goal: 'mateIn1' } as const;
  const checking = { fen: '4k3/P7/8/8/8/8/8/4K3 w - - 0 1', goal: 'giveCheck' } as const;
  const capturing = { fen: '1n5k/P7/8/8/8/8/8/K7 w - - 0 1', goal: 'captureFree' } as const;

  it('mateIn1 accepts both promotions that mate', () => {
    expect(problemsWith('fixture-mate', { ...mating, acceptedMoves: ['c7c8q', 'c7c8r'] })).toEqual(
      [],
    );
  });

  it('mateIn1 rejects a promotion that does not mate on the square where another one does', () => {
    const problems = problemsWith('fixture-mate', {
      ...mating,
      acceptedMoves: ['c7c8q', 'c7c8r', 'c7c8n'],
    });
    expect(messages(problems).join()).toMatch(/c7c8n.*not mate/);
  });

  it('mateIn1 rejects a mating promotion that is not accepted', () => {
    const problems = problemsWith('fixture-mate', { ...mating, acceptedMoves: ['c7c8q'] });
    expect(messages(problems).join()).toMatch(/c7c8r.*mating move.*not accepted/);
  });

  it('giveCheck rejects a promotion that does not give check', () => {
    const problems = problemsWith('fixture-find', {
      ...checking,
      acceptedMoves: ['a7a8q', 'a7a8r', 'a7a8n'],
    });
    expect(messages(problems).join()).toMatch(/a7a8n.*does not give check/);
  });

  it('giveCheck rejects a checking promotion that is not accepted', () => {
    const problems = problemsWith('fixture-find', { ...checking, acceptedMoves: ['a7a8q'] });
    expect(messages(problems).join()).toMatch(/a7a8r.*gives check.*not accepted/);
  });

  it('captureFree rejects a promoting capture that is not accepted', () => {
    const problems = problemsWith('fixture-capture', {
      ...capturing,
      acceptedMoves: ['a7b8q', 'a7b8r', 'a7b8b'],
    });
    expect(messages(problems).join()).toMatch(/a7b8n.*free capture.*not accepted/);
  });

  it('captureFree accepts every promotion of the free capture', () => {
    expect(
      problemsWith('fixture-capture', {
        ...capturing,
        acceptedMoves: ['a7b8q', 'a7b8r', 'a7b8b', 'a7b8n'],
      }),
    ).toEqual([]);
  });
});

describe('validateStages: texts and ids', () => {
  it('rejects a prompt key missing from the Swedish file', () => {
    const problems = validateStages([stageOf(fixtureLesson)], {
      sv: { fixture: { ...fixtureTranslations.sv.fixture, mate: undefined as never } },
      en: fixtureTranslations.en,
    });
    expect(problems).toContainEqual({
      where: 'fixture-mate',
      message: expect.stringMatching(/fixture\.mate.*sv/),
    });
  });

  it('rejects a prompt key missing from the English file', () => {
    const problems = problemsWith('fixture-find', { promptKey: 'fixture.nope' });
    expect(messages(problems).join()).toMatch(/fixture\.nope.*sv.*en|fixture\.nope.*missing/);
  });

  it('rejects a key that points at a group of texts instead of a text', () => {
    expect(messages(problemsWith('fixture-find', { promptKey: 'fixture' })).join()).toMatch(
      /fixture/,
    );
  });

  it('checks the lesson and stage titles too', () => {
    const lesson = { ...fixtureLesson, titleKey: 'fixture.lessonTitle' };
    const stage = { ...stageOf(lesson), titleKey: 'fixture.stageTitle' };
    const found = messages(validateStages([stage], translations)).join();
    expect(found).toMatch(/fixture\.lessonTitle/);
    expect(found).toMatch(/fixture\.stageTitle/);
  });

  it('rejects two exercises with the same id, also in different lessons', () => {
    const other: Lesson = { ...fixtureLesson, id: 'other-lesson' };
    const problems = validateStages([stageOf(fixtureLesson, other)], translations);
    expect(messages(problems).join()).toMatch(/duplicate exercise id fixture-find/);
  });

  it('rejects two lessons with the same id', () => {
    const twin: Lesson = { ...fixtureLesson, exercises: [] };
    const problems = validateStages([stageOf(fixtureLesson, twin)], translations);
    expect(messages(problems).join()).toMatch(/duplicate lesson id fixture-lesson/);
  });

  it('rejects two stages with the same id', () => {
    const problems = validateStages(
      [stageOf(fixtureLesson), stageOf({ ...fixtureLesson, id: 'second', exercises: [] })],
      translations,
    );
    expect(messages(problems).join()).toMatch(/duplicate stage id fixture-stage/);
  });
});

// Stage 4 goals (T32): parryThreat, defendMate, mateIn2. Kept in one block, apart from the rest.
describe('validateStages: the goals of Stage 4', () => {
  const stage4Translations = {
    sv: { ...translations.sv, ...fixtureStage4Translations.sv },
    en: { ...translations.en, ...fixtureStage4Translations.en },
  };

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
    return validateStages([stageOf(lesson)], stage4Translations);
  }

  it('knows the three goals', () => {
    expect(GOALS).toEqual(expect.arrayContaining(['parryThreat', 'defendMate', 'mateIn2']));
  });

  it('has a fixture lesson with one exercise for each, and it is valid', () => {
    const goals = fixtureStage4Lesson.exercises.map((candidate) => candidate.goal);
    expect(goals.sort()).toEqual(['defendMate', 'mateIn2', 'parryThreat']);
    expect(validateStages([stageOf(fixtureStage4Lesson)], stage4Translations)).toEqual([]);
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
