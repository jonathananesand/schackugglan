import 'fake-indexeddb/auto';
import { IDBFactory } from 'fake-indexeddb';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { openDb } from '../../storage/db';
import { createProfile } from '../../storage/profiles-repo';
import { saveLessonProgress } from '../../storage/progress-repo';
import { exportBackup } from './export-backup';

beforeEach(() => {
  globalThis.indexedDB = new IDBFactory();
  vi.restoreAllMocks();
});

describe('exportBackup', () => {
  it('reads everything on the device as a backup, and closes the database', async () => {
    const setup = await openDb();
    const astrid = await createProfile(setup, { name: 'Astrid', animal: 'katt' });
    await saveLessonProgress(setup, astrid.id, 'stage1-01', 3);
    setup.close();

    const close = vi.spyOn(IDBDatabase.prototype, 'close');
    const backup = await exportBackup();
    expect(backup.profiles.map((p) => p.name)).toEqual(['Astrid']);
    expect(backup.progress).toHaveLength(1);
    expect(close).toHaveBeenCalledTimes(1);
  });

  it('rejects, and still closes the database, when it cannot be read', async () => {
    vi.spyOn(IDBDatabase.prototype, 'transaction').mockImplementation(() => {
      throw new DOMException('no', 'InvalidStateError');
    });
    const close = vi.spyOn(IDBDatabase.prototype, 'close');
    await expect(exportBackup()).rejects.toBeDefined();
    expect(close).toHaveBeenCalledTimes(1);
  });
});
