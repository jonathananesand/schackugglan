import { create } from 'zustand';
import { openDb, StorageError, type StorageErrorCode } from '../../storage/db';
import { loadActiveProfileId, saveActiveProfileId } from '../../storage/device-prefs';
import {
  createProfile,
  deleteProfile,
  listProfiles,
  updateProfile,
} from '../../storage/profiles-repo';
import type { Profile } from '../../storage/schema';
import { isAvatarAnimal } from './avatars';

export const MAX_NAME_LENGTH = 20;

const letters = (name: string) => Array.from(name);

/**
 * The first 20 letters of what was typed. Counted as the store counts them (code points), which
 * an input's `maxLength` does not: it counts UTF-16 units and would cut an emoji name in half.
 */
export const clampName = (name: string) => letters(name).slice(0, MAX_NAME_LENGTH).join('');

/**
 * - idle: nothing asked yet.
 * - loading: waiting for the database.
 * - ready: `profiles` is the truth (it may be empty: first run).
 * - unavailable: this browser cannot store anything (no IndexedDB, private mode). The app works,
 *   nothing is saved, and there are no profiles.
 * - error: something else went wrong while reading (`error` says what). Worth a retry.
 */
export type ProfilesStatus = 'idle' | 'loading' | 'ready' | 'unavailable' | 'error';

export type CreateResult =
  { ok: true; profile: Profile } | { ok: false; reason: 'name' | 'animal' | StorageErrorCode };

export type UpdateResult =
  | { ok: true; profile: Profile }
  | { ok: false; reason: 'name' | 'animal' | 'missing' | StorageErrorCode };

export type RemoveResult = { ok: true } | { ok: false; reason: StorageErrorCode };

export interface ProfilesState {
  status: ProfilesStatus;
  /** In the order they were made. */
  profiles: Profile[];
  /** Who is playing on this device, or null. Always one of `profiles` or null. */
  activeId: number | null;
  /** Why the last load failed, while `status` is 'error'. */
  error: StorageErrorCode | null;
  /**
   * Reads the profiles and the remembered choice. Does nothing while loading or once ready; after
   * a failure it tries again, which is what a retry button calls.
   */
  load: () => Promise<void>;
  /**
   * Reads the profiles and the remembered choice again, also when they are loaded already (a
   * backup restore changes them under the store). The old list stays on screen while it reads.
   */
  reload: () => Promise<void>;
  /** Makes and stores a profile, and makes it the active one. Never rejects: failures are in the result. */
  create: (input: { name: string; animal: string }) => Promise<CreateResult>;
  /**
   * Renames a profile and changes its animal, with the same rules as `create`. Never rejects.
   * Who is playing does not change. "missing" means the database no longer has that profile.
   */
  update: (id: number, input: { name: string; animal: string }) => Promise<UpdateResult>;
  /**
   * Removes a profile with its games and progress, and nothing of anyone else. If it was the
   * active one, nobody is active afterwards. Never rejects; on failure nothing has changed.
   */
  remove: (id: number) => Promise<RemoveResult>;
  /** Chooses who plays and remembers it on this device. Someone who is not in the list is ignored. */
  select: (id: number | null) => void;
}

export interface ProfilesDeps {
  /** How to get at the database. Tests give it one that uses `fake-indexeddb`. */
  open?: () => Promise<IDBDatabase>;
}

/** The profile of the person playing, or undefined. */
export const activeProfile = (state: ProfilesState): Profile | undefined =>
  state.profiles.find((profile) => profile.id === state.activeId);

const codeOf = (error: unknown): StorageErrorCode =>
  error instanceof StorageError ? error.code : 'unavailable';

export function createProfilesStore({ open = () => openDb() }: ProfilesDeps = {}) {
  let db: Promise<IDBDatabase> | undefined;
  let loading: Promise<void> | undefined;
  /** One open per page. A failed open is forgotten, so a retry really tries again. */
  const connect = () =>
    (db ??= open().catch((error: unknown) => {
      db = undefined;
      throw error;
    }));

  /** Takes someone out of the list; if they were playing, nobody is. */
  const forget = (id: number) => {
    store.setState((state) => ({ profiles: state.profiles.filter((p) => p.id !== id) }));
    if (store.getState().activeId === id) store.getState().select(null);
  };

  /** Reads the profiles and the remembered choice. Shows "loading" only when there is nothing to show yet. */
  const read = () =>
    (loading ??= (async () => {
      if (store.getState().status !== 'ready') store.setState({ status: 'loading', error: null });
      try {
        const profiles = await listProfiles(await connect());
        const remembered = loadActiveProfileId();
        const activeId = profiles.some((p) => p.id === remembered) ? remembered : null;
        if (activeId !== remembered) saveActiveProfileId(null);
        store.setState({ status: 'ready', profiles, activeId, error: null });
      } catch (error) {
        const code = codeOf(error);
        store.setState(
          code === 'unavailable'
            ? { status: 'unavailable', profiles: [], activeId: null }
            : { status: 'error', error: code },
        );
      } finally {
        loading = undefined;
      }
    })());

  const store = create<ProfilesState>((set, get) => ({
    status: 'idle',
    profiles: [],
    activeId: null,
    error: null,

    load() {
      return get().status === 'ready' ? Promise.resolve() : read();
    },

    reload: () => read(),

    async create({ name, animal }) {
      const trimmed = name.trim();
      if (trimmed === '' || letters(trimmed).length > MAX_NAME_LENGTH) {
        return { ok: false, reason: 'name' };
      }
      if (!isAvatarAnimal(animal)) return { ok: false, reason: 'animal' };
      if (get().status !== 'ready') return { ok: false, reason: 'unavailable' };
      try {
        const profile = await createProfile(await connect(), { name: trimmed, animal });
        set((state) => ({ profiles: [...state.profiles, profile] }));
        get().select(profile.id);
        return { ok: true, profile };
      } catch (error) {
        return { ok: false, reason: codeOf(error) };
      }
    },

    async update(id, { name, animal }) {
      const trimmed = name.trim();
      if (trimmed === '' || letters(trimmed).length > MAX_NAME_LENGTH) {
        return { ok: false, reason: 'name' };
      }
      if (!isAvatarAnimal(animal)) return { ok: false, reason: 'animal' };
      if (get().status !== 'ready') return { ok: false, reason: 'unavailable' };
      try {
        const profile = await updateProfile(await connect(), id, { name: trimmed, animal });
        if (!profile) {
          // Gone from the database (removed in another tab): the list should not keep showing it.
          forget(id);
          return { ok: false, reason: 'missing' };
        }
        set((state) => ({ profiles: state.profiles.map((p) => (p.id === id ? profile : p)) }));
        return { ok: true, profile };
      } catch (error) {
        return { ok: false, reason: codeOf(error) };
      }
    },

    async remove(id) {
      if (get().status !== 'ready') return { ok: false, reason: 'unavailable' };
      try {
        await deleteProfile(await connect(), id);
        forget(id);
        return { ok: true };
      } catch (error) {
        return { ok: false, reason: codeOf(error) };
      }
    },

    select(id) {
      if (id !== null && !get().profiles.some((p) => p.id === id)) return;
      saveActiveProfileId(id);
      set({ activeId: id });
    },
  }));

  return Object.assign(store, {
    /** For tests: back to "idle" with a new database connection on the next `load`. */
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
export const useProfiles = createProfilesStore();
