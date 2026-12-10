/* eslint-disable @typescript-eslint/no-explicit-any -- these tests bend a parsed file in ways its type does not allow, on purpose */
import { describe, expect, it, vi } from 'vitest';
import {
  BACKUP_FORMAT,
  MAX_BACKUP_BYTES,
  MAX_PROFILES,
  parseBackup,
  readBackupFile,
  type BackupProblem,
} from './backup-parse';
import { CURRENT_VERSION } from '../../storage/schema';

/** A good file, as plain JSON data. Each test bends one thing. */
function good(): Record<string, unknown> {
  return {
    app: 'schackugglan',
    format: BACKUP_FORMAT,
    dbVersion: CURRENT_VERSION,
    exportedAt: 1_765_000_000_000,
    profiles: [
      { id: 5, name: 'Astrid', animal: 'katt', createdAt: 1000 },
      { id: 9, name: 'Olle', animal: 'groda', createdAt: 2000 },
    ],
    progress: [
      { profileId: 5, lessonId: 'stage1-01', stars: 3, completedAt: 1100 },
      { profileId: 5, lessonId: 'stage1-02', stars: 0, completedAt: 1200 },
      { profileId: 9, lessonId: 'stage1-01', stars: 1, completedAt: 2100 },
    ],
    stickers: [
      { profileId: 5, stickerId: 'first-lesson', earnedAt: 1300 },
      { profileId: 9, stickerId: 'stage-stage1', earnedAt: 2200 },
    ],
    settings: [{ profileId: 5, owlHelps: true }],
    games: [],
  };
}

type Edit = (file: Record<string, any>) => void;

function parseEdited(edit: Edit) {
  const file = good();
  edit(file);
  return parseBackup(JSON.stringify(file));
}

function expectProblem(result: ReturnType<typeof parseBackup>, problem: BackupProblem) {
  expect(result.ok).toBe(false);
  if (!result.ok) expect(result.problem).toBe(problem);
}

describe('a good file', () => {
  it('is accepted and gives back exactly what is in it', () => {
    const result = parseBackup(JSON.stringify(good()));
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    const expected = good();
    delete expected.app; // read as a sign it is ours, not kept
    delete expected.exportedAt; // for people, not kept
    expect(result.backup).toEqual(expected);
    expect(result.skipped).toBe(0);
  });

  it('is accepted with an empty list of lessons, stickers and settings', () => {
    const result = parseEdited((f) => {
      f.progress = [];
      f.stickers = [];
      f.settings = [];
    });
    expect(result.ok).toBe(true);
  });

  it('keeps nothing but the known fields of a record, and does not touch Object.prototype', () => {
    const result = parseEdited((f) => {
      f.extra = { surprise: true };
      f.profiles[0].admin = true;
      f.progress[0].note = 'hi';
    });
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(Object.keys(result.backup.profiles[0]!).sort()).toEqual([
      'animal',
      'createdAt',
      'id',
      'name',
    ]);
    expect(Object.keys(result.backup.progress[0]!).sort()).toEqual([
      'completedAt',
      'lessonId',
      'profileId',
      'stars',
    ]);
    expect(Object.keys(result.backup).sort()).toEqual(
      ['dbVersion', 'format', 'games', 'profiles', 'progress', 'settings', 'stickers'].sort(),
    );
  });

  it('accepts a name of 20 letters, emoji counted as one each, and an id as large as one million', () => {
    const result = parseEdited((f) => {
      f.profiles[0].name = '🦊'.repeat(20);
      f.profiles[0].id = 1_000_000;
      f.progress[0].profileId = f.progress[1].profileId = 1_000_000;
      f.stickers[0].profileId = 1_000_000;
      f.settings[0].profileId = 1_000_000;
    });
    expect(result.ok).toBe(true);
  });
});

