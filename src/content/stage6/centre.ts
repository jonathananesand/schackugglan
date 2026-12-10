import type { Lesson } from '../types';

/**
 * Lesson 1: take the centre. The centre is d4, e4, d5 and e5, and the answer is a pawn that moves
 * there. Every accepted set was listed from the position by script: every pawn move to a centre
 * square that cannot be taken for free, and nothing else.
 */
export const centreLessons: Lesson[] = [
  {
    id: 'stage6-01',
    titleKey: 'lessons.stage6.l01.title',
    exercises: [
      // The first move of the game. Both centre pawns are fine.
      {
        id: 'stage6-01-1',
        fen: 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1',
        goal: 'findMove',
        acceptedMoves: ['d2d4', 'e2e4'],
        promptKey: 'lessons.stage6.l01.p1',
        highlights: ['d4', 'e4', 'd5', 'e5'],
      },
      // Black to move, after 1.e4. Both centre pawns are fine.
      {
        id: 'stage6-01-2',
        fen: 'rnbqkbnr/pppppppp/8/8/4P3/8/PPPP1PPP/RNBQKBNR b KQkq - 0 1',
        goal: 'findMove',
        acceptedMoves: ['d7d5', 'e7e5'],
        promptKey: 'lessons.stage6.l01.p2',
      },
      // The pawn on e4 is stuck behind e5. Only the d-pawn can join it in the centre.
      {
        id: 'stage6-01-3',
        fen: 'r1bqkbnr/pppp1ppp/2n5/4p3/4P3/5N2/PPPP1PPP/RNBQKB1R w KQkq - 2 3',
        goal: 'findMove',
        acceptedMoves: ['d2d4'],
        promptKey: 'lessons.stage6.l01.p3',
      },
      // Black to move, after 1.Nc3. Both centre pawns are fine.
      {
        id: 'stage6-01-4',
        fen: 'rnbqkbnr/pppppppp/8/8/8/2N5/PPPPPPPP/R1BQKBNR b KQkq - 1 1',
        goal: 'findMove',
        acceptedMoves: ['d7d5', 'e7e5'],
        promptKey: 'lessons.stage6.l01.p4',
      },
      // The knight on f6 attacks e4, so only the d-pawn can go to the centre safely.
      {
        id: 'stage6-01-5',
        fen: 'rnbqkb1r/pppppppp/5n2/8/8/5N2/PPPPPPPP/RNBQKB1R w KQkq - 2 2',
        goal: 'findMove',
        acceptedMoves: ['d2d4'],
        promptKey: 'lessons.stage6.l01.p5',
      },
    ],
  },
];
