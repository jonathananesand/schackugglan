import 'fake-indexeddb/auto';
import { act, render, screen, within } from '@testing-library/react';
import { IDBFactory } from 'fake-indexeddb';
import { MemoryRouter } from 'react-router';
import { beforeEach, describe, expect, it } from 'vitest';
import { useProfiles } from '../profiles/profiles-store';
import { STICKERS } from './sticker-ids';
import { StickerBook } from './StickerBook';
import { useStickers } from './stickers-store';

beforeEach(() => {
  globalThis.indexedDB = new IDBFactory();
  localStorage.clear();
  useProfiles.reset();
  useStickers.reset();
});

function renderBook() {
  return render(
    <MemoryRouter>
      <StickerBook />
    </MemoryRouter>,
  );
}

async function player(name: string) {
  await useProfiles.getState().load();
  const result = await useProfiles.getState().create({ name, animal: 'katt' });
  if (!result.ok) throw new Error('could not make the profile');
  useProfiles.reset();
  return result.profile.id;
}

/** The cards of the book, one per sticker, in book order. */
const cards = () => within(screen.getByRole('list')).getAllByRole('listitem');

describe('StickerBook', () => {
  it('says it is fetching while the stickers are read', () => {
    renderBook();
    expect(screen.getByRole('status')).toHaveTextContent('Hämtar dina klistermärken');
  });

  it('shows a place for every sticker, the earned in colour with their name and the rest as a question mark', async () => {
    const id = await player('Astrid');
    await useStickers.getState().award(id, ['stage-stage1', 'first-lesson']);
    useStickers.reset();
    renderBook();
    await screen.findByRole('list');
    expect(screen.getByRole('heading', { level: 1, name: 'Klistermärken' })).toBeVisible();

    expect(cards()).toHaveLength(STICKERS.length);
    const first = cards()[1]!;
    expect(first).toHaveTextContent('Skyddade pjäser');
    expect(first.querySelector('svg')).not.toBeNull();
    expect(first).toHaveAttribute('data-earned', 'true');

    // The rest: no name, no picture, a question mark, and never a word about being locked or missing.
    const others = cards().filter((card) => card.getAttribute('data-earned') === 'false');
    expect(others).toHaveLength(STICKERS.length - 2);
    for (const card of others) {
      expect(card).toHaveTextContent('?');
      expect(card.querySelector('svg')).toBeNull();
    }
    expect(screen.getByText('2 av 16 klistermärken')).toBeInTheDocument();
    expect(document.body.textContent).not.toMatch(/låst|saknas|locked|missing/i);
  });

  it('invites to earn the first one when there are none yet', async () => {
    await player('Astrid');
    renderBook();
    await screen.findByRole('list');
    expect(screen.getByText(/Du har inga klistermärken än/)).toBeVisible();
    expect(cards()).toHaveLength(STICKERS.length);
  });

  it('shows only the stickers of the player who is playing', async () => {
    const astrid = await player('Astrid');
    await useStickers.getState().award(astrid, ['first-game']);
    useStickers.reset();
    await player('Olle');
    renderBook();
    await screen.findByRole('list');
    expect(screen.queryByText('Första partiet')).not.toBeInTheDocument();
    expect(screen.queryByText('Astrid')).not.toBeInTheDocument();
  });

  it('says how stickers are kept when nobody is chosen, and still shows the book', async () => {
    renderBook();
    expect(await screen.findByText(/Välj vem som spelar/)).toBeVisible();
    expect(screen.getByRole('link', { name: 'Välj spelare' })).toHaveAttribute('href', '/profiles');
    expect(cards()).toHaveLength(STICKERS.length);
  });

  it('says so when the stickers cannot be saved', async () => {
    await player('Astrid');
    renderBook();
    await screen.findByRole('list');
    act(() => useStickers.setState({ unsaved: true }));
    expect(await screen.findByText(/inte sparas just nu/)).toBeVisible();
  });
});
