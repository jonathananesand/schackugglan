import type { Stage } from '../types';
import { kingLessons } from './king';
import { moveLessons } from './moves';
import { passedLessons } from './passed';
import { promoteLessons } from './promote';
import { raceLessons } from './race';
import { stopLessons } from './stop';

/**
 * Stage 5: pawns and endings. Eight lessons of five exercises each, in two batches: lessons 1 to 4
 * (how a pawn moves and captures, the passed pawn, pushing it) and lessons 5 to 8 (becoming a
 * queen, stopping a pawn, the pawn race, the king and the pawn). The side to move in every position
 * is the child's side, and the board is turned to face them, so some exercises are for Black
 * (their prompts start with "Du spelar svart"). A pawn always becomes a queen in the lessons.
 *
 * Every accepted set was listed from the position by script and is re-checked by `stage5.test.ts`
 * and `npm run validate:lessons`. Key squares and the opposition are not taught (no goal can check
 * them exactly).
 */
export const stage5: Stage = {
  id: 'stage5',
  titleKey: 'lessons.stage5.title',
  lessons: [
    ...moveLessons,
    ...passedLessons,
    ...promoteLessons,
    ...stopLessons,
    ...raceLessons,
    ...kingLessons,
  ],
};
