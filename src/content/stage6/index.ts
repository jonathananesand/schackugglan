import type { Stage } from '../types';
import { castleLessons } from './castle';
import { centreLessons } from './centre';
import { developLessons } from './develop';
import { queenLessons } from './queen';

/**
 * Stage 6: the opening, as a few principles. Four lessons of five exercises each: take the
 * centre, bring out the knights and bishops, castle, and let the queen wait while new pieces come
 * out. Every exercise is a `findMove` from a position a few moves into the game, with the side to
 * move at the bottom of the board (Black in some of them, and then the prompt starts with
 * "Du spelar svart"). Guided whole games are not part of this stage yet.
 *
 * The validator only checks that an accepted move is legal, so `stage6.test.ts` checks every set
 * against a small rule per lesson (see `rules.ts`) and that no move that follows the rule and
 * leaves nothing to be taken is missing. Every set was listed from the position by script.
 */
export const stage6: Stage = {
  id: 'stage6',
  titleKey: 'lessons.stage6.title',
  lessons: [...centreLessons, ...developLessons, ...castleLessons, ...queenLessons],
};
