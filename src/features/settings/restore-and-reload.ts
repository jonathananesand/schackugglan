import { openDb } from '../../storage/db';
import { saveActiveProfileId } from '../../storage/device-prefs';
import { useProgress } from '../lessons/progress-store';
import { activeProfile, useProfiles } from '../profiles/profiles-store';
import { useStickers } from '../stickers/stickers-store';
import { restoreBackup } from './backup';
import type { Backup } from './backup-parse';
import { tellOtherTabsToReload } from './other-tabs';

/**
 * Replaces everything on the device with a backup (all or nothing: if this rejects, nothing has
 * changed), then reads the three stores again so every screen shows the restored data without a
 * page reload. Other tabs of the app are told to reload, since they still hold the old state.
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
  // The profiles first: who is playing now decides whose rows the other two stores must hold. They
  // were loaded for the old player, and that id may be another child in this file, or nobody.
  await useProfiles.getState().reload();
  const nowPlaying = useProfiles.getState().activeId;
  const again = (store: {
    status: string;
    profileId: number | null;
    reload: () => Promise<void>;
    load: (id: number | null) => Promise<void>;
  }) =>
    store.status === 'idle'
      ? Promise.resolve()
      : store.profileId === nowPlaying
        ? store.reload()
        : store.load(nowPlaying);
  await Promise.all([again(useProgress.getState()), again(useStickers.getState())]);
  // Last: the other tabs read the remembered player, and the database, when they reload.
  tellOtherTabsToReload();
}
