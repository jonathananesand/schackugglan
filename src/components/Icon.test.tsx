import { render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { Icon, type IconName } from './Icon';

const NAMES: IconName[] = [
  'spela',
  'tillbaka',
  'stang',
  'lektioner',
  'pussel',
  'pil-ner',
  'bock',
  'las',
  'kugghjul',
  'penna',
];

describe('Icon', () => {
  it.each(NAMES)('draws %s as a hidden inline svg that takes the text colour', (name) => {
    const { container } = render(<Icon name={name} />);
    const wrapper = container.firstElementChild!;
    expect(wrapper).toHaveAttribute('aria-hidden', 'true');
    const svg = wrapper.querySelector('svg')!;
    expect(svg).toHaveAttribute('stroke', 'currentColor');
    expect(svg).toHaveAttribute('fill', 'none');
  });

  it('carries no text of its own', () => {
    const { container } = render(<Icon name="tillbaka" />);
    const svg = container.querySelector('svg')!;
    expect(svg).not.toHaveAttribute('aria-label');
    expect(svg).not.toHaveAttribute('role');
  });

  it('takes its size from the class', () => {
    const { container } = render(<Icon name="spela" className="size-9" />);
    expect(container.firstElementChild).toHaveClass('size-9');
  });
});
