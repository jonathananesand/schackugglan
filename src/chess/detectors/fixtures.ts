import type { PieceSymbol, Square } from 'chess.js';
import type { MoveSquares, Side } from './types';

export interface HangingFixture {
  name: string;
  fen: string;
  side: Side;
  /** Expected result, sorted by square. */
  hanging: { square: Square; piece: PieceSymbol; attackers: Square[] }[];
}

export const hangingFixtures: HangingFixture[] = [
  {
    name: 'a knight attacked by a bishop and defended by nothing',
    fen: '4k3/8/8/8/3n4/8/1B6/4K3 w - - 0 1',
    side: 'black',
    hanging: [{ square: 'd4', piece: 'n', attackers: ['b2'] }],
  },
  {
    name: 'the start position, white',
    fen: 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1',
    side: 'white',
    hanging: [],
  },
  {
    name: 'the same knight when it is its owner’s turn',
    fen: '4k3/8/8/8/3n4/8/1B6/4K3 b - - 0 1',
    side: 'black',
    hanging: [{ square: 'd4', piece: 'n', attackers: ['b2'] }],
  },
  {
    name: 'trap: a protected knight attacked by an equal piece is not hanging',
    fen: '4k3/8/8/4p3/3n4/8/1B6/4K3 w - - 0 1',
    side: 'black',
    hanging: [],
  },
  {
    name: 'trap: an equal trade, knight against knight, both defended',
    fen: '4k3/8/4p3/3n4/8/2N5/1P6/4K3 w - - 0 1',
    side: 'white',
    hanging: [],
  },
  {
    name: 'trap: the same equal trade seen from the other side',
    fen: '4k3/8/4p3/3n4/8/2N5/1P6/4K3 w - - 0 1',
    side: 'black',
    hanging: [],
  },
  {
    name: 'a defended rook attacked by a pawn is still hanging',
    fen: '4k3/8/8/4p3/3R4/3K4/8/8 w - - 0 1',
    side: 'white',
    hanging: [{ square: 'd4', piece: 'r', attackers: ['e5'] }],
  },
  {
    name: 'a queen defended only by the king, attacked by a bishop',
    fen: '4k3/8/8/8/6b1/8/8/3QK3 w - - 0 1',
    side: 'white',
    hanging: [{ square: 'd1', piece: 'q', attackers: ['g4'] }],
  },
  {
    name: 'trap: a pinned defender cannot recapture, so the knight hangs',
    fen: '3rr1k1/8/8/8/3N4/4B3/8/4K3 w - - 0 1',
    side: 'white',
    hanging: [
      { square: 'd4', piece: 'n', attackers: ['d8'] },
      { square: 'e3', piece: 'b', attackers: ['e8'] },
    ],
  },
  {
    name: 'trap: a pinned attacker cannot capture, so the knight is safe',
    fen: '1k6/8/1b6/8/3N4/8/8/1R5K w - - 0 1',
    side: 'white',
    hanging: [],
  },
  {
    name: 'the pinned bishop itself is attacked and undefended',
    fen: '1k6/8/1b6/8/3N4/8/8/1R5K w - - 0 1',
    side: 'black',
    hanging: [{ square: 'b6', piece: 'b', attackers: ['b1'] }],
  },
  {
    name: 'a king in check is not a hanging piece',
    fen: '4r1k1/8/8/8/8/8/8/4K3 w - - 0 1',
    side: 'white',
    hanging: [],
  },
  {
    name: 'a pawn that can be taken en passant',
    fen: '4k3/8/8/3pP3/8/8/8/4K3 w - d6 0 1',
    side: 'black',
    hanging: [{ square: 'd5', piece: 'p', attackers: ['e5'] }],
  },
  {
    name: 'trap: the same pawns without the en passant chance',
    fen: '4k3/8/8/3pP3/8/8/8/4K3 w - - 0 1',
    side: 'black',
    hanging: [],
  },
  {
    name: 'a rook next to the enemy king and undefended',
    fen: '7k/8/8/8/8/8/3r4/4K3 w - - 0 1',
    side: 'black',
    hanging: [{ square: 'd2', piece: 'r', attackers: ['e1'] }],
  },
  {
    name: 'trap: the king cannot take a rook that the other king defends',
    fen: '8/8/8/8/8/4k3/3r4/4K3 w - - 0 1',
    side: 'black',
    hanging: [],
  },
];

