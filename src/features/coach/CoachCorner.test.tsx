import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { CoachCorner, type CoachCornerProps } from './CoachCorner';

const NO_HINTS: CoachCornerProps['hints'] = {
  tier: 0,
  hint: null,
  asking: false,
  failed: false,
  ask: () => {},
  dismiss: () => {},
};

function corner(props: Partial<CoachCornerProps> = {}) {
  return (
    <CoachCorner
      fen="rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1"
      mood="neutral"
      line="Nu börjar spelet."
      hints={NO_HINTS}
      available
      {...props}
    />
  );
}

describe('CoachCorner: a notice from the owl (what a later speak-up or cheer plugs into)', () => {
  it('replaces the calm line, is read out, and sets the mood', () => {
    render(corner({ notice: { text: 'Du tog en löpare!', mood: 'glad' } }));
    expect(screen.getByText('Du tog en löpare!').closest('[aria-live]')).not.toBeNull();
    expect(screen.queryByText('Nu börjar spelet.')).not.toBeInTheDocument();
    expect(screen.getByTestId('owl')).toHaveAttribute('data-mood', 'glad');
  });

  it('shows a notice that is marked as already announced without a live region of its own', () => {
    render(corner({ notice: { text: 'Du tog en löpare!', mood: 'glad', announce: false } }));
    expect(screen.getByText('Du tog en löpare!')).toBeInTheDocument();
    expect(screen.getByText('Du tog en löpare!').closest('[aria-live]')).toBeNull();
    expect(screen.queryByText('Nu börjar spelet.')).not.toBeInTheDocument();
    // The one live region is still in the page, empty, for hints and questions.
    expect(screen.getByTestId('owl-message')).toHaveAttribute('aria-live', 'polite');
    expect(screen.getByTestId('owl-message')).toBeEmptyDOMElement();
  });

  it('gives way to a hint the child asked for', () => {
    const hint = {
      tier: 1 as const,
      messageKey: 'coach.hint.tier1.generic' as const,
      squares: [],
    };
    render(
      corner({ notice: { text: 'Du tog en löpare!' }, hints: { ...NO_HINTS, tier: 1, hint } }),
    );
    expect(screen.queryByText('Du tog en löpare!')).not.toBeInTheDocument();
    expect(screen.getByText(/Vad vill motståndaren göra/)).toBeInTheDocument();
  });

  it('keeps the calm line and the game mood when there is nothing to say', () => {
    render(corner());
    expect(screen.getByText('Nu börjar spelet.')).toBeInTheDocument();
    expect(screen.getByTestId('owl')).toHaveAttribute('data-mood', 'neutral');
  });
});
