import { IDBFactory } from 'fake-indexeddb';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { openDb, StorageError } from '../../storage/db';
import { deleteProgressFor, listProgress, saveLessonProgress } from '../../storage/progress-repo';
import { createProgressStore } from './progress-store';

let factory: IDBFactory;
let opened: IDBDatabase[];
const open = async () => {
  const db = await openDb({ factory });
  opened.push(db);
  return db;
};
beforeEach(() => {
  factory = new IDBFactory();
  opened = [];
});
afterEach(() => opened.forEach((db) => db.close()));

describe('the progress store', () => {
  it('starts with nothing done', () => {
    const store = createProgressStore({ open });
    expect(store.getState().done).toEqual({});
    expect(store.getState().status).toBe('idle');
  });

  it('loads what a profile has done', async () => {
    const first = createProgressStore({ open });
    await first.getState().complete(1, 'a', 2);
    const second = createProgressStore({ open });
    await second.getState().load(1);
    expect(second.getState().status).toBe('ready');
    expect(second.getState().done).toEqual({ a: { stars: 2 } });
  });

  it('shows a lesson as done at once, and has saved it when the promise is done', async () => {
    const store = createProgressStore({ open });
    await store.getState().load(1);
    const saving = store.getState().complete(1, 'a', 3);
    expect(store.getState().done).toEqual({ a: { stars: 3 } });
    await saving;
    expect(await listProgress(await open(), 1)).toEqual([
      expect.objectContaining({ lessonId: 'a', stars: 3 }),
    ]);
    expect(store.getState().unsaved).toBe(false);
  });

  it('keeps the best stars when a lesson is done again with fewer', async () => {
    const store = createProgressStore({ open });
    await store.getState().complete(1, 'a', 3);
    await store.getState().complete(1, 'a', 1);
    expect(store.getState().done.a).toEqual({ stars: 3 });
  });

  it('does not mix one profile with another when the profile changes', async () => {
    const store = createProgressStore({ open });
    await store.getState().complete(1, 'a', 3);
    await store.getState().load(2);
    expect(store.getState().done).toEqual({});
    await store.getState().complete(2, 'b', 1);
    await store.getState().load(1);
    expect(store.getState().done).toEqual({ a: { stars: 3 } });
  });

  it('completes a lesson for a profile that was not loaded yet, without losing what it had', async () => {
    const earlier = createProgressStore({ open });
    await earlier.getState().complete(1, 'a', 3);
    const store = createProgressStore({ open });
    await store.getState().complete(1, 'b', 1);
    expect(store.getState().done).toEqual({ a: { stars: 3 }, b: { stars: 1 } });
  });

  it('keeps progress for the session when nobody is playing, without saving it', async () => {
    const store = createProgressStore({ open });
    await store.getState().load(null);
    await store.getState().complete(null, 'a', 2);
    expect(store.getState().done).toEqual({ a: { stars: 2 } });
    // Asking again for the same nobody does not wipe it.
    await store.getState().load(null);
    expect(store.getState().done).toEqual({ a: { stars: 2 } });
    expect(await listProgress(await open(), 0)).toEqual([]);
  });

  it('still counts the lesson, and says it was not saved, when storage fails', async () => {
    const store = createProgressStore({
      open: () => Promise.reject(new StorageError('unavailable')),
    });
    await store.getState().load(1);
    expect(store.getState().status).toBe('ready');
    expect(store.getState().unsaved).toBe(true);
    await store.getState().complete(1, 'a', 3);
    expect(store.getState().done).toEqual({ a: { stars: 3 } });
    expect(store.getState().unsaved).toBe(true);
  });
  describe('after a failed read', () => {
    /** An `open` that fails while `broken` is set. */
    function flaky() {
      const state = { broken: true };
      return {
        state,
        open: () => (state.broken ? Promise.reject(new StorageError('unavailable')) : open()),
      };
    }

    it('reads again at the next load for the same profile, and then has what was saved', async () => {
      const earlier = createProgressStore({ open });
      await earlier.getState().complete(1, 'a', 2);
      const { state, open: flakyOpen } = flaky();
      const store = createProgressStore({ open: flakyOpen });
      await store.getState().load(1);
      expect(store.getState().unsaved).toBe(true);
      expect(store.getState().done).toEqual({});

      state.broken = false;
      await store.getState().load(1);
      expect(store.getState().status).toBe('ready');
      expect(store.getState().done).toEqual({ a: { stars: 2 } });
      expect(store.getState().unsaved).toBe(false);
    });

    it('keeps trying at each load while storage still fails', async () => {
      const earlier = createProgressStore({ open });
      await earlier.getState().complete(1, 'a', 2);
      const { state, open: flakyOpen } = flaky();
      const store = createProgressStore({ open: flakyOpen });
      await store.getState().load(1);
      await store.getState().load(1);
      expect(store.getState().unsaved).toBe(true);
      state.broken = false;
      await store.getState().load(1);
      expect(store.getState().done).toEqual({ a: { stars: 2 } });
    });

    it('keeps what was completed meanwhile, and still says it was not saved', async () => {
      const earlier = createProgressStore({ open });
      await earlier.getState().complete(1, 'a', 2);
      const { state, open: flakyOpen } = flaky();
      const store = createProgressStore({ open: flakyOpen });
      await store.getState().load(1);
      await store.getState().complete(1, 'b', 3);
      state.broken = false;
      await store.getState().load(1);
      expect(store.getState().done).toEqual({ a: { stars: 2 }, b: { stars: 3 } });
      expect(store.getState().unsaved).toBe(true);
    });

    it('does not read again after a read that worked', async () => {
      const store = createProgressStore({ open });
      await store.getState().load(1);
      // Something else writes to the database; a second load of the same profile is not a new read.
      const other = createProgressStore({ open });
      await other.getState().complete(1, 'a', 2);
      await store.getState().load(1);
      expect(store.getState().done).toEqual({});
    });
  });

  it('does not write a completed lesson into another profile that was loaded while it waited', async () => {
    const store = createProgressStore({ open });
    const completing = store.getState().complete(1, 'a', 3);
    // Nobody has nothing to read, so this is ready before the read for profile 1 is back.
    await store.getState().load(null);
    await completing;
    expect(store.getState().profileId).toBeNull();
    expect(store.getState().done).toEqual({});
    // It is still saved, for the profile that did it.
    expect(await listProgress(await open(), 1)).toEqual([
      expect.objectContaining({ lessonId: 'a', stars: 3 }),
    ]);
  });

  describe('clearing a profile', () => {
    it('empties the loaded profile at once and in storage, and leaves the other profile alone', async () => {
      const store = createProgressStore({ open });
      await store.getState().complete(2, 'a', 3);
      await store.getState().complete(1, 'a', 2);
      await store.getState().complete(1, 'b', 1);

      expect(await store.getState().clear(1)).toBe(true);

      expect(store.getState().done).toEqual({});
      expect(store.getState().profileId).toBe(1);
      expect(store.getState().status).toBe('ready');
      expect(await listProgress(await open(), 1)).toEqual([]);
      const reread = createProgressStore({ open });
      await reread.getState().load(2);
      expect(reread.getState().done).toEqual({ a: { stars: 3 } });
    });

    it('does not touch what is shown for another profile', async () => {
      const store = createProgressStore({ open });
      await store.getState().complete(1, 'a', 2);
      await store.getState().complete(2, 'a', 3);
      await store.getState().load(2);
      expect(await store.getState().clear(1)).toBe(true);
      expect(store.getState().done).toEqual({ a: { stars: 3 } });
      await store.getState().load(1);
      expect(store.getState().done).toEqual({});
    });

    it('lets the profile earn stars again afterwards', async () => {
      const store = createProgressStore({ open });
      await store.getState().complete(1, 'a', 3);
      await store.getState().clear(1);
      await store.getState().complete(1, 'a', 1);
      expect(store.getState().done).toEqual({ a: { stars: 1 } });
    });

    it('says no and keeps what was shown when storage fails', async () => {
      const earlier = createProgressStore({ open });
      await earlier.getState().complete(1, 'a', 2);
      const store = createProgressStore({
        open: () => Promise.reject(new StorageError('unavailable')),
      });
      await store.getState().complete(1, 'b', 1);
      expect(await store.getState().clear(1)).toBe(false);
      expect(store.getState().done).toEqual({ b: { stars: 1 } });
      expect(await listProgress(await open(), 1)).toHaveLength(1);
    });

    it('clears the "not saved" notice, since nothing is left to save', async () => {
      const state = { broken: true };
      const store = createProgressStore({
        open: () => (state.broken ? Promise.reject(new StorageError('unavailable')) : open()),
      });
      await store.getState().complete(1, 'a', 2);
      expect(store.getState().unsaved).toBe(true);
      state.broken = false;
      expect(await store.getState().clear(1)).toBe(true);
      expect(store.getState().unsaved).toBe(false);
      expect(store.getState().done).toEqual({});
    });
  });
});

describe('reload', () => {
  it('reads again what is in storage, also when another page or a restore changed it', async () => {
    const store = createProgressStore({ open });
    await store.getState().complete(1, 'a', 2);
    await deleteProgressFor(await open(), 1);
    await saveLessonProgress(await open(), 1, 'c', 1);
    expect(store.getState().done).toEqual({ a: { stars: 2 } });
    await store.getState().reload();
    expect(store.getState()).toMatchObject({
      status: 'ready',
      done: { c: { stars: 1 } },
      unsaved: false,
    });
  });

  it('does nothing before anything was loaded', async () => {
    const store = createProgressStore({ open });
    await store.getState().reload();
    expect(store.getState().status).toBe('idle');
  });
});
