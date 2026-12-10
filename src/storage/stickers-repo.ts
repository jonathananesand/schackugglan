import { promisify, transact } from './db';
import { STORES, type StickerRecord } from './schema';

const { stickers } = STORES;

/** The stickers this profile has earned, in id order. Empty for a profile with none. */
export function listStickers(db: IDBDatabase, profileId: number): Promise<StickerRecord[]> {
  return transact(db, stickers, 'readonly', (tx) =>
    promisify<StickerRecord[]>(tx.objectStore(stickers).index('profileId').getAll(profileId)),
  );
}

/** Takes back every sticker this profile has earned, and nobody else's. The profile itself stays. */
export function deleteStickersFor(db: IDBDatabase, profileId: number): Promise<void> {
  return transact(db, stickers, 'readwrite', async (tx) => {
    const store = tx.objectStore(stickers);
    for (const key of await promisify(store.index('profileId').getAllKeys(profileId))) {
      store.delete(key);
    }
  });
}

/**
 * Records that a profile earned these stickers. Safe to repeat: a sticker the profile already has
 * is left exactly as it was (it keeps the time it was first earned), and nothing is ever removed.
 * Answers only the records that were new, so the caller knows what to celebrate.
 */
export function awardStickers(
  db: IDBDatabase,
  profileId: number,
  stickerIds: readonly string[],
): Promise<StickerRecord[]> {
  return transact(db, stickers, 'readwrite', async (tx) => {
    const store = tx.objectStore(stickers);
    const added: StickerRecord[] = [];
    for (const stickerId of new Set(stickerIds)) {
      const current = await promisify<StickerRecord | undefined>(store.get([profileId, stickerId]));
      if (current) continue;
      const record: StickerRecord = { profileId, stickerId, earnedAt: Date.now() };
      await promisify(store.put(record));
      added.push(record);
    }
    return added;
  });
}
