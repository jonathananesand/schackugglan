import { describe, expect, it } from 'vitest';
import { fixtureLesson } from '../../content/fixtures';
import {
  currentExercise,
  isAccepted,
  isPassed,
  lessonResult,
  next,
  startLesson,
  submitMove,
} from './lesson-state';

const [find, capture, escape] = fixtureLesson.exercises;
// A lesson of three exercises: the findMove, captureFree and escapeAttack ones.
const lesson = { ...fixtureLesson, exercises: [find!, capture!, escape!] };

/** Plays a lesson through: one entry per exercise, the moves tried in order (the last must be right). */
function play(attempts: string[][], opts?: { answerShown?: boolean[] }) {
  let state = startLesson(lesson);
  attempts.forEach((moves, i) => {
    for (const move of moves) {
      state = submitMove(state, lesson, move, { answerShown: opts?.answerShown?.[i] });
    }
    state = next(state, lesson);
  });
  return state;
}

describe('isAccepted', () => {
  it('takes any of the accepted moves, and nothing else', () => {
    expect(isAccepted(find!, 'e2e4')).toBe(true);
    expect(isAccepted(find!, 'd2d4')).toBe(true);
    expect(isAccepted(find!, 'a2a3')).toBe(false);
  });

  it('knows a promotion piece', () => {
    const promote = { ...find!, acceptedMoves: ['a7a8q'] };
    expect(isAccepted(promote, 'a7a8q')).toBe(true);
    expect(isAccepted(promote, 'a7a8n')).toBe(false);
    expect(isAccepted(promote, 'a7a8')).toBe(false);
  });
});

describe('lesson state: one exercise', () => {
  it('starts on the first exercise, waiting for a move', () => {
    const state = startLesson(lesson);
    expect(state.phase).toBe('asking');
    expect(currentExercise(state, lesson)).toBe(find);
  });

  it('an accepted move solves it', () => {
    const state = submitMove(startLesson(lesson), lesson, 'e2e4');
    expect(state.phase).toBe('solved');
  });

  it('another move asks to try again, as often as the child likes, and the exercise stays', () => {
    let state = startLesson(lesson);
    for (const move of ['a2a3', 'b2b3', 'h2h3', 'g2g3', 'a2a4']) {
      state = submitMove(state, lesson, move);
      expect(state.phase).toBe('retry');
      expect(currentExercise(state, lesson)).toBe(find);
    }
    expect(submitMove(state, lesson, 'd2d4').phase).toBe('solved');
  });

  it('ignores a move once the exercise is solved', () => {
    const solved = submitMove(startLesson(lesson), lesson, 'e2e4');
    expect(submitMove(solved, lesson, 'a2a3')).toBe(solved);
  });

  it('moves on only from a solved exercise', () => {
    const asking = startLesson(lesson);
    expect(next(asking, lesson)).toBe(asking);
    const retry = submitMove(asking, lesson, 'a2a3');
    expect(next(retry, lesson)).toBe(retry);
  });

  it('goes to the next exercise, and finishes after the last', () => {
    const state = play([['e2e4'], ['b2d4']]);
    expect(state.phase).toBe('asking');
    expect(currentExercise(state, lesson)).toBe(escape);
    const done = next(submitMove(state, lesson, 'd4b5'), lesson);
    expect(done.phase).toBe('finished');
  });
});

describe('completion', () => {
  it('counts an exercise as correct when it is solved at the first try', () => {
    const state = play([['e2e4'], ['b2d4'], ['d4b5']]);
    expect(lessonResult(state)).toEqual({ correct: 3, total: 3, passed: true });
  });

  it('does not count an exercise that needed another try, but still gets through it', () => {
    const state = play([['a2a3', 'e2e4'], ['b2d4'], ['d4b5']]);
    expect(state.phase).toBe('finished');
    expect(lessonResult(state)).toEqual({ correct: 2, total: 3, passed: false });
  });

  it('does not count an exercise whose answer was shown by a hint', () => {
    const state = play([['e2e4'], ['b2d4'], ['d4b5']], { answerShown: [false, true, false] });
    expect(lessonResult(state).correct).toBe(2);
  });

  it('passes from 80 percent', () => {
    expect(isPassed(4, 5)).toBe(true);
    expect(isPassed(5, 5)).toBe(true);
    expect(isPassed(3, 5)).toBe(false);
    expect(isPassed(8, 10)).toBe(true);
    expect(isPassed(7, 10)).toBe(false);
  });

  it('wants all of a three-exercise lesson right at the first try, since two of three is under 80 percent', () => {
    expect(isPassed(3, 3)).toBe(true);
    expect(isPassed(2, 3)).toBe(false);
  });

  it('is never passed for a lesson without exercises', () => {
    expect(isPassed(0, 0)).toBe(false);
  });

  it('starting over counts nothing', () => {
    play([['a2a3', 'e2e4'], ['b2d4'], ['d4b5']]);
    const again = startLesson(lesson);
    expect(lessonResult(again).correct).toBe(0);
    expect(again.phase).toBe('asking');
  });
});
