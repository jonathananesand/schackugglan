import { Chess, type Square } from 'chess.js';
import { hangingPieces } from './hanging';
import { byMove, toSquares } from './position';
import { PIECE_VALUE } from './values';
import type { MoveSquares, Side } from './types';

/** Two enemy pieces on one line with the moved piece. */
export interface LineUp {
  /** `pin`: the piece behind is worth more. `skewer`: the piece in front is worth more. */
  kind: 'pin' | 'skewer';
  /** The enemy piece the moved piece attacks first. */
  front: Square;
  /** The enemy piece on the same line, behind the first. */
  behind: Square;
}

/** What a move does as a pin or a skewer. */
export interface PinOrSkewerInfo {
  lineUps: LineUp[];
  /** False when the enemy can take the moved piece for free. */
  safe: boolean;
}

const DIAGONALS: [number, number][] = [
  [1, 1],
  [1, -1],
  [-1, 1],
  [-1, -1],
];
const STRAIGHTS: [number, number][] = [
  [1, 0],
  [-1, 0],
  [0, 1],
  [0, -1],
];

const DIRECTIONS = { b: DIAGONALS, r: STRAIGHTS, q: [...DIAGONALS, ...STRAIGHTS] } as const;

function squareAt(file: number, rank: number): Square | undefined {
  if (file < 0 || file > 7 || rank < 0 || rank > 7) return undefined;
  return `${'abcdefgh'[file]}${rank + 1}` as Square;
}

/**
 * What `move` does as a pin or a skewer. The move must be legal for the side to move in `fen`.
 * Only a bishop, rook or queen can line pieces up, and only the piece that has just moved counts.
 * Two enemy pieces on one line, first one then the other with nothing between, count when they
 * are worth different amounts: a pin when the one behind is worth more (the king is worth most),
 * a skewer when the one in front is. Throws on an invalid FEN or an illegal move.
 */
export function pinOrSkewerInfo(fen: string, move: MoveSquares): PinOrSkewerInfo {
  const game = new Chess(fen);
  const side: Side = game.turn() === 'w' ? 'white' : 'black';
  game.move(move);
  const mover = game.get(move.to);
  const lineUps: LineUp[] = [];
  if (mover && (mover.type === 'b' || mover.type === 'r' || mover.type === 'q')) {
    const file = move.to.charCodeAt(0) - 97;
    const rank = Number(move.to[1]) - 1;
    for (const [fileStep, rankStep] of DIRECTIONS[mover.type]) {
      const found: { square: Square; value: number }[] = [];
      for (let step = 1; found.length < 2; step++) {
        const square = squareAt(file + fileStep * step, rank + rankStep * step);
        if (!square) break;
        const piece = game.get(square);
        if (!piece) continue;
        if (piece.color === mover.color) break;
        found.push({ square, value: PIECE_VALUE[piece.type] });
      }
      const [front, behind] = found;
      if (front && behind && front.value !== behind.value) {
        lineUps.push({
          kind: behind.value > front.value ? 'pin' : 'skewer',
          front: front.square,
          behind: behind.square,
        });
      }
    }
  }
  return {
    lineUps,
    safe: !hangingPieces(game.fen(), side).some((piece) => piece.square === move.to),
  };
}

/**
 * The legal moves after which the moved bishop, rook or queen lines up two enemy pieces worth
 * different amounts (see `pinOrSkewerInfo`) and the enemy cannot take it for free. Only for the
 * side to move: if it is the other side's turn the result is empty. One entry per legal move, so
 * a promotion appears once per piece that lines up. Sorted by from, then to, then promotion.
 * Throws on an invalid FEN.
 */
export function pinOrSkewerMoves(fen: string, side: Side): MoveSquares[] {
  const game = new Chess(fen);
  if (game.turn() !== (side === 'white' ? 'w' : 'b')) return [];
  return game
    .moves({ verbose: true })
    .map(toSquares)
    .filter((move) => {
      const info = pinOrSkewerInfo(fen, move);
      return info.lineUps.length > 0 && info.safe;
    })
    .sort(byMove);
}
