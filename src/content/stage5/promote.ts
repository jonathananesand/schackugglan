import type { Lesson } from '../types';

/**
 * Lesson 5: the pawn reaches the last rank and becomes a queen. Only the queen is taught (the
 * prompt of the first exercise says why: it is the strongest), so a rook, bishop or knight is never
 * accepted. Every position has a pawn that can promote now, and the accepted set is every queen
 * promotion that stays (the new queen cannot be taken at once), captures included. In two
 * exercises one square is guarded, so only the capture is accepted ("look first").
 */
export const promoteLessons: Lesson[] = [
  {
    id: 'stage5-05',
    titleKey: 'lessons.stage5.l05.title',
    exercises: [
      {
        id: 'stage5-05-1',
        fen: '8/4P3/8/8/8/8/k7/7K w - - 0 1',
        goal: 'promote',
        acceptedMoves: ['e7e8q'],
        promptKey: 'lessons.stage5.l05.p1',
        highlights: ['e7'],
      },
      // Black to move: the pawn on d2 goes to d1.
      {
        id: 'stage5-05-2',
        fen: 'K7/8/8/8/8/8/3p4/7k b - - 0 1',
        goal: 'promote',
        acceptedMoves: ['d2d1q'],
        promptKey: 'lessons.stage5.l05.p2',
        highlights: ['d2'],
      },
      // The rook on b8 guards a8, so a8 is not safe. The pawn takes the rook instead.
      {
        id: 'stage5-05-3',
        fen: '1r5k/P7/8/8/8/8/8/K7 w - - 0 1',
        goal: 'promote',
        acceptedMoves: ['a7b8q'],
        promptKey: 'lessons.stage5.l05.p3',
        highlights: ['a7'],
      },
      // Three safe ways: step to d8 or take the bishop on c8 or the knight on e8.
      {
        id: 'stage5-05-4',
        fen: '2b1n3/3P4/8/8/8/8/8/K6k w - - 0 1',
        goal: 'promote',
        acceptedMoves: ['d7c8q', 'd7d8q', 'd7e8q'],
        promptKey: 'lessons.stage5.l05.p4',
        highlights: ['d7'],
      },
      // Black to move: the rook on a1 guards b1, so the pawn on b2 takes the rook.
      {
        id: 'stage5-05-5',
        fen: '7K/8/8/8/8/7k/1p6/R7 b - - 0 1',
        goal: 'promote',
        acceptedMoves: ['b2a1q'],
        promptKey: 'lessons.stage5.l05.p5',
        highlights: ['b2'],
      },
    ],
  },
];
