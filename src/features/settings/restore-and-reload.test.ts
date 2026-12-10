import 'fake-indexeddb/auto';
import { IDBFactory } from 'fake-indexeddb';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { openDb } from '../../storage/db';
import { loadActiveProfileId } from '../../storage/device-prefs';
import { useProgress } from '../lessons/progress-store';
import { useProfiles } from '../profiles/profiles-store';
import { useStickers } from '../stickers/stickers-store';
import { createBackup } from './backup';
import type { Backup } from './backup-parse';
import * as otherTabs from './other-tabs';
import { restoreAndReload } from './restore-and-reload';

beforeEach(() => {
  vi.restoreAllMocks();
  globalThis.indexedDB = new IDBFactory();
  localStorage.clear();
  useProfiles.reset();
  useProgress.reset();
  useStickers.reset();
});

/** Astrid has played and has a sticker, and is the one playing. */
async function astridIsPlaying() {
  await useProfiles.getState().load();
  const made = await useProfiles.getState().create({ name: 'Astrid', animal: 'katt' });
  if (!made.ok) throw new Error('no profile');
  await useProgress.getState().complete(made.profile.id, 'stage1-01', 3);
  await useStickers.getState().award(made.profile.id, ['first-lesson']);
  return made.profile.id;
}

/** A file from another device: a different child under the same id, who has done other lessons. */
const olleUnderTheSameId = (id: number): Backup => ({
  format: 1,
  dbVersion: 3,
  profiles: [{ id, name: 'Olle', animal: 'groda', createdAt: 5 }],
  progress: [{ profileId: id, lessonId: 'stage1-02', stars: 2, completedAt: 6 }],
  stickers: [{ profileId: id, stickerId: 'stage-stage1', earnedAt: 7 }],
  settings: [],
  games: [],
});

describe('restoreAndReload', () => {
  it('leaves progress and stickers for nobody, not for another child, when the player is forgotten', async () => {
    const astrid = await astridIsPlaying();
    expect(useProgress.getState().profileId).toBe(astrid);

    await restoreAndReload(olleUnderTheSameId(astrid));

    expect(useProfiles.getState().activeId).toBeNull();
    expect(loadActiveProfileId()).toBeNull();
    expect(useProgress.getState().profileId).toBeNull();
    expect(useProgress.getState().done).toEqual({});
    expect(useStickers.getState().profileId).toBeNull();
    expect(useStickers.getState().owned).toEqual([]);
  });

  it('shows the restored rows of the same player when the file has the same player', async () => {
    const astrid = await astridIsPlaying();
    const db = await openDb();
    const backup = await createBackup(db);
    db.close();

    await restoreAndReload({
      ...backup,
      progress: [{ profileId: astrid, lessonId: 'stage1-02', stars: 1, completedAt: 9 }],
      stickers: [],
    });

    expect(useProfiles.getState().activeId).toBe(astrid);
    expect(useProgress.getState().profileId).toBe(astrid);
    expect(useProgress.getState().done).toEqual({ 'stage1-02': { stars: 1 } });
    expect(useStickers.getState().owned).toEqual([]);
  });

  it('does not load stores nobody has asked for', async () => {
    await restoreAndReload(olleUnderTheSameId(1));
    expect(useProgress.getState().status).toBe('idle');
    expect(useStickers.getState().status).toBe('idle');
  });

  it('tells the other tabs once it is done, and not when it failed', async () => {
    const tell = vi.spyOn(otherTabs, 'tellOtherTabsToReload').mockImplementation(() => {});
    await restoreAndReload(olleUnderTheSameId(1));
    expect(tell).toHaveBeenCalledTimes(1);

    tell.mockClear();
    vi.spyOn(IDBDatabase.prototype, 'transaction').mockImplementation(() => {
      throw new DOMException('no', 'QuotaExceededError');
    });
    await expect(restoreAndReload(olleUnderTheSameId(1))).rejects.toBeDefined();
    expect(tell).not.toHaveBeenCalled();
  });
});
