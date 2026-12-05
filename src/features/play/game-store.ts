import { Chess, type Color, type Move, type PieceSymbol, type Square } from 'chess.js';
import { create } from 'zustand';
import { isPromotion } from '../../chess/moves';
import { gameResult, type GameResult } from '../../chess/result';
import { levelById, type Level, type LevelId } from '../../engine/levels';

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
  /** What each side has taken, oldest first. Worked out from the history, so promotions come out right. */
  captured: Record<Orientation, PieceSymbol[]>;
  result: GameResult;
}

export type MoveOutcome = 'moved' | 'promotion' | 'illegal';

/** The computer opponent: how strong it is and which colour it plays. The child plays the other. */
export interface Opponent {
  level: LevelId;
  plays: Orientation;
}

export interface NewGameOptions {
  /** Turns on the owl, its bubble and the Tips button for this game. Off when left out. */
  owlHelps?: boolean;
}

/** Works out the opponent's move (UCI notation, e.g. `e7e5`) for a position. May throw. */
export type MoveChooser = (fen: string, level: Level) => Promise<string>;

const SQUARE = /^[a-h][1-8]$/;
const name = (color: Color): Orientation => (color === 'w' ? 'white' : 'black');

export function replay(moves: readonly PlayedMove[]): { game: Chess; view: GameView } {
  const game = new Chess();
  for (const move of moves) game.move(move);
  const history = game.history({ verbose: true });
  const last = history.at(-1);
  const captured: GameView['captured'] = { white: [], black: [] };
  for (const { color, captured: taken } of history) if (taken) captured[name(color)].push(taken);
  const pgn = game.pgn();
  return {
    game,
    view: {
      fen: game.fen(),
      pgn,
      turn: name(game.turn()),
      lastMove: last ? [last.from, last.to] : undefined,
      last,
      captured,
      result: gameResult({ pgn }),
    },
  };
}

interface GameStore {
  moves: readonly PlayedMove[];
  orientation: Orientation;
  view: GameView;
  /** False until the first `newGame`: the board has nothing to show before that. */
  started: boolean;
  /** The computer opponent, or null in a game for two on one device. */
  opponent: Opponent | null;
  /**
   * "Ugglan hjälper mig": the owl, its speech bubble and the Tips button are on the play screen.
   * Chosen when the game starts and never changed during it, except that `playWithFriend` turns it
   * off: a game for two has no owl (so a rematch of it has none either).
   */
  owlHelps: boolean;
  /**
   * Counts the games started: `newGame` and the e2e hook add one. Lets things that follow a game
   * (the owl's memory of what it has said) tell a new game from a takeback.
   */
  gameNo: number;
  /** True from asking the engine for a move until it has answered or failed. */
  thinking: boolean;
  /** The engine could not answer. Cleared by `retryEngine` or `playWithFriend`. */
  engineFailed: boolean;
  /**
   * Plays a move for the person at the board if it is legal. A pawn reaching the last rank needs
   * `promotion`; without it nothing happens and 'promotion' says the player has to choose a piece
   * first. It never plays the engine's pieces.
   */
  tryMove: (from: string, to: string, promotion?: PromotionPiece) => MoveOutcome;
  /**
   * Starts again from the initial position, against the computer or (with no opponent) a friend.
   * Against the computer the board turns so the child is at the bottom. In a game for two White
   * is at the bottom: nothing on the screen turns the board, so it must not keep an old turn.
   */
  newGame: (opponent?: Opponent | null, options?: NewGameOptions) => void;
  /**
   * If it is the computer's turn, asks `choose` for its move and plays it. Safe to call whenever
   * the screen changes: it does nothing on the child's turn, after the game ends, while an
   * answer is awaited or after a failure. An answer for a game that has since been replaced
   * is thrown away.
   */
  requestEngineMove: (choose: MoveChooser) => Promise<void>;
  /**
   * "Ångra": undoes the child's last move and whatever the computer answered to it, or just the
   * child's move if it has not answered (so a game the child walked into mate in is played on from
   * before their move, and one they ended themselves from before that move). In a game for two it
   * undoes one move. Unlimited, and also after the game has ended: the result goes with the
   * moves. Does nothing when there is nothing to undo (see `canTakeBack`). An answer the
   * computer is still working on is thrown away, because the move list it was asked about is gone.
   */
  takeBack: () => void;
  /** Clears a failure so `requestEngineMove` asks again. */
  retryEngine: () => void;
  /** Drops the computer opponent and keeps the position, so the game goes on with a friend, without the owl. */
  playWithFriend: () => void;
}

