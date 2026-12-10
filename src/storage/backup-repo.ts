import { promisify, transact } from './db';
import { STORES, type Profile, type ProgressRecord, type StickerRecord } from './schema';
import { owlHelpsKey } from './settings-repo';

/**
 * Everything a backup holds, as the app stores it. Two decisions about what that is, from reading
 * the repositories:
 *
 * - `settings`: the only record the app writes is "Ugglan hjälper mig" per profile
 *   (`profile:<id>:owlHelps`, a boolean). It is here as `{ profileId, owlHelps }`. What the setup
 *   screen remembers (the opponent, the colour, who is playing) lives in `localStorage` on this
 *   device, is about the device and not about a child, and is not part of a backup.
 * - `games`: the store exists, but nothing writes to it. The game being played is only in memory
 *   and an unfinished game is never kept, and no game history exists yet. So there are no finished
 *   games to save and the backup has none. When game saving is added, the backup `format` has to
 *   grow with it (see `features/settings/backup.ts`).
 */
export interface BackupData {
  profiles: Profile[];
  progress: ProgressRecord[];
  stickers: StickerRecord[];
  settings: { profileId: number; owlHelps: boolean }[];
}

const names = [
  STORES.profiles,
  STORES.settings,
  STORES.games,
  STORES.progress,
  STORES.stickers,
] as const;

/**
 * Reads everything in one transaction, so it is one moment of the data. Records that belong to no
 * profile (progress kept for "nobody", or left behind) are not included: a backup never points at
 * a profile it does not hold.
 */
export function readAllData(db: IDBDatabase): Promise<BackupData> {
  return transact(
    db,
    [STORES.profiles, STORES.settings, STORES.progress, STORES.stickers],
    'readonly',
    async (tx) => {
      const [profiles, progress, stickers, settings] = await Promise.all([
        promisify<Profile[]>(tx.objectStore(STORES.profiles).getAll()),
        promisify<ProgressRecord[]>(tx.objectStore(STORES.progress).getAll()),
        promisify<StickerRecord[]>(tx.objectStore(STORES.stickers).getAll()),
        promisify<{ key: string; value: unknown }[]>(tx.objectStore(STORES.settings).getAll()),
      ]);
      const ids = new Set(profiles.map((profile) => profile.id));
      const values = new Map(settings.map((setting) => [setting.key, setting.value]));
      return {
        profiles: profiles.map(({ id, name, animal, createdAt }) => ({
          id,
          name,
          animal,
          createdAt,
        })),
        progress: progress
          .filter((record) => ids.has(record.profileId))
          .map(({ profileId, lessonId, stars, completedAt }) => ({
            profileId,
            lessonId,
            stars,
            completedAt,
          })),
        stickers: stickers
          .filter((record) => ids.has(record.profileId))
          .map(({ profileId, stickerId, earnedAt }) => ({ profileId, stickerId, earnedAt })),
        settings: profiles
          .filter((profile) => values.has(owlHelpsKey(profile.id)))
          .map((profile) => ({
            profileId: profile.id,
            owlHelps: values.get(owlHelpsKey(profile.id)) === true,
          })),
      };
    },
  );
}

/**
 * Replaces everything on the device with `data`, in ONE transaction: every store is emptied and
 * filled again, and if anything fails the transaction is rolled back and nothing has changed.
 * `data` must already be checked (`features/settings/backup-parse.ts`); this does not look at it.
 *
 * Profile ids are kept as they are in `data`, so the progress, stickers and settings that point at
 * them stay right. `profiles` is an auto-increment store. IndexedDB moves its key generator past
 * any whole number key that is stored (a `put` with id 9 makes the next `add` give 10 or more), and
 * emptying a store does not move the generator back. So the next new profile can never get an id
 * that the restore used, whether the file's ids were higher or lower than the device's.
 * `games` is emptied too: its records would point at profiles that are gone.
 */
export function replaceAllData(db: IDBDatabase, data: BackupData): Promise<void> {
  return transact(db, [...names], 'readwrite', async (tx) => {
    for (const name of names) tx.objectStore(name).clear();
    const requests: IDBRequest[] = [];
    for (const profile of data.profiles) {
      requests.push(tx.objectStore(STORES.profiles).put({ ...profile }));
    }
    for (const record of data.progress) {
      requests.push(tx.objectStore(STORES.progress).put({ ...record }));
    }
    for (const record of data.stickers) {
      requests.push(tx.objectStore(STORES.stickers).put({ ...record }));
    }
    for (const { profileId, owlHelps } of data.settings) {
      requests.push(
        tx.objectStore(STORES.settings).put({ key: owlHelpsKey(profileId), value: owlHelps }),
      );
    }
    await Promise.all(requests.map((request) => promisify(request)));
  });
}
