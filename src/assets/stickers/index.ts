import allStarsStage from './all-stars-stage.svg?raw';
import beatLevel1 from './beat-level-1.svg?raw';
import beatLevel2 from './beat-level-2.svg?raw';
import beatLevel3 from './beat-level-3.svg?raw';
import beatLevel4 from './beat-level-4.svg?raw';
import beatLevel5 from './beat-level-5.svg?raw';
import firstGame from './first-game.svg?raw';
import firstLesson from './first-lesson.svg?raw';
import firstThreeStars from './first-three-stars.svg?raw';
import stageStage0 from './stage-stage0.svg?raw';
import stageStage1 from './stage-stage1.svg?raw';
import stageStage2 from './stage-stage2.svg?raw';
import stageStage3 from './stage-stage3.svg?raw';
import stageStage4 from './stage-stage4.svg?raw';
import stageStage5 from './stage-stage5.svg?raw';
import stageStage6 from './stage-stage6.svg?raw';

/**
 * The sticker artwork: one flat SVG per stage (all seven, so Slice 4 needs no art), four specials
 * and five animals (T43).
 * The ids are the file names without `.svg` and the keys of `stickers.<id>.name` in the translations.
 * They are this file's own list, on purpose: the earning rules live in `src/features/stickers/`, and
 * whoever wires a sticker to a rule picks the art by one of these ids.
 *
 * The art is decorative (`aria-hidden`, no text of its own): show the translated name next to it.
 * Inline it (`dangerouslySetInnerHTML`, like `Icon`) or use it as an image source; it has no ids, so
 * many can sit on one page. Stage stickers are rounded squares, specials are circles.
 */
export const STAGE_STICKER_ART_IDS = [
  'stage-stage0',
  'stage-stage1',
  'stage-stage2',
  'stage-stage3',
  'stage-stage4',
  'stage-stage5',
  'stage-stage6',
] as const;

export const SPECIAL_STICKER_ART_IDS = [
  'first-lesson',
  'first-three-stars',
  'first-game',
  'all-stars-stage',
] as const;

/** One animal per level of the computer, for winning against it. Round, with a pip for each level. */
export const LEVEL_STICKER_ART_IDS = [
  'beat-level-1',
  'beat-level-2',
  'beat-level-3',
  'beat-level-4',
  'beat-level-5',
] as const;

export const STICKER_ART_IDS = [
  ...STAGE_STICKER_ART_IDS,
  ...SPECIAL_STICKER_ART_IDS,
  ...LEVEL_STICKER_ART_IDS,
] as const;

export type StickerArtId = (typeof STICKER_ART_IDS)[number];

export const STICKER_ART: Record<StickerArtId, string> = {
  'stage-stage0': stageStage0,
  'stage-stage1': stageStage1,
  'stage-stage2': stageStage2,
  'stage-stage3': stageStage3,
  'stage-stage4': stageStage4,
  'stage-stage5': stageStage5,
  'stage-stage6': stageStage6,
  'first-lesson': firstLesson,
  'first-three-stars': firstThreeStars,
  'first-game': firstGame,
  'all-stars-stage': allStarsStage,
  'beat-level-1': beatLevel1,
  'beat-level-2': beatLevel2,
  'beat-level-3': beatLevel3,
  'beat-level-4': beatLevel4,
  'beat-level-5': beatLevel5,
};
