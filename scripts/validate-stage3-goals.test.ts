// Validator tests for the Stage 3 goals (T31): captureBest, fork, pinOrSkewer.
import { describe, expect, it } from 'vitest';
import {
  fixtureMaterialLesson,
  fixtureMaterialTranslations,
  fixtureTranslations,
} from '../src/content/fixtures';
import { GOALS, type Exercise, type Lesson, type Stage } from '../src/content/types';
import { validateStages } from './validate-lessons';

const translations = {
  sv: { ...fixtureTranslations.sv, ...fixtureMaterialTranslations.sv },
  en: { ...fixtureTranslations.en, ...fixtureMaterialTranslations.en },
};

function exercise(id: string): Exercise {
  const found = fixtureMaterialLesson.exercises.find((candidate) => candidate.id === id);
  if (!found) throw new Error(`No fixture exercise ${id}`);
  return found;
}

/** The messages found for the fixture exercise `id` with `changes` applied. */
function messagesWith(id: string, changes: Partial<Exercise>): string {
  const lesson: Lesson = {
    ...fixtureMaterialLesson,
    exercises: [{ ...exercise(id), ...changes }],
  };
  const stage: Stage = { id: 'fixture-stage', titleKey: 'fixture.title', lessons: [lesson] };
  return validateStages([stage], translations)
    .map((problem) => problem.message)
    .join('\n');
}

describe('Stage 3 goals: fixtures', () => {
  it('accepts the fixture lesson', () => {
    const stage: Stage = {
      id: 'fixture-stage',
      titleKey: 'fixture.title',
      lessons: [fixtureMaterialLesson],
    };
    expect(validateStages([stage], translations)).toEqual([]);
  });

  it('has an exercise for every Stage 3 goal', () => {
    const goals = fixtureMaterialLesson.exercises.map((candidate) => candidate.goal);
    expect(goals.sort()).toEqual(['captureBest', 'fork', 'pinOrSkewer']);
    for (const goal of goals) expect(GOALS).toContain(goal);
  });
});

describe('captureBest', () => {
  it('rejects a capture that wins less than the best one', () => {
    // Rxg5 wins a pawn but the queen on a5 takes the rook back (1 - 5 = -4), Rxa5 wins the queen.
    expect(messagesWith('fixture-capture-best', { acceptedMoves: ['d5g5'] })).toMatch(
      /d5g5.*not the best capture.*nets -4.*nets 9/,
    );
  });

  it('rejects a missing accepted move: the best capture is not listed', () => {
    expect(messagesWith('fixture-capture-best', { acceptedMoves: ['d5g5'] })).toMatch(
      /d5a5.*best capture.*not accepted/,
    );
  });

  it('rejects an accepted move that is not a capture', () => {
    expect(messagesWith('fixture-capture-best', { acceptedMoves: ['d5a5', 'd5d6'] })).toMatch(
      /d5d6 is not a capture/,
    );
  });

  it('rejects a capture that loses material, the rook for a defended knight', () => {
    expect(
      messagesWith('fixture-capture-best', {
        fen: '4k3/8/4p3/3n4/8/8/8/3R3K w - - 0 1',
        acceptedMoves: ['d1d5'],
      }),
    ).toMatch(/no capture wins material/);
  });

  it('rejects a position where the only capture is an equal trade', () => {
    expect(
      messagesWith('fixture-capture-best', {
        fen: '4k3/8/4p3/3n4/8/2N5/8/7K w - - 0 1',
        acceptedMoves: ['c3d5'],
      }),
    ).toMatch(/no capture wins material/);
  });

  it('accepts a tie only when every tied capture is listed', () => {
    const fen = '4k3/8/8/n2R2n1/8/8/8/7K w - - 0 1';
    expect(messagesWith('fixture-capture-best', { fen, acceptedMoves: ['d5a5', 'd5g5'] })).toBe('');
    expect(messagesWith('fixture-capture-best', { fen, acceptedMoves: ['d5a5'] })).toMatch(
      /d5g5.*not accepted/,
    );
  });

  it('counts the recapture: a defended queen taken by a rook still wins the most', () => {
    // Rxa5 Pxa5 wins 9 - 5 = 4, the pawn on g5 only 1.
    expect(
      messagesWith('fixture-capture-best', {
        fen: '4k3/8/p7/q2R2p1/8/8/8/7K w - - 0 1',
        acceptedMoves: ['d5a5'],
      }),
    ).toBe('');
  });
});

