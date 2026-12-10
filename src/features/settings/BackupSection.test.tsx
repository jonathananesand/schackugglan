/* eslint-disable @typescript-eslint/no-explicit-any -- these tests bend a parsed file in ways its type does not allow, on purpose */
import 'fake-indexeddb/auto';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { IDBFactory } from 'fake-indexeddb';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { readAllData } from '../../storage/backup-repo';
import { openDb } from '../../storage/db';
import { loadActiveProfileId } from '../../storage/device-prefs';
import { useProgress } from '../lessons/progress-store';
import { useProfiles } from '../profiles/profiles-store';
import { useStickers } from '../stickers/stickers-store';
import { BackupSection } from './BackupSection';
import { createBackup, serializeBackup } from './backup';

beforeEach(() => {
  globalThis.indexedDB = new IDBFactory();
  localStorage.clear();
  useProfiles.reset();
  useProgress.reset();
  useStickers.reset();
});
afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

/** The pieces of a download that a test can look at: a Blob link that is clicked. */
function spyOnDownloads() {
  const blobs: Blob[] = [];
  const created = vi.fn((blob: Blob) => {
    blobs.push(blob);
    return `blob:fake/${blobs.length}`;
  });
  const revoked = vi.fn();
  vi.stubGlobal('URL', Object.assign(URL, { createObjectURL: created, revokeObjectURL: revoked }));
  const clicked: { href: string; download: string }[] = [];
  vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function (
    this: HTMLAnchorElement,
  ) {
    clicked.push({ href: this.href, download: this.download });
  });
  return { blobs, clicked, revoked };
}

async function addPlayer(name: string, lessons: number) {
  await useProfiles.getState().load();
  const made = await useProfiles.getState().create({ name, animal: 'katt' });
  if (!made.ok) throw new Error('no profile');
  for (let i = 1; i <= lessons; i += 1) {
    await useProgress.getState().complete(made.profile.id, `stage1-0${i}`, 3);
  }
  await useStickers.getState().award(made.profile.id, ['first-lesson']);
  return made.profile.id;
}

async function currentData() {
  const db = await openDb();
  try {
    return await readAllData(db);
  } finally {
    db.close();
  }
}

/** A backup file with two players, as text, made on "another device". */
async function backupText(extra?: (file: Record<string, any>) => void) {
  const other = await openDb({ factory: new IDBFactory() });
  try {
    const { createProfile } = await import('../../storage/profiles-repo');
    const { saveLessonProgress } = await import('../../storage/progress-repo');
    const { awardStickers } = await import('../../storage/stickers-repo');
    await createProfile(other, { name: 'Maja', animal: 'groda' });
    const olle = await createProfile(other, { name: 'Olle', animal: 'panda' });
    await saveLessonProgress(other, olle.id, 'stage1-01', 2);
    await saveLessonProgress(other, olle.id, 'stage1-02', 3);
    await awardStickers(other, olle.id, ['first-lesson', 'stage-stage1']);
    const file = JSON.parse(serializeBackup(await createBackup(other)));
    extra?.(file);
    return JSON.stringify(file);
  } finally {
    other.close();
  }
}

const choose = async (text: string, name = 'kopia.json') => {
  const input = await screen.findByLabelText('Fil med en kopia');
  await userEvent.setup().upload(input, new File([text], name, { type: 'application/json' }));
};

const replaceButton = () => screen.findByRole('button', { name: /^Ersätt allt med kopian/ });

/** Space held down for the three seconds, then the question. */
async function holdUntilAsked() {
  fireEvent.keyDown(await replaceButton(), { key: ' ' });
  return screen.findByRole('dialog', { name: 'Ersätta allt med kopian?' }, { timeout: 9000 });
}

