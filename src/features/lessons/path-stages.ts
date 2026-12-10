import { fixtureStage } from '../../content/fixtures';
import { stages } from '../../content/stages';
import type { Stage } from '../../content/types';
import { addFixtureTexts, FIXTURE_AVAILABLE } from './lesson-content';

/**
 * Whether the app has a lesson path to show. Real stages come from `content/stages.ts`. While that
 * is empty, the dev server and the browser-test build get the fixture stage (so that the path can
 * be tried and tested), and the deployed site gets nothing, which keeps the start screen free of
 * a way into an empty screen.
 */
export function hasLessonPath(): boolean {
  return stages.length > 0 || FIXTURE_AVAILABLE;
}

/** The stages of the path, in order. Empty when there is nothing to do yet. */
export function pathStages(): Stage[] {
  if (stages.length > 0) return stages;
  if (!FIXTURE_AVAILABLE) return [];
  addFixtureTexts();
  return [fixtureStage];
}
