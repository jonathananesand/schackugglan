import { fixtureStage } from '../../content/fixtures';
import { stages } from '../../content/stages';
import type { Stage } from '../../content/types';
import { FIXTURE_AVAILABLE } from './has-lesson-path';
import { addFixtureTexts } from './lesson-content';

/** The path while it is only the fixture stage. Made once, so that its texts are added once. */
let fixturePath: Stage[] | undefined;

/**
 * The stages of the path, in order. Empty when there is nothing to do yet. The same array at
 * every call, so it is safe to use as a default prop or a dependency.
 */
export function pathStages(): Stage[] {
  if (stages.length > 0) return stages;
  if (!FIXTURE_AVAILABLE) return [];
  if (!fixturePath) {
    addFixtureTexts();
    fixturePath = [fixtureStage];
  }
  return fixturePath;
}
