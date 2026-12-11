import 'fake-indexeddb/auto';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { IDBFactory } from 'fake-indexeddb';
import { MemoryRouter, Route, Routes } from 'react-router';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { loadActiveProfileId } from '../../storage/device-prefs';
import { CreateProfile } from './CreateProfile';
import { EditProfile } from './EditProfile';
import { ProfilePicker } from './ProfilePicker';
import { activeProfile, useProfiles } from './profiles-store';

function renderAt(path: string) {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <Routes>
        <Route path="/" element={<p>Startsidan</p>} />
        <Route path="/play/new" element={<p>Välj motståndare</p>} />
        <Route path="/profiles" element={<ProfilePicker />} />
        <Route path="/profiles/new" element={<CreateProfile />} />
        <Route path="/profiles/:id/edit" element={<EditProfile />} />
      </Routes>
    </MemoryRouter>,
  );
}

/** Makes profiles the way a child does: through the form. */
async function makeProfile(name: string, animal?: string) {
  const user = userEvent.setup();
  const view = renderAt('/profiles/new');
  await user.type(await screen.findByLabelText('Vad heter du?'), name);
  if (animal) await user.click(screen.getByRole('radio', { name: animal }));
  await user.click(screen.getByRole('button', { name: 'Klart' }));
  await screen.findByText('Startsidan');
  view.unmount();
}

beforeEach(() => {
  globalThis.indexedDB = new IDBFactory();
  localStorage.clear();
  useProfiles.reset();
});
afterEach(() => vi.unstubAllGlobals());

describe('Vem spelar? (the picker)', () => {
  it('shows a tile with the name and the animal for each profile', async () => {
    await makeProfile('Astrid', 'katt');
    await makeProfile('Olle', 'groda');
    useProfiles.reset(); // as after a reload
    renderAt('/profiles');
    const tiles = await screen.findAllByRole('button', { name: /, (katt|groda)$/ });
    expect(screen.getByRole('heading', { level: 1, name: 'Vem spelar?' })).toBeVisible();
    expect(tiles.map((tile) => tile.getAttribute('aria-label'))).toEqual([
      'Astrid, katt',
      'Olle, groda',
    ]);
    expect(within(tiles[0]!).getByText('Astrid')).toBeVisible();
    expect(screen.getByRole('button', { name: 'Ny spelare' })).toBeVisible();
  });

  it('says it is getting the players while it waits', () => {
    renderAt('/profiles');
    expect(screen.getByRole('status')).toHaveTextContent('Hämtar spelare');
  });

  it('sends a first-time visitor straight to making a profile', async () => {
    renderAt('/profiles');
    expect(await screen.findByLabelText('Vad heter du?')).toBeVisible();
  });

  it('makes the tapped profile the active one and goes to the start page', async () => {
    await makeProfile('Astrid', 'katt');
    await makeProfile('Olle', 'groda');
    useProfiles.reset();
    const user = userEvent.setup();
    renderAt('/profiles');
    await user.click(await screen.findByRole('button', { name: 'Astrid, katt' }));
    expect(await screen.findByText('Startsidan')).toBeVisible();
    expect(activeProfile(useProfiles.getState())?.name).toBe('Astrid');
    expect(loadActiveProfileId()).toBe(useProfiles.getState().activeId);
  });

  it('marks who is playing now', async () => {
    await makeProfile('Astrid', 'katt');
    useProfiles.reset();
    renderAt('/profiles');
    expect(await screen.findByRole('button', { name: 'Astrid, katt' })).toHaveAttribute(
      'aria-current',
      'true',
    );
  });

  it('also shows who is playing with a check mark, not only with colour', async () => {
    await makeProfile('Astrid', 'katt');
    await makeProfile('Olle', 'groda'); // the active one
    useProfiles.reset();
    renderAt('/profiles');
    const olle = await screen.findByRole('button', { name: 'Olle, groda' });
    const astrid = screen.getByRole('button', { name: 'Astrid, katt' });
    expect(olle.querySelector('[data-testid="check-badge"]')).not.toBeNull();
    expect(astrid.querySelector('[data-testid="check-badge"]')).toBeNull();
  });

  it('leads to the form from "Ny spelare"', async () => {
    await makeProfile('Astrid', 'katt');
    useProfiles.reset();
    const user = userEvent.setup();
    renderAt('/profiles');
    await user.click(await screen.findByRole('button', { name: 'Ny spelare' }));
    expect(await screen.findByLabelText('Vad heter du?')).toBeVisible();
  });

  it('tells the child they can still play, though nothing is saved, when storage is missing', async () => {
    vi.stubGlobal('indexedDB', undefined);
    const user = userEvent.setup();
    renderAt('/profiles');
    expect(await screen.findByText('Här sparas ingenting')).toBeVisible();
    expect(screen.getByText(/Du kan ändå spela, men ingenting sparas/)).toBeVisible();
    expect(screen.queryByRole('button', { name: 'Ny spelare' })).not.toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Spela ändå' }));
    expect(await screen.findByText('Välj motståndare')).toBeVisible();
  });

  it('offers to try again, next to "Spela ändå", when storage was not available', async () => {
    vi.stubGlobal('indexedDB', undefined);
    const user = userEvent.setup();
    renderAt('/profiles');
    expect(await screen.findByRole('button', { name: 'Spela ändå' })).toBeVisible();
    vi.stubGlobal('indexedDB', new IDBFactory()); // it was only a hiccup
    await user.click(screen.getByRole('button', { name: 'Försök igen' }));
    expect(await screen.findByLabelText('Vad heter du?')).toBeVisible(); // now ready, and empty
  });

  it('offers to try again when the players could not be read', async () => {
    useProfiles.setState({ status: 'error', error: 'blocked' });
    const user = userEvent.setup();
    renderAt('/profiles');
    expect(screen.getByRole('alert')).toHaveTextContent('Stäng andra flikar med Schackugglan');
    await user.click(screen.getByRole('button', { name: 'Försök igen' }));
    expect(await screen.findByLabelText('Vad heter du?')).toBeVisible(); // now ready, and empty
  });
});

