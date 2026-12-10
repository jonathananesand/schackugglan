import { render, screen, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { describe, expect, it } from 'vitest';
import { EarnedStickers } from './EarnedStickers';

const show = (ids: Parameters<typeof EarnedStickers>[0]['ids']) =>
  render(
    <MemoryRouter>
      <EarnedStickers ids={ids} />
    </MemoryRouter>,
  );

describe('EarnedStickers (the earning moment)', () => {
  it('shows nothing, but is ready to announce, when nothing was earned', () => {
    show([]);
    expect(screen.getByRole('status')).toBeEmptyDOMElement();
  });

  it('shows one new sticker in colour with its name, announced to a screen reader', () => {
    show(['first-lesson']);
    const moment = screen.getByRole('status');
    expect(within(moment).getByText('Du fick ett klistermärke!')).toBeVisible();
    expect(within(moment).getByText('Första lektionen')).toBeVisible();
    expect(moment.querySelector('svg')).not.toBeNull();
  });

  it('says how many, when there are more, and names each', () => {
    show(['first-lesson', 'first-three-stars']);
    const moment = screen.getByRole('status');
    expect(within(moment).getByText('Du fick 2 klistermärken!')).toBeVisible();
    expect(within(moment).getAllByRole('listitem')).toHaveLength(2);
    expect(within(moment).getByText('Tre stjärnor')).toBeVisible();
  });

  it('leads on to the sticker book', () => {
    show(['first-lesson']);
    expect(screen.getByRole('link', { name: 'Visa klistermärkena' })).toHaveAttribute(
      'href',
      '/stickers',
    );
  });

  it('only moves under motion-safe, so reduced motion gets a still picture', () => {
    show(['first-lesson']);
    const art = screen.getByRole('status').querySelector('[data-sticker]')!;
    expect(art.className).toMatch(/motion-safe:animate-sticker-pop/);
    expect(art.className).not.toMatch(/(^|\s)animate-/);
  });
});
