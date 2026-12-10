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

// --- Stage 5 goals (T38), added to `Goal` and `GOALS` below ---------------------------------

/**
 * Goals of Stage 5, pawns and endings. Both are checked by a short search over all legal moves:
 * a side gets at most 4 moves of its own, and at most one more than its nearest pawn needs to
 * reach the last rank. A promotion that "stays" is one the other side cannot take at once (a
 * stalemate does not count). Opening-principle exercises (Stage 6) use `findMove`: no new goal.
 *
 * - `promote`: two cases, told apart by the position.
 *   1. The side to move can promote a pawn now. Accepted = every queen promotion that stays (a
 *      capture on the last rank included), and only those. Only the queen is taught, so the
 *      rook, bishop and knight versions are never accepted, and a queen that is taken at once or
 *      a stalemate is not accepted either.
 *   2. No pawn can promote now: a pawn race. Accepted = every move after which the side to move,
 *      whatever the other side does, is the first to promote a pawn that stays, within the short
 *      search above. The other side promoting first loses the race. Taking the other pawn or
 *      getting a king in its way is part of winning it. Anything the search cannot decide in that
 *      many moves does not win the race, so a race has to be decided within four moves.
 * - `stopPawn`: the enemy has a passed pawn (no side pawn ahead of it on its file or the
 *   neighbouring ones) that would promote if the side to move did nothing, by the same search
 *   (the enemy gets the moves, the side to move may answer with anything). Accepted = every move
 *   after which the enemy can no longer force a promotion that stays, and only those: capturing
 *   the pawn, putting a piece in its way, getting the king to it in time or guarding the last
 *   square all qualify. The side to move must not be in check.
 */
export type Stage5Goal = 'promote' | 'stopPawn';

export const STAGE5_GOALS: readonly Stage5Goal[] = ['promote', 'stopPawn'];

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
 * - `promote`, `stopPawn`: see {@link Stage5Goal}.
 */
export type Goal =
  | 'findMove'
  | 'captureFree'
  | 'escapeAttack'
  | 'giveCheck'
  | 'mateIn1'
  | 'stalemateOrMate'
  | Stage3Goal
  | Stage4Goal
  | Stage5Goal;

export const GOALS: readonly Goal[] = [
  'findMove',
  'captureFree',
  'escapeAttack',
  'giveCheck',
  'mateIn1',
  'stalemateOrMate',
  ...STAGE3_GOALS,
  ...STAGE4_GOALS,
  ...STAGE5_GOALS,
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
