import { MAX_NAME_LENGTH } from '../profiles/profiles-store';

/**
 * The small hand-written checks that `backup-parse.ts` is made of. Each one reads one field of a
 * record that came out of `JSON.parse` and either gives back a value of the right type and range
 * or throws `Invalid`. Nothing here trusts the file.
 */

/** What a file may hold at most. A real backup is far below all of these. */
/** A real backup is a few kilobytes (about 60 bytes per lesson). */
export const MAX_BACKUP_BYTES = 1024 * 1024;
export const MAX_PROFILES = 50;
export const MAX_PROGRESS = 5000;
export const MAX_STICKERS = 1000;
export const MAX_ID = 1_000_000;
export const MAX_ID_LENGTH = 64;
/** The last moment a `Date` can hold. */
export const MAX_TIME = 8.64e15;

/** Thrown by a check; the file is refused as "invalid". */
export class Invalid extends Error {}

export const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

/** An own field only, so nothing is ever read off `Object.prototype`. */
export const field = (record: Record<string, unknown>, key: string): unknown =>
  Object.hasOwn(record, key) ? record[key] : undefined;

export const isInteger = (value: unknown, min: number, max: number): value is number =>
  typeof value === 'number' && Number.isSafeInteger(value) && value >= min && value <= max;

export function need<T>(ok: boolean, value: unknown): T {
  if (!ok) throw new Invalid();
  return value as T;
}
export const int = (r: Record<string, unknown>, key: string, min: number, max: number) =>
  need<number>(isInteger(field(r, key), min, max), field(r, key));
export const time = (r: Record<string, unknown>, key: string) => int(r, key, 0, MAX_TIME);
export const id = (r: Record<string, unknown>, key: string) => int(r, key, 1, MAX_ID);
export function text(r: Record<string, unknown>, key: string, maxLength: number): string {
  const value = field(r, key);
  return need<string>(
    typeof value === 'string' && value.length > 0 && value.length <= maxLength,
    value,
  );
}

/** A name as `profiles-store` allows: 1 to 20 letters (emoji count as one), not blank, no control characters. */
export function name(r: Record<string, unknown>): string {
  const value = text(r, 'name', MAX_NAME_LENGTH * 2); // an emoji is two units
  const letters = Array.from(value).length;
  // `Cc` is every control character (the C0 and C1 ranges and DEL).
  return need<string>(
    letters <= MAX_NAME_LENGTH && value.trim() !== '' && !/\p{Cc}/u.test(value),
    value,
  );
}

export function records(
  file: Record<string, unknown>,
  key: string,
  max: number,
): Record<string, unknown>[] {
  const list = field(file, key);
  if (!Array.isArray(list) || list.length > max) throw new Invalid();
  return list.map((item: unknown) => need<Record<string, unknown>>(isRecord(item), item));
}

/** Checks a list of unique things, in order. `unique` is how a record is told apart from the rest. */
export function checked<T>(
  list: Record<string, unknown>[],
  unique: (item: T) => string,
  read: (record: Record<string, unknown>) => { item: T; known: boolean },
): { kept: T[]; skipped: number } {
  const seen = new Set<string>();
  const kept: T[] = [];
  let skipped = 0;
  for (const record of list) {
    const { item, known } = read(record);
    const key = unique(item);
    // A clash is a broken file whether or not the record is kept.
    if (seen.has(key)) throw new Invalid();
    seen.add(key);
    if (known) kept.push(item);
    else skipped += 1;
  }
  return { kept, skipped };
}
