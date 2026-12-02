import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router';
import { describe, expect, it } from 'vitest';
import { BackButton } from './BackButton';

function setup(to?: string) {
  render(
    <MemoryRouter initialEntries={['/play']}>
      <Routes>
        <Route path="/" element={<p>Startsidan</p>} />
        <Route path="/play/new" element={<p>Välj motståndare</p>} />
        <Route path="/play" element={<BackButton to={to} />} />
      </Routes>
    </MemoryRouter>,
  );
}

describe('BackButton', () => {
  it('is a real button named Tillbaka, with the same tooltip and no visible text', () => {
    setup();
    const button = screen.getByRole('button', { name: 'Tillbaka' });
    expect(button).toHaveAttribute('title', 'Tillbaka');
    expect(button).toHaveTextContent('');
    expect(button.querySelector('[data-icon="tillbaka"]')).toBeInTheDocument();
  });

  it('is a 48 px tap area', () => {
    setup();
    expect(screen.getByRole('button', { name: 'Tillbaka' })).toHaveClass('size-12');
  });

  it('goes to the start page', async () => {
    setup();
    await userEvent.click(screen.getByRole('button', { name: 'Tillbaka' }));
    expect(screen.getByText('Startsidan')).toBeInTheDocument();
  });

  it('goes one step up when told where that is', async () => {
    setup('/play/new');
    await userEvent.click(screen.getByRole('button', { name: 'Tillbaka' }));
    expect(screen.getByText('Välj motståndare')).toBeInTheDocument();
  });
});
