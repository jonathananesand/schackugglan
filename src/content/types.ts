import type { Square } from 'chess.js';

// --- Stage 3 goals (T31), added to `Goal` and `GOALS` below ---------------------------------

/**
 * Goals of Stage 3, winning material. Piece values (pawn 1, knight and bishop 3, rook 5, queen 9)
 * are taught in the prompt text only, for example "Which capture wins more?": there is no answer
 * UI for them. The child just moves, like in every other exercise.
 *
 * - `captureBest`: every accepted move is a capture that wins the most material once the
 *   recaptures on its square are played out (values 1/3/3/5/9), every capture that ties for the
 *   most is accepted, and the most is more than nothing. For "which capture wins more" and "a
 *   good trade" (a knight for a rook wins 2).
 * - `fork`: every accepted move leaves the moved piece attacking two or more enemy pieces that
 *   are each worth more than it or have no legal recapture (the king counts), and the enemy
 *   cannot take the moved piece for free. Every such move is accepted.
 * - `pinOrSkewer`: every accepted move puts a bishop, rook or queen on a line with two enemy
 *   pieces worth different amounts with nothing between them (a pin when the one behind is worth
 *   more, the king most of all; a skewer when the one in front is), and the enemy cannot take
 *   that piece for free. Every such move is accepted.
 */
export type Stage3Goal = 'captureBest' | 'fork' | 'pinOrSkewer';

export const STAGE3_GOALS: readonly Stage3Goal[] = ['captureBest', 'fork', 'pinOrSkewer'];

// --- Stage 4 goals (T32), added to `Goal` and `GOALS` below ---------------------------------

/**
 * Goals of Stage 4, defend and look ahead. Each is about the side to move having something to
 * deal with.
 *
 * - `parryThreat`: the opponent threatens something real (a free capture or a mate in 1). After
 *   every accepted move no threat is left and no new one has been made, and every legal move
 *   that does that is accepted.
 * - `defendMate`: the opponent threatens a mate in 1. Accepted = every move that stops it, and
 *   only those. Other things left hanging do not matter.
 * - `mateIn2`: first move only. Every accepted first move forces mate in two moves or fewer
 *   whatever the opponent answers, and every legal first move that does is accepted. A mate in
 *   one counts. The runner accepts the first move and does not ask for the second.
 */
export type Stage4Goal = 'parryThreat' | 'defendMate' | 'mateIn2';

export const STAGE4_GOALS: readonly Stage4Goal[] = ['parryThreat', 'defendMate', 'mateIn2'];

// --- All goals ------------------------------------------------------------------------------

/**
 * What the child has to do in an exercise. The validator (`npm run validate:lessons`) checks that
 * every accepted move really reaches the goal.
 *
 * - `findMove`: a hand-picked move, for example "move the knight". Only checked to be legal.
 * - `captureFree`: take a piece for free. Every accepted move is a free capture, and every free
 *   capture in the position is accepted.
 * - `escapeAttack`: the side to move has a piece that can be taken for free, and after every
 *   accepted move none can.
 * - `giveCheck`: every accepted move gives check, and every checking move in the position is
 *   accepted.
 * - `mateIn1`: every accepted move checkmates, and every mating move in the position is accepted.
 * - `stalemateOrMate`: every accepted move ends the game, by checkmate or by stalemate.
 * - `captureBest`, `fork`, `pinOrSkewer`: see {@link Stage3Goal}.
 * - `parryThreat`, `defendMate`, `mateIn2`: see {@link Stage4Goal}.
 */
export type Goal =
  | 'findMove'
  | 'captureFree'
  | 'escapeAttack'
  | 'giveCheck'
  | 'mateIn1'
  | 'stalemateOrMate'
  | Stage3Goal
  | Stage4Goal;

export const GOALS: readonly Goal[] = [
  'findMove',
  'captureFree',
  'escapeAttack',
  'giveCheck',
  'mateIn1',
  'stalemateOrMate',
  ...STAGE3_GOALS,
  ...STAGE4_GOALS,
];

/** One question on the board: the side to move in `fen` is the child's side. */
export interface Exercise {
  /** Unique over all exercises, for example `stage2-mate1-01`. */
  id: string;
  fen: string;
  goal: Goal;
  /** Moves that solve it, in UCI: `a1a8`, or `e7e8q` for a promotion. At least one. */
  acceptedMoves: string[];
  /** i18n key (in both sv.json and en.json) of the sentence that tells the child what to do. */
  promptKey: string;
  /** Squares to mark on the board, for example the piece in danger. */
  highlights?: Square[];
}

/** About five exercises, five to ten minutes. */
export interface Lesson {
  /** Unique over all lessons. */
  id: string;
  /** i18n key of the lesson title. */
  titleKey: string;
  exercises: Exercise[];
}

/** One step of the path. Every stage is open from the start: the child chooses. */
export interface Stage {
  /** Unique over all stages. */
  id: string;
  /** i18n key of the stage title. */
  titleKey: string;
  lessons: Lesson[];
}