describe('ordinary names', () => {
  it.each([
    ['accents', 'Åsa Öberg'],
    ['an emoji', '🦊 Räv'],
    ['a joined emoji (zero-width joiner inside)', '👩\u200D🚀'],
    ['an emoji with a variation selector', '❤\uFE0F'],
    ['a name from a right-to-left script', 'علي'],
    ['a hyphen and an apostrophe', "Anne-Marie O'Neil"],
  ])('are accepted: %s', (_what, name) => {
    expect(parseEdited((f) => (f.profiles[0].name = name)).ok).toBe(true);
  });
});

describe('unknown lessons and stickers are dropped, and counted', () => {
  it('drops a lesson this app does not have and a sticker it does not have', () => {
    const result = parseEdited((f) => {
      f.progress.push({ profileId: 5, lessonId: 'stage9-99', stars: 3, completedAt: 5 });
      f.stickers.push({ profileId: 5, stickerId: 'stage-stage99', earnedAt: 5 });
    });
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.backup.progress.map((p) => p.lessonId)).not.toContain('stage9-99');
    expect(result.backup.progress).toHaveLength(3);
    expect(result.backup.stickers).toHaveLength(2);
    expect(result.skipped).toBe(2);
  });

  it('still refuses an unknown lesson that is malformed or for a profile that is not there', () => {
    expectProblem(
      parseEdited((f) =>
        f.progress.push({ profileId: 77, lessonId: 'stage9-99', stars: 1, completedAt: 1 }),
      ),
      'invalid',
    );
    expectProblem(
      parseEdited((f) =>
        f.progress.push({ profileId: 5, lessonId: 'stage9-99', stars: 9, completedAt: 1 }),
      ),
      'invalid',
    );
    expectProblem(
      parseEdited((f) => f.stickers.push({ profileId: 5, stickerId: 'x'.repeat(65), earnedAt: 1 })),
      'invalid',
    );
  });
});

describe('what it is not', () => {
  it.each([
    ['nothing at all', ''],
    ['only spaces', '   \n '],
  ])('%s is empty', (_name, text) => {
    expectProblem(parseBackup(text), 'empty');
  });

  it.each([
    ['text that is not JSON', 'hej, det här är inte JSON'],
    ['half a file', JSON.stringify(good()).slice(0, 200)],
    ['a byte order mark and a comment', '﻿// hej\n{}'],
    ['a very deep list', '['.repeat(200_000) + ']'.repeat(200_000)],
  ])('%s is not JSON', (_name, text) => {
    expectProblem(parseBackup(text), 'notJson');
  });

  it.each([
    ['a list', '[]'],
    ['null', 'null'],
    ['a number', '3'],
    ['a string', '"hej"'],
    ['an object without a format', '{}'],
    ["someone else's file", '{"format":1,"app":"annat","dbVersion":3}'],
    ['format as a string', JSON.stringify({ ...good(), format: '1' })],
    ['format 0', JSON.stringify({ ...good(), format: 0 })],
    ['format 1.5', JSON.stringify({ ...good(), format: 1.5 })],
    ['a negative format', JSON.stringify({ ...good(), format: -1 })],
  ])('%s is not a backup', (_name, text) => {
    expectProblem(parseBackup(text), 'format');
  });

  it('a file with no players is empty, not a reason to wipe the device', () => {
    expectProblem(
      parseEdited((f) => {
        f.profiles = [];
        f.progress = [];
        f.stickers = [];
        f.settings = [];
      }),
      'empty',
    );
  });
});

describe('a file from a newer app', () => {
  it('is refused when the database version is newer, with its own reason', () => {
    expectProblem(
      parseEdited((f) => (f.dbVersion = CURRENT_VERSION + 1)),
      'newer',
    );
    expectProblem(
      parseEdited((f) => (f.dbVersion = 999)),
      'newer',
    );
  });

  it('is refused when the format is newer', () => {
    expectProblem(
      parseEdited((f) => (f.format = BACKUP_FORMAT + 1)),
      'newer',
    );
  });

  it('is refused as newer before anything else in it is looked at', () => {
    expectProblem(
      parseEdited((f) => {
        f.dbVersion = CURRENT_VERSION + 1;
        f.profiles = 'not even a list any more';
      }),
      'newer',
    );
  });

  it.each([2, 0, -3, 3.5, '3', null, undefined])(
    'a database version of %s is invalid',
    (version) => {
      expectProblem(
        parseEdited((f) => (f.dbVersion = version)),
        'invalid',
      );
    },
  );
});

