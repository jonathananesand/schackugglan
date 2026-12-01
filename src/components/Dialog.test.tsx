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

  it('closes with the translated close button', async () => {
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
