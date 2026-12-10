import { fixtureLesson, fixtureTranslations } from '../../content/fixtures';
import { stages } from '../../content/stages';
import type { Lesson } from '../../content/types';
import i18n from '../../i18n';
import { FIXTURE_AVAILABLE } from './has-lesson-path';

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
