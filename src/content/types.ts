import type { Square } from 'chess.js';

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
 */
export type Goal =
  'findMove' | 'captureFree' | 'escapeAttack' | 'giveCheck' | 'mateIn1' | 'stalemateOrMate';

export const GOALS: readonly Goal[] = [
  'findMove',
  'captureFree',
  'escapeAttack',
  'giveCheck',
  'mateIn1',
  'stalemateOrMate',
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
