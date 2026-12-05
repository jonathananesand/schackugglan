import { IDBFactory } from 'fake-indexeddb';
import { beforeEach, describe, expect, it } from 'vitest';
import { openDb, StorageError } from '../../storage/db';
import { createOwlHelpsSetting } from './owl-helps-setting';

let factory: IDBFactory;
const working = () => createOwlHelpsSetting({ open: () => openDb({ factory }) });
const broken = () =>
  createOwlHelpsSetting({ open: () => Promise.reject(new StorageError('unavailable')) });

beforeEach(() => {
  factory = new IDBFactory();
  localStorage.clear();
});

describe('remembering "Ugglan hjälper mig"', () => {
  it('is off for everyone to begin with', async () => {
    const setting = working();
    expect(await setting.load(1)).toBe(false);
    expect(await setting.load(null)).toBe(false);
  });

  it('remembers the choice per profile, even after a reload', async () => {
    await working().save(1, true);
    expect(await working().load(1)).toBe(true);
    expect(await working().load(2)).toBe(false);
  });

  it('keeps two profiles independent', async () => {
    const setting = working();
    await setting.save(1, true);
    await setting.save(2, false);
    expect(await setting.load(1)).toBe(true);
    expect(await setting.load(2)).toBe(false);
    await setting.save(2, true);
    await setting.save(1, false);
    expect(await setting.load(1)).toBe(false);
    expect(await setting.load(2)).toBe(true);
  });

  it('remembers it on the device when nobody is chosen', async () => {
    await working().save(null, true);
    expect(await working().load(null)).toBe(true);
    expect(await working().load(1)).toBe(false); // a profile does not inherit it
  });

  it('remembers it on the device when the database cannot be used', async () => {
    await broken().save(1, true);
    expect(await broken().load(1)).toBe(true);
  });

  it('keeps a choice that could only be stored on the device out of the profile’s own record', async () => {
    await broken().save(1, true);
    // Later the database works again, but this profile never got a record there: it reads as off.
    expect(await working().load(1)).toBe(false);
  });

  it('turns off on the device too', async () => {
    const setting = broken();
    await setting.save(null, true);
    await setting.save(null, false);
    expect(await setting.load(null)).toBe(false);
  });

  it('never throws, even when nothing at all can be stored', async () => {
    const setting = broken();
    const original = Storage.prototype.setItem;
    Storage.prototype.setItem = () => {
      throw new Error('full');
    };
    try {
      await expect(setting.save(1, true)).resolves.toBeUndefined();
      await expect(setting.save(null, true)).resolves.toBeUndefined();
    } finally {
      Storage.prototype.setItem = original;
    }
  });
});
