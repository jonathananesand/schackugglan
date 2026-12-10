import type { Lesson } from '../types';

/**
 * Lessons 1 and 2: what the pieces are worth (bonde 1, springare and löpare 3, torn 5, dam 9), and
 * what a protected piece costs. The values are taught in the prompt text only. Every accepted set
 * is the capture that wins the most once the recaptures are played out, with every tie accepted.
 */
export const valueLessons: Lesson[] = [
  {
    // Which piece is worth more?
    id: 'stage3-01',
    titleKey: 'lessons.stage3.l01.title',
    exercises: [
      // Qxh4 wins a knight (3), Qxd7 only a pawn (1). Nothing is protected.
      {
        id: 'stage3-01-1',
        fen: '6k1/3p4/8/8/3Q3n/8/8/K7 w - - 0 1',
        goal: 'captureBest',
        acceptedMoves: ['d4h4'],
        promptKey: 'lessons.stage3.l01.p1',
      },
      // Black to move: Bxg2 wins a rook (5), Bxa4 a pawn (1).
      {
        id: 'stage3-01-2',
        fen: '7k/8/2b5/8/P7/8/6R1/2K5 b - - 0 1',
        goal: 'captureBest',
        acceptedMoves: ['c6g2'],
        promptKey: 'lessons.stage3.l01.p2',
      },
      // Nxe6 wins a rook (5), Nxb5 a pawn (1).
      {
        id: 'stage3-01-3',
        fen: '8/7k/4r3/1p6/3N4/8/8/6K1 w - - 0 1',
        goal: 'captureBest',
        acceptedMoves: ['d4e6'],
        promptKey: 'lessons.stage3.l01.p3',
      },
      // Three captures: Qxh8 a rook (5), Qxd7 a knight (3), Qxa4 a pawn (1).
      {
        id: 'stage3-01-4',
        fen: 'k6r/3n4/8/8/p2Q4/8/8/6K1 w - - 0 1',
        goal: 'captureBest',
        acceptedMoves: ['d4h8'],
        promptKey: 'lessons.stage3.l01.p4',
      },
      // Black to move: exd4 wins a rook (5), exf4 a knight (3).
      {
        id: 'stage3-01-5',
        fen: '4k3/8/8/4p3/3R1N2/8/8/6K1 b - - 0 1',
        goal: 'captureBest',
        acceptedMoves: ['e5d4'],
        promptKey: 'lessons.stage3.l01.p5',
      },
    ],
  },
  {
    // Protected or not?
    id: 'stage3-02',
    titleKey: 'lessons.stage3.l02.title',
    exercises: [
      // Qxb6 wins a free rook (5). Qxd6 takes a bishop that the pawn on e7 protects: it loses the queen.
      {
        id: 'stage3-02-1',
        fen: '6k1/4p3/1r1b4/8/3Q4/8/8/6K1 w - - 0 1',
        goal: 'captureBest',
        acceptedMoves: ['d4b6'],
        promptKey: 'lessons.stage3.l02.p1',
      },
      // Bxb2 wins a free rook (5). Bxg7 takes a rook that the king protects: it wins 2.
      {
        id: 'stage3-02-2',
        fen: '7k/6r1/8/8/8/2B5/1r6/3K4 w - - 0 1',
        goal: 'captureBest',
        acceptedMoves: ['c3b2'],
        promptKey: 'lessons.stage3.l02.p2',
      },
      // Nxc7 takes the protected queen (9 for the knight, 3) and wins 6. Nxf6 wins only the bishop (3).
      {
        id: 'stage3-02-3',
        fen: '1k6/2q5/5b2/3N4/8/8/8/6K1 w - - 0 1',
        goal: 'captureBest',
        acceptedMoves: ['d5c7'],
        promptKey: 'lessons.stage3.l02.p3',
      },
      // Black to move: Nxc4 takes the queen (protected by the pawn on b3) and wins 6, Nxd3 takes the rook and wins 2.
      {
        id: 'stage3-02-4',
        fen: '7k/8/8/4n3/2Q5/1P1R4/2P5/6K1 b - - 0 1',
        goal: 'captureBest',
        acceptedMoves: ['e5c4'],
        promptKey: 'lessons.stage3.l02.p4',
      },
      // exd5 takes the queen with a pawn: the only capture, and it wins 8 even though the knight takes back.
      {
        id: 'stage3-02-5',
        fen: '6k1/8/5n2/3q4/4P3/8/8/4R1K1 w - - 0 1',
        goal: 'captureBest',
        acceptedMoves: ['e4d5'],
        promptKey: 'lessons.stage3.l02.p5',
      },
    ],
  },
];