const parseUci = (uci: string): PlayedMove | null => {
  const match = /^([a-h][1-8])([a-h][1-8])([qrbn])?$/.exec(uci);
  if (!match) return null;
  const [, from, to, promotion] = match;
  return {
    from: from as Square,
    to: to as Square,
    ...(promotion && { promotion: promotion as PromotionPiece }),
  };
};

/** The next move list if the move is legal and complete, or why not. */
function attempt(
  moves: readonly PlayedMove[],
  view: GameView,
  from: string,
  to: string,
  promotion?: PromotionPiece,
): { outcome: 'moved'; moves: PlayedMove[] } | { outcome: 'promotion' | 'illegal' } {
  if (view.result.status !== 'ongoing' || !SQUARE.test(from) || !SQUARE.test(to)) {
    return { outcome: 'illegal' };
  }
  const [a, b] = [from as Square, to as Square];
  const game = new Chess(view.fen);
  if (!game.moves({ square: a, verbose: true }).some((move) => move.to === b)) {
    return { outcome: 'illegal' };
  }
  if (isPromotion(view.fen, a, b) && !promotion) return { outcome: 'promotion' };
  return {
    outcome: 'moved',
    moves: [...moves, { from: a, to: b, ...(promotion && { promotion }) }],
  };
}

/**
 * The move list after a takeback, or null when there is nothing to take back: no move has been
 * played, or (playing White's opponent first) only the computer has moved. A finished game is
 * taken back like any other: it is the list that is cut, and the result follows from what is left.
 */
function afterTakeBack(
  moves: readonly PlayedMove[],
  opponent: Opponent | null,
): PlayedMove[] | null {
  if (moves.length === 0) return null;
  if (!opponent) return moves.slice(0, -1);
  // White's moves are at even places in the list, Black's at odd ones.
  const childParity = opponent.plays === 'white' ? 1 : 0;
  const last = moves.length - 1;
  const childsLast = last % 2 === childParity ? last : last - 1;
  return childsLast < 0 ? null : moves.slice(0, childsLast);
}

/** Whether `takeBack` would do anything now. */
export const canTakeBack = (state: Pick<GameStore, 'moves' | 'opponent'>): boolean =>
  afterTakeBack(state.moves, state.opponent) !== null;

export const useGame = create<GameStore>((set, get) => ({
  moves: [],
  orientation: 'white',
  view: replay([]).view,
  started: false,
  owlHelps: false,
  gameNo: 0,
  opponent: null,
  thinking: false,
  engineFailed: false,

  tryMove: (from, to, promotion) => {
    const { moves, view, opponent } = get();
    if (opponent?.plays === view.turn) return 'illegal';
    const result = attempt(moves, view, from, to, promotion);
    if (result.outcome === 'moved') set({ moves: result.moves, view: replay(result.moves).view });
    return result.outcome;
  },

  newGame: (opponent = null, { owlHelps = false } = {}) =>
    set((state) => ({
      owlHelps,
      gameNo: state.gameNo + 1,
      moves: [],
      view: replay([]).view,
      started: true,
      opponent,
      thinking: false,
      engineFailed: false,
      orientation: opponent?.plays === 'white' ? 'black' : 'white',
    })),

  takeBack: () => {
    const { moves, opponent } = get();
    const next = afterTakeBack(moves, opponent);
    if (next) set({ moves: next, view: replay(next).view, thinking: false, engineFailed: false });
  },

  requestEngineMove: async (choose) => {
    const { moves, view, opponent, thinking, engineFailed } = get();
    if (!opponent || thinking || engineFailed) return;
    if (view.turn !== opponent.plays || view.result.status !== 'ongoing') return;

    set({ thinking: true });
    let next: PlayedMove[] | null = null;
    try {
      const played = parseUci(await choose(view.fen, levelById(opponent.level)));
      if (get().moves !== moves) return; // a new game or another move got in first
      const result = played && attempt(moves, view, played.from, played.to, played.promotion);
      if (result && result.outcome === 'moved') next = result.moves;
    } catch {
      if (get().moves !== moves) return;
    }
    if (next) set({ moves: next, view: replay(next).view, thinking: false });
    else set({ thinking: false, engineFailed: true });
  },

  retryEngine: () => set({ engineFailed: false }),
  playWithFriend: () =>
    set({ opponent: null, owlHelps: false, thinking: false, engineFailed: false }),
}));
