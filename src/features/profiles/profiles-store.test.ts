import { IDBFactory } from 'fake-indexeddb';
import { beforeEach, describe, expect, it } from 'vitest';
import { openDb, StorageError } from '../../storage/db';
import { loadActiveProfileId, saveActiveProfileId } from '../../storage/device-prefs';
import { createProfile, deleteProfile, listProfiles } from '../../storage/profiles-repo';
import { activeProfile, createProfilesStore } from './profiles-store';

let factory: IDBFactory;
const openFake = () => openDb({ factory });
const newStore = () => createProfilesStore({ open: openFake });

beforeEach(() => {
  factory = new IDBFactory();
  localStorage.clear();
});

describe('loading', () => {
  it('starts idle, then is ready with no profiles on a fresh device', async () => {
    const store = newStore();
    expect(store.getState().status).toBe('idle');
    await store.getState().load();
    expect(store.getState()).toMatchObject({ status: 'ready', profiles: [], activeId: null });
  });

  it('shows "loading" while it waits for the database', async () => {
    const store = newStore();
    const loading = store.getState().load();
    expect(store.getState().status).toBe('loading');
    await loading;
  });

  it('finds the profiles that were made before, in the order they were made', async () => {
    const first = newStore();
    await first.getState().load();
    await first.getState().create({ name: 'Astrid', animal: 'katt' });
    await first.getState().create({ name: 'Olle', animal: 'groda' });

    const afterReload = newStore();
    await afterReload.getState().load();
    expect(afterReload.getState().profiles.map((p) => p.name)).toEqual(['Astrid', 'Olle']);
  });

  it('opens the database once when asked twice', async () => {
    let opened = 0;
    const store = createProfilesStore({
      open: () => {
        opened += 1;
        return openFake();
      },
    });
    await Promise.all([store.getState().load(), store.getState().load()]);
    await store.getState().load();
    expect(opened).toBe(1);
  });

  it('says "unavailable" when the browser has no IndexedDB, so the child can still play', async () => {
    const store = createProfilesStore({
      open: () => openDb({ factory: null }),
    });
    await store.getState().load();
    expect(store.getState()).toMatchObject({ status: 'unavailable', profiles: [], activeId: null });
  });

  it('says "error" with the reason for any other failure, and tries again on request', async () => {
    let fail = true;
    const store = createProfilesStore({
      open: () => (fail ? Promise.reject(new StorageError('blocked')) : openFake()),
    });
    await store.getState().load();
    expect(store.getState()).toMatchObject({ status: 'error', error: 'blocked' });
    fail = false;
    await store.getState().load();
    expect(store.getState()).toMatchObject({ status: 'ready', error: null });
  });
});

describe('the active profile', () => {
  it('is nobody until someone is chosen', async () => {
    const store = newStore();
    await store.getState().load();
    await store.getState().create({ name: 'Astrid', animal: 'katt' });
    store.getState().select(null);
    expect(activeProfile(store.getState())).toBeUndefined();
  });

  it('is the profile just created', async () => {
    const store = newStore();
    await store.getState().load();
    const result = await store.getState().create({ name: 'Astrid', animal: 'katt' });
    expect(result).toMatchObject({ ok: true });
    expect(activeProfile(store.getState())).toMatchObject({ name: 'Astrid', animal: 'katt' });
  });

  it('can be switched, and the choice survives a reload', async () => {
    const store = newStore();
    await store.getState().load();
    const astrid = await store.getState().create({ name: 'Astrid', animal: 'katt' });
    const olle = await store.getState().create({ name: 'Olle', animal: 'groda' });
    if (!astrid.ok || !olle.ok) throw new Error('could not create');
    expect(activeProfile(store.getState())?.name).toBe('Olle');

    store.getState().select(astrid.profile.id);
    expect(activeProfile(store.getState())?.name).toBe('Astrid');

    const afterReload = newStore();
    await afterReload.getState().load();
    expect(activeProfile(afterReload.getState())?.name).toBe('Astrid');
  });

  it('forgets a remembered profile that no longer exists', async () => {
    saveActiveProfileId(42);
    const store = newStore();
    await store.getState().load();
    expect(store.getState().activeId).toBeNull();
    expect(loadActiveProfileId()).toBeNull();
  });

  it('ignores a choice of someone who is not there', async () => {
    const store = newStore();
    await store.getState().load();
    await store.getState().create({ name: 'Astrid', animal: 'katt' });
    const before = store.getState().activeId;
    store.getState().select(999);
    expect(store.getState().activeId).toBe(before);
  });
});

