import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { SpeechBubble } from './SpeechBubble';

describe('SpeechBubble', () => {
  it('holds its content and hides the tail from screen readers', () => {
    const { container } = render(
      <SpeechBubble>
        <p>Vit på tur</p>
      </SpeechBubble>,
    );
    expect(screen.getByText('Vit på tur')).toBeInTheDocument();
    expect(container.querySelector('[aria-hidden="true"]')).toBeInTheDocument();
  });
});