describe('fork', () => {
  it('rejects a fork that loses the forking piece', () => {
    // The pawn on e7 takes the knight on d6.
    expect(
      messagesWith('fixture-fork', {
        fen: '4k3/1r2p3/8/8/4N3/8/8/7K w - - 0 1',
        acceptedMoves: ['e4d6'],
      }),
    ).toMatch(/e4d6.*loses the forking piece/);
  });

  it('rejects a move that attacks only one piece', () => {
    expect(messagesWith('fixture-fork', { acceptedMoves: ['e4d6', 'e4f6'] })).toMatch(
      /e4f6 is not a fork.*1 piece/,
    );
  });

  it('rejects a move that attacks nothing worth winning', () => {
    expect(messagesWith('fixture-fork', { acceptedMoves: ['e4g3'] })).toMatch(
      /e4g3 is not a fork.*0 pieces/,
    );
  });

  it('rejects a missing accepted move: another fork is not listed', () => {
    // Both knights fork, the rook and the king from b5 and from e4 alike.
    const fen = '4k3/1r6/8/1N6/4N3/8/8/7K w - - 0 1';
    expect(messagesWith('fixture-fork', { fen, acceptedMoves: ['e4d6'] })).toMatch(
      /b5d6.*fork.*not accepted/,
    );
  });

  it('accepts every fork when all are listed', () => {
    const fen = '4k3/1r6/8/1N6/4N3/8/8/7K w - - 0 1';
    expect(messagesWith('fixture-fork', { fen, acceptedMoves: ['b5d6', 'e4d6'] })).toBe('');
  });

  it('accepts a fork by Black', () => {
    expect(
      messagesWith('fixture-fork', {
        fen: '7k/8/8/4n3/8/8/1R6/4K3 b - - 0 1',
        acceptedMoves: ['e5d3'],
      }),
    ).toBe('');
  });
});

describe('pinOrSkewer', () => {
  it('rejects a move that does not line anything up', () => {
    expect(messagesWith('fixture-pin-skewer', { acceptedMoves: ['f1b5', 'f1e2'] })).toMatch(
      /f1e2 does not pin or skewer/,
    );
  });

  it('rejects a pin where the pinning piece is taken for free', () => {
    // The pawn on a6 takes the bishop on b5.
    expect(
      messagesWith('fixture-pin-skewer', {
        fen: '4k3/8/p1n5/8/8/8/8/4KB2 w - - 0 1',
        acceptedMoves: ['f1b5'],
      }),
    ).toMatch(/f1b5.*loses the piece/);
  });

  it('rejects a missing accepted move: another pin is not listed', () => {
    // The bishop pins the knight from b5, and the queen does from a4.
    const fen = '4k3/8/2n5/8/8/8/8/3QKB2 w - - 0 1';
    expect(messagesWith('fixture-pin-skewer', { fen, acceptedMoves: ['f1b5'] })).toMatch(
      /d1a4.*pins or skewers.*not accepted/,
    );
    expect(messagesWith('fixture-pin-skewer', { fen, acceptedMoves: ['f1b5', 'd1a4'] })).toBe('');
  });

  it('accepts a skewer of the king and the rook behind it', () => {
    expect(
      messagesWith('fixture-pin-skewer', {
        fen: '8/8/8/8/1r1k4/8/8/4K2R w - - 0 1',
        acceptedMoves: ['h1h4'],
      }),
    ).toBe('');
  });
});
