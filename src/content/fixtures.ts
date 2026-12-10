import type { Lesson, Stage } from './types';

/**
 * A tiny valid lesson, one exercise per goal type. Test data only, not real content: the texts
 * below are not shown to children.
 */
export const fixtureLesson: Lesson = {
  id: 'fixture-lesson',
  titleKey: 'fixture.title',
  exercises: [
    {
      id: 'fixture-find',
      fen: 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1',
      goal: 'findMove',
      acceptedMoves: ['e2e4', 'd2d4'],
      promptKey: 'fixture.find',
    },
    {
      // The bishop on b2 takes the knight on d4, which nothing defends.
      id: 'fixture-capture',
      fen: '4k3/8/8/8/3n4/8/1B6/4K3 w - - 0 1',
      goal: 'captureFree',
      acceptedMoves: ['b2d4'],
      promptKey: 'fixture.capture',
      highlights: ['d4'],
    },
    {
      // The same knight, now to move, and in danger.
      id: 'fixture-escape',
      fen: '4k3/8/8/8/3n4/8/1B6/4K3 b - - 0 1',
      goal: 'escapeAttack',
      acceptedMoves: ['d4b5', 'd4b3'],
      promptKey: 'fixture.escape',
      highlights: ['d4'],
    },
    {
      id: 'fixture-mate',
      fen: '6k1/5ppp/8/8/8/8/5PPP/R5K1 w - - 0 1',
      goal: 'mateIn1',
      acceptedMoves: ['a1a8'],
      promptKey: 'fixture.mate',
    },
    {
      // Qg6 leaves the black king with no move and no check: stalemate.
      id: 'fixture-stalemate',
      fen: '7k/5K2/8/8/8/8/8/6Q1 w - - 0 1',
      goal: 'stalemateOrMate',
      acceptedMoves: ['g1g6'],
      promptKey: 'fixture.stalemate',
    },
  ],
};

/** The fixture lesson as the only stage of a path, for the dev server and the browser tests. */
export const fixtureStage: Stage = {
  id: 'fixture-stage',
  titleKey: 'fixture.stage',
  lessons: [fixtureLesson],
};

/** Swedish and English texts for every key the fixture uses. */
export const fixtureTranslations = {
  sv: {
    fixture: {
      stage: 'Teststeg',
      title: 'Testlektion',
      find: 'Flytta en bonde.',
      capture: 'Ta pjäsen.',
      escape: 'Rädda springaren.',
      mate: 'Gör matt.',
      stalemate: 'Gör patt.',
    },
  },
  en: {
    fixture: {
      stage: 'Test stage',
      title: 'Test lesson',
      find: 'Move a pawn.',
      capture: 'Take the piece.',
      escape: 'Save the knight.',
      mate: 'Give mate.',
      stalemate: 'Give stalemate.',
    },
  },
};
