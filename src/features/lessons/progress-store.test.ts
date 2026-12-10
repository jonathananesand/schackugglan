import { IDBFactory } from 'fake-indexeddb';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { openDb, StorageError } from '../../storage/db';
import { listProgress } from '../../storage/progress-repo';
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
});