export interface FreeCaptureFixture {
  name: string;
  fen: string;
  side: Side;
  /** Expected result, sorted by from, then to, then promotion. */
  captures: {
    from: Square;
    to: Square;
    captured: PieceSymbol;
    target: Square;
    promotion?: 'q' | 'r' | 'b' | 'n';
  }[];
}

export const freeCaptureFixtures: FreeCaptureFixture[] = [
  {
    name: 'a rook takes an undefended pawn',
    fen: '4k3/8/8/3p4/8/8/8/3RK3 w - - 0 1',
    side: 'white',
    captures: [{ from: 'd1', to: 'd5', captured: 'p', target: 'd5' }],
  },
  {
    name: 'nothing to take in the start position',
    fen: 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1',
    side: 'white',
    captures: [],
  },
  {
    name: 'a side that is not to move has no captures, even with a pawn hanging',
    fen: '4k3/8/8/3p4/8/8/8/3RK3 b - - 0 1',
    side: 'white',
    captures: [],
  },
  {
    name: 'trap: a pawn defended by another pawn is not free',
    fen: '4k3/8/4p3/3p4/8/8/8/3RK3 w - - 0 1',
    side: 'white',
    captures: [],
  },
  {
    name: 'trap: a queen takes a defended pawn',
    fen: '4k3/8/4p3/3p4/8/8/8/3QK3 w - - 0 1',
    side: 'white',
    captures: [],
  },
  {
    name: 'trap: an equal trade, knight takes defended knight',
    fen: '4k3/8/4p3/3n4/8/2N5/1P6/4K3 w - - 0 1',
    side: 'white',
    captures: [],
  },
  {
    name: 'trap: a rook takes a rook that the king defends',
    fen: '3rk3/8/8/8/8/8/8/3RK3 w - - 0 1',
    side: 'white',
    captures: [],
  },
  {
    name: 'a pawn takes a defended knight, which still wins material',
    fen: '4k3/8/4p3/3n4/4P3/8/8/4K3 w - - 0 1',
    side: 'white',
    captures: [{ from: 'e4', to: 'd5', captured: 'n', target: 'd5' }],
  },
  {
    name: 'a bishop takes an undefended queen',
    fen: '4k3/8/8/8/3q4/8/1B6/4K3 w - - 0 1',
    side: 'white',
    captures: [{ from: 'b2', to: 'd4', captured: 'q', target: 'd4' }],
  },
  {
    name: 'trap: a pinned defender cannot recapture, so both pieces can be taken',
    fen: '4k3/8/4b3/3n4/8/8/8/3RR1K1 w - - 0 1',
    side: 'white',
    captures: [
      { from: 'd1', to: 'd5', captured: 'n', target: 'd5' },
      { from: 'e1', to: 'e6', captured: 'b', target: 'e6' },
    ],
  },
  {
    name: 'trap: a pinned knight cannot take the pawn it attacks',
    fen: '4r1k1/8/8/8/3p4/8/4N3/4K3 w - - 0 1',
    side: 'white',
    captures: [],
  },
  {
    name: 'a pinned rook may take the piece that pins it',
    fen: '4r1k1/8/8/8/8/8/4R3/4K3 w - - 0 1',
    side: 'white',
    captures: [{ from: 'e2', to: 'e8', captured: 'r', target: 'e8' }],
  },
  {
    name: 'the king takes an undefended rook',
    fen: '7k/8/8/8/8/8/3r4/4K3 w - - 0 1',
    side: 'white',
    captures: [{ from: 'e1', to: 'd2', captured: 'r', target: 'd2' }],
  },
  {
    name: 'trap: the king cannot take a rook that the other king defends',
    fen: '8/8/8/8/8/4k3/3r4/4K3 w - - 0 1',
    side: 'white',
    captures: [],
  },
  {
    name: 'an en passant capture of a pawn nobody defends',
    fen: '4k3/8/8/3pP3/8/8/8/4K3 w - d6 0 1',
    side: 'white',
    captures: [{ from: 'e5', to: 'd6', captured: 'p', target: 'd5' }],
  },
  {
    name: 'trap: the same pawns without the en passant chance',
    fen: '4k3/8/8/3pP3/8/8/8/4K3 w - - 0 1',
    side: 'white',
    captures: [],
  },
  {
    name: 'a capture that promotes appears once per promotion piece',
    fen: '1n5k/P7/8/8/8/8/8/K7 w - - 0 1',
    side: 'white',
    captures: [
      { from: 'a7', to: 'b8', captured: 'n', target: 'b8', promotion: 'b' },
      { from: 'a7', to: 'b8', captured: 'n', target: 'b8', promotion: 'n' },
      { from: 'a7', to: 'b8', captured: 'n', target: 'b8', promotion: 'q' },
      { from: 'a7', to: 'b8', captured: 'n', target: 'b8', promotion: 'r' },
    ],
  },
];

