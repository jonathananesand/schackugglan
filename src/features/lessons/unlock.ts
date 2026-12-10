import type { Lesson, Stage } from '../../content/types';
import { isPassed } from './lesson-state';

/**
 * The rules of the path, as pure functions.
 *
 * Stars (only ever earned, never lost, and only for a lesson that counts as completed, which
 * is about 80 percent solved at the first try):
 * - 3 stars: every exercise solved at the first try.
 * - 2 stars: one exercise needed more than one try.
 * - 1 star: completed with more than one slip (a lesson of ten or more exercises).
 * - 0: not completed. That is not shown as anything: the lesson just has no star yet.
 *
 * Nothing is locked: every lesson of every stage can be started at any time, in any order, and
 * played again (replaying never takes a star away). The path only suggests where to go next.
 *
 * Progress is per profile and is only about the child's own lessons: nothing here compares anyone.
 */

/** What is kept for a lesson that is done. 0 stars means done without stars: skipped by the placement check. */
export interface LessonProgress {
  stars: number;
}

/** Done lessons by lesson id. A lesson that is not in here is not done. */
export type DoneLessons = Readonly<Record<string, LessonProgress>>;

export const MAX_STARS = 3;

/** The stars for a finished lesson, from what `LessonRunner` reports. 0 if it is not completed. */
export function starsFor({ correct, total }: { correct: number; total: number }): number {
  if (!isPassed(correct, total)) return 0;
  const slips = total - correct;
  if (slips === 0) return 3;
  return slips === 1 ? 2 : 1;
}

export interface LessonStatus {
  lesson: Lesson;
  done: boolean;
  /** The stars earned, or null while the lesson is not done. 0 for one skipped by the placement check. */
  stars: number | null;
}

export interface StageStatus {
  stage: Stage;
  lessons: LessonStatus[];
}

/** Where the child is on the path: every stage, and each lesson's stars. */
export function pathStatus(stages: readonly Stage[], done: DoneLessons): StageStatus[] {
  return stages.map((stage) => ({
    stage,
    lessons: stage.lessons.map((lesson): LessonStatus => {
      const progress = Object.hasOwn(done, lesson.id) ? done[lesson.id] : undefined;
      return { lesson, done: progress !== undefined, stars: progress?.stars ?? null };
    }),
  }));
}

/** The first lesson on the path that is not done: where "Din tur" points. */
export function nextLessonId(status: readonly StageStatus[]): string | undefined {
  for (const stage of status) {
    const open = stage.lessons.find((lesson) => !lesson.done);
    if (open) return open.lesson.id;
  }
  return undefined;
}
