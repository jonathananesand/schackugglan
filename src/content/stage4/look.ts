import type { Lesson } from '../types';

/**
 * Lessons 1 to 3: look before you move. Something of yours can be taken for free: find the move
 * that leaves nothing to be taken. Every accepted set was listed from the position by script.
 */
export const lookLessons: Lesson[] = [
  {
    // Look first: one piece of yours is attacked, the attacker and the piece are marked
    id: 'stage4-01',
    titleKey: 'lessons.stage4.l01.title',
    exercises: [
      // The rook on h5 attacks the knight on h4. Only the knight can move to a safe square.
      {
        id: 'stage4-01-1',
        fen: '2k5/8/8/7r/7N/8/8/3K4 w - - 0 1',
        goal: 'parryThreat',
        acceptedMoves: ['h4f3', 'h4g2', 'h4g6'],
        promptKey: 'lessons.stage4.l01.p1',
        highlights: ['h4', 'h5'],
      },
      // The bishop on b7 attacks the knight on d5.
      {
        id: 'stage4-01-2',
        fen: '3k4/1b6/8/3N4/8/8/8/1K6 w - - 0 1',
        goal: 'parryThreat',
        acceptedMoves: ['d5b4', 'd5b6', 'd5c3', 'd5e3', 'd5f4', 'd5f6'],
        promptKey: 'lessons.stage4.l01.p2',
        highlights: ['d5', 'b7'],
      },
      // The pawn on a4 attacks the knight on b3.
      {
        id: 'stage4-01-3',
        fen: '8/2k5/8/8/p7/1N6/8/1K6 w - - 0 1',
        goal: 'parryThreat',
        acceptedMoves: ['b3a1', 'b3a5', 'b3c1', 'b3c5', 'b3d2', 'b3d4'],
        promptKey: 'lessons.stage4.l01.p3',
        highlights: ['b3', 'a4'],
      },
      // The queen on g4 attacks the knight on e4. Nothing is marked from here on.
      {
        id: 'stage4-01-4',
        fen: '8/6k1/8/8/4N1q1/8/8/5K2 w - - 0 1',
        goal: 'parryThreat',
        acceptedMoves: ['e4c3', 'e4c5', 'e4d2', 'e4d6', 'e4f2'],
        promptKey: 'lessons.stage4.l01.p4',
      },
      // Black to move: the knight on e4 attacks the bishop on g5.
      {
        id: 'stage4-01-5',
        fen: '6k1/8/8/6b1/4N3/8/8/7K b - - 0 1',
        goal: 'parryThreat',
        acceptedMoves: ['g5c1', 'g5d8', 'g5e3', 'g5e7', 'g5f4', 'g5h4', 'g5h6'],
        promptKey: 'lessons.stage4.l01.p5',
      },
    ],
  },
  {
    // Take, move or protect
    id: 'stage4-02',
    titleKey: 'lessons.stage4.l02.title',
    exercises: [
      // The pawn on e4 attacks the pawn on f3: take it, push on, or protect with the king or knight.
      {
        id: 'stage4-02-1',
        fen: '5k2/8/8/8/4p3/5P2/6N1/3K4 w - - 0 1',
        goal: 'escapeAttack',
        acceptedMoves: ['d1e2', 'f3e4', 'f3f4', 'g2e1', 'g2h4'],
        promptKey: 'lessons.stage4.l02.p1',
        highlights: ['f3', 'e4'],
      },
      // The bishop on c4 attacks the pawn on b3: take it, push on, or protect with the king.
      {
        id: 'stage4-02-2',
        fen: 'k7/8/8/8/2b5/1P6/8/1K6 w - - 0 1',
        goal: 'escapeAttack',
        acceptedMoves: ['b1a2', 'b1b2', 'b1c2', 'b3b4', 'b3c4'],
        promptKey: 'lessons.stage4.l02.p2',
      },
      // The rook on b5 attacks the bishop on a5: the knight takes it, or protects from c6.
      {
        id: 'stage4-02-3',
        fen: '4k3/N7/8/Br6/8/8/6K1/8 w - - 0 1',
        goal: 'escapeAttack',
        acceptedMoves: ['a5c3', 'a5c7', 'a5d2', 'a5e1', 'a7b5', 'a7c6'],
        promptKey: 'lessons.stage4.l02.p3',
      },
      // Black to move: the rook on f4 attacks the pawn on c4. The knight takes it or protects from e3.
      {
        id: 'stage4-02-4',
        fen: '1k6/8/8/8/2p2R2/8/6n1/K7 b - - 0 1',
        goal: 'escapeAttack',
        acceptedMoves: ['c4c3', 'g2e3', 'g2f4'],
        promptKey: 'lessons.stage4.l02.p4',
      },
      // Black to move: the bishop on f2 attacks the bishop on g3. Take it with the rook or the
      // bishop, protect with the rook, or move the bishop.
      {
        id: 'stage4-02-5',
        fen: '7k/8/8/8/5r2/6b1/5B2/3K4 b - - 0 1',
        goal: 'escapeAttack',
        acceptedMoves: ['f4f2', 'f4f3', 'f4g4', 'g3f2', 'g3h2', 'g3h4'],
        promptKey: 'lessons.stage4.l02.p5',
      },
    ],
  },
  {
    // Look first again: a free capture is on offer, but a bigger piece of yours is attacked
    id: 'stage4-03',
    titleKey: 'lessons.stage4.l03.title',
    exercises: [
      // The pawn on h3 attacks the rook. The free bishop on c2 is not worth it: Nxc2 loses the rook.
      {
        id: 'stage4-03-1',
        fen: '7k/8/8/8/1N6/7p/2b1K1R1/8 w - - 0 1',
        goal: 'parryThreat',
        acceptedMoves: ['g2f2', 'g2g1', 'g2g3', 'g2g4', 'g2g5', 'g2h2'],
        promptKey: 'lessons.stage4.l03.p1',
      },
      // Black to move: the knight on e6 attacks the rook on d8. The pawn on h4 is free, the rook is worth more.
      {
        id: 'stage4-03-2',
        fen: '3rk3/8/4N1n1/8/7P/8/8/4K3 b - - 0 1',
        goal: 'parryThreat',
        acceptedMoves: ['d8a8', 'd8b8', 'd8c8', 'd8d3', 'd8d5', 'd8d6', 'd8d7'],
        promptKey: 'lessons.stage4.l03.p2',
      },
      // The bishop on c4 attacks the knight on b3. Bxe4 wins a pawn, but the knight would be lost.
      {
        id: 'stage4-03-3',
        fen: '3k4/8/8/5B2/2b1p3/1N6/8/K7 w - - 0 1',
        goal: 'parryThreat',
        acceptedMoves: ['a1a2', 'a1b2', 'b3a5', 'b3c1', 'b3c5', 'b3d2', 'b3d4'],
        promptKey: 'lessons.stage4.l03.p3',
      },
      // Black to move: the king on f2 attacks the rook on g1. Kxe7 wins a knight, not worth a rook.
      {
        id: 'stage4-03-4',
        fen: '4k3/4N3/8/n7/8/N7/5K2/6r1 b - - 0 1',
        goal: 'parryThreat',
        acceptedMoves: ['g1a1', 'g1c1', 'g1d1', 'g1g4', 'g1g5', 'g1g7', 'g1h1'],
        promptKey: 'lessons.stage4.l03.p4',
      },
      // The king on d7 attacks the rook on c8. Rxf6 wins a pawn, not worth a rook.
      {
        id: 'stage4-03-5',
        fen: '2R5/3k4/5p2/5R2/8/b7/2K5/8 w - - 0 1',
        goal: 'parryThreat',
        acceptedMoves: ['c8a8', 'c8b8', 'c8c3', 'c8c4', 'c8g8', 'c8h8'],
        promptKey: 'lessons.stage4.l03.p5',
      },
    ],
  },
];
