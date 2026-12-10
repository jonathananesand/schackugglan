import { stages } from '../../content/stages';
import { fixtureLesson } from '../../content/fixtures';
import type { BackupData } from '../../storage/backup-repo';
import { CURRENT_VERSION } from '../../storage/schema';
import { FIXTURE_AVAILABLE } from '../lessons/has-lesson-path';
import { MAX_STARS } from '../lessons/unlock';
import { isAvatarAnimal } from '../profiles/avatars';
import { isStickerId } from '../stickers/sticker-ids';
import {
  checked,
  field,
  id,
  Invalid,
  isInteger,
  isRecord,
  int,
  MAX_BACKUP_BYTES,
  MAX_ID_LENGTH,
  MAX_PROFILES,
  MAX_PROGRESS,
  MAX_STICKERS,
  name,
  need,
  records,
  text,
  time,
} from './backup-fields';

export { MAX_BACKUP_BYTES, MAX_PROFILES };

/**
 * Reading a backup file. This is the one place where the app takes in text it did not write, so
 * the file is treated as hostile: it is checked for size before it is read, parsed inside a try,
 * and every field is checked for type and range by hand. Nothing from the parsed object is kept
 * except through the known fields below (never a spread of it), so an unknown or poisoned key has
 * nowhere to go. The checks run before anything is written, and the restore is one transaction
 * on top of that (`backup-repo.ts`).
 *
 * What is decided here:
 * - An unknown `format`, or a `dbVersion` newer than this app's, is refused ("newer" when it is
 *   from a newer app). A format-1 file is only ever written by an app with database version 3 or
 *   newer, so an older `dbVersion` is a broken file.
 * - A key called `__proto__`, `constructor` or `prototype` ANYWHERE in the file refuses the file,
 *   also in a part that is never read.
 * - Fields that are not known are ignored, never copied. Wrong type, out of range, too long, a
 *   duplicate or a dangling id refuses the whole file.
 * - A lesson id or a sticker id that this app does not know is DROPPED (and counted, so the
 *   screen can say so), not refused: a lesson that a later version of the app has taken away
 *   must not make an old backup impossible to restore. Its other fields are still checked.
 * - A file with no players, or an empty file, is refused: restoring it would only wipe the device.
 */

/** The shape of the file. Grows only with a new number, and a new number is "newer" to old apps. */
export const BACKUP_FORMAT = 1;
/** The first database version that has everything format 1 holds (the `stickers` store). */
const MIN_DB_VERSION = 3;

export type BackupProblem =
  'tooBig' | 'empty' | 'unreadable' | 'notJson' | 'format' | 'newer' | 'invalid';

/** The file as it is written: `BackupData` and the numbers that say how to read it. */
export interface Backup extends BackupData {
  format: typeof BACKUP_FORMAT;
  dbVersion: number;
  /** No game is saved by the app yet (see `backup-repo.ts`), so this is always empty. */
  games: [];
}

export type ParseResult =
  | {
      ok: true;
      backup: Backup;
      /** Lessons and stickers this app does not know, left out. */ skipped: number;
    }
  | { ok: false; problem: BackupProblem };

const fail = (problem: BackupProblem): ParseResult => ({ ok: false, problem });
const FORBIDDEN_KEYS = new Set(['__proto__', 'constructor', 'prototype']);

function lessonIds(): ReadonlySet<string> {
  const ids = new Set(stages.flatMap((stage) => stage.lessons.map((lesson) => lesson.id)));
  if (FIXTURE_AVAILABLE) ids.add(fixtureLesson.id);
  return ids;
}

