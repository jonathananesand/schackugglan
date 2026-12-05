import { LEVELS, type LevelId } from '../engine/levels';

/**
 * What the setup screen remembers on this device, so a returning child only has to press Starta.
 * Plain `localStorage` for now: the spec keeps settings in IndexedDB behind repositories, which
 * does not exist yet. Everything that touches the browser's storage is in this file, so that
 * layer can replace it in one place.
 */
export type OpponentChoice = LevelId | 'friend';
export type Color = 'white' | 'black';

export interface PlayPrefs {
  opponent: OpponentChoice;
  color: Color;
}

const KEY = 'schackugglan.play';
const DEFAULTS: PlayPrefs = { opponent: 1, color: 'white' };

const isOpponent = (value: unknown): value is OpponentChoice =>
  value === 'friend' || LEVELS.some((level) => level.id === value);
const isColor = (value: unknown): value is Color => value === 'white' || value === 'black';

/** The last choice, or the mouse and White. Each part falls back on its own if it is not valid. */
export function loadPlayPrefs(): PlayPrefs {
  try {
    const saved: unknown = JSON.parse(localStorage.getItem(KEY) ?? 'null');
    if (typeof saved !== 'object' || saved === null || Array.isArray(saved)) return DEFAULTS;
    const { opponent, color } = saved as Record<string, unknown>;
    return {
      opponent: isOpponent(opponent) ? opponent : DEFAULTS.opponent,
      color: isColor(color) ? color : DEFAULTS.color,
    };
  } catch {
    return DEFAULTS;
  }
}

/** Never throws: not being able to remember is not worth stopping a game for. */
export function savePlayPrefs(prefs: PlayPrefs): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(prefs));
  } catch {
    // Storage is full or blocked (private mode). The choice is simply not remembered.
  }
}

const PROFILE_KEY = 'schackugglan.profile';

/**
 * Which profile was last chosen on this device. It lives here, not in the profiles database: it
 * is about this device and not about a child, and it must not depend on IndexedDB being there.
 * Whether the profile still exists is for the caller to check. Null means nobody was chosen.
 */
export function loadActiveProfileId(): number | null {
  try {
    const saved: unknown = JSON.parse(localStorage.getItem(PROFILE_KEY) ?? 'null');
    return typeof saved === 'number' && Number.isInteger(saved) && saved > 0 ? saved : null;
  } catch {
    return null;
  }
}

/** Never throws, like `savePlayPrefs`. Null forgets the choice. */
export function saveActiveProfileId(id: number | null): void {
  try {
    if (id === null) localStorage.removeItem(PROFILE_KEY);
    else localStorage.setItem(PROFILE_KEY, JSON.stringify(id));
  } catch {
    // Not remembered: the picker simply asks again after a reload.
  }
}

const OWL_HELPS_KEY = 'schackugglan.owlHelps';

/**
 * "Ugglan hjälper mig" for a child who has no profile chosen, or when the database cannot be used.
 * A profile keeps its own choice in the database (`settings-repo.ts`). Off when nothing was saved.
 */
export function loadOwlHelpsOnDevice(): boolean {
  try {
    return localStorage.getItem(OWL_HELPS_KEY) === 'true';
  } catch {
    return false;
  }
}

/** Never throws, like `savePlayPrefs`. */
export function saveOwlHelpsOnDevice(on: boolean): void {
  try {
    localStorage.setItem(OWL_HELPS_KEY, String(on));
  } catch {
    // Not remembered.
  }
}