describe('too big', () => {
  it('refuses a text over the limit without parsing it', () => {
    const parse = vi.spyOn(JSON, 'parse');
    expectProblem(parseBackup(' '.repeat(MAX_BACKUP_BYTES + 1)), 'tooBig');
    expect(parse).not.toHaveBeenCalled();
    parse.mockRestore();
  });

  it('refuses a file over the limit by its size, before it is read at all', async () => {
    const text = vi.fn(() => Promise.resolve('{}'));
    const result = await readBackupFile({ size: MAX_BACKUP_BYTES + 1, text } as unknown as File);
    expectProblem(result, 'tooBig');
    expect(text).not.toHaveBeenCalled();
  });

  it('reads a file that is allowed, and a file that cannot be read is unreadable', async () => {
    const ok = await readBackupFile(new File([JSON.stringify(good())], 'kopia.json'));
    expect(ok.ok).toBe(true);
    const failing = { size: 10, text: () => Promise.reject(new Error('gone')) } as unknown as File;
    expectProblem(await readBackupFile(failing), 'unreadable');
    expectProblem(await readBackupFile(new File([], 'tom.json')), 'empty');
  });

  it('refuses too many players, lessons, stickers and settings', () => {
    const profile = (id: number) => ({ id, name: 'P', animal: 'katt', createdAt: 1 });
    expectProblem(
      parseEdited((f) => {
        f.profiles = Array.from({ length: MAX_PROFILES + 1 }, (_, i) => profile(i + 1));
        f.progress = [];
        f.stickers = [];
        f.settings = [];
      }),
      'invalid',
    );
    expectProblem(
      parseEdited((f) => {
        f.progress = Array.from({ length: 5001 }, (_, i) => ({
          profileId: 5,
          lessonId: `stage1-${i}`,
          stars: 1,
          completedAt: 1,
        }));
      }),
      'invalid',
    );
    expectProblem(
      parseEdited((f) => {
        f.stickers = Array.from({ length: 1001 }, (_, i) => ({
          profileId: 5,
          stickerId: `s${i}`,
          earnedAt: 1,
        }));
      }),
      'invalid',
    );
    expectProblem(
      parseEdited((f) => {
        f.settings = Array.from({ length: MAX_PROFILES + 1 }, () => ({
          profileId: 5,
          owlHelps: true,
        }));
      }),
      'invalid',
    );
  });
});

