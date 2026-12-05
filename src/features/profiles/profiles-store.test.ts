import { IDBFactory } from 'fake-indexeddb';
import { beforeEach, describe, expect, it } from 'vitest';
import { openDb, StorageError } from '../../storage/db';
import { loadActiveProfileId, saveActiveProfileId } from '../../storage/device-prefs';
import { listProfiles } from '../../storage/profiles-repo';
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
