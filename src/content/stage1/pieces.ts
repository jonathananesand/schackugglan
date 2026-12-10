import type { Lesson } from '../types';

// Lessons 7 and 8: every kind of piece, then a review with up to ten pieces on the board.

/** Lesson 7: knight, bishop, rook, queen, pawn and king each get a turn. */
export const lesson7: Lesson = {
  id: 'stage1-07',
  titleKey: 'lessons.stage1.l7.title',
  exercises: [
    {
      // Knight: takes the rook on d7.
      id: 'stage1-07-1',
      fen: '7k/3r4/8/4N3/8/8/8/K7 w - - 0 1',
      goal: 'captureFree',
      acceptedMoves: ['e5d7'],
      promptKey: 'lessons.stage1.l7.knight',
    },
    {
      // Bishop, Black to move: the rook on d1 attacks the bishop on d4.
      id: 'stage1-07-2',
      fen: 'k7/8/8/8/3b4/8/8/3R3K b - - 0 1',
      goal: 'escapeAttack',
      acceptedMoves: [
        'd4a7',
        'd4b2',
        'd4b6',
        'd4c3',
        'd4c5',
        'd4e3',
        'd4e5',
        'd4f2',
        'd4f6',
        'd4g7',
        'd4h8',
      ],
      promptKey: 'lessons.stage1.l7.bishop',
      highlights: ['d4'],
    },
    {
      // Rook: takes the bishop on g4 along the fourth rank.
      id: 'stage1-07-3',
      fen: '4k3/8/8/8/1R4b1/8/8/7K w - - 0 1',
      goal: 'captureFree',
      acceptedMoves: ['b4g4'],
      promptKey: 'lessons.stage1.l7.rook',
    },
    {
      // Queen: the knight on c5 attacks the queen on b3.
      id: 'stage1-07-4',
      fen: '7k/8/8/2n5/8/1Q6/8/6K1 w - - 0 1',
      goal: 'escapeAttack',
      acceptedMoves: [
        'b3a2',
        'b3a3',
        'b3b1',
        'b3b2',
        'b3b4',
        'b3b5',
        'b3b6',
        'b3b8',
        'b3c2',
        'b3c3',
        'b3c4',
        'b3d1',
        'b3d5',
        'b3e3',
        'b3f3',
        'b3f7',
        'b3g3',
        'b3h3',
      ],
      promptKey: 'lessons.stage1.l7.queen',
      highlights: ['b3'],
    },
    {
      // Pawn: takes the knight on e5.
      id: 'stage1-07-5',
      fen: '1k6/8/8/4n3/3P4/8/8/6K1 w - - 0 1',
      goal: 'captureFree',
      acceptedMoves: ['d4e5'],
      promptKey: 'lessons.stage1.l7.pawn',
    },
    {
      // King: takes the rook on d5.
      id: 'stage1-07-6',
      fen: '7k/8/8/3r4/4K3/8/8/8 w - - 0 1',
      goal: 'captureFree',
      acceptedMoves: ['e4d5'],
      promptKey: 'lessons.stage1.l7.king',
    },
  ],
};

/** Lesson 8: everything together, a little harder. */
export const lesson8: Lesson = {
  id: 'stage1-08',
  titleKey: 'lessons.stage1.l8.title',
  exercises: [
    {
      // Take: Bxa6. Bxe6 loses the bishop to the pawn on d7, Rxd7 loses the rook to the king.
      id: 'stage1-08-1',
      fen: '4k3/3p2p1/n3p3/8/2B5/8/6P1/3R2K1 w - - 0 1',
      goal: 'captureFree',
      acceptedMoves: ['c4a6'],
      promptKey: 'lessons.stage1.l8.intro',
    },
    {
      // Move: the knight on d6 attacks the bishop on b5. Nine moves keep it safe: seven for the
      // bishop and two for the rook (Ra5 and Rb1 protect it).
      id: 'stage1-08-2',
      fen: '5rk1/5pp1/3n4/1B6/8/8/6P1/R5K1 w - - 0 1',
      goal: 'escapeAttack',
      acceptedMoves: ['a1a5', 'a1b1', 'b5a4', 'b5a6', 'b5c6', 'b5d3', 'b5d7', 'b5e2', 'b5f1'],
      promptKey: 'lessons.stage1.l8.choose',
    },
    {
      // Take, Black to move: Bxf3. Rxd4 loses the rook to the knight.
      id: 'stage1-08-3',
      fen: '3r2k1/1b3pp1/8/8/3P4/B4N2/8/6K1 b - - 0 1',
      goal: 'captureFree',
      acceptedMoves: ['b7f3'],
      promptKey: 'lessons.stage1.l8.choose',
    },
    {
      // Move or protect: the bishop on b7 attacks the knight on d5. Six knight moves and five queen
      // moves (the queen protects it from d1, d2, e4, e5 or a5) keep it safe.
      id: 'stage1-08-4',
      fen: '2r4k/1b3ppp/8/3N4/8/8/6P1/4Q1K1 w - - 0 1',
      goal: 'escapeAttack',
      acceptedMoves: [
        'd5b4',
        'd5b6',
        'd5c3',
        'd5e3',
        'd5e7',
        'd5f4',
        'e1a5',
        'e1d1',
        'e1d2',
        'e1e4',
        'e1e5',
      ],
      promptKey: 'lessons.stage1.l8.choose',
    },
    {
      // Take: Qxd6. Qxb5 loses the queen to the pawn on a6, Qxh7 to the king.
      id: 'stage1-08-5',
      fen: '6k1/7n/p2b4/1p6/8/3Q4/6P1/5RK1 w - - 0 1',
      goal: 'captureFree',
      acceptedMoves: ['d3d6'],
      promptKey: 'lessons.stage1.l8.choose',
    },
    {
      // Move, Black to move: the pawn on e5 attacks the knight on f6, and the bishop and rook cover
      // d5, d7 and the rook's squares.
      id: 'stage1-08-6',
      fen: 'r6k/6pp/5n2/4P3/2B5/8/6P1/3R2K1 b - - 0 1',
      goal: 'escapeAttack',
      acceptedMoves: ['f6e4', 'f6e8', 'f6g4', 'f6g8', 'f6h5'],
      promptKey: 'lessons.stage1.l8.choose',
    },
  ],
};
