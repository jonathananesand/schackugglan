import { create } from 'zustand';
import { openDb } from '../../storage/db';
import { deleteProgressFor, listProgress, saveLessonProgress } from '../../storage/progress-repo';
import type { DoneLessons } from './unlock';

/**
 * - idle: nothing asked yet.
 * - loading: reading what this profile has done.
 * - ready: `done` is the truth for `profileId`.
 */
export type ProgressStatus = 'idle' | 'loading' | 'ready';

export interface ProgressState {
  status: ProgressStatus;
  /** Whose progress `done` is: a profile id, or null for nobody (kept for this visit only). */
  profileId: number | null;
  /** The lessons done by `profileId`, with their stars. */
  done: DoneLessons;
  /** Reading or saving failed, so some of this is only kept until the page is closed. */
  unsaved: boolean;
  /**
   * Reads the progress of a profile (or of nobody: empty). Does nothing if that is what is
   * already loaded, unless the read failed: then it reads again, and keeps what was completed in
   * the meantime. Never rejects: if storage does not work, `done` is empty and `unsaved` is set.
   */
  load: (profileId: number | null) => Promise<void>;
  /**
   * Reads again what is in storage for the profile that is loaded, even if it is loaded already
   * (a backup restore changes storage under the store). Does nothing if nothing was loaded.
   * Never rejects.
   */
  reload: () => Promise<void>;
  /**
   * Records a completed lesson for a profile. It counts at once; the returned promise is done when
   * it is saved (or has failed to: `unsaved`). Keeps the best stars. Never rejects. For nobody it
   * is only kept in memory.
   */
  complete: (profileId: number | null, lessonId: string, stars: number) => Promise<void>;
  /**
   * Takes back everything a profile has completed, in storage and on screen. Answers whether it
   * worked; if not, nothing changed. Never rejects. Another profile that is loaded is untouched.
   */
  clear: (profileId: number) => Promise<boolean>;
}

export interface ProgressDeps {
  /** How to get at the database. Tests give it one that uses `fake-indexeddb`. */
  open?: () => Promise<IDBDatabase>;
}

export function createProgressStore({ open = () => openDb() }: ProgressDeps = {}) {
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

  const store = create<ProgressState>((set, get) => ({
    status: 'idle',
    profileId: null,
    done: {},
    unsaved: false,

    load(profileId) {
      const { status, profileId: current } = get();
      const loaded = status !== 'idle' && current === profileId;
      if (loaded && loading?.profileId === profileId) return loading.promise;
      if (loaded && !readFailed) return Promise.resolve();
      // A new read after a failed one keeps showing what is there; a read for someone else starts clean.
      const retry = loaded;
      if (!retry) set({ status: 'loading', profileId, done: {}, unsaved: false });
      readFailed = false;
      const promise = (async () => {
        const done: Record<string, { stars: number }> = {};
        let failed = false;
        if (profileId !== null) {
          try {
            for (const record of await listProgress(await connect(), profileId)) {
              done[record.lessonId] = { stars: record.stars };
            }
          } catch {
            failed = true;
          }
        }
        // Someone else was asked for in the meantime: this answer is too late.
        if (get().profileId === profileId) {
          // Lessons completed while the read was failing are only in memory: they stay, and are
          // still not saved.
          let unsaved = failed;
          if (retry) {
            for (const [lessonId, { stars }] of Object.entries(get().done)) {
              if (stars > (done[lessonId]?.stars ?? 0)) {
                done[lessonId] = { stars };
                unsaved = true;
              }
            }
          }
          readFailed = failed;
          set({ status: 'ready', done, unsaved });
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

    async complete(profileId, lessonId, stars) {
      const now = get();
      if (now.status !== 'ready' || now.profileId !== profileId) await get().load(profileId);
      // Another profile may have been loaded while this waited: its progress is not touched.
      if (get().profileId === profileId) {
        set((state) => ({
          done: {
            ...state.done,
            [lessonId]: { stars: Math.max(stars, state.done[lessonId]?.stars ?? 0) },
          },
        }));
      }
      if (profileId === null) return;
      try {
        await saveLessonProgress(await connect(), profileId, lessonId, stars);
      } catch {
        if (get().profileId === profileId) set({ unsaved: true });
      }
    },

    async clear(profileId) {
      try {
        await deleteProgressFor(await connect(), profileId);
      } catch {
        return false;
      }
      if (get().profileId === profileId) {
        // Nothing is left to save, and what is shown is now the truth.
        readFailed = false;
        set({ done: {}, unsaved: false });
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
export const useProgress = createProgressStore();
