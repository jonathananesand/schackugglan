import { promisify, transact } from './db';
import { STORES } from './schema';

const { settings } = STORES;

/** One record per setting, in the `settings` store that version 1 made: `{ key, value }`. */
interface Setting {
  key: string;
  value: unknown;
}

/** The key of a setting that belongs to one profile. `deleteProfile` removes every key with this prefix. */
export const profileSettingPrefix = (profileId: number) => `profile:${profileId}:`;

export const owlHelpsKey = (profileId: number) => `${profileSettingPrefix(profileId)}owlHelps`;

/** Whether "Ugglan hjälper mig" is on for this profile. Off when it was never set. */
export function getOwlHelps(db: IDBDatabase, profileId: number): Promise<boolean> {
  return transact(db, settings, 'readonly', async (tx) => {
    const record = await promisify<Setting | undefined>(
      tx.objectStore(settings).get(owlHelpsKey(profileId)),
    );
    return record?.value === true;
  });
}

export function setOwlHelps(db: IDBDatabase, profileId: number, on: boolean): Promise<void> {
  return transact(db, settings, 'readwrite', async (tx) => {
    await promisify(tx.objectStore(settings).put({ key: owlHelpsKey(profileId), value: on }));
  });
}
