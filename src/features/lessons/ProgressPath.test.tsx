import 'fake-indexeddb/auto';
import { render, screen, within } from '@testing-library/react';
import { IDBFactory } from 'fake-indexeddb';
import { MemoryRouter } from 'react-router';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import type { Lesson, Stage } from '../../content/types';
import i18n from '../../i18n';
import { saveLessonProgress } from '../../storage/progress-repo';
import { openDb } from '../../storage/db';
import { useProfiles } from '../profiles/profiles-store';
import { ProgressPath } from './ProgressPath';
import { useProgress } from './progress-store';

const lesson = (id: string): Lesson => ({ id, titleKey: `test.${id}`, exercises: [] });
const stages: Stage[] = [
  { id: 's1', titleKey: 'test.s1', lessons: [lesson('l1'), lesson('l2')] },
  { id: 's2', titleKey: 'test.s2', lessons: [lesson('l3')] },
];

beforeEach(async () => {
  globalThis.indexedDB = new IDBFactory();
  localStorage.clear();
  useProfiles.reset();
  useProgress.reset();
  for (const language of ['sv', 'en']) {
    i18n.addResourceBundle(
      language,
      'translation',
      {
        test: { s1: 'Steg ett', s2: 'Steg två', l1: 'Lektion A', l2: 'Lektion B', l3: 'Lektion C' },
      },
      true,
      true,
    );
  }
});
afterEach(() => {
  useProfiles.reset();
  useProgress.reset();
});

function renderPath(pathStages: Stage[] = stages) {
  return render(
    <MemoryRouter>
      <ProgressPath stages={pathStages} />
    </MemoryRouter>,
  );
}

/** A profile who is playing, with these lessons already done (lesson id and stars). */
async function playerWith(name: string, done: Record<string, number> = {}) {
  await useProfiles.getState().load();
  const result = await useProfiles.getState().create({ name, animal: 'katt' });
  if (!result.ok) throw new Error('could not make the profile');
  const db = await openDb();
  for (const [lessonId, stars] of Object.entries(done)) {
    await saveLessonProgress(db, result.profile.id, lessonId, stars);
  }
  db.close();
  useProfiles.reset();
  useProgress.reset();
  return result.profile;
}

describe('ProgressPath', () => {
  it('says that lessons are coming, and offers a game, when there are no stages yet', async () => {
    renderPath([]);
    expect(await screen.findByRole('heading', { name: 'Lektionerna kommer snart' })).toBeVisible();
    expect(screen.getByRole('link', { name: 'Spela' })).toHaveAttribute('href', '/play/new');
  });

  it('lists the lessons of the first stage as links, and shuts the stages after it', async () => {
    await playerWith('Astrid');
    renderPath();
    const first = (await screen.findByRole('heading', { name: 'Steg ett' })).closest('section')!;
    expect(within(first).getByRole('link', { name: /Lektion A/ })).toHaveAttribute(
      'href',
      '/lessons/l1',
    );
    expect(within(first).getByRole('link', { name: /Lektion B/ })).toHaveAttribute(
      'href',
      '/lessons/l2',
    );
    const second = screen.getByRole('heading', { name: /Steg två/ }).closest('section')!;
    expect(within(second).queryByRole('link')).not.toBeInTheDocument();
    expect(within(second).getByText('Öppnas när du har klarat steget före.')).toBeVisible();
  });

  it('points at the next lesson to do', async () => {
    await playerWith('Astrid', { l1: 3 });
    renderPath();
    const next = await screen.findByRole('link', { name: /Lektion B/ });
    expect(within(next).getByText('Din tur')).toBeVisible();
    expect(screen.getAllByText('Din tur')).toHaveLength(1);
  });

  it('shows the stars of the lessons that are done, and none for the others', async () => {
    await playerWith('Astrid', { l1: 3, l2: 2 });
    renderPath();
    const a = await screen.findByRole('link', { name: /Lektion A/ });
    expect(within(a).getByRole('img', { name: '3 av 3 stjärnor' })).toBeVisible();
    expect(
      within(screen.getByRole('link', { name: /Lektion B/ })).getByRole('img'),
    ).toHaveAccessibleName('2 av 3 stjärnor');
  });

  it('opens the next stage when the stage before is done, and lets done lessons be played again', async () => {
    await playerWith('Astrid', { l1: 1, l2: 3 });
    renderPath();
    expect(await screen.findByRole('link', { name: /Lektion C/ })).toHaveAttribute(
      'href',
      '/lessons/l3',
    );
    expect(screen.getByRole('link', { name: /Lektion A/ })).toHaveAttribute('href', '/lessons/l1');
    expect(screen.queryByText('Öppnas när du har klarat steget före.')).not.toBeInTheDocument();
  });

  it('shows "Klar" for a lesson that was skipped without stars', async () => {
    await playerWith('Astrid', { l1: 0, l2: 0 });
    renderPath();
    const a = await screen.findByRole('link', { name: /Lektion A/ });
    expect(within(a).getByText('Klar')).toBeVisible();
    expect(screen.getByRole('link', { name: /Lektion C/ })).toBeVisible();
  });

  it("shows only the playing profile's stars", async () => {
    await playerWith('Astrid', { l1: 3 });
    await playerWith('Elof');
    renderPath();
    await screen.findByRole('heading', { name: 'Steg ett' });
    expect(screen.queryByRole('img', { name: /stjärnor/ })).not.toBeInTheDocument();
    expect(screen.queryByText(/Astrid/)).not.toBeInTheDocument();
  });

  it('works without a profile, and says that stars are kept once someone is chosen', async () => {
    renderPath();
    expect(await screen.findByRole('link', { name: /Lektion A/ })).toBeVisible();
    expect(screen.getByText('Välj vem som spelar, så sparas dina stjärnor.')).toBeVisible();
    expect(screen.getByRole('link', { name: 'Välj spelare' })).toHaveAttribute('href', '/profiles');
  });

  it('never says failed, wrong or locked-out in the words of a test', async () => {
    await playerWith('Astrid');
    const { container } = renderPath();
    await screen.findByRole('heading', { name: 'Steg ett' });
    expect(container).not.toHaveTextContent(/misslyck|fel|failed|wrong/i);
  });

  it('speaks English too', async () => {
    await i18n.changeLanguage('en');
    await playerWith('Astrid', { l1: 3 });
    renderPath();
    const a = await screen.findByRole('link', { name: /Lektion A/ });
    expect(within(a).getByRole('img', { name: '3 of 3 stars' })).toBeVisible();
    expect(screen.getByText('Opens when you have finished the step before.')).toBeVisible();
  });
});
