import { STORES } from './schema';

/**
 * A migration brings the database from the version before it to its own version. It runs inside
 * the `versionchange` transaction, so it can create stores and rewrite records, and if it throws
 * the whole upgrade is rolled back and the old data stays as it was.
 */
export type Migration = (db: IDBDatabase, tx: IDBTransaction) => void;

/** Keyed by the version each one produces. Version 2 and later are added here, never edited. */
export type Migrations = Readonly<Record<number, Migration>>;

/**
 * v0 to v1: a device with no database. `games` and `progress` are placeholders for T15 and the
 * lessons slice; they are created now so that those tickets do not each need a migration just to
 * add an empty store.
 */
const toV1: Migration = (db) => {
  db.createObjectStore(STORES.profiles, { keyPath: 'id', autoIncrement: true });
  db.createObjectStore(STORES.settings, { keyPath: 'key' });
  const games = db.createObjectStore(STORES.games, { keyPath: 'id', autoIncrement: true });
  games.createIndex('profileId', 'profileId');
  db.createObjectStore(STORES.progress, { keyPath: 'profileId' });
};

export const MIGRATIONS: Migrations = { 1: toV1 };

/** Runs every migration after `oldVersion` up to and including `newVersion`, in order. */
export function runMigrations(
  db: IDBDatabase,
  tx: IDBTransaction,
  oldVersion: number,
  newVersion: number,
  migrations: Migrations = MIGRATIONS,
): void {
  for (let version = oldVersion + 1; version <= newVersion; version += 1) {
    const migrate = migrations[version];
    if (!migrate) throw new Error(`No migration to version ${version}`);
    migrate(db, tx);
  }
}
