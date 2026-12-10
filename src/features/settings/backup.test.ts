import { IDBFactory } from 'fake-indexeddb';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { readAllData } from '../../storage/backup-repo';
import { openDb, promisify } from '../../storage/db';
import { createProfile, listProfiles } from '../../storage/profiles-repo';
import { saveLessonProgress } from '../../storage/progress-repo';
import { CURRENT_VERSION } from '../../storage/schema';
import { setOwlHelps } from '../../storage/settings-repo';
import { awardStickers } from '../../storage/stickers-repo';
import { backupFileName, createBackup, restoreBackup, serializeBackup, summarize } from './backup';
import { readBackupFile } from './backup-parse';

let factory: IDBFactory;
let db: IDBDatabase;
beforeEach(async () => {
  factory = new IDBFactory();
  db = await openDb({ factory });
});
afterEach(() => db.close());

/** Two players with lessons, stickers and a setting, made through the repositories. */
async function fill(into: IDBDatabase) {
  const astrid = await createProfile(into, { name: 'Astrid', animal: 'katt' });
  const olle = await createProfile(into, { name: 'Olle', animal: 'groda' });
  await saveLessonProgress(into, astrid.id, 'stage1-01', 3);
  await saveLessonProgress(into, astrid.id, 'stage1-02', 1);
  await saveLessonProgress(into, olle.id, 'stage1-01', 2);
  await awardStickers(into, astrid.id, ['first-lesson', 'stage-stage1']);
  await setOwlHelps(into, olle.id, true);
  return { astrid, olle };
}

/** Every record of every store, raw. */
async function everything(from: IDBDatabase) {
  const names = ['profiles', 'settings', 'games', 'progress', 'stickers'];
  const tx = from.transaction(names, 'readonly');
  return Promise.all(names.map((name) => promisify(tx.objectStore(name).getAll())));
}

describe('the file', () => {
  it('says what it is and what version of the data it has, and holds the data', async () => {
    const { astrid } = await fill(db);
    const backup = await createBackup(db);
    expect(backup).toMatchObject({ format: 1, dbVersion: CURRENT_VERSION, games: [] });
    expect(backup.profiles.map((p) => p.name)).toEqual(['Astrid', 'Olle']);
    expect(backup.progress).toHaveLength(3);
    expect(backup.stickers.map((s) => [s.profileId, s.stickerId])).toContainEqual([
      astrid.id,
      'first-lesson',
    ]);
    const written = JSON.parse(serializeBackup(backup, new Date('2026-12-10T12:00:00Z')));
    expect(written).toMatchObject({
      app: 'schackugglan',
      format: 1,
      dbVersion: CURRENT_VERSION,
      exportedAt: Date.parse('2026-12-10T12:00:00Z'),
    });
  });

  it('is named after the day, in local time', () => {
    expect(backupFileName(new Date(2026, 11, 9, 23, 59))).toBe(
      'schackugglan-backup-2026-12-09.json',
    );
    expect(backupFileName(new Date(2027, 0, 5, 0, 1))).toBe('schackugglan-backup-2027-01-05.json');
  });

  it('is counted for the question: players, lessons and stickers', async () => {
    await fill(db);
    expect(summarize(await createBackup(db))).toEqual({ players: 2, lessons: 3, stickers: 2 });
  });
});

