import { describe, expect, it } from 'vitest';
import type { OwlMood } from '../../components/Owl';
import type { LessonPhase } from './lesson-state';
import { moodForLesson } from './lesson-mood';

const PHASES: LessonPhase[] = ['asking', 'retry', 'solved', 'finished'];

describe('moodForLesson', () => {
  it('is neutral while a move is waited for', () => {
    expect(moodForLesson({ phase: 'asking', passed: false, hintShown: false })).toBe('neutral');
  });

  it('is glad about a right move', () => {
    expect(moodForLesson({ phase: 'solved', passed: false, hintShown: false })).toBe('glad');
  });

  it('cheers when the lesson is finished', () => {
    expect(moodForLesson({ phase: 'finished', passed: true, hintShown: false })).toBe('hurra');
  });

  it('is glad, not sad, about a lesson to do once more', () => {
    expect(moodForLesson({ phase: 'finished', passed: false, hintShown: false })).toBe('glad');
  });

  it('thinks along while a hint is shown', () => {
    expect(moodForLesson({ phase: 'asking', passed: false, hintShown: true })).toBe('tanker');
    expect(moodForLesson({ phase: 'retry', passed: false, hintShown: true })).toBe('tanker');
  });

  it('stays calm after another move than the answer: neutral, never oj', () => {
    expect(moodForLesson({ phase: 'retry', passed: false, hintShown: false })).toBe('neutral');
  });

  it('never says oj, in any phase', () => {
    const moods = new Set<OwlMood>();
    for (const phase of PHASES)
      for (const passed of [true, false])
        for (const hintShown of [true, false])
          moods.add(moodForLesson({ phase, passed, hintShown }));
    expect(moods).not.toContain('oj');
  });
});
