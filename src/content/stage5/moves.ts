import type { Lesson } from '../types';

/**
 * Lessons 1 and 2: what a pawn can do. Lesson 1 is the pawn's steps (one step, the long first
 * move, a pawn that is blocked), lesson 2 its captures (diagonal, never straight ahead). The boards
 * hold a king each and one or two other pieces. In lesson 1 the exercises are `findMove` with a
 * hand-picked set (every legal move of the pawn the prompt asks about); in lesson 2 they are
 * `captureFree`, so the validator checks that each capture is free and none is missing.
 */
export const moveLessons: Lesson[] = [
  {
    id: 'stage5-01',
    titleKey: 'lessons.stage5.l01.title',
    exercises: [
      // The pawn on d4 has already moved: one step only.
      {
        id: 'stage5-01-1',
        fen: '7k/8/8/8/3P4/8/8/K7 w - - 0 1',
        goal: 'findMove',
        acceptedMoves: ['d4d5'],
        promptKey: 'lessons.stage5.l01.p1',
        highlights: ['d4'],
      },
      // On its starting square a pawn may go one or two steps.
      {
        id: 'stage5-01-2',
        fen: '7k/8/8/8/8/8/4P3/K7 w - - 0 1',
        goal: 'findMove',
        acceptedMoves: ['e2e3', 'e2e4'],
        promptKey: 'lessons.stage5.l01.p2',
        highlights: ['e2'],
      },
      // The prompt asks for the long first move: only c2c4.
      {
        id: 'stage5-01-3',
        fen: '7k/8/8/8/8/8/2P5/K7 w - - 0 1',
        goal: 'findMove',
        acceptedMoves: ['c2c4'],
        promptKey: 'lessons.stage5.l01.p3',
        highlights: ['c2'],
      },
      // Black to move: the board turns round and the pawn goes down.
      {
        id: 'stage5-01-4',
        fen: 'k7/6p1/8/8/8/8/8/7K b - - 0 1',
        goal: 'findMove',
        acceptedMoves: ['g7g5'],
        promptKey: 'lessons.stage5.l01.p4',
        highlights: ['g7'],
      },
      // The knight on e5 blocks the pawn on e4, so only the pawn on a2 can move (one or two steps).
      {
        id: 'stage5-01-5',
        fen: '7k/8/8/4n3/4P3/8/P7/K7 w - - 0 1',
        goal: 'findMove',
        acceptedMoves: ['a2a3', 'a2a4'],
        promptKey: 'lessons.stage5.l01.p5',
      },
    ],
  },
  {
    id: 'stage5-02',
    titleKey: 'lessons.stage5.l02.title',
    exercises: [
      // The rook on d5 stands diagonally in front of the pawn on e4.
      {
        id: 'stage5-02-1',
        fen: '7k/8/8/3r4/4P3/8/8/K7 w - - 0 1',
        goal: 'captureFree',
        acceptedMoves: ['e4d5'],
        promptKey: 'lessons.stage5.l02.p1',
      },
      // Black to move: the pawn on d5 takes down and to the side.
      {
        id: 'stage5-02-2',
        fen: '7k/8/8/3p4/4B3/8/8/7K b - - 0 1',
        goal: 'captureFree',
        acceptedMoves: ['d5e4'],
        promptKey: 'lessons.stage5.l02.p2',
      },
      // Two free pieces, one on each side of the pawn (the king on h1 is out of the bishop's line).
      {
        id: 'stage5-02-3',
        fen: 'k7/8/8/2n1b3/3P4/8/8/7K w - - 0 1',
        goal: 'captureFree',
        acceptedMoves: ['d4c5', 'd4e5'],
        promptKey: 'lessons.stage5.l02.p3',
      },
      // The knight on e5 is straight ahead and cannot be taken; the bishop on f5 can.
      {
        id: 'stage5-02-4',
        fen: '7k/8/8/4nb2/4P3/8/8/K7 w - - 0 1',
        goal: 'captureFree',
        acceptedMoves: ['e4f5'],
        promptKey: 'lessons.stage5.l02.p4',
      },
      // Black to move: the pawn on d5 is blocked by the pawn on d4 and takes the knight on c4.
      {
        id: 'stage5-02-5',
        fen: 'k7/8/8/3p4/2NP4/8/8/7K b - - 0 1',
        goal: 'captureFree',
        acceptedMoves: ['d5c4'],
        promptKey: 'lessons.stage5.l02.p5',
      },
    ],
  },
];
