import { openDb } from '../../storage/db';
import { loadOwlHelpsOnDevice, saveOwlHelpsOnDevice } from '../../storage/device-prefs';
import { getOwlHelps, setOwlHelps } from '../../storage/settings-repo';

export interface OwlHelpsSettingDeps {
  /** How to get at the database. Tests give it one that uses `fake-indexeddb`. */
  open?: () => Promise<IDBDatabase>;
}

/**
 * Where "Ugglan hjälper mig" is remembered. For a chosen profile it is in that profile's
 * `settings` record in IndexedDB: a new profile starts with it off. With nobody chosen, or when
 * the database cannot be used, it is remembered on the device instead, so the child still gets
 * what they chose. Neither method ever rejects: not being able to remember is not worth stopping
 * a game for.
 */
export function createOwlHelpsSetting({ open = () => openDb() }: OwlHelpsSettingDeps = {}) {
  let db: Promise<IDBDatabase> | undefined;
  /** One open per page. A failed open is forgotten, so the next call tries again. */
  const connect = () =>
    (db ??= open().catch((error: unknown) => {
      db = undefined;
      throw error;
    }));

  return {
    async load(profileId: number | null): Promise<boolean> {
      if (profileId === null) return loadOwlHelpsOnDevice();
      try {
        return await getOwlHelps(await connect(), profileId);
      } catch {
        return loadOwlHelpsOnDevice();
      }
    },

    async save(profileId: number | null, on: boolean): Promise<void> {
      if (profileId !== null) {
        try {
          await setOwlHelps(await connect(), profileId, on);
          return;
        } catch {
          // Fall through to the device.
        }
      }
      saveOwlHelpsOnDevice(on);
    },
  };
}

/** The one setting of the app. */
export const owlHelpsSetting = createOwlHelpsSetting();
