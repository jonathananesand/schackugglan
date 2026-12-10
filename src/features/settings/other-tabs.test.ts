import { afterEach, describe, expect, it, vi } from 'vitest';
import { reloadWhenAnotherTabRestores, tellOtherTabsToReload } from './other-tabs';

/** Like a browser's: a message goes to every other channel of that name, also in the same page. */
class FakeChannel {
  static open = new Set<FakeChannel>();
  static opened: string[] = [];
  onmessage: ((event: { data: unknown }) => void) | null = null;
  constructor(readonly name: string) {
    FakeChannel.open.add(this);
    FakeChannel.opened.push(name);
  }
  postMessage(data: unknown) {
    for (const other of FakeChannel.open) {
      if (other !== this && other.name === this.name) other.onmessage?.({ data });
    }
  }
  close() {
    FakeChannel.open.delete(this);
  }
}

afterEach(() => {
  FakeChannel.open.clear();
  FakeChannel.opened = [];
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  localStorage.clear();
});

const storageKey = () => Object.keys(localStorage).find((k) => k.startsWith('schackugglan'));

describe('with BroadcastChannel', () => {
  it('another tab that listens is told to reload, on the channel "schackugglan"', () => {
    vi.stubGlobal('BroadcastChannel', FakeChannel);
    const reload = vi.fn();
    const stop = reloadWhenAnotherTabRestores(reload);
    // The tab that restored has its own copy of the module, so its own tab id: simulated here by
    // a raw message from another one.
    new FakeChannel('schackugglan').postMessage({ type: 'restored', from: 'another-tab' });
    expect(reload).toHaveBeenCalledTimes(1);
    expect(FakeChannel.opened).toEqual(['schackugglan', 'schackugglan']);
    stop();
  });

  it('the tab that restored does not reload itself, although its own listener hears the message', () => {
    vi.stubGlobal('BroadcastChannel', FakeChannel);
    const reload = vi.fn();
    const stop = reloadWhenAnotherTabRestores(reload);
    tellOtherTabsToReload();
    expect(reload).not.toHaveBeenCalled();
    stop();
  });

  it('a stopped listener hears nothing and leaves no channel open', () => {
    vi.stubGlobal('BroadcastChannel', FakeChannel);
    const reload = vi.fn();
    const stop = reloadWhenAnotherTabRestores(reload);
    stop();
    tellOtherTabsToReload();
    new FakeChannel('schackugglan').postMessage({ type: 'restored', from: 'another-tab' });
    expect(reload).not.toHaveBeenCalled();
    expect(FakeChannel.open.size).toBe(1); // only the one this test made
  });

  it('ignores other messages on the channel, and other channels', () => {
    vi.stubGlobal('BroadcastChannel', FakeChannel);
    const reload = vi.fn();
    const stop = reloadWhenAnotherTabRestores(reload);
    const other = new FakeChannel('schackugglan');
    for (const data of ['restored', null, 7, { type: 'hello' }, { from: 'x' }]) {
      other.postMessage(data);
    }
    new FakeChannel('something-else').postMessage({ type: 'restored', from: 'x' });
    expect(reload).not.toHaveBeenCalled();
    stop();
  });
});

describe('without BroadcastChannel', () => {
  it('writes to localStorage, which other tabs hear through the storage event', () => {
    vi.stubGlobal('BroadcastChannel', undefined);
    const reload = vi.fn();
    const stop = reloadWhenAnotherTabRestores(reload);
    tellOtherTabsToReload();
    const key = storageKey();
    expect(key).toBeDefined();
    // A tab never gets the storage event of its own write: the writer does not reload.
    expect(reload).not.toHaveBeenCalled();
    window.dispatchEvent(
      new StorageEvent('storage', { key: key!, newValue: localStorage.getItem(key!) }),
    );
    expect(reload).toHaveBeenCalledTimes(1);
    stop();
  });

  it('writes a different value each time, so every restore is a change the other tabs hear', () => {
    vi.stubGlobal('BroadcastChannel', undefined);
    tellOtherTabsToReload();
    const key = storageKey()!;
    const first = localStorage.getItem(key);
    tellOtherTabsToReload();
    expect(localStorage.getItem(key)).not.toBe(first);
  });

  it('ignores other keys, a removed key, and a stopped listener', () => {
    vi.stubGlobal('BroadcastChannel', undefined);
    const reload = vi.fn();
    const stop = reloadWhenAnotherTabRestores(reload);
    tellOtherTabsToReload();
    const key = storageKey()!;
    window.dispatchEvent(
      new StorageEvent('storage', { key: 'schackugglan.profile', newValue: '2' }),
    );
    window.dispatchEvent(new StorageEvent('storage', { key, newValue: null }));
    window.dispatchEvent(new StorageEvent('storage', { key: null, newValue: null }));
    expect(reload).not.toHaveBeenCalled();
    stop();
    window.dispatchEvent(new StorageEvent('storage', { key, newValue: 'x' }));
    expect(reload).not.toHaveBeenCalled();
  });

  it('does not throw when the storage cannot be written', () => {
    vi.stubGlobal('BroadcastChannel', undefined);
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new DOMException('no', 'QuotaExceededError');
    });
    expect(() => tellOtherTabsToReload()).not.toThrow();
  });
});
