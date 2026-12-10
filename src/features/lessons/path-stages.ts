import { fixtureStage } from '../../content/fixtures';
import { stages } from '../../content/stages';
import type { Stage } from '../../content/types';
import { FIXTURE_AVAILABLE } from './has-lesson-path';
import { addFixtureTexts } from './lesson-content';

/** The stages of the path, in order. Empty when there is nothing to do yet. */
export function pathStages(): Stage[] {
  if (stages.length > 0) return stages;
  if (!FIXTURE_AVAILABLE) return [];
  addFixtureTexts();
  return [fixtureStage];
}
