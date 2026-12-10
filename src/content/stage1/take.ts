import type { Lesson } from '../types';

// Lessons 1 to 3: taking pieces. In every `captureFree` position the accepted moves are exactly the
// free captures, and nothing of the child's side can be taken afterwards (checked by hand with a
// script that lists every legal move, not only by `validate:lessons`).

/** Lesson 1: what can my piece take? Every piece in reach is unprotected. */
export const lesson1: Lesson = {
  id: 'stage1-01',
  titleKey: 'lessons.stage1.l1.title',
  exercises: [
    {
      // Warm-up: the knight takes the pawn on f5.
      id: 'stage1-01-1',
      fen: '7k/8/8/5p2/3N4/8/8/K7 w - - 0 1',
      goal: 'findMove',
      acceptedMoves: ['d4f5'],
      promptKey: 'lessons.stage1.l1.e1',
    },
    {
      // The bishop takes the knight on g5.
      id: 'stage1-01-2',
      fen: '6k1/8/8/6n1/8/8/8/1KB5 w - - 0 1',
      goal: 'captureFree',
      acceptedMoves: ['c1g5'],
      promptKey: 'lessons.stage1.l1.e2',
    },
    {
      // The rook takes the bishop on d6.
      id: 'stage1-01-3',
      fen: '5k2/8/3b4/8/8/8/8/3R3K w - - 0 1',
      goal: 'captureFree',
      acceptedMoves: ['d1d6'],
      promptKey: 'lessons.stage1.l1.e3',
    },
    {
      // The queen can take the pawn on a7 or the bishop on h4.
      id: 'stage1-01-4',
      fen: '6k1/p7/8/8/3Q3b/8/8/K7 w - - 0 1',
      goal: 'captureFree',
      acceptedMoves: ['d4a7', 'd4h4'],
      promptKey: 'lessons.stage1.l1.e4',
    },
    {
      // The rook takes the bishop on f3, or the knight takes the pawn on e6.
      id: 'stage1-01-5',
      fen: '1k6/8/4p3/8/5N2/R4b2/8/6K1 w - - 0 1',
      goal: 'captureFree',
      acceptedMoves: ['a3f3', 'f4e6'],
      promptKey: 'lessons.stage1.l1.e5',
    },
  ],
};

/** Lesson 2: a piece that nobody protects is free. */
export const lesson2: Lesson = {
  id: 'stage1-02',
  titleKey: 'lessons.stage1.l2.title',
  exercises: [
    {
      // The rook takes the knight on e4 (the pawn on g7 is out of reach).
      id: 'stage1-02-1',
      fen: '6k1/6p1/8/8/R3n3/8/8/7K w - - 0 1',
      goal: 'captureFree',
      acceptedMoves: ['a4e4'],
      promptKey: 'lessons.stage1.l2.e1',
    },
    {
      // The queen takes the rook on h8.
      id: 'stage1-02-2',
      fen: '7r/8/k7/8/8/2Q5/8/6K1 w - - 0 1',
      goal: 'captureFree',
      acceptedMoves: ['c3h8'],
      promptKey: 'lessons.stage1.l2.e2',
    },
    {
      // Black to move: the bishop takes the rook on f3.
      id: 'stage1-02-3',
      fen: '6k1/1b6/8/8/8/5R2/8/6K1 b - - 0 1',
      goal: 'captureFree',
      acceptedMoves: ['b7f3'],
      promptKey: 'lessons.stage1.l2.e3',
    },
    {
      // The knight takes the queen on d5.
      id: 'stage1-02-4',
      fen: '7k/8/8/3q4/8/2N5/8/K7 w - - 0 1',
      goal: 'captureFree',
      acceptedMoves: ['c3d5'],
      promptKey: 'lessons.stage1.l2.e4',
    },
    {
      // The rook can take the bishop on a4 or the pawn on e7.
      id: 'stage1-02-5',
      fen: '1k6/4p3/8/8/b3R3/8/7K/8 w - - 0 1',
      goal: 'captureFree',
      acceptedMoves: ['e4a4', 'e4e7'],
      promptKey: 'lessons.stage1.l2.e5',
    },
  ],
};

/** Lesson 3: a protected piece is not free. Take the one that nobody protects. */
export const lesson3: Lesson = {
  id: 'stage1-03',
  titleKey: 'lessons.stage1.l3.title',
  exercises: [
    {
      // Rxd5 loses the rook to the pawn on e6. The bishop on b1 is free.
      id: 'stage1-03-1',
      fen: '6k1/8/4p3/3n4/8/8/8/1b1R2K1 w - - 0 1',
      goal: 'captureFree',
      acceptedMoves: ['d1b1'],
      promptKey: 'lessons.stage1.l3.intro',
    },
    {
      // Qxf6 loses the queen to the pawn on g7. The bishop on g4 is free.
      id: 'stage1-03-2',
      fen: '6k1/6p1/5p2/8/3Q2b1/8/8/K7 w - - 0 1',
      goal: 'captureFree',
      acceptedMoves: ['d4g4'],
      promptKey: 'lessons.stage1.l3.take',
    },
    {
      // Bxe6 loses the bishop to the pawn on d7. The knight on a6 is free.
      id: 'stage1-03-3',
      fen: '8/3p2k1/n3p3/8/2B5/8/8/6K1 w - - 0 1',
      goal: 'captureFree',
      acceptedMoves: ['c4a6'],
      promptKey: 'lessons.stage1.l3.look',
    },
    {
      // Nxf5 loses the knight to the king on g6. The rook on e6 is free.
      id: 'stage1-03-4',
      fen: '8/8/4r1k1/5p2/3N4/8/8/K7 w - - 0 1',
      goal: 'captureFree',
      acceptedMoves: ['d4e6'],
      promptKey: 'lessons.stage1.l3.take',
    },
    {
      // Rxe7 loses the rook to the bishop on f8, which protects from a distance. The pawn on a4 is free.
      id: 'stage1-03-5',
      fen: '5b1k/4n3/8/8/p3R3/8/8/6K1 w - - 0 1',
      goal: 'captureFree',
      acceptedMoves: ['e4a4'],
      promptKey: 'lessons.stage1.l3.look',
    },
  ],
};
