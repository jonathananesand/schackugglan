import { useTranslation } from 'react-i18next';
import { Link, useParams } from 'react-router';
import { buttonClasses } from '../../components/Button';
import { findLesson } from './lesson-content';
import { LessonRunner } from './LessonRunner';

/**
 * `#/lessons/:id`. Just the runner for now: the path screen that links here, and what is stored
 * when a lesson is completed, come with the progress path.
 */
export function LessonScreen() {
  const { t } = useTranslation();
  const { id } = useParams();
  const lesson = id ? findLesson(id) : undefined;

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
  return <LessonRunner key={lesson.id} lesson={lesson} />;
}
