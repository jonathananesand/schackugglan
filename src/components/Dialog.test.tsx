import { useState } from 'react';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { Dialog } from './Dialog';

describe('Dialog', () => {
  it('shows nothing while closed', () => {
    render(
      <Dialog open={false} onOpenChange={() => {}} title="Ny match">
        Innehåll
      </Dialog>,
    );
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('is a labelled dialog with a title and description when open', () => {
    render(
      <Dialog open onOpenChange={() => {}} title="Ny match" description="Välj nivå">
        Innehåll
      </Dialog>,
    );
    const dialog = screen.getByRole('dialog', { name: 'Ny match' });
    expect(dialog).toHaveAccessibleDescription('Välj nivå');
    expect(screen.getByText('Innehåll')).toBeInTheDocument();
  });

  it('has an icon-only X button named Stäng, with the same tooltip and no visible text', () => {
    render(
      <Dialog open onOpenChange={() => {}} title="Ny match">
        Innehåll
      </Dialog>,
    );
    const close = screen.getByRole('button', { name: 'Stäng' });
    expect(close).toHaveAttribute('title', 'Stäng');
    expect(close).toHaveTextContent('');
    expect(close.querySelector('[data-icon="stang"]')).toBeInTheDocument();
    expect(close).toHaveClass('size-12');
    expect(close).toHaveClass('absolute');
  });

  it('has no text button for closing at the bottom', () => {
    render(
      <Dialog open onOpenChange={() => {}} title="Ny match">
        Innehåll
      </Dialog>,
    );
    expect(screen.getAllByRole('button')).toHaveLength(1);
    expect(screen.queryByText('Stäng')).not.toBeInTheDocument();
  });

  it('keeps the title clear of the X', () => {
    render(
      <Dialog open onOpenChange={() => {}} title="Ny match">
        Innehåll
      </Dialog>,
    );
    expect(screen.getByRole('heading', { name: 'Ny match' })).toHaveClass('pr-10');
  });

  it('closes with the X button', async () => {
    const onOpenChange = vi.fn();
    render(
      <Dialog open onOpenChange={onOpenChange} title="Ny match">
        Innehåll
      </Dialog>,
    );
    await userEvent.click(screen.getByRole('button', { name: 'Stäng' }));
    expect(onOpenChange).toHaveBeenCalledWith(false);
  });

  it('closes with the Escape key', async () => {
    const onOpenChange = vi.fn();
    render(
      <Dialog open onOpenChange={onOpenChange} title="Ny match">
        Innehåll
      </Dialog>,
    );
    await userEvent.keyboard('{Escape}');
    expect(onOpenChange).toHaveBeenCalledWith(false);
  });

  it('opens from its trigger and gives focus back to it when it closes', async () => {
    function Harness() {
      const [open, setOpen] = useState(false);
      return (
        <Dialog
          open={open}
          onOpenChange={setOpen}
          title="Meny"
          trigger={<button type="button">Öppna</button>}
        >
          Innehåll
        </Dialog>
      );
    }
    render(<Harness />);
    await userEvent.click(screen.getByRole('button', { name: 'Öppna' }));
    expect(screen.getByRole('dialog', { name: 'Meny' })).toBeInTheDocument();
    await userEvent.keyboard('{Escape}');
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Öppna' })).toHaveFocus();
  });
});
