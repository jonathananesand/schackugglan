import { create } from 'zustand';
import { openDb } from '../../storage/db';
import { listProgress, saveLessonProgress } from '../../storage/progress-repo';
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
   * already loaded. Never rejects: if storage does not work, `done` is empty and `unsaved` is set.
   */
  load: (profileId: number | null) => Promise<void>;
  /**
   * Records a completed lesson for a profile. It counts at once; the returned promise is done when
   * it is saved (or has failed to: `unsaved`). Keeps the best stars. Never rejects. For nobody it
   * is only kept in memory.
   */
  complete: (profileId: number | null, lessonId: string, stars: number) => Promise<void>;
}

export interface ProgressDeps {
  /** How to get at the database. Tests give it one that uses `fake-indexeddb`. */
  open?: () => Promise<IDBDatabase>;
}

export function createProgressStore({ open = () => openDb() }: ProgressDeps = {}) {
  let db: Promise<IDBDatabase> | undefined;
  let loading: { profileId: number | null; promise: Promise<void> } | undefined;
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
      if (status !== 'idle' && current === profileId) return loading?.promise ?? Promise.resolve();
      set({ status: 'loading', profileId, done: {}, unsaved: false });
      const promise = (async () => {
        const done: Record<string, { stars: number }> = {};
        let unsaved = false;
        if (profileId !== null) {
          try {
            for (const record of await listProgress(await connect(), profileId)) {
              done[record.lessonId] = { stars: record.stars };
            }
          } catch {
            unsaved = true;
          }
        }
        // Someone else was asked for in the meantime: this answer is too late.
        if (get().profileId === profileId) set({ status: 'ready', done, unsaved });
        if (loading?.profileId === profileId) loading = undefined;
      })();
      loading = { profileId, promise };
      return promise;
    },

    async complete(profileId, lessonId, stars) {
      const now = get();
      if (now.status !== 'ready' || now.profileId !== profileId) await get().load(profileId);
      set((state) => ({
        done: {
          ...state.done,
          [lessonId]: { stars: Math.max(stars, state.done[lessonId]?.stars ?? 0) },
        },
      }));
      if (profileId === null) return;
      try {
        await saveLessonProgress(await connect(), profileId, lessonId, stars);
      } catch {
        set({ unsaved: true });
      }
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
      store.setState(store.getInitialState(), true);
    },
  });
}

/** The one store of the app. */
export const useProgress = createProgressStore();
