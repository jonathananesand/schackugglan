import type { Lesson } from '../types';

/**
 * Lesson 8: the king and the pawn against the king. The first three exercises are `stopPawn` (the
 * enemy king is far away, ours takes the pawn or gets there in time), the last two are `promote`
 * races where the king helps its own pawn. Key squares and the opposition are left out: no goal
 * can check them exactly (a race has to be decided within four moves).
 */
export const kingLessons: Lesson[] = [
  {
    id: 'stage5-08',
    titleKey: 'lessons.stage5.l08.title',
    exercises: [
      // The king takes the pawn on e2 or steps to d2 (next to e1 and e2).
      {
        id: 'stage5-08-1',
        fen: '7k/8/8/8/8/3K4/4p3/8 w - - 0 1',
        goal: 'stopPawn',
        acceptedMoves: ['d3d2', 'd3e2'],
        promptKey: 'lessons.stage5.l08.p1',
        highlights: ['e2'],
      },
      // Black to move: Kf7 attacks the pawn on e7 and the square e8.
      {
        id: 'stage5-08-2',
        fen: '6k1/4P3/8/8/8/8/8/7K b - - 0 1',
        goal: 'stopPawn',
        acceptedMoves: ['g8f7'],
        promptKey: 'lessons.stage5.l08.p2',
        highlights: ['e7'],
      },
      // Only Kd2 gets there in time.
      {
        id: 'stage5-08-3',
        fen: '7k/8/8/8/8/2K5/4p3/8 w - - 0 1',
        goal: 'stopPawn',
        acceptedMoves: ['c3d2'],
        promptKey: 'lessons.stage5.l08.p3',
        highlights: ['e2'],
      },
      // The king helps its own pawn: Kd7 wins; pushing at once with e7+ Ke8 is only a draw.
      {
        id: 'stage5-08-4',
        fen: '5k2/8/3KP3/8/8/8/8/8 w - - 0 1',
        goal: 'promote',
        acceptedMoves: ['d6d7'],
        promptKey: 'lessons.stage5.l08.p4',
      },
      // Black to move: the same idea turned round, Kf2.
      {
        id: 'stage5-08-5',
        fen: '8/8/8/8/8/4pk2/8/3K4 b - - 0 1',
        goal: 'promote',
        acceptedMoves: ['f3f2'],
        promptKey: 'lessons.stage5.l08.p5',
      },
    ],
  },
];
