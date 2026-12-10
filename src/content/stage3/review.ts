import type { Lesson } from '../types';

/** Lesson 9: everything of the stage mixed, in a new order. */
export const reviewLessons: Lesson[] = [
  {
    // Win material
    id: 'stage3-09',
    titleKey: 'lessons.stage3.l09.title',
    exercises: [
      // Nxd5 trades a knight for a protected rook (wins 2). Nxa4 only wins a pawn.
      {
        id: 'stage3-09-1',
        fen: 'k7/8/4p3/3r4/p7/2N5/8/6K1 w - - 0 1',
        goal: 'captureBest',
        acceptedMoves: ['c3d5'],
        promptKey: 'lessons.stage3.l09.p1',
      },
      // e6+ attacks the king and the rook; the knight on d4 protects the pawn.
      {
        id: 'stage3-09-2',
        fen: '8/3k1r2/8/4P3/3N4/8/8/6K1 w - - 0 1',
        goal: 'fork',
        acceptedMoves: ['e5e6'],
        promptKey: 'lessons.stage3.l09.p2',
      },
      // Black to move: Ne3 attacks both rooks.
      {
        id: 'stage3-09-3',
        fen: 'k7/8/8/5n2/8/8/2R3R1/7K b - - 0 1',
        goal: 'fork',
        acceptedMoves: ['f5e3'],
        promptKey: 'lessons.stage3.l09.p3',
      },
      // Rh8+ attacks the king, and the queen on h5 stands behind it.
      {
        id: 'stage3-09-4',
        fen: 'R7/8/7k/7q/8/6K1/8/8 w - - 0 1',
        goal: 'pinOrSkewer',
        acceptedMoves: ['a8h8'],
        promptKey: 'lessons.stage3.l09.p4',
      },
      // Black to move: Bg4 pins the knight on f3 to the queen on d1.
      {
        id: 'stage3-09-5',
        fen: '2b3k1/8/8/8/8/5N2/8/3Q2K1 b - - 0 1',
        goal: 'pinOrSkewer',
        acceptedMoves: ['c8g4'],
        promptKey: 'lessons.stage3.l09.p5',
      },
      // Black to move: Rxh8 wins a free bishop (3). Rxa4 only wins a pawn.
      {
        id: 'stage3-09-6',
        fen: 'r6B/8/4k3/8/P7/8/8/6K1 b - - 0 1',
        goal: 'captureBest',
        acceptedMoves: ['a8h8'],
        promptKey: 'lessons.stage3.l09.p6',
      },
    ],
  },
];
