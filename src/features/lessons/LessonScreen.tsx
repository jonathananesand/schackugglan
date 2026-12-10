import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useParams } from 'react-router';
import { buttonClasses } from '../../components/Button';
import { awardEarned } from '../stickers/award';
import type { StickerId } from '../stickers/sticker-ids';
import { findLesson } from './lesson-content';
import { useProfiles } from '../profiles/profiles-store';
import { useLoadProfiles } from '../profiles/useLoadProfiles';
import type { Lesson } from '../../content/types';
import { LessonRunner, type LessonCompletion } from './LessonRunner';
import { useProgress } from './progress-store';
import { starsFor } from './unlock';

/** Where "Klart" and the back arrow lead: the path. */
const PATH = '/lessons';

/**
 * A completed lesson counts for the profile that is playing now (or for this visit, if nobody is).
 * Answers the stickers that this earned, which are new to them.
 */
async function recordCompletion(completion: LessonCompletion): Promise<StickerId[]> {
  // Opened straight on a lesson and still waiting for the profiles? Then ask now, so that the
  // stars go to the right child.
  await useProfiles.getState().load();
  await useProgress
    .getState()
    .complete(useProfiles.getState().activeId, completion.lessonId, starsFor(completion));
  return awardEarned();
}

/** One run of a lesson, with the stickers that finishing it has earned. */
function LessonRun({ lesson }: { lesson: Lesson }) {
  const [earnedStickers, setEarnedStickers] = useState<StickerId[]>([]);
  return (
    <LessonRunner
      lesson={lesson}
      leaveTo={PATH}
      earnedStickers={earnedStickers}
      onComplete={(completion) => {
        // Doing the lesson again must not show the last time's stickers while this one is saved.
        setEarnedStickers([]);
        void recordCompletion(completion).then(setEarnedStickers);
      }}
    />
  );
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
  return <LessonRun key={lesson.id} lesson={lesson} />;
}
