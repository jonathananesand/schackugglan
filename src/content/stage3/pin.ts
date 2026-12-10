import type { Lesson } from '../types';

/**
 * Lessons 7 and 8: the pin ("bindning") and the skewer ("spett"). In a pin the piece behind is
 * worth more than the one in front, in a skewer it is the other way round. Every accepted set is
 * every move that lines two such pieces up without losing the moved piece, and the positions are
 * chosen so that lesson 7 has only pins and lesson 8 only skewers.
 */
export const pinLessons: Lesson[] = [
  {
    // Pin
    id: 'stage3-07',
    titleKey: 'lessons.stage3.l07.title',
    exercises: [
      // Bb5 pins the knight on c6 to the king on e8.
      {
        id: 'stage3-07-1',
        fen: '4k3/8/2n5/8/8/8/8/5BK1 w - - 0 1',
        goal: 'pinOrSkewer',
        acceptedMoves: ['f1b5'],
        promptKey: 'lessons.stage3.l07.p1',
      },
      // Re1 pins the bishop on e5 to the king on e8.
      {
        id: 'stage3-07-2',
        fen: '4k3/8/8/4b3/8/8/8/1R4K1 w - - 0 1',
        goal: 'pinOrSkewer',
        acceptedMoves: ['b1e1'],
        promptKey: 'lessons.stage3.l07.p2',
      },
      // Bg5 pins the knight on f6 to the queen on d8.
      {
        id: 'stage3-07-3',
        fen: '3q2k1/8/5n2/8/8/8/8/2B3K1 w - - 0 1',
        goal: 'pinOrSkewer',
        acceptedMoves: ['c1g5'],
        promptKey: 'lessons.stage3.l07.p3',
      },
      // Black to move: Bb4 pins the knight on c3 to the king on e1.
      {
        id: 'stage3-07-4',
        fen: '5bk1/8/8/8/8/2N5/8/4K3 b - - 0 1',
        goal: 'pinOrSkewer',
        acceptedMoves: ['f8b4'],
        promptKey: 'lessons.stage3.l07.p4',
      },
      // Ra8 pins the bishop on d8 to the king on h8. (Rh7+ only gives check.)
      {
        id: 'stage3-07-5',
        fen: '3b3k/R7/8/8/8/8/8/6K1 w - - 0 1',
        goal: 'pinOrSkewer',
        acceptedMoves: ['a7a8'],
        promptKey: 'lessons.stage3.l07.p5',
      },
    ],
  },
  {
    // Skewer
    id: 'stage3-08',
    titleKey: 'lessons.stage3.l08.title',
    exercises: [
      // Ra5+ attacks the king, and the rook on h5 stands behind it.
      {
        id: 'stage3-08-1',
        fen: '8/8/8/3k3r/8/8/8/R5K1 w - - 0 1',
        goal: 'pinOrSkewer',
        acceptedMoves: ['a1a5'],
        promptKey: 'lessons.stage3.l08.p1',
      },
      // Bf3+ attacks the king, and the queen on a8 stands behind it.
      {
        id: 'stage3-08-2',
        fen: 'q7/8/2k5/8/6B1/8/8/6K1 w - - 0 1',
        goal: 'pinOrSkewer',
        acceptedMoves: ['g4f3'],
        promptKey: 'lessons.stage3.l08.p2',
      },
      // Black to move: Rh1+ attacks the king, and the queen on h4 stands behind it.
      {
        id: 'stage3-08-3',
        fen: '8/8/6k1/8/7Q/7K/8/r7 b - - 0 1',
        goal: 'pinOrSkewer',
        acceptedMoves: ['a1h1'],
        promptKey: 'lessons.stage3.l08.p3',
      },
      // Qb1+ attacks the king, and the rook on h7 stands behind it.
      {
        id: 'stage3-08-4',
        fen: '1Q3K2/7r/8/8/4k3/8/8/8 w - - 0 1',
        goal: 'pinOrSkewer',
        acceptedMoves: ['b8b1'],
        promptKey: 'lessons.stage3.l08.p4',
      },
      // Black to move: Bf1+ attacks the king, and the rook on b5 stands behind it.
      {
        id: 'stage3-08-5',
        fen: '6k1/8/8/1R6/8/3K3b/8/8 b - - 0 1',
        goal: 'pinOrSkewer',
        acceptedMoves: ['h3f1'],
        promptKey: 'lessons.stage3.l08.p5',
      },
    ],
  },
];
