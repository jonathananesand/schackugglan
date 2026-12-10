import type { Lesson } from './types';

/**
 * A tiny valid lesson with one exercise for each goal of Stage 5 (and a pawn race for `promote`).
 * Test data only, not real content, and not on the fixture path of the dev server: it is separate
 * from `fixtureLesson`, whose five exercises the browser tests play through.
 */
export const fixtureStage5Lesson: Lesson = {
  id: 'fixture-stage5-lesson',
  titleKey: 'fixtureStage5.title',
  exercises: [
    {
      // The pawn on e7 steps to e8. The rook, bishop and knight are legal too and not accepted.
      id: 'fixture-promote',
      fen: '8/4P3/8/8/8/8/8/k6K w - - 0 1',
      goal: 'promote',
      acceptedMoves: ['e7e8q'],
      promptKey: 'fixtureStage5.promote',
      highlights: ['e7'],
    },
    {
      // A race: b7, g2, b8=Q+ gives check along the rank, so Black cannot answer with g1.
      id: 'fixture-race',
      fen: '7k/8/1P6/8/8/6p1/8/K7 w - - 0 1',
      goal: 'promote',
      acceptedMoves: ['b6b7'],
      promptKey: 'fixtureStage5.race',
    },
    {
      // The pawn on e3 needs two moves. The king reaches d2 in time from c1, c2 or c3, not from b1.
      id: 'fixture-stop-pawn',
      fen: '7k/8/8/8/8/4p3/1K6/8 w - - 0 1',
      goal: 'stopPawn',
      acceptedMoves: ['b2c1', 'b2c2', 'b2c3'],
      promptKey: 'fixtureStage5.stopPawn',
      highlights: ['e3'],
    },
  ],
};

/** Swedish and English texts for every key `fixtureStage5Lesson` uses. */
export const fixtureStage5Translations = {
  sv: {
    fixtureStage5: {
      title: 'Teststeg 5',
      promote: 'Gör en dam av bonden.',
      race: 'Vem får en dam först?',
      stopPawn: 'Stoppa bonden.',
    },
  },
  en: {
    fixtureStage5: {
      title: 'Test stage 5',
      promote: 'Turn the pawn into a queen.',
      race: 'Who gets a queen first?',
      stopPawn: 'Stop the pawn.',
    },
  },
};
