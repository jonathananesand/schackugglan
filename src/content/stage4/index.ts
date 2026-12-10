import type { Stage } from '../types';
import { defendMateLessons } from './defend-mate';
import { lookLessons } from './look';
import { mateInTwoLessons } from './mate-in-two';
import { parryLessons } from './parry';

/**
 * Stage 4: defend and look ahead. Eight lessons of five exercises each, in two batches: lessons 1
 * to 4 (look before you move, save a piece that is attacked, stop a mate with air for the king)
 * and lessons 5 to 8 (stop a mate with a piece, stop any threat, mate in two). The side to move in
 * every position is the child's side, and the board is turned to face them.
 *
 * Every accepted set was listed from the position by script and is re-checked by `stage4.test.ts`
 * and `npm run validate:lessons`.
 */
export const stage4: Stage = {
  id: 'stage4',
  titleKey: 'lessons.stage4.title',
  lessons: [...lookLessons, ...defendMateLessons, ...parryLessons, ...mateInTwoLessons],
};
