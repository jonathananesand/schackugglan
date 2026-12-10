import { hasLessonPath } from '../features/lessons/has-lesson-path';

/** Areas of the app that are built but not ready to show. Flip a flag when its screen exists. */
export interface Features {
  lessons: boolean;
  puzzles: boolean;
  /** The sticker book. Stickers come from lessons and games, so it shows where the lessons do. */
  stickers: boolean;
  /** The settings screen: the language, starting over with the stars, and the backup. Needs nothing else. */
  settings: boolean;
}

/**
 * The lessons card shows when there is a path to open: once real stages are registered in
 * `content/stages.ts`, and in the dev server and the browser-test build (fixture stage). The
 * deployed site has no card until then, rather than a way into an empty screen.
 */
export const FEATURES: Features = {
  lessons: hasLessonPath(),
  puzzles: false,
  stickers: hasLessonPath(),
  settings: true,
};
