import 'fake-indexeddb/auto';
import { act, render, screen, waitFor } from '@testing-library/react';
import { IDBFactory } from 'fake-indexeddb';
import { MemoryRouter, Route, Routes } from 'react-router';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { openDb } from '../../storage/db';
import { listProgress } from '../../storage/progress-repo';
import { stages } from '../../content/stages';
import { listStickers } from '../../storage/stickers-repo';
import * as award from '../stickers/award';
import { useProfiles } from '../profiles/profiles-store';
import { useStickers } from '../stickers/stickers-store';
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
  useStickers.reset();
  runnerProps = undefined;
});

function open(lessonId = 'fixture-lesson') {
  render(
    <MemoryRouter initialEntries={[`/lessons/${lessonId}`]}>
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

  describe('stickers', () => {
    const first = stages[0]!.lessons[0]!.id;
    // Saving goes through the database: allow for a busy machine when all the tests run at once.
    const SLOW = { timeout: 5000 };

    it('gives the playing profile the stickers a completed lesson earns, and hands them to the end screen', async () => {
      await useProfiles.getState().load();
      const created = await useProfiles.getState().create({ name: 'Astrid', animal: 'katt' });
      if (!created.ok) throw new Error('no profile');
      open(first);
      expect(runnerProps?.earnedStickers ?? []).toEqual([]);

      await act(async () => {
        runnerProps!.onComplete!({ ...finished(5, 5), lessonId: first });
      });

      await waitFor(
        () => expect(runnerProps?.earnedStickers).toEqual(['first-lesson', 'first-three-stars']),
        SLOW,
      );
      const db = await openDb();
      expect((await listStickers(db, created.profile.id)).map((s) => s.stickerId).sort()).toEqual([
        'first-lesson',
        'first-three-stars',
      ]);
      db.close();
    });

    it('celebrates a sticker once: doing the lesson again earns nothing new', async () => {
      await useProfiles.getState().load();
      await useProfiles.getState().create({ name: 'Astrid', animal: 'katt' });
      open(first);
      await act(async () => {
        runnerProps!.onComplete!({ ...finished(5, 5), lessonId: first });
      });
      await waitFor(() => expect(runnerProps?.earnedStickers).toHaveLength(2), SLOW);
      const awarding = vi.spyOn(award, 'awardEarned');
      await act(async () => {
        runnerProps!.onComplete!({ ...finished(5, 5), lessonId: first });
      });
      // The screen shows [] while it saves, so that alone does not say it is done: wait for the
      // award itself. Left running, it would reach into the next test's stores.
      await waitFor(() => expect(awarding).toHaveBeenCalledTimes(1), SLOW);
      await act(async () => {
        await awarding.mock.results[0]!.value;
      });
      expect(runnerProps?.earnedStickers).toEqual([]);
      awarding.mockRestore();
    });

    it('keeps them for this visit when nobody has been chosen', async () => {
      open(first);
      await act(async () => {
        runnerProps!.onComplete!({ ...finished(4, 5), lessonId: first });
      });
      await waitFor(() => expect(runnerProps?.earnedStickers).toEqual(['first-lesson']), SLOW);
      expect(useStickers.getState().profileId).toBeNull();
    });
  });
});
