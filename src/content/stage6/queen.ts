import type { Lesson } from '../types';

/**
 * Lesson 4: new pieces, not the queen. Exercises 1 to 3: the queen could come out, but the answer
 * is a knight or bishop. Exercises 4 and 5: a knight has moved already, bring out a piece that has
 * not moved. The accepted sets are the same kind as in lesson 2: every knight or bishop move off
 * the back rank that leaves nothing to be taken for free, listed from the position by script. A
 * piece that has moved already is never in the set.
 */
export const queenLessons: Lesson[] = [
  {
    id: 'stage6-04',
    titleKey: 'lessons.stage6.l04.title',
    exercises: [
      // Qh5 would attack the pawn on e5.
      {
        id: 'stage6-04-1',
        fen: 'rnbqkbnr/pppp1ppp/8/4p3/4P3/8/PPPP1PPP/RNBQKBNR w KQkq - 0 2',
        goal: 'findMove',
        acceptedMoves: ['b1c3', 'f1b5', 'f1c4', 'f1d3', 'f1e2', 'g1e2', 'g1f3'],
        promptKey: 'lessons.stage6.l04.p1',
      },
      // Black to move: Qh4 or Qg5 would come out at once.
      {
        id: 'stage6-04-2',
        fen: 'rnbqkbnr/pppp1ppp/8/4p3/4P3/3P4/PPP2PPP/RNBQKBNR b KQkq - 0 2',
        goal: 'findMove',
        acceptedMoves: ['b8c6', 'f8b4', 'f8c5', 'f8d6', 'f8e7', 'g8e7', 'g8f6'],
        promptKey: 'lessons.stage6.l04.p2',
      },
      {
        id: 'stage6-04-3',
        fen: 'rnbqkbnr/pp1ppppp/8/2p5/4P3/8/PPPP1PPP/RNBQKBNR w KQkq - 0 2',
        goal: 'findMove',
        acceptedMoves: ['b1c3', 'f1b5', 'f1c4', 'f1d3', 'f1e2', 'g1e2', 'g1f3'],
        promptKey: 'lessons.stage6.l04.p3',
      },
      // The knight on f3 has moved. Moving it again is not in the set.
      {
        id: 'stage6-04-4',
        fen: 'rnbqkb1r/ppp1pppp/5n2/3p4/3P4/5N2/PPP1PPPP/RNBQKB1R w KQkq - 2 3',
        goal: 'findMove',
        acceptedMoves: ['b1c3', 'b1d2', 'c1d2', 'c1e3', 'c1f4', 'c1g5'],
        promptKey: 'lessons.stage6.l04.p4',
      },
      // Black to move: the knight on c6 has moved. Moving it again is not in the set.
      {
        id: 'stage6-04-5',
        fen: 'r1bqkbnr/pppp1ppp/2n5/4p3/4P3/2N2N2/PPPP1PPP/R1BQKB1R b KQkq - 3 3',
        goal: 'findMove',
        acceptedMoves: ['f8b4', 'f8c5', 'f8d6', 'f8e7', 'g8e7', 'g8f6'],
        promptKey: 'lessons.stage6.l04.p5',
      },
    ],
  },
];
