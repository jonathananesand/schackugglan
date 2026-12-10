import type { Lesson } from './types';

/**
 * A tiny valid lesson with one exercise for each goal of Stage 4. Test data only, not real
 * content, and not on the fixture path of the dev server: it is separate from `fixtureLesson`,
 * whose five exercises the browser tests play through.
 */
export const fixtureStage4Lesson: Lesson = {
  id: 'fixture-stage4-lesson',
  titleKey: 'fixtureStage4.title',
  exercises: [
    {
      // The bishop on b2 threatens the knight on d4, which nothing defends. Every knight move
      // to a square nothing attacks saves it; e2 is next to the white king.
      id: 'fixture-parry',
      fen: '4k3/8/8/8/3n4/8/1B6/4K3 b - - 0 1',
      goal: 'parryThreat',
      acceptedMoves: ['d4b3', 'd4b5', 'd4c2', 'd4c6', 'd4e6', 'd4f3', 'd4f5'],
      promptKey: 'fixtureStage4.parry',
      highlights: ['d4'],
    },
    {
      // White threatens Ra8 mate. A pawn step gives the king air, and so does Kf8.
      id: 'fixture-defend-mate',
      fen: '6k1/5ppp/8/8/8/8/5PPP/R5K1 b - - 0 1',
      goal: 'defendMate',
      acceptedMoves: ['f7f5', 'f7f6', 'g7g5', 'g7g6', 'g8f8', 'h7h5', 'h7h6'],
      promptKey: 'fixtureStage4.defendMate',
    },
    {
      // Ra7 or Rb7 shuts the king on the back rank, the other rook mates on the next move.
      id: 'fixture-mate-in-2',
      fen: '7k/8/8/8/8/8/1R6/R5K1 w - - 0 1',
      goal: 'mateIn2',
      acceptedMoves: ['a1a7', 'b2b7'],
      promptKey: 'fixtureStage4.mateInTwo',
    },
  ],
};

/** Swedish and English texts for every key `fixtureStage4Lesson` uses. */
export const fixtureStage4Translations = {
  sv: {
    fixtureStage4: {
      title: 'Teststeg 4',
      parry: 'Rädda springaren.',
      defendMate: 'Stoppa mattan.',
      mateInTwo: 'Gör matt i två drag.',
    },
  },
  en: {
    fixtureStage4: {
      title: 'Test stage 4',
      parry: 'Save the knight.',
      defendMate: 'Stop the mate.',
      mateInTwo: 'Mate in two moves.',
    },
  },
};
