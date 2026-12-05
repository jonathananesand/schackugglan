import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  loadActiveProfileId,
  loadOwlHelpsOnDevice,
  saveOwlHelpsOnDevice,
  loadPlayPrefs,
  saveActiveProfileId,
  savePlayPrefs,
} from './device-prefs';

beforeEach(() => localStorage.clear());
afterEach(() => vi.restoreAllMocks());

describe('play preferences on this device', () => {
  it('start with the mouse and White when nothing has been saved', () => {
    expect(loadPlayPrefs()).toEqual({ opponent: 1, color: 'white' });
  });

  it('remember the last opponent and colour', () => {
    savePlayPrefs({ opponent: 3, color: 'black' });
    expect(loadPlayPrefs()).toEqual({ opponent: 3, color: 'black' });
  });

  it('remember a game for two, and the colour from before it', () => {
    savePlayPrefs({ opponent: 'friend', color: 'black' });
    expect(loadPlayPrefs()).toEqual({ opponent: 'friend', color: 'black' });
  });

  it.each([
    ['not JSON', 'hej'],
    ['an unknown opponent', JSON.stringify({ opponent: 9, color: 'white' })],
    ['the wrong shape', JSON.stringify([1, 2])],
    ['null', 'null'],
  ])('fall back to the defaults when the saved value is %s', (_name, saved) => {
    localStorage.setItem('schackugglan.play', saved);
    expect(loadPlayPrefs()).toEqual({ opponent: 1, color: 'white' });
  });

  it('keep a good colour when only the opponent is junk, and the other way round', () => {
    localStorage.setItem('schackugglan.play', JSON.stringify({ opponent: 9, color: 'black' }));
    expect(loadPlayPrefs()).toEqual({ opponent: 1, color: 'black' });
    localStorage.setItem('schackugglan.play', JSON.stringify({ opponent: 4, color: 'x' }));
    expect(loadPlayPrefs()).toEqual({ opponent: 4, color: 'white' });
  });

  it('do not throw when the browser refuses to read storage', () => {
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new DOMException('denied', 'SecurityError');
    });
    expect(loadPlayPrefs()).toEqual({ opponent: 1, color: 'white' });
  });

  it('do not throw when the browser refuses to write storage (a full disk, private mode)', () => {
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new DOMException('full', 'QuotaExceededError');
    });
    expect(() => savePlayPrefs({ opponent: 2, color: 'white' })).not.toThrow();
  });
});

describe('the active profile on this device', () => {
  it('is nobody until a profile has been chosen', () => {
    expect(loadActiveProfileId()).toBeNull();
  });

  it('is remembered, and can be forgotten', () => {
    saveActiveProfileId(7);
    expect(loadActiveProfileId()).toBe(7);
    saveActiveProfileId(null);
    expect(loadActiveProfileId()).toBeNull();
  });

  it.each(['hej', '"3"', '-1', '1.5', '0', 'null', '{}'])(
    'is nobody when the saved value is %s',
    (saved) => {
      localStorage.setItem('schackugglan.profile', saved);
      expect(loadActiveProfileId()).toBeNull();
    },
  );

  it('does not throw when the browser refuses to read or write storage', () => {
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new DOMException('denied', 'SecurityError');
    });
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new DOMException('full', 'QuotaExceededError');
    });
    expect(loadActiveProfileId()).toBeNull();
    expect(() => saveActiveProfileId(1)).not.toThrow();
  });
});

describe('"Ugglan hjälper mig" on this device', () => {
  it('is off until it is saved, and can be turned on and off', () => {
    expect(loadOwlHelpsOnDevice()).toBe(false);
    saveOwlHelpsOnDevice(true);
    expect(loadOwlHelpsOnDevice()).toBe(true);
    saveOwlHelpsOnDevice(false);
    expect(loadOwlHelpsOnDevice()).toBe(false);
  });

  it('is off when storage is blocked', () => {
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('blocked');
    });
    expect(loadOwlHelpsOnDevice()).toBe(false);
  });
});
