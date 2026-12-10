import type { Lesson } from '../types';

/**
 * Lesson 7: the pawn race. Two passed pawns run for the last rank, one each, far apart, with the
 * kings out of the way. The accepted set is the move that makes the side to move the first to get
 * a queen, listed by script (`promote` in a race): with the same number of steps to go the side to
 * move wins by one move, so the accepted move is the push. The last exercise is a race that is
 * lost by running, so the answer is to take the other pawn with the rook.
 */
export const raceLessons: Lesson[] = [
  {
    id: 'stage5-07',
    titleKey: 'lessons.stage5.l07.title',
    exercises: [
      // Three steps each, White to move: a6, h3, a7, h2, a8 comes first.
      {
        id: 'stage5-07-1',
        fen: '4K3/8/8/P7/7p/8/8/4k3 w - - 0 1',
        goal: 'promote',
        acceptedMoves: ['a5a6'],
        promptKey: 'lessons.stage5.l07.p1',
      },
      // Black to move, three steps each: g3, b6, g2, b7, g1.
      {
        id: 'stage5-07-2',
        fen: '4K3/8/8/1P6/6p1/8/8/4k3 b - - 0 1',
        goal: 'promote',
        acceptedMoves: ['g4g3'],
        promptKey: 'lessons.stage5.l07.p2',
      },
      // Two steps each.
      {
        id: 'stage5-07-3',
        fen: '4K3/8/1P6/8/8/6p1/8/4k3 w - - 0 1',
        goal: 'promote',
        acceptedMoves: ['b6b7'],
        promptKey: 'lessons.stage5.l07.p3',
      },
      // Black to move, two steps each.
      {
        id: 'stage5-07-4',
        fen: '4K3/8/7P/8/8/p7/8/4k3 b - - 0 1',
        goal: 'promote',
        acceptedMoves: ['a3a2'],
        promptKey: 'lessons.stage5.l07.p4',
      },
      // The black pawn on g2 is one step ahead: the rook takes it, then the a-pawn runs.
      {
        id: 'stage5-07-5',
        fen: '4K3/8/8/P7/8/8/R5p1/4k3 w - - 0 1',
        goal: 'promote',
        acceptedMoves: ['a2g2'],
        promptKey: 'lessons.stage5.l07.p5',
      },
    ],
  },
];