describe('a round trip', () => {
  it('gives the same data on another device, with the same ids', async () => {
    await fill(db);
    const original = await createBackup(db);
    const file = new File([serializeBackup(original)], backupFileName());

    const other = await openDb({ factory: new IDBFactory() });
    try {
      await fill(other); // something else is there first, and must be gone
      await setOwlHelps(other, 1, true);
      const read = await readBackupFile(file);
      if (!read.ok) throw new Error(`could not read: ${read.problem}`);
      expect(read.skipped).toBe(0);
      await restoreBackup(other, read.backup);

      expect(await createBackup(other)).toEqual(original);
      expect(await everything(other)).toEqual(await everything(db));
    } finally {
      other.close();
    }
  });

  it('restores onto the same device after everything is gone, and the next player gets a new id', async () => {
    await fill(db);
    const original = await createBackup(db);
    await restoreBackup(db, {
      ...original,
      profiles: [original.profiles[0]!],
      progress: [],
      stickers: [],
      settings: [],
    });
    const read = await readBackupFile(new File([serializeBackup(original)], 'k.json'));
    if (!read.ok) throw new Error('could not read');
    await restoreBackup(db, read.backup);
    expect(await readAllData(db)).toEqual({
      profiles: original.profiles,
      progress: original.progress,
      stickers: original.stickers,
      settings: original.settings,
    });
    const next = await createProfile(db, { name: 'Ny', animal: 'val' });
    expect(original.profiles.map((p) => p.id)).not.toContain(next.id);
  });

  it('drops a lesson and a sticker that this app does not know, and keeps the rest', async () => {
    await fill(db);
    const original = await createBackup(db);
    const text = serializeBackup({
      ...original,
      progress: [
        ...original.progress,
        { profileId: original.profiles[0]!.id, lessonId: 'stage9-01', stars: 3, completedAt: 1 },
      ],
      stickers: [
        ...original.stickers,
        { profileId: original.profiles[0]!.id, stickerId: 'dragon', earnedAt: 1 },
      ],
    });
    const read = await readBackupFile(new File([text], 'k.json'));
    if (!read.ok) throw new Error('could not read');
    expect(read.skipped).toBe(2);
    await restoreBackup(db, read.backup);
    expect(await createBackup(db)).toEqual(original);
  });
});

describe('a file that cannot be trusted changes nothing', () => {
  const valid = () => JSON.parse(serializeBackup({ ...emptyish() }));
  function emptyish() {
    return {
      format: 1 as const,
      dbVersion: CURRENT_VERSION,
      profiles: [{ id: 1, name: 'Hot', animal: 'katt', createdAt: 1 }],
      progress: [],
      stickers: [],
      settings: [],
      games: [] as [],
    };
  }
  const hostile: [string, string][] = [
    ['an empty file', ''],
    ['text', 'inte en kopia'],
    ['a list', '[1,2,3]'],
    ['too big', ' '.repeat(2 * 1024 * 1024)],
    ['a newer app', JSON.stringify({ ...valid(), dbVersion: CURRENT_VERSION + 1 })],
    ['a newer format', JSON.stringify({ ...valid(), format: 2 })],
    ['no format', JSON.stringify({ ...valid(), format: undefined })],
    ['no players', JSON.stringify({ ...valid(), profiles: [] })],
    [
      'a fractional id',
      JSON.stringify({
        ...valid(),
        profiles: [{ id: 1.5, name: 'x', animal: 'katt', createdAt: 1 }],
      }),
    ],
    [
      'a dangling sticker',
      JSON.stringify({
        ...valid(),
        stickers: [{ profileId: 2, stickerId: 'first-lesson', earnedAt: 1 }],
      }),
    ],
    [
      'a dangling lesson',
      JSON.stringify({
        ...valid(),
        progress: [{ profileId: 2, lessonId: 'stage1-01', stars: 1, completedAt: 1 }],
      }),
    ],
    [
      'a duplicate id',
      JSON.stringify({ ...valid(), profiles: [valid().profiles[0], valid().profiles[0]] }),
    ],
    [
      'a long name',
      JSON.stringify({
        ...valid(),
        profiles: [{ id: 1, name: 'x'.repeat(5000), animal: 'katt', createdAt: 1 }],
      }),
    ],
    ['a __proto__ key', '{"app":"schackugglan","format":1,"__proto__":{"x":1}}'],
    ['a constructor key', JSON.stringify(valid()).replace('"Hot"', '"Hot","constructor":{}')],
    [
      'stars out of range',
      JSON.stringify({
        ...valid(),
        progress: [{ profileId: 1, lessonId: 'stage1-01', stars: 99, completedAt: 1 }],
      }),
    ],
  ];

  it.each(hostile)('%s', async (_name, text) => {
    await fill(db);
    const before = await everything(db);
    const read = await readBackupFile(new File([text], 'kopia.json'));
    expect(read.ok).toBe(false);
    if (read.ok) await restoreBackup(db, read.backup); // what the screen never does
    expect(await everything(db)).toEqual(before);
    expect(await listProfiles(db)).toHaveLength(2);
  });

  it('a good file in the same list would have been accepted, so the list is testing the right thing', async () => {
    const read = await readBackupFile(new File([JSON.stringify(valid())], 'kopia.json'));
    expect(read.ok).toBe(true);
  });
});
