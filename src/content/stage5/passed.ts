import type { Lesson } from '../types';

/**
 * Lessons 3 and 4: the passed pawn (in Swedish "fribonde"). A passed pawn has no enemy pawn ahead
 * of it on its own file or on a file next to it. Lesson 3 is spotting it: the exercise is a
 * `findMove` that accepts the moves of the one passed pawn on the board, and the other pawns are
 * stopped by a pawn straight ahead or on a neighbouring file. Lesson 4 is pushing it: plain steps,
 * and in the last two exercises two passed pawns where one step lands where a piece can take the
 * pawn (that one is not accepted, the other is).
 */
export const passedLessons: Lesson[] = [
  {
    id: 'stage5-03',
    titleKey: 'lessons.stage5.l03.title',
    exercises: [
      // The black pawn on e6 stands ahead of the pawn on e4. Only the pawn on a4 is passed.
      {
        id: 'stage5-03-1',
        fen: '6k1/8/4p3/8/P3P3/8/8/6K1 w - - 0 1',
        goal: 'findMove',
        acceptedMoves: ['a4a5'],
        promptKey: 'lessons.stage5.l03.p1',
      },
      // Black to move: the white pawn on g3 stands ahead of the pawn on g5. The pawn on d4 is passed.
      {
        id: 'stage5-03-2',
        fen: '6k1/8/8/6p1/3p4/6P1/8/6K1 b - - 0 1',
        goal: 'findMove',
        acceptedMoves: ['d4d3'],
        promptKey: 'lessons.stage5.l03.p2',
      },
      // The pawn on d7 is on the file next to c5 and could take it, so only g4 is passed.
      {
        id: 'stage5-03-3',
        fen: '6k1/3p4/8/2P5/6P1/8/8/6K1 w - - 0 1',
        goal: 'findMove',
        acceptedMoves: ['g4g5'],
        promptKey: 'lessons.stage5.l03.p3',
      },
      // Black to move: the pawn on a3 is next to b5, so only f5 is passed.
      {
        id: 'stage5-03-4',
        fen: '4k3/8/8/1p3p2/8/P7/8/4K3 b - - 0 1',
        goal: 'findMove',
        acceptedMoves: ['f5f4'],
        promptKey: 'lessons.stage5.l03.p4',
      },
      // Three white pawns, two black: a5 (next to b7), c4 (c6 ahead of it), and the passed h4.
      {
        id: 'stage5-03-5',
        fen: '6k1/1p6/2p5/P7/2P4P/8/8/6K1 w - - 0 1',
        goal: 'findMove',
        acceptedMoves: ['h4h5'],
        promptKey: 'lessons.stage5.l03.p5',
      },
    ],
  },
  {
    id: 'stage5-04',
    titleKey: 'lessons.stage5.l04.title',
    exercises: [
      {
        id: 'stage5-04-1',
        fen: '7k/8/8/5P2/8/8/8/K7 w - - 0 1',
        goal: 'findMove',
        acceptedMoves: ['f5f6'],
        promptKey: 'lessons.stage5.l04.p1',
        highlights: ['f5'],
      },
      // Black to move.
      {
        id: 'stage5-04-2',
        fen: 'k7/8/8/8/2p5/8/8/7K b - - 0 1',
        goal: 'findMove',
        acceptedMoves: ['c4c3'],
        promptKey: 'lessons.stage5.l04.p2',
        highlights: ['c4'],
      },
      // On its starting square the passed pawn may go one or two steps.
      {
        id: 'stage5-04-3',
        fen: '7k/8/8/8/8/8/P7/K7 w - - 0 1',
        goal: 'findMove',
        acceptedMoves: ['a2a3', 'a2a4'],
        promptKey: 'lessons.stage5.l04.p3',
        highlights: ['a2'],
      },
      // The bishop on b7 takes a pawn that reaches d5; h5 is safe.
      {
        id: 'stage5-04-4',
        fen: '7k/1b6/8/8/3P3P/8/8/K7 w - - 0 1',
        goal: 'findMove',
        acceptedMoves: ['h4h5'],
        promptKey: 'lessons.stage5.l04.p4',
      },
      // Black to move: the knight on e2 takes a pawn that reaches g3; b3 is safe.
      {
        id: 'stage5-04-5',
        fen: '7k/8/8/8/1p4p1/8/4N3/K7 b - - 0 1',
        goal: 'findMove',
        acceptedMoves: ['b4b3'],
        promptKey: 'lessons.stage5.l04.p5',
      },
    ],
  },
];
