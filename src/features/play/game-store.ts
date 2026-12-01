import { Chess, type Color, type Move, type Square } from 'chess.js';
import { create } from 'zustand';
import { isPromotion } from '../../chess/moves';
import { gameResult, type GameResult } from '../../chess/result';

export type PromotionPiece = 'q' | 'r' | 'b' | 'n';
export type Orientation = 'white' | 'black';

export interface PlayedMove {
  from: Square;
  to: Square;
  promotion?: PromotionPiece;
}

/** Everything the screen needs about the position, worked out from the move list. */
export interface GameView {
  fen: string;
  /** Full move history. Threefold repetition can only be seen from this, not from the FEN. */
  pgn: string;
  turn: Orientation;
  lastMove?: [Square, Square];
  /** The last move in detail, for announcements. */
  last?: Move;
  result: GameResult;
}

export type MoveOutcome = 'moved' | 'promotion' | 'illegal';

const SQUARE = /^[a-h][1-8]$/;
const name = (color: Color): Orientation => (color === 'w' ? 'white' : 'black');

export function replay(moves: readonly PlayedMove[]): { game: Chess; view: GameView } {
  const game = new Chess();
  for (const move of moves) game.move(move);
  const last = game.history({ verbose: true }).at(-1);
  const pgn = game.pgn();
  return {
    game,
    view: {
      fen: game.fen(),
      pgn,
      turn: name(game.turn()),
      lastMove: last ? [last.from, last.to] : undefined,
      last,
      result: gameResult({ pgn }),
    },
  };
}

interface GameStore {
  moves: readonly PlayedMove[];
  orientation: Orientation;
  view: GameView;
  /**
   * Plays a move if it is legal. A pawn reaching the last rank needs `promotion`; without it
   * nothing happens and 'promotion' says the player has to choose a piece first.
   */
  tryMove: (from: string, to: string, promotion?: PromotionPiece) => MoveOutcome;
  /** Starts again from the initial position. The board stays turned the way it is. */
  newGame: () => void;
  flip: () => void;
}

export const useGame = create<GameStore>((set, get) => ({
  moves: [],
  orientation: 'white',
  view: replay([]).view,

  tryMove: (from, to, promotion) => {
    const { moves, view } = get();
    if (view.result.status !== 'ongoing' || !SQUARE.test(from) || !SQUARE.test(to)) {
      return 'illegal';
    }
    const [a, b] = [from as Square, to as Square];
    const game = new Chess(view.fen);
    if (!game.moves({ square: a, verbose: true }).some((move) => move.to === b)) return 'illegal';
    if (isPromotion(view.fen, a, b) && !promotion) return 'promotion';

    const next = [...moves, { from: a, to: b, ...(promotion && { promotion }) }];
    set({ moves: next, view: replay(next).view });
    return 'moved';
  },

  newGame: () => set({ moves: [], view: replay([]).view }),
  flip: () => set((state) => ({ orientation: state.orientation === 'white' ? 'black' : 'white' })),
}));
