import type { Lesson } from '../types';

/**
 * Lessons 4 and 5: the opponent threatens a mate in one. First by giving the king air, then also
 * with a piece. In every position the accepted set is the same as the moves that leave nothing to
 * fear (no mate, nothing hanging, no check to give): `stage4.test.ts` checks that too.
 */
export const defendMateLessons: Lesson[] = [
  {
    // Give the king air
    id: 'stage4-04',
    titleKey: 'lessons.stage4.l04.title',
    exercises: [
      // The rook on e8 threatens Re1#. A pawn step, or Kf1, stops it.
      {
        id: 'stage4-04-1',
        fen: '4r1k1/8/8/8/8/8/5PPP/6K1 w - - 0 1',
        goal: 'defendMate',
        acceptedMoves: ['f2f3', 'f2f4', 'g1f1', 'g2g3', 'g2g4', 'h2h3', 'h2h4'],
        promptKey: 'lessons.stage4.l04.p1',
        highlights: ['e1'],
      },
      // Black to move: the rook on a1 threatens Ra8#.
      {
        id: 'stage4-04-2',
        fen: '7k/6pp/8/8/8/8/8/R5K1 b - - 0 1',
        goal: 'defendMate',
        acceptedMoves: ['g7g5', 'g7g6', 'h7h5', 'h7h6', 'h8g8'],
        promptKey: 'lessons.stage4.l04.p2',
        highlights: ['a8'],
      },
      // The rook on a8 threatens Ra1#.
      {
        id: 'stage4-04-3',
        fen: 'r5k1/8/8/8/8/8/6PP/7K w - - 0 1',
        goal: 'defendMate',
        acceptedMoves: ['g2g3', 'g2g4', 'h1g1', 'h2h3', 'h2h4'],
        promptKey: 'lessons.stage4.l04.p3',
      },
      // The queen on e8 threatens Qe1#. Moving the f-pawn does not help (the queen on e1 would
      // cover f2), so only Kf1 and the g and h pawns are left.
      {
        id: 'stage4-04-4',
        fen: '4q1k1/8/8/8/8/8/5PPP/6K1 w - - 0 1',
        goal: 'defendMate',
        acceptedMoves: ['g1f1', 'g2g3', 'g2g4', 'h2h3', 'h2h4'],
        promptKey: 'lessons.stage4.l04.p4',
      },
      // Black to move: the queen on e1 threatens Qe8#.
      {
        id: 'stage4-04-5',
        fen: '6k1/5ppp/8/8/8/8/8/4Q1K1 b - - 0 1',
        goal: 'defendMate',
        acceptedMoves: ['g7g5', 'g7g6', 'g8f8', 'h7h5', 'h7h6'],
        promptKey: 'lessons.stage4.l04.p5',
      },
    ],
  },
  {
    // Air, or a piece
    id: 'stage4-05',
    titleKey: 'lessons.stage4.l05.title',
    exercises: [
      // The queen on b5 threatens Qb1#. A pawn step gives the king air, or the knight goes to f3
      // and can block on e1.
      {
        id: 'stage4-05-1',
        fen: 'k7/8/8/1q6/7N/8/5PPP/6K1 w - - 0 1',
        goal: 'defendMate',
        acceptedMoves: ['f2f3', 'f2f4', 'g2g3', 'g2g4', 'h2h3', 'h4f3'],
        promptKey: 'lessons.stage4.l05.p1',
      },
      // Black to move: Qc8# is threatened, the knight takes the queen on c6.
      {
        id: 'stage4-05-2',
        fen: '6k1/n4ppp/2Q5/8/8/8/8/1K6 b - - 0 1',
        goal: 'defendMate',
        acceptedMoves: ['a7c6', 'g7g5', 'g7g6', 'g8f8', 'h7h5', 'h7h6'],
        promptKey: 'lessons.stage4.l05.p2',
      },
      // The rook on b6 threatens Rb1#. The bishop can step to f4 and cover c1.
      {
        id: 'stage4-05-3',
        fen: '4k3/8/1r6/8/8/6B1/5PPP/6K1 w - - 0 1',
        goal: 'defendMate',
        acceptedMoves: ['f2f3', 'f2f4', 'g1f1', 'g3f4', 'h2h3', 'h2h4'],
        promptKey: 'lessons.stage4.l05.p3',
      },
      // Black to move: the queen on c3 threatens Qc8#. The knight can block on g6.
      {
        id: 'stage4-05-4',
        fen: '6k1/5ppp/8/8/7n/2Q5/8/2K5 b - - 0 1',
        goal: 'defendMate',
        acceptedMoves: ['f7f5', 'f7f6', 'g7g5', 'g7g6', 'g8f8', 'h4g6', 'h7h5', 'h7h6'],
        promptKey: 'lessons.stage4.l05.p4',
      },
      // The rook on e2 threatens Re1#. Air with a pawn or Kc1, or the bishop to g4, where it can
      // block on d1 and attacks the rook.
      {
        id: 'stage4-05-5',
        fen: '3k4/8/8/8/8/7B/PPP1r3/1K6 w - - 0 1',
        goal: 'defendMate',
        acceptedMoves: ['a2a3', 'a2a4', 'b1c1', 'b2b3', 'b2b4', 'c2c3', 'c2c4', 'h3g4'],
        promptKey: 'lessons.stage4.l05.p5',
      },
    ],
  },
];