describe('the form for a new player', () => {
  it('needs a name before it can be finished', async () => {
    const user = userEvent.setup();
    renderAt('/profiles/new');
    const done = await screen.findByRole('button', { name: 'Klart' });
    expect(done).toBeDisabled();
    await user.type(screen.getByLabelText('Vad heter du?'), '   ');
    expect(done).toBeDisabled();
    await user.type(screen.getByLabelText('Vad heter du?'), 'Astrid');
    expect(done).toBeEnabled();
  });

  it('offers six animals, with the first one chosen', async () => {
    renderAt('/profiles/new');
    const animals = await screen.findByRole('radiogroup', { name: 'Välj ditt djur' });
    expect(
      within(animals)
        .getAllByRole('radio')
        .map((radio) => radio.getAttribute('aria-label')),
    ).toEqual(['groda', 'katt', 'pingvin', 'igelkott', 'panda', 'val']);
    expect(screen.getByRole('radio', { name: 'groda' })).toBeChecked();
  });

  it('starts on an animal nobody else has taken', async () => {
    await makeProfile('Astrid');
    useProfiles.reset();
    renderAt('/profiles/new');
    expect(await screen.findByRole('radio', { name: 'katt' })).toBeChecked();
  });

  it('keeps the profile, makes it the active one and goes to the start page', async () => {
    await makeProfile('  Astrid ', 'pingvin');
    expect(activeProfile(useProfiles.getState())).toMatchObject({
      name: 'Astrid',
      animal: 'pingvin',
    });
    expect(loadActiveProfileId()).not.toBeNull();
  });

  it('is a fresh, usable form again if the screen stays mounted after a save', async () => {
    // Two routes that show the same screen keep one instance of it, as a slow device does when
    // it goes "/profiles/new" -> "/" -> "/profiles/new" before it has drawn "/".
    const user = userEvent.setup();
    render(
      <MemoryRouter initialEntries={['/profiles/new']}>
        <Routes>
          <Route path="/" element={<CreateProfile />} />
          <Route path="/profiles/new" element={<CreateProfile />} />
        </Routes>
      </MemoryRouter>,
    );
    await user.type(await screen.findByLabelText('Vad heter du?'), 'Astrid');
    await user.click(screen.getByRole('button', { name: 'Klart' }));
    await waitFor(() => expect(useProfiles.getState().profiles).toHaveLength(1));

    const name = screen.getByLabelText('Vad heter du?');
    await waitFor(() => expect(name).toHaveValue(''));
    await user.type(name, 'Olle');
    await user.click(screen.getByRole('radio', { name: 'groda' }));
    await user.click(screen.getByRole('button', { name: 'Klart' }));
    await waitFor(() => expect(useProfiles.getState().profiles).toHaveLength(2));
  });

  it('lets a child type as many emoji as the store allows, and no more', async () => {
    const user = userEvent.setup();
    renderAt('/profiles/new');
    const input = await screen.findByLabelText('Vad heter du?');
    await user.type(input, '🐸'.repeat(20));
    expect(Array.from((input as HTMLInputElement).value)).toHaveLength(20);
    await user.type(input, '🐸');
    expect(Array.from((input as HTMLInputElement).value)).toHaveLength(20);
    await user.click(screen.getByRole('button', { name: 'Klart' }));
    expect(await screen.findByText('Startsidan')).toBeVisible();
    expect(Array.from(activeProfile(useProfiles.getState())!.name)).toHaveLength(20);
  });

  it('can be sent with Enter in the name field', async () => {
    const user = userEvent.setup();
    renderAt('/profiles/new');
    await user.type(await screen.findByLabelText('Vad heter du?'), 'Olle{Enter}');
    expect(await screen.findByText('Startsidan')).toBeVisible();
  });

  it('keeps what was typed and says so when the device is full', async () => {
    const user = userEvent.setup();
    renderAt('/profiles/new');
    await user.type(await screen.findByLabelText('Vad heter du?'), 'Olle');
    const transaction = IDBDatabase.prototype.transaction;
    vi.spyOn(IDBDatabase.prototype, 'transaction').mockImplementation(function (
      this: IDBDatabase,
      ...args: Parameters<IDBDatabase['transaction']>
    ) {
      if (args[1] === 'readwrite') throw new DOMException('full', 'QuotaExceededError');
      return transaction.apply(this, args);
    });
    await user.click(screen.getByRole('button', { name: 'Klart' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Det finns inte plats att spara');
    expect(screen.getByLabelText('Vad heter du?')).toHaveValue('Olle');
    expect(screen.queryByText('Startsidan')).not.toBeInTheDocument();
    vi.restoreAllMocks();
  });

  it('shows the "nothing is saved" notice instead of a form when storage is missing', async () => {
    vi.stubGlobal('indexedDB', undefined);
    renderAt('/profiles/new');
    expect(await screen.findByText('Här sparas ingenting')).toBeVisible();
    expect(screen.queryByLabelText('Vad heter du?')).not.toBeInTheDocument();
  });

  it('is in English when the language is English', async () => {
    const { default: i18n } = await import('../../i18n');
    await i18n.changeLanguage('en');
    renderAt('/profiles/new');
    expect(await screen.findByLabelText('What is your name?')).toBeVisible();
    expect(screen.getByRole('radio', { name: 'frog' })).toBeVisible();
  });
});

const idOf = (name: string) => useProfiles.getState().profiles.find((p) => p.name === name)!.id;

describe('changing a player', () => {
  it('has an edit button next to each tile, named after the player, 48px big', async () => {
    await makeProfile('Astrid', 'katt');
    await makeProfile('Olle', 'groda');
    useProfiles.reset();
    renderAt('/profiles');
    const edit = await screen.findByRole('button', { name: 'Ändra Astrid' });
    expect(screen.getByRole('button', { name: 'Ändra Olle' })).toBeVisible();
    expect(edit).toHaveClass('size-12');
    // Beside the tile, not inside it.
    expect(screen.getByRole('button', { name: 'Astrid, katt' })).not.toContainElement(edit);
  });

  it('opens the form with the name and animal the player has', async () => {
    await makeProfile('Astrid', 'katt');
    useProfiles.reset();
    const user = userEvent.setup();
    renderAt('/profiles');
    await user.click(await screen.findByRole('button', { name: 'Ändra Astrid' }));
    expect(await screen.findByRole('heading', { level: 1, name: 'Ändra spelare' })).toBeVisible();
    expect(screen.getByLabelText('Vad heter du?')).toHaveValue('Astrid');
    expect(screen.getByRole('radio', { name: 'katt' })).toBeChecked();
  });

  it('renames and changes the animal, and goes back to the choice without changing who plays', async () => {
    await makeProfile('Astrid', 'katt');
    await makeProfile('Olle', 'groda'); // active
    useProfiles.reset();
    const user = userEvent.setup();
    renderAt('/profiles');
    await user.click(await screen.findByRole('button', { name: 'Ändra Astrid' }));
    const name = await screen.findByLabelText('Vad heter du?');
    await user.clear(name);
    await user.type(name, '  Astrid B ');
    await user.click(screen.getByRole('radio', { name: 'val' }));
    await user.click(screen.getByRole('button', { name: 'Klart' }));
    expect(await screen.findByRole('button', { name: 'Astrid B, val' })).toBeVisible();
    expect(screen.getByRole('button', { name: 'Olle, groda' })).toHaveAttribute(
      'aria-current',
      'true',
    );
  });

  it('needs a name, and cuts it at twenty letters, as when making a player', async () => {
    await makeProfile('Astrid', 'katt');
    useProfiles.reset();
    const user = userEvent.setup();
    renderAt('/profiles');
    await user.click(await screen.findByRole('button', { name: 'Ändra Astrid' }));
    const name = await screen.findByLabelText('Vad heter du?');
    await user.clear(name);
    expect(screen.getByRole('button', { name: 'Klart' })).toBeDisabled();
    await user.type(name, '🐸'.repeat(21));
    expect(Array.from((name as HTMLInputElement).value)).toHaveLength(20);
  });

  it('keeps what was typed and says so when the device is full', async () => {
    await makeProfile('Astrid', 'katt');
    useProfiles.reset();
    const user = userEvent.setup();
    renderAt('/profiles');
    await user.click(await screen.findByRole('button', { name: 'Ändra Astrid' }));
    const name = await screen.findByLabelText('Vad heter du?');
    await user.type(name, ' B');
    const transaction = IDBDatabase.prototype.transaction;
    vi.spyOn(IDBDatabase.prototype, 'transaction').mockImplementation(function (
      this: IDBDatabase,
      ...args: Parameters<IDBDatabase['transaction']>
    ) {
      if (args[1] === 'readwrite') throw new DOMException('full', 'QuotaExceededError');
      return transaction.apply(this, args);
    });
    await user.click(screen.getByRole('button', { name: 'Klart' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Det finns inte plats att spara');
    expect(name).toHaveValue('Astrid B');
    vi.restoreAllMocks();
  });

  it('sends a link to someone who is not there back to the choice', async () => {
    await makeProfile('Astrid', 'katt');
    useProfiles.reset();
    renderAt('/profiles/999/edit');
    expect(await screen.findByRole('button', { name: 'Astrid, katt' })).toBeVisible();
  });
});

describe('removing a player', () => {
  async function openEdit(name: string) {
    useProfiles.reset();
    const user = userEvent.setup();
    renderAt('/profiles');
    await user.click(await screen.findByRole('button', { name: `Ändra ${name}` }));
    const hold = await screen.findByRole('button', { name: new RegExp(`^Ta bort ${name}`) });
    return { user, hold };
  }

  it('is behind a button that says to hold, and a tap does not open anything', async () => {
    await makeProfile('Astrid', 'katt');
    const { user, hold } = await openEdit('Astrid');
    expect(hold).toHaveTextContent('Håll in i 3 sekunder');
    await user.click(hold);
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(useProfiles.getState().profiles).toHaveLength(1);
  });

  it('asks a grown-up after the hold, and "Behåll" leaves everything as it was', async () => {
    await makeProfile('Astrid', 'katt');
    const { user, hold } = await openEdit('Astrid');
    fireEvent.keyDown(hold, { key: 'Enter' });
    const dialog = await screen.findByRole(
      'dialog',
      { name: 'Ta bort Astrid?' },
      { timeout: 9000 },
    );
    expect(dialog).toHaveAccessibleDescription(/Alla partier och all träning för Astrid/);
    await user.click(within(dialog).getByRole('button', { name: 'Behåll' }));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(useProfiles.getState().profiles).toHaveLength(1);
  }, 15_000);

  it('removes only that player, and nobody is playing if it was the active one', async () => {
    await makeProfile('Astrid', 'katt');
    await makeProfile('Olle', 'groda'); // active
    const olle = idOf('Olle');
    const { user, hold } = await openEdit('Olle');
    fireEvent.keyDown(hold, { key: ' ' });
    const dialog = await screen.findByRole('dialog', { name: 'Ta bort Olle?' }, { timeout: 9000 });
    await user.click(within(dialog).getByRole('button', { name: 'Ta bort' }));
    expect(await screen.findByRole('button', { name: 'Astrid, katt' })).toBeVisible();
    expect(screen.queryByRole('button', { name: 'Olle, groda' })).not.toBeInTheDocument();
    expect(useProfiles.getState().profiles.map((p) => p.name)).toEqual(['Astrid']);
    expect(useProfiles.getState().profiles.some((p) => p.id === olle)).toBe(false);
    expect(useProfiles.getState().activeId).toBeNull();
    expect(loadActiveProfileId()).toBeNull();
    await waitFor(() => expect(screen.getByRole('button', { name: 'Astrid, katt' })).toBeVisible());
  }, 15_000);

  it('leads to making a new player when the last one is removed', async () => {
    await makeProfile('Astrid', 'katt');
    const { user, hold } = await openEdit('Astrid');
    fireEvent.keyDown(hold, { key: 'Enter' });
    const dialog = await screen.findByRole(
      'dialog',
      { name: 'Ta bort Astrid?' },
      { timeout: 9000 },
    );
    await user.click(within(dialog).getByRole('button', { name: 'Ta bort' }));
    // Wait for the new form first: until then the edit form of the removed player is still
    // there, with the same label, and it is about to be replaced.
    expect(await screen.findByRole('heading', { level: 1, name: 'Ny spelare' })).toBeVisible();
    const name = screen.getByLabelText('Vad heter du?');
    expect(name).toBeVisible();
    expect(name).toHaveValue('');
  }, 15_000);
});
