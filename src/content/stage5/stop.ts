import type { Lesson } from '../types';

/**
 * Lesson 6: stop the enemy passed pawn (`stopPawn`) with a bishop or a knight: it takes the pawn or
 * guards the square where the pawn would become a queen. The pawn is one step from the last rank,
 * the piece gives no check on the way, and the accepted set is every move after which the enemy
 * cannot force a promotion, listed by script.
 */
export const stopLessons: Lesson[] = [
  {
    id: 'stage5-06',
    titleKey: 'lessons.stage5.l06.title',
    exercises: [
      // The bishop on f4 takes the pawn on d2 (nothing else stops it in time).
      {
        id: 'stage5-06-1',
        fen: 'K7/8/8/7k/5B2/8/3p4/8 w - - 0 1',
        goal: 'stopPawn',
        acceptedMoves: ['f4d2'],
        promptKey: 'lessons.stage5.l06.p1',
        highlights: ['d2'],
      },
      // Black to move: Bc7 guards d8, where the pawn on d7 would become a queen.
      {
        id: 'stage5-06-2',
        fen: '1b6/3P4/8/8/7K/8/8/k7 b - - 0 1',
        goal: 'stopPawn',
        acceptedMoves: ['b8c7'],
        promptKey: 'lessons.stage5.l06.p2',
        highlights: ['d7'],
      },
      // Nc3 guards d1.
      {
        id: 'stage5-06-3',
        fen: 'K7/8/8/7k/8/8/N2p4/8 w - - 0 1',
        goal: 'stopPawn',
        acceptedMoves: ['a2c3'],
        promptKey: 'lessons.stage5.l06.p3',
        highlights: ['d2'],
      },
      // Black to move: Nb7 or Nf7 guards d8.
      {
        id: 'stage5-06-4',
        fen: '8/3P4/3n4/8/7K/8/8/k7 b - - 0 1',
        goal: 'stopPawn',
        acceptedMoves: ['d6b7', 'd6f7'],
        promptKey: 'lessons.stage5.l06.p4',
        highlights: ['d7'],
      },
      // Take the pawn (Nxd2) or guard d1 (Nb2, Ne3).
      {
        id: 'stage5-06-5',
        fen: 'K7/8/8/7k/2N5/8/3p4/8 w - - 0 1',
        goal: 'stopPawn',
        acceptedMoves: ['c4b2', 'c4d2', 'c4e3'],
        promptKey: 'lessons.stage5.l06.p5',
        highlights: ['d2'],
      },
    ],
  },
];
