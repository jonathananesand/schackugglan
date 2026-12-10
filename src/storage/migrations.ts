import { STORES } from './schema';

/**
 * A migration brings the database from the version before it to its own version. It runs inside
 * the `versionchange` transaction, so it can create stores and rewrite records, and if it throws
 * the whole upgrade is rolled back and the old data stays as it was.
 */
export type Migration = (db: IDBDatabase, tx: IDBTransaction) => void;

/** Keyed by the version each one produces. A new version is added here, an old one is never edited. */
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

/**
 * v1 to v2: `progress` becomes one record per profile and lesson, `[profileId, lessonId]`, with an
 * index on `profileId` to read one profile's lessons. Nothing wrote to the v1 placeholder (one
 * record per profile), so it is replaced; profiles, settings and games are not touched.
 */
const toV2: Migration = (db) => {
  db.deleteObjectStore(STORES.progress);
  const progress = db.createObjectStore(STORES.progress, { keyPath: ['profileId', 'lessonId'] });
  progress.createIndex('profileId', 'profileId');
};

/**
 * v2 to v3: the new `stickers` store, one record per profile and sticker, `[profileId, stickerId]`,
 * with an index on `profileId` to read one profile's stickers. Only adds a store: profiles,
 * settings, games and progress are not touched.
 */
const toV3: Migration = (db) => {
  const stickers = db.createObjectStore(STORES.stickers, { keyPath: ['profileId', 'stickerId'] });
  stickers.createIndex('profileId', 'profileId');
};

export const MIGRATIONS: Migrations = { 1: toV1, 2: toV2, 3: toV3 };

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
