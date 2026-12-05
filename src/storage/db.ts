import { MIGRATIONS, runMigrations, type Migrations } from './migrations';
import { CURRENT_VERSION, DB_NAME } from './schema';

export type StorageErrorCode =
  /** The device is out of space. Nothing from the failed write was kept. */
  | 'quota'
  /** Another tab runs an older version of the app and has not let go of the database. */
  | 'blocked'
  /** No IndexedDB, or the browser refuses it, or the data cannot be opened (private mode, a failed upgrade, data from a newer app). */
  | 'unavailable';

/** Everything that goes wrong in this folder surfaces as one of these. `cause` is the browser's error. */
export class StorageError extends Error {
  readonly code: StorageErrorCode;
  constructor(code: StorageErrorCode, cause?: unknown) {
    super(code, { cause });
    this.name = 'StorageError';
    this.code = code;
  }
}

function toStorageError(error: unknown): StorageError {
  if (error instanceof StorageError) return error;
  // Not `instanceof Error`: a DOMException from another realm (jsdom, an iframe) is not one.
  const quota =
    typeof error === 'object' &&
    error !== null &&
    (error as { name?: unknown }).name === 'QuotaExceededError';
  return new StorageError(quota ? 'quota' : 'unavailable', error);
}

export interface OpenOptions {
  name?: string;
  version?: number;
  migrations?: Migrations;
  /** The IndexedDB to use. Defaults to the browser's; tests pass a `fake-indexeddb` one. */
  factory?: IDBFactory | null;
}

/**
 * Opens the database, creating it or upgrading it through the migrations first. Rejects with a
 * `StorageError`. A failed upgrade is rolled back, so the old data is still there afterwards.
 */
export function openDb(options: OpenOptions = {}): Promise<IDBDatabase> {
  const { name = DB_NAME, version = CURRENT_VERSION, migrations = MIGRATIONS } = options;
  const factory = options.factory === undefined ? globalThis.indexedDB : options.factory;
  return new Promise((resolve, reject) => {
    if (!factory) return reject(new StorageError('unavailable'));
    let request: IDBOpenDBRequest;
    try {
      request = factory.open(name, version);
    } catch (error) {
      return reject(toStorageError(error));
    }
    let settled = false;
    let migrationError: unknown;
    request.onupgradeneeded = (event) => {
      const tx = request.transaction;
      if (!tx) return;
      try {
        runMigrations(request.result, tx, event.oldVersion, version, migrations);
      } catch (error) {
        migrationError = error;
        tx.abort();
      }
    };
    request.onblocked = () => {
      settled = true;
      reject(new StorageError('blocked'));
    };
    request.onsuccess = () => {
      const db = request.result;
      // Let a newer version of the app (another tab) upgrade the database instead of blocking it.
      db.onversionchange = () => db.close();
      if (settled)
        db.close(); // we already told the caller it was blocked
      else resolve(db);
    };
    request.onerror = () => {
      if (!settled) reject(toStorageError(migrationError ?? request.error));
    };
  });
}

/**
 * Runs `work` in one transaction and resolves with its result once the transaction has committed.
 * `work` starts requests and returns a promise for the value it wants; it must not wait on
 * anything but IndexedDB requests, or the transaction closes under it. If `work` fails, the
 * transaction is rolled back. Rejects with a `StorageError`.
 */
export function transact<T>(
  db: IDBDatabase,
  stores: string | string[],
  mode: IDBTransactionMode,
  work: (tx: IDBTransaction) => Promise<T>,
): Promise<T> {
  return new Promise((resolve, reject) => {
    let tx: IDBTransaction;
    try {
      tx = db.transaction(stores, mode);
    } catch (error) {
      return reject(toStorageError(error));
    }
    let result: T;
    tx.oncomplete = () => resolve(result);
    tx.onabort = () => reject(toStorageError(tx.error));
    const rollBack = (error: unknown) => {
      reject(toStorageError(error));
      try {
        tx.abort();
      } catch {
        // Already finished or aborted.
      }
    };
    work(tx).then((value) => {
      result = value;
    }, rollBack);
  });
}

/** An IndexedDB request as a promise. */
export function promisify<T>(request: IDBRequest<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}