describe('wrong types and ranges', () => {
  it.each([
    ['profiles is not a list', (f: Record<string, unknown>) => (f.profiles = {})],
    ['progress is missing', (f: Record<string, unknown>) => delete f.progress],
    ['stickers is a string', (f: Record<string, unknown>) => (f.stickers = 'många')],
    ['settings is null', (f: Record<string, unknown>) => (f.settings = null)],
    ['games is missing', (f: Record<string, unknown>) => delete f.games],
    [
      'there is a game (none can be saved yet)',
      (f: Record<string, unknown>) => (f.games = [{ id: 1 }]),
    ],
    ['a profile is null', (f: Record<string, any>) => (f.profiles[0] = null)],
    ['a profile is a list', (f: Record<string, any>) => (f.profiles[0] = [])],
    ['a profile is a string', (f: Record<string, any>) => (f.profiles[0] = 'Astrid')],
    ['a profile has no name', (f: Record<string, any>) => delete f.profiles[0].name],
    ['a name is a number', (f: Record<string, any>) => (f.profiles[0].name = 7)],
    ['a name is empty', (f: Record<string, any>) => (f.profiles[0].name = '')],
    ['a name is only spaces', (f: Record<string, any>) => (f.profiles[0].name = '   ')],
    [
      'a name has a control character',
      (f: Record<string, any>) => (f.profiles[0].name = 'A\u0000b'),
    ],
    [
      'a name has a right-to-left override',
      (f: Record<string, any>) => (f.profiles[0].name = 'A\u202Eb'),
    ],
    [
      'a name has a left-to-right embedding',
      (f: Record<string, any>) => (f.profiles[0].name = '\u202Ab'),
    ],
    ['a name has a bidi isolate', (f: Record<string, any>) => (f.profiles[0].name = 'A\u2066b')],
    ['a name has a pop isolate', (f: Record<string, any>) => (f.profiles[0].name = 'A\u2069')],
    [
      'a name has a lone high surrogate',
      (f: Record<string, any>) => (f.profiles[0].name = 'A\uD800'),
    ],
    [
      'a name has a lone low surrogate',
      (f: Record<string, any>) => (f.profiles[0].name = '\uDC00b'),
    ],
    [
      'a name is only zero-width characters',
      (f: Record<string, any>) => (f.profiles[0].name = '\u200B\u200D\uFEFF'),
    ],
    [
      'a name is spaces and zero-width characters',
      (f: Record<string, any>) => (f.profiles[0].name = ' \u200B \u2060'),
    ],
    ['a name is 21 letters', (f: Record<string, any>) => (f.profiles[0].name = 'a'.repeat(21))],
    [
      'a name is a megabyte',
      (f: Record<string, any>) => (f.profiles[0].name = 'a'.repeat(900_000)),
    ],
    ['an animal is not one of ours', (f: Record<string, any>) => (f.profiles[0].animal = 'drake')],
    ['an animal is a number', (f: Record<string, any>) => (f.profiles[0].animal = 1)],
    ['an id is a string', (f: Record<string, any>) => (f.profiles[0].id = '5')],
    ['an id is 1.5', (f: Record<string, any>) => (f.profiles[0].id = 1.5)],
    ['an id is zero', (f: Record<string, any>) => (f.profiles[0].id = 0)],
    ['an id is negative', (f: Record<string, any>) => (f.profiles[0].id = -1)],
    ['an id is over a million', (f: Record<string, any>) => (f.profiles[0].id = 1_000_001)],
    ['an id is 2^53', (f: Record<string, any>) => (f.profiles[0].id = 2 ** 53)],
    ['an id is 1e300', (f: Record<string, any>) => (f.profiles[0].id = 1e300)],
    ['an id is null', (f: Record<string, any>) => (f.profiles[0].id = null)],
    ['createdAt is negative', (f: Record<string, any>) => (f.profiles[0].createdAt = -1)],
    ['createdAt is 1.5', (f: Record<string, any>) => (f.profiles[0].createdAt = 1.5)],
    [
      'createdAt is too far away to be a date',
      (f: Record<string, any>) => (f.profiles[0].createdAt = 1e16),
    ],
    ['createdAt is a string', (f: Record<string, any>) => (f.profiles[0].createdAt = '1000')],
    ['stars are negative', (f: Record<string, any>) => (f.progress[0].stars = -1)],
    ['stars are four', (f: Record<string, any>) => (f.progress[0].stars = 4)],
    ['stars are 2.5', (f: Record<string, any>) => (f.progress[0].stars = 2.5)],
    ['stars are a string', (f: Record<string, any>) => (f.progress[0].stars = '3')],
    ['a lesson id is a number', (f: Record<string, any>) => (f.progress[0].lessonId = 1)],
    ['a lesson id is empty', (f: Record<string, any>) => (f.progress[0].lessonId = '')],
    [
      'a lesson id is 65 letters',
      (f: Record<string, any>) => (f.progress[0].lessonId = 'a'.repeat(65)),
    ],
    [
      'a lesson has completedAt of NaN-ish text',
      (f: Record<string, any>) => (f.progress[0].completedAt = 'NaN'),
    ],
    [
      'a sticker id is a list',
      (f: Record<string, any>) => (f.stickers[0].stickerId = ['first-lesson']),
    ],
    ['a sticker has no time', (f: Record<string, any>) => delete f.stickers[0].earnedAt],
    ['owlHelps is "true"', (f: Record<string, any>) => (f.settings[0].owlHelps = 'true')],
    ['owlHelps is 1', (f: Record<string, any>) => (f.settings[0].owlHelps = 1)],
    ['a list has a hole in it', (f: Record<string, any>) => f.progress.push(null)],
  ])('is invalid when %s', (_name, edit) => {
    expectProblem(parseEdited(edit as Edit), 'invalid');
  });
});

