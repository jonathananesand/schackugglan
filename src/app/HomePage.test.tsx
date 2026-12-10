import { render, screen, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { describe, expect, it } from 'vitest';
import { hasLessonPath } from '../features/lessons/has-lesson-path';
import { FEATURES } from './features';
import { HomePage } from './HomePage';

function renderHub(features?: { lessons: boolean; puzzles: boolean }) {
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

  it('has the language menu button and no old Svenska/English buttons', () => {
    renderHub();
    expect(screen.getByRole('button', { name: 'Språk: Svenska' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'English' })).not.toBeInTheDocument();
  });
});
