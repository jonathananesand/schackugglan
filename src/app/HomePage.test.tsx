import { cleanup, render, screen, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { describe, expect, it } from 'vitest';
import { hasLessonPath } from '../features/lessons/has-lesson-path';
import { FEATURES, type Features } from './features';
import { HomePage } from './HomePage';

/** Only the flags that are named are on: the others are off, so a test sees the one card it asks about. */
function renderHub(flags?: Partial<Features>) {
  const features = flags && {
    lessons: false,
    puzzles: false,
    stickers: false,
    settings: false,
    ...flags,
  };
  return render(
    <MemoryRouter>
      <HomePage features={features} />
    </MemoryRouter>,
  );
}

/** The cards of the hub. The profile chip is a link too, but it is not a card. */
const cards = () => within(screen.getByRole('navigation')).getAllByRole('link');

describe('HomePage (the hub)', () => {
  it('has the wordmark as its one heading, with the tagline', () => {
    renderHub();
    expect(screen.getByRole('heading', { level: 1, name: 'Schackugglan' })).toBeInTheDocument();
    expect(screen.getByText('Lär dig schack med ugglan')).toBeInTheDocument();
  });

  it('offers Spela as a real link to the setup screen', () => {
    renderHub();
    const link = screen.getByRole('link', { name: /Spela/ });
    expect(link).toHaveAttribute('href', '/play/new');
    expect(link).toHaveTextContent('Spela mot ett djur eller en kompis');
  });

  it('shows only Spela while lessons and puzzles are switched off', () => {
    renderHub({ lessons: false, puzzles: false });
    expect(cards()).toHaveLength(1);
    expect(screen.queryByText('Lektioner')).not.toBeInTheDocument();
    expect(screen.queryByText('Pussel')).not.toBeInTheDocument();
  });

  it('shows Lektioner by default only where there is a path to open', () => {
    // Stage 1 is registered, so the path exists everywhere (the fixture stage only fills in while no stage is.)
    renderHub();
    expect(screen.queryByRole('link', { name: /Lektioner/ })).toHaveAttribute('href', '/lessons');
    expect(FEATURES.lessons).toBe(hasLessonPath());
  });

  it('shows each of the other cards, as a link, when its flag is on', () => {
    renderHub({ lessons: true, puzzles: false });
    expect(screen.getByRole('link', { name: /Lektioner/ })).toHaveAttribute('href', '/lessons');
    expect(screen.queryByText('Pussel')).not.toBeInTheDocument();
  });

  it('shows all three cards when both flags are on', () => {
    renderHub({ lessons: true, puzzles: true });
    expect(screen.getByRole('link', { name: /Pussel/ })).toHaveAttribute('href', '/puzzles');
    expect(cards()).toHaveLength(3);
  });

  it('shows the sticker book next to the lessons, as a link, when its flag is on', () => {
    renderHub({ lessons: true, stickers: true });
    expect(screen.getByRole('link', { name: /Klistermärken/ })).toHaveAttribute(
      'href',
      '/stickers',
    );
    expect(screen.getByRole('link', { name: /Klistermärken/ })).toHaveTextContent(
      'Se vad du har fått',
    );
    expect(cards()).toHaveLength(3);
    expect(cards().map((card) => card.getAttribute('href'))).toEqual([
      '/play/new',
      '/lessons',
      '/stickers',
    ]);
  });

  it('has no sticker book card while its flag is off, and has one by default where there is a path', () => {
    renderHub({ lessons: true });
    expect(screen.queryByText('Klistermärken')).not.toBeInTheDocument();
    cleanup();
    renderHub();
    expect(Boolean(screen.queryByRole('link', { name: /Klistermärken/ }))).toBe(FEATURES.stickers);
    expect(FEATURES.stickers).toBe(hasLessonPath());
  });

  it('reaches the settings screen through a cog, which is not one of the cards', () => {
    renderHub({ lessons: true, stickers: true, settings: true });
    const link = screen.getByRole('link', { name: 'Inställningar' });
    expect(link).toHaveAttribute('href', '/settings');
    expect(link).not.toHaveTextContent(/\S/); // an icon, no text of its own
    expect(link.querySelector('[data-icon="kugghjul"]')).not.toBeNull();
    expect(cards().map((card) => card.getAttribute('href'))).toEqual([
      '/play/new',
      '/lessons',
      '/stickers',
    ]);
  });

  it('has no settings cog while its flag is off, and has one by default', () => {
    renderHub({ lessons: true });
    expect(screen.queryByRole('link', { name: 'Inställningar' })).not.toBeInTheDocument();
    cleanup();
    renderHub();
    expect(screen.getByRole('link', { name: 'Inställningar' })).toBeInTheDocument();
    expect(FEATURES.settings).toBe(true);
  });

  it('has no language button: the language is chosen in the settings', () => {
    renderHub();
    expect(screen.queryByRole('button', { name: /^Språk/ })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'English' })).not.toBeInTheDocument();
  });
});
