import 'fake-indexeddb/auto';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { IDBFactory } from 'fake-indexeddb';
import { MemoryRouter } from 'react-router';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { openDb } from '../../storage/db';
import { listProgress } from '../../storage/progress-repo';
import { listStickers } from '../../storage/stickers-repo';
import { useProgress } from '../lessons/progress-store';
import { useProfiles } from '../profiles/profiles-store';
import { useStickers } from '../stickers/stickers-store';
import { SettingsScreen } from './SettingsScreen';

beforeEach(() => {
  globalThis.indexedDB = new IDBFactory();
  localStorage.clear();
  useProfiles.reset();
  useProgress.reset();
  useStickers.reset();
});
afterEach(() => vi.restoreAllMocks());

function renderSettings() {
  return render(
    <MemoryRouter>
      <SettingsScreen />
    </MemoryRouter>,
  );
}

/** Makes a profile (it becomes the active one) with two lessons and two stickers. */
async function playerWithStars(name: string) {
  await useProfiles.getState().load();
  const made = await useProfiles.getState().create({ name, animal: 'katt' });
  if (!made.ok) throw new Error('could not make the profile');
  const id = made.profile.id;
  await useProgress.getState().complete(id, 'stage1-01', 3);
  await useProgress.getState().complete(id, 'stage1-02', 1);
  await useStickers.getState().award(id, ['first-lesson', 'stage-stage1']);
  return id;
}

/** Straight from the database, as a reload would see it. */
async function stored(id: number) {
  const db = await openDb();
  try {
    return { progress: await listProgress(db, id), stickers: await listStickers(db, id) };
  } finally {
    db.close();
  }
}

/** A fresh page load: the profiles are read again, and so is everything else. */
function reload() {
  useProfiles.reset();
  useProgress.reset();
  useStickers.reset();
}

const holdButton = () => screen.findByRole('button', { name: /^Börja om med stjärnorna/ });

/** Space held down: the hold runs its three seconds, then the question appears. */
async function holdUntilAsked(name = 'Börja om med stjärnorna?') {
  fireEvent.keyDown(await holdButton(), { key: ' ' });
  return screen.findByRole('dialog', { name }, { timeout: 9000 });
}

