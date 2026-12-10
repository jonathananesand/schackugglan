import type { Stage } from '../types';
import { checkLessons } from './check';
import { mateLessons } from './mate';
import { stalemateLessons } from './stalemate';

/**
 * Stage 2: check, mate and stalemate. Nine lessons of about five exercises each. The side to
 * move in every position is the child's side, and the board is turned to face them, so a few
 * exercises are for Black (their prompts start with "Du spelar svart").
 *
 * Every accepted set was listed from the position by script and is re-checked by `stage2.test.ts`
 * and `npm run validate:lessons`, so a move that does what the prompt asks is never answered with
 * "försök igen".
 */
export const stage2: Stage = {
  id: 'stage2',
  titleKey: 'lessons.stage2.title',
  lessons: [...checkLessons, ...mateLessons, ...stalemateLessons],
};
