import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { Owl, type OwlMood } from './Owl';

describe('Owl', () => {
  it('is decorative by default, because text beside it says what happened', () => {
    render(<Owl mood="glad" />);
    expect(screen.getByTestId('owl')).toHaveAttribute('alt', '');
  });

  it('can describe itself when nothing else does', () => {
    render(<Owl mood="hurra" decorative={false} />);
    expect(screen.getByRole('img', { name: 'Ugglan jublar' })).toBeInTheDocument();
  });

  it('shows a different picture for every mood', () => {
    const moods: OwlMood[] = ['neutral', 'glad', 'tanker', 'hurra', 'oj'];
    const sources = moods.map((mood) => {
      const { unmount } = render(<Owl mood={mood} />);
      const src = screen.getByTestId('owl').getAttribute('src');
      unmount();
      return src;
    });
    expect(new Set(sources).size).toBe(5);
  });

  it('only hops after the mood has changed, not when it first appears', () => {
    const { rerender } = render(<Owl mood="neutral" />);
    expect(screen.getByTestId('owl').className).not.toContain('animate-owl-hop');
    rerender(<Owl mood="hurra" />);
    expect(screen.getByTestId('owl')).toHaveAttribute('data-mood', 'hurra');
    expect(screen.getByTestId('owl').className).toContain('animate-owl-hop');
  });
});
