import type { PieceSymbol, Square } from 'chess.js';

/** Which colour a detector looks at. Matches `PositionInfo.turn` and the board orientation. */
export type Side = 'white' | 'black';

/** A move as squares, ready to highlight or to hand to the board. */
export interface MoveSquares {
  from: Square;
  to: Square;
  /** Only on a pawn reaching the last rank. */
  promotion?: 'q' | 'r' | 'b' | 'n';
}

/** A piece of the side that is about to lose material. */
export interface HangingPiece {
  square: Square;
  piece: PieceSymbol;
  /** Squares of the enemy pieces that win material by capturing it, sorted. */
  attackers: Square[];
}

/** A capture that wins material at once. */
export interface FreeCapture extends MoveSquares {
  /** The kind of piece taken. */
  captured: PieceSymbol;
  /** Where the taken piece stands. Differs from `to` only for en passant. */
  target: Square;
}
