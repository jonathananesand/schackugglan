import { useTranslation } from 'react-i18next';
import { Link, useParams } from 'react-router';
import { buttonClasses } from '../../components/Button';
import { findLesson } from './lesson-content';
import { useProfiles } from '../profiles/profiles-store';
import { useLoadProfiles } from '../profiles/useLoadProfiles';
import { LessonRunner, type LessonCompletion } from './LessonRunner';
import { useProgress } from './progress-store';
import { starsFor } from './unlock';

/** Where "Klart" and the back arrow lead: the path. */
const PATH = '/lessons';

/** A completed lesson counts for the profile that is playing now (or for this visit, if nobody is). */
async function recordCompletion(completion: LessonCompletion): Promise<void> {
  // Opened straight on a lesson and still waiting for the profiles? Then ask now, so that the
  // stars go to the right child.
  await useProfiles.getState().load();
  await useProgress
    .getState()
    .complete(useProfiles.getState().activeId, completion.lessonId, starsFor(completion));
}

/**
 * `#/lessons/:id`. Runs the lesson, writes down the stars when it is completed, and leads back to
 * the path.
 */
export function LessonScreen() {
  const { t } = useTranslation();
  const { id } = useParams();
  const lesson = id ? findLesson(id) : undefined;
  useLoadProfiles();

  if (!lesson) {
    return (
      <main className="mx-auto flex min-h-dvh max-w-sm flex-col items-center justify-center gap-6 p-4 text-center">
        <h1 className="font-display text-3xl font-extrabold">{t('lessons.missing.title')}</h1>
        <Link to="/" className={buttonClasses('primary', 'lg')}>
          {t('lessons.missing.back')}
        </Link>
      </main>
    );
  }
  // A new lesson is a new run, whatever the last one was.
  return (
    <LessonRunner
      key={lesson.id}
      lesson={lesson}
      leaveTo={PATH}
      onComplete={(completion) => void recordCompletion(completion)}
    />
  );
}
