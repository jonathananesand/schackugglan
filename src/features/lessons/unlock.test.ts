import { describe, expect, it } from 'vitest';
import type { Lesson, Stage } from '../../content/types';
import { nextLessonId, pathStatus, starsFor } from './unlock';

const lesson = (id: string): Lesson => ({ id, titleKey: `t.${id}`, exercises: [] });
const stage = (id: string, ...lessons: string[]): Stage => ({
  id,
  titleKey: `t.${id}`,
  lessons: lessons.map(lesson),
});

describe('starsFor', () => {
  it('gives no stars for a lesson that has to be done again', () => {
    expect(starsFor({ correct: 3, total: 5 })).toBe(0);
    expect(starsFor({ correct: 0, total: 5 })).toBe(0);
  });

  it('gives one star for completing it, with more than one slip', () => {
    expect(starsFor({ correct: 8, total: 10 })).toBe(1);
    expect(starsFor({ correct: 12, total: 15 })).toBe(1);
  });

  it('gives two stars for one slip at most', () => {
    expect(starsFor({ correct: 4, total: 5 })).toBe(2);
    expect(starsFor({ correct: 9, total: 10 })).toBe(2);
  });

  it('gives three stars for every exercise at the first try', () => {
    expect(starsFor({ correct: 5, total: 5 })).toBe(3);
    expect(starsFor({ correct: 1, total: 1 })).toBe(3);
  });

  it('gives nothing for an empty lesson', () => {
    expect(starsFor({ correct: 0, total: 0 })).toBe(0);
  });
});

describe('pathStatus', () => {
  const stages = [stage('a', 'a1', 'a2'), stage('b', 'b1'), stage('c', 'c1')];

  it('lists every stage and lesson, in order, whatever is done: nothing is shut', () => {
    const status = pathStatus(stages, {});
    expect(status.map((s) => s.stage.id)).toEqual(['a', 'b', 'c']);
    expect(status.flatMap((s) => s.lessons.map((l) => l.lesson.id))).toEqual([
      'a1',
      'a2',
      'b1',
      'c1',
    ]);
    expect(status.every((s) => s.lessons.every((l) => !l.done))).toBe(true);
  });

  it('marks a lesson as done without touching the others, even in a later stage', () => {
    const status = pathStatus(stages, { c1: { stars: 3 } });
    expect(status.flatMap((s) => s.lessons.map((l) => l.done))).toEqual([
      false,
      false,
      false,
      true,
    ]);
  });

  it('shows the stars of a done lesson, and null for one that is not done', () => {
    const status = pathStatus(stages, { a1: { stars: 2 } });
    expect(status[0]!.lessons.map((l) => l.stars)).toEqual([2, null]);
  });

  it('counts a lesson with 0 stars (done without stars) as done', () => {
    const status = pathStatus(stages, { a1: { stars: 0 }, a2: { stars: 0 } });
    expect(status[0]!.lessons.every((l) => l.done)).toBe(true);
    expect(status[0]!.lessons.map((l) => l.stars)).toEqual([0, 0]);
  });

  it('keeps a stage with no lessons', () => {
    const status = pathStatus([stage('a', 'a1'), stage('empty'), stage('b', 'b1')], {});
    expect(status.map((s) => s.lessons.length)).toEqual([1, 0, 1]);
  });

  it('ignores progress for lessons that are not on the path', () => {
    const status = pathStatus(stages, { gone: { stars: 3 } });
    expect(status.every((s) => s.lessons.every((l) => !l.done))).toBe(true);
  });

  it('is empty for no stages', () => {
    expect(pathStatus([], {})).toEqual([]);
  });
});

describe('nextLessonId', () => {
  const stages = [stage('a', 'a1', 'a2'), stage('b', 'b1')];

  it('is the first lesson that is not done, in path order', () => {
    expect(nextLessonId(pathStatus(stages, {}))).toBe('a1');
    expect(nextLessonId(pathStatus(stages, { a1: { stars: 3 } }))).toBe('a2');
    expect(nextLessonId(pathStatus(stages, { a1: { stars: 3 }, a2: { stars: 1 } }))).toBe('b1');
  });

  it('is nothing when everything is done', () => {
    const done = { a1: { stars: 3 }, a2: { stars: 3 }, b1: { stars: 3 } };
    expect(nextLessonId(pathStatus(stages, done))).toBeUndefined();
  });
});
