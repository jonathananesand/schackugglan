import type { OwlMood } from '../../components/Owl';
import type { LessonPhase } from './lesson-state';

export interface LessonMoodInput {
  phase: LessonPhase;
  /** The lesson counts as completed (only matters once it is `finished`). */
  passed: boolean;
  /** A hint is on screen. */
  hintShown: boolean;
}

/**
 * The owl's mood in a lesson. It is glad about a right move, cheers at the end and thinks along
 * with a hint. Another move than the answer gets no reaction from the face at all (the bubble says
 * "försök igen"), and `oj` is never used: a child who tries is not making a mistake.
 */
export function moodForLesson({ phase, passed, hintShown }: LessonMoodInput): OwlMood {
  if (hintShown) return 'tanker';
  switch (phase) {
    case 'solved':
      return 'glad';
    case 'finished':
      // A lesson to do once more is not a failure, so the owl is glad, just not jubilant.
      return passed ? 'hurra' : 'glad';
    case 'asking':
    case 'retry':
      return 'neutral';
  }
}
