import { IDBFactory } from 'fake-indexeddb';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { readAllData, replaceAllData, type BackupData } from './backup-repo';
import { openDb, promisify } from './db';
import { createProfile, listProfiles } from './profiles-repo';
import { listProgress, saveLessonProgress } from './progress-repo';
import { getOwlHelps, setOwlHelps } from './settings-repo';
import { awardStickers, listStickers } from './stickers-repo';

let factory: IDBFactory;
let db: IDBDatabase;
beforeEach(async () => {
  factory = new IDBFactory();
  db = await openDb({ factory });
});
afterEach(() => db.close());

const astrid = { id: 5, name: 'Astrid', animal: 'katt', createdAt: 1000 };
const olle = { id: 9, name: 'Olle', animal: 'groda', createdAt: 2000 };

const data: BackupData = {
  profiles: [astrid, olle],
  progress: [
    { profileId: 5, lessonId: 'stage1-01', stars: 3, completedAt: 1100 },
    { profileId: 9, lessonId: 'stage1-02', stars: 0, completedAt: 2100 },
  ],
  stickers: [{ profileId: 5, stickerId: 'first-lesson', earnedAt: 1200 }],
  settings: [
    { profileId: 5, owlHelps: true },
    { profileId: 9, owlHelps: false },
  ],
};

const none: BackupData = { profiles: [], progress: [], stickers: [], settings: [] };

/** Every record of every store, raw, to compare "nothing changed" with. */
async function everything() {
  const names = ['profiles', 'settings', 'games', 'progress', 'stickers'];
  const tx = db.transaction(names, 'readonly');
  const all = await Promise.all(names.map((name) => promisify(tx.objectStore(name).getAll())));
  return Object.fromEntries(names.map((name, i) => [name, all[i]]));
}

async function addRaw(store: string, record: unknown) {
  const tx = db.transaction(store, 'readwrite');
  tx.objectStore(store).put(record);
  await new Promise((resolve) => (tx.oncomplete = resolve));
}

describe('readAllData', () => {
  it('is empty on a fresh device', async () => {
    expect(await readAllData(db)).toEqual(none);
  });

  it('reads the profiles, their lessons, stickers and own settings, and nothing that has no profile', async () => {
    const a = await createProfile(db, { name: 'Astrid', animal: 'katt' });
    const o = await createProfile(db, { name: 'Olle', animal: 'groda' });
    await saveLessonProgress(db, a.id, 'stage1-01', 2);
    await saveLessonProgress(db, 777, 'stage1-01', 2); // nobody's
    await awardStickers(db, o.id, ['first-lesson']);
    await awardStickers(db, 777, ['first-lesson']);
    await setOwlHelps(db, a.id, true);
    await setOwlHelps(db, 777, true);

    const read = await readAllData(db);
    expect(read.profiles).toEqual([a, o]);
    expect(read.progress).toEqual([
      { profileId: a.id, lessonId: 'stage1-01', stars: 2, completedAt: expect.any(Number) },
    ]);
    expect(read.stickers).toEqual([
      { profileId: o.id, stickerId: 'first-lesson', earnedAt: expect.any(Number) },
    ]);
    // Olle never chose, so there is nothing of his to keep.
    expect(read.settings).toEqual([{ profileId: a.id, owlHelps: true }]);
  });

  it('does not read games: nothing in the app writes them yet, so none is a finished one', async () => {
    await addRaw('games', { profileId: 5, anything: 'at all' });
    expect(await readAllData(db)).toEqual(none);
  });
});

describe('replaceAllData', () => {
  it('puts the records back as they were, with the same ids', async () => {
    await replaceAllData(db, data);
    expect(await readAllData(db)).toEqual(data);
    expect(await listProfiles(db)).toEqual([astrid, olle]);
    expect(await listProgress(db, 5)).toEqual([data.progress[0]]);
    expect(await listStickers(db, 5)).toEqual(data.stickers);
    expect(await getOwlHelps(db, 5)).toBe(true);
    expect(await getOwlHelps(db, 9)).toBe(false);
  });

  it('takes away everything that was there first, also games and settings of anybody', async () => {
    const old = await createProfile(db, { name: 'Gammal', animal: 'val' });
    await saveLessonProgress(db, old.id, 'stage1-01', 3);
    await awardStickers(db, old.id, ['first-lesson']);
    await setOwlHelps(db, old.id, true);
    await addRaw('games', { profileId: old.id, finished: true });
    await addRaw('settings', { key: 'something:else', value: 1 });

    await replaceAllData(db, data);
    const now = await everything();
    expect(now.profiles).toEqual([astrid, olle]);
    expect(now.games).toEqual([]);
    expect(now.settings).toHaveLength(2);
    expect(now.progress).toHaveLength(2);
    expect(now.stickers).toHaveLength(1);
  });

  it('keeps the next new profile clear of every restored id', async () => {
    await replaceAllData(db, data);
    const next = await createProfile(db, { name: 'Ny', animal: 'val' });
    expect(next.id).toBeGreaterThan(9);
  });

  it('keeps the next new profile clear when the device had given out higher ids than the file', async () => {
    for (let i = 0; i < 4; i += 1) await createProfile(db, { name: `P${i}`, animal: 'val' });
    await replaceAllData(db, { ...none, profiles: [{ ...astrid, id: 2 }] });
    const next = await createProfile(db, { name: 'Ny', animal: 'val' });
    expect(next.id).not.toBe(2);
    expect(await listProfiles(db)).toHaveLength(2);
  });

  it('is all or nothing: a record that cannot be stored undoes the whole thing', async () => {
    const before = await createProfile(db, { name: 'Kvar', animal: 'val' });
    await saveLessonProgress(db, before.id, 'stage1-01', 3);
    await addRaw('games', { profileId: before.id });
    const snapshot = await everything();

    // Stored last, and not a key IndexedDB can use.
    const unusable = { profileId: 5, lessonId: { not: 'a string' }, stars: 1, completedAt: 1 };
    const broken = { ...data, progress: [...data.progress, unusable] } as unknown as BackupData;
    await expect(replaceAllData(db, broken)).rejects.toThrow();
    expect(await everything()).toEqual(snapshot);
  });
});
