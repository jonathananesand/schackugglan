import { STAGE_IDS } from '../../content/stage-ids';

/**
 * The fixture lesson is test data (its texts are not meant for children), so it is only there in
 * the dev server, the unit tests and the browser-test build, and never in the site that is deployed.
 */
export const FIXTURE_AVAILABLE = import.meta.env.DEV || import.meta.env.VITE_E2E_HOOKS === '1';

/**
 * Whether the app has a lesson path to show: real stages are registered, or (dev and browser
 * tests) the fixture stage fills in. The deployed site gets no way into an empty screen.
 *
 * This is kept apart from `path-stages.ts` and `lesson-content.ts` on purpose: the start screen
 * asks it, and it must not pull the lesson content into the first download.
 */
export function hasLessonPath(): boolean {
  return STAGE_IDS.length > 0 || FIXTURE_AVAILABLE;
}
