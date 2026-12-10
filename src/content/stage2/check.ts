import type { Lesson } from '../types';

/** Lessons 1 to 3: giving check, and the three ways out of it. */
export const checkLessons: Lesson[] = [
  {
    // Give check
    id: 'stage2-01',
    titleKey: 'lessons.stage2.l01.title',
    exercises: [
      // Ra8+ is the only check.
      {
        id: 'stage2-01-1',
        fen: '7k/8/8/8/8/8/8/R5K1 w - - 0 1',
        goal: 'giveCheck',
        acceptedMoves: ['a1a8'],
        promptKey: 'lessons.stage2.l01.p1',
      },
      // Four checks with the queen, none of them can be answered by taking the queen.
      {
        id: 'stage2-01-2',
        fen: '5k2/8/8/8/8/8/1K6/3Q4 w - - 0 1',
        goal: 'giveCheck',
        acceptedMoves: ['d1d6', 'd1d8', 'd1f1', 'd1f3'],
        promptKey: 'lessons.stage2.l01.p2',
      },
      // Bc3+ and Bh4+.
      {
        id: 'stage2-01-3',
        fen: '8/1p6/5k2/8/8/8/P6K/4B3 w - - 0 1',
        goal: 'giveCheck',
        acceptedMoves: ['e1c3', 'e1h4'],
        promptKey: 'lessons.stage2.l01.p3',
      },
      // Black to move: Nc7+ and Nf6+.
      {
        id: 'stage2-01-4',
        fen: '4K3/8/8/3n4/8/3k4/P7/8 b - - 0 1',
        goal: 'giveCheck',
        acceptedMoves: ['d5c7', 'd5f6'],
        promptKey: 'lessons.stage2.l01.p4',
      },
      // d5+ is the only check, and the king on e4 guards the pawn.
      {
        id: 'stage2-01-5',
        fen: '8/8/4k3/8/3PK3/8/8/8 w - - 0 1',
        goal: 'giveCheck',
        acceptedMoves: ['d4d5'],
        promptKey: 'lessons.stage2.l01.p5',
      },
    ],
  },
  {
    // Move the king out of check
    id: 'stage2-02',
    titleKey: 'lessons.stage2.l02.title',
    exercises: [
      // Rook check on the f-file: the king has three squares, all legal moves are king moves.
      {
        id: 'stage2-02-1',
        fen: '8/8/5K1k/8/8/8/8/5r2 w - - 0 1',
        goal: 'findMove',
        acceptedMoves: ['f6e5', 'f6e6', 'f6e7'],
        promptKey: 'lessons.stage2.l02.p1',
      },
      // Bishop check, four king moves.
      {
        id: 'stage2-02-2',
        fen: '2K5/8/4b3/8/8/8/7k/8 w - - 0 1',
        goal: 'findMove',
        acceptedMoves: ['c8b7', 'c8b8', 'c8c7', 'c8d8'],
        promptKey: 'lessons.stage2.l02.p2',
      },
      // Knight check, four king moves.
      {
        id: 'stage2-02-3',
        fen: '8/7K/5n2/1k6/8/8/8/8 w - - 0 1',
        goal: 'findMove',
        acceptedMoves: ['h7g6', 'h7g7', 'h7h6', 'h7h8'],
        promptKey: 'lessons.stage2.l02.p3',
      },
      // Black to move, queen check, four king moves.
      {
        id: 'stage2-02-4',
        fen: '2Q5/8/k7/8/8/7K/8/8 b - - 0 1',
        goal: 'findMove',
        acceptedMoves: ['a6a5', 'a6a7', 'a6b5', 'a6b6'],
        promptKey: 'lessons.stage2.l02.p4',
      },
      // Only Ka2 is legal.
      {
        id: 'stage2-02-5',
        fen: '8/8/8/8/8/2k5/8/1K1r4 w - - 0 1',
        goal: 'findMove',
        acceptedMoves: ['b1a2'],
        promptKey: 'lessons.stage2.l02.p5',
      },
    ],
  },
  {
    // Take it or block it
    id: 'stage2-03',
    titleKey: 'lessons.stage2.l03.title',
    exercises: [
      // Only Kxg2 is legal.
      {
        id: 'stage2-03-1',
        fen: '6k1/8/8/8/8/8/6q1/6K1 w - - 0 1',
        goal: 'findMove',
        acceptedMoves: ['g1g2'],
        promptKey: 'lessons.stage2.l03.p1',
      },
      // Only hxg3 is legal.
      {
        id: 'stage2-03-2',
        fen: '6k1/8/8/8/8/6n1/6PP/6RK w - - 0 1',
        goal: 'findMove',
        acceptedMoves: ['h2g3'],
        promptKey: 'lessons.stage2.l03.p2',
      },
      // Bb1 and Bf1 block, nothing else is legal.
      {
        id: 'stage2-03-3',
        fen: '6k1/8/8/8/8/3B4/6PP/r6K w - - 0 1',
        goal: 'findMove',
        acceptedMoves: ['d3b1', 'd3f1'],
        promptKey: 'lessons.stage2.l03.p3',
      },
      // Black to move: Bxa8 takes, Be8 blocks, nothing else is legal.
      {
        id: 'stage2-03-4',
        fen: 'R6k/6pp/2b5/8/8/8/8/6K1 b - - 0 1',
        goal: 'findMove',
        acceptedMoves: ['c6a8', 'c6e8'],
        promptKey: 'lessons.stage2.l03.p4',
      },
      // All three ways: four king moves, Bxe8 and Be2.
      {
        id: 'stage2-03-5',
        fen: '4r1k1/8/8/1B6/8/8/8/4K3 w - - 0 1',
        goal: 'findMove',
        acceptedMoves: ['b5e2', 'b5e8', 'e1d1', 'e1d2', 'e1f1', 'e1f2'],
        promptKey: 'lessons.stage2.l03.p5',
      },
    ],
  },
];
