import type { Lesson } from '../types';

/** Lessons 4 to 7: mate in one with the queen, the rook, behind the pawns, and with the other pieces. */
export const mateLessons: Lesson[] = [
  {
    // Mate with the queen
    id: 'stage2-04',
    titleKey: 'lessons.stage2.l04.title',
    exercises: [
      // Qg7#, guarded by the king on f6.
      {
        id: 'stage2-04-1',
        fen: '8/7k/5K2/8/8/6Q1/8/8 w - - 0 1',
        goal: 'mateIn1',
        acceptedMoves: ['g3g7'],
        promptKey: 'lessons.stage2.l04.p1',
      },
      // Qh8# along the back rank.
      {
        id: 'stage2-04-2',
        fen: '2k5/8/2K5/8/7Q/8/8/8 w - - 0 1',
        goal: 'mateIn1',
        acceptedMoves: ['h4h8'],
        promptKey: 'lessons.stage2.l04.p2',
      },
      // Black to move: Qh6#.
      {
        id: 'stage2-04-3',
        fen: '8/8/8/8/7K/5k2/8/2q5 b - - 0 1',
        goal: 'mateIn1',
        acceptedMoves: ['c1h6'],
        promptKey: 'lessons.stage2.l04.p3',
      },
      // Qa1#.
      {
        id: 'stage2-04-4',
        fen: '8/8/8/Q7/8/3K4/8/2k5 w - - 0 1',
        goal: 'mateIn1',
        acceptedMoves: ['a5a1'],
        promptKey: 'lessons.stage2.l04.p4',
      },
      // Qxg7#, the king on f8 guards g7.
      {
        id: 'stage2-04-5',
        fen: '5K1k/6pp/8/4Q3/8/8/8/8 w - - 0 1',
        goal: 'mateIn1',
        acceptedMoves: ['e5g7'],
        promptKey: 'lessons.stage2.l04.p5',
      },
    ],
  },
  {
    // Mate with the rook
    id: 'stage2-05',
    titleKey: 'lessons.stage2.l05.title',
    exercises: [
      // Rg8#.
      {
        id: 'stage2-05-1',
        fen: '2k5/8/2K5/8/6R1/8/8/8 w - - 0 1',
        goal: 'mateIn1',
        acceptedMoves: ['g4g8'],
        promptKey: 'lessons.stage2.l05.p1',
      },
      // Ra3#.
      {
        id: 'stage2-05-2',
        fen: '8/8/8/k1K5/8/6R1/8/8 w - - 0 1',
        goal: 'mateIn1',
        acceptedMoves: ['g3a3'],
        promptKey: 'lessons.stage2.l05.p2',
      },
      // Ra1#.
      {
        id: 'stage2-05-3',
        fen: '8/8/8/8/R7/4K3/8/4k3 w - - 0 1',
        goal: 'mateIn1',
        acceptedMoves: ['a4a1'],
        promptKey: 'lessons.stage2.l05.p3',
      },
      // Rh4#.
      {
        id: 'stage2-05-4',
        fen: '8/5K1k/8/8/5R2/8/8/8 w - - 0 1',
        goal: 'mateIn1',
        acceptedMoves: ['f4h4'],
        promptKey: 'lessons.stage2.l05.p4',
      },
      // Black to move: Rc8#.
      {
        id: 'stage2-05-5',
        fen: '7K/8/2r3k1/8/8/8/8/8 b - - 0 1',
        goal: 'mateIn1',
        acceptedMoves: ['c6c8'],
        promptKey: 'lessons.stage2.l05.p5',
      },
    ],
  },
  {
    // Mate behind the pawns
    id: 'stage2-06',
    titleKey: 'lessons.stage2.l06.title',
    exercises: [
      // Rd8#.
      {
        id: 'stage2-06-1',
        fen: '6k1/5ppp/8/8/8/8/7K/3R4 w - - 0 1',
        goal: 'mateIn1',
        acceptedMoves: ['d1d8'],
        promptKey: 'lessons.stage2.l06.p1',
      },
      // Qe8#.
      {
        id: 'stage2-06-2',
        fen: 'k7/ppp5/8/8/8/8/6K1/4Q3 w - - 0 1',
        goal: 'mateIn1',
        acceptedMoves: ['e1e8'],
        promptKey: 'lessons.stage2.l06.p2',
      },
      // Black to move: Re1#.
      {
        id: 'stage2-06-3',
        fen: '4r1k1/8/8/8/8/8/5PPP/6K1 b - - 0 1',
        goal: 'mateIn1',
        acceptedMoves: ['e8e1'],
        promptKey: 'lessons.stage2.l06.p3',
      },
      // Rxe8#.
      {
        id: 'stage2-06-4',
        fen: '4r1k1/5ppp/8/8/8/8/8/4R1K1 w - - 0 1',
        goal: 'mateIn1',
        acceptedMoves: ['e1e8'],
        promptKey: 'lessons.stage2.l06.p4',
      },
      // Rc8# and Re8# both mate.
      {
        id: 'stage2-06-5',
        fen: '7k/6pp/8/8/8/8/8/2R1R1K1 w - - 0 1',
        goal: 'mateIn1',
        acceptedMoves: ['c1c8', 'e1e8'],
        promptKey: 'lessons.stage2.l06.p5',
      },
    ],
  },
  {
    // Mate with other pieces
    id: 'stage2-07',
    titleKey: 'lessons.stage2.l07.title',
    exercises: [
      // Nf7#, the king is shut in by its own pieces.
      {
        id: 'stage2-07-1',
        fen: '6rk/6pp/8/6N1/8/8/8/6K1 w - - 0 1',
        goal: 'mateIn1',
        acceptedMoves: ['g5f7'],
        promptKey: 'lessons.stage2.l07.p1',
      },
      // Bd5#.
      {
        id: 'stage2-07-2',
        fen: 'k7/p1K1pB2/8/8/8/8/2P5/8 w - - 0 1',
        goal: 'mateIn1',
        acceptedMoves: ['f7d5'],
        promptKey: 'lessons.stage2.l07.p2',
      },
      // Ng6#, the bishop on a2 guards g8.
      {
        id: 'stage2-07-3',
        fen: '7k/3p4/2p4K/8/7N/8/B7/8 w - - 0 1',
        goal: 'mateIn1',
        acceptedMoves: ['h4g6'],
        promptKey: 'lessons.stage2.l07.p3',
      },
      // g7#, the king guards the pawn and the bishop guards g8.
      {
        id: 'stage2-07-4',
        fen: '4r2k/7p/6PK/8/8/8/B7/8 w - - 0 1',
        goal: 'mateIn1',
        acceptedMoves: ['g6g7'],
        promptKey: 'lessons.stage2.l07.p4',
      },
      // Qd7#, the knight on b8 guards d7. Several other checks exist.
      {
        id: 'stage2-07-5',
        fen: '1N1k4/5p1p/3p4/8/K5Q1/8/8/8 w - - 0 1',
        goal: 'mateIn1',
        acceptedMoves: ['g4d7'],
        promptKey: 'lessons.stage2.l07.p5',
      },
    ],
  },
];
