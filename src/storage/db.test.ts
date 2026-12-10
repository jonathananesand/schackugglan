import { IDBFactory, IDBObjectStore } from 'fake-indexeddb';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { openDb, StorageError } from './db';
import { MIGRATIONS, type Migration } from './migrations';
import { createProfile, listProfiles } from './profiles-repo';
import { CURRENT_VERSION, DB_NAME, type Profile } from './schema';

let factory: IDBFactory;
beforeEach(() => {
  factory = new IDBFactory();
});

describe('openDb on a device with no database yet (v0 to v1)', () => {
  it('creates the database at the current version with every store', async () => {
    const db = await openDb({ factory });
    expect(db.version).toBe(CURRENT_VERSION);
    expect([...db.objectStoreNames].sort()).toEqual([
      'games',
      'profiles',
      'progress',
      'settings',
      'stickers',
    ]);
    db.close();
  });
});

describe('storage errors', () => {
  const codeOf = async (promise: Promise<unknown>) => {
    const error = await promise.then(
      () => undefined,
      (e: unknown) => e,
    );
    expect(error).toBeInstanceOf(StorageError);
    return (error as StorageError).code;
  };

  it('is unavailable when the browser has no IndexedDB', async () => {
    expect(await codeOf(openDb({ factory: null }))).toBe('unavailable');
  });

  it('is unavailable when the browser refuses to open it (private mode, blocked cookies)', async () => {
    const refusing = {
      open: () => {
        throw new DOMException('denied', 'SecurityError');
      },
    } as unknown as IDBFactory;
    expect(await codeOf(openDb({ factory: refusing }))).toBe('unavailable');
  });

  it('is blocked when another tab keeps an older version open', async () => {
    // A tab running an older build of the app, which does not close when asked to.
    await new Promise<void>((resolve) => {
      const old = factory.open(DB_NAME, 1);
      old.onupgradeneeded = () => old.result.createObjectStore('profiles');
      old.onsuccess = () => resolve();
    });
    expect(await codeOf(openDb({ factory, version: 2, migrations: { 2: () => {} } }))).toBe(
      'blocked',
    );
  });

  it('closes itself when a newer version wants the database, so it never blocks one', async () => {
    const first = await openDb({ factory });
    const second = await openDb({
      factory,
      version: 4,
      migrations: { ...MIGRATIONS, 4: () => {} },
    });
    expect(second.version).toBe(4);
    expect(await codeOf(listProfiles(first))).toBe('unavailable');
    second.close();
  });

  it('is unavailable, with the old data intact, when a migration fails', async () => {
    const v1 = await openDb({ factory });
    await createProfile(v1, { name: 'Astrid', animal: 'fox' });
    v1.close();
    const broken: Migration = (db) => {
      db.createObjectStore('extras', { keyPath: 'id' });
      throw new Error('bug in the migration');
    };

    expect(
      await codeOf(openDb({ factory, version: 4, migrations: { ...MIGRATIONS, 4: broken } })),
    ).toBe('unavailable');

    const again = await openDb({ factory });
    expect(again.version).toBe(CURRENT_VERSION);
    expect(await listProfiles(again)).toHaveLength(1);
    again.close();
  });

  it('is unavailable when the data is from a newer version of the app', async () => {
    (await openDb({ factory, version: 4, migrations: { ...MIGRATIONS, 4: () => {} } })).close();
    expect(await codeOf(openDb({ factory }))).toBe('unavailable');
  });

  describe('when a write goes wrong', () => {
    afterEach(() => vi.restoreAllMocks());

    it('is quota when the device is out of space, and nothing is half-saved', async () => {
      const db = await openDb({ factory });
      const realAdd = IDBObjectStore.prototype.add;
      vi.spyOn(IDBObjectStore.prototype, 'add').mockImplementation(function (
        this: IDBObjectStore,
        ...args
      ) {
        realAdd.apply(this, args); // the record goes in, then the browser finds there is no room
        throw new DOMException('full', 'QuotaExceededError');
      });

      expect(await codeOf(createProfile(db, { name: 'Astrid', animal: 'fox' }))).toBe('quota');

      vi.restoreAllMocks();
      expect(await listProfiles(db)).toEqual([]);
      db.close();
    });
  });
});

describe('a version bump', () => {
  // A made-up v4, standing in for whatever the real one will be: a new store, and a field added
  // to every profile already saved.
  const toV4: Migration = (db, tx) => {
    db.createObjectStore('extras', { keyPath: 'id' });
    const profiles = tx.objectStore('profiles');
    profiles.getAll().onsuccess = (event) => {
      for (const profile of (event.target as IDBRequest<Profile[]>).result) {
        profiles.put({ ...profile, favouriteColour: 'blue' });
      }
    };
  };

  it('keeps what was saved and applies the new migration to it', async () => {
    const v1 = await openDb({ factory });
    const astrid = await createProfile(v1, { name: 'Astrid', animal: 'fox' });
    const elof = await createProfile(v1, { name: 'Elof', animal: 'bear' });
    v1.close();

    const v2 = await openDb({ factory, version: 4, migrations: { ...MIGRATIONS, 4: toV4 } });

    expect(v2.version).toBe(4);
    expect(v2.objectStoreNames.contains('extras')).toBe(true);
    expect(await listProfiles(v2)).toEqual([
      { ...astrid, favouriteColour: 'blue' },
      { ...elof, favouriteColour: 'blue' },
    ]);
    v2.close();
  });

  it('does not run migrations that have already run', async () => {
    const v1 = await openDb({ factory });
    v1.close();
    const spy = vi.fn();
    const v2 = await openDb({
      factory,
      version: 4,
      migrations: { ...MIGRATIONS, 1: spy, 2: spy, 3: spy, 4: toV4 },
    });
    expect(spy).not.toHaveBeenCalled();
    v2.close();
  });
});
