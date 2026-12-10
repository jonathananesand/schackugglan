import type { Lesson } from '../types';

/**
 * Lesson 3: castle. Exercises 1 to 3: castling is possible, castle. Exercises 4 and 5: one
 * piece stands between the king and the rook, bring it out so that castling is possible next
 * move. Every accepted set was listed from the position by script: the castling moves, or every
 * knight or bishop move off the back rank that makes castling possible and leaves nothing to be
 * taken for free.
 */
export const castleLessons: Lesson[] = [
  {
    id: 'stage6-03',
    titleKey: 'lessons.stage6.l03.title',
    exercises: [
      // White can castle short only: the queen's side is still full.
      {
        id: 'stage6-03-1',
        fen: 'r1bqk1nr/pppp1ppp/2n5/2b1p3/2B1P3/5N2/PPPP1PPP/RNBQK2R w KQkq - 4 4',
        goal: 'findMove',
        acceptedMoves: ['e1g1'],
        promptKey: 'lessons.stage6.l03.p1',
        highlights: ['e1', 'h1'],
      },
      {
        id: 'stage6-03-2',
        fen: 'rnbqk2r/ppppppbp/5np1/8/3P1B2/4PN2/PPP2PPP/RN1QKB1R b KQkq - 0 4',
        goal: 'findMove',
        acceptedMoves: ['e8g8'],
        promptKey: 'lessons.stage6.l03.p2',
      },
      {
        id: 'stage6-03-3',
        fen: 'rnbqk2r/ppp2ppp/3bpn2/3p4/3P4/3BPN2/PPP2PPP/RNBQK2R w KQkq - 2 5',
        goal: 'findMove',
        acceptedMoves: ['e1g1'],
        promptKey: 'lessons.stage6.l03.p3',
      },
      // Only the bishop on f1 is in the way. The knight is out already.
      {
        id: 'stage6-03-4',
        fen: 'r1bqkbnr/pp1ppppp/2n5/2p5/4P3/5N2/PPPP1PPP/RNBQKB1R w KQkq - 2 3',
        goal: 'findMove',
        acceptedMoves: ['f1b5', 'f1c4', 'f1d3', 'f1e2'],
        promptKey: 'lessons.stage6.l03.p4',
        highlights: ['e1', 'h1'],
      },
      // Black to move: only the knight on g8 is in the way. The bishop is out already.
      {
        id: 'stage6-03-5',
        fen: 'r1bqk1nr/pppp1ppp/2n5/2b1p3/2B1P3/5N2/PPPP1PPP/RNBQ1RK1 b kq - 5 4',
        goal: 'findMove',
        acceptedMoves: ['g8e7', 'g8f6'],
        promptKey: 'lessons.stage6.l03.p5',
      },
    ],
  },
];