export interface MoveFixture {
  name: string;
  fen: string;
  side: Side;
  /** Expected result, sorted by from, then to, then promotion. */
  moves: MoveSquares[];
}

export const mateInOneFixtures: MoveFixture[] = [
  {
    name: 'a back-rank mate',
    fen: '6k1/5ppp/8/8/8/8/8/R3K3 w - - 0 1',
    side: 'white',
    moves: [{ from: 'a1', to: 'a8' }],
  },
  {
    name: 'nothing in the start position',
    fen: 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1',
    side: 'white',
    moves: [],
  },
  {
    name: 'a side that is not to move has no mate, even when the mate is there',
    fen: '6k1/5ppp/8/8/8/8/8/R3K3 b - - 0 1',
    side: 'white',
    moves: [],
  },
  {
    name: 'fool’s mate, for black',
    fen: 'rnbqkbnr/pppp1ppp/8/4p3/6P1/5P2/PPPPP2P/RNBQKBNR b KQkq - 0 2',
    side: 'black',
    moves: [{ from: 'd8', to: 'h4' }],
  },
  {
    name: 'scholar’s mate, a capture',
    fen: 'r1bqkb1r/pppp1ppp/2n2n2/4p2Q/2B1P3/8/PPPP1PPP/RNB1K1NR w KQkq - 4 4',
    side: 'white',
    moves: [{ from: 'h5', to: 'f7' }],
  },
  {
    name: 'two different pieces can mate',
    fen: '6k1/5ppp/8/8/8/8/8/R2QK3 w - - 0 1',
    side: 'white',
    moves: [
      { from: 'a1', to: 'a8' },
      { from: 'd1', to: 'd8' },
    ],
  },
  {
    name: 'promoting to a queen or a rook mates, a bishop or a knight does not',
    fen: 'k7/2P5/1K6/8/8/8/8/8 w - - 0 1',
    side: 'white',
    moves: [
      { from: 'c7', to: 'c8', promotion: 'q' },
      { from: 'c7', to: 'c8', promotion: 'r' },
    ],
  },
  {
    name: 'trap: a check the king can step out of',
    fen: '4k3/8/8/8/8/8/8/R3K3 w - - 0 1',
    side: 'white',
    moves: [],
  },
  {
    name: 'trap: a check the checking piece can be taken',
    fen: '3q2k1/5ppp/8/8/8/8/8/R3K3 w - - 0 1',
    side: 'white',
    moves: [],
  },
  {
    name: 'trap: a check that can be blocked',
    fen: '6k1/5ppp/3b4/8/8/8/8/R3K3 w - - 0 1',
    side: 'white',
    moves: [],
  },
  {
    name: 'trap: the only piece that could take the checker is pinned, so it is mate',
    fen: '2k5/1pnp4/8/8/8/8/8/R1R3K1 w - - 0 1',
    side: 'white',
    moves: [{ from: 'a1', to: 'a8' }],
  },
  {
    name: 'trap: stalemate is not mate',
    fen: '7k/8/5Q2/8/8/8/8/K7 w - - 0 1',
    side: 'white',
    moves: [],
  },
  {
    name: 'trap: a side that is already checkmated has no mate to give',
    fen: '7k/6Q1/6K1/8/8/8/8/8 b - - 0 1',
    side: 'black',
    moves: [],
  },
];

