import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router';
import { describe, expect, it, vi } from 'vitest';
import { App } from './App';
import { ErrorBoundary } from './ErrorBoundary';

function renderAt(path: string) {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <App />
    </MemoryRouter>,
  );
}

describe('App', () => {
  it('shows the home page in Swedish by default', () => {
    renderAt('/');
    expect(screen.getByRole('heading', { level: 1, name: 'Schackugglan' })).toBeInTheDocument();
    expect(screen.getByText('Lär dig schack med ugglan')).toBeInTheDocument();
  });

  it('switches the visible text when the language is chosen in the flag menu', async () => {
    renderAt('/');
    await userEvent.click(screen.getByRole('button', { name: 'Språk: Svenska' }));
    await userEvent.click(screen.getByRole('menuitemradio', { name: 'English' }));
    expect(screen.getByText('Learn chess with the owl')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Language: English' })).toBeInTheDocument();
  });

  it('has a settings screen at /settings, with its own language choice', async () => {
    renderAt('/settings');
    expect(await screen.findByRole('heading', { level: 1, name: 'Inställningar' })).toBeVisible();
    await userEvent.click(screen.getByRole('button', { name: 'Språk: Svenska' }));
    await userEvent.click(screen.getByRole('menuitemradio', { name: 'English' }));
    expect(screen.getByRole('heading', { level: 1, name: 'Settings' })).toBeVisible();
  });

  it('shows a friendly page for unknown routes, with a way home', () => {
    renderAt('/finns-inte');
    expect(screen.getByRole('heading', { name: 'Hittar inte sidan' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Till startsidan' })).toHaveAttribute('href', '/');
  });
});

describe('ErrorBoundary', () => {
  it('shows a friendly message with a reload button instead of a blank screen', () => {
    const consoleError = vi.spyOn(console, 'error').mockImplementation(() => {});
    function Broken(): never {
      throw new Error('boom');
    }
    render(
      <ErrorBoundary>
        <Broken />
      </ErrorBoundary>,
    );
    expect(screen.getByRole('alert')).toHaveTextContent('Hoppsan, något gick snett');
    expect(screen.getByRole('button', { name: 'Ladda om' })).toBeInTheDocument();
    consoleError.mockRestore();
  });
});
