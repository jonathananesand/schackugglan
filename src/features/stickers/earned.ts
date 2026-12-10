import type { Stage } from '../../content/types';
import { MAX_STARS, type DoneLessons } from '../lessons/unlock';
import { STICKER_IDS, stageStickerId, type StickerId } from './sticker-ids';

/** What the stickers depend on besides the lessons. */
export interface EarnedFacts {
  /** A game against the computer was played to the end, whatever the result. */
  finishedGame?: boolean;
  /** The levels of the computer (1 to 5) that the child has won against. */
  levelsBeaten?: readonly number[];
}

/**
 * The stickers a profile has the right to, in the order of the sticker book. Pure: what is already
 * stored is not looked at, so awarding these is safe to repeat, and a sticker is never taken back
 * (only awarded, by `awardStickers`).
 *
 * - `stage-<id>`: every lesson of that stage is done, with any stars (as the path counts it, so a
 *   lesson skipped by the placement check counts). A stage with no lessons gives nothing.
 * - `first-lesson`: a lesson was played to a pass (1 star or more). A lesson that the placement
 *   check only marked as done does not count: the child did not play it.
 * - `first-three-stars`: a lesson has three stars.
 * - `all-stars-stage`: every lesson of one stage has three stars.
 * - `first-game`: from `facts`.
 * - `beat-level-<n>`: from `facts`: that level was won against. Beating a higher level gives
 *   nothing for the lower ones.
 *
 * Only lessons that are on the path count: a record for a lesson that is gone is ignored. Stages
 * that have no sticker (such as the test fixture) give no stage sticker, but their lessons count
 * for the specials.
 */
export function earned(
  stages: readonly Stage[],
  done: DoneLessons,
  facts: EarnedFacts = {},
): StickerId[] {
  const starsOf = (lessonId: string): number | undefined =>
    Object.hasOwn(done, lessonId) ? done[lessonId]!.stars : undefined;

  const has = new Set<string>();
  for (const stage of stages) {
    if (stage.lessons.length === 0) continue;
    const stars = stage.lessons.map((lesson) => starsOf(lesson.id));
    const stageSticker = stageStickerId(stage.id);
    if (stageSticker && stars.every((s) => s !== undefined)) has.add(stageSticker);
    if (stars.every((s) => s === MAX_STARS)) has.add('all-stars-stage');
    if (stars.some((s) => s !== undefined && s >= 1)) has.add('first-lesson');
    if (stars.some((s) => s === MAX_STARS)) has.add('first-three-stars');
  }
  if (facts.finishedGame) has.add('first-game');
  for (const level of facts.levelsBeaten ?? []) has.add(`beat-level-${level}`);

  return STICKER_IDS.filter((id) => has.has(id));
}
