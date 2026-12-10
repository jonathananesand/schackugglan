import { openDb } from '../../storage/db';
import { createBackup } from './backup';
import type { Backup } from './backup-parse';

/** Reads everything on the device as a backup. Rejects if the database cannot be read. */
export async function exportBackup(): Promise<Backup> {
  const db = await openDb();
  try {
    return await createBackup(db);
  } finally {
    db.close();
  }
}
