import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { NewGameDialog } from './NewGameDialog';

const show = (onStart = vi.fn()) =>
  render(<NewGameDialog open onOpenChange={() => {}} onStart={onStart} />);

describe('NewGameDialog', () => {
  it('tells how hard each animal is, from 1 to 5, without changing its name', () => {
    show();
    const animals = ['Mus', 'Kanin', 'Räv', 'Björn', 'Lejon'];
    animals.forEach((animal, index) => {
      expect(screen.getByRole('button', { name: animal })).toHaveAccessibleDescription(
        `Nivå ${index + 1} av 5`,
      );
    });
  });

  it('shows one more filled dot for each harder animal', () => {
    show();
    const filled = (animal: string) =>
      screen.getByRole('button', { name: animal }).querySelectorAll('[data-filled="true"]').length;
    expect(['Mus', 'Kanin', 'Räv', 'Björn', 'Lejon'].map(filled)).toEqual([1, 2, 3, 4, 5]);
  });

  it('has no difficulty for a friend', () => {
    show();
    expect(screen.getByRole('button', { name: 'En kompis' })).toHaveAccessibleDescription('');
  });

  it('starts against the chosen animal, with the child as White by default', async () => {
    const onStart = vi.fn();
    show(onStart);
    await userEvent.click(screen.getByRole('button', { name: 'Räv' }));
    await userEvent.click(screen.getByRole('button', { name: 'Starta' }));
    expect(onStart).toHaveBeenCalledWith({ level: 3, plays: 'black' });
  });
});
