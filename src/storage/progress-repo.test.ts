import { IDBFactory } from 'fake-indexeddb';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { openDb } from './db';
import { MIGRATIONS } from './migrations';
import { createProfile, deleteProfile } from './profiles-repo';
import { deleteProgressFor, listProgress, saveLessonProgress } from './progress-repo';
import { CURRENT_VERSION } from './schema';

let factory: IDBFactory;
let db: IDBDatabase;
beforeEach(async () => {
  factory = new IDBFactory();
  db = await openDb({ factory });
});
afterEach(() => {
  db.close();
  vi.useRealTimers();
});

describe('progress', () => {
  it("deleteProgressFor clears one profile's lessons and leaves the others alone", async () => {
    await saveLessonProgress(db, 1, 'a', 3);
    await saveLessonProgress(db, 1, 'b', 1);
    const other = await saveLessonProgress(db, 2, 'a', 2);
    await deleteProgressFor(db, 1);
    expect(await listProgress(db, 1)).toEqual([]);
    expect(await listProgress(db, 2)).toEqual([other]);
  });

  it('deleteProgressFor does nothing for a profile with no progress, and the profile itself stays', async () => {
    const astrid = await createProfile(db, { name: 'Astrid', animal: 'fox' });
    await saveLessonProgress(db, 2, 'a', 2);
    await deleteProgressFor(db, astrid.id);
    expect(await listProgress(db, 2)).toHaveLength(1);
    const read = db.transaction('profiles', 'readonly').objectStore('profiles').get(astrid.id);
    await new Promise((resolve) => (read.onsuccess = resolve));
    expect(read.result).toEqual(astrid);
  });

  it('starts empty', async () => {
    expect(await listProgress(db, 1)).toEqual([]);
  });

  it('saves a lesson with its stars and the time, and reads it back', async () => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(1_700_000_000_000);
    const saved = await saveLessonProgress(db, 1, 'stage1-a', 2);
    expect(saved).toEqual({
      profileId: 1,
      lessonId: 'stage1-a',
      stars: 2,
      completedAt: 1_700_000_000_000,
    });
    expect(await listProgress(db, 1)).toEqual([saved]);
  });

  it('keeps the best result: doing a lesson again never takes a star away', async () => {
    await saveLessonProgress(db, 1, 'a', 3);
    const again = await saveLessonProgress(db, 1, 'a', 1);
    expect(again.stars).toBe(3);
    expect((await listProgress(db, 1))[0]!.stars).toBe(3);
  });

  it('adds a star when a later try is better, and keeps when it was first completed', async () => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(1000);
    await saveLessonProgress(db, 1, 'a', 1);
    vi.setSystemTime(2000);
    const better = await saveLessonProgress(db, 1, 'a', 3);
    expect(better).toEqual({ profileId: 1, lessonId: 'a', stars: 3, completedAt: 1000 });
  });

  it('keeps one profile apart from another', async () => {
    await saveLessonProgress(db, 1, 'a', 3);
    await saveLessonProgress(db, 2, 'a', 1);
    await saveLessonProgress(db, 2, 'b', 2);
    expect((await listProgress(db, 1)).map((p) => [p.lessonId, p.stars])).toEqual([['a', 3]]);
    expect((await listProgress(db, 2)).map((p) => [p.lessonId, p.stars])).toEqual([
      ['a', 1],
      ['b', 2],
    ]);
  });

  it('can save a lesson as done without stars (the placement check)', async () => {
    await saveLessonProgress(db, 1, 'a', 0);
    expect(await listProgress(db, 1)).toEqual([
      expect.objectContaining({ lessonId: 'a', stars: 0 }),
    ]);
  });

  it('is still there when the app is opened again (the upgrade does not run twice)', async () => {
    await saveLessonProgress(db, 1, 'a', 3);
    db.close();
    db = await openDb({ factory });
    expect(await listProgress(db, 1)).toHaveLength(1);
  });

  it('goes with the profile when the profile is deleted, and only that one', async () => {
    const first = await createProfile(db, { name: 'Astrid', animal: 'fox' });
    const second = await createProfile(db, { name: 'Elof', animal: 'bear' });
    await saveLessonProgress(db, first.id, 'a', 3);
    await saveLessonProgress(db, first.id, 'b', 3);
    await saveLessonProgress(db, second.id, 'a', 1);

    await deleteProfile(db, first.id);

    expect(await listProgress(db, first.id)).toEqual([]);
    expect(await listProgress(db, second.id)).toHaveLength(1);
  });
});

describe('the upgrade from version 1', () => {
  beforeEach(() => {
    factory = new IDBFactory(); // a device with no database yet, so that version 1 can be made first
  });

  it('keeps every profile, setting and game, and makes progress work', async () => {
    // A device that has only ever run version 1 of the app.
    const v1 = await openDb({ factory, version: 1, migrations: { 1: MIGRATIONS[1]! } });
    const astrid = await createProfile(v1, { name: 'Astrid', animal: 'fox' });
    const elof = await createProfile(v1, { name: 'Elof', animal: 'bear' });
    const tx = v1.transaction(['settings', 'games'], 'readwrite');
    tx.objectStore('settings').put({ key: `profile:${astrid.id}:owlHelps`, value: true });
    tx.objectStore('games').put({ profileId: astrid.id, fen: 'x' });
    await new Promise((resolve) => (tx.oncomplete = resolve));
    v1.close();

    const v2 = await openDb({ factory });

    expect(v2.version).toBe(CURRENT_VERSION);
    const read = v2.transaction(['profiles', 'settings', 'games'], 'readonly');
    const profiles = read.objectStore('profiles').getAll();
    const settings = read.objectStore('settings').getAll();
    const games = read.objectStore('games').getAll();
    await new Promise((resolve) => (read.oncomplete = resolve));
    expect(profiles.result).toEqual([astrid, elof]);
    expect(settings.result).toEqual([{ key: `profile:${astrid.id}:owlHelps`, value: true }]);
    expect(games.result).toHaveLength(1);

    await saveLessonProgress(v2, astrid.id, 'a', 2);
    expect(await listProgress(v2, astrid.id)).toHaveLength(1);
    expect(await listProgress(v2, elof.id)).toEqual([]);
    v2.close();
  });
});
