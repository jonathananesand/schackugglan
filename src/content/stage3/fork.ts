import type { Lesson } from '../types';

/**
 * Lessons 5 and 6: the fork ("gaffel"). The knight first, then the queen and the pawn. Every
 * accepted set is every move after which the moved piece attacks two pieces that are worth
 * winning, without being taken for free.
 */
export const forkLessons: Lesson[] = [
  {
    // Fork with the knight
    id: 'stage3-05',
    titleKey: 'lessons.stage3.l05.title',
    exercises: [
      // Nc7+ attacks the king and the rook. (Nd6+ only gives check.)
      {
        id: 'stage3-05-1',
        fen: 'r3k3/8/8/1N6/8/8/8/6K1 w - - 0 1',
        goal: 'fork',
        acceptedMoves: ['b5c7'],
        promptKey: 'lessons.stage3.l05.p1',
      },
      // Ne7+ attacks the king and the queen.
      {
        id: 'stage3-05-2',
        fen: '2q3k1/8/8/3N4/8/8/8/6K1 w - - 0 1',
        goal: 'fork',
        acceptedMoves: ['d5e7'],
        promptKey: 'lessons.stage3.l05.p2',
      },
      // Ne6 attacks both rooks, no check. (Ng6+ only gives check.)
      {
        id: 'stage3-05-3',
        fen: '7k/2r3r1/8/8/5N2/8/8/K7 w - - 0 1',
        goal: 'fork',
        acceptedMoves: ['f4e6'],
        promptKey: 'lessons.stage3.l05.p3',
      },
      // Black to move: Nf3+ attacks the king and the queen.
      {
        id: 'stage3-05-4',
        fen: '6k1/8/8/4n3/8/8/3Q4/6K1 b - - 0 1',
        goal: 'fork',
        acceptedMoves: ['e5f3'],
        promptKey: 'lessons.stage3.l05.p4',
      },
      // Ne6 attacks the queen and the rook.
      {
        id: 'stage3-05-5',
        fen: '3q1r1k/8/8/2N5/8/8/8/6K1 w - - 0 1',
        goal: 'fork',
        acceptedMoves: ['c5e6'],
        promptKey: 'lessons.stage3.l05.p5',
      },
    ],
  },
  {
    // Fork with the queen and the pawn
    id: 'stage3-06',
    titleKey: 'lessons.stage3.l06.title',
    exercises: [
      // Qe5+ attacks the king and the rook on b8.
      {
        id: 'stage3-06-1',
        fen: '1r5k/8/8/8/8/8/8/4Q1K1 w - - 0 1',
        goal: 'fork',
        acceptedMoves: ['e1e5'],
        promptKey: 'lessons.stage3.l06.p1',
      },
      // Black to move: Qd4+ attacks the king and the rook on b2.
      {
        id: 'stage3-06-2',
        fen: '3q2k1/8/8/8/8/8/1R6/6K1 b - - 0 1',
        goal: 'fork',
        acceptedMoves: ['d8d4'],
        promptKey: 'lessons.stage3.l06.p2',
      },
      // Two forks: Qd4 attacks the knight and the rook, Qd8+ attacks the king and the knight.
      {
        id: 'stage3-06-3',
        fen: 'k7/6r1/1n6/8/8/8/8/2KQ4 w - - 0 1',
        goal: 'fork',
        acceptedMoves: ['d1d4', 'd1d8'],
        promptKey: 'lessons.stage3.l06.p3',
      },
      // d4 attacks both knights (the pawn goes two steps).
      {
        id: 'stage3-06-4',
        fen: '6k1/8/8/2n1n3/8/8/3P4/6K1 w - - 0 1',
        goal: 'fork',
        acceptedMoves: ['d2d4'],
        promptKey: 'lessons.stage3.l06.p4',
      },
      // Black to move: e5 attacks both knights.
      {
        id: 'stage3-06-5',
        fen: '6k1/4p3/8/8/3N1N2/8/8/6K1 b - - 0 1',
        goal: 'fork',
        acceptedMoves: ['e7e5'],
        promptKey: 'lessons.stage3.l06.p5',
      },
    ],
  },
];
