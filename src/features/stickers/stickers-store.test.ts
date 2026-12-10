import { IDBFactory } from 'fake-indexeddb';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { openDb, StorageError } from '../../storage/db';
import { awardStickers, deleteStickersFor, listStickers } from '../../storage/stickers-repo';
import { createStickersStore } from './stickers-store';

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

describe('the stickers store', () => {
  it('starts with nothing earned', () => {
    const store = createStickersStore({ open });
    expect(store.getState().owned).toEqual([]);
    expect(store.getState().status).toBe('idle');
  });

  it('loads what a profile has earned', async () => {
    const first = createStickersStore({ open });
    await first.getState().award(1, ['first-lesson', 'stage-stage1']);
    const second = createStickersStore({ open });
    await second.getState().load(1);
    expect(second.getState().status).toBe('ready');
    // In the order of the sticker book, not of the ids in the database.
    expect(second.getState().owned).toEqual(['stage-stage1', 'first-lesson']);
  });

  it('says which stickers are new, and has them at once and saved when the promise is done', async () => {
    const store = createStickersStore({ open });
    await store.getState().load(1);
    const awarding = store.getState().award(1, ['first-lesson']);
    expect(store.getState().owned).toEqual(['first-lesson']);
    expect(await awarding).toEqual(['first-lesson']);
    expect(await listStickers(await open(), 1)).toEqual([
      expect.objectContaining({ stickerId: 'first-lesson' }),
    ]);
    expect(store.getState().unsaved).toBe(false);
  });

  it('only says a sticker is new the first time', async () => {
    const store = createStickersStore({ open });
    expect(await store.getState().award(1, ['first-lesson'])).toEqual(['first-lesson']);
    expect(await store.getState().award(1, ['first-lesson', 'first-game'])).toEqual(['first-game']);
    expect(await store.getState().award(1, ['first-lesson', 'first-game'])).toEqual([]);
    expect(store.getState().owned).toEqual(['first-lesson', 'first-game']);
  });

  it('does not remember a sticker that earned() did not give this time: nothing is taken back', async () => {
    const store = createStickersStore({ open });
    await store.getState().award(1, ['first-lesson', 'stage-stage1']);
    await store.getState().award(1, ['first-lesson']);
    expect(store.getState().owned).toEqual(['stage-stage1', 'first-lesson']);
  });

  it('ignores an id that is not a sticker', async () => {
    const store = createStickersStore({ open });
    expect(await store.getState().award(1, ['no-such-sticker'])).toEqual([]);
    expect(store.getState().owned).toEqual([]);
    expect(await listStickers(await open(), 1)).toEqual([]);
  });

  it('does not mix one profile with another when the profile changes', async () => {
    const store = createStickersStore({ open });
    await store.getState().award(1, ['first-lesson']);
    await store.getState().load(2);
    expect(store.getState().owned).toEqual([]);
    expect(await store.getState().award(2, ['first-lesson'])).toEqual(['first-lesson']);
    await store.getState().load(1);
    expect(store.getState().owned).toEqual(['first-lesson']);
  });

  it('awards a profile that was not loaded yet, without losing what it had', async () => {
    const earlier = createStickersStore({ open });
    await earlier.getState().award(1, ['first-lesson']);
    const store = createStickersStore({ open });
    expect(await store.getState().award(1, ['first-lesson', 'first-game'])).toEqual(['first-game']);
    expect(store.getState().owned).toEqual(['first-lesson', 'first-game']);
  });

  it('keeps stickers for the session when nobody is playing, without saving them', async () => {
    const store = createStickersStore({ open });
    await store.getState().load(null);
    expect(await store.getState().award(null, ['first-game'])).toEqual(['first-game']);
    expect(store.getState().owned).toEqual(['first-game']);
    await store.getState().load(null);
    expect(store.getState().owned).toEqual(['first-game']);
    expect(await listStickers(await open(), 0)).toEqual([]);
  });

  it('still counts the sticker, and says it was not saved, when storage fails', async () => {
    const store = createStickersStore({
      open: () => Promise.reject(new StorageError('unavailable')),
    });
    await store.getState().load(1);
    expect(store.getState().status).toBe('ready');
    expect(store.getState().unsaved).toBe(true);
    expect(await store.getState().award(1, ['first-lesson'])).toEqual(['first-lesson']);
    expect(store.getState().owned).toEqual(['first-lesson']);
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
      const earlier = createStickersStore({ open });
      await earlier.getState().award(1, ['first-lesson']);
      const { state, open: flakyOpen } = flaky();
      const store = createStickersStore({ open: flakyOpen });
      await store.getState().load(1);
      expect(store.getState().unsaved).toBe(true);
      expect(store.getState().owned).toEqual([]);

      state.broken = false;
      await store.getState().load(1);
      expect(store.getState().owned).toEqual(['first-lesson']);
      expect(store.getState().unsaved).toBe(false);
    });

    it('keeps what was awarded meanwhile, and still says it was not saved', async () => {
      const earlier = createStickersStore({ open });
      await earlier.getState().award(1, ['first-lesson']);
      const { state, open: flakyOpen } = flaky();
      const store = createStickersStore({ open: flakyOpen });
      await store.getState().load(1);
      await store.getState().award(1, ['first-game']);
      state.broken = false;
      await store.getState().load(1);
      expect(store.getState().owned).toEqual(['first-lesson', 'first-game']);
      expect(store.getState().unsaved).toBe(true);
    });

    it('does not read again after a read that worked', async () => {
      const store = createStickersStore({ open });
      await store.getState().load(1);
      const other = createStickersStore({ open });
      await other.getState().award(1, ['first-lesson']);
      await store.getState().load(1);
      expect(store.getState().owned).toEqual([]);
    });
  });

  it('does not put a sticker into another profile that was loaded while it waited', async () => {
    const store = createStickersStore({ open });
    const awarding = store.getState().award(1, ['first-lesson']);
    await store.getState().load(null);
    await awarding;
    expect(store.getState().profileId).toBeNull();
    expect(store.getState().owned).toEqual([]);
    // It is still saved, for the profile that earned it.
    expect(await listStickers(await open(), 1)).toEqual([
      expect.objectContaining({ stickerId: 'first-lesson' }),
    ]);
  });

  describe('clearing a profile', () => {
    it('empties the loaded profile at once and in storage, and leaves the other profile alone', async () => {
      const store = createStickersStore({ open });
      await store.getState().award(2, ['first-game']);
      await store.getState().award(1, ['first-lesson', 'stage-stage1']);

      expect(await store.getState().clear(1)).toBe(true);

      expect(store.getState().owned).toEqual([]);
      expect(store.getState().profileId).toBe(1);
      expect(store.getState().status).toBe('ready');
      expect(await listStickers(await open(), 1)).toEqual([]);
      const reread = createStickersStore({ open });
      await reread.getState().load(2);
      expect(reread.getState().owned).toEqual(['first-game']);
    });

    it('does not touch what is shown for another profile', async () => {
      const store = createStickersStore({ open });
      await store.getState().award(1, ['first-lesson']);
      await store.getState().award(2, ['first-game']);
      await store.getState().load(2);
      expect(await store.getState().clear(1)).toBe(true);
      expect(store.getState().owned).toEqual(['first-game']);
    });

    it('lets the profile earn the same sticker again, as new', async () => {
      const store = createStickersStore({ open });
      await store.getState().award(1, ['first-lesson']);
      await store.getState().clear(1);
      expect(await store.getState().award(1, ['first-lesson'])).toEqual(['first-lesson']);
    });

    it('says no and changes nothing when storage fails', async () => {
      const earlier = createStickersStore({ open });
      await earlier.getState().award(1, ['first-lesson']);
      const store = createStickersStore({
        open: () => Promise.reject(new StorageError('unavailable')),
      });
      await store.getState().award(1, ['first-game']);
      expect(await store.getState().clear(1)).toBe(false);
      expect(store.getState().owned).toEqual(['first-game']);
      expect(await listStickers(await open(), 1)).toHaveLength(1);
    });
  });
});

describe('reload', () => {
  it('reads again what is in storage, also when another page or a restore changed it', async () => {
    const store = createStickersStore({ open });
    await store.getState().award(1, ['first-lesson']);
    await deleteStickersFor(await open(), 1);
    await awardStickers(await open(), 1, ['stage-stage1']);
    expect(store.getState().owned).toEqual(['first-lesson']);
    await store.getState().reload();
    expect(store.getState()).toMatchObject({
      status: 'ready',
      owned: ['stage-stage1'],
      unsaved: false,
    });
  });

  it('does nothing before anything was loaded', async () => {
    const store = createStickersStore({ open });
    await store.getState().reload();
    expect(store.getState().status).toBe('idle');
  });
});
