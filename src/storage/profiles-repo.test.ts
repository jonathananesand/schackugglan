import { IDBFactory } from 'fake-indexeddb';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { openDb } from './db';
import {
  createProfile,
  deleteProfile,
  getProfile,
  listProfiles,
  updateProfile,
} from './profiles-repo';

let db: IDBDatabase;
beforeEach(async () => {
  db = await openDb({ factory: new IDBFactory() });
});
afterEach(() => {
  db.close();
  vi.useRealTimers();
});

describe('profiles', () => {
  it('starts empty', async () => {
    expect(await listProfiles(db)).toEqual([]);
  });

  it('creates a profile with an id and a creation time, and reads it back', async () => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(1_700_000_000_000);
    const created = await createProfile(db, { name: 'Astrid', animal: 'fox' });
    expect(created).toEqual({
      id: expect.any(Number),
      name: 'Astrid',
      animal: 'fox',
      createdAt: 1_700_000_000_000,
    });
    expect(await getProfile(db, created.id)).toEqual(created);
  });

  it('lists profiles in the order they were created', async () => {
    const first = await createProfile(db, { name: 'Astrid', animal: 'fox' });
    const second = await createProfile(db, { name: 'Elof', animal: 'bear' });
    expect(await listProfiles(db)).toEqual([first, second]);
  });

  it('answers undefined for a profile that does not exist', async () => {
    expect(await getProfile(db, 999)).toBeUndefined();
  });

  it('renames a profile or changes its animal and keeps the rest', async () => {
    const created = await createProfile(db, { name: 'Astrid', animal: 'fox' });
    const renamed = await updateProfile(db, created.id, { name: 'Astrid A' });
    expect(renamed).toEqual({ ...created, name: 'Astrid A' });
    const changed = await updateProfile(db, created.id, { animal: 'owl' });
    expect(changed).toEqual({ ...created, name: 'Astrid A', animal: 'owl' });
    expect(await getProfile(db, created.id)).toEqual(changed);
  });

  it('does not invent a profile when updating one that does not exist', async () => {
    expect(await updateProfile(db, 999, { name: 'Ingen' })).toBeUndefined();
    expect(await listProfiles(db)).toEqual([]);
  });

  it('deletes one profile and leaves the other', async () => {
    const first = await createProfile(db, { name: 'Astrid', animal: 'fox' });
    const second = await createProfile(db, { name: 'Elof', animal: 'bear' });
    await deleteProfile(db, first.id);
    expect(await listProfiles(db)).toEqual([second]);
  });

  it('takes the profile its games and progress with it', async () => {
    const first = await createProfile(db, { name: 'Astrid', animal: 'fox' });
    const second = await createProfile(db, { name: 'Elof', animal: 'bear' });
    const tx = db.transaction(['games', 'progress'], 'readwrite');
    tx.objectStore('games').put({ profileId: first.id, fen: 'x' });
    tx.objectStore('games').put({ profileId: second.id, fen: 'y' });
    tx.objectStore('progress').put({ profileId: first.id, lessonId: 'a', stars: 3 });
    tx.objectStore('progress').put({ profileId: second.id, lessonId: 'a', stars: 1 });
    await new Promise((resolve) => (tx.oncomplete = resolve));

    await deleteProfile(db, first.id);

    const read = db.transaction(['games', 'progress'], 'readonly');
    const games = read.objectStore('games').getAll();
    const progress = read.objectStore('progress').getAll();
    await new Promise((resolve) => (read.oncomplete = resolve));
    expect(games.result).toEqual([expect.objectContaining({ profileId: second.id })]);
    expect(progress.result).toEqual([{ profileId: second.id, lessonId: 'a', stars: 1 }]);
  });
});
