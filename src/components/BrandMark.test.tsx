import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { BrandMark } from './BrandMark';

describe('BrandMark', () => {
  it('shows the word and keeps the owl decorative, so the name is heard once', () => {
    const { container } = render(<BrandMark />);
    expect(screen.getByText('Schackugglan')).toBeInTheDocument();
    expect(container.querySelector('img')).toHaveAttribute('alt', '');
  });
});