describe('SettingsScreen', () => {
  it('has a title, the language choice, and says it is waiting while the players are read', () => {
    renderSettings();
    expect(screen.getByRole('heading', { level: 1, name: 'Inställningar' })).toBeVisible();
    expect(screen.getByRole('button', { name: /Språk/ })).toBeVisible();
    expect(screen.getByRole('status')).toHaveTextContent('Hämtar inställningarna');
    expect(screen.queryByRole('button', { name: /^Börja om/ })).not.toBeInTheDocument();
  });

  it('keeps the language choice when the players cannot be read', async () => {
    vi.stubGlobal('indexedDB', undefined);
    renderSettings();
    expect(await screen.findByText(/Här sparas ingenting/)).toBeVisible();
    expect(screen.getByRole('button', { name: /Språk/ })).toBeVisible();
    expect(screen.queryByRole('button', { name: /^Börja om/ })).not.toBeInTheDocument();
    vi.unstubAllGlobals();
  });

  it('offers a retry when reading the players failed, and then shows the reset', async () => {
    await playerWithStars('Astrid');
    reload();
    useProfiles.setState({ status: 'error', error: 'blocked' });
    renderSettings();
    const retry = await screen.findByRole('button', { name: 'Försök igen' });
    expect(screen.getByRole('alert')).toHaveTextContent('Stäng andra flikar');
    expect(screen.queryByRole('button', { name: /^Börja om/ })).not.toBeInTheDocument();
    await userEvent.setup().click(retry);
    expect(await holdButton()).toBeVisible();
  });

  describe('when nobody has been chosen', () => {
    it('says so, links to the choice and hides the reset', async () => {
      await useProfiles.getState().load();
      reload();
      renderSettings();
      expect(await screen.findByText(/Välj vem som spelar/)).toBeVisible();
      expect(screen.getByRole('link', { name: 'Välj spelare' })).toHaveAttribute(
        'href',
        '/profiles',
      );
      expect(screen.queryByRole('button', { name: /^Börja om/ })).not.toBeInTheDocument();
    });
  });

  describe('Börja om med stjärnorna', () => {
    it('names the player it is for, and says to hold the button', async () => {
      await playerWithStars('Astrid');
      reload();
      renderSettings();
      const hold = await holdButton();
      expect(hold).toHaveAccessibleName('Börja om med stjärnorna Håll in i 3 sekunder');
      expect(screen.getByText(/Astrid får börja om från början/)).toBeVisible();
      expect(hold.className).toMatch(/min-h-14/);
    });

    it('does nothing for a tap, or a click from a script', async () => {
      const id = await playerWithStars('Astrid');
      reload();
      renderSettings();
      const hold = await holdButton();
      await userEvent.setup().click(hold);
      fireEvent.click(hold);
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
      expect(await stored(id)).toMatchObject({
        progress: expect.arrayContaining([expect.anything(), expect.anything()]),
        stickers: expect.arrayContaining([expect.anything(), expect.anything()]),
      });
    });

    it('asks after the hold, and "Behåll" changes nothing', async () => {
      const id = await playerWithStars('Astrid');
      reload();
      renderSettings();
      const dialog = await holdUntilAsked();
      expect(dialog).toHaveAccessibleDescription(/Alla stjärnor och klistermärken för Astrid/);
      await userEvent.setup().click(within(dialog).getByRole('button', { name: 'Behåll' }));
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
      const kept = await stored(id);
      expect(kept.progress).toHaveLength(2);
      expect(kept.stickers).toHaveLength(2);
      expect(screen.queryByText(/Klart!/)).not.toBeInTheDocument();
    }, 15_000);

    it('gives focus back to the hold button after the question, so a keyboard user is where they were', async () => {
      await playerWithStars('Astrid');
      reload();
      renderSettings();
      const dialog = await holdUntilAsked();
      await userEvent.setup().click(within(dialog).getByRole('button', { name: 'Behåll' }));
      await waitFor(() =>
        expect(screen.getByRole('button', { name: /^Börja om med/ })).toHaveFocus(),
      );
    }, 15_000);

    it('clears the stars and stickers of the playing profile only, and shows it without a reload', async () => {
      const astrid = await playerWithStars('Astrid');
      const olle = await playerWithStars('Olle'); // active
      reload();
      renderSettings();
      const dialog = await holdUntilAsked();
      expect(dialog).toHaveAccessibleDescription(/för Olle/);
      await userEvent.setup().click(within(dialog).getByRole('button', { name: 'Börja om' }));

      expect(
        await screen.findByText('Klart! Olle har inga stjärnor eller klistermärken nu.'),
      ).toBeVisible();
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
      expect(await stored(olle)).toEqual({ progress: [], stickers: [] });
      const other = await stored(astrid);
      expect(other.progress).toHaveLength(2);
      expect(other.stickers).toHaveLength(2);
      // The stores the other screens read from show it at once.
      expect(useProgress.getState().done).toEqual({});
      expect(useStickers.getState().owned).toEqual([]);
      // The profile is still there, and still the one playing.
      expect(useProfiles.getState().profiles.map((p) => p.name)).toEqual(['Astrid', 'Olle']);
      expect(useProfiles.getState().activeId).toBe(olle);
    }, 15_000);

    it('clears what the stores already show for that profile', async () => {
      const id = await playerWithStars('Astrid');
      // Loaded, not reloaded: the stores hold the stars the way the lesson path left them.
      await useProgress.getState().load(id);
      await useStickers.getState().load(id);
      expect(Object.keys(useProgress.getState().done)).toHaveLength(2);
      renderSettings();
      const dialog = await holdUntilAsked();
      await userEvent.setup().click(within(dialog).getByRole('button', { name: 'Börja om' }));
      await waitFor(() => expect(useProgress.getState().done).toEqual({}));
      expect(useStickers.getState().owned).toEqual([]);
    }, 15_000);

    it('says it did not work, and keeps the dialog open to try again, when storage fails', async () => {
      const id = await playerWithStars('Astrid');
      reload();
      renderSettings();
      const dialog = await holdUntilAsked();
      const clear = vi.spyOn(useProgress.getState(), 'clear').mockResolvedValueOnce(false);
      const user = userEvent.setup();
      await user.click(within(dialog).getByRole('button', { name: 'Börja om' }));
      expect(await within(dialog).findByRole('alert')).toHaveTextContent(
        'Det gick inte att börja om. Försök igen.',
      );
      expect(screen.queryByText(/Klart!/)).not.toBeInTheDocument();
      expect((await stored(id)).progress).toHaveLength(2);

      // The second try goes through.
      await user.click(within(dialog).getByRole('button', { name: 'Börja om' }));
      expect(await screen.findByText(/Klart! Astrid/)).toBeVisible();
      expect(clear).toHaveBeenCalledTimes(2);
      expect(await stored(id)).toEqual({ progress: [], stickers: [] });
    }, 15_000);
  });
});
