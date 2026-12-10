import type { Lesson } from '../types';

/**
 * Lesson 6: stop the threat, whichever it is. Two pieces attacked at once (one move saves both),
 * or a mate in one that has to be stopped. Every accepted set was listed from the position by
 * script, and a free capture that does not stop the threat is not accepted.
 */
export const parryLessons: Lesson[] = [
  {
    id: 'stage4-06',
    titleKey: 'lessons.stage4.l06.title',
    exercises: [
      // Black to move: the king on g2 attacks the knight on g1 and the pawn on g3. Ne2 moves the
      // knight and protects the pawn.
      {
        id: 'stage4-06-1',
        fen: '1k6/8/8/3P4/8/6p1/6K1/6n1 b - - 0 1',
        goal: 'parryThreat',
        acceptedMoves: ['g1e2'],
        promptKey: 'lessons.stage4.l06.p1',
      },
      // The rook on a3 threatens Ra1#.
      {
        id: 'stage4-06-2',
        fen: '2k5/8/8/6N1/8/r7/6PP/7K w - - 0 1',
        goal: 'parryThreat',
        acceptedMoves: ['g2g3', 'g2g4', 'g5f3', 'g5h3', 'h1g1', 'h2h3', 'h2h4'],
        promptKey: 'lessons.stage4.l06.p2',
      },
      // Black to move: the bishop on b4 attacks the pawn on a3 and the king on d1 attacks the
      // rook on c2. Ra2 moves the rook and protects the pawn.
      {
        id: 'stage4-06-3',
        fen: '6k1/8/8/8/1B6/p7/2r5/3K4 b - - 0 1',
        goal: 'parryThreat',
        acceptedMoves: ['c2a2'],
        promptKey: 'lessons.stage4.l06.p3',
      },
      // The queen on a8 threatens Qa1#.
      {
        id: 'stage4-06-4',
        fen: 'q2k4/8/8/8/8/7B/5PPP/6K1 w - - 0 1',
        goal: 'parryThreat',
        acceptedMoves: ['f2f3', 'f2f4', 'g1f1', 'g2g3', 'g2g4', 'h3f5', 'h3g4'],
        promptKey: 'lessons.stage4.l06.p4',
      },
      // Black to move: the queen on d4 threatens Qd8#.
      {
        id: 'stage4-06-5',
        fen: '6k1/5ppp/8/7n/3Q4/8/8/1K6 b - - 0 1',
        goal: 'parryThreat',
        acceptedMoves: ['f7f5', 'f7f6', 'g7g5', 'g7g6', 'h5f6', 'h7h6'],
        promptKey: 'lessons.stage4.l06.p5',
      },
    ],
  },
];
