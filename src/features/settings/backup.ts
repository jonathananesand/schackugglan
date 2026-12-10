import { readAllData, replaceAllData } from '../../storage/backup-repo';
import { CURRENT_VERSION } from '../../storage/schema';
import { BACKUP_FORMAT, type Backup } from './backup-parse';

/**
 * The backup file: one JSON file with `app`, `format`, `dbVersion`, `exportedAt` (milliseconds, for
 * people to read), and the lists `profiles`, `progress`, `stickers`, `settings` and `games`.
 * What each holds, and why `games` is always empty, is in `storage/backup-repo.ts`. Reading a file
 * back, and everything that is checked, is in `backup-parse.ts`.
 *
 * `format` is the shape of the file and `dbVersion` is the database it was made from. A change to
 * either one that an older app would misread must raise `format`: old apps then say "newer".
 */

const two = (n: number) => String(n).padStart(2, '0');

/** `schackugglan-backup-2026-12-10.json`, by the day on this device. */
export function backupFileName(date = new Date()): string {
  const day = `${date.getFullYear()}-${two(date.getMonth() + 1)}-${two(date.getDate())}`;
  return `schackugglan-backup-${day}.json`;
}

/** Everything on the device, as a backup. */
export async function createBackup(db: IDBDatabase): Promise<Backup> {
  const data = await readAllData(db);
  return { format: BACKUP_FORMAT, dbVersion: CURRENT_VERSION, ...data, games: [] };
}

export function serializeBackup(backup: Backup, now = new Date()): string {
  return JSON.stringify({ app: 'schackugglan', exportedAt: now.getTime(), ...backup }, null, 1);
}

export interface BackupSummary {
  players: number;
  lessons: number;
  stickers: number;
}

/** What is in a backup, for the question before it replaces anything. */
export function summarize(backup: Backup): BackupSummary {
  return {
    players: backup.profiles.length,
    lessons: backup.progress.length,
    stickers: backup.stickers.length,
  };
}

/**
 * Replaces everything on the device with a backup that `parseBackup` accepted: all or nothing.
 * Rejects if it could not (then nothing has changed).
 */
export function restoreBackup(db: IDBDatabase, backup: Backup): Promise<void> {
  return replaceAllData(db, backup);
}
