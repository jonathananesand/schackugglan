import type { Stage } from '../types';
import { forkLessons } from './fork';
import { pinLessons } from './pin';
import { reviewLessons } from './review';
import { tradeLessons } from './trades';
import { valueLessons } from './values';

/**
 * Stage 3: winning material. Nine lessons of about five exercises each, in two batches:
 * lessons 1 to 5 (values, protected pieces, good and bad trades, the knight fork) and lessons 6
 * to 9 (queen and pawn forks, pin, skewer, mixed). The side to move in every position is the
 * child's side, and the board is turned to face them, so some exercises are for Black (their
 * prompts start with "Du spelar svart").
 *
 * The piece values (bonde 1, springare och löpare 3, torn 5, dam 9) are taught in the prompt
 * text only. Every accepted set was listed from the position by script and is re-checked by
 * `stage3.test.ts` and `npm run validate:lessons`, so a move that does what the prompt asks is
 * never answered with "försök igen".
 */
export const stage3: Stage = {
  id: 'stage3',
  titleKey: 'lessons.stage3.title',
  lessons: [...valueLessons, ...tradeLessons, ...forkLessons, ...pinLessons, ...reviewLessons],
};
