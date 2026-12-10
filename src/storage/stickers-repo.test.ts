import { IDBFactory } from 'fake-indexeddb';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { openDb } from './db';
import { MIGRATIONS } from './migrations';
import { createProfile, deleteProfile } from './profiles-repo';
import { listProgress, saveLessonProgress } from './progress-repo';
import { CURRENT_VERSION } from './schema';
import { awardStickers, deleteStickersFor, listStickers } from './stickers-repo';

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

describe('stickers', () => {
  it("deleteStickersFor clears one profile's stickers and leaves the others alone", async () => {
    await awardStickers(db, 1, ['first-lesson', 'stage-stage1']);
    await awardStickers(db, 2, ['first-game']);
    await deleteStickersFor(db, 1);
    expect(await listStickers(db, 1)).toEqual([]);
    expect((await listStickers(db, 2)).map((s) => s.stickerId)).toEqual(['first-game']);
  });

  it('deleteStickersFor does nothing for a profile with none, and they can be earned again after', async () => {
    await deleteStickersFor(db, 1);
    await awardStickers(db, 1, ['first-lesson']);
    await deleteStickersFor(db, 1);
    expect(await awardStickers(db, 1, ['first-lesson'])).toHaveLength(1);
  });

  it('starts empty', async () => {
    expect(await listStickers(db, 1)).toEqual([]);
  });

  it('awards stickers with the time, and reads them back', async () => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(1_700_000_000_000);
    const added = await awardStickers(db, 1, ['first-lesson', 'stage-stage1']);
    const expected = [
      { profileId: 1, stickerId: 'first-lesson', earnedAt: 1_700_000_000_000 },
      { profileId: 1, stickerId: 'stage-stage1', earnedAt: 1_700_000_000_000 },
    ];
    expect(added).toEqual(expected);
    expect(await listStickers(db, 1)).toEqual(expected);
  });

  it('is idempotent: a sticker already earned is kept as it was and not reported again', async () => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(1000);
    await awardStickers(db, 1, ['first-lesson']);
    vi.setSystemTime(2000);
    const added = await awardStickers(db, 1, ['first-lesson', 'first-game', 'first-game']);
    expect(added).toEqual([{ profileId: 1, stickerId: 'first-game', earnedAt: 2000 }]);
    expect((await listStickers(db, 1)).map((s) => [s.stickerId, s.earnedAt])).toEqual([
      ['first-game', 2000],
      ['first-lesson', 1000],
    ]);
  });

  it('awarding nothing changes nothing', async () => {
    expect(await awardStickers(db, 1, [])).toEqual([]);
    expect(await listStickers(db, 1)).toEqual([]);
  });

  it('keeps one profile apart from another', async () => {
    await awardStickers(db, 1, ['first-lesson']);
    await awardStickers(db, 2, ['first-game']);
    expect((await listStickers(db, 1)).map((s) => s.stickerId)).toEqual(['first-lesson']);
    expect((await listStickers(db, 2)).map((s) => s.stickerId)).toEqual(['first-game']);
  });

  it('is still there when the app is opened again', async () => {
    await awardStickers(db, 1, ['first-lesson']);
    db.close();
    db = await openDb({ factory });
    expect(await listStickers(db, 1)).toHaveLength(1);
  });

  it('goes with the profile when the profile is deleted, and only that one', async () => {
    const first = await createProfile(db, { name: 'Astrid', animal: 'fox' });
    const second = await createProfile(db, { name: 'Elof', animal: 'bear' });
    await awardStickers(db, first.id, ['first-lesson', 'stage-stage1']);
    await awardStickers(db, second.id, ['first-lesson']);

    await deleteProfile(db, first.id);

    expect(await listStickers(db, first.id)).toEqual([]);
    expect(await listStickers(db, second.id)).toHaveLength(1);
  });
});

describe('the upgrade from version 2', () => {
  beforeEach(() => {
    factory = new IDBFactory(); // a device with no database yet, so that version 2 can be made first
  });

  it('keeps every profile, setting, game and lesson, and makes stickers work', async () => {
    // A device that has only ever run version 2 of the app.
    const v2 = await openDb({
      factory,
      version: 2,
      migrations: { 1: MIGRATIONS[1]!, 2: MIGRATIONS[2]! },
    });
    expect([...v2.objectStoreNames]).not.toContain('stickers');
    const astrid = await createProfile(v2, { name: 'Astrid', animal: 'fox' });
    const elof = await createProfile(v2, { name: 'Elof', animal: 'bear' });
    const progress = await saveLessonProgress(v2, astrid.id, 'stage1-a', 3);
    const tx = v2.transaction(['settings', 'games'], 'readwrite');
    tx.objectStore('settings').put({ key: `profile:${astrid.id}:owlHelps`, value: true });
    tx.objectStore('games').put({ profileId: astrid.id, fen: 'x' });
    await new Promise((resolve) => (tx.oncomplete = resolve));
    v2.close();

    const v3 = await openDb({ factory });

    expect(v3.version).toBe(CURRENT_VERSION);
    const read = v3.transaction(['profiles', 'settings', 'games'], 'readonly');
    const profiles = read.objectStore('profiles').getAll();
    const settings = read.objectStore('settings').getAll();
    const games = read.objectStore('games').getAll();
    await new Promise((resolve) => (read.oncomplete = resolve));
    expect(profiles.result).toEqual([astrid, elof]);
    expect(settings.result).toEqual([{ key: `profile:${astrid.id}:owlHelps`, value: true }]);
    expect(games.result).toHaveLength(1);
    expect(await listProgress(v3, astrid.id)).toEqual([progress]);

    expect(await listStickers(v3, astrid.id)).toEqual([]);
    await awardStickers(v3, astrid.id, ['first-lesson']);
    expect(await listStickers(v3, astrid.id)).toHaveLength(1);
    expect(await listStickers(v3, elof.id)).toEqual([]);
    v3.close();
  });
});