describe('saving a copy', () => {
  it('says what it does and that nothing leaves the device', () => {
    render(<BackupSection />);
    expect(screen.getByText(/Ingenting skickas någonstans/)).toBeVisible();
    expect(screen.getByRole('button', { name: 'Spara en kopia' })).toBeVisible();
    expect(screen.getByRole('button', { name: 'Välj en kopia' })).toBeVisible();
  });

  it('downloads one JSON file named after the day, through a Blob link, with everything in it', async () => {
    await addPlayer('Astrid', 2);
    const { blobs, clicked, revoked } = spyOnDownloads();
    vi.useFakeTimers({ toFake: ['setTimeout'] });
    render(<BackupSection />);
    fireEvent.click(screen.getByRole('button', { name: 'Spara en kopia' }));
    await vi.waitFor(() => expect(clicked).toHaveLength(1));

    expect(clicked[0]!.download).toMatch(/^schackugglan-backup-\d{4}-\d{2}-\d{2}\.json$/);
    expect(clicked[0]!.href).toBe('blob:fake/1');
    expect(blobs[0]!.type).toBe('application/json');
    const file = JSON.parse(await blobs[0]!.text());
    expect(file).toMatchObject({ format: 1, profiles: [{ name: 'Astrid' }] });
    expect(file.progress).toHaveLength(2);
    // Let go of the link a little later: Safari needs it to live until the download has started.
    expect(revoked).not.toHaveBeenCalled();
    await vi.advanceTimersByTimeAsync(60_000);
    expect(revoked).toHaveBeenCalledWith('blob:fake/1');
    vi.useRealTimers();
    expect(await screen.findByRole('status')).toHaveTextContent(
      /Klart! Kopian sparades som schackugglan-backup-/,
    );
  });

  it('has nothing to save on a device with no players, and downloads nothing', async () => {
    const { clicked } = spyOnDownloads();
    render(<BackupSection />);
    await userEvent.setup().click(screen.getByRole('button', { name: 'Spara en kopia' }));
    expect(await screen.findByRole('status')).toHaveTextContent(
      'Det finns inga spelare att spara än.',
    );
    expect(clicked).toHaveLength(0);
  });

  it('says so when the browser cannot store anything, and downloads nothing', async () => {
    vi.stubGlobal('indexedDB', undefined);
    const { clicked } = spyOnDownloads();
    render(<BackupSection />);
    await userEvent.setup().click(screen.getByRole('button', { name: 'Spara en kopia' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Det gick inte att göra en kopia');
    expect(clicked).toHaveLength(0);
  });
});

describe('getting a copy back', () => {
  it('shows what is in the file first, and changes nothing yet', async () => {
    await addPlayer('Astrid', 1);
    const before = await currentData();
    render(<BackupSection />);
    await choose(await backupText());
    expect(
      await screen.findByText('I filen finns 2 spelare, 2 lektioner, 2 klistermärken.'),
    ).toBeVisible();
    expect(screen.getByText('Spelare: Maja, Olle.')).toBeVisible();
    expect(screen.getByText(/Allt som finns på den här enheten tas bort/)).toBeVisible();
    expect(await currentData()).toEqual(before);
  });

  it('counts one of each as one: "1 spelare, 1 lektion, 1 klistermärke"', async () => {
    render(<BackupSection />);
    await choose(
      await backupText((f) => {
        f.profiles = [f.profiles[1]];
        f.progress = [f.progress[0]];
        f.stickers = [f.stickers[0]];
      }),
    );
    expect(
      await screen.findByText('I filen finns 1 spelare, 1 lektion, 1 klistermärke.'),
    ).toBeVisible();
  });

  it('says how many things it leaves out because this version does not know them', async () => {
    render(<BackupSection />);
    await choose(
      await backupText((f) => {
        f.progress.push({
          profileId: f.profiles[1].id,
          lessonId: 'stage9-01',
          stars: 1,
          completedAt: 5,
        });
      }),
    );
    expect(await screen.findByText(/1 sak i filen känns inte igen/)).toBeVisible();
  });

  it('a tap on the button does nothing, a hold asks, and "Behåll" changes nothing', async () => {
    await addPlayer('Astrid', 1);
    const before = await currentData();
    render(<BackupSection />);
    await choose(await backupText());
    const user = userEvent.setup();
    await user.click(await replaceButton());
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();

    const dialog = await holdUntilAsked();
    expect(dialog).toHaveAccessibleDescription(
      /Alla spelare, stjärnor och klistermärken på den här enheten tas bort/,
    );
    expect(dialog).toHaveAccessibleDescription(/2 spelare, 2 lektioner, 2 klistermärken/);
    await user.click(within(dialog).getByRole('button', { name: 'Behåll' }));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    await waitFor(() =>
      expect(screen.getByRole('button', { name: /^Ersätt allt med kopian/ })).toHaveFocus(),
    );
    expect(await currentData()).toEqual(before);
  }, 15_000);

  it('can be given up: "Välj en annan fil" leaves the file and the device as they were', async () => {
    await addPlayer('Astrid', 1);
    const before = await currentData();
    render(<BackupSection />);
    await choose(await backupText());
    await userEvent.setup().click(await screen.findByRole('button', { name: 'Välj en annan fil' }));
    expect(
      screen.queryByRole('button', { name: /^Ersätt allt med kopian/ }),
    ).not.toBeInTheDocument();
    expect(await currentData()).toEqual(before);
  });

  it('replaces everything in one go, keeps the ids of the file, and the screens show it without a reload', async () => {
    const astrid = await addPlayer('Astrid', 2);
    await useProgress.getState().load(astrid);
    await useStickers.getState().load(astrid);
    const text = await backupText();
    render(<BackupSection />);
    await choose(text);
    const dialog = await holdUntilAsked();
    await userEvent.setup().click(within(dialog).getByRole('button', { name: 'Ersätt allt' }));

    expect(
      await screen.findByText(
        'Klart! Kopian är tillbaka: 2 spelare, 2 lektioner, 2 klistermärken.',
      ),
    ).toBeVisible();
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    const file = JSON.parse(text);
    expect(await currentData()).toMatchObject({ profiles: file.profiles, progress: file.progress });
    // The stores the other screens read: profiles are the file's, and Astrid is gone.
    expect(useProfiles.getState().profiles.map((p) => [p.id, p.name])).toEqual(
      file.profiles.map((p: { id: number; name: string }) => [p.id, p.name]),
    );
    expect(useProfiles.getState().activeId).toBeNull();
    expect(loadActiveProfileId()).toBeNull();
    // The profile whose lessons were shown has other lessons now (here: none, it is a new player).
    await useProgress.getState().load(file.profiles[1].id);
    expect(Object.keys(useProgress.getState().done).sort()).toEqual(['stage1-01', 'stage1-02']);
  }, 15_000);

  it('keeps the same player playing when the file has the same player under the same id', async () => {
    const astrid = await addPlayer('Astrid', 1);
    await useProgress.getState().load(astrid);
    await useStickers.getState().load(astrid);
    const exported = await createBackup(await openDb());
    const text = serializeBackup({ ...exported, progress: [], stickers: [] });
    render(<BackupSection />);
    await choose(text);
    const dialog = await holdUntilAsked();
    await userEvent.setup().click(within(dialog).getByRole('button', { name: 'Ersätt allt' }));
    await screen.findByText(/^Klart! Kopian är tillbaka/);
    expect(useProfiles.getState().activeId).toBe(astrid);
    expect(useProgress.getState().done).toEqual({});
    expect(useStickers.getState().owned).toEqual([]);
  }, 15_000);

  it('says it did not work, changes nothing, and can be tried again, when storage fails', async () => {
    await addPlayer('Astrid', 1);
    const before = await currentData();
    render(<BackupSection />);
    await choose(await backupText());
    const dialog = await holdUntilAsked();

    const real = IDBDatabase.prototype.transaction;
    let fail = true;
    vi.spyOn(IDBDatabase.prototype, 'transaction').mockImplementation(function (
      this: IDBDatabase,
      ...args: Parameters<IDBDatabase['transaction']>
    ) {
      if (fail && args[1] === 'readwrite') throw new DOMException('no', 'QuotaExceededError');
      return real.apply(this, args);
    });
    const user = userEvent.setup();
    await user.click(within(dialog).getByRole('button', { name: 'Ersätt allt' }));
    expect(await within(dialog).findByRole('alert')).toHaveTextContent('Ingenting har ändrats');
    fail = false;
    expect(await currentData()).toEqual(before);
    expect(screen.queryByText(/^Klart!/)).not.toBeInTheDocument();

    await user.click(within(dialog).getByRole('button', { name: 'Ersätt allt' }));
    expect(await screen.findByText(/^Klart! Kopian är tillbaka/)).toBeVisible();
  }, 15_000);
});

describe('a file that is not right', () => {
  const huge = ' '.repeat(2 * 1024 * 1024);
  it.each([
    ['text', 'hej hej', /inte en kopia från Schackugglan/],
    ['an empty file', '', /tom eller har inga spelare/],
    ["someone else's JSON", '{"namn":"Kalle"}', /inte en kopia från Schackugglan/],
    ['a file that is too big', huge, /för stor/],
    ['a poisoned file', '{"__proto__":{"x":1}}', /skadad eller ofullständig/],
    [
      'half a file',
      '{"app":"schackugglan","format":1,"dbVersion":3,"profiles":[',
      /inte en kopia från Schackugglan/,
    ],
  ])('%s gets a friendly answer, and no way to go on', async (_name, text, message) => {
    await addPlayer('Astrid', 1);
    const before = await currentData();
    render(<BackupSection />);
    await choose(text);
    const alert = await screen.findByRole('alert');
    expect(alert).toHaveTextContent(message);
    expect(alert).toHaveTextContent('Ingenting har ändrats');
    expect(
      screen.queryByRole('button', { name: /^Ersätt allt med kopian/ }),
    ).not.toBeInTheDocument();
    expect(await currentData()).toEqual(before);
  });

  it('a file from a newer version says to update the app', async () => {
    await addPlayer('Astrid', 1);
    const before = await currentData();
    render(<BackupSection />);
    await choose(await backupText((f) => (f.dbVersion = 4)));
    expect(await screen.findByRole('alert')).toHaveTextContent('Uppdatera appen');
    expect(await currentData()).toEqual(before);
  });

  it('a good file after a bad one works, and the error is gone', async () => {
    render(<BackupSection />);
    await choose('nope');
    await screen.findByRole('alert');
    await choose(await backupText());
    expect(await screen.findByText(/I filen finns 2 spelare/)).toBeVisible();
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });
});