describe('duplicate and dangling ids', () => {
  it.each([
    ['two profiles with one id', (f: Record<string, any>) => (f.profiles[1].id = 5)],
    [
      'one lesson twice for a profile',
      (f: Record<string, any>) => f.progress.push({ ...f.progress[0] }),
    ],
    [
      'one sticker twice for a profile',
      (f: Record<string, any>) => f.stickers.push({ ...f.stickers[0] }),
    ],
    [
      "one profile's settings twice",
      (f: Record<string, any>) => f.settings.push({ ...f.settings[0] }),
    ],
    [
      'the same unknown lesson twice',
      (f: Record<string, any>) => {
        const unknown = { profileId: 5, lessonId: 'stage9-99', stars: 1, completedAt: 1 };
        f.progress.push(unknown, { ...unknown });
      },
    ],
    [
      'progress for a profile that is not in the file',
      (f: Record<string, any>) => (f.progress[0].profileId = 6),
    ],
    [
      'stickers for a profile that is not in the file',
      (f: Record<string, any>) => (f.stickers[1].profileId = 10),
    ],
    [
      'settings for a profile that is not in the file',
      (f: Record<string, any>) => (f.settings[0].profileId = 1),
    ],
  ])('is invalid with %s', (_name, edit) => {
    expectProblem(parseEdited(edit as Edit), 'invalid');
  });

  it('is fine for two profiles to have the same lesson', () => {
    expect(parseBackup(JSON.stringify(good())).ok).toBe(true);
  });
});

describe('keys that poison objects', () => {
  const polluted = () => ({}) as Record<string, unknown>;

  it.each([
    ['__proto__ at the top', '{"__proto__":{"polluted":true},"format":1}'],
    ['constructor at the top', '{"constructor":{"prototype":{"polluted":true}},"format":1}'],
    ['prototype at the top', '{"prototype":{},"format":1}'],
  ])('refuses %s', (_name, text) => {
    expect(parseBackup(text).ok).toBe(false);
    expect(polluted().polluted).toBeUndefined();
  });

  it.each(['__proto__', 'constructor', 'prototype'])(
    'refuses %s in a record, also next to fields that are right, and in a field nobody reads',
    (key) => {
      const text = JSON.stringify(good()).replace(
        '"name":"Astrid"',
        `"name":"Astrid","${key}":{"polluted":true}`,
      );
      expect(text).toContain(`"${key}"`);
      expectProblem(parseBackup(text), 'invalid');
      const nested = JSON.stringify(good()).replace(
        '"games":[]',
        `"games":[],"extra":{"deeper":[{"${key}":1}]}`,
      );
      expectProblem(parseBackup(nested), 'invalid');
      expect(polluted().polluted).toBeUndefined();
      expect(({} as { polluted?: unknown }).polluted).toBeUndefined();
    },
  );

  it('treats __proto__ and constructor as plain text where text is expected', () => {
    expectProblem(
      parseEdited((f) => (f.profiles[0].animal = '__proto__')),
      'invalid',
    );
    const result = parseEdited((f) => (f.progress[0].lessonId = 'constructor'));
    expect(result.ok && result.skipped).toBe(1); // not a lesson of ours: dropped
  });
});
