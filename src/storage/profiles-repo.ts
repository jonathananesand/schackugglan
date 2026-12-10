import { promisify, transact } from './db';
import { STORES, type NewProfile, type Profile } from './schema';
import { profileSettingPrefix } from './settings-repo';

const { profiles } = STORES;

/** All profiles, in the order they were created. */
export function listProfiles(db: IDBDatabase): Promise<Profile[]> {
  return transact(db, profiles, 'readonly', (tx) =>
    promisify<Profile[]>(tx.objectStore(profiles).getAll()),
  );
}

export function getProfile(db: IDBDatabase, id: number): Promise<Profile | undefined> {
  return transact(db, profiles, 'readonly', (tx) =>
    promisify<Profile | undefined>(tx.objectStore(profiles).get(id)),
  );
}

export function createProfile(db: IDBDatabase, input: NewProfile): Promise<Profile> {
  return transact(db, profiles, 'readwrite', async (tx) => {
    const record = { name: input.name, animal: input.animal, createdAt: Date.now() };
    const id = await promisify(tx.objectStore(profiles).add(record));
    return { ...record, id: Number(id) };
  });
}

/** Changes the name or animal. Answers the updated profile, or `undefined` if there is no such one. */
export function updateProfile(
  db: IDBDatabase,
  id: number,
  changes: Partial<NewProfile>,
): Promise<Profile | undefined> {
  return transact(db, profiles, 'readwrite', async (tx) => {
    const store = tx.objectStore(profiles);
    const current = await promisify<Profile | undefined>(store.get(id));
    if (!current) return undefined;
    const next: Profile = {
      ...current,
      ...(changes.name !== undefined && { name: changes.name }),
      ...(changes.animal !== undefined && { animal: changes.animal }),
    };
    await promisify(store.put(next));
    return next;
  });
}

/** Removes the profile and everything that belongs to it, or does nothing if there is none. */
export function deleteProfile(db: IDBDatabase, id: number): Promise<void> {
  return transact(
    db,
    [profiles, STORES.games, STORES.progress, STORES.stickers, STORES.settings],
    'readwrite',
    async (tx) => {
      tx.objectStore(profiles).delete(id);
      for (const name of [STORES.progress, STORES.stickers]) {
        const store = tx.objectStore(name);
        for (const key of await promisify(store.index('profileId').getAllKeys(id))) {
          store.delete(key);
        }
      }
      // A few records at most, so reading the keys is simpler than a key range.
      const prefix = profileSettingPrefix(id);
      const settings = tx.objectStore(STORES.settings);
      for (const key of await promisify(settings.getAllKeys())) {
        if (typeof key === 'string' && key.startsWith(prefix)) settings.delete(key);
      }
      const games = tx.objectStore(STORES.games);
      const keys = await promisify(games.index('profileId').getAllKeys(id));
      for (const key of keys) games.delete(key);
    },
  );
}
