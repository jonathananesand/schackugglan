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

/**
 * Stage 3 goals (T31), one exercise per goal. A lesson of its own, so the fixture lesson above
 * keeps its five exercises for the runner and browser tests. Test data only.
 */
export const fixtureMaterialLesson: Lesson = {
  id: 'fixture-material-lesson',
  titleKey: 'fixtureMaterial.title',
  exercises: [
    {
      // The rook takes the queen (9) or the pawn on g5, which the queen defends (1 - 5): the queen
      // wins more.
      id: 'fixture-capture-best',
      fen: '4k3/8/8/q2R2p1/8/8/8/7K w - - 0 1',
      goal: 'captureBest',
      acceptedMoves: ['d5a5'],
      promptKey: 'fixtureMaterial.captureBest',
      highlights: ['a5', 'g5'],
    },
    {
      // Nd6 attacks the king and the rook on b7, and nothing can take the knight.
      id: 'fixture-fork',
      fen: '4k3/1r6/8/8/4N3/8/8/7K w - - 0 1',
      goal: 'fork',
      acceptedMoves: ['e4d6'],
      promptKey: 'fixtureMaterial.fork',
    },
    {
      // Bb5 pins the knight on c6 to the king on e8.
      id: 'fixture-pin-skewer',
      fen: '4k3/8/2n5/8/8/8/8/4KB2 w - - 0 1',
      goal: 'pinOrSkewer',
      acceptedMoves: ['f1b5'],
      promptKey: 'fixtureMaterial.pinOrSkewer',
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

/** Swedish and English texts for every key `fixtureMaterialLesson` uses. */
export const fixtureMaterialTranslations = {
  sv: {
    fixtureMaterial: {
      title: 'Testlektion: vinn material',
      captureBest: 'Vilken pjäs är värd mest? Ta den.',
      fork: 'Flytta så att du hotar två pjäser.',
      pinOrSkewer: 'Lägg löparen så att springaren inte kan röra sig.',
    },
  },
  en: {
    fixtureMaterial: {
      title: 'Test lesson: win material',
      captureBest: 'Which piece is worth the most? Take it.',
      fork: 'Move so that you attack two pieces.',
      pinOrSkewer: 'Place the bishop so the knight cannot move.',
    },
  },
};
