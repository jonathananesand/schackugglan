import { create } from 'zustand';
import { openDb } from '../../storage/db';
import { awardStickers, deleteStickersFor, listStickers } from '../../storage/stickers-repo';
import { isStickerId, STICKER_IDS, type StickerId } from './sticker-ids';

/**
 * - idle: nothing asked yet.
 * - loading: reading what this profile has earned.
 * - ready: `owned` is the truth for `profileId`.
 */
export type StickersStatus = 'idle' | 'loading' | 'ready';

export interface StickersState {
  status: StickersStatus;
  /** Whose stickers `owned` is: a profile id, or null for nobody (kept for this visit only). */
  profileId: number | null;
  /** The stickers earned by `profileId`, in the order of the sticker book. */
  owned: readonly StickerId[];
  /** Reading or saving failed, so some of this is only kept until the page is closed. */
  unsaved: boolean;
  /**
   * Reads the stickers of a profile (or of nobody: none). Does nothing if that is what is already
   * loaded, unless the read failed: then it reads again, and keeps what was awarded in the
   * meantime. Never rejects: if storage does not work, `owned` is empty and `unsaved` is set.
   */
  load: (profileId: number | null) => Promise<void>;
  /**
   * Reads again what is in storage for the profile that is loaded, even if it is loaded already
   * (a backup restore changes storage under the store). Does nothing if nothing was loaded.
   * Never rejects.
   */
  reload: () => Promise<void>;
  /**
   * Gives a profile these stickers (ids that are not stickers are ignored). They count at once;
   * the returned promise is done when they are saved (or have failed to: `unsaved`) and answers
   * the ones that are new to this profile, for the caller to celebrate. Awarding again is safe,
   * and nothing is ever taken back. Never rejects. For nobody it is only kept in memory.
   */
  award: (profileId: number | null, stickerIds: readonly string[]) => Promise<StickerId[]>;
  /**
   * Takes back every sticker a profile has earned, in storage and on screen. Answers whether it
   * worked; if not, nothing changed. Never rejects. Another profile that is loaded is untouched.
   */
  clear: (profileId: number) => Promise<boolean>;
}

export interface StickersDeps {
  /** How to get at the database. Tests give it one that uses `fake-indexeddb`. */
  open?: () => Promise<IDBDatabase>;
}

/** Without doubles, in the order of the sticker book. */
const inBookOrder = (ids: Iterable<StickerId>): StickerId[] => {
  const has = new Set(ids);
  return STICKER_IDS.filter((id) => has.has(id));
};

export function createStickersStore({ open = () => openDb() }: StickersDeps = {}) {
  let db: Promise<IDBDatabase> | undefined;
  let loading: { profileId: number | null; promise: Promise<void> } | undefined;
  /** The last read of the loaded profile failed, so the next `load` of it reads again. */
  let readFailed = false;
  /** One open per page. A failed open is forgotten, so the next try really tries again. */
  const connect = () =>
    (db ??= open().catch((error: unknown) => {
      db = undefined;
      throw error;
    }));

  const store = create<StickersState>((set, get) => ({
    status: 'idle',
    profileId: null,
    owned: [],
    unsaved: false,

    load(profileId) {
      const { status, profileId: current } = get();
      const loaded = status !== 'idle' && current === profileId;
      if (loaded && loading?.profileId === profileId) return loading.promise;
      if (loaded && !readFailed) return Promise.resolve();
      // A new read after a failed one keeps showing what is there; a read for someone else starts clean.
      const retry = loaded;
      if (!retry) set({ status: 'loading', profileId, owned: [], unsaved: false });
      readFailed = false;
      const promise = (async () => {
        let read: StickerId[] = [];
        let failed = false;
        if (profileId !== null) {
          try {
            const records = await listStickers(await connect(), profileId);
            read = records.map((record) => record.stickerId).filter(isStickerId);
          } catch {
            failed = true;
          }
        }
        // Someone else was asked for in the meantime: this answer is too late.
        if (get().profileId === profileId) {
          // Stickers awarded while the read was failing are only in memory: they stay, and are
          // still not saved.
          let unsaved = failed;
          if (retry) {
            const saved = new Set(read);
            for (const id of get().owned) {
              if (!saved.has(id)) {
                read.push(id);
                unsaved = true;
              }
            }
          }
          readFailed = failed;
          set({ status: 'ready', owned: inBookOrder(read), unsaved });
        }
        if (loading?.profileId === profileId) loading = undefined;
      })();
      loading = { profileId, promise };
      return promise;
    },

    reload() {
      const { status, profileId } = get();
      if (status === 'idle') return Promise.resolve();
      // As if nothing was loaded: the read replaces what is shown, also what was only in memory.
      set({ status: 'idle' });
      return get().load(profileId);
    },

    async award(profileId, stickerIds) {
      const wanted = [...new Set(stickerIds.filter(isStickerId))];
      const now = get();
      if (now.status !== 'ready' || now.profileId !== profileId) await get().load(profileId);
      // Another profile may have been loaded while this waited: its stickers are not touched.
      let fresh: StickerId[] | undefined;
      if (get().profileId === profileId) {
        const has = new Set(get().owned);
        fresh = wanted.filter((id) => !has.has(id));
        if (fresh.length > 0) set({ owned: inBookOrder([...has, ...fresh]) });
      }
      if (profileId === null) return fresh ?? [];
      try {
        const added = await awardStickers(await connect(), profileId, wanted);
        return fresh ?? inBookOrder(added.map((record) => record.stickerId).filter(isStickerId));
      } catch {
        if (get().profileId === profileId) set({ unsaved: true });
        return fresh ?? [];
      }
    },

    async clear(profileId) {
      try {
        await deleteStickersFor(await connect(), profileId);
      } catch {
        return false;
      }
      if (get().profileId === profileId) {
        // Nothing is left to save, and what is shown is now the truth.
        readFailed = false;
        set({ owned: [], unsaved: false });
      }
      return true;
    },
  }));

  return Object.assign(store, {
    /** For tests: back to "idle" with a new database connection on the next use. */
    reset() {
      void db?.then(
        (open) => open.close(),
        () => {},
      );
      db = undefined;
      loading = undefined;
      readFailed = false;
      store.setState(store.getInitialState(), true);
    },
  });
}

/** The one store of the app. */
export const useStickers = createStickersStore();
