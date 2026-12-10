import type { Lesson } from '../types';

/**
 * Lessons 3 and 4: good trades (a small piece for a big one) and bad trades (a big piece for a
 * small one). Every accepted set is the capture that wins the most after the recaptures, so a bad
 * trade is never accepted. In lesson 4 another capture on the board loses material, and the
 * prompt says not to take it.
 */
export const tradeLessons: Lesson[] = [
  {
    // Good trades
    id: 'stage3-03',
    titleKey: 'lessons.stage3.l03.title',
    exercises: [
      // exd5 trades a pawn for a protected knight (wins 2). Rxa7 only wins a pawn.
      {
        id: 'stage3-03-1',
        fen: '3q2k1/p7/8/3n4/4P3/8/8/R5K1 w - - 0 1',
        goal: 'captureBest',
        acceptedMoves: ['e4d5'],
        promptKey: 'lessons.stage3.l03.p1',
      },
      // Nxd7 trades a knight for a protected rook (wins 2). Nxg6 only wins a pawn.
      {
        id: 'stage3-03-2',
        fen: '2k5/3r4/6p1/4N3/8/8/8/6K1 w - - 0 1',
        goal: 'captureBest',
        acceptedMoves: ['e5d7'],
        promptKey: 'lessons.stage3.l03.p2',
      },
      // Black to move: Bxd1 trades a bishop for a protected rook (wins 2). Bxh5 only wins a pawn.
      {
        id: 'stage3-03-3',
        fen: '6k1/8/8/7P/6b1/8/8/2KR4 b - - 0 1',
        goal: 'captureBest',
        acceptedMoves: ['g4d1'],
        promptKey: 'lessons.stage3.l03.p3',
      },
      // Rxe5 trades a rook for a protected queen (wins 4). Rxh1 wins a free bishop (3).
      {
        id: 'stage3-03-4',
        fen: 'k7/8/3p4/4q3/8/8/8/3KR2b w - - 0 1',
        goal: 'captureBest',
        acceptedMoves: ['e1e5'],
        promptKey: 'lessons.stage3.l03.p4',
      },
      // Black to move: dxc4 trades a pawn for a protected knight (wins 2). Rxa2 only wins a pawn.
      {
        id: 'stage3-03-5',
        fen: 'r5k1/8/8/3p4/2N5/1P6/P7/6K1 b - - 0 1',
        goal: 'captureBest',
        acceptedMoves: ['d5c4'],
        promptKey: 'lessons.stage3.l03.p5',
      },
    ],
  },
  {
    // Bad trades
    id: 'stage3-04',
    titleKey: 'lessons.stage3.l04.title',
    exercises: [
      // Qxh7 wins a free pawn. Qxe6 gives the queen for a pawn.
      {
        id: 'stage3-04-1',
        fen: '1k6/3b3p/4p3/8/4Q3/8/8/6K1 w - - 0 1',
        goal: 'captureBest',
        acceptedMoves: ['e4h7'],
        promptKey: 'lessons.stage3.l04.p1',
      },
      // Black to move: Rxh5 wins a free pawn. Rxd2 gives a rook for a bishop (loses 2).
      {
        id: 'stage3-04-2',
        fen: 'k7/8/8/3r3P/8/8/3B4/2K5 b - - 0 1',
        goal: 'captureBest',
        acceptedMoves: ['d5h5'],
        promptKey: 'lessons.stage3.l04.p2',
      },
      // Nxc6 gives a knight for a pawn (loses 2). Nxd7 trades a knight for a protected rook (wins 2).
      {
        id: 'stage3-04-3',
        fen: '2k5/1p1r4/2p5/4N3/8/8/8/6K1 w - - 0 1',
        goal: 'captureBest',
        acceptedMoves: ['e5d7'],
        promptKey: 'lessons.stage3.l04.p3',
      },
      // Black to move: Qxg3 wins a free pawn. Qxb5 gives the queen for a bishop.
      {
        id: 'stage3-04-4',
        fen: '6k1/8/8/1B2q3/P7/6P1/8/3K4 b - - 0 1',
        goal: 'captureBest',
        acceptedMoves: ['e5g3'],
        promptKey: 'lessons.stage3.l04.p4',
      },
      // Rxd5 gives a rook for a pawn (loses 4). Rxh4 wins a free bishop (3).
      {
        id: 'stage3-04-5',
        fen: '6k1/8/4b3/3p4/3R3b/8/8/6K1 w - - 0 1',
        goal: 'captureBest',
        acceptedMoves: ['d4h4'],
        promptKey: 'lessons.stage3.l04.p5',
      },
    ],
  },
];
