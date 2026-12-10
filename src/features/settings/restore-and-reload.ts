import { openDb } from '../../storage/db';
import { saveActiveProfileId } from '../../storage/device-prefs';
import { useProgress } from '../lessons/progress-store';
import { activeProfile, useProfiles } from '../profiles/profiles-store';
import { useStickers } from '../stickers/stickers-store';
import { restoreBackup } from './backup';
import type { Backup } from './backup-parse';

/**
 * Replaces everything on the device with a backup (all or nothing: if this rejects, nothing has
 * changed), then reads the three stores again so every screen shows the restored data without a
 * page reload.
 *
 * Who is playing is remembered on this device (not in the database). It stays if the file holds
 * the same player (same id, name and animal), and is forgotten otherwise: an id can mean another
 * child in another device's file, and the next screen should ask who is playing.
 */
export async function restoreAndReload(backup: Backup): Promise<void> {
  const playing = activeProfile(useProfiles.getState());
  const db = await openDb();
  try {
    await restoreBackup(db, backup);
  } finally {
    db.close();
  }
  const samePlayer = backup.profiles.some(
    (p) => p.id === playing?.id && p.name === playing.name && p.animal === playing.animal,
  );
  if (!samePlayer) saveActiveProfileId(null);
  await Promise.all([
    useProfiles.getState().reload(),
    useProgress.getState().reload(),
    useStickers.getState().reload(),
  ]);
}