export const checksAvailableFixtures: MoveFixture[] = [
  {
    name: 'a rook can give check along the back rank',
    fen: '4k3/8/8/8/8/8/8/R3K3 w - - 0 1',
    side: 'white',
    moves: [{ from: 'a1', to: 'a8' }],
  },
  {
    name: 'no checks in the start position',
    fen: 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1',
    side: 'white',
    moves: [],
  },
  {
    name: 'a side that is not to move has no checks, even when one is there',
    fen: '4k3/8/8/8/8/8/8/R3K3 b - - 0 1',
    side: 'white',
    moves: [],
  },
  {
    name: 'two rooks, two checks',
    fen: '4k3/8/8/8/8/8/8/R3K2R w - - 0 1',
    side: 'white',
    moves: [
      { from: 'a1', to: 'a8' },
      { from: 'h1', to: 'h8' },
    ],
  },
  {
    name: 'a knight forks the king’s squares',
    fen: '4k3/8/8/8/4N3/8/8/4K3 w - - 0 1',
    side: 'white',
    moves: [
      { from: 'e4', to: 'd6' },
      { from: 'e4', to: 'f6' },
    ],
  },
  {
    name: 'a queen has five ways to give check',
    fen: '4k3/8/8/8/8/8/8/3QK3 w - - 0 1',
    side: 'white',
    moves: [
      { from: 'd1', to: 'a4' },
      { from: 'd1', to: 'd7' },
      { from: 'd1', to: 'd8' },
      { from: 'd1', to: 'e2' },
      { from: 'd1', to: 'h5' },
    ],
  },
  {
    name: 'a pawn push that gives check',
    fen: '4k3/8/3P4/8/8/8/8/4K3 w - - 0 1',
    side: 'white',
    moves: [{ from: 'd6', to: 'd7' }],
  },
  {
    name: 'promoting to a queen or a rook gives check, a bishop or a knight does not',
    fen: '4k3/P7/8/8/8/8/8/4K3 w - - 0 1',
    side: 'white',
    moves: [
      { from: 'a7', to: 'a8', promotion: 'q' },
      { from: 'a7', to: 'a8', promotion: 'r' },
    ],
  },
  {
    name: 'every move of a bishop in front of a rook is a discovered check',
    fen: '4k3/8/8/8/8/8/4B3/4R1K1 w - - 0 1',
    side: 'white',
    moves: [
      { from: 'e2', to: 'a6' },
      { from: 'e2', to: 'b5' },
      { from: 'e2', to: 'c4' },
      { from: 'e2', to: 'd1' },
      { from: 'e2', to: 'd3' },
      { from: 'e2', to: 'f1' },
      { from: 'e2', to: 'f3' },
      { from: 'e2', to: 'g4' },
      { from: 'e2', to: 'h5' },
    ],
  },
  {
    name: 'a mating check counts as a check',
    fen: '6k1/5ppp/8/8/8/8/8/R3K3 w - - 0 1',
    side: 'white',
    moves: [{ from: 'a1', to: 'a8' }],
  },
  {
    name: 'a check for black',
    fen: 'r3k3/8/8/8/8/8/8/4K3 b - - 0 1',
    side: 'black',
    moves: [{ from: 'a8', to: 'a1' }],
  },
  {
    name: 'trap: a pinned bishop cannot give the check it seems to give',
    fen: '4r1k1/8/8/8/8/8/4B3/4K3 w - - 0 1',
    side: 'white',
    moves: [],
  },
  {
    name: 'trap: a check that does not answer the check against you is not available',
    fen: '4r1k1/8/8/8/8/8/R7/4K3 w - - 0 1',
    side: 'white',
    moves: [],
  },
];
