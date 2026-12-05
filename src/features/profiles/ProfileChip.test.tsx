import 'fake-indexeddb/auto';
import { render, screen } from '@testing-library/react';
import { IDBFactory } from 'fake-indexeddb';
import { MemoryRouter } from 'react-router';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { saveActiveProfileId } from '../../storage/device-prefs';
import { ProfileChip } from './ProfileChip';
import { useProfiles } from './profiles-store';

const renderChip = () =>
  render(
    <MemoryRouter>
      <ProfileChip />
    </MemoryRouter>,
  );

beforeEach(() => {
  globalThis.indexedDB = new IDBFactory();
  localStorage.clear();
  useProfiles.reset();
});
afterEach(() => vi.unstubAllGlobals());

describe('ProfileChip (on the start page)', () => {
  it('shows nothing while the profiles are being read, so it does not flash', () => {
    renderChip();
    expect(screen.queryByRole('link')).not.toBeInTheDocument();
  });

  it('asks "Vem spelar?" when nobody has been chosen, and leads to the picker', async () => {
    renderChip();
    const link = await screen.findByRole('link', { name: 'Vem spelar?' });
    expect(link).toHaveAttribute('href', '/profiles');
  });

  it('shows the active profile, and says that it leads to a change of player', async () => {
    const first = useProfiles;
    await first.getState().load();
    await first.getState().create({ name: 'Astrid', animal: 'katt' });
    useProfiles.reset();
    renderChip();
    const link = await screen.findByRole('link', { name: 'Astrid, byt spelare' });
    expect(link).toHaveAttribute('href', '/profiles');
    expect(link).toHaveTextContent('Astrid');
    expect(link.querySelector('[data-animal="katt"]')).not.toBeNull();
  });

  it('still leads to the picker when storage is missing, where it is explained', async () => {
    vi.stubGlobal('indexedDB', undefined);
    saveActiveProfileId(1);
    renderChip();
    expect(await screen.findByRole('link', { name: 'Vem spelar?' })).toHaveAttribute(
      'href',
      '/profiles',
    );
  });
});
