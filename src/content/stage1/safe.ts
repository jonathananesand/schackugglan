import type { Lesson } from '../types';

// Lessons 4 to 6: keeping my own pieces safe. In every `escapeAttack` position exactly one piece of
// the child's side can be taken for free, there is no free capture to be had, and the accepted
// moves are all the moves after which nothing can be taken (checked by hand with a script that
// lists every legal move; a check that leaves the piece en prise would not count, and none exists).

/** Lesson 4: my piece is attacked, so move it to a safe square. */
export const lesson4: Lesson = {
  id: 'stage1-04',
  titleKey: 'lessons.stage1.l4.title',
  exercises: [
    {
      // The bishop on g7 attacks the knight on d4. Every square the knight can reach is safe.
      id: 'stage1-04-1',
      fen: '7k/6b1/8/8/3N4/8/8/6K1 w - - 0 1',
      goal: 'escapeAttack',
      acceptedMoves: ['d4b3', 'd4b5', 'd4c2', 'd4c6', 'd4e2', 'd4e6', 'd4f3', 'd4f5'],
      promptKey: 'lessons.stage1.l4.e1',
      highlights: ['d4'],
    },
    {
      // The rook on e8 attacks the bishop on e4. a8 and h7 are not safe.
      id: 'stage1-04-2',
      fen: '4r2k/8/8/8/4B3/8/8/6K1 w - - 0 1',
      goal: 'escapeAttack',
      acceptedMoves: [
        'e4b1',
        'e4b7',
        'e4c2',
        'e4c6',
        'e4d3',
        'e4d5',
        'e4f3',
        'e4f5',
        'e4g2',
        'e4g6',
        'e4h1',
      ],
      promptKey: 'lessons.stage1.l4.e2',
      highlights: ['e4'],
    },
    {
      // The pawn on d5 attacks the rook on e4. c4 is not safe.
      id: 'stage1-04-3',
      fen: '7k/8/8/3p4/4R3/8/8/6K1 w - - 0 1',
      goal: 'escapeAttack',
      acceptedMoves: [
        'e4a4',
        'e4b4',
        'e4d4',
        'e4e1',
        'e4e2',
        'e4e3',
        'e4e5',
        'e4e6',
        'e4e7',
        'e4e8',
        'e4f4',
        'e4g4',
        'e4h4',
      ],
      promptKey: 'lessons.stage1.l4.e3',
      highlights: ['e4'],
    },
    {
      // The knight on c6 attacks the queen on d4. Six squares are not safe.
      id: 'stage1-04-4',
      fen: '6k1/8/2n5/8/3Q4/8/8/6K1 w - - 0 1',
      goal: 'escapeAttack',
      acceptedMoves: [
        'd4a1',
        'd4a4',
        'd4b2',
        'd4b6',
        'd4c3',
        'd4c4',
        'd4c5',
        'd4d1',
        'd4d2',
        'd4d3',
        'd4d5',
        'd4d6',
        'd4d7',
        'd4e3',
        'd4e4',
        'd4f2',
        'd4f4',
        'd4f6',
        'd4g4',
        'd4h4',
      ],
      promptKey: 'lessons.stage1.l4.e4',
      highlights: ['d4'],
    },
    {
      // The pawn on f5 attacks the knight on e4. The rook on h6 covers d6 and f6, so six squares are safe.
      id: 'stage1-04-5',
      fen: '6k1/8/7r/5p2/4N3/8/8/K7 w - - 0 1',
      goal: 'escapeAttack',
      acceptedMoves: ['e4c3', 'e4c5', 'e4d2', 'e4f2', 'e4g3', 'e4g5'],
      promptKey: 'lessons.stage1.l4.e5',
      highlights: ['e4'],
    },
  ],
};

