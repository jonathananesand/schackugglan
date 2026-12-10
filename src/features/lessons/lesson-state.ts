import type { Exercise, Lesson } from '../../content/types';

/**
 * Where a lesson is. Pure data and pure functions, so the rules are tested without a screen.
 *
 * - `asking`: waiting for a move.
 * - `retry`: a move that is not an answer was made. It is the same as `asking`, except that the
 *   screen says "försök igen". There is no limit on tries and no state for "failed".
 * - `solved`: the exercise is done and the child is looking at the result of their move.
 * - `finished`: every exercise is solved. The result says whether the lesson counts as completed.
 */
export type LessonPhase = 'asking' | 'retry' | 'solved' | 'finished';

export interface LessonState {
  /** The exercise on screen: an index into `lesson.exercises`. */
  index: number;
  phase: LessonPhase;
  /** Exercises solved at the first try so far. */
  correct: number;
  /** Whether the exercise on screen has needed more than one try, or been shown its answer. */
  missed: boolean;
  /** Number of exercises in the lesson. */
  total: number;
}

export interface LessonResult {
  correct: number;
  total: number;
  /** The lesson is completed: about 80 percent were solved at the first try. */
  passed: boolean;
}

/** A lesson is completed when this share of its exercises were solved at the first try. */
export const PASS_RATIO = 0.8;

export function isPassed(correct: number, total: number): boolean {
  // The small margin keeps 4 of 5 at exactly 0.8 on the right side of floating point.
  return total > 0 && correct / total >= PASS_RATIO - 1e-9;
}

export function startLesson(lesson: Lesson): LessonState {
  return {
    index: 0,
    phase: lesson.exercises.length > 0 ? 'asking' : 'finished',
    correct: 0,
    missed: false,
    total: lesson.exercises.length,
  };
}

/** The exercise to show. Not to be asked for once the lesson is finished. */
export function currentExercise(state: LessonState, lesson: Lesson): Exercise {
  const exercise = lesson.exercises[state.index];
  if (!exercise) throw new Error(`Lesson ${lesson.id} has no exercise ${state.index}`);
  return exercise;
}

/** `uci` is a move as `e2e4`, or `e7e8q` for a promotion. */
export function isAccepted(exercise: Exercise, uci: string): boolean {
  return exercise.acceptedMoves.includes(uci);
}

export interface SubmitOptions {
  /**
   * The answer was shown to the child (the last tier of the hint) before the move. The exercise is
   * solved all the same, but it is not counted as solved at the first try.
   */
  answerShown?: boolean;
}

/** The child made a move. Does nothing unless an exercise is waiting for one. */
export function submitMove(
  state: LessonState,
  lesson: Lesson,
  uci: string,
  { answerShown = false }: SubmitOptions = {},
): LessonState {
  if (state.phase !== 'asking' && state.phase !== 'retry') return state;
  if (!isAccepted(currentExercise(state, lesson), uci)) {
    return { ...state, phase: 'retry', missed: true };
  }
  const first = !state.missed && !answerShown;
  return { ...state, phase: 'solved', correct: state.correct + (first ? 1 : 0) };
}

/** From a solved exercise to the next one, or to the end. Does nothing in any other phase. */
export function next(state: LessonState, lesson: Lesson): LessonState {
  if (state.phase !== 'solved') return state;
  const index = state.index + 1;
  if (index >= lesson.exercises.length) return { ...state, index, phase: 'finished' };
  return { ...state, index, phase: 'asking', missed: false };
}

export function lessonResult(state: LessonState): LessonResult {
  return {
    correct: state.correct,
    total: state.total,
    passed: isPassed(state.correct, state.total),
  };
}
