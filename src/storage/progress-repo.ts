import { promisify, transact } from './db';
import { STORES, type ProgressRecord } from './schema';

const { progress } = STORES;

/** The lessons this profile has completed, with their stars. Empty for a profile with none. */
export function listProgress(db: IDBDatabase, profileId: number): Promise<ProgressRecord[]> {
  return transact(db, progress, 'readonly', (tx) =>
    promisify<ProgressRecord[]>(tx.objectStore(progress).index('profileId').getAll(profileId)),
  );
}

/** Clears every lesson this profile has completed, and nobody else's. The profile itself stays. */
export function deleteProgressFor(db: IDBDatabase, profileId: number): Promise<void> {
  return transact(db, progress, 'readwrite', async (tx) => {
    const store = tx.objectStore(progress);
    for (const key of await promisify(store.index('profileId').getAllKeys(profileId))) {
      store.delete(key);
    }
  });
}

/**
 * Records that a profile completed a lesson with this many stars (0 for done without stars, which
 * is what the placement check writes for a lesson it skips). Doing a lesson again keeps the best
 * stars, so a replay never takes one away, and keeps the time of the first completion. Answers the
 * record as it is stored.
 */
export function saveLessonProgress(
  db: IDBDatabase,
  profileId: number,
  lessonId: string,
  stars: number,
): Promise<ProgressRecord> {
  return transact(db, progress, 'readwrite', async (tx) => {
    const store = tx.objectStore(progress);
    const current = await promisify<ProgressRecord | undefined>(store.get([profileId, lessonId]));
    const record: ProgressRecord = {
      profileId,
      lessonId,
      stars: Math.max(stars, current?.stars ?? 0),
      completedAt: current?.completedAt ?? Date.now(),
    };
    await promisify(store.put(record));
    return record;
  });
}
