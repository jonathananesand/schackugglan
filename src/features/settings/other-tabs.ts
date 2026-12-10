/**
 * After a backup is restored, any other tab of the app that is still open holds the old state: the
 * old player id, and lessons that would be saved under it, which may now belong to another child
 * or to nobody. The tab that restored tells the others, and they reload.
 *
 * It goes over a `BroadcastChannel` where the browser has one. Where it does not, a write to
 * `localStorage` does the same job: the browser hands that change to every other tab as a
 * `storage` event (never to the tab that wrote it).
 */
const CHANNEL = 'schackugglan';
const STORAGE_KEY = 'schackugglan.restored';
const MESSAGE = 'restored';

/** Told apart from the other tabs: a channel also delivers to the other channels of the same page. */
const TAB = Math.random().toString(36).slice(2);

const hasChannel = () => typeof BroadcastChannel === 'function';

/** Never throws: the restore is done, and a tab that is not told is no reason to say it failed. */
export function tellOtherTabsToReload(): void {
  try {
    if (hasChannel()) {
      const channel = new BroadcastChannel(CHANNEL);
      channel.postMessage({ type: MESSAGE, from: TAB });
      channel.close();
    } else {
      // A new value every time: an unchanged value is no change and raises no event.
      localStorage.setItem(STORAGE_KEY, `${Date.now()}.${Math.random()}`);
    }
  } catch {
    // Not told. The other tab keeps its old state until it is reloaded.
  }
}

const isRestoredByAnotherTab = (data: unknown): boolean =>
  typeof data === 'object' &&
  data !== null &&
  (data as { type?: unknown }).type === MESSAGE &&
  typeof (data as { from?: unknown }).from === 'string' &&
  (data as { from: string }).from !== TAB;

/**
 * Calls `reload` when another tab has restored a backup. Answers how to stop listening. The tab
 * that restored never reloads itself: it has read its stores again already.
 */
export function reloadWhenAnotherTabRestores(
  reload: () => void = () => window.location.reload(),
): () => void {
  if (hasChannel()) {
    const channel = new BroadcastChannel(CHANNEL);
    channel.onmessage = (event: MessageEvent<unknown>) => {
      if (isRestoredByAnotherTab(event.data)) reload();
    };
    return () => channel.close();
  }
  const onStorage = (event: StorageEvent) => {
    if (event.key === STORAGE_KEY && event.newValue !== null) reload();
  };
  window.addEventListener('storage', onStorage);
  return () => window.removeEventListener('storage', onStorage);
}
