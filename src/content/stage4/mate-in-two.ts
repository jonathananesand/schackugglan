import type { Lesson } from '../types';

/**
 * Lessons 7 and 8: mate in two, first move only (the second move is not asked). Every accepted
 * set is every first move that forces mate in two or fewer, so a mate in one is accepted too
 * (exercise 8-5 has one). Listed from the position by script.
 */
export const mateInTwoLessons: Lesson[] = [
  {
    // Two rooks
    id: 'stage4-07',
    titleKey: 'lessons.stage4.l07.title',
    exercises: [
      // Ra7 shuts the king on the back rank, Rh8# follows.
      {
        id: 'stage4-07-1',
        fen: '6k1/8/8/8/8/7R/R6K/8 w - - 0 1',
        goal: 'mateIn2',
        acceptedMoves: ['a2a7'],
        promptKey: 'lessons.stage4.l07.p1',
      },
      // Rh7 shuts the king on the 7th rank, Rf8# follows.
      {
        id: 'stage4-07-2',
        fen: '4k3/8/8/5R2/8/8/6K1/7R w - - 0 1',
        goal: 'mateIn2',
        acceptedMoves: ['h1h7'],
        promptKey: 'lessons.stage4.l07.p2',
      },
      // Black to move: Rf2 or Rg2, then the other rook mates on the first rank.
      {
        id: 'stage4-07-3',
        fen: '8/5k2/8/8/6r1/5r2/8/1K6 b - - 0 1',
        goal: 'mateIn2',
        acceptedMoves: ['f3f2', 'g4g2'],
        promptKey: 'lessons.stage4.l07.p3',
      },
      // Rb7 or Rh7, then the other rook mates on the 8th rank.
      {
        id: 'stage4-07-4',
        fen: '4k3/8/1R6/8/8/8/7R/2K5 w - - 0 1',
        goal: 'mateIn2',
        acceptedMoves: ['b6b7', 'h2h7'],
        promptKey: 'lessons.stage4.l07.p4',
      },
      // Black to move: Ra2 or Rc2, then the other rook mates on the first rank.
      {
        id: 'stage4-07-5',
        fen: '2r5/5k2/r7/8/8/8/8/5K2 b - - 0 1',
        goal: 'mateIn2',
        acceptedMoves: ['a6a2', 'c8c2'],
        promptKey: 'lessons.stage4.l07.p5',
      },
    ],
  },
  {
    // Queen and the others
    id: 'stage4-08',
    titleKey: 'lessons.stage4.l08.title',
    exercises: [
      // Qb7 takes away the squares, Ra8# follows.
      {
        id: 'stage4-08-1',
        fen: '3k4/8/Q7/8/8/8/6K1/R7 w - - 0 1',
        goal: 'mateIn2',
        acceptedMoves: ['a6b7'],
        promptKey: 'lessons.stage4.l08.p1',
      },
      // Qd7 or Qe7, then the rook mates.
      {
        id: 'stage4-08-2',
        fen: '7k/8/4Q3/8/R7/8/K7/8 w - - 0 1',
        goal: 'mateIn2',
        acceptedMoves: ['e6d7', 'e6e7'],
        promptKey: 'lessons.stage4.l08.p2',
      },
      // Black to move: Rb2, Qd2 or Qh2, then mate on the first rank.
      {
        id: 'stage4-08-3',
        fen: '1r5k/8/7q/8/8/8/8/5K2 b - - 0 1',
        goal: 'mateIn2',
        acceptedMoves: ['b8b2', 'h6d2', 'h6h2'],
        promptKey: 'lessons.stage4.l08.p3',
      },
      // Queen and king against the lone king: Qa7, Qg2 or Kf7, then mate.
      {
        id: 'stage4-08-4',
        fen: '7k/8/5K2/8/8/8/Q7/8 w - - 0 1',
        goal: 'mateIn2',
        acceptedMoves: ['a2a7', 'a2g2', 'f6f7'],
        promptKey: 'lessons.stage4.l08.p4',
      },
      // Ra6# is mate in one, and Rh3, Rh4 or Rh5 give mate in two. All four are accepted.
      {
        id: 'stage4-08-5',
        fen: 'k7/8/7R/8/8/8/1R6/K7 w - - 0 1',
        goal: 'mateIn2',
        acceptedMoves: ['h6a6', 'h6h3', 'h6h4', 'h6h5'],
        promptKey: 'lessons.stage4.l08.p5',
      },
    ],
  },
];
