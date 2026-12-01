import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { Button } from './Button';

describe('Button', () => {
  it('renders an accessible button and handles clicks', async () => {
    const onClick = vi.fn();
    render(<Button onClick={onClick}>Spela</Button>);
    await userEvent.click(screen.getByRole('button', { name: 'Spela' }));
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it('is a plain button by default so it never submits a form by accident', () => {
    render(<Button>Spela</Button>);
    expect(screen.getByRole('button')).toHaveAttribute('type', 'button');
  });

  it('keeps tap targets at least 48px in every size', () => {
    for (const size of ['md', 'lg', 'xl'] as const) {
      const { unmount } = render(<Button size={size}>Spela</Button>);
      expect(screen.getByRole('button').className).toMatch(/min-h-(12|20)\b/);
      unmount();
    }
  });

  it('does not fire clicks when disabled', async () => {
    const onClick = vi.fn();
    render(
      <Button disabled onClick={onClick}>
        Spela
      </Button>,
    );
    await userEvent.click(screen.getByRole('button'));
    expect(onClick).not.toHaveBeenCalled();
  });
});