describe('creating a profile', () => {
  it('trims the name and stores the profile', async () => {
    const store = newStore();
    await store.getState().load();
    await store.getState().create({ name: '  Astrid ', animal: 'katt' });
    expect(store.getState().profiles).toEqual([
      expect.objectContaining({ name: 'Astrid', animal: 'katt' }),
    ]);
    expect((await listProfiles(await openFake())).map((p) => p.name)).toEqual(['Astrid']);
  });

  it.each([
    ['empty', ''],
    ['only spaces', '   '],
    ['too long', 'A'.repeat(21)],
  ])('refuses a name that is %s', async (_why, name) => {
    const store = newStore();
    await store.getState().load();
    expect(await store.getState().create({ name, animal: 'katt' })).toEqual({
      ok: false,
      reason: 'name',
    });
    expect(store.getState().profiles).toEqual([]);
  });

  it('counts letters, not code units, so an emoji name is not cut short', async () => {
    const store = newStore();
    await store.getState().load();
    const result = await store.getState().create({ name: '🦊'.repeat(20), animal: 'katt' });
    expect(result.ok).toBe(true);
  });

  it('refuses an animal that has no picture', async () => {
    const store = newStore();
    await store.getState().load();
    expect(await store.getState().create({ name: 'Astrid', animal: 'drake' })).toEqual({
      ok: false,
      reason: 'animal',
    });
  });

  it('keeps the list and the active profile when the device is full', async () => {
    const store = newStore();
    await store.getState().load();
    await store.getState().create({ name: 'Astrid', animal: 'katt' });
    // The next write fails with a quota error.
    const full = createProfilesStore({
      open: () =>
        openFake().then((db) => {
          const transaction = db.transaction.bind(db);
          db.transaction = ((...args: Parameters<IDBDatabase['transaction']>) => {
            if (args[1] === 'readwrite') throw new DOMException('full', 'QuotaExceededError');
            return transaction(...args);
          }) as IDBDatabase['transaction'];
          return db;
        }),
    });
    await full.getState().load();
    const result = await full.getState().create({ name: 'Olle', animal: 'groda' });
    expect(result).toEqual({ ok: false, reason: 'quota' });
    expect(full.getState().profiles.map((p) => p.name)).toEqual(['Astrid']);
  });

  it('cannot create anything when storage is unavailable', async () => {
    const store = createProfilesStore({ open: () => openDb({ factory: null }) });
    await store.getState().load();
    expect(await store.getState().create({ name: 'Astrid', animal: 'katt' })).toEqual({
      ok: false,
      reason: 'unavailable',
    });
  });
});

/** A store with two profiles. Olle was made last, so he is the active one. */
async function twoProfiles() {
  const store = newStore();
  await store.getState().load();
  const astrid = await store.getState().create({ name: 'Astrid', animal: 'katt' });
  const olle = await store.getState().create({ name: 'Olle', animal: 'groda' });
  if (!astrid.ok || !olle.ok) throw new Error('could not create');
  return { store, astrid: astrid.profile, olle: olle.profile };
}

/** A store whose database turns every write down as "device full". */
function fullStore() {
  return createProfilesStore({
    open: () =>
      openFake().then((db) => {
        const transaction = db.transaction.bind(db);
        db.transaction = ((...args: Parameters<IDBDatabase['transaction']>) => {
          if (args[1] === 'readwrite') throw new DOMException('full', 'QuotaExceededError');
          return transaction(...args);
        }) as IDBDatabase['transaction'];
        return db;
      }),
  });
}

describe('updating a profile', () => {
  it('renames and changes the animal, in the list and on disk, keeping the order', async () => {
    const { store, astrid } = await twoProfiles();
    const result = await store.getState().update(astrid.id, { name: '  Astrid B ', animal: 'val' });
    expect(result).toMatchObject({ ok: true, profile: { id: astrid.id, name: 'Astrid B' } });
    expect(store.getState().profiles).toEqual([
      expect.objectContaining({ id: astrid.id, name: 'Astrid B', animal: 'val' }),
      expect.objectContaining({ name: 'Olle', animal: 'groda' }),
    ]);
    const reloaded = newStore();
    await reloaded.getState().load();
    expect(reloaded.getState().profiles.map((p) => [p.name, p.animal])).toEqual([
      ['Astrid B', 'val'],
      ['Olle', 'groda'],
    ]);
  });

  it('does not change who is playing', async () => {
    const { store, astrid, olle } = await twoProfiles();
    await store.getState().update(astrid.id, { name: 'Astrid B', animal: 'katt' });
    expect(store.getState().activeId).toBe(olle.id);
  });

  it.each([
    ['empty', ''],
    ['only spaces', '   '],
    ['too long', 'A'.repeat(21)],
  ])('refuses a name that is %s and keeps the profile as it was', async (_why, name) => {
    const { store, astrid } = await twoProfiles();
    expect(await store.getState().update(astrid.id, { name, animal: 'katt' })).toEqual({
      ok: false,
      reason: 'name',
    });
    expect(store.getState().profiles[0]).toMatchObject({ name: 'Astrid', animal: 'katt' });
  });

  it('counts letters, not code units, so an emoji name is not cut short', async () => {
    const { store, astrid } = await twoProfiles();
    const result = await store
      .getState()
      .update(astrid.id, { name: '🦊'.repeat(20), animal: 'katt' });
    expect(result.ok).toBe(true);
  });

  it('refuses an animal that has no picture', async () => {
    const { store, astrid } = await twoProfiles();
    expect(await store.getState().update(astrid.id, { name: 'Astrid', animal: 'drake' })).toEqual({
      ok: false,
      reason: 'animal',
    });
  });

  it('answers "missing" for someone who is not in the database, and drops them from the list', async () => {
    const { store, astrid } = await twoProfiles();
    // Removed behind the store's back, for instance in another tab.
    await deleteProfile(await openFake(), astrid.id);
    expect(await store.getState().update(astrid.id, { name: 'X', animal: 'katt' })).toEqual({
      ok: false,
      reason: 'missing',
    });
    expect(store.getState().profiles.map((p) => p.name)).toEqual(['Olle']);
  });

  it('never rejects: a full device is a result, and nothing changes', async () => {
    const { astrid } = await twoProfiles();
    const full = fullStore();
    await full.getState().load();
    expect(await full.getState().update(astrid.id, { name: 'Ny', animal: 'val' })).toEqual({
      ok: false,
      reason: 'quota',
    });
    expect(full.getState().profiles[0]).toMatchObject({ name: 'Astrid', animal: 'katt' });
  });

  it('cannot update anything when storage is unavailable', async () => {
    const store = createProfilesStore({ open: () => openDb({ factory: null }) });
    await store.getState().load();
    expect(await store.getState().update(1, { name: 'A', animal: 'katt' })).toEqual({
      ok: false,
      reason: 'unavailable',
    });
  });
});

