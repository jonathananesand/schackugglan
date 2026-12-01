import type { ButtonHTMLAttributes } from 'react';
import { cx } from './cx';

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: 'primary' | 'secondary';
  size?: 'md' | 'lg';
};

const base =
  'inline-flex min-h-12 min-w-12 items-center justify-center gap-2 rounded-lg font-bold transition-colors ' +
  'focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-focus ' +
  'disabled:cursor-not-allowed disabled:opacity-50';

const variants = {
  primary: 'bg-primary text-on-primary hover:bg-primary-hover',
  secondary: 'border-2 border-border bg-surface text-ink hover:bg-surface-alt',
};

// Both sizes keep min-h-12 (48px). The large size grows with padding and text.
const sizes = {
  md: 'px-5 py-2 text-base',
  lg: 'px-7 py-3 text-xl',
};

/** The button look, for things that are links but should look like buttons. */
export function buttonClasses(
  variant: keyof typeof variants = 'primary',
  size: keyof typeof sizes = 'md',
) {
  return cx(base, variants[variant], sizes[size]);
}

export function Button({
  variant = 'primary',
  size = 'md',
  type = 'button',
  className,
  ...props
}: ButtonProps) {
  return <button type={type} className={cx(buttonClasses(variant, size), className)} {...props} />;
}
