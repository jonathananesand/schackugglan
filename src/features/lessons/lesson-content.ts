import { fixtureLesson, fixtureTranslations } from '../../content/fixtures';
import { stages } from '../../content/stages';
import type { Lesson } from '../../content/types';
import i18n from '../../i18n';

/**
 * The fixture lesson is test data (its texts are not meant for children), so it is only there in
 * the dev server, the unit tests and the browser-test build, and never in the site that is deployed.
 */
export const FIXTURE_AVAILABLE = import.meta.env.DEV || import.meta.env.VITE_E2E_HOOKS === '1';

/** Gives i18n the fixture lesson's texts, which are not in `sv.json` and `en.json`. */
export function addFixtureTexts(): void {
  for (const language of ['sv', 'en'] as const) {
    i18n.addResourceBundle(language, 'translation', fixtureTranslations[language], true, true);
  }
}

/** The lesson with this id, from the path, or the fixture lesson where that is available. */
export function findLesson(id: string): Lesson | undefined {
  const lesson = stages.flatMap((stage) => stage.lessons).find((candidate) => candidate.id === id);
  if (lesson) return lesson;
  if (FIXTURE_AVAILABLE && id === fixtureLesson.id) {
    addFixtureTexts();
    return fixtureLesson;
  }
  return undefined;
}
