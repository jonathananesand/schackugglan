import 'fake-indexeddb/auto';
import { act, render, screen, waitFor } from '@testing-library/react';
import { IDBFactory } from 'fake-indexeddb';
import { MemoryRouter, Route, Routes } from 'react-router';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { openDb } from '../../storage/db';
import { listProgress } from '../../storage/progress-repo';
import { useProfiles } from '../profiles/profiles-store';
import { LessonScreen } from './LessonScreen';
import { useProgress } from './progress-store';
import type { LessonRunnerProps } from './LessonRunner';

// The runner is tested on its own. Here it only reports a finished lesson.
let runnerProps: LessonRunnerProps | undefined;
vi.mock('./LessonRunner', () => ({
  LessonRunner: (props: LessonRunnerProps) => {
    runnerProps = props;
    return <p>runner for {props.lesson.id}</p>;
  },
}));

beforeEach(() => {
  globalThis.indexedDB = new IDBFactory();
  localStorage.clear();
  useProfiles.reset();
  useProgress.reset();
  runnerProps = undefined;
});

function open() {
  render(
    <MemoryRouter initialEntries={['/lessons/fixture-lesson']}>
      <Routes>
        <Route path="/lessons/:id" element={<LessonScreen />} />
      </Routes>
    </MemoryRouter>,
  );
}

const finished = (correct: number, total: number) => ({
  lessonId: 'fixture-lesson',
  correct,
  total,
  passed: true,
});

describe('LessonScreen and progress', () => {
  it('leads back to the path when the lesson is left', () => {
    open();
    expect(screen.getByText('runner for fixture-lesson')).toBeInTheDocument();
    expect(runnerProps?.leaveTo).toBe('/lessons');
  });

  it('records the stars for the playing profile when a lesson is completed', async () => {
    await useProfiles.getState().load();
    const created = await useProfiles.getState().create({ name: 'Astrid', animal: 'katt' });
    if (!created.ok) throw new Error('no profile');
    open();

    await act(async () => {
      runnerProps!.onComplete!(finished(5, 5));
    });

    await waitFor(() =>
      expect(useProgress.getState().done).toEqual({ 'fixture-lesson': { stars: 3 } }),
    );
    const db = await openDb();
    await waitFor(async () =>
      expect(await listProgress(db, created.profile.id)).toEqual([
        expect.objectContaining({ lessonId: 'fixture-lesson', stars: 3 }),
      ]),
    );
    db.close();
  });

  it('keeps the best result when the lesson is done again with fewer stars', async () => {
    await useProfiles.getState().load();
    await useProfiles.getState().create({ name: 'Astrid', animal: 'katt' });
    open();
    await act(async () => {
      runnerProps!.onComplete!(finished(5, 5));
    });
    await act(async () => {
      runnerProps!.onComplete!(finished(4, 5));
    });
    await waitFor(() =>
      expect(useProgress.getState().done['fixture-lesson']).toEqual({ stars: 3 }),
    );
  });

  it('still counts the lesson for this visit when nobody has been chosen', async () => {
    open();
    await act(async () => {
      runnerProps!.onComplete!(finished(4, 5));
    });
    await waitFor(() =>
      expect(useProgress.getState().done).toEqual({ 'fixture-lesson': { stars: 2 } }),
    );
  });
});
