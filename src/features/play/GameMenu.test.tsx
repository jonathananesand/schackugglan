import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router';
import { describe, expect, it, vi } from 'vitest';
import { GameMenu } from './GameMenu';

function setup() {
  const onFlip = vi.fn();
  const onNewGame = vi.fn();
  render(
    <MemoryRouter>
      <GameMenu onFlip={onFlip} onNewGame={onNewGame} />
    </MemoryRouter>,
  );
  return { onFlip, onNewGame };
}

describe('GameMenu', () => {
  it('is one button until it is opened', () => {
    setup();
    expect(screen.getByRole('button', { name: 'Meny' })).toBeInTheDocument();
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Nytt parti' })).not.toBeInTheDocument();
  });

  it('holds exactly flip, new game and the way home', async () => {
    setup();
    await userEvent.click(screen.getByRole('button', { name: 'Meny' }));
    const dialog = screen.getByRole('dialog', { name: 'Meny' });
    expect(dialog).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Vänd brädan' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Nytt parti' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Till startsidan' })).toHaveAttribute('href', '/');
  });

  it.each([
    ['Vänd brädan', 'onFlip'],
    ['Nytt parti', 'onNewGame'],
  ] as const)('%s does its job and closes the menu', async (name, handler) => {
    const spies = setup();
    await userEvent.click(screen.getByRole('button', { name: 'Meny' }));
    await userEvent.click(screen.getByRole('button', { name }));
    expect(spies[handler]).toHaveBeenCalledTimes(1);
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });
});
