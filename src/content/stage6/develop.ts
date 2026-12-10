import type { Lesson } from '../types';

/**
 * Lesson 2: develop the knights and bishops. In every position the side to move has not moved a
 * knight or bishop yet. Every accepted set was listed from the position by script: every knight
 * or bishop move off the back rank that leaves nothing to be taken for free, a knight never to
 * the edge of the board. (A bishop to a6 or h6, for example, is not accepted because a pawn takes
 * it.)
 */
export const developLessons: Lesson[] = [
  {
    id: 'stage6-02',
    titleKey: 'lessons.stage6.l02.title',
    exercises: [
      {
        id: 'stage6-02-1',
        fen: 'rnbqkbnr/pppp1ppp/4p3/8/4P3/8/PPPP1PPP/RNBQKBNR w KQkq - 0 2',
        goal: 'findMove',
        acceptedMoves: ['b1c3', 'f1b5', 'f1c4', 'f1d3', 'f1e2', 'g1e2', 'g1f3'],
        promptKey: 'lessons.stage6.l02.p1',
      },
      // Black to move: only the knights can move, the bishops are shut in by the pawns.
      {
        id: 'stage6-02-2',
        fen: 'rnbqkbnr/pppppppp/8/8/3P4/8/PPP1PPPP/RNBQKBNR b KQkq - 0 1',
        goal: 'findMove',
        acceptedMoves: ['b8c6', 'g8f6'],
        promptKey: 'lessons.stage6.l02.p2',
      },
      {
        id: 'stage6-02-3',
        fen: 'rnbqkbnr/ppp1pppp/8/3p4/3P4/8/PPP1PPPP/RNBQKBNR w KQkq - 0 2',
        goal: 'findMove',
        acceptedMoves: ['b1c3', 'b1d2', 'c1d2', 'c1e3', 'c1f4', 'c1g5', 'g1f3'],
        promptKey: 'lessons.stage6.l02.p3',
      },
      {
        id: 'stage6-02-4',
        fen: 'rnbqkbnr/ppp1pppp/8/3p4/3P4/5N2/PPP1PPPP/RNBQKB1R b KQkq - 1 2',
        goal: 'findMove',
        acceptedMoves: ['b8c6', 'b8d7', 'c8d7', 'c8e6', 'c8f5', 'c8g4', 'g8f6'],
        promptKey: 'lessons.stage6.l02.p4',
      },
      {
        id: 'stage6-02-5',
        fen: 'rnbqkbnr/pppp1ppp/8/4p3/4P3/2N5/PPPP1PPP/R1BQKBNR b KQkq - 1 2',
        goal: 'findMove',
        acceptedMoves: ['b8c6', 'f8b4', 'f8c5', 'f8d6', 'f8e7', 'g8e7', 'g8f6'],
        promptKey: 'lessons.stage6.l02.p5',
      },
    ],
  },
];