/** Unknown lessons and stickers are dropped after their fields are checked, but a duplicate is still a duplicate. */
function readBody(file: Record<string, unknown>): { data: BackupData; skipped: number } {
  const profiles = checked(
    records(file, 'profiles', MAX_PROFILES),
    (p: BackupData['profiles'][number]) => String(p.id),
    (r) => {
      const animal = text(r, 'animal', 32);
      const item = {
        id: id(r, 'id'),
        name: name(r),
        animal: need<string>(isAvatarAnimal(animal), animal),
        createdAt: time(r, 'createdAt'),
      };
      return { item, known: true };
    },
  ).kept;
  if (profiles.length === 0) throw new Empty();
  const owner = new Set(profiles.map((p) => p.id));
  const known = lessonIds();
  const withOwner = (r: Record<string, unknown>) =>
    need<number>(owner.has(id(r, 'profileId')), id(r, 'profileId'));

  const progress = checked(
    records(file, 'progress', MAX_PROGRESS),
    (p: BackupData['progress'][number]) => `${p.profileId}:${p.lessonId}`,
    (r) => {
      const item = {
        profileId: withOwner(r),
        lessonId: text(r, 'lessonId', MAX_ID_LENGTH),
        stars: int(r, 'stars', 0, MAX_STARS),
        completedAt: time(r, 'completedAt'),
      };
      return { item, known: known.has(item.lessonId) };
    },
  );
  const stickers = checked(
    records(file, 'stickers', MAX_STICKERS),
    (s: BackupData['stickers'][number]) => `${s.profileId}:${s.stickerId}`,
    (r) => {
      const item = {
        profileId: withOwner(r),
        stickerId: text(r, 'stickerId', MAX_ID_LENGTH),
        earnedAt: time(r, 'earnedAt'),
      };
      return { item, known: isStickerId(item.stickerId) };
    },
  );
  const settings = checked(
    records(file, 'settings', MAX_PROFILES),
    (s: BackupData['settings'][number]) => String(s.profileId),
    (r) => ({
      item: {
        profileId: withOwner(r),
        owlHelps: need<boolean>(typeof field(r, 'owlHelps') === 'boolean', field(r, 'owlHelps')),
      },
      known: true,
    }),
  ).kept;
  // Nothing saves a game yet, so a file with one did not come from this app.
  need<void>(
    Array.isArray(field(file, 'games')) && (field(file, 'games') as unknown[]).length === 0,
    0,
  );
  return {
    data: { profiles, progress: progress.kept, stickers: stickers.kept, settings },
    skipped: progress.skipped + stickers.skipped,
  };
}

class Empty extends Error {}
class Poisoned extends Error {}

/** Throws on a key that could poison an object, wherever in the file it is. */
const refusePoison = (key: string, value: unknown): unknown => {
  if (FORBIDDEN_KEYS.has(key)) throw new Poisoned();
  return value;
};

/** Checks the text of a backup file. Never throws, and never changes anything. */
export function parseBackup(raw: string): ParseResult {
  if (raw.length > MAX_BACKUP_BYTES) return fail('tooBig');
  if (raw.trim() === '') return fail('empty');
  let file: unknown;
  try {
    file = JSON.parse(raw, refusePoison);
  } catch (error) {
    return fail(error instanceof Poisoned ? 'invalid' : 'notJson');
  }
  if (!isRecord(file) || field(file, 'app') !== 'schackugglan') return fail('format');
  const format = field(file, 'format');
  const dbVersion = field(file, 'dbVersion');
  if (
    (isInteger(format, 1, Number.MAX_SAFE_INTEGER) && format > BACKUP_FORMAT) ||
    (isInteger(dbVersion, 1, Number.MAX_SAFE_INTEGER) && dbVersion > CURRENT_VERSION)
  ) {
    return fail('newer');
  }
  if (format !== BACKUP_FORMAT) return fail('format');
  if (!isInteger(dbVersion, MIN_DB_VERSION, CURRENT_VERSION)) return fail('invalid');
  try {
    const { data, skipped } = readBody(file);
    return { ok: true, backup: { format: BACKUP_FORMAT, dbVersion, ...data, games: [] }, skipped };
  } catch (error) {
    // Anything but "empty" is a file that cannot be used, whatever it was that went wrong.
    return fail(error instanceof Empty ? 'empty' : 'invalid');
  }
}

/** Reads a chosen file. The size is looked at first, so a huge file is never read into memory. */
export async function readBackupFile(file: Pick<Blob, 'size' | 'text'>): Promise<ParseResult> {
  if (file.size > MAX_BACKUP_BYTES) return fail('tooBig');
  let content: string;
  try {
    content = await file.text();
  } catch {
    return fail('unreadable');
  }
  return parseBackup(content);
}