/** Lesson 5: protect the piece so that a capture can be answered. */
export const lesson5: Lesson = {
  id: 'stage1-05',
  titleKey: 'lessons.stage1.l5.title',
  exercises: [
    {
      // The bishop on b7 attacks the pawn on e4, which cannot move (the pawn on e5 is in the way).
      // The knight protects it from c3 or d2.
      id: 'stage1-05-1',
      fen: '6k1/1b6/8/4p3/4P3/8/8/1N4K1 w - - 0 1',
      goal: 'escapeAttack',
      acceptedMoves: ['b1c3', 'b1d2'],
      promptKey: 'lessons.stage1.l5.e1',
      highlights: ['e4'],
    },
    {
      // The queen on d7 attacks the pawn on d4, and pushing it does not help. The rook protects it
      // from d1, the knight from e2 or f3.
      id: 'stage1-05-2',
      fen: '8/3q2k1/8/8/3P4/8/7K/R5N1 w - - 0 1',
      goal: 'escapeAttack',
      acceptedMoves: ['a1d1', 'g1e2', 'g1f3'],
      promptKey: 'lessons.stage1.l5.e2',
      highlights: ['d4'],
    },
    {
      // The rook on c8 attacks the bishop on c1, which is shut in by its own pawns. The king protects
      // it from d1, the knight from e2.
      id: 'stage1-05-3',
      fen: '2r3k1/8/8/8/8/8/1P1P4/2B1K1N1 w - - 0 1',
      goal: 'escapeAttack',
      acceptedMoves: ['e1d1', 'g1e2'],
      promptKey: 'lessons.stage1.l5.e3',
      highlights: ['c1'],
    },
    {
      // The queen on e8 attacks the knight on e5. Move it (four squares) or protect it with the bishop (b2 or f4).
      id: 'stage1-05-4',
      fen: '4q1k1/8/8/4N3/8/8/8/2B3K1 w - - 0 1',
      goal: 'escapeAttack',
      acceptedMoves: ['c1b2', 'c1f4', 'e5c4', 'e5d3', 'e5f3', 'e5g4'],
      promptKey: 'lessons.stage1.l5.either',
      highlights: ['e5'],
    },
    {
      // The knight on f4 attacks the bishop on d3. Move it, or protect it with the other knight (b2 or f2).
      id: 'stage1-05-5',
      fen: '6k1/8/8/8/5n2/3B4/8/3N2K1 w - - 0 1',
      goal: 'escapeAttack',
      acceptedMoves: [
        'd1b2',
        'd1f2',
        'd3a6',
        'd3b1',
        'd3b5',
        'd3c2',
        'd3c4',
        'd3e4',
        'd3f1',
        'd3f5',
      ],
      promptKey: 'lessons.stage1.l5.either',
      highlights: ['d3'],
    },
  ],
};

/** Lesson 6: look first. Is there something free to take, or is one of my pieces attacked? */
export const lesson6: Lesson = {
  id: 'stage1-06',
  titleKey: 'lessons.stage1.l6.title',
  exercises: [
    {
      // Take: the bishop takes the knight on e5.
      id: 'stage1-06-1',
      fen: '8/7k/8/4n3/8/8/1B6/6K1 w - - 0 1',
      goal: 'captureFree',
      acceptedMoves: ['b2e5'],
      promptKey: 'lessons.stage1.l6.intro',
    },
    {
      // Move: the knight on c6 attacks the rook on d4.
      id: 'stage1-06-2',
      fen: '6k1/8/2n5/8/3R4/8/8/6K1 w - - 0 1',
      goal: 'escapeAttack',
      acceptedMoves: [
        'd4a4',
        'd4c4',
        'd4d1',
        'd4d2',
        'd4d3',
        'd4d5',
        'd4d6',
        'd4d7',
        'd4e4',
        'd4f4',
        'd4g4',
        'd4h4',
      ],
      promptKey: 'lessons.stage1.l6.choose',
    },
    {
      // Take, Black to move: the rook takes the knight on f3.
      id: 'stage1-06-3',
      fen: 'k4r2/8/8/8/8/5N2/8/7K b - - 0 1',
      goal: 'captureFree',
      acceptedMoves: ['f8f3'],
      promptKey: 'lessons.stage1.l6.choose',
    },
    {
      // Move: the knight on d6 attacks the bishop on c4.
      id: 'stage1-06-4',
      fen: '7k/8/3n4/8/2B5/8/8/6K1 w - - 0 1',
      goal: 'escapeAttack',
      acceptedMoves: ['c4a2', 'c4a6', 'c4b3', 'c4d3', 'c4d5', 'c4e2', 'c4e6', 'c4f1'],
      promptKey: 'lessons.stage1.l6.choose',
    },
    {
      // Move: the pawn on d5 attacks the queen on e4. Qxd5 would lose the queen to the pawn on c6.
      id: 'stage1-06-5',
      fen: 'k7/8/2p5/3p4/4Q3/8/8/6K1 w - - 0 1',
      goal: 'escapeAttack',
      acceptedMoves: [
        'e4a4',
        'e4b1',
        'e4b4',
        'e4c2',
        'e4d3',
        'e4d4',
        'e4e1',
        'e4e2',
        'e4e3',
        'e4e5',
        'e4e6',
        'e4e7',
        'e4e8',
        'e4f3',
        'e4f4',
        'e4f5',
        'e4g2',
        'e4g4',
        'e4g6',
        'e4h1',
        'e4h4',
        'e4h7',
      ],
      promptKey: 'lessons.stage1.l6.choose',
    },
  ],
};
