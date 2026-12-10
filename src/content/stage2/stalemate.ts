import type { Lesson } from '../types';

/** Lessons 8 and 9: stalemate, and a review of check, mate and stalemate. */
export const stalemateLessons: Lesson[] = [
  {
    // Stalemate
    id: 'stage2-08',
    titleKey: 'lessons.stage2.l08.title',
    exercises: [
      // Qf7 and Qg6 give stalemate. There is no mate.
      {
        id: 'stage2-08-1',
        fen: '7k/8/4Q3/8/8/8/8/4K3 w - - 0 1',
        goal: 'stalemateOrMate',
        acceptedMoves: ['e6f7', 'e6g6'],
        promptKey: 'lessons.stage2.l08.p1',
      },
      // Rg7 gives stalemate. There is no mate.
      {
        id: 'stage2-08-2',
        fen: '7k/8/5K2/8/6R1/8/8/8 w - - 0 1',
        goal: 'stalemateOrMate',
        acceptedMoves: ['g4g7'],
        promptKey: 'lessons.stage2.l08.p2',
      },
      // Qc1# and Qe2# mate, Qd3 is stalemate.
      {
        id: 'stage2-08-3',
        fen: '8/8/8/8/2Q5/4K3/8/4k3 w - - 0 1',
        goal: 'mateIn1',
        acceptedMoves: ['c4c1', 'c4e2'],
        promptKey: 'lessons.stage2.l08.p3',
      },
      // Black to move: Rd8# mates, Rb1 is stalemate.
      {
        id: 'stage2-08-4',
        fen: 'K7/8/k7/8/8/8/8/3r4 b - - 0 1',
        goal: 'mateIn1',
        acceptedMoves: ['d1d8'],
        promptKey: 'lessons.stage2.l08.p4',
      },
      // Qf8# and Qd7# mate, Qe6 and Kb7 give stalemate. All four end the game.
      {
        id: 'stage2-08-5',
        fen: '3k4/5Q2/2K5/8/8/8/8/8 w - - 0 1',
        goal: 'stalemateOrMate',
        acceptedMoves: ['c6b7', 'f7d7', 'f7e6', 'f7f8'],
        promptKey: 'lessons.stage2.l08.p5',
      },
    ],
  },
  {
    // Practise check, mate and stalemate
    id: 'stage2-09',
    titleKey: 'lessons.stage2.l09.title',
    exercises: [
      // Nc6+, Ra3+ and Rf7+.
      {
        id: 'stage2-09-1',
        fen: '8/k7/3p3p/8/1N6/5R2/BK6/8 w - - 0 1',
        goal: 'giveCheck',
        acceptedMoves: ['b4c6', 'f3a3', 'f3f7'],
        promptKey: 'lessons.stage2.l09.p1',
      },
      // Three king moves, Bxe2 takes and Nf2 blocks.
      {
        id: 'stage2-09-2',
        fen: '8/8/1p3k2/8/8/7N/4r2K/5B2 w - - 0 1',
        goal: 'findMove',
        acceptedMoves: ['f1e2', 'f1g2', 'h2g1', 'h2g3', 'h2h1', 'h3f2'],
        promptKey: 'lessons.stage2.l09.p2',
      },
      // Qh8#.
      {
        id: 'stage2-09-3',
        fen: '2Q5/p4p2/6pk/3N4/6K1/8/8/8 w - - 0 1',
        goal: 'mateIn1',
        acceptedMoves: ['c8h8'],
        promptKey: 'lessons.stage2.l09.p3',
      },
      // Rd8# mates. Ra8+ is answered by Nc8.
      {
        id: 'stage2-09-4',
        fen: '6k1/4nppp/8/8/8/8/R7/3R2K1 w - - 0 1',
        goal: 'mateIn1',
        acceptedMoves: ['d1d8'],
        promptKey: 'lessons.stage2.l09.p4',
      },
      // Black to move: Qg1# and Qd2# mate, Qe3 is stalemate.
      {
        id: 'stage2-09-5',
        fen: '8/8/8/p5q1/P6p/3k3P/8/3K4 b - - 0 1',
        goal: 'mateIn1',
        acceptedMoves: ['g5d2', 'g5g1'],
        promptKey: 'lessons.stage2.l09.p5',
      },
    ],
  },
];