describe('removing a profile', () => {
  it('takes only that profile, from the list and from disk', async () => {
    const { store, astrid, olle } = await twoProfiles();
    expect(await store.getState().remove(astrid.id)).toEqual({ ok: true });
    expect(store.getState().profiles.map((p) => p.id)).toEqual([olle.id]);
    expect((await listProfiles(await openFake())).map((p) => p.name)).toEqual(['Olle']);
  });

  it('leaves the active profile alone when someone else is removed', async () => {
    const { store, astrid, olle } = await twoProfiles();
    await store.getState().remove(astrid.id);
    expect(store.getState().activeId).toBe(olle.id);
    expect(loadActiveProfileId()).toBe(olle.id);
  });

  it('makes nobody active, here and on the device, when the active profile is removed', async () => {
    const { store, olle } = await twoProfiles();
    expect(store.getState().activeId).toBe(olle.id);
    await store.getState().remove(olle.id);
    expect(store.getState().activeId).toBeNull();
    expect(activeProfile(store.getState())).toBeUndefined();
    expect(loadActiveProfileId()).toBeNull();
  });

  it("takes the games and progress of that profile and no one else's", async () => {
    const { store, astrid, olle } = await twoProfiles();
    const db = await openFake();
    const write = db.transaction(['games', 'progress'], 'readwrite');
    write.objectStore('games').put({ profileId: astrid.id, fen: 'x' });
    write.objectStore('games').put({ profileId: olle.id, fen: 'y' });
    write.objectStore('progress').put({ profileId: astrid.id, lessonId: 'a', stars: 3 });
    write.objectStore('progress').put({ profileId: olle.id, lessonId: 'a', stars: 1 });
    await new Promise((resolve) => (write.oncomplete = resolve));
    await store.getState().remove(astrid.id);
    const read = db.transaction(['games', 'progress'], 'readonly');
    const games = read.objectStore('games').getAll();
    const progress = read.objectStore('progress').getAll();
    await new Promise((resolve) => (read.oncomplete = resolve));
    expect(games.result).toEqual([expect.objectContaining({ profileId: olle.id })]);
    expect(progress.result).toEqual([{ profileId: olle.id, lessonId: 'a', stars: 1 }]);
  });

  it('keeps everything when the database refuses, and says why', async () => {
    await twoProfiles();
    const full = fullStore();
    await full.getState().load();
    const [first] = full.getState().profiles;
    expect(await full.getState().remove(first!.id)).toEqual({ ok: false, reason: 'quota' });
    expect(full.getState().profiles).toHaveLength(2);
    expect(full.getState().activeId).not.toBeNull();
  });

  it('cannot remove anything when storage is unavailable', async () => {
    const store = createProfilesStore({ open: () => openDb({ factory: null }) });
    await store.getState().load();
    expect(await store.getState().remove(1)).toEqual({ ok: false, reason: 'unavailable' });
  });
});

describe('reload', () => {
  it('reads the profiles again, without going back to "loading", and forgets a player who is gone', async () => {
    const store = newStore();
    await store.getState().load();
    await store.getState().create({ name: 'Astrid', animal: 'katt' });
    const db = await openFake();
    await deleteProfile(db, store.getState().profiles[0]!.id);
    await createProfile(db, { name: 'Olle', animal: 'groda' });
    db.close();

    const reloading = store.getState().reload();
    expect(store.getState().status).toBe('ready');
    await reloading;
    expect(store.getState().profiles.map((p) => p.name)).toEqual(['Olle']);
    expect(store.getState().activeId).toBeNull();
    expect(loadActiveProfileId()).toBeNull();
  });

  it('loads when nothing was loaded yet', async () => {
    const store = newStore();
    await store.getState().reload();
    expect(store.getState().status).toBe('ready');
  });
});
