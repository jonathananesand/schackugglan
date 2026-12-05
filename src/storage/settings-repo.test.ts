import { IDBFactory } from 'fake-indexeddb';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { openDb } from './db';
import { createProfile, deleteProfile } from './profiles-repo';
import { getOwlHelps, setOwlHelps } from './settings-repo';

let db: IDBDatabase;
beforeEach(async () => {
  db = await openDb({ factory: new IDBFactory() });
});
afterEach(() => db.close());

describe('"Ugglan hjälper mig" per profile', () => {
  it('is off until someone turns it on', async () => {
    expect(await getOwlHelps(db, 1)).toBe(false);
  });

  it('remembers on, and off again', async () => {
    await setOwlHelps(db, 1, true);
    expect(await getOwlHelps(db, 1)).toBe(true);
    await setOwlHelps(db, 1, false);
    expect(await getOwlHelps(db, 1)).toBe(false);
  });

  it('keeps two profiles apart', async () => {
    const astrid = await createProfile(db, { name: 'Astrid', animal: 'katt' });
    const olle = await createProfile(db, { name: 'Olle', animal: 'groda' });
    await setOwlHelps(db, astrid.id, true);
    expect(await getOwlHelps(db, astrid.id)).toBe(true);
    expect(await getOwlHelps(db, olle.id)).toBe(false);
    await setOwlHelps(db, olle.id, true);
    await setOwlHelps(db, astrid.id, false);
    expect(await getOwlHelps(db, olle.id)).toBe(true);
    expect(await getOwlHelps(db, astrid.id)).toBe(false);
  });

  it('survives closing and opening the database again', async () => {
    const factory = new IDBFactory();
    const first = await openDb({ factory });
    await setOwlHelps(first, 7, true);
    first.close();
    const second = await openDb({ factory });
    expect(await getOwlHelps(second, 7)).toBe(true);
    second.close();
  });

  it('treats anything that is not a stored yes as off', async () => {
    const tx = db.transaction('settings', 'readwrite');
    tx.objectStore('settings').put({ key: 'profile:3:owlHelps', value: 'yes' });
    await new Promise((resolve) => (tx.oncomplete = resolve));
    expect(await getOwlHelps(db, 3)).toBe(false);
  });

  it('goes with the profile when it is removed, and not with anyone else', async () => {
    const astrid = await createProfile(db, { name: 'Astrid', animal: 'katt' });
    const olle = await createProfile(db, { name: 'Olle', animal: 'groda' });
    await setOwlHelps(db, astrid.id, true);
    await setOwlHelps(db, olle.id, true);
    await deleteProfile(db, astrid.id);
    const keys = await new Promise<IDBValidKey[]>((resolve) => {
      const request = db.transaction('settings').objectStore('settings').getAllKeys();
      request.onsuccess = () => resolve(request.result);
    });
    expect(keys).toEqual([`profile:${olle.id}:owlHelps`]);
  });

  it('needs no new database version', async () => {
    expect(db.version).toBe(1);
  });
});
